"""Coordinator rollback and native-dispatch composition on fictional resources."""
from __future__ import absolute_import, unicode_literals
import unittest
from grz_session_stats.exit_wait_quiet import QuietWaitLease
from grz_session_stats.exit_wait import ExitWaitController
from test_exit_wait import Clock, Scheduler, Dialog


class Resource(object):
    failed = False
    def __init__(self, name, calls):
        self.name, self.calls, self.held, self.raise_restore = name, calls, False, False
    def prepare(self, snapshot):self.calls.append(self.name+'.prepare')
    def suspend(self, snapshot):self.calls.append(self.name+'.suspend');self.held=True;return True
    def maintain(self, snapshot):self.calls.append(self.name+'.maintain');return True
    def restore(self):
        self.calls.append(self.name+'.restore')
        if self.raise_restore:raise ValueError('fixture_restore')
        self.held=False;return True
    def status(self):return {}


class QuietWaitTests(unittest.TestCase):
    def setUp(self):
        self.clock=Clock();self.timer=Scheduler(self.clock);self.calls=[]
        self.render=Resource('draw',self.calls);self.window=Resource('window',self.calls);self.audio=Resource('audio',self.calls)
        self.lease=QuietWaitLease(self.render,self.window,self.audio,self.clock,self.timer.schedule,self.timer.cancel)
        self.snapshot=dict(account=('EU:7',1,2,3),mode='account',ready=True,pending=(('99',1100.),),
                           processing=False,storage_error=False,hangar_stable=True)
    def test_mute_precedes_minimization_and_maintenance_does_not_acquire_again(self):
        self.lease.suspend(self.snapshot);self.lease.maintain(self.snapshot)
        self.assertEqual(self.calls[:3],['draw.suspend','audio.suspend','window.suspend'])
        self.assertEqual(self.calls.count('window.suspend'),1)
        self.assertIn('window.maintain',self.calls)
    def test_cancel_restores_all_even_when_world_restore_raises(self):
        self.lease.suspend(self.snapshot);self.render.raise_restore=True
        self.assertFalse(self.lease.restore())
        self.assertFalse(self.audio.held);self.assertFalse(self.window.held)
    def test_prepare_is_read_only_once_and_does_not_acquire_any_resource(self):
        self.lease.prepare(self.snapshot);self.lease.prepare(self.snapshot)
        self.assertEqual(self.calls,['audio.prepare','window.prepare'])
        self.assertFalse(self.audio.held);self.assertFalse(self.window.held)
    def test_normal_quit_keeps_window_audio_quiet_but_bounded_callback_recovers_if_game_survives(self):
        self.lease.suspend(self.snapshot);self.lease.begin_shutdown();self.lease.restore()
        self.assertFalse(self.render.held);self.assertTrue(self.audio.held);self.assertTrue(self.window.held)
        self.timer.run()
        self.assertFalse(self.audio.held);self.assertFalse(self.window.held)
        self.assertFalse(self.lease._closing);self.assertFalse(self.timer.jobs)
    def test_runtime_dispose_style_cleanup_does_not_remove_the_one_bounded_rollback(self):
        self.lease.suspend(self.snapshot);self.lease.begin_shutdown();self.lease.restore();self.lease.restore()
        self.assertEqual(len(self.timer.jobs),1);self.timer.run()
        self.assertFalse(self.audio.held);self.assertFalse(self.window.held)
    def test_scheduler_unavailable_none_inline_or_exception_falls_back_to_immediate_restore(self):
        def broken(delay, callback):raise ValueError('fixture_schedule')
        for scheduler in (None,lambda delay,callback:None,lambda delay,callback:callback(),broken):
            self.lease.schedule=scheduler;self.lease.suspend(self.snapshot);self.lease.begin_shutdown();self.lease.restore()
            self.assertFalse(self.audio.held);self.assertFalse(self.window.held)
    def test_explicit_failure_restores_immediately_and_invalidates_retained_callback(self):
        self.lease.suspend(self.snapshot);self.lease.begin_shutdown()
        stale=self.timer.history[-1][1]
        self.lease.shutdown_failed();self.assertFalse(self.timer.jobs)
        self.lease.suspend(self.snapshot);stale()
        self.assertTrue(self.audio.held);self.assertTrue(self.window.held)
    def test_native_continuation_exception_restores_owned_background_resources(self):
        controller=ExitWaitController(lambda:dict(self.snapshot),self.timer.schedule,self.timer.cancel,
            Dialog(),self.lease,self.clock)
        def native_quit():raise ValueError('fixture_native_quit')
        controller.request_quit(native_quit);controller.action('wait')
        self.assertTrue(self.window.held)
        self.assertRaises(ValueError,controller.action,'quit_now')
        self.assertFalse(self.audio.held);self.assertFalse(self.window.held)
        self.assertFalse(self.timer.jobs)
    def test_ordinary_exit_without_wait_does_not_create_background_rollback(self):
        self.lease.begin_shutdown();self.lease.restore()
        self.assertFalse(self.timer.jobs)
    def test_clock_failure_or_nonfinite_cannot_leave_quiet_without_bounded_rollback(self):
        def broken():raise ValueError('fixture_clock')
        for clock in (broken,lambda:float('nan'),lambda:float('inf'),lambda:True):
            self.lease.clock=clock;self.lease.suspend(self.snapshot)
            self.lease.begin_shutdown();self.lease.restore()
            self.assertFalse(self.audio.held);self.assertFalse(self.window.held)
            self.assertFalse(self.lease._closing);self.assertFalse(self.timer.jobs)


if __name__=='__main__':unittest.main()
