"""Exercise the exit flow with fictional battles and an in-memory game API."""
from __future__ import absolute_import, unicode_literals

import json
import sys
import types
import unittest

from test_exit_wait import BigWorld, Clock, Dialog, Render, Scheduler, State
from grz_session_stats.exit_wait_bonus import CONFIRM_SECONDS, ELIGIBILITY_SECONDS, NativeExitBonus
from grz_session_stats.exit_wait_runtime import ExitWaitRuntime, LiveBattleDamage
from grz_session_stats.exit_wait_view import ExitWaitWindow, build_window_class, _clean_model
from grz_session_stats.localization import Localizer, SUPPORTED, bundled_catalog, message
from grz_session_stats.runtime import GameAPI


class DamageEvent(object):
    def __init__(self):
        self.handlers = []

    def __iadd__(self, handler):
        self.handlers.append(handler)
        return self

    def __isub__(self, handler):
        self.handlers.remove(handler)
        return self

    def fire(self):
        for handler in list(self.handlers):
            handler({})


class ExitWaitRuntimeTests(unittest.TestCase):
    def setUp(self):
        self.clock = Clock()
        self.timer = Scheduler(self.clock)
        self.dialog = Dialog()
        self.render = Render()
        self.world = BigWorld()
        self.account = 'EU:7'
        self.arena = '610001234567'
        self.replay = False
        self.native_account = self.account
        self.rows = {}
        self.service = State(account_key=self.account, _state={'account_key': self.account, 'battles': self.rows},
                             loading=False, last_error=None, _closed=False,
                             store=State(directory='history-fixture', read_only=False))
        self.events = []
        api = State(bw=self.world, schedule=self.timer.schedule, cancel=self.timer.cancel,
                    exit_wait_state=lambda: ('account', id(self.world.current), True),
                    exit_wait_menu_class=lambda: None, is_replay=lambda: self.replay, notify=self.events.append)
        runtime = State(api=api, running=True, active_key=self.account, active_service=self.service,
                        services={self.account: self.service}, _native_account=lambda: self.native_account,
                        _lifecycle=object(), _processing={}, _bonus_account_key=None, inflight={},
                        _observed_arenas=set(),
                        _localizer=State(messages={}))
        self.runtime = runtime
        self.exit = ExitWaitRuntime(runtime, 'fixture-launch', self.dialog, self.clock)
        self.exit.controller.render = self.render
        self.exit.ensure()
        self.addCleanup(self.exit.close)
        self.exit.reports = State(begin_wait=self.begin_wait, finish_wait=self.finish_wait,
                                  awaiting_notice=lambda *_: False)

    def begin_wait(self, token, arenas):
        self.assertEqual(token[0], self.account)
        self.assertEqual(arenas, [self.arena])
        self.events.append('wait')

    def finish_wait(self, route, token, directory, saved, still_current):
        if route != 'complete':
            return
        self.assertFalse(self.world.quits)
        self.assertEqual(token[0], self.account)
        self.assertEqual(directory, 'history-fixture')
        self.assertTrue(saved(self.arena))
        self.assertTrue(still_current())
        self.events.append('archive')

    def test_waits_for_saved_result_then_archives_before_native_quit(self):
        self.runtime._observed_arenas.add((self.account, self.arena))
        self.assertIsNone(self.world.quit())
        self.assertEqual(self.dialog.shows[-1]['pending_count'], 1)
        self.assertTrue(self.dialog.action('wait'))
        self.timer.run()
        self.rows[self.arena] = {'_result_seen': True, 'complete': True, 'outcome': 'win'}
        self.runtime._processing[self.account] = 1
        self.timer.run()
        self.assertEqual(self.events, ['wait'])
        self.assertFalse(self.world.quits)
        self.runtime._processing.clear()
        self.timer.run()
        self.assertFalse(self.world.quits)
        self.timer.run()
        self.assertEqual(self.events, ['wait', 'archive'])
        self.assertEqual(len(self.world.quits), 1)

    def test_zero_pending_prompt_can_wait_until_processing_finishes(self):
        self.exit.reports = None
        self.runtime._observed_arenas.add((self.account, self.arena))
        self.world.quit()
        self.rows[self.arena] = {'_result_seen': True, 'complete': True, 'outcome': 'win'}
        self.runtime._processing[self.account] = 1
        self.timer.run()
        prompt = self.dialog.updates[-1]
        self.assertEqual((prompt['state'], prompt['pending_count']), ('prompt', 0))

        window = ExitWaitWindow()
        window._window = object()
        window._generation = 1
        window._spec = prompt
        window._on_action = self.dialog.action
        self.assertTrue(window._dispatch(1, {'action': 'wait', 'generation': '1'}))
        self.timer.run()
        self.assertFalse(self.world.quits)
        self.runtime._processing.clear()
        self.timer.run()
        self.assertFalse(self.world.quits)
        self.timer.run()
        self.assertEqual(len(self.world.quits), 1)

    def test_ignores_older_history_when_this_launch_has_no_pending_battles(self):
        self.rows[self.arena] = {'complete': False}
        self.assertEqual(self.world.quit(), 'native-return')
        self.assertFalse(self.dialog.shows)

    def test_pending_result_observed_without_avatar_event_can_open_prompt(self):
        self.runtime._observed_arenas.add((self.account, self.arena))
        self.rows[self.arena] = {'_result_seen': True, 'complete': False, 'outcome': 'win'}
        self.assertIsNone(self.world.quit())
        self.assertEqual(self.dialog.shows[-1]['pending_count'], 1)
        self.assertFalse(self.world.quits)

    def test_menu_is_installed_even_when_engine_quit_cannot_be_wrapped(self):
        class Menu(object):
            def quitClick(self):
                return 'native-confirmation'

        self.exit.quit.ensure = lambda: False
        self.runtime.api.exit_wait_menu_class = lambda: Menu
        self.exit.ensure()
        self.assertIsNotNone(self.exit.menu)
        self.assertIsNotNone(self.exit.menu.wrapper)

    def test_quit_is_native_in_replay_or_if_live_account_does_not_match(self):
        self.runtime._observed_arenas.add((self.account, self.arena))
        self.replay = True
        self.assertEqual(self.world.quit(), 'native-return')
        self.replay = False
        self.native_account = 'EU:8'
        self.assertEqual(self.world.quit(), 'native-return')
        self.assertFalse(self.dialog.shows)

    def test_live_account_is_rechecked_after_reading_the_garage_state(self):
        self.runtime._observed_arenas.add((self.account, self.arena))

        def switch_account():
            self.native_account = 'EU:8'
            return 'account', id(self.world.current), True

        self.runtime.api.exit_wait_state = switch_account
        self.assertEqual(self.world.quit(), 'native-return')
        self.assertFalse(self.dialog.shows)

    def enable_bonuses(self, quota=1, three_battles=False):
        self.exit.reports = None
        self.other = '610009999999'
        self.runtime._observed_arenas.update(((self.account, self.arena), (self.account, self.other)))
        self.rows[self.arena] = {'started_at': 2, 'vehicle_name': 'Tank A', 'map_name': 'Map A'}
        self.rows[self.other] = {'started_at': 1, 'vehicle_name': 'Tank B', 'map_name': 'Map B'}
        self.applied, self.requests = [], []
        self.reports = {self.arena: object(), self.other: object()}
        self.status = {self.arena: 'ready', self.other: 'ready'}
        if three_battles:
            self.third = '610009999998'
            self.runtime._observed_arenas.add((self.account, self.third))
            self.rows[self.third] = {'started_at': 3, 'vehicle_name': 'Tank C', 'map_name': 'Map C'}
            self.reports[self.third] = object()
            self.status[self.third] = 'ready'
        self.quota = quota
        self.exit.controller.bonuses.native = State(
            quota=lambda: self.quota, report=lambda account, arena: self.reports.get(arena),
            request_report=lambda arena, callback: self.requests.append((arena, callback)),
            eligibility=lambda arena, report: self.status[arena], apply=self.applied.append,
            refresh_if_applied=lambda *args: None)

    def choose_bonuses(self, order, quota, selected=None):
        return self.dialog.action('wait', order, quota, order[:quota] if selected is None else selected)

    def finish(self, arena, outcome='win'):
        self.rows[arena].update(_result_seen=True, complete=True, outcome=outcome, xp_received=500)

    def confirm_bonus(self, arena):
        self.rows[arena].update(xp_bonus_applied=True, xp_received=1500)

    def test_three_battles_two_bonuses_respects_selected_priorities_and_leaves_third_unused(self):
        self.enable_bonuses(quota=2, three_battles=True)
        self.world.quit()
        bonus = self.dialog.shows[-1]['bonus']
        order = self.other, self.arena, self.third
        self.assertEqual(bonus['quota'], 2)
        self.assertEqual(tuple(row[1] for row in bonus['battles']), order)
        self.assertTrue(self.choose_bonuses(order, 2))
        self.finish(self.third)
        self.finish(self.arena)
        self.timer.run()
        self.assertEqual(self.applied, [])
        self.finish(self.other, 'loss')
        self.timer.run()
        self.assertEqual(self.applied, [self.arena])
        self.assertTrue(self.dialog.updates[-1]['bonus_busy'])
        self.timer.run()
        self.assertFalse(self.world.quits)
        self.confirm_bonus(self.arena)
        self.timer.run()
        self.timer.run()
        self.timer.run()
        self.assertEqual(len(self.world.quits), 1)
        self.assertEqual(self.applied, [self.arena])

    def test_three_battles_two_bonuses_can_opt_into_only_one_battle(self):
        self.enable_bonuses(quota=2, three_battles=True)
        self.world.quit()
        order = self.other, self.arena, self.third
        self.assertTrue(self.choose_bonuses(order, 2, selected=(self.arena,)))
        self.finish(self.arena)
        self.finish(self.third)
        self.timer.run()
        self.assertEqual(self.applied, [self.arena])
        self.confirm_bonus(self.arena)
        self.finish(self.other)
        self.timer.run()
        self.timer.run()
        self.timer.run()
        self.assertEqual(self.applied, [self.arena])
        self.assertEqual(len(self.world.quits), 1)

    def test_reordered_wins_use_only_the_quota_the_user_saw(self):
        self.enable_bonuses()
        self.world.quit()
        self.finish(self.other)
        self.finish(self.arena)
        self.quota = 2
        self.timer.run()
        self.assertEqual(self.dialog.updates[-1]['bonus']['quota'], 2)
        self.assertTrue(self.choose_bonuses((self.arena, self.other), 1))
        self.timer.run()
        self.assertEqual(self.applied, [self.arena])
        self.confirm_bonus(self.arena)
        self.timer.run()
        self.timer.run()
        self.timer.run()
        self.assertEqual(len(self.world.quits), 1)
        self.assertEqual(self.applied, [self.arena])

    def test_two_bonuses_are_applied_only_after_each_previous_save(self):
        self.enable_bonuses(quota=2, three_battles=True)
        self.world.quit()
        self.assertTrue(self.choose_bonuses((self.other, self.arena, self.third), 2))
        self.finish(self.other)
        self.finish(self.arena)
        self.finish(self.third)
        self.timer.run()
        self.timer.run()
        self.assertEqual(self.applied, [self.other])
        self.confirm_bonus(self.other)
        self.timer.run()
        self.timer.run()
        self.assertEqual(self.applied, [self.other, self.arena])
        self.assertFalse(self.world.quits)

    def test_returning_to_garage_preserves_previous_bonus_until_saved(self):
        self.enable_bonuses(quota=2)
        self.world.quit()
        self.assertTrue(self.choose_bonuses((self.other, self.arena), 2))
        self.finish(self.other)
        self.timer.run()
        self.assertEqual(self.applied, [self.other])
        self.assertTrue(self.dialog.action('cancel'))
        self.world.quit()
        self.assertIsNone(self.dialog.shows[-1]['bonus']['quota'])
        self.confirm_bonus(self.other)
        self.quota = 1
        self.timer.run()
        bonus = self.dialog.updates[-1]['bonus']
        self.assertEqual(bonus['quota'], 1)
        self.assertEqual([row[1] for row in bonus['battles']], [self.arena])
        self.assertTrue(self.choose_bonuses((self.arena,), 1))
        self.finish(self.arena)
        self.timer.run()
        self.assertEqual(self.applied, [self.other, self.arena])

    def test_exit_without_pending_battles_can_resume_bonus_confirmation(self):
        self.enable_bonuses(quota=2)
        self.world.quit()
        self.assertTrue(self.choose_bonuses((self.other, self.arena), 2))
        self.finish(self.other)
        self.finish(self.arena)
        self.timer.run()
        self.assertEqual(self.applied, [self.other])
        self.assertTrue(self.dialog.action('return_to_garage'))

        self.assertIsNone(self.world.quit())
        prompt = self.dialog.shows[-1]
        self.assertEqual((prompt['state'], prompt['pending_count']), ('prompt', 0))
        self.assertTrue(prompt['bonus_busy'])
        self.assertIsNone(prompt['bonus']['quota'])
        localizer = Localizer('pl')
        window = ExitWaitWindow(localizer=lambda: localizer)
        window._spec = _clean_model(prompt)
        self.assertEqual(json.loads(window._payload())['body'], localizer.text('exit_wait.body_bonus'))
        self.assertTrue(self.dialog.action('wait'))
        self.timer.run()
        self.assertFalse(self.world.quits)

        self.confirm_bonus(self.other)
        for _ in range(3):
            self.timer.run()
        self.assertEqual(len(self.world.quits), 1)
        self.assertEqual(self.applied, [self.other])

    def test_bonus_saved_after_cancelling_allows_normal_exit(self):
        self.enable_bonuses()
        self.world.quit()
        self.assertTrue(self.choose_bonuses((self.other, self.arena), 1))
        self.finish(self.other)
        self.finish(self.arena)
        self.timer.run()
        self.assertEqual(self.applied, [self.other])
        self.assertTrue(self.dialog.action('return_to_garage'))
        self.confirm_bonus(self.other)

        self.assertEqual(self.world.quit(), 'native-return')
        self.assertEqual(len(self.dialog.shows), 1)

    def test_no_consent_or_current_quota_means_no_bonus_action(self):
        for selected in (False, True):
            self.enable_bonuses(quota=2, three_battles=True)
            self.world.quit()
            self.finish(self.other)
            self.finish(self.arena)
            self.finish(self.third)
            if selected:
                self.quota = 0
                self.timer.run()
                self.assertEqual(self.dialog.updates[-1]['bonus']['quota'], 0)
                self.assertTrue(self.choose_bonuses((self.arena, self.other, self.third), 2))
            else:
                self.assertTrue(self.dialog.action('wait'))
            self.timer.run()
            self.assertEqual(self.applied, [])
        self.assertEqual(len(self.world.quits), 2)

    def test_temporary_quota_failure_preserves_order_until_both_bonuses_are_saved(self):
        self.enable_bonuses(quota=2, three_battles=True)
        self.world.quit()
        order = self.arena, self.other, self.third
        self.assertTrue(self.choose_bonuses(order, 2))
        for arena in reversed(order):
            self.finish(arena)

        self.quota = None
        for _ in range(2):
            self.clock.value += CONFIRM_SECONDS
            self.timer.run()
            self.assertEqual(self.exit.controller.model()['state'], 'waiting')
        self.assertFalse(self.applied)
        self.assertFalse(self.world.quits)

        self.quota = 2
        self.timer.run()
        self.assertEqual(self.applied, [self.arena])
        self.confirm_bonus(self.arena)

        self.quota = None
        self.timer.run()
        self.timer.run()
        self.assertEqual(self.exit.controller.model()['state'], 'waiting')
        self.assertEqual(self.applied, [self.arena])
        self.assertFalse(self.world.quits)

        self.quota = 1
        self.timer.run()
        self.assertEqual(self.applied, [self.arena, self.other])
        self.assertFalse(self.world.quits)
        self.confirm_bonus(self.other)
        for _ in range(3):
            self.timer.run()
        self.assertEqual(len(self.world.quits), 1)
        self.assertEqual(self.applied, [self.arena, self.other])

    def test_missing_quota_keeps_the_last_known_count_within_the_same_prompt(self):
        self.enable_bonuses(quota=2)
        self.world.quit()
        self.assertEqual(self.dialog.shows[-1]['bonus']['quota'], 2)

        self.quota = None
        self.timer.run()
        self.assertEqual(self.dialog.updates[-1]['bonus']['quota'], 2)
        self.assertTrue(self.dialog.action('return_to_garage'))

        self.world.quit()
        self.assertIsNone(self.dialog.shows[-1]['bonus']['quota'])

    def test_confirmed_zero_quota_after_selection_allows_exit(self):
        self.enable_bonuses()
        self.world.quit()
        self.assertTrue(self.choose_bonuses((self.other, self.arena), 1))
        self.finish(self.other)
        self.finish(self.arena)
        self.quota = 0

        self.timer.run()
        self.timer.run()
        self.assertFalse(self.applied)
        self.assertEqual(len(self.world.quits), 1)

    def test_one_missing_native_report_requested_then_next_win_can_get_bonus(self):
        self.enable_bonuses(quota=2)
        self.reports.pop(self.other)
        self.world.quit()
        self.assertTrue(self.choose_bonuses((self.other, self.arena), 2))
        self.finish(self.other)
        self.finish(self.arena)
        self.timer.run()
        self.timer.run()
        self.assertEqual([arena for arena, unused in self.requests], [self.other])
        self.assertEqual(self.applied, [])
        self.requests[0][1](False)
        self.timer.run()
        self.assertEqual(self.applied, [self.arena])

    def test_native_eligibility_can_catch_up_after_the_result(self):
        self.enable_bonuses()
        self.status[self.other] = 'sync'
        self.world.quit()
        self.assertTrue(self.choose_bonuses((self.other, self.arena), 1))
        self.finish(self.other)
        self.finish(self.arena)
        self.timer.run()
        self.timer.run()
        self.assertEqual(self.applied, [])
        self.status[self.other] = 'ready'
        self.timer.run()
        self.assertEqual(self.applied, [self.other])

    def test_persistent_native_restriction_passes_to_next_win(self):
        self.enable_bonuses(quota=2)
        self.status[self.other] = 'sync'
        self.world.quit()
        self.assertTrue(self.choose_bonuses((self.other, self.arena), 2))
        self.finish(self.other)
        self.finish(self.arena)
        self.timer.run()
        self.clock.value += ELIGIBILITY_SECONDS
        self.timer.run()
        self.assertEqual(self.applied, [self.arena])

    def test_unconfirmed_bonus_never_gets_retried_or_closes_game(self):
        self.enable_bonuses(quota=2)
        self.world.quit()
        self.assertTrue(self.choose_bonuses((self.other, self.arena), 2))
        self.finish(self.other)
        self.timer.run()
        self.assertEqual(self.applied, [self.other])
        self.clock.value += CONFIRM_SECONDS
        self.timer.run()
        self.assertEqual(self.exit.controller.model()['reason'], 'bonus_failed')
        self.assertFalse(self.world.quits)
        self.world.quit()
        self.assertIsNone(self.dialog.shows[-1]['bonus']['quota'])

    def test_invalid_priorities_and_cancellation_never_apply_bonus(self):
        self.enable_bonuses()
        self.world.quit()
        window = ExitWaitWindow()
        window._window = object()
        window._generation = 1
        window._spec = self.dialog.shows[-1]
        window._on_action = self.dialog.action
        choice = {'action': 'wait', 'generation': '1', 'bonusQuota': '1', 'bonusSelected': self.other}
        self.assertFalse(window._dispatch(1, dict(choice, bonusOrder=self.arena + ',' + self.arena)))
        self.assertFalse(window._dispatch(1, dict(choice, bonusOrder='-1,' + self.arena)))
        self.assertFalse(window._dispatch(1, dict(choice, bonusOrder=self.other + ',' + self.arena,
                                                  bonusSelected=self.arena)))
        self.assertTrue(window._dispatch(1, dict(choice, bonusOrder=self.other + ',' + self.arena)))
        self.assertTrue(self.dialog.action('cancel'))
        self.finish(self.other)
        self.finish(self.arena)
        self.assertEqual(self.applied, [])
        self.assertFalse(self.timer.jobs)

    def test_native_account_is_checked_again_after_reading_bonus_eligibility(self):
        self.enable_bonuses()

        def eligibility(*args):
            self.native_account = 'EU:8'
            return 'ready'

        self.exit.controller.bonuses.native.eligibility = eligibility
        self.world.quit()
        self.assertTrue(self.choose_bonuses((self.other, self.arena), 1))
        self.finish(self.other)
        self.timer.run()
        self.timer.run()
        self.assertEqual(self.applied, [])
        self.assertEqual(self.exit.controller.model()['reason'], 'disconnected')

    def test_native_report_must_match_both_the_account_and_the_arena(self):
        arena = int(self.arena)
        bundle = State(results={'arenaUniqueID': arena, 'personal': {'avatar': {'accountDBID': 7}}},
                       reusable=State(arenaUniqueID=arena))
        self.runtime.api.posted_bundle = lambda _: bundle
        native = NativeExitBonus(self.runtime)
        self.assertIs(native.report((self.account,), self.arena), bundle)
        with self.assertRaises(ValueError):
            native.report(('EU:8',), self.arena)
        bundle.reusable.arenaUniqueID += 1
        with self.assertRaises(ValueError):
            native.report((self.account,), self.arena)

    def test_exit_payload_keeps_numeric_pending_count_and_upgrades_damage_estimate_to_report(self):
        self.enable_bonuses(quota=2, three_battles=True)
        self.rows[self.arena]['vehicle_id'] = 7
        self.service.expected_table = State(values={'7': {
            'damage': 1000, 'frags': 1, 'spots': 1, 'defense': 1, 'wins': 0.5
        }})
        self.service.battle_rating = lambda arena: {'status': 'pending'}
        events = DamageEvent()
        self.runtime.api.exit_wait_damage_source = lambda arena: (events, lambda: 1000)
        self.exit.live_damage.track((self.account, self.arena))
        self.world.quit()
        window = ExitWaitWindow(localizer=lambda: Localizer('pl'))
        window._generation = 1
        window._spec = _clean_model(self.dialog.shows[-1])
        payload = json.loads(window._payload())
        self.assertEqual(payload['pending_count'], 3)
        self.assertIsInstance(payload['pending_count'], int)
        self.assertEqual(payload['bonus']['quota'], 2)
        self.assertIn('2', payload['bonus']['count'])
        self.assertEqual(payload['messages']['bonus_to_assign'], 'Premie do przydzielenia: {0} z {1}')
        rows = dict((battle['id'], battle) for battle in payload['bonus']['battles'])
        self.assertEqual(rows[self.arena]['wn8'], 980)
        self.assertEqual(payload['messages']['wn8'], 'WN8')
        self.assertTrue(rows[self.arena]['wn8_hint'])
        self.assertNotIn('wn8', rows[self.other])

        self.finish(self.arena)
        self.service.battle_rating = lambda arena: (
            {'status': 'ready', 'wn8': 2250.4} if arena == self.arena else {'status': 'pending'})
        self.timer.run()
        window._spec = _clean_model(self.dialog.updates[-1])
        payload = json.loads(window._payload())
        self.assertEqual(payload['pending_count'], 2)
        row = next(battle for battle in payload['bonus']['battles'] if battle['id'] == self.arena)
        self.assertEqual(row['wn8'], 2250)
        self.assertNotIn('wn8_hint', row)


