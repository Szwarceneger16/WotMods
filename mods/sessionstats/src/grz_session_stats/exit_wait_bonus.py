"""Use the native post-battle XP action under a single exit confirmation."""
from __future__ import absolute_import, unicode_literals

import logging

from .core import wn8_from_totals
from .normalize import _integer, _number, integer_types

LOG = logging.getLogger('grz.sessionstats')
REPORT_SECONDS = 12.0
ELIGIBILITY_SECONDS = 4.0
CONFIRM_SECONDS = 20.0


class NativeExitBonus(object):
    def __init__(self, runtime):
        self.runtime, self.api = runtime, runtime.api

    def _service(self):
        return getattr(self.api, 'results_service', None)

    def quota(self):
        service = self._service()
        if not (callable(getattr(service, 'applyAdditionalBonus', None)) and
                callable(getattr(service, 'requestResults', None))):
            return None
        from constants import PREMIUM_TYPE
        from gui.battle_results.pbs_helpers.additional_bonuses import getLeftAdditionalBonus
        from helpers import dependency
        from skeletons.gui.game_control import IWotPlusController
        from skeletons.gui.shared import IItemsCache

        stats = dependency.instance(IItemsCache).items.stats
        has_premium = stats.isActivePremium(PREMIUM_TYPE.PLUS)
        has_wot_plus = dependency.instance(IWotPlusController).hasSubscription()
        available, count, _ = getLeftAdditionalBonus(has_wot_plus, has_premium)
        return count if available else 0

    def report(self, account, arena):
        bundle = self.api.posted_bundle(arena)
        if bundle is None:
            return None
        raw = bundle.results
        owner = _integer(raw['personal']['avatar'].get('accountDBID'))
        if (owner != int(account[0].rsplit(':', 1)[1]) or
                _integer(raw.get('arenaUniqueID')) != int(arena) or
                _integer(bundle.reusable.arenaUniqueID) != int(arena)):
            raise ValueError('native_result_mismatch')
        return bundle

    def request_report(self, arena, callback):
        from gui.battle_results.context import RequestResultsContext

        context = RequestResultsContext(int(arena), showImmediately=False, showIfPosted=False)
        # requestResults is an asynchronous game call that returns a
        # function taking the completion callback.
        self._service().requestResults(context)(callback)

    def eligibility(self, arena, bundle):
        from constants import PREMIUM_TYPE
        from gui.battle_results.pbs_helpers.additional_bonuses import (
            getAdditionalXpBonusStatus, getAdditionalXPFactor10FromResult,
            isAdditionalXpBonusAvailable, isAddXpBonusStatusAcceptable)
        from gui.impl.gen.view_models.views.lobby.battle_results.additional_bonus_model import PremiumXpBonusRestriction
        from helpers import dependency
        from skeletons.gui.shared import IItemsCache

        arena = int(arena)
        service = self._service()
        reusable = bundle.reusable
        if service.isAddXPBonusApplied(arena) or not reusable.isPersonalTeamWin():
            return 'blocked'
        if getAdditionalXPFactor10FromResult(bundle.results['personal'], reusable) != 3:
            return 'blocked'
        stats = dependency.instance(IItemsCache).items.stats
        has_premium = stats.isActivePremium(PREMIUM_TYPE.PLUS)
        available = isAdditionalXpBonusAvailable(arena, reusable, has_premium, isAddXpBonusStatusAcceptable)
        _, vehicle = next(iter(reusable.personal.getVehicleItemsIterator()))
        restriction = getAdditionalXpBonusStatus(arena, True, vehicle.intCD, available)
        if restriction == PremiumXpBonusRestriction.DEPRECATEDRESULTS:
            # The account's eligible-results list can arrive after the report.
            return 'sync'
        if restriction == PremiumXpBonusRestriction.NORESTRICTION and service.getAdditionalXPValue(arena) > 0:
            return 'ready'
        return 'blocked'

    def apply(self, arena):
        self._service().applyAdditionalBonus(int(arena))

    def refresh_if_applied(self, account, arena, still_current):
        if not self._service().isAddXPBonusApplied(int(arena)):
            return
        bundle = self.report(account, arena)
        if bundle is not None and bundle.reusable.personal.isAddXPBonusApplied is True and still_current():
            self.runtime._try_read_posted_result(self.runtime.active_service, account[0], arena)


