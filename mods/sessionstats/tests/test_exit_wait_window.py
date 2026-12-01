"""Verify window leases with a fictional Win32 window and game account."""
from __future__ import absolute_import, unicode_literals

import unittest

from test_exit_wait import State
from grz_session_stats.exit_wait_window import OwnerWindowLease, _WindowsBackend


class DesktopWindow(_WindowsBackend):
    def __init__(self, show=1, minimized=False, maximized=False):
        self.u = self
        self.state = (11, 12, 13, 'fixture', show, minimized, maximized, (20, 30, 600, 450))
        self.previous = None
        self.commands = []

    def _read(self, hwnd):
        if hwnd != self.state[0]:
            raise ValueError('fixture_invalid_window')
        return self.state

    def pick(self):
        return self.state

    def ShowWindow(self, hwnd, command):
        state = self._read(hwnd)
        self.commands.append(command)
        if command == 6:
            self.previous = state
            self.state = state[:4] + (2, True, False, state[7])
        elif command == 4:
            self.state = self.previous
        else:
            raise AssertionError('unexpected_show_command')


class OwnerWindowLeaseTest(unittest.TestCase):
    def setUp(self):
        player = object()
        self.bw = State(player=lambda: player, getWindowMode=lambda: 2)
        self.snapshot = dict(account=('EU:7', id(player), 2, 3), mode='account',
                             ready=True, hangar_stable=True)

    def test_normal_and_maximized_windows_restore_to_the_previous_placement(self):
        for show, maximized in ((1, False), (3, True)):
            window = DesktopWindow(show, maximized=maximized)
            lease = OwnerWindowLease(self.bw, backend=window)
            original = window.state
            self.assertTrue(lease.prepare(self.snapshot))
            self.assertEqual([], window.commands)
            self.assertTrue(lease.suspend(self.snapshot))
            self.assertEqual((2, True, False), window.state[4:7])
            self.assertTrue(lease.restore())
            self.assertEqual(original, window.state)
            self.assertEqual([6, 4], window.commands)

    def test_manual_restore_is_respected_for_the_rest_of_the_wait(self):
        window = DesktopWindow(3, maximized=True)
        lease = OwnerWindowLease(self.bw, backend=window)
        self.assertTrue(lease.suspend(self.snapshot))
        window.state = window.previous
        self.assertTrue(lease.maintain(self.snapshot))
        self.assertTrue(lease.suspend(self.snapshot))
        self.assertTrue(lease.restore())
        self.assertEqual([6], window.commands)
        self.assertEqual(1, lease.status()['exit_wait_window_user_restored'])

    def test_window_already_minimized_by_the_user_stays_minimized(self):
        window = DesktopWindow(2, minimized=True)
        lease = OwnerWindowLease(self.bw, backend=window)
        self.assertTrue(lease.suspend(self.snapshot))
        self.assertTrue(lease.restore())
        self.assertTrue(window.state[5])
        self.assertEqual([], window.commands)

    def test_unrecognized_placement_is_left_untouched(self):
        window = DesktopWindow(0)
        lease = OwnerWindowLease(self.bw, backend=window)
        self.assertFalse(lease.prepare(self.snapshot))
        self.assertFalse(lease.suspend(self.snapshot))
        self.assertEqual([], window.commands)
