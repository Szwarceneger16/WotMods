"""Exercise the exit flow with fictional battles and an in-memory game API."""
from __future__ import absolute_import, unicode_literals

import unittest

from test_exit_wait import BigWorld, Clock, Dialog, Render, Scheduler, State
from grz_session_stats.exit_wait_runtime import ExitWaitRuntime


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
        self.exit.track(self.account, int(self.arena))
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

    def test_ignores_older_history_when_this_launch_has_no_pending_battles(self):
        self.rows[self.arena] = {'complete': False}
        self.assertEqual(self.world.quit(), 'native-return')
        self.assertFalse(self.dialog.shows)

    def test_quit_is_native_in_replay_or_if_live_account_does_not_match(self):
        self.exit.track(self.account, self.arena)
        self.replay = True
        self.assertEqual(self.world.quit(), 'native-return')
        self.replay = False
        self.native_account = 'EU:8'
        self.assertEqual(self.world.quit(), 'native-return')
        self.assertFalse(self.dialog.shows)


if __name__ == '__main__':
    unittest.main()