class ExitWaitBonus(object):
    """Spend one official daily XP bonus at a time, in the chosen order."""
    def __init__(self, runtime, native=None, live_damage=None):
        self.runtime = runtime
        self.native = native if native is not None else NativeExitBonus(runtime)
        self.live_damage = live_damage
        self._account = self._flight = None
        self._blocked = False
        self.cancel()

    def cancel(self):
        self._order, self._budget = (), 0
        self._report = self._eligibility_deadline = None
        self._last_prompt_quota = None

    def in_flight(self, account):
        return (account == self._account and self._flight is not None and
                not self._saved(self._flight[0]))

    def _scope(self, account):
        if account != self._account:
            self.cancel()
            self._account, self._flight, self._blocked = account, None, False

    def _quota(self):
        try:
            count = self.native.quota()
            return count if type(count) in integer_types and 0 <= count <= 1000 else None
        except Exception as error:
            LOG.debug('Exit wait bonus count unavailable: %s', type(error).__name__)
            return None

    def _rows(self):
        return self.runtime.active_service._state.get('battles', {})

    def _saved(self, arena):
        row = self._rows().get(arena, {})
        return row.get('xp_bonus_applied') is True and _integer(row.get('xp_received')) is not None

    def _rating(self, account, arena, row):
        service = self.runtime.active_service
        try:
            read_rating = getattr(service, 'battle_rating', None)
            rating = read_rating(arena) if callable(read_rating) else {}
            if rating.get('status') == 'ready' and _number(rating.get('wn8')) is not None:
                return int(round(rating['wn8'])), False
            damage = self.live_damage((account[0], arena)) if self.live_damage is not None else None
            if damage is not None:
                expected = service.expected_table.values.get(str(row.get('vehicle_id')))
                if expected is not None:
                    actual = dict(damage=damage, frags=0, spots=0, defense=0, wins=0)
                    value = wn8_from_totals(actual, expected)
                    if value is not None:
                        return int(round(value)), True
        except (AttributeError, KeyError, TypeError, ValueError, OverflowError):
            pass
        return None, False

    def offer(self, account, arenas):
        self._scope(account)
        if self._flight is not None and not self.in_flight(account):
            self._flight = None  # The normal refresh can finish after returning to the garage.
        quota = None
        if not self._blocked and self._flight is None:
            current = self._quota()
            if current is not None:
                self._last_prompt_quota = current
            # Keep the checkboxes during a temporary read failure. Spending
            # still requires a current, positive quota in advance().
            quota = self._last_prompt_quota
        rows = self._rows()
        contexts = getattr(self.runtime, 'contexts', {})
        battles = []
        for arena in arenas:
            row = rows.get(arena) or contexts.get((account[0], arena), {})
            rating, estimated = self._rating(account, arena, row)
            battles.append((row.get('started_at') or 0, arena,
                            row.get('vehicle_name') or '', row.get('map_name') or '', rating, estimated))
        battles.sort(key=lambda row: (not row[0], row[0], int(row[1])))
        return {'quota': quota, 'battles': tuple(battles)}

    def start(self, account, order, quota):
        self._scope(account)
        if not self._blocked and self._flight is None:
            self._order, self._budget = tuple(order), quota

    def _next(self):
        self._order = self._order[1:]
        self._report = self._eligibility_deadline = None

    def _prepare(self, arena, now, still_current):
        if self._report is None:
            state = {'deadline': now + REPORT_SECONDS, 'success': None}
            self._report = state

            def reported(success):
                if self._report is state:
                    state['success'] = success is True

            if not still_current():
                return True
            self.native.request_report(arena, reported)
            return True
        return self._report['success'] is not False and now < self._report['deadline']

    def _confirm(self, now, still_current):
        arena, deadline = self._flight
        if not self._saved(arena):
            self.native.refresh_if_applied(self._account, arena, still_current)
        if self._saved(arena):
            self._flight = None
            LOG.info('Exit wait bonus saved')
            # Re-read pending, account and storage state before any new action.
            return 'busy'
        return 'busy' if now < deadline else self._failed()

    def _failed(self):
        self._blocked, self._flight = True, None
        self.cancel()
        LOG.warning('Exit wait bonus outcome unconfirmed')
        return 'failed'

    def advance(self, account, pending, now, still_current, allow_spend):
        self._scope(account)
        if self._flight is not None:
            try:
                return self._confirm(now, still_current)
            except Exception:
                return self._failed()
        if not allow_spend or not self._order or not self._budget:
            self.cancel()
            return None
        quota = self._quota()
        if quota == 0:
            self.cancel()
            return None
        rows = self._rows()
        while self._order:
            arena = self._order[0]
            if arena in pending:
                return 'busy'
            row = rows.get(arena, {})
            if row.get('outcome') != 'win' or row.get('xp_bonus_applied') is True:
                self._next()
                continue
            if quota is None:
                return 'busy'
            try:
                bundle = self.native.report(account, arena)
                if bundle is None:
                    if self._prepare(arena, now, still_current):
                        return 'busy'
                else:
                    eligibility = self.native.eligibility(arena, bundle)
                    if eligibility == 'sync':
                        if self._eligibility_deadline is None:
                            self._eligibility_deadline = now + ELIGIBILITY_SECONDS
                        if now < self._eligibility_deadline:
                            return 'busy'
                    elif eligibility == 'ready':
                        if not still_current():
                            return 'busy'
                        self._flight = arena, now + CONFIRM_SECONDS
                        self._budget -= 1
                        self._next()
                        self.native.apply(arena)
                        LOG.info('Exit wait bonus requested through native results')
                        return 'busy'
            except Exception as error:
                if self._flight is not None:
                    return self._failed()
                LOG.debug('Exit wait bonus battle unavailable: %s', type(error).__name__)
            self._next()
        return None
