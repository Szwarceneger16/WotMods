"""Bounded async restore and generation guards on fictional resources only."""
from __future__ import absolute_import, unicode_literals
import unittest
from grz_session_stats.exit_wait_quiet import QuietWaitLease
from grz_session_stats.exit_wait import WorldDrawLease
from test_exit_wait import BigWorld, Clock, Scheduler
from test_exit_wait_garage import GarageFixture, Hangar
from test_exit_wait_quiet import Resource


class Garage(object):
    lost = failed = restoring = needs_restore = False
    restore_ready = True
    def __init__(self):self.init_calls=0;self.unloads=0
    def prepare(self,snapshot):return True
    def suspend(self,snapshot):
        self.unloads+=1;self.needs_restore=True;self.restore_ready=False;return True
    def owns_detached(self,snapshot):return self.needs_restore and not self.lost
    def maintain(self,snapshot):return not self.lost
    def restore(self):
        if not self.restoring:self.init_calls+=1
        self.restoring=True
        return False
    def finish(self):self.restoring=self.needs_restore=False;self.restore_ready=True
    def status(self):return dict(exit_wait_garage_unloads=self.unloads)


class GarageCoordinatorTests(unittest.TestCase):
    def setUp(self):
        self.calls=[];self.clock=Clock();self.timer=Scheduler(self.clock)
        self.render=Resource('draw',self.calls);self.window=Resource('window',self.calls);self.audio=Resource('audio',self.calls)
        self.garage=Garage();self.snapshot=dict(hangar_stable=True)
        self.lease=QuietWaitLease(self.render,self.window,self.audio,self.clock,self.timer.schedule,self.timer.cancel,
                                  garage=self.garage,scope=lambda:self.snapshot)
    def waiting(self):self.assertTrue(self.lease.suspend(self.snapshot))
    def test_native_init_is_once_and_no_draw_restore_before_full_readiness(self):
        self.waiting();self.lease.restore()
        for unused in range(3):self.timer.run()
        self.assertEqual(self.garage.init_calls,1)
        self.assertTrue(self.audio.held);self.assertTrue(self.window.held)
        self.assertNotIn('draw.restore',self.calls)
        self.garage.finish();self.timer.run()
        self.assertFalse(self.audio.held);self.assertFalse(self.window.held)
        self.assertEqual(self.calls[-3:],['draw.restore','audio.restore','window.restore'])
        self.assertFalse(self.timer.jobs)
    def test_lost_owner_never_changes_draw_after_restore_started(self):
        self.render.abandon=lambda:self.calls.append('draw.abandon')
        self.waiting();self.lease.restore();self.garage.lost=True;self.timer.run()
        self.assertIn('draw.abandon',self.calls);self.assertNotIn('draw.restore',self.calls)
        self.assertFalse(self.audio.held);self.assertFalse(self.window.held)

    def test_disconnect_allows_another_wait_without_touching_the_old_scene(self):
        garage = GarageFixture()
        self.lease.garage = garage.lease
        self.snapshot = garage.snapshot
        self.waiting()
        self.snapshot = dict(mode='none', ready=False, hangar_stable=False)
        self.lease.restore()
        self.assertTrue(garage.lease.lost)

        # A recovered scene in the old scope can still wait with draw, audio
        # and window suspension. Do not retry the lost scene lease there.
        garage.provided = Hangar()
        self.snapshot = garage.snapshot
        self.waiting()
        self.assertFalse(self.lease.failed)
        self.assertTrue(self.lease.maintain(self.snapshot))
        self.assertEqual(garage.provided.destroys, 0)
        self.lease.restore()
        self.assertFalse(self.render.held)
        self.assertFalse(self.audio.held)
        self.assertFalse(self.window.held)

        # A new validated owner can use the native scene lease again.
        garage.bw.current = object()
        self.snapshot = dict(garage.snapshot, account=('EU:7', id(garage.bw.current), 22, 34))
        self.waiting()
        self.assertFalse(self.lease.failed)
        self.assertTrue(self.lease.maintain(self.snapshot))
        self.assertEqual(garage.provided.destroys, 1)
        self.assertTrue(garage.lease.needs_restore)
        self.assertEqual(garage.hangar.inits, [])

    def test_missing_or_inline_scheduler_does_not_leave_window_audio_owned(self):
        for scheduler in (None,lambda delay,callback:None,lambda delay,callback:callback()):
            self.lease.schedule=scheduler;self.waiting();self.lease.restore()
            self.assertFalse(self.audio.held);self.assertFalse(self.window.held)
            self.assertNotIn('draw.restore',self.calls)
            self.garage.restoring=self.garage.needs_restore=False
    def test_invalid_clock_or_load_timeout_releases_ui_without_forcing_draw(self):
        self.waiting();self.lease.restore();self.clock.value+=61;self.timer.run()
        self.assertFalse(self.audio.held);self.assertFalse(self.window.held)
        self.assertFalse(self.timer.jobs);self.assertNotIn('draw.restore',self.calls)
    def test_nonfinite_clock_in_restore_poll_releases_quiet_resources(self):
        self.waiting();self.lease.restore();self.clock.value=float('nan');self.timer.run()
        self.assertFalse(self.audio.held);self.assertFalse(self.timer.jobs)
        self.assertNotIn('draw.restore',self.calls)
    def test_stale_restore_callback_cannot_restore_or_unload_newer_wait(self):
        self.waiting();self.lease.restore();stale=self.timer.history[-1][1]
        self.garage.finish();self.timer.run();self.waiting();self.calls[:]=[];stale()
        self.assertEqual(self.calls,[]);self.assertTrue(self.audio.held)
    def test_reentrant_wait_during_restore_does_not_restore_new_window_or_ownership(self):
        self.waiting();self.lease.restore();self.garage.finish()
        original=self.audio.restore
        def restore():
            original();self.lease.suspend(self.snapshot);return True
        self.audio.restore=restore;self.timer.run()
        self.assertEqual(self.window.calls.count('window.restore'),0)
        self.assertTrue(self.lease._held);self.assertTrue(self.audio.held);self.assertTrue(self.window.held)
    def test_real_shutdown_keeps_scene_detached_and_rollback_can_reload_if_quit_swallowed(self):
        self.waiting();self.lease.begin_shutdown();self.lease.restore()
        self.assertEqual(self.garage.init_calls,0)
        self.assertTrue(self.audio.held);self.timer.run()
        self.assertEqual(self.garage.init_calls,1)
        self.garage.finish();self.timer.run();self.assertFalse(self.audio.held)
    def test_status_is_only_fixed_numeric_garage_fields(self):
        self.waiting();status=self.lease.status()
        self.assertEqual(status['exit_wait_garage_unloads'],1)
        self.assertEqual(status['exit_wait_quiet_gc_runs'],1)
        self.assertTrue(all(type(value) is int for value in status.values()))


