# -*- coding: utf-8 -*-
"""Bounded account-local recovery hints, independent of the battle ledger.

These hints never establish a result or change statistics. GenerationStore gives
them the same checksum, backup and concurrent-writer protections as history.
"""
from __future__ import unicode_literals

import hashlib
import os

from .normalize import RESULT_CURRENCIES, RESULT_STATS, _number, text_type
from .storage import GenerationStore, StateDelta, StorageError

MAX_ENTRIES = 4096
MAX_ATTEMPTS = 1000000
MAX_DELAY = 86400.0
COMPACT_AFTER = 127
STATUSES = frozenset(('queued', 'in_flight', 'cooldown', 'rate_limited',
                      'not_ready', 'disconnected', 'unavailable', 'rejected',
                      'not_returned', 'partial_report', 'outcome_missing', 'complete'))
SOURCES = frozenset(('event', 'posted', 'refresh', 'cache', 'late_cache', 'native_cache', 'postbattle'))
CODES = frozenset((-14, -13, -10, -7, -6, -5, -4, -3, -2, -1, 0))
REASONS = frozenset(('invalid_container', 'invalid_common', 'unsupported_mode',
                    'missing_arena_id', 'invalid_personal', 'invalid_avatar',
                    'account_missing', 'wrong_account', 'missing_vehicle',
                    'vehicle_mismatch', 'malformed_structure', 'replay',
                    'winner_missing', 'team_missing', 'outcome_missing',
                    'missing_combat', 'missing_xp', 'missing_finance',
                    'never_received', 'complete', 'deferred_vehicle',
                    'timeout', 'request_failed', 'identity_mismatch', 'invalid_status'))


def report_gained_data(previous, record):
    """Compare confirmed result fields in two validated history rows."""
    if previous is record:
        return False
    previous = previous or {}
    if previous.get('outcome') is None and record.get('outcome') in ('win', 'loss', 'draw'):
        return True
    if any(previous.get(field) is None and record.get(field) is not None for field in RESULT_STATS):
        return True
    before, after = previous.get('currencies', {}), record.get('currencies', {})
    for currency in RESULT_CURRENCIES:
        old, current = before.get(currency, {}), after.get(currency, {})
        if any(old.get(field) is None and current.get(field) is not None
               for field in ('income', 'costs', 'net')):
            return True
    return False


def valid_id(value):
    if isinstance(value, bytes) and not isinstance(value, text_type):
        try:
            value = value.decode('ascii')
        except UnicodeError:
            return False
    return (isinstance(value, text_type) and 1 <= len(value) <= 20 and value[0] != '0' and
            all(char in '0123456789' for char in value) and int(value) < 2**64)


def clean_entry(entry):
    if not isinstance(entry, dict):
        raise ValueError('Invalid recovery entry')
    clean = {}
    for key in ('attempts', 'failures', 'unavailable_count'):
        number = _number(entry.get(key, 0))
        if number is None or not 0 <= number <= MAX_ATTEMPTS or int(number) != number:
            raise ValueError('Invalid recovery counter')
        clean[key] = int(number)
    for key in ('last_attempt', 'next_attempt'):
        number = _number(entry.get(key, 0))
        if number is None:
            raise ValueError('Invalid recovery time')
        clean[key] = number
    if entry.get('summary_seen_at') is not None:
        seen = _number(entry['summary_seen_at'])
        if seen is None or seen == 0:
            raise ValueError('Invalid summary time')
        clean['summary_seen_at'] = seen
    clean['status'] = entry.get('status') if entry.get('status') in STATUSES else 'queued'
    clean['code'] = entry.get('code') if entry.get('code') in CODES else None
    clean['source'] = entry.get('source') if entry.get('source') in SOURCES else None
    clean['reason'] = entry.get('reason') if entry.get('reason') in REASONS else None
    return clean


