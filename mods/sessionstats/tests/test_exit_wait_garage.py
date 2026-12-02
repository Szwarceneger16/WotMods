"""Native-lifecycle-shaped fixtures; never execute real garage or network code."""
from __future__ import absolute_import, unicode_literals
import json
import os
import pickle
import sys
import unittest
import weakref

BASE=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.join(BASE,'src'))
from grz_session_stats.exit_wait_garage import GarageSpaceLease, STATUS_NAMES, UNLOADING, DETACHED, RESTORING, RESTORED, FAILED


class GarageBW(object):
    def __init__(self):self.current=object();self.client_space=True;self.on_player=None
    def player(self):
        if self.on_player:self.on_player()
        return self.current
    def isClientSpace(self,identifier):return self.client_space


class NativeSpace(object):
    def __init__(self,identifier):self.id=identifier


class Vehicle(object):
    def __init__(self,loaded):self.isVehicleLoaded=loaded


class ClientSpace(object):
    def __init__(self):
        self._ClientHangarSpace__space=NativeSpace(7);self._ClientHangarSpace__waitCallback=None


class Hangar(object):
    @property
    def inited(self):return self._HangarSpace__inited
    @inited.setter
    def inited(self,value):self._HangarSpace__inited=value
    @property
    def spaceInited(self):return self._HangarSpace__spaceInited
    @spaceInited.setter
    def spaceInited(self,value):self._HangarSpace__spaceInited=value
    @property
    def isModelLoaded(self):return self._HangarSpace__isModelLoaded
    @isModelLoaded.setter
    def isModelLoaded(self,value):self._HangarSpace__isModelLoaded=value
    @property
    def loading(self):return self._HangarSpace__space._ClientHangarSpace__waitCallback is not None
    @loading.setter
    def loading(self,value):self._HangarSpace__space._ClientHangarSpace__waitCallback=object() if value else None
    def __init__(self):
        self._HangarSpace__space=ClientSpace()
        self.inited=self.spaceInited=self.isModelLoaded=True
        self.loading=False;self.premium=True;self.vehicle=Vehicle(True)
        self.destroys=0;self.inits=[];self.events=[]
        self.on_destroy=self.after_destroy=self.on_init=None
        self.fail_destroy=None;self.fail_init=False
        self.public_id_none_when_unloading=False
    @property
    def isPremium(self):return self.premium if self.spaceInited else None
    @property
    def spaceID(self):
        if self.public_id_none_when_unloading and not self.spaceInited:return None
        native=self._HangarSpace__space._ClientHangarSpace__space
        return native.id if native is not None else None
    def spaceLoading(self):return self.loading
    def getVehicleEntity(self):return self.vehicle if self.inited else None
    def destroy(self):
        self.destroys+=1;self.events.append('destroy_enter')
        if self.on_destroy:self.on_destroy()
        if self.fail_destroy=='before':raise ValueError('PRIVATE_EARLY_UNLOAD_FAILURE')
        self.inited=self.spaceInited=self.isModelLoaded=self.loading=False
        self.vehicle=None;self._HangarSpace__space._ClientHangarSpace__space=None
        if self.after_destroy:self.after_destroy()
        self.events.append('destroy_return')
        if self.fail_destroy=='after':raise ValueError('PRIVATE_LATE_UNLOAD_FAILURE')
    def init(self,premium):
        self.inits.append(premium);self.events.append('init_enter')
        if self.on_init:self.on_init()
        if self.fail_init:raise ValueError('PRIVATE_RESTORE_FAILURE')
        self.premium=premium;self.inited=True;self.loading=True
        self.spaceInited=self.isModelLoaded=False
        self._HangarSpace__space._ClientHangarSpace__space=NativeSpace(100+len(self.inits))
        self.vehicle=Vehicle(False);self.events.append('init_return')
    def finish_space(self):self.spaceInited=True;self.loading=False
    def finish_vehicle(self):self.isModelLoaded=True;self.vehicle.isVehicleLoaded=True
    def finish(self):self.finish_space();self.finish_vehicle()


class GarageFixture(object):
    def __init__(self):
        self.bw=GarageBW();self.hangar=Hangar();self.provided=self.hangar
        self.on_provider=None
        self.snapshot=dict(account=('EU:7',id(self.bw.current),22,33),mode='account',ready=True,hangar_stable=True)
        self.lease=GarageSpaceLease(self.bw,self.provider)
    def provider(self):
        if self.on_provider:self.on_provider()
        return self.provided,Hangar,ClientSpace


