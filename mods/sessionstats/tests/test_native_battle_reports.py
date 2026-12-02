# -*- coding: utf-8 -*-
"""Native notification and cached-report retention, with fictional data."""
from __future__ import absolute_import, unicode_literals

import errno
import io
import os
import pickle
import shutil
import struct
import sys
import tempfile
import unittest
import zlib

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src'))
from grz_session_stats.native_battle_reports import NativeBattleReports, _validate_report
from test_runtime import Obj


ARENA = '610001234567'
MESSAGE_TYPE = 42
LAUNCH = 'first_launch'
TOKEN = ('EU:100', 1, 2, 3)


def raw_cache(arena=ARENA, version=1, inner=None):
    # WoT's outer protocol 2 tuple contains two Python 2 binary strings.
    def value(item):
        return pickle.dumps(item, protocol=2)[2:-1]

    def binary(item):
        return b'T' + struct.pack('<I', len(item)) + item

    avatar = zlib.compress(pickle.dumps((), 2) if inner is None else inner)
    vehicles = zlib.compress(pickle.dumps({}, 2))
    return (b'\x80\x02' + value(version) + b'(' + value(int(arena)) + binary(avatar) +
            binary(vehicles) + value(((), {}, {}, {})) + b't\x86.')


def make_notice():
    return dict(savedData=ARENA, message='Zwycięstwo • 2350 PD • 44900 kredytów',
                bgIconSource='victory.dds', timestamp=100, buttons=[{'action': 'showBattleResults'}])


def make_settings():
    return Obj(isNotify=True, priorityLevel=2, isAlert=False, auxData=None, showAt=97, groupID=1,
               messageType=None, messageSubtype=0, lifeTime=None, decorator=None,
               getCustomEvent=lambda: None)


class Client(object):
    message_type = MESSAGE_TYPE

    def __init__(self, root):
        self.cache = os.path.join(root, 'native-cache')
        os.mkdir(self.cache)
        self.model_ready = True
        self.existing = False
        self.publish_accepts = True
        self.publish_attempts = 0
        self.published = []
        self.version = 1

    def report_path(self, arena):
        return os.path.join(self.cache, arena + '.dat'), self.version

    def ready(self):
        return self.model_ready

    def contains(self, arena):
        return self.existing

    def publish(self, data, settings):
        self.publish_attempts += 1
        if self.publish_accepts:
            self.published.append((data, settings))
        return self.publish_accepts