class ExitWaitGameAPITests(unittest.TestCase):
    def test_live_damage_uses_own_vehicle_and_ignores_spectator_and_retired_callbacks(self):
        key = ('EU:7', '610001234567')
        avatar = State(arenaUniqueID=int(key[1]), playerVehicleID=11)
        sample = State(vehicle=11, damage=720, player=avatar)
        totals = DamageEvent()
        efficiency = State(onTotalEfficiencyUpdated=totals, getTotalEfficiency=lambda kind: sample.damage)
        locator = State(personalEfficiencyCtrl=efficiency,
                        vehicleState=State(getControllingVehicleID=lambda: sample.vehicle))
        session = State(shared=locator, getArenaDP=lambda: State(getPlayerVehicleID=lambda: 11))
        modules = dict((name, types.ModuleType(str(name))) for name in
                       ('gui', 'gui.battle_control', 'gui.battle_control.battle_constants', 'helpers',
                        'skeletons', 'skeletons.gui', 'skeletons.gui.battle_session'))
        for name, module in modules.items():
            parent, _, attribute = name.rpartition('.')
            if parent:
                modules[parent].__path__ = []
                setattr(modules[parent], attribute, module)
        modules['gui.battle_control.battle_constants'].PERSONAL_EFFICIENCY_TYPE = State(DAMAGE=3)
        modules['helpers'].dependency = State(instance=lambda interface: session)
        modules['skeletons.gui.battle_session'].IBattleSessionProvider = object()
        previous = dict((name, sys.modules.get(name)) for name in modules)
        sys.modules.update(modules)
        try:
            api = GameAPI.__new__(GameAPI)
            api.bw = State(player=lambda: sample.player)
            self.assertIsNotNone(api.exit_wait_damage_source(key[1]))
            tracker = LiveBattleDamage(api)
            tracker.track(key)
            self.assertEqual(tracker.get(key), 720)
            sample.damage = 1030
            totals.fire()
            self.assertEqual(tracker.get(key), 1030)
            sample.vehicle, sample.damage = 12, 3400
            totals.fire()
            self.assertEqual(tracker.get(key), 1030)

            old_sample = totals.handlers[0]
            tracker.detach()
            sample.vehicle = 11
            old_sample({})
            self.assertEqual(tracker.get(key), 1030)
            self.assertEqual(totals.handlers, [])
        finally:
            for name, old in previous.items():
                if old is None:
                    sys.modules.pop(name, None)
                else:
                    sys.modules[name] = old

    def test_live_account_subclass_does_not_depend_on_private_result_cache(self):
        class PlayerAccount(object):
            databaseID = 7

        class LobbyPlayer(PlayerAccount):
            pass

        previous = sys.modules.get('Account')
        sys.modules['Account'] = State(PlayerAccount=PlayerAccount)
        try:
            player = LobbyPlayer()
            api = GameAPI.__new__(GameAPI)
            api.bw = State(player=lambda: player)
            mode, identity, unused = api.exit_wait_state()
            self.assertEqual((mode, identity), ('account', id(player)))
            player.arena = object()
            self.assertEqual(api.exit_wait_state()[0], 'battle')
            api.bw = State(player=lambda: State(databaseID=7))
            self.assertEqual(api.exit_wait_state()[0], 'none')
        finally:
            if previous is None:
                sys.modules.pop('Account', None)
            else:
                sys.modules['Account'] = previous


