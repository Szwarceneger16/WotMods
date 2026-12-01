# -*- coding: ascii -*-
from __future__ import absolute_import

from test_native_scene import Value


class Overlay(object):
    failed = False

    def __init__(self):
        self.distance = None

    def update(self, sample, config, language, visible, settings_open,
               controls_visible=False, reading_visible=True):
        self.distance = sample['distance_m'] if reading_visible else None

    def has_readout(self):
        return self.distance is not None

    def hide(self):
        self.distance = None

    suspend = hide


class RuntimeScenario(object):
    def __init__(self, runtime_type, config, app=None):
        self.now = 0.0
        self.ctrl = False
        self.hud_visible = True
        self.mode = 'arcade'
        self.distance = 42
        self.measurements = []
        self.enter_battle()

        world, gui, store = Value(), Value(), Value()
        world.player = lambda: self.player
        world.callback = lambda delay, callback: None
        gui.mcursor = Value
        store.data = config
        self.runtime = runtime_type(
            world, gui, Value(), self, store, lambda name: True,
            app_getter=lambda context: app, clock=lambda: self.now,
            language_getter=lambda: 'en')
        self.runtime.running = True
        self.runtime.overlay = Overlay()
        self.runtime._ctrl_held = lambda: self.ctrl
        self.runtime._hud_visible = self._hud_visible
        self.runtime._interaction_allowed = lambda **kwargs: False
        self.runtime._poll_input = lambda **kwargs: None

    def enter_battle(self):
        self.player = Value()
        self.player.arena = Value()

    def enter_garage(self):
        self.player = Value()
        self.player.arena = None

    def _hud_visible(self):
        context = self.runtime._sample['context']
        return context == 'garage' or (context == 'battle' and self.hud_visible)

    def poll(self, measure, artillery_measure=True):
        self.measurements.append(measure)
        battle = self.player.arena is not None
        measured = measure and battle and (artillery_measure or self.mode not in ('arty', 'strategic'))
        distance = self.distance if measured else None
        return {'context': 'battle' if battle else 'garage', 'battle_eligible': battle,
                'mode': self.mode, 'reason': 'ok' if distance is not None else 'measurement_disabled',
                'available': distance is not None, 'distance_m': distance}

    def tick(self, elapsed=0.25):
        self.now += elapsed
        self.runtime._tick(self.runtime.generation)
        if self.runtime._error_streak:
            raise AssertionError('Unexpected runtime tick failure in the test fixture')


class RuntimePollingCases(object):
    def test_disabled_mod_refreshes_for_ctrl_without_polling_while_idle(self):
        scenario = self.make_polling_scenario(enabled=False)
        scenario.tick()
        self.assertEqual([False], scenario.measurements)
        for _ in range(4):
            scenario.tick()
        self.assertEqual([False], scenario.measurements)

        scenario.ctrl = True
        scenario.tick()
        self.assertEqual([False, False], scenario.measurements)
        scenario.ctrl = False
        scenario.tick()
        self.assertEqual([False, False], scenario.measurements)

    def test_entering_battle_waits_for_the_hud_before_measuring(self):
        scenario = self.make_polling_scenario(enabled=True)
        scenario.enter_garage()
        scenario.tick()
        scenario.enter_battle()
        scenario.hud_visible = False
        scenario.tick()
        self.assertEqual([False, False], scenario.measurements)

        scenario.hud_visible = True
        scenario.tick(0.01)
        self.assertEqual([False, False, True], scenario.measurements)
