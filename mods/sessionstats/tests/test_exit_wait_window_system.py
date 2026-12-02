"""Verify asynchronous window cleanup using fictional processes."""
from __future__ import absolute_import, unicode_literals

import unittest

from test_exit_wait import Clock, Scheduler, State
from grz_session_stats.exit_wait_window import OwnerWindowLease
from grz_session_stats.exit_wait_window_system import SystemWindowLease, _MAX_POLLS


_TARGET = (638990000000000000, 11, 12, 13, 1)
_MINIMIZED = b'target 638990000000000000 11 12 13 1\r\nminimized\r\n'


class Process(object):
    def __init__(self):
        self.output = None
        self.terminated = False

    def poll(self):
        return None if self.output is None else 0

    def communicate(self):
        if self.output is None:
            raise AssertionError('The game thread must not wait on a running process')
        return self.output, b''

    def terminate(self):
        self.terminated = True
        self.output = b''


class SystemWindowLeaseTest(unittest.TestCase):
    def setUp(self):
        self.scheduler = Scheduler(Clock())
        self.commands = []
        self.processes = []

        def launch(target):
            self.commands.append(target)
            process = Process()
            self.processes.append(process)
            return process

        self.system = SystemWindowLease(self.scheduler.schedule, launch=launch)

    def test_owner_uses_system_path_only_during_wait_when_ctypes_is_unavailable(self):
        player = object()
        bw = State(player=lambda: player, getWindowMode=lambda: 2)
        snapshot = dict(account=('EU:7', id(player), 2, 3), mode='account',
                        ready=True, hangar_stable=True)
        lease = OwnerWindowLease(bw)
        lease._backend_tried = True
        lease._system = self.system

        self.assertTrue(lease.prepare(snapshot))
        self.assertEqual([], self.commands)
        self.assertTrue(lease.suspend(snapshot))
        self.assertEqual([None], self.commands)
        self.processes[-1].output = _MINIMIZED
        self.scheduler.run()
        self.assertTrue(lease.maintain(snapshot))
        self.assertEqual([None], self.commands)
        self.assertTrue(lease.restore())
        self.assertEqual([None, _TARGET], self.commands)
        self.processes[-1].output = b'already_restored\n'
        self.scheduler.run()
        self.assertTrue(lease.restore())
        self.assertEqual([None, _TARGET], self.commands)

    def test_cancel_during_minimize_queues_exact_restore_after_completion(self):
        self.assertTrue(self.system.suspend())
        self.assertTrue(self.system.restore())
        self.scheduler.run()
        self.assertEqual([None], self.commands)
        self.processes[-1].output = _MINIMIZED
        self.scheduler.run()
        self.assertEqual([None, _TARGET], self.commands)
        self.processes[-1].output = b'restored\n'
        self.scheduler.run()
        self.assertFalse(self.system.failed)
        self.assertFalse(self.scheduler.jobs)

    def test_window_already_minimized_does_not_get_a_restore_command(self):
        self.assertTrue(self.system.suspend())
        self.processes[-1].output = b'already_minimized\n'
        self.scheduler.run()
        self.assertTrue(self.system.restore())
        self.assertEqual([None], self.commands)

    def test_stalled_command_is_reaped_without_waiting_on_the_game_thread(self):
        self.assertTrue(self.system.suspend())
        for _ in range(_MAX_POLLS + 1):
            self.scheduler.run()
        self.assertTrue(self.processes[-1].terminated)
        self.assertTrue(self.system.failed)
        self.assertFalse(self.scheduler.jobs)
        self.assertTrue(self.system.restore())
        self.assertEqual([None], self.commands)
