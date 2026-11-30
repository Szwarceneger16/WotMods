# Recover missing and partial battle results

Recovery runs in the logged-in garage. It checks reports already posted by the
WoT client before asking the native `battleResultsCache.get` for a pending
battle. Outcomes and numeric fields stay unknown until a report confirms them.
Unavailable reports stay in history with their original session membership.

A rotating pass checks reports already in the client even during native request
cooldown, per-battle backoff, or an outstanding request. A native battle summary
can also supply the ID of a missed battle. The bounded candidate list stores
account-local IDs and receipt times across restarts. A candidate enters history
after a matching native report verifies the account, arena and supported mode.

## Report coverage and transport are separate

Each visible account battle receives an optional `recovery` presentation object.
Its `report_state` is `never_received`, `outcome_missing`, `partial_report` or
`complete`. Its transport `status` explains queuing, an active request, shared
cooldown, rate limiting, unavailable reports, rejected data or failed reads.
Fixed reason codes distinguish malformed envelopes, missing identity, missing
own-vehicle data, missing outcome/combat/XP/finance and request failures. Reports
from replays, unsupported modes and other accounts are ignored without accusing
the current battle of a parser error. Raw responses are never saved in diagnostics.

The Battles card shows a short recovery label for missing or partial reports.
Its existing hover help provides attempts, last/next attempt, last data source,
known native status and the report limitation. **Retry result** addresses exactly
one pending battle from the active account's ledger. The native window bridge
preserves its lifecycle guard; runtime revalidates account, identifier, pending
membership, player readiness and garage state. Manual retry and **Refresh** use
the same serialized queue and do not bypass shared-cache cooldown.

The overview shows complete reports, partial reports, unknown outcomes and
current requests. The request count describes account activity. Known outcomes
with missing XP or finances remain partial.

## Completeness repair

Normalization and merging share one coverage predicate. It requires an actual
received result, a recognized win/loss/draw, the seven required combat/XP values
and confirmed net values for credits, bonds and gold. Coverage is recomputed
after merging and deriving net only from known income and costs. Two complementary
partial reports can therefore complete one record. A partial report can carry
the native equipment subtotal separately so the mod can combine it with known
repair and ammunition costs even if the display breakdown came from other reads.
Derived totals follow later confirmed changes to their components. A directly
reported total retains the normal precedence rules for native reports.
Optional historical Base credits and mission details are not newly required.

The existing incremental history loader recomputes coverage from the stored
facts before building indexes, including when history is reloaded from disk.
Subsequent writes use the same coverage rule. This keeps startup work bounded
and preserves battle identity and session membership.
Late callbacks retain fill-only authority, and old raw-cache responses cannot
replace already applied XP bonuses.

## Persistent bounded scheduling

Small retry hints live in an account-hashed `recovery` child directory beside the
existing account history. This separate GenerationStore has checksums, backup
selection and stale-writer protection. It does not alter the battle-ledger schema.
Entries contain bounded counters, fixed status/code/source/reason enums and attempt
timestamps. Hints cannot establish statistics. Unchanged ticks do not save them.
History remains usable when hint storage fails.

Requests remain serial with a 30-second timeout. Current battles take priority;
due historical work receives a turn after at most three current requests.
Transient native cooldown, rate limit, unready-player and disconnected responses
do not inflate per-battle failure backoff. A response received during combat
updates the pause immediately in memory and saves it in the garage or on shutdown.
Repeated unavailable responses receive
longer bounded delays, up to 24 hours, with manual retry available later. Native
cooldown remains authoritative. Refresh preserves the unavailable-report delay.
A per-battle retry can shorten that delay while observing native cooldown and
minimum request spacing. Restart restores saved delays and diagnostics.

The hints are bounded to 4096 records, preferring eviction of completed/old hints.
Checkpointing counts journal updates across launches. Older hint journals with
accumulated eviction markers are compacted on the next write. Evicting a hint
never removes its battle. Payload enrichment is limited to visible
battle rows; no entire diagnostic ledger is sent to the frontend. Account and
region isolation, original sessions, duplicate handling, cache-consumer callbacks
and other mods' wrappers retain the existing boundaries.
One optional top-level `recovery.selected` acknowledgment keeps the most recently
retried retained off-page card current. It is owned by the active account and
contains diagnostics for only that existing battle. Metadata-only changes patch
the existing card nodes, preserving scroll position, focus and recorded values.

## Verification and live acceptance

Automated regressions use synthetic reports and controlled clocks. They cover
complementary merges, unknown outcomes, normalization rejection, restart,
account/region separation, corrupt hints, cooldown, unavailable backoff, queue
fairness, posted-report recovery, summary discovery, stale callbacks and the
guarded command bridge. Existing ledger, financial, WN8, bonus, observer and
session suites remain applicable.

For the real client acceptance check:

1. Install one active Session Stats package and record its version.
2. Record complete, partial and unknown counts before recovery. Open Battles and
   inspect one missing report's help, then try its **Retry result** in the garage.
3. Play a short Random Battle, leave before its result, restart, and let native
   recovery finish. Check the same battle and original timeline/session ownership.
4. Reconnect during recovery and check cooldown, late responses and a known native
   report opened by the stock UI. Confirm that other report consumers still work.
5. Record actual before/after unknown counts and remaining fixed reasons. If native
   WoT does not return a report, retain the gap and its diagnosis. Do not infer
   financial values or claim historical recovery from synthetic tests.

No real account ledger or running WoT client was available for this implementation.
Actual recovered battle count and server retention remain unmeasured.