class ExitWaitNativeWindowTests(unittest.TestCase):
    def test_return_button_closes_dialog_before_dispatching_to_the_controller(self):
        calls = []
        window = ExitWaitWindow()
        window._window = object()
        window._spec = {'state': 'prompt'}
        window._on_action = calls.append
        window.close = lambda: calls.append('close')
        self.assertTrue(window._dispatch(0, {'action': 'return_to_garage', 'generation': '0'}))
        self.assertEqual(calls, ['close', 'return_to_garage'])

    def test_modal_uses_the_native_fullscreen_window_at_the_top_layer(self):
        class FakeWindow(object):
            def __init__(self, flags, **settings):
                self.flags, self.settings = flags, settings

            def show(self, focus):
                self.focused = focus

        modules = dict((name, types.ModuleType(str(name))) for name in
                       ('frameworks', 'frameworks.wulf', 'gui', 'gui.impl', 'gui.impl.pub'))
        for name in ('frameworks', 'gui', 'gui.impl'):
            modules[name].__path__ = []
        flags = State(DIALOG=1, WINDOW_MODAL=2, WINDOW_FULLSCREEN=4)
        modules['frameworks.wulf'].WindowFlags = flags
        modules['frameworks.wulf'].WindowLayer = State(TOP_WINDOW=7)
        modules['gui.impl.pub'].WindowImpl = FakeWindow
        previous = dict((name, sys.modules.get(name)) for name in modules)
        sys.modules.update(modules)
        try:
            window_class = build_window_class()
            parent, content = object(), object()
            native = window_class(content, parent, lambda unused: True, lambda unused: None)
            self.assertEqual(native.flags, flags.DIALOG | flags.WINDOW_MODAL | flags.WINDOW_FULLSCREEN)
            self.assertEqual(native.settings['layer'], 7)
            self.assertIs(native.settings['parent'], parent)
            self.assertIs(native.settings['content'], content)
            native._onReady()
            self.assertTrue(native.focused)
        finally:
            for name, old in previous.items():
                if old is None:
                    sys.modules.pop(name, None)
                else:
                    sys.modules[name] = old


