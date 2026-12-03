# -*- coding: utf-8 -*-
from __future__ import unicode_literals

import copy
import io
import json
import os
import shutil
import tempfile
import unittest

from test_core import EXPECTED, result
from test_runtime import Clock, FakeAPI
from grz_session_stats.appearance import build_presentation, default_config, load_config
from grz_session_stats.core import StatsService, aggregate_stats
from grz_session_stats.graphs import GraphQuery, METRICS
from grz_session_stats.localization import Localizer, SUPPORTED, bundled_catalog
from grz_session_stats.panel_settings import save_section, settings_values
from grz_session_stats.projection import ScopeIndex
from grz_session_stats.runtime import Runtime


class WorkspaceTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.mkdtemp(prefix='grz-workspace-')
        self.clock = Clock(100)
        self.service = self.open_service('one')

    def tearDown(self):
        shutil.rmtree(self.directory)

    def open_service(self, launch):
        return StatsService(self.directory, 'EU:7', launch, EXPECTED, now=self.clock, timeline_enabled=True)

    def record(self, arena, at, **fields):
        self.clock.value = max(self.clock.value, at + 20)
        self.assertTrue(self.service.record_result(result(arena, at, **fields)))

    def test_graph_uses_full_date_order_and_combines_wn8_without_inventing_empty_buckets(self):
        self.record('first', 105, damage=1500, outcome='win')
        self.record('last', 109, damage=550, outcome='loss')
        self.assertTrue(self.service.reset_manual())
        self.record('new', 160, damage=1800, outcome='draw')
        self.assertTrue(self.service.set_timeline_range('__custom__', '', 150))
        while self.service.advance_timeline():
            pass
        index = self.service.graph_index()
        query = GraphQuery(index, 'all', ['all'], [100, 120, 140, 180], 'wn8', 'sum')
        while query.advance(max_steps=1):
            self.assertIsNone(query.result)
        report = query.result['series']['all']
        self.assertEqual(report['outcomes'], [1, 1, 1, 0])
        self.assertEqual([point[0] for point in report['points']], [0, 2])
        expected = aggregate_stats([index.records[key][0] for key in ('first', 'last')], self.service.expected_table)
        self.assertAlmostEqual(report['points'][0][1], expected['wn8'])
        self.assertNotEqual(report['points'][0][1], expected['battle_wn8']['avg'])
        self.assertEqual(report['points'][0][2:], [2, 2])

    def test_groups_and_metrics_preserve_signed_zero_missing_and_partial_values(self):
        self.record('old', 105, currencies={'credits':{'income':120, 'costs':120, 'net':0}})
        self.record('new', 109, currencies={'credits':{'income':60, 'costs':120, 'net':-60}})
        self.record('next', 125, vehicle_tier=9, currencies={'credits':{'income':50, 'income_base':40, 'costs':70, 'net':-20}})
        self.assertTrue(self.service.begin_battle('pending', 126, mode='random'))
        index = self.service.graph_index()
        for metric, first in (('credits_income_base', [0, None, 0, 2]), ('credits_net_received', [0, -60, 2, 2])):
            query = GraphQuery(index, 'all', ['all'], [100, 120, 140], metric, 'sum')
            while query.advance():
                pass
            data = query.result['series']['all']
            self.assertEqual(data['points'][0], first)
            self.assertEqual(data['outcomes'][3], 1)
        query = GraphQuery(index, 'tiers', ['9'], [100, 120, 140], 'credits_net_received', 'sum')
        while query.advance():
            pass
        self.assertEqual(query.result['series']['9']['points'], [[1, -20, 1, 1]])

    def test_graph_rejects_bad_queries_and_retires_on_revision_change(self):
        self.record('first', 105)
        index = self.service.graph_index()
        with self.assertRaises(ValueError):
            GraphQuery(index, 'all', ['all'], list(range(482)), 'wn8', 'sum')
        with self.assertRaises(ValueError):
            GraphQuery(index, 'all', ['all'], [100, 100, 125], 'wn8', 'sum')
        with self.assertRaises(ValueError):
            GraphQuery(index, 'vehicles', ['unknown-account-vehicle'], [100, 125], 'wn8', 'sum')
        with self.assertRaises(ValueError):
            GraphQuery(index, 'all', ['all'], [100, 125], 'battle_wn8', 'sum')
        with self.assertRaises(ValueError):
            GraphQuery(index, 'all', ['all'], [100, 125], 'win_rate', 'max')
        query = GraphQuery(index, 'all', ['all'], [100, 200], 'wn8', 'sum')
        self.assertTrue(query.advance(max_steps=1))
        self.record('new', 140)
        self.assertFalse(query.advance())
        self.assertEqual(query.result, {'stale': True})

    def test_graph_uses_card_statistics_and_orders_groups_over_the_whole_range(self):
        self.record('first', 105, vehicle_tier=8, damage=1500, xp_received=620,
                    currencies={'credits': {'income': 250, 'income_base': 185, 'costs': 270, 'net': -20}})
        self.record('second', 107, vehicle_tier=8, damage=550, xp_received=280,
                    currencies={'credits': {'income': 420, 'costs': 180, 'net': 240}})
        self.record('third', 118, vehicle_tier=9, damage=1800, xp_received=300,
                    currencies={'credits': {'income': 350, 'income_base': 320, 'costs': 100, 'net': 250}})
        index = self.service.graph_index()
        for metric in ('xp_received', 'credits_net_received', 'credits_income_base', 'battle_wn8'):
            statistics = ('min', 'avg', 'max') if metric == 'battle_wn8' else ('min', 'avg', 'max', 'sum')
            for statistic in statistics:
                query = GraphQuery(index, 'tiers', ['8', '9'], [100, 110, 125], metric, statistic)
                while query.advance():
                    pass
                for tier in ('8', '9'):
                    proposed = {'metric': metric, 'statistic': statistic}
                    expected = ScopeIndex._group_sort_value(index.groups['tiers'][tier], proposed)
                    result = query.result['series'][tier]
                    self.assertEqual(result['points'][0][1], expected)
                    self.assertEqual(result['sort_value'], expected)

    def test_credit_pie_uses_paired_totals_and_preserves_unitemized_costs(self):
        reports = [
            ('regular', 105, 8, {'income': 120, 'income_base': 85, 'costs': 50,
                                 'breakdown': {'repair': 10, 'ammo': 20, 'consumables': 15, 'directives': 5}}),
            ('legacy', 120, 8, {'income': 0, 'costs': 70, 'breakdown': {'repair': 5, 'ammo': 8}}),
            ('inconsistent', 121, 8, {'income': 5, 'costs': 20, 'breakdown': {'repair': 21, 'ammo': 1}}),
            ('income-only', 123, 8, {'income': 500}),
            ('costs-only', 124, 8, {'costs': 30}),
            ('another-tier', 129, 9, {'income': 130, 'costs': 0}),
            ('end-edge', 140, 8, {'income': 140, 'costs': 0})]
        for key, at, tier, credits in reports:
            self.record(key, at, vehicle_tier=tier, currencies={'credits': credits})
        self.assertTrue(self.service.begin_battle('pending', 131, vehicle_tier=8, mode='random'))
        index = self.service.graph_index()
        expected = {'income': 125, 'costs': 140, 'net': -15, 'covered': 3, 'unallocated': 77,
                    'breakdown': {'repair': 15, 'ammo': 28, 'consumables': 15, 'directives': 5}}
        for edges, metric, statistic in (([100, 120, 140], 'wn8', 'sum'), ([100, 140], 'damage', 'max')):
            query = GraphQuery(index, 'tiers', ['8'], edges, metric, statistic, include_credits=True)
            while query.advance(max_steps=1):
                pass
            data = query.result['series']['8']
            self.assertEqual(data['credits'], expected)
            self.assertEqual(sum(data['outcomes']), 6)
        legacy = GraphQuery(index, 'tiers', ['8'], [120, 121], 'wn8', 'avg', include_credits=True)
        while legacy.advance():
            pass
        self.assertEqual(legacy.result['series']['8']['credits']['breakdown'],
                         {'repair': 5, 'ammo': 8, 'consumables': None, 'directives': None})
        for include, expected in ((True, {'credits': None}), (False, {})):
            query = GraphQuery(index, 'tiers', ['8'], [122, 140], 'wn8', 'avg', include_credits=include)
            while query.advance():
                pass
            data = query.result['series']['8']
            self.assertEqual({key: data[key] for key in data if key == 'credits'}, expected)

    def test_point_changes_survive_reload_with_legacy_period_and_active_bounds_intact(self):
        self.record('before', 120)
        legacy = self.service.reset_manual()
        self.clock.value += 10
        self.assertTrue(self.service.create_time_point('First run'))
        current = self.service.timeline_snapshot()['time_points'][-1][0]
        self.assertTrue(self.service.edit_time_point(legacy, 'rename', 'Dawny reset', 'point-1'))
        self.assertTrue(self.service.edit_time_point(current, 'rename', 'Nowa sesja', 'point-2'))
        self.assertTrue(self.service.set_timeline_range(legacy, current))
        original_periods = copy.deepcopy(self.service._state['manual_sessions'])
        self.assertTrue(self.service.edit_time_point(legacy, 'delete', None, 'point-3'))
        self.assertTrue(self.service.edit_time_point(current, 'delete', None, 'point-4'))
        timeline = self.service.timeline_snapshot()
        self.assertEqual((timeline['from_point'], timeline['to_point']), ('__custom__', '__custom__'))
        self.assertEqual((timeline['from_date'], timeline['to_date']), (140, 150))
        self.assertEqual(timeline['time_point_result'], {'request_id': 'point-4', 'saved': True})
        restored = self.open_service('two')
        self.assertEqual(restored._state['manual_sessions'], original_periods)
        self.assertEqual(restored.timeline_snapshot()['time_points'], [])
        self.assertEqual(restored.timeline_snapshot()['summary']['battles'], 1)
        self.assertFalse(restored.edit_time_point(current, 'rename', 'Missing', 'point-5'))

    def test_settings_validate_the_whole_patch_and_keep_unrelated_values(self):
        appearance = os.path.join(self.directory, 'appearance.json')
        local = os.path.join(self.directory, 'config.json')
        with io.open(appearance, 'w', encoding='utf-8') as stream:
            stream.write('{"language":"pl","colors":{"extra":"keep"},"window":{"background_transparency":75}}')
        self.assertFalse(save_section(appearance, local, 'colors', {'window_border': '#333', 'body_text': 'url/file'}))
        self.assertTrue(save_section(appearance, local, 'colors', {'window_border': '#abc'}))
        self.assertTrue(save_section(appearance, local, 'date_time', {'first_weekday': 0, 'order': 'YMD'}))
        self.assertFalse(save_section(appearance, local, 'startup', {'footer_button': 'true'}))
        self.assertTrue(save_section(appearance, local, 'startup', {'hotkey': ' alt + f6 ', 'footer_button': False}))
        values = settings_values(load_config(appearance), local)
        self.assertEqual(values['startup'], {'hotkey': 'ALT+F6', 'footer_button': False})
        self.assertEqual(values['date_time']['first_weekday'], 0)
        with io.open(appearance, 'r', encoding='utf-8') as stream:
            document = json.load(stream)
        self.assertEqual(document['colors'], {'window_border': '#abc', 'extra': 'keep'})
        self.assertEqual(document['window']['background_transparency'], 75)
        self.assertEqual(document['language'], 'pl')

    def test_graph_palette_persists_valid_colors_and_restores_defaults(self):
        appearance = os.path.join(self.directory, 'appearance.json')
        local = os.path.join(self.directory, 'config.json')
        with io.open(appearance, 'w', encoding='utf-8') as stream:
            stream.write('{"language":"pl","colors":{"window_border":"#abc"}}')
        self.assertEqual(settings_values(load_config(appearance), local)['graph_palette'], {})
        self.assertTrue(save_section(appearance, local, 'graph_palette', {'1234': '#F03', '2900': '#7766BB'}))
        for invalid in ('transparent', '#1234', 'rgb(255,0,0)'):
            self.assertFalse(save_section(appearance, local, 'graph_palette', {'0': '#012', '2900': invalid}))
        self.assertFalse(save_section(appearance, local, 'graph_palette', {'0000': '#abc'}))
        config = load_config(appearance)
        expected = {'1234': '#ff0033', '2900': '#7766bb'}
        self.assertEqual(settings_values(config, local)['graph_palette'], expected)
        self.assertEqual(build_presentation(config)['graph_palette'], expected)
        self.assertTrue(save_section(appearance, local, 'graph_palette', {'2900': 'auto'}))
        config = load_config(appearance)
        self.assertEqual(config['graph_palette'], {'1234': '#ff0033'})
        self.assertEqual(config['colors']['window_border'], '#abc')
        self.assertEqual(config['language'], 'pl')

    def test_mod_actions_are_account_scoped_and_publish_chart_and_settings_payloads(self):
        self.record('battle', 106)
        runtime = Runtime(api=FakeAPI(), data_dir=self.directory)
        runtime.running = True
        runtime.active_key, runtime.active_service = 'EU:7', self.service
        runtime.appearance_path = os.path.join(self.directory, 'appearance.json')
        runtime._appearance_config = default_config()
        observed = []

        def window(method, *args):
            if method == 'is_open':
                return True
            if method == 'publish_panel_update':
                observed.append(args[0])
            return None

        runtime._window_call = window
        runtime.on_action({'action': 'settings_read', 'account_key': 'EU:8', 'request_id': 'settings-1'})
        self.assertEqual(observed, [])
        runtime.on_action({'action': 'settings_read', 'account_key': 'EU:7', 'request_id': 'settings-2'})
        self.assertEqual(observed[-1]['settings']['scroll']['speed_multiplier'], 1)
        runtime.on_action({'action': 'graph_catalog', 'account_key': 'EU:7', 'request_id': 'graph-1'})
        self.assertEqual(observed[-1]['catalog']['groups']['vehicles'][0]['id'], '1')
        query = json.dumps({'dimension': 'all', 'ids': ['all'], 'edges': [100, 200], 'metric': 'battles', 'statistic': 'sum',
                            'include_credits': True})
        runtime.on_action({'action': 'graph_query', 'account_key': 'EU:7', 'request_id': 'graph-2', 'query': query})
        self.assertEqual(observed[-1]['series']['all']['points'], [[0, 1, 1, 1]])
        self.assertEqual(observed[-1]['series']['all']['credits']['net'], 80)

    def test_every_metric_and_editable_field_has_labels_in_all_bundled_languages(self):
        sections = settings_values(default_config(), os.path.join(self.directory, 'config.json'))
        keys = ['maintenance.field.' + section + '.' + field for section in sections for field in sections[section]]
        keys += ['maintenance.section.graph_palette', 'maintenance.palette_hint', 'maintenance.palette_invalid']
        keys += [key for unused, labels, unused_flag in METRICS for key in labels]
        catalogs = bundled_catalog()
        keys += [key for key in catalogs['en'] if key.startswith('graphs.credits_')]
        for code in SUPPORTED:
            translator = Localizer(code)
            self.assertEqual(translator.language, code)
            for key in keys:
                self.assertIn(key, catalogs[code])
                self.assertTrue(translator.text(key))
            self.assertIn('maintenance.palette_stop', catalogs[code])
            self.assertIn('2900', translator.text('maintenance.palette_stop', '2900'))
