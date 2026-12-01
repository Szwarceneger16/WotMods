# -*- coding: ascii -*-
from __future__ import absolute_import

import unittest

from reticle_runtime_fixture import RuntimePollingCases, RuntimeScenario
from test_native_scene import MODULES, Value

HAS_RANGEFINDER = any(native.__package__ == 'grz_rangefinder' for _, native, _ in MODULES)
if HAS_RANGEFINDER:
    from grz_rangefinder import core, hud, runtime, stock_rangefinder


class Event(object):
    def __init__(self):
        self.listeners = []

    def __iadd__(self, listener):
        self.listeners.append(listener)
        return self

    def __isub__(self, listener):
        self.listeners.remove(listener)
        return self

    def emit(self, *args):
        for listener in self.listeners[:]:
            listener(*args)


class Panel(object):
    def __init__(self, distance=0, view_id=3):
        self.distance = distance
        self.view_id = view_id
        self.calls = []

    def _isDAAPIInited(self):
        return True

    def getDistance(self):
        return self.distance

    def getViewID(self):
        return self.view_id

    def setDistance(self, distance):
        if distance != self.distance:
            self.distance = distance
            self.as_setDistanceS('%d m' % distance)

    def as_setDistanceS(self, text):
        self.calls.append(('show', text))

    def as_clearDistanceS(self, immediate):
        self.calls.append(('clear', immediate))


class RangefinderScenario(RuntimeScenario):
    aim_position = (512, 384)

    def poll(self, measure, stock_distance, prefer_stock):
        sample = RuntimeScenario.poll(self, measure)
        arty = self.mode in ('strategic', 'arty')
        if measure and sample['battle_eligible'] and (arty or prefer_stock):
            distance = stock_distance(self.mode)
            if distance or (arty and distance == 0):
                sample.update(available=bool(distance), distance_m=distance or None)
        sample.update(viewport=(1024, 768), aim_position=self.aim_position,
                      kind='surface' if sample['available'] else 'none')
        return sample

    def use_hud_overlay(self):
        runner = self.runtime
        gui = runner.gui
        gui.Simple = lambda texture: Value()
        gui.Text = lambda text: Value()
        gui.addRoot = lambda component: None
        for enum, member in (('eSizeMode', 'PIXEL'), ('ePositionMode', 'CLIP'),
                             ('eHAnchor', 'CENTER'), ('eVAnchor', 'CENTER'),
                             ('eMaterialFX', 'BLEND'), ('eFilterType', 'LINEAR')):
            value = Value()
            setattr(value, member, member)
            setattr(gui.Simple, enum, value)
        runner.overlay = hud.Overlay(gui, runner.world, lambda path: True)
        runner._interaction_allowed = lambda **kwargs: True
        return runner.overlay


@unittest.skipUnless(HAS_RANGEFINDER, 'The distance runtime belongs to Rangefinder')
class RangefinderRuntimeTest(RuntimePollingCases, unittest.TestCase):
    def make_polling_scenario(self, enabled):
        return RangefinderScenario(runtime.Runtime, dict(core.DEFAULTS, enabled=enabled))


