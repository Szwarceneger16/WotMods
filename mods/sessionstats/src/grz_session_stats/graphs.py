# -*- coding: utf-8 -*-
"""Bounded time series over the full, dated account history."""
from __future__ import unicode_literals

import bisect
import time

from .core import _base_credit_complete, _number, _text, _OUTCOMES, text_type, wn8_from_totals
from .projection import GROUP_FIELDS

MAX_BUCKETS = 480
MAX_GROUPS = 5
DIMENSIONS = dict(GROUP_FIELDS)
OUTCOMES = dict((name, position) for position, name in enumerate(_OUTCOMES))
COUNTS = ('battles', 'observed_battles', 'wins', 'losses', 'draws', 'missing_results', 'partial_results')
METRICS = [
    ('wn8', ('metric.wn8',), False),
    ('battle_wn8', ('metric.battle_wn8', 'metric.avg'), False),
    ('win_rate', ('graphs.win_rate',), False),
    ('battles', ('metric.confirmed',), False),
    ('observed_battles', ('metric.battles',), False),
    ('wins', ('metric.wins',), False), ('losses', ('metric.losses',), False),
    ('draws', ('metric.draws',), False), ('missing_results', ('outcome.unknown',), False),
    ('partial_results', ('graphs.partial',), False),
    ('damage', ('more.progress.unit.damage',), True), ('frags', ('more.progress.unit.kills',), True),
    ('spots', ('graphs.spots',), True), ('defense', ('graphs.defense',), True),
    ('xp_base', ('xp.base',), True), ('xp_received', ('xp.received',), True),
    ('free_xp', ('xp.free',), True),
    ('credits_income_received', ('finance.credits', 'finance.credits_income_received'), True),
    ('credits_net_received', ('finance.credits', 'finance.credits_net_received'), True),
    ('credits_income_base', ('finance.credits', 'finance.credits_income_base'), True),
    ('credits_net_base', ('finance.credits', 'finance.credits_net_base'), True),
    ('credits_costs', ('finance.credits', 'finance.costs'), True),
    ('credits_repair', ('finance.credits', 'graphs.repair'), True),
    ('credits_ammo', ('finance.credits', 'graphs.ammo'), True),
    ('credits_consumables', ('finance.credits', 'graphs.consumables'), True),
    ('credits_directives', ('finance.credits', 'graphs.directives'), True),
]
METRICS.extend((currency + '_' + field, ('finance.' + currency, 'finance.' + field), True)
               for currency in ('bonds', 'gold') for field in ('income', 'costs', 'net'))
METRIC_KEYS = frozenset(metric for metric, unused, unused_flag in METRICS)
MONEY_FIELDS = {'income_received': 'income', 'net_received': 'net'}
COST_FIELDS = ('repair', 'ammo', 'consumables', 'directives')


def catalog(index, localizer):
    groups = {}
    for kind in DIMENSIONS:
        rows = []
        for group in index.groups[kind].values():
            row = group.metadata()
            if kind == 'maps':
                row['name'] = localizer.map_names.name(row['id'], row['name']) or localizer.translate(row['name'])
            else:
                row['name'] = localizer.translate(row['name'])
            row['count'] = group.totals.counts['observed_battles']
            rows.append(row)
        if kind == 'tiers':
            groups[kind] = sorted(rows, key=lambda row: (row['tier'] is None, row['tier'] or 0))
        else:
            groups[kind] = sorted(rows, key=lambda row: (row['name'].lower(), row['id']))
    first = bisect.bisect_right(index.order, (0, '\uffff'))
    return {'groups': groups, 'first': index.order[first][0] if first < len(index.order) else None,
            'metrics': METRICS, 'max_buckets': MAX_BUCKETS}