class NativeReportsTests(unittest.TestCase):
    def setUp(self):
        self.root = tempfile.mkdtemp(prefix='native-battle-reports-', dir=os.path.dirname(__file__))
        self.directory = os.path.join(self.root, 'account-a')
        os.mkdir(self.directory)
        self.client = Client(self.root)
        self.reports = NativeBattleReports(self.client, LAUNCH)
        self.report_file = self.client.report_path(ARENA)[0]
        self.archive = self.reports._archive_path(self.directory, ARENA)

    def tearDown(self):
        root = os.path.realpath(self.root)
        parent = os.path.realpath(os.path.dirname(__file__))
        if os.path.dirname(root) != parent or not os.path.basename(root).startswith('native-battle-reports-'):
            raise AssertionError('unsafe_report_fixture_cleanup')
        shutil.rmtree(root)

    def prepare_wait(self):
        self.reports.begin_wait(TOKEN, [ARENA])
        self.reports.summary(TOKEN[0], ARENA)
        notice = make_notice()
        self.reports.observe(TOKEN[0], notice, make_settings())
        # Native UI may later mutate the original object.
        notice['message'] = 'another message'
        with io.open(self.report_file, 'wb') as output:
            output.write(raw_cache())

    def save(self, route='complete', saved=True):
        self.reports.finish_wait(route, TOKEN, self.directory, lambda arena: saved, lambda: True)

    def restart(self):
        os.unlink(self.report_file)
        return NativeBattleReports(self.client, 'second_launch')

    def test_next_launch_republishes_exact_notification_and_cache_once(self):
        self.prepare_wait()
        self.save()
        self.assertEqual(self.reports.counts['saved'], 1)
        self.reports.restore(TOKEN, self.directory, lambda: True)
        self.assertTrue(os.path.isfile(self.archive))
        self.assertEqual(self.client.published, [])
        following = self.restart()
        following.restore(TOKEN, self.directory, lambda: True)
        following.restore(TOKEN, self.directory, lambda: True)
        self.assertEqual(len(self.client.published), 1)
        self.assertEqual(self.client.published[0][0], make_notice())
        self.assertIsNone(self.client.published[0][1]['messageType'])
        with io.open(self.report_file, 'rb') as source:
            self.assertEqual(source.read(), raw_cache())
        self.assertFalse(os.path.exists(self.archive))

    def test_xp_eligibility_queries_the_same_report_before_and_after_login(self):
        readings = []
        account_eligibility = [True]

        def xp_bonus_available(arena):
            enabled = account_eligibility[0]
            readings.append((arena, enabled))
            return enabled

        self.client.xp_bonus_available = xp_bonus_available
        self.prepare_wait()
        self.save()
        following = self.restart()
        account_eligibility[0] = False
        following.restore(TOKEN, self.directory, lambda: True)
        self.assertEqual([(ARENA, True), (ARENA, False)], readings)
        self.assertEqual(make_notice(), self.client.published[0][0])

    def test_same_native_entry_keeps_its_place_and_gets_its_cache_file(self):
        self.prepare_wait()
        self.save()
        following = self.restart()
        self.client.existing = True
        following.restore(TOKEN, self.directory, lambda: True)
        self.assertEqual(self.client.published, [])
        self.assertEqual(following.counts['existing'], 1)
        self.assertTrue(os.path.isfile(self.report_file))
        self.assertFalse(os.path.exists(self.archive))

    def test_foreign_account_archive_is_rejected(self):
        self.prepare_wait()
        self.save()
        following = self.restart()
        other = os.path.join(self.root, 'account-b')
        path = self.reports._archive_path(other, ARENA)
        os.makedirs(os.path.dirname(path))
        shutil.copyfile(self.archive, path)
        following.restore(('EU:200', 5, 6, 7), other, lambda: True)
        self.assertFalse(os.path.exists(self.report_file))
        self.assertEqual(self.client.published, [])
        self.assertEqual(following.counts['faults'], 1)

    def test_unavailable_native_ui_defers_replay_without_retiring_archive(self):
        self.prepare_wait()
        self.save()
        following = self.restart()
        self.client.model_ready = False
        following.restore(TOKEN, self.directory, lambda: True)
        self.assertTrue(os.path.isfile(self.archive))
        self.assertFalse(os.path.isfile(self.report_file))
        self.client.model_ready = True
        following.restore(TOKEN, self.directory, lambda: True)
        self.assertEqual(following.counts['restored'], 1)

    def test_refused_notification_is_retried_on_a_later_poll(self):
        self.prepare_wait()
        self.save()
        following = self.restart()
        self.client.publish_accepts = False
        following.restore(TOKEN, self.directory, lambda: True)
        self.assertTrue(os.path.isfile(self.archive))
        self.assertEqual(self.client.published, [])
        self.client.publish_accepts = True
        following.restore(TOKEN, self.directory, lambda: True)
        self.assertEqual(len(self.client.published), 1)
        self.assertFalse(os.path.exists(self.archive))

    def test_transient_cache_error_is_retried_on_a_later_poll(self):
        self.prepare_wait()
        self.save()
        following = self.restart()
        report_path = self.client.report_path

        def unavailable(arena):
            raise IOError(errno.EACCES, 'fixture_busy')

        self.client.report_path = unavailable
        following.restore(TOKEN, self.directory, lambda: True)
        self.assertTrue(os.path.isfile(self.archive))
        self.assertEqual(self.client.published, [])
        self.client.report_path = report_path
        following.restore(TOKEN, self.directory, lambda: True)
        self.assertEqual(len(self.client.published), 1)
        self.assertFalse(os.path.exists(self.archive))

    def test_transient_notification_error_is_retried_on_a_later_poll(self):
        self.prepare_wait()
        self.save()
        following = self.restart()
        publish = self.client.publish

        def unavailable(data, settings):
            raise RuntimeError('fixture_notification_unavailable')

        self.client.publish = unavailable
        following.restore(TOKEN, self.directory, lambda: True)
        self.assertTrue(os.path.isfile(self.archive))
        self.assertEqual(self.client.published, [])
        self.client.publish = publish
        following.restore(TOKEN, self.directory, lambda: True)
        self.assertEqual(len(self.client.published), 1)
        self.assertFalse(os.path.exists(self.archive))

    def test_persistent_refusal_exhausts_attempts_and_keeps_the_archive(self):
        self.prepare_wait()
        self.save()
        following = self.restart()
        self.client.publish_accepts = False
        for _ in range(8):
            following.restore(TOKEN, self.directory, lambda: True)
        self.assertEqual(self.client.publish_attempts, 3)
        self.assertTrue(os.path.isfile(self.archive))

    def test_archive_cleanup_retry_does_not_publish_twice(self):
        self.prepare_wait()
        self.save()
        following = self.restart()
        unlink = os.unlink

        def busy_archive(path):
            if path == self.archive:
                raise OSError(errno.EACCES, 'fixture_busy')
            return unlink(path)

        try:
            os.unlink = busy_archive
            following.restore(TOKEN, self.directory, lambda: True)
        finally:
            os.unlink = unlink
        self.assertEqual(len(self.client.published), 1)
        self.assertTrue(os.path.isfile(self.archive))
        following.restore(TOKEN, self.directory, lambda: True)
        self.assertEqual(len(self.client.published), 1)
        self.assertFalse(os.path.exists(self.archive))

    def test_explicit_exit_and_failed_statistics_never_archive(self):
        self.prepare_wait()
        self.save('quit_now')
        self.assertFalse(os.path.exists(self.archive))
        self.reports.begin_wait(TOKEN, [ARENA])
        self.save(saved=False)
        self.assertFalse(os.path.exists(self.archive))

    def test_other_notifications_with_an_integral_payload_are_ignored(self):
        self.reports.observe(TOKEN[0], make_notice(), make_settings())
        self.assertEqual(self.reports.counts['observed'], 0)

    def test_a_late_original_notification_gets_a_short_post_save_grace(self):
        self.reports.begin_wait(TOKEN, [ARENA])
        self.assertFalse(self.reports.awaiting_notice(TOKEN, 100.0))
        self.reports.summary(TOKEN[0], ARENA)
        self.assertTrue(self.reports.awaiting_notice(TOKEN, 100.0))
        self.assertTrue(self.reports.awaiting_notice(TOKEN, 101.9))
        self.assertFalse(self.reports.awaiting_notice(TOKEN, 102.0))
        self.reports.observe(TOKEN[0], make_notice(), make_settings())
        self.assertFalse(self.reports.awaiting_notice(TOKEN, 101.0))

    def test_report_validation_rejects_wrong_arena_and_object_opcodes_in_nested_data(self):
        _validate_report(raw_cache(), ARENA, 1)
        for raw in (raw_cache(str(int(ARENA) + 1)), raw_cache(version=2),
                    raw_cache(inner=b'c__builtin__\nlist\n.'), raw_cache() + b'.'):
            with self.assertRaises(ValueError):
                _validate_report(raw, ARENA, 1)

    def test_original_protocol_two_set_in_compressed_avatar_data_is_supported(self):
        avatar = pickle.dumps({'unlocks': {10, 20}, 'changes': frozenset([30])}, protocol=2)
        _validate_report(raw_cache(inner=avatar), ARENA, 1)
