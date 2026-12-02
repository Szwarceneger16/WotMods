"""Synthetic WWISE requests and cache ownership; never import a real engine."""
from __future__ import absolute_import, unicode_literals

import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(__file__)), 'src'))
from grz_session_stats.exit_wait_audio import AudioMuteLease, STATUS_NAMES


class State(object):
    pass


class BigWorld(object):
    def __init__(self):self.current = object();self.visible = True
    def player(self):return self.current


class SoundGroups(object):
    def __init__(self):
        self.__masterVolume = 0.625
        self.__muffled = self.__muffledByReplay = False
        self.preference_calls = 0
    def setMasterVolume(self, unused):
        self.preference_calls += 1
        raise AssertionError('persistent_setter_forbidden')
    def savePreferences(self):
        self.preference_calls += 1
        raise AssertionError('persistent_save_forbidden')
    def getMasterVolume(self):
        raise AssertionError('visibility_dependent_getter_forbidden')


class AudioMuteTests(unittest.TestCase):
    def setUp(self):
        self.bw, self.sg, self.ww = BigWorld(), SoundGroups(), State()
        self.calls = []
        self.on_set = self.on_provider = None
        self.ww.WW_setMasterVolume = self.setter
        self.source = (self.sg, self.ww)
        self.snapshot = dict(account=('synthetic', id(self.bw.current), 7, 8), mode='account', ready=True)
        self.lease = AudioMuteLease(self.bw, self.provider)
    def setter(self, value):
        self.calls.append(value)
        if self.on_set:self.on_set(value)
    def provider(self):
        if self.on_provider:self.on_provider()
        return self.source
    def test_prepare_is_read_only_and_capabilities_never_claim_silence_or_voip(self):
        self.assertTrue(self.lease.prepare(self.snapshot))
        self.assertEqual(self.calls, [])
        status = self.lease.status()
        self.assertEqual(set(status), set(STATUS_NAMES))
        self.assertTrue(all(type(value) is int and value in (0, 1) for value in status.values()))
        self.assertEqual(status['audio_available'], 1)
        self.assertEqual(status['audio_mute_verified'], 0)
        self.assertEqual(status['audio_voice_chat_covered'], 0)
        self.assertEqual(status['audio_cached_restore'], 1)
        self.assertEqual(status['audio_owned'], 0)
    def test_mute_once_and_restore_exact_configured_value_without_preferences(self):
        self.assertTrue(self.lease.suspend(self.snapshot))
        for unused in range(4):
            self.assertTrue(self.lease.maintain(self.snapshot))
            self.assertTrue(self.lease.suspend(self.snapshot))
        self.assertEqual(self.calls, [0.0])
        self.assertEqual(self.lease.status()['audio_mute_requested'], 1)
        self.assertTrue(self.lease.restore());self.assertTrue(self.lease.restore())
        self.assertEqual(self.calls, [0.0, 0.625])
        self.assertEqual(self.sg.preference_calls, 0)
        self.assertEqual(self.lease.status()['audio_owned'], 0)
        self.assertEqual(self.lease.status()['audio_restore_requested'], 1)
    def test_minimized_getter_does_not_turn_restore_value_into_zero(self):
        self.assertTrue(self.lease.suspend(self.snapshot));self.bw.visible = False
        self.assertTrue(self.lease.maintain(self.snapshot));self.assertTrue(self.lease.restore())
        self.assertEqual(self.calls, [0.0, 0.625])
    def test_user_new_config_volume_is_not_overwritten_or_remuted(self):
        self.lease.suspend(self.snapshot)
        self.sg._SoundGroups__masterVolume = 0.25
        self.assertFalse(self.lease.maintain(self.snapshot))
        self.assertFalse(self.lease.suspend(self.snapshot))
        self.assertTrue(self.lease.restore());self.assertEqual(self.calls, [0.0])
    def test_user_new_config_before_restore_is_respected(self):
        self.lease.suspend(self.snapshot);self.sg._SoundGroups__masterVolume = 0.8
        self.assertTrue(self.lease.restore());self.assertEqual(self.calls, [0.0])
    def test_preexisting_muffle_or_replay_muffle_is_not_unmuted(self):
        for field in ('_SoundGroups__muffled', '_SoundGroups__muffledByReplay'):
            setattr(self.sg, field, True)
            self.assertFalse(self.lease.prepare(self.snapshot));self.assertFalse(self.lease.suspend(self.snapshot))
            self.lease.restore();setattr(self.sg, field, False)
        self.assertEqual(self.calls, [])
    def test_new_engine_muffle_revokes_restore_ownership(self):
        self.lease.suspend(self.snapshot);self.sg._SoundGroups__muffled = True
        self.assertTrue(self.lease.restore());self.assertEqual(self.calls, [0.0])
    def test_replaced_instance_module_or_setter_gets_no_old_restore(self):
        for kind in ('instance', 'module', 'setter'):
            self.source = (self.sg, self.ww)
            self.ww.WW_setMasterVolume = self.setter
            self.lease = AudioMuteLease(self.bw, self.provider)
            self.lease.suspend(self.snapshot)
            if kind == 'instance':self.source = (SoundGroups(), self.ww)
            elif kind == 'module':
                other = State();other.WW_setMasterVolume = self.ww.WW_setMasterVolume
                self.source = (self.sg, other)
            else:self.ww.WW_setMasterVolume = lambda value:self.fail('foreign_setter')
            self.assertTrue(self.lease.restore())
        self.assertEqual(self.calls, [0.0, 0.0, 0.0])
    def test_account_switch_cleans_only_same_unchanged_global_audio_resource(self):
        self.lease.suspend(self.snapshot);self.bw.current = object()
        self.assertFalse(self.lease.maintain(self.snapshot))
        self.assertEqual(self.calls, [0.0, 0.625])
        self.assertEqual(self.lease.status()['audio_owned'], 0)
    def test_invalid_or_foreign_snapshot_never_requests_mute(self):
        for patch in ({'account':('foreign', 1, 2, 3)}, {'account':('bad', True, 2, 3)},
                      {'ready':1}, {'mode':'battle'}, {'account':None}):
            value = dict(self.snapshot);value.update(patch)
            lease = AudioMuteLease(self.bw, self.provider)
            self.assertFalse(lease.prepare(value));self.assertFalse(lease.suspend(value))
        self.assertEqual(self.calls, [])
    def test_missing_api_invalid_cache_and_no_audio_fail_without_raising(self):
        for value in (None, True, -1.0, 1.1, float('nan'), float('inf'), '0.5'):
            self.sg._SoundGroups__masterVolume = value
            lease = AudioMuteLease(self.bw, self.provider)
            self.assertFalse(lease.prepare(self.snapshot));self.assertFalse(lease.suspend(self.snapshot))
            self.assertTrue(lease.failed);self.assertTrue(lease.restore())
        self.source = (None, self.ww)
        self.assertFalse(self.lease.suspend(self.snapshot))
        self.assertEqual(self.calls, [])
    def test_provider_exception_is_soft_and_contains_no_exception_details_in_status(self):
        def broken():raise ValueError('private-provider-text')
        lease = AudioMuteLease(self.bw, broken)
        self.assertFalse(lease.prepare(self.snapshot));self.assertFalse(lease.suspend(self.snapshot))
        self.assertTrue(lease.restore())
        self.assertNotIn('private', repr(lease.status()))
    def test_default_provider_uses_only_already_loaded_modules(self):
        missing = object()
        old = dict((name, sys.modules.get(name, missing)) for name in ('SoundGroups', 'WWISE'))
        try:
            for name in old:sys.modules.pop(name, None)
            lease = AudioMuteLease(self.bw)
            self.assertFalse(lease.prepare(self.snapshot));self.assertFalse(lease.suspend(self.snapshot))
            self.assertNotIn('SoundGroups', sys.modules);self.assertNotIn('WWISE', sys.modules)
            module = State();module.g_instance = self.sg
            sys.modules.update(SoundGroups=module, WWISE=self.ww)
            lease = AudioMuteLease(self.bw)
            self.assertTrue(lease.prepare(self.snapshot));self.assertEqual(self.calls, [])
            self.assertTrue(lease.suspend(self.snapshot));self.assertTrue(lease.restore())
            self.assertEqual(self.calls, [0.0, 0.625])
        finally:
            for name, module in old.items():
                if module is missing:sys.modules.pop(name, None)
                else:sys.modules[name] = module
    def test_provider_cancellation_prevents_late_mute(self):
        self.on_provider = self.lease.restore
        self.assertFalse(self.lease.suspend(self.snapshot));self.assertEqual(self.calls, [])
    def test_provider_account_change_prevents_late_mute(self):
        self.on_provider = lambda:setattr(self.bw, 'current', object())
        self.assertFalse(self.lease.suspend(self.snapshot));self.assertEqual(self.calls, [])
    def test_maintain_provider_account_change_restores_unchanged_global_audio(self):
        self.lease.suspend(self.snapshot)
        self.on_provider = lambda:setattr(self.bw, 'current', object())
        self.assertFalse(self.lease.maintain(self.snapshot));self.assertEqual(self.calls, [0.0, 0.625])
    def test_restore_provider_reentry_is_bounded_and_preserves_explicit_retry(self):
        self.lease.suspend(self.snapshot);self.on_provider = self.lease.restore
        self.assertFalse(self.lease.restore())
        self.assertEqual(self.calls, [0.0])
        self.on_provider = None
        self.assertTrue(self.lease.restore());self.assertEqual(self.calls, [0.0, 0.625])
    def test_cancel_inside_mute_setter_performs_deferred_cleanup(self):
        self.on_set = lambda value:self.lease.restore() if value == 0.0 else None
        self.assertFalse(self.lease.suspend(self.snapshot));self.assertEqual(self.calls, [0.0, 0.625])
        self.assertEqual(self.lease.status()['audio_owned'], 0)
    def test_setter_mutates_then_raises_still_attempts_restoration(self):
        def fail_mute(value):
            if value == 0.0:raise ValueError('setter_failed')
        self.on_set = fail_mute
        self.assertFalse(self.lease.suspend(self.snapshot))
        self.assertEqual(self.calls, [0.0, 0.625]);self.assertTrue(self.lease.failed)
    def test_failed_restore_can_retry_without_preventing_ordinary_quit(self):
        self.lease.suspend(self.snapshot)
        def fail_restore(value):raise ValueError('restore_failed')
        self.on_set = fail_restore
        self.assertFalse(self.lease.restore());self.assertEqual(self.lease.status()['audio_owned'], 1)
        self.on_set = None
        self.assertTrue(self.lease.restore());self.assertEqual(self.calls, [0.0, 0.625, 0.625])
    def test_new_wait_can_acquire_after_explicit_restore(self):
        self.lease.suspend(self.snapshot);self.lease.restore();self.lease.suspend(self.snapshot)
        self.assertEqual(self.calls, [0.0, 0.625, 0.0])


if __name__ == '__main__':
    unittest.main()