@unittest.skipUnless(HAS_RANGEFINDER, 'The live stock option belongs to Rangefinder')
class StockDistanceTest(unittest.TestCase):
    def setUp(self):
        self.app = Value()
        self.app.panel = None
        self.panel_ready = Event()
        self.proxy = Value()
        self.proxy.onCrosshairViewChanged = Event()
        self.proxy.onStrategicCameraChanged = Event()
        replacements = {
            '_stock_crosshair': lambda app: app.panel if app else None,
            '_panel_signal': lambda: self.panel_ready,
            '_view_proxy': lambda: self.proxy,
            '_view_id': {'arcade': 1, 'sniper': 2, 'strategic': 3, 'arty': 3}.get,
            '_distance_label': lambda value: '%d m' % value,
        }
        for name, value in replacements.items():
            self.addCleanup(setattr, stock_rangefinder, name, getattr(stock_rangefinder, name))
            setattr(stock_rangefinder, name, value)
        self.states = []
        visibility = stock_rangefinder.StockRangefinder()
        visibility.start(lambda: self.app, lambda: self.states.append(visibility.status))
        self.addCleanup(visibility.restore)
        self.visibility = visibility

    def _scenario(self, mode, replace_stock=True):
        config = dict(core.DEFAULTS, hide_stock_rangefinder=replace_stock)
        scenario = RangefinderScenario(runtime.Runtime, config, app=self.app)
        scenario.mode = mode
        scenario.runtime._crosshair_alias = 'crosshairPanel'
        scenario.runtime._consumables_alias = 'consumablesPanel'
        self.addCleanup(scenario.runtime._stock_rangefinder.restore)
        scenario.tick()
        scenario.tick()
        return scenario

    def test_direct_fire_reading_survives_a_missing_stock_panel(self):
        for mode in ('arcade', 'sniper'):
            scenario = self._scenario(mode)
            for _ in range(10):
                scenario.tick()
            self.assertEqual('panel_not_ready', scenario.runtime._stock_rangefinder.status)
            self.assertIsNone(scenario.runtime._stock_retry_at)
            self.assertEqual(42, scenario.runtime.overlay.distance, mode)

    def test_artillery_shows_distance_with_or_without_replacement(self):
        for mode in ('strategic', 'arty'):
            panel = self.app.panel = Panel(63)
            scenario = self._scenario(mode, replace_stock=False)
            runner = scenario.runtime
            self.assertEqual(63, runner.overlay.distance, mode)
            self.assertEqual([], panel.calls)

            runner.store.data['hide_stock_rangefinder'] = True
            scenario.tick()
            self.assertEqual(63, runner.overlay.distance, mode)
            self.assertEqual('hidden', runner._stock_rangefinder.status)
            panel.setDistance(71)
            scenario.tick()
            self.assertEqual(71, runner.overlay.distance, mode)
            self.assertEqual([('clear', True)], panel.calls)

            runner.store.data['hide_stock_rangefinder'] = False
            scenario.tick()
            self.assertEqual(71, runner.overlay.distance, mode)
            self.assertEqual('inactive', runner._stock_rangefinder.status)
            self.assertEqual([('clear', True), ('show', '71 m')], panel.calls)

    def test_artillery_fallback_and_registration_when_app_view_cannot_find_panel(self):
        scenario = self._scenario('strategic')
        runner = scenario.runtime
        self.assertEqual(42, runner.overlay.distance)
        self.assertEqual('panel_not_ready', runner._stock_rangefinder.status)

        panel = Panel(63)
        event = Value()
        event.alias, event.componentPy = 'crosshairPanel', panel
        runner._component_registered(event)
        scenario.tick()
        self.assertEqual(63, runner.overlay.distance)
        self.assertEqual('hidden', runner._stock_rangefinder.status)
        self.assertEqual([('clear', True)], panel.calls)

        runner._component_unregistered(event)
        scenario.tick()
        self.assertEqual(42, runner.overlay.distance)
        self.assertEqual('panel_not_ready', runner._stock_rangefinder.status)
        self.assertEqual(('show', '63 m'), panel.calls[-1])

    def test_artillery_keeps_stock_readout_if_the_mod_cannot_render(self):
        panel = self.app.panel = Panel(63)
        scenario = self._scenario('arty', replace_stock=False)
        runner = scenario.runtime
        runner.overlay.update = lambda *args, **kwargs: runner.overlay.hide()
        runner.store.data['hide_stock_rangefinder'] = True
        scenario.tick()
        self.assertIsNone(runner.overlay.distance)
        self.assertEqual('inactive', runner._stock_rangefinder.status)
        self.assertEqual([], panel.calls)

    def test_ctrl_can_move_the_owned_artillery_frame_with_no_distance(self):
        for mode, anchor in (('strategic', (512, 384)), ('arty', None)):
            scenario = self._scenario(mode)
            runner = scenario.runtime
            runner.store.data = core.with_mode_position(runner.store.data, mode, 18, -67)
            scenario.aim_position = anchor
            scenario.distance = None
            scenario.ctrl = True
            overlay = scenario.use_hud_overlay()
            scenario.tick()
            self.assertEqual('-- m', overlay.components['main'].text)
            self.assertTrue(overlay.components['back'].visible)
            self.assertEqual((530, 317), overlay.placement()['center'])
            self.assertEqual({'move', 'settings', 'toggle'}, set(overlay.controls))
            self.assertEqual('inactive', runner._stock_rangefinder.status)

            viewport = overlay.viewport
            cursor = Value()
            x, y = overlay.controls['move'][:2]
            cursor.position = hud.clip_position(x, y, viewport)[:2]
            runner._clicks.update(False, True, 'move')
            self.assertEqual('move', overlay.hit_test(cursor.position))
            self.assertTrue(runner._placement_input(cursor, True, True, 'move'))

            def save(config):
                runner.store.data = config
                return True

            runner.store.save = save
            deferred = []

            def defer(callback):
                deferred.append(callback)
                return True

            runner._defer = defer
            cursor.position = hud.clip_position(x + 75, y + 32, viewport)[:2]
            self.assertTrue(runner._placement_input(cursor, True, True, None))
            scenario.tick()
            self.assertEqual((605, 349), overlay.placement()['center'])
            self.assertTrue(runner._placement_input(cursor, False, True, 'move'))
            self.assertEqual(1, len(deferred))
            deferred.pop()()
            self.assertEqual((93, -35), core.mode_position(runner.store.data, mode))
            self.assertEqual((0, 80), core.mode_position(runner.store.data, 'sniper'))

    def test_factory_label_hides_when_owned_panel_first_shows_a_distance(self):
        scenario = self._scenario('strategic')
        scenario.distance = None
        panel = self.app.panel = Panel(63, view_id=1)
        overlay = scenario.use_hud_overlay()
        runner = scenario.runtime
        scenario.tick()
        self.assertEqual('-- m', overlay.components['main'].text)
        self.assertEqual('inactive', runner._stock_rangefinder.status)
        self.assertEqual([], panel.calls)
        center = overlay.placement()['center']

        panel.view_id = 3
        scenario.tick()
        self.assertEqual('63.0 m', overlay.components['main'].text)
        self.assertEqual(center, overlay.placement()['center'])
        self.assertEqual('hidden', runner._stock_rangefinder.status)
        self.assertEqual([('clear', True)], panel.calls)

        runner.store.data['hide_stock_rangefinder'] = False
        panel.setDistance(71)
        scenario.tick()
        self.assertEqual('71.0 m', overlay.components['main'].text)
        self.assertEqual(center, overlay.placement()['center'])
        self.assertEqual([('clear', True), ('show', '71 m')], panel.calls)

    def test_intercepts_presentation_and_restores_current_stock_value(self):
        panel = self.app.panel = Panel(300)
        self.assertTrue(self.visibility.suppress(self.app))
        self.assertTrue(self.visibility.suppress(self.app))
        panel.setDistance(340)
        self.assertEqual(340, panel.getDistance())
        self.assertEqual([('clear', True)], panel.calls)
        self.visibility.restore()
        self.assertNotIn('as_setDistanceS', panel.__dict__)
        self.assertEqual([('clear', True), ('show', '340 m')], panel.calls)
        panel.setDistance(370)
        self.assertEqual(('show', '370 m'), panel.calls[-1])
        self.assertEqual(['hidden', 'inactive'], self.states)

    def test_late_panel_retries_are_bounded_and_resume_after_a_new_request(self):
        runner = runtime.Runtime.__new__(runtime.Runtime)
        runner._stock_rangefinder = self.visibility
        runner._stock_requested = runner._stock_syncing = False
        runner._stock_retry_at, runner._stock_retry_index = None, 0
        runner._application = lambda: self.app
        now = [0.0]
        runner.clock = lambda: now[0]
        attempts = []
        suppress = self.visibility.suppress

        def attempt(app):
            attempts.append(now[0])
            return suppress(app)

        self.visibility.suppress = attempt
        for tick in range(30):
            now[0] = tick / 10.0
            runner._sync_stock(True)
        self.assertEqual(1 + len(runtime.STOCK_RETRY_DELAYS), len(attempts))
        self.assertEqual('panel_not_ready', self.visibility.status)

        runner._sync_stock(False)
        runner._sync_stock(True)
        panel = self.app.panel = Panel(610)
        now[0] += .10
        runner._sync_stock(True)
        self.assertEqual([], panel.calls)
        now[0] += .20
        runner._sync_stock(True)
        self.assertEqual('hidden', self.visibility.status)
        self.assertEqual([('clear', True)], panel.calls)
        now[0] += 2
        runner._sync_stock(True)
        self.assertEqual(3 + len(runtime.STOCK_RETRY_DELAYS), len(attempts))
        runner._sync_stock(False)
        self.assertEqual(('show', '610 m'), panel.calls[-1])

    def test_cached_distance_accepts_only_the_current_view(self):
        panel = self.app.panel = Panel(615, view_id=1)
        self.assertIsNone(self.visibility.distance('strategic'))
        self.assertEqual(615, self.visibility.distance('arcade'))
        panel.view_id = 3
        self.assertEqual(615, self.visibility.distance('strategic'))
        self.assertEqual(615, self.visibility.distance('arty'))
        self.assertIsNone(self.visibility.distance('unknown'))
        panel.distance = 0
        self.assertEqual(0, self.visibility.distance('arty'))
        self.assertEqual([], panel.calls)

    def test_binds_on_native_initialization_and_reapplies_on_both_camera_events(self):
        self.assertFalse(self.visibility.suppress(None))
        self.assertEqual('panel_not_ready', self.visibility.status)
        panel = self.app.panel = Panel(500)
        self.panel_ready.emit()
        self.proxy.onCrosshairViewChanged.emit(1)
        self.proxy.onStrategicCameraChanged.emit(2)
        panel.setDistance(505)
        self.assertEqual([('clear', True)] * 3, panel.calls)

        new_panel = self.app.panel = Panel()
        camera_event = self.proxy.onStrategicCameraChanged
        switched = lambda *unused: new_panel.calls.append(('native_view', None))
        camera_event += switched
        self.addCleanup(camera_event.__isub__, switched)
        self.panel_ready.emit()
        new_panel.setDistance(601)
        self.assertEqual(('show', '505 m'), panel.calls[-1])
        camera_event.emit(2)
        self.assertEqual([('clear', True), ('native_view', None), ('clear', True)], new_panel.calls)

        self.visibility.restore()
        self.assertEqual(('show', '601 m'), new_panel.calls[-1])
        self.assertFalse(self.panel_ready.listeners)
        self.assertFalse(self.proxy.onCrosshairViewChanged.listeners)
        self.assertEqual([switched], camera_event.listeners)

    def test_preserves_another_mods_instance_wrapper(self):
        panel = self.app.panel = Panel(700)
        inherited = panel.as_setDistanceS
        previous = lambda text: inherited('older ' + text)
        panel.as_setDistanceS = previous
        self.assertTrue(self.visibility.suppress(self.app))
        self.visibility.restore()
        self.assertIs(previous, panel.as_setDistanceS)
        self.assertEqual(('show', 'older 700 m'), panel.calls[-1])

        self.assertTrue(self.visibility.suppress(self.app))
        ours = panel.as_setDistanceS
        foreign = lambda text: ours('newer ' + text)
        panel.as_setDistanceS = foreign
        self.visibility.restore()
        self.assertIs(foreign, panel.as_setDistanceS)
        self.assertEqual(('show', 'older newer 700 m'), panel.calls[-1])

class PreviewStockDistanceTest(unittest.TestCase):
    def test_both_native_previews_use_the_stock_hide_and_show_calls(self):
        for _, native, _ in MODULES:
            flash = Value()
            calls = []
            flash.as_clearDistanceS = lambda instant: calls.append(('clear', instant))
            flash.as_setDistanceS = lambda label: calls.append(('set', label))
            original = native._distance_text
            native._distance_text = lambda meters: '%d m' % meters
            try:
                native._sample_distance(flash, True)
                native._sample_distance(flash, False)
                self.assertEqual([('clear', True), ('set', '250 m')], calls)
            finally:
                native._distance_text = original