class Bucket(object):
    def __init__(self):
        self.outcomes = [0, 0, 0, 0]
        self.partial = 0
        self.count = 0
        self.total = 0.0
        self.actual = {}
        self.expected = {}

    def add(self, item, metric):
        record, rating, actual, expected = item
        outcome = OUTCOMES.get(record.get('outcome'), 3) if record.get('mode') == 'random' else 3
        self.outcomes[outcome] += 1
        if outcome == 3:
            return
        self.partial += int(not record.get('complete'))
        if metric == 'wn8':
            if rating is not None:
                self.count += 1
                for key in actual:
                    self.actual[key] = self.actual.get(key, 0) + actual[key]
                    self.expected[key] = self.expected.get(key, 0) + expected[key]
            return
        if metric == 'battle_wn8':
            value = rating
        elif metric.startswith(('credits_', 'bonds_', 'gold_')):
            currency, field = metric.split('_', 1)
            money = record.get('currencies', {}).get(currency, {})
            value = (money.get('breakdown', {}).get(field) if field in COST_FIELDS else
                     money.get(MONEY_FIELDS.get(field, field)))
        else:
            value = record.get(metric)
        if value is not None:
            self.count += 1
            self.total += value

    def point(self, metric, statistic):
        wins, losses, draws, unknown = self.outcomes
        known = wins + losses + draws
        observed = known + unknown
        covered = self.count
        if metric == 'wn8':
            value = wn8_from_totals(self.actual, self.expected) if covered else None
        elif metric == 'win_rate':
            covered, value = known, wins * 100.0 / known if known else None
        elif metric in COUNTS:
            value = dict(zip(COUNTS, (known, observed, wins, losses, draws, unknown, self.partial)))[metric]
            covered = observed if metric in ('battles', 'observed_battles', 'missing_results') else known
            value = value if covered else None
        elif statistic == 'avg' or metric == 'battle_wn8':
            value = self.total / covered if covered else None
        else:
            complete = not metric.endswith('_base') or not metric.startswith('credits_') or _base_credit_complete(covered, known)
            value = self.total if covered and complete else None
        return [_number(value), covered, observed]


class GraphQuery(object):
    def __init__(self, index, dimension, identifiers, edges, metric, statistic):
        if (dimension not in tuple(DIMENSIONS) + ('all',) or metric not in METRIC_KEYS or
                statistic not in ('sum', 'avg') or not isinstance(edges, list) or
                not 2 <= len(edges) <= MAX_BUCKETS + 1 or
                any(_number(edge, True) is None or edge > 253402300800 for edge in edges) or
                any(left >= right for left, right in zip(edges, edges[1:])) or
                not isinstance(identifiers, list) or not 1 <= len(identifiers) <= MAX_GROUPS or
                any(not isinstance(identifier, text_type) or len(identifier) > 256 for identifier in identifiers) or
                len(set(identifiers)) != len(identifiers)):
            raise ValueError('invalid_graph_query')
        if dimension == 'all' and identifiers != ['all'] or dimension != 'all' and any(
                identifier not in index.groups[dimension] for identifier in identifiers):
            raise ValueError('invalid_graph_groups')
        self.index = index
        self.revision = index.data_revision
        self.field = DIMENSIONS.get(dimension)
        self.edges = edges
        self.metric, self.statistic = metric, statistic
        self.position = bisect.bisect_left(index.order, (edges[0], ''))
        self.stop = bisect.bisect_left(index.order, (edges[-1], ''))
        self.series = dict((identifier, {}) for identifier in identifiers)
        self.result = None

    def advance(self, budget=0.002, max_steps=768):
        if self.index.data_revision != self.revision:
            self.result = {'stale': True}
            return False
        timer = getattr(time, 'perf_counter', time.time)
        deadline = timer() + budget
        for unused in range(max_steps):
            if self.position >= self.stop:
                self.result = {'series': dict((key, self._results(points)) for key, points in self.series.items())}
                return False
            timestamp, arena = self.index.order[self.position]
            self.position += 1
            item = self.index.records[arena][1]
            record = item[0]
            identifier = record.get(self.field, '__unknown__') if self.field else 'all'
            series = self.series.get(_text(identifier) if identifier is not None else '__unknown__')
            if series is not None and record.get('started_at') is not None:
                slot = bisect.bisect_right(self.edges, timestamp) - 1
                if slot not in series:
                    series[slot] = Bucket()
                series[slot].add(item, self.metric)
            if timer() >= deadline:
                break
        return True

    def _results(self, points):
        outcomes = [0, 0, 0, 0]
        samples = []
        for slot in sorted(points):
            bucket = points[slot]
            outcomes = [left + right for left, right in zip(outcomes, bucket.outcomes)]
            samples.append([slot] + bucket.point(self.metric, self.statistic))
        return {'points': samples, 'outcomes': outcomes}