class ExitWaitLocaleTests(unittest.TestCase):
    def test_all_dialog_states_follow_the_selected_mod_language(self):
        catalog = bundled_catalog()
        localizer = [None]
        window = ExitWaitWindow(localizer=lambda: localizer[0])
        cases = (
            ('prompt', 2, '', 'body_prompt'),
            ('waiting', 2, '', 'body_waiting'),
            ('waiting', 0, '', 'body_saving'),
            ('error', 2, 'save_failed', 'body_error'),
        )
        for language in SUPPORTED:
            localizer[0] = Localizer(language, catalog=catalog)
            entries = catalog[language]
            for state, count, reason, body in cases:
                window._spec = {'state': state, 'pending_count': count, 'reason': reason}
                payload = json.loads(window._payload())
                self.assertEqual(payload['language'], language)
                self.assertEqual(payload['title'], entries['exit_wait.title_' + state])
                self.assertEqual(payload['body'], entries['exit_wait.' + body])
                self.assertEqual(payload['reason'], entries['exit_wait.reason.' + reason] if reason else '')
                for key in ('pending', 'wait', 'quit_now', 'cancel', 'close', 'hint', 'connection_error'):
                    self.assertEqual(payload['messages'][key], entries['exit_wait.' + key])

    def test_auto_follows_the_game_and_fallback_uses_the_same_english_catalog(self):
        window = ExitWaitWindow()
        window._spec = {'state': 'prompt', 'pending_count': 1, 'reason': ''}
        payload = json.loads(window._payload())
        self.assertEqual(payload['language'], 'en')
        self.assertEqual(payload['title'], message('exit_wait.title_prompt'))
        automatic = ExitWaitWindow(localizer=lambda: Localizer('auto', client_language='fr-FR'))
        automatic._spec = window._spec
        self.assertEqual(json.loads(automatic._payload())['language'], 'fr')


if __name__ == '__main__':
    unittest.main()