class ReloadDrawTests(unittest.TestCase):
    def fixture(self,draw):
        bw=BigWorld();bw.draw=draw;lease=WorldDrawLease(bw)
        snapshot=dict(account=('EU:7',id(bw.current),12,13),mode='account',ready=True,hangar_stable=True)
        self.assertTrue(lease.suspend(snapshot));bw.draw=True
        return bw,lease
    def test_originally_disabled_draw_is_restored_after_native_reload(self):
        bw,lease=self.fixture(False);self.assertTrue(lease.restore_after_reload())
        self.assertFalse(bw.draw);self.assertEqual(bw.sets,[False])
    def test_player_takeover_inside_draw_getter_causes_no_setter(self):
        bw,lease=self.fixture(False)
        def change():bw.on_get=None;bw.current=object()
        bw.on_get=change;self.assertFalse(lease.restore_after_reload())
        self.assertTrue(bw.draw);self.assertEqual(bw.sets,[])
    def test_abandon_reentrant_inside_draw_getter_causes_no_setter(self):
        bw,lease=self.fixture(False)
        def change():bw.on_get=None;lease.abandon()
        bw.on_get=change;self.assertFalse(lease.restore_after_reload())
        self.assertTrue(bw.draw);self.assertEqual(bw.sets,[])
    def test_abandon_inside_last_player_getter_causes_no_setter(self):
        bw,lease=self.fixture(False);player=bw.current;calls=[]
        def get_player():
            calls.append(1)
            if len(calls)==2:lease.abandon()
            return player
        bw.player=get_player;self.assertFalse(lease.restore_after_reload())
        self.assertTrue(bw.draw);self.assertEqual(bw.sets,[])


if __name__=='__main__':unittest.main()