class RecoveryStore(object):
    def __init__(self, data_dir, account_key):
        self.account_key = account_key
        identity = hashlib.sha256(account_key.encode('utf-8')).hexdigest()
        self.store = GenerationStore(os.path.join(data_dir, identity, 'recovery')) if data_dir else None
        if self.store is not None:
            self.store.snapshot_limit = 2 * 1024 * 1024
        self.entries = {}
        self.discovered = {}
        self.pause_until = 0
        self.warning = False
        self._updates = 0
        self.evicted = ()
        if self.store is None:
            return
        try:
            payload = self.store.load(self._validate)
            if payload:
                self.entries = dict((key, clean_entry(value)) for key, value in
                                    payload['battles'].items() if value is not None)
                self.discovered = dict((key, value['summary_seen_at']) for key, value in
                                       self.entries.items() if 'summary_seen_at' in value)
                self.pause_until = payload.get('pause_until', 0)
                self._updates = int(payload.get('updates_since_snapshot', COMPACT_AFTER))
        except (StorageError, ValueError, TypeError, IOError, OSError):
            # Corrupt hints must never damage or make battle history read-only.
            self.warning = True

    def _validate(self, payload):
        if payload.get('account_key') != self.account_key:
            raise ValueError('Recovery owner mismatch')
        entries = payload.get('battles')
        if not isinstance(entries, dict):
            raise ValueError('Recovery limit exceeded')
        if _number(payload.get('pause_until', 0)) is None:
            raise ValueError('Invalid recovery pause')
        if 'updates_since_snapshot' in payload:
            updates = _number(payload['updates_since_snapshot'])
            if (updates is None or updates > COMPACT_AFTER or int(updates) != updates or
                    len(entries) > MAX_ENTRIES + COMPACT_AFTER):
                raise ValueError('Invalid recovery checkpoint')
        # Old journals can contain more tombstones than the previous limit
        # allowed. Validate the live entries so the next write can compact them.
        count = 0
        for key, value in entries.items():
            if not valid_id(key):
                raise ValueError('Invalid recovery identity')
            if value is not None:
                count += 1
                if count > MAX_ENTRIES:
                    raise ValueError('Recovery limit exceeded')
                clean_entry(value)

    def put(self, arena_id, entry, pause_until=None):
        self.evicted = ()
        if not valid_id(arena_id):
            return False
        if isinstance(arena_id, bytes) and not isinstance(arena_id, text_type):
            arena_id = arena_id.decode('ascii')
        entry = clean_entry(entry)
        pause = self.pause_until if pause_until is None else pause_until
        if self.entries.get(arena_id) == entry and pause == self.pause_until and not self.warning:
            return False
        self.entries[arena_id] = entry
        if 'summary_seen_at' in entry:
            self.discovered[arena_id] = entry['summary_seen_at']
        else:
            self.discovered.pop(arena_id, None)
        self.pause_until = pause
        changes = {arena_id: entry}
        while len(self.entries) > MAX_ENTRIES:
            oldest = min(self.entries, key=lambda key: (
                self.entries[key]['status'] != 'complete',
                max(self.entries[key]['last_attempt'], self.discovered.get(key, 0)), key))
            self.entries.pop(oldest)
            self.discovered.pop(oldest, None)
            changes[oldest] = None
            self.evicted += (oldest,)
        if self.store is None:
            return True
        try:
            if not self.store.sequence or self.warning or self._updates >= COMPACT_AFTER:
                self.store.save({'schema_version': 1, 'account_key': self.account_key,
                                 'battles': self.entries, 'pause_until': pause, 'updates_since_snapshot': 0})
                self._updates = 0
            else:
                updates = self._updates + 1
                self.store.save(StateDelta({'pause_until': pause, 'updates_since_snapshot': updates}, changes))
                self._updates = updates
            self.warning = False
        except (StorageError, ValueError, TypeError, IOError, OSError):
            self.warning = True
        return True