class GarageTests(unittest.TestCase):
    def setUp(self):
        self.f=GarageFixture();self.lease=self.f.lease;self.hangar=self.f.hangar;self.snapshot=self.f.snapshot
    def test_prepare_is_read_only_and_requires_an_initialized_native_space(self):
        self.assertTrue(self.lease.prepare(self.snapshot))
        self.assertEqual((self.hangar.destroys,self.hangar.inits),(0,[]))
        self.assertFalse(self.lease.needs_restore);self.assertTrue(self.lease.restore_ready)
        self.hangar.loading=True;self.assertFalse(self.lease.prepare(self.snapshot))
    def test_full_unload_uses_only_native_pair_and_can_be_owned_only_once(self):
        before=dict(self.snapshot)
        self.assertTrue(self.lease.suspend(self.snapshot));self.assertEqual(self.hangar.destroys,1)
        self.assertIsNone(self.hangar._HangarSpace__space._ClientHangarSpace__space)
        self.assertEqual(self.lease.status()['exit_wait_garage_state'],DETACHED)
        self.assertTrue(self.lease.needs_restore);self.assertFalse(self.lease.restore_ready)
        self.snapshot['hangar_stable']=False
        self.assertTrue(self.lease.owns_detached(self.snapshot));self.assertTrue(self.lease.maintain(self.snapshot))
        self.assertTrue(self.lease.suspend(self.snapshot));self.assertEqual(self.hangar.destroys,1)
        before['hangar_stable']=False;self.assertEqual(self.snapshot,before)
    def test_unloading_callback_has_exact_original_space_authority(self):
        seen=[]
        def during():
            seen.append((self.lease.status()['exit_wait_garage_state'],self.lease.owns_detached(self.snapshot)))
        self.hangar.on_destroy=during
        self.assertTrue(self.lease.suspend(self.snapshot));self.assertEqual(seen,[(UNLOADING,True)])
    def test_native_release_callback_may_observe_the_original_space_already_released(self):
        seen=[]
        def during():
            self.f.bw.client_space=False
            seen.append(self.lease.owns_detached(self.snapshot))
        self.hangar.on_destroy=during
        self.assertTrue(self.lease.suspend(self.snapshot));self.assertEqual(seen,[True])
    def test_vehicle_leave_callback_can_observe_cleared_wrapper_flags_before_raw_client_clear(self):
        seen=[];self.hangar.public_id_none_when_unloading=True
        def during():
            self.hangar.inited=self.hangar.spaceInited=self.hangar.isModelLoaded=False
            self.f.bw.client_space=False;self.snapshot['hangar_stable']=False
            seen.append(self.lease.owns_detached(self.snapshot))
        self.hangar.on_destroy=during
        self.assertTrue(self.lease.suspend(self.snapshot));self.assertEqual(seen,[True])
        self.assertTrue(self.lease.owns_detached(self.snapshot))
    def test_cancel_reentry_defers_init_until_destroy_has_returned(self):
        seen=[]
        def cancel():seen.append(self.lease.restore());seen.append(len(self.hangar.inits))
        self.hangar.on_destroy=cancel
        self.assertFalse(self.lease.suspend(self.snapshot))
        self.assertEqual(seen,[False,0]);self.assertEqual(self.hangar.inits,[True])
        self.assertLess(self.hangar.events.index('destroy_return'),self.hangar.events.index('init_enter'))
        self.assertTrue(self.lease.restoring)
    def test_cancel_after_native_release_also_waits_for_outer_destroy_return(self):
        self.hangar.after_destroy=self.lease.restore
        self.assertFalse(self.lease.suspend(self.snapshot));self.assertEqual(self.hangar.inits,[True])
        self.assertLess(self.hangar.events.index('destroy_return'),self.hangar.events.index('init_enter'))
    def test_cancel_then_snapshot_in_native_callback_preserves_deferred_restoration(self):
        for phase in ('on_destroy','after_destroy'):
            f=GarageFixture();seen=[]
            def cancel_and_read():
                seen.append(f.lease.restore());seen.append(f.lease.owns_detached(f.snapshot))
            setattr(f.hangar,phase,cancel_and_read)
            self.assertFalse(f.lease.suspend(f.snapshot));self.assertEqual(seen,[False,False])
            self.assertFalse(f.lease.lost);self.assertTrue(f.lease.needs_restore)
            self.assertEqual(f.hangar.inits,[True]);self.assertTrue(f.lease.restoring)
            self.assertLess(f.hangar.events.index('destroy_return'),f.hangar.events.index('init_enter'))
            f.hangar.finish();self.assertTrue(f.lease.restore());self.assertTrue(f.lease.restore_ready)
    def test_restore_is_async_and_waits_for_space_and_vehicle_without_second_init(self):
        self.assertTrue(self.lease.suspend(self.snapshot));self.assertFalse(self.lease.restore())
        self.assertEqual(self.hangar.inits,[True]);self.assertTrue(self.lease.restoring)
        self.assertTrue(self.lease.owns_detached(self.snapshot));self.assertFalse(self.lease.restore())
        self.hangar.finish_space();self.assertFalse(self.lease.restore())
        self.hangar.isModelLoaded=True;self.assertFalse(self.lease.restore())
        self.hangar.vehicle.isVehicleLoaded=True;self.assertTrue(self.lease.restore())
        self.assertTrue(self.lease.restore_ready);self.assertFalse(self.lease.needs_restore)
        self.assertEqual(self.lease.status()['exit_wait_garage_state'],RESTORED)
        self.assertTrue(self.lease.restore());self.assertEqual(self.hangar.inits,[True])
    def test_saved_premium_bool_is_taken_before_destroy_changes_the_public_getter(self):
        self.lease.suspend(self.snapshot);self.assertIsNone(self.hangar.isPremium)
        self.lease.restore();self.assertEqual(self.hangar.inits,[True])
    def test_unload_does_not_retain_native_space_or_vehicle_graphs(self):
        native=weakref.ref(self.hangar._HangarSpace__space._ClientHangarSpace__space)
        vehicle=weakref.ref(self.hangar.vehicle)
        self.assertTrue(self.lease.suspend(self.snapshot))
        self.assertIsNone(native());self.assertIsNone(vehicle())
    def test_unowned_or_incomplete_source_never_gets_stable_override(self):
        self.assertFalse(self.lease.owns_detached(self.snapshot))
        for change in (dict(mode='battle'),dict(ready=False),dict(hangar_stable=False),dict(account=('EU:7',True,22,33))):
            f=GarageFixture();snapshot=dict(f.snapshot);snapshot.update(change)
            self.assertFalse(f.lease.suspend(snapshot));self.assertEqual(f.hangar.destroys,0)
    def test_account_change_after_detach_loses_ownership_and_never_restores_old_scene(self):
        self.lease.suspend(self.snapshot);self.f.bw.current=object()
        self.assertFalse(self.lease.maintain(self.snapshot));self.assertTrue(self.lease.lost)
        self.assertFalse(self.lease.restore());self.assertFalse(self.lease.needs_restore)
        self.assertEqual(self.hangar.inits,[])
    def test_service_lifecycle_token_change_retires_same_player_authority(self):
        self.lease.suspend(self.snapshot)
        self.snapshot['account']=self.snapshot['account'][:2]+(44,55)
        self.assertFalse(self.lease.owns_detached(self.snapshot));self.assertTrue(self.lease.lost)
        self.assertFalse(self.lease.restore());self.assertEqual(self.hangar.inits,[])
    def test_foreign_wrapper_or_client_is_never_recreated_or_destroyed(self):
        for replace_client in (False,True):
            f=GarageFixture();f.lease.suspend(f.snapshot)
            if replace_client:f.hangar._HangarSpace__space=ClientSpace()
            else:f.provided=Hangar()
            self.assertFalse(f.lease.maintain(f.snapshot));self.assertTrue(f.lease.lost)
            self.assertFalse(f.lease.restore());self.assertEqual(f.hangar.inits,[])
            self.assertEqual(f.provided.destroys,1 if replace_client else 0)
    def test_unsolicited_new_space_in_same_client_does_not_become_our_restore(self):
        self.lease.suspend(self.snapshot)
        self.assertTrue(self.lease.owns_unloaded(self.snapshot))
        self.hangar._HangarSpace__space._ClientHangarSpace__space=NativeSpace(99)
        self.hangar.vehicle=Vehicle(True);self.hangar.finish();self.hangar.inited=True
        self.assertFalse(self.lease.owns_unloaded(self.snapshot));self.assertFalse(self.lease.lost)
        self.assertFalse(self.lease.owns_detached(self.snapshot));self.assertTrue(self.lease.lost)
        self.assertFalse(self.lease.restore());self.assertEqual(self.hangar.inits,[])
    def test_restore_detects_native_takeover_without_a_prior_maintain(self):
        self.lease.suspend(self.snapshot)
        self.hangar._HangarSpace__space._ClientHangarSpace__space=NativeSpace(99)
        self.assertFalse(self.lease.restore());self.assertTrue(self.lease.lost)
        self.assertEqual(self.hangar.inits,[])
    def test_provider_reentry_cannot_restore_or_start_an_unapproved_unload_during_prepare(self):
        self.f.on_provider=self.lease.restore
        self.assertFalse(self.lease.prepare(self.snapshot));self.assertEqual(self.hangar.destroys,0)
        self.assertEqual(self.hangar.inits,[])
    def test_account_changes_during_initial_provider_never_reach_destroy(self):
        self.f.on_provider=lambda:setattr(self.f.bw,'current',object())
        self.assertFalse(self.lease.suspend(self.snapshot));self.assertEqual(self.hangar.destroys,0)
    def test_last_player_provider_cannot_swap_client_or_native_space_before_destroy(self):
        for replace_client in (False,True):
            f=GarageFixture()
            def swap():
                if replace_client:f.hangar._HangarSpace__space=ClientSpace()
                else:f.hangar._HangarSpace__space._ClientHangarSpace__space=NativeSpace(99)
            f.bw.on_player=swap
            self.assertFalse(f.lease.suspend(f.snapshot));self.assertEqual(f.hangar.destroys,0)
    def test_last_player_provider_cannot_swap_client_before_restore_init(self):
        self.lease.suspend(self.snapshot)
        self.f.bw.on_player=lambda:setattr(self.hangar,'_HangarSpace__space',ClientSpace())
        self.assertFalse(self.lease.restore());self.assertTrue(self.lease.lost)
        self.assertEqual(self.hangar.inits,[])
    def test_last_player_provider_cannot_restart_space_loading_before_destroy(self):
        self.f.bw.on_player=lambda:setattr(self.hangar,'loading',True)
        self.assertFalse(self.lease.suspend(self.snapshot));self.assertEqual(self.hangar.destroys,0)
    def test_account_changes_inside_destroy_or_init_never_restore_into_new_account(self):
        self.hangar.after_destroy=lambda:setattr(self.f.bw,'current',object())
        self.assertFalse(self.lease.suspend(self.snapshot));self.assertTrue(self.lease.lost)
        self.assertFalse(self.lease.restore());self.assertEqual(self.hangar.inits,[])
        f=GarageFixture();f.lease.suspend(f.snapshot)
        f.hangar.on_init=lambda:setattr(f.bw,'current',object())
        self.assertFalse(f.lease.restore());self.assertTrue(f.lease.lost)
        self.assertEqual(len(f.hangar.inits),1);self.assertFalse(f.lease.restore())
    def test_partial_unload_exception_never_claims_successful_detach(self):
        for stage in ('before','after'):
            f=GarageFixture();f.hangar.fail_destroy=stage
            self.assertFalse(f.lease.suspend(f.snapshot));self.assertTrue(f.lease.failed)
            self.assertEqual(f.lease.status()['exit_wait_garage_state'],FAILED)
            self.assertFalse(f.lease.owns_detached(f.snapshot))
            self.assertFalse(f.lease.restore_ready)
            f.lease.restore()
            self.assertEqual(len(f.hangar.inits),0 if stage=='before' else 1)
    def test_init_exception_is_never_retried_or_reported_ready(self):
        self.lease.suspend(self.snapshot);self.hangar.fail_init=True
        self.assertFalse(self.lease.restore());self.assertFalse(self.lease.restore_ready)
        self.assertFalse(self.lease.restore());self.assertEqual(len(self.hangar.inits),1)
    def test_restore_reentry_is_bounded_to_one_native_init(self):
        self.lease.suspend(self.snapshot);self.hangar.on_init=self.lease.restore
        self.assertFalse(self.lease.restore());self.assertEqual(len(self.hangar.inits),1)
        self.hangar.finish();self.assertTrue(self.lease.restore());self.assertEqual(len(self.hangar.inits),1)
    def test_status_is_numeric_and_no_private_space_identity_is_exported(self):
        self.lease.suspend(self.snapshot);values=self.lease.status()
        self.assertEqual(set(values),set(STATUS_NAMES));self.assertTrue(all(type(v) is int for v in values.values()))
        rendered=json.dumps(values)+repr(self.lease)
        self.assertNotIn('EU:7',rendered);self.assertNotIn('PRIVATE',rendered)
        self.assertRaises(TypeError,pickle.dumps,self.lease)


if __name__=='__main__':unittest.main()
