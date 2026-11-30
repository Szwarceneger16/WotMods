# -*- coding: utf-8 -*-
"""Complementary reports settle only the fields confirmed by actual results."""
from __future__ import unicode_literals

import copy
import unittest

import test_core as fixtures
from test_normalize import ARENA_ID, START, raw_result
from grz_session_stats.core import StatsService
from grz_session_stats.normalize import normalize_result, result_is_complete, report_diagnostics
from grz_session_stats.storage import canonical_bytes, MAX_TRANSACTION_BYTES


class RecoveryCompletenessTests(unittest.TestCase):
    setUp = fixtures.ServiceTests.__dict__['setUp']
    tearDown = fixtures.ServiceTests.__dict__['tearDown']

    def test_complementary_partial_reports_become_complete_and_keep_original_periods(self):
        self.service.begin_battle('1', started_at=110, vehicle_id=1, mode='random')
        original = copy.deepcopy(self.service._state['battles']['1'])
        first = fixtures.result(complete=False, xp_base=None, xp_received=None, free_xp=None,
                                currencies={'credits': {'income': 100, 'costs': None, 'net': None}})
        self.assertTrue(self.service.record_result(first))
        self.assertEqual(self.service.pending_arena_ids(), ['1'])
        self.clock.value = 140
        self.service.reset_manual()
        self.clock.value = 200
        restored = StatsService(self.directory, 'EU:1', 'launch-two', fixtures.EXPECTED, self.clock)
        second = fixtures.result(complete=False, outcome=None, damage=None, frags=None,
                                 spots=None, defense=None)
        self.assertTrue(restored.record_result(second))
        stored = restored._state['battles']['1']
        self.assertTrue(stored['complete'])
        self.assertTrue(stored['_result_seen'])
        self.assertEqual(stored['_launch_id'], original['_launch_id'])
        self.assertEqual(stored['_manual_id'], original['_manual_id'])
        self.assertEqual(stored['xp_received'], 1500)
        self.assertEqual(stored['currencies']['credits']['net'], 80)
        self.assertEqual(restored.pending_arena_ids(), [])
        sequence = restored.store.sequence
        self.assertFalse(restored.record_result(second))
        self.assertEqual(restored.store.sequence, sequence)
        reloaded = StatsService(self.directory, 'EU:1', 'launch-two', fixtures.EXPECTED, self.clock)
        self.assertTrue(reloaded._state['battles']['1']['complete'])
        self.assertEqual(reloaded.pending_arena_ids(), [])

    def test_complete_flag_cannot_supply_missing_outcome_xp_or_currency(self):
        for identifier, update in (('1', {'outcome': None}), ('2', {'xp_base': None}),
                                   ('3', {'currencies': {'credits': {'net': 100}}})):
            self.service.record_result(fixtures.result(identifier, complete=True, **update))
            self.assertFalse(self.service._state['battles'][identifier]['complete'])
        self.assertEqual(self.service.pending_arena_ids(), ['1', '2', '3'])

    def test_complementary_native_credit_costs_settle_across_restart(self):
        first, second = raw_result(), raw_result()
        del first['personal'][1]['autoRepairCost']
        del second['personal'][1]['autoLoadCost']
        self.clock.value = START + 1
        self.assertTrue(self.service.record_result(normalize_result(first)))
        self.assertEqual(self.service.pending_arena_ids(), [ARENA_ID])
        self.clock.value += 5
        restored = StatsService(self.directory, 'EU:1', 'launch-two', fixtures.EXPECTED, self.clock)
        self.assertTrue(restored.record_result(normalize_result(second)))
        row = restored._state['battles'][ARENA_ID]
        credits = row['currencies']['credits']
        self.assertEqual(credits['costs'], 43000)
        self.assertEqual(credits['net'], 32000)
        self.assertEqual(credits['net_base'], -23000)
        self.assertTrue(row['complete'])
        self.assertEqual(restored.pending_arena_ids(), [])

        self.clock.value += 5
        reloaded = StatsService(self.directory, 'EU:1', 'launch-three', fixtures.EXPECTED, self.clock)
        correction = copy.deepcopy(second)
        correction['personal'][1]['autoRepairCost'] = 11000
        self.assertTrue(reloaded.record_result(normalize_result(correction)))
        corrected = reloaded._state['battles'][ARENA_ID]
        self.assertTrue(corrected['complete'])
        self.assertEqual(corrected['currencies']['credits']['costs'], 44000)
        self.assertEqual(corrected['currencies']['credits']['net'], 31000)
        self.assertEqual(corrected['currencies']['credits']['net_base'], -24000)
        stale = dict(normalize_result(second), reconcile=False)
        reloaded.record_result(stale)
        self.assertEqual(reloaded._state['battles'][ARENA_ID]['currencies']['credits']['net'], 31000)

        # A complete new native report can replace derived costs. A later
        # partial update must not recalculate that confirmed total.
        complete = raw_result()
        complete['personal'][1]['autoRepairCost'] = 11000
        self.assertTrue(reloaded.record_result(normalize_result(complete)))
        correction['personal'][1]['autoRepairCost'] = 12000
        self.assertTrue(reloaded.record_result(normalize_result(correction)))
        final = StatsService(self.directory, 'EU:1', 'launch-four', fixtures.EXPECTED, self.clock)
        self.assertEqual(final._state['battles'][ARENA_ID]['currencies']['credits']['net'], 31000)

    def test_credit_costs_require_the_confirmed_equipment_total(self):
        first, second, partial = raw_result(), raw_result(), raw_result()
        del first['personal'][1]['autoEquipCost']
        del second['personal'][1]['autoLoadCost']
        del partial['personal'][1]['autoLoadCost']
        second['personal'][1]['autoEquipBoostersCost'] = (3000, 0, 12)
        partial['personal'][1]['autoEquipBoostersCost'] = (3000, 0, 12)
        # A legacy display breakdown can contain components from different reads.
        legacy = normalize_result(partial)
        legacy.pop('_credit_equipment_cost', None)
        for row in (normalize_result(first), legacy):
            self.service.record_result(dict(row, reconcile=False))
        money = self.service._state['battles'][ARENA_ID]['currencies']['credits']
        self.assertIsNone(money['net'])
        self.assertEqual(sum(money['breakdown'].values()), 45000)
        self.service.record_result(dict(normalize_result(second), reconcile=False))
        money = self.service._state['battles'][ARENA_ID]['currencies']['credits']
        self.assertEqual(money['costs'], 43000)
        self.assertEqual(money['net'], 32000)

    def test_entry_and_zero_flags_without_result_are_not_evidence(self):
        self.service.begin_battle('1', started_at=110, vehicle_id=1, mode='random')
        stored = self.service._state['battles']['1']
        self.assertFalse(stored['complete'])
        self.assertEqual(report_diagnostics(stored),
                         {'report_status': 'never_received', 'reason': 'never_received'})
        complete = fixtures.result()
        for money in complete['currencies'].values():
            money['net'] = 0
        self.assertEqual(report_diagnostics(complete, result_seen=False)['report_status'], 'never_received')
        self.assertTrue(result_is_complete(complete))

    def test_startup_repairs_legacy_stale_flag_once_without_reassigning_history(self):
        self.service.record_result(fixtures.result())
        legacy = copy.deepcopy(self.service._state)
        legacy['battles']['1']['complete'] = False
        old = copy.deepcopy(legacy['battles']['1'])
        self.service.store.save(legacy)
        self.clock.value = 200
        restored = StatsService(self.directory, 'EU:1', 'launch-two', fixtures.EXPECTED, self.clock)
        actual = restored._state['battles']['1']
        self.assertTrue(actual['complete'])
        for key in old:
            if key not in ('complete', 'revision'):
                self.assertEqual(actual[key], old[key])
        revision = actual['revision']
        reloaded = StatsService(self.directory, 'EU:1', 'launch-two', fixtures.EXPECTED, self.clock)
        self.assertEqual(reloaded._state['battles']['1']['revision'], revision)
        self.assertEqual(reloaded.pending_arena_ids(), [])

    def test_legacy_complete_flag_without_confirmed_xp_can_be_recovered(self):
        self.service.record_result(fixtures.result())
        legacy = copy.deepcopy(self.service._state)
        battle = legacy['battles']['1']
        battle['xp_base'] = None
        self.service.store.save(legacy)
        self.clock.value = 200
        restored = StatsService(self.directory, 'EU:1', 'launch-two', fixtures.EXPECTED, self.clock)
        self.assertEqual(restored.pending_arena_ids(), ['1'])
        record = restored._state['battles']['1']
        self.assertIsNone(record['xp_base'])
        self.assertEqual(record['_launch_id'], battle['_launch_id'])
        self.assertEqual(record['_manual_id'], battle['_manual_id'])
        self.assertEqual(report_diagnostics(record)['reason'], 'missing_xp')

    def test_late_partial_fill_retains_newer_xp_bonus_and_facts(self):
        self.service.record_result(fixtures.result(complete=False, xp_received=4500,
                                                  xp_bonus_applied=True, free_xp=None))
        self.service.record_result(fixtures.result(complete=False, xp_received=1500,
                                                  damage=9999, reconcile=False))
        stored = self.service._state['battles']['1']
        self.assertEqual(stored['damage'], 1000)
        self.assertEqual(stored['xp_received'], 4500)
        self.assertEqual(stored['free_xp'], 75)
        self.assertTrue(stored['complete'])

    def test_large_legacy_history_is_reconciled_without_rewriting_every_record(self):
        self.service.record_result(fixtures.result())
        legacy = copy.deepcopy(self.service._state)
        template = legacy['battles']['1']
        legacy['battles'] = dict((str(index), dict(template, arena_id=str(index),
                                                 vehicle_name='Synthetic vehicle ' + 'v' * 10000,
                                                 complete=False)) for index in range(130))
        self.assertGreater(len(canonical_bytes(legacy['battles'])), MAX_TRANSACTION_BYTES)
        self.service.store.save(legacy)
        sequence = self.service.store.sequence
        self.clock.value = 200
        restored = StatsService(self.directory, 'EU:1', 'launch-two', fixtures.EXPECTED, self.clock)
        self.assertTrue(restored.ready)
        self.assertIsNone(restored.last_error)
        self.assertEqual(len(restored._state['battles']), 130)
        self.assertEqual(restored.pending_arena_ids(), [])
        self.assertLessEqual(restored.store.sequence, sequence + 2)
        for record in restored._state['battles'].values():
            self.assertTrue(record['complete'])
            self.assertEqual(record['_launch_id'], template['_launch_id'])
            self.assertEqual(record['_manual_id'], template['_manual_id'])
        with open(restored.store._writer_path, 'rb') as handle:
            self.assertTrue(all(len(line) <= MAX_TRANSACTION_BYTES for line in handle))


if __name__ == '__main__':
    unittest.main()
