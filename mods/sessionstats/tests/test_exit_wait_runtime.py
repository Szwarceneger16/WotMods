"""Exercise the exit flow with fictional battles and an in-memory game API."""
from __future__ import absolute_import, unicode_literals

import json
import sys
import unittest

from test_exit_wait import BigWorld, Clock, Dialog, Render, Scheduler, State
from grz_session_stats.exit_wait_runtime import ExitWaitRuntime
from grz_session_stats.exit_wait_view import ExitWaitWindow
from grz_session_stats.localization import Localizer, SUPPORTED, bundled_catalog, message
from grz_session_stats.runtime import GameAPI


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


class ExitWaitGameAPITests(unittest.TestCase):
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
