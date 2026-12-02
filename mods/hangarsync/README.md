# GRZ Hangar Sync

**Status: experimental, not yet verified inside the World of Tanks client.**

This independent `.wotmod` sends a read-only snapshot of **your own garage** to
the HTTPS garage service you configure on your computer. It does not read
battle opponents, automate inputs, mutate account data, install a background
process, or track activity after WoT exits.

## Battle Pass across seasons

With `include_missions: true`, version 0.12.0 also reads the client's current
Battle Pass season and configured chapters, including additional chapters.
Season/chapter IDs, localized names, dates, stage counts, variable point costs,
point totals, completion and Improved Pass state come from the native controller
and server configuration. No season name, chapter count, stage cost or deadline
is embedded in the mod. A later client API change may still require an adapter
update; missing data is reported as unavailable/partial, never invented as zero.
The snapshot replaces previous season data on each capture; it is not an archive
of historical seasons. No purchases, rewards claims or chapter selection occur.
The existing validated configuration is unchanged.

## Personal campaigns and operations

With `include_missions: true`, version 0.14.0 includes a bounded native campaign,
operation and mission-chain catalog. Stored quest selection is separate from
current campaign activity, pause and disabled state. A remembered selection in
an inactive campaign is never marked active. Unknown native states remain null.
The current mission in each chain comes from the client's `getActualQuests`,
with its native completion count, chain length and operation points where
available. Locked and unselected operations remain distinguishable. Existing
flat mission data stays compatible, with current summary quests emitted first.
See [the native API evidence](docs/PERSONAL_OPERATIONS_SOURCE_EVIDENCE.md).

## Data included

- All vehicles in the account's garage inventory, independent of the in-game
  carousel filters. Includes each vehicle's name, tier, nation, class, and
  premium or elite status.
- Native vehicle roles (from 0.13.0), including their semantic label key and
  localized full/group names where the running client supplies them. Roles are
  not inferred from vehicle names or account statistics. Missing role APIs leave
  the optional field absent; unavailable translations remain null. These are
  vehicle roles, not the separate Personal Missions role-category classifiers.
  From 0.14.0, resolved native role characteristics are also included as bounded
  plain text when available. The receiver can map role keys to its own artwork.
- Saved vehicle playlists, including names and vehicle types in their saved
  order. The client can keep a sold vehicle on a list. Such entries are counted
  by the receiver with their current garage loadout marked as unavailable.
- Currently active equipment, consumable, ammo and directive slots. Equipment
  is labeled standard, bond, bounty or experimental, with upgrade level where
  available; ammunition includes the loaded quantity.
- Acquired field modifications and selected modification-pair choices.
- With `include_session_stats` enabled, the native vehicle dossier creation date,
  shown as "Statistics started",
  when a synced existing dossier confirms at least one recorded battle.
  Missing or zero dates are omitted. This field works without Session Statistics.
- Crew member names, roles, qualifications and skills (optional). Structured
  learned and bonus perks include their native training percentages, zero-perk
  status, active state and native resolved tooltip effects where available.
  A shared native perk catalog supplies maximum-effect descriptions once per
  skill. Native major and bonus slot counts describe unselected/future slots.
  Unsupported details remain absent; the legacy perk-name list is preserved.
- Perk tooltips retain native short-description highlights as safe text spans,
  localized category/title, shared ALT mechanics/help paragraphs and a semantic
  key for the corresponding video. Current contextual descriptions
  are separate from maximum-training previews. The native progression setter
  supplies exact nonlinear XP values for a paid major perk being trained,
  including the discounted threshold and zero-perk explanation where available.
  XP is never estimated from a percentage. Missing client APIs leave fields
  absent. Bonus perks have no independent paid-XP progression. HTML entities
  are decoded, including the client's zero-width spacing marker; no raw HTML
  or executable markup is exported.
- The previous-battle crew remembered by the game's Return Crew feature
  (optional, enabled by `include_crew`). It is separate from the currently
  installed crew. Known members show their current location: barracks, an owned
  vehicle or unknown. Member profiles and training percentages are current
  readings, not saved battle-time skill statistics; no effects are calculated
  against the historical vehicle. Missing or dismissed members are omitted and
  counted. No remembered roster, unavailable data and a roster identical to
  current slot assignments have separate explicit statuses. Native member IDs
  remain local and are never included in snapshots or logs.

Snapshots are bounded to 1,900,000 encoded bytes. Repeated current perk text is
shared losslessly within the snapshot; skill identity, training, native values,
and legacy plain text remain intact. Identical current and remembered
slot assignments are sent once. Current and remembered crew are never silently
truncated; an oversized garage remains unsent instead of replacing complete data
with a partial roster. Optional mission and daily-statistics metadata can still
be omitted under the existing payload fallback rules.
- Native icon identifiers for vehicles, installed items and optional crew
  portraits. The receiver can use these keys to select its own static assets.
- A label you choose in the local config and the selected server region.
  The mod checks the in-game nickname against the local list before reading
  the garage or missions for sync. The nickname and list stay on your computer.
- Optional mission data from the lobby cache. This covers daily, daily bonus,
  daily epic, premium, and weekly missions, available personal missions across
  campaign branches, and Crucible series with their ordered stages. The mod
  includes localized descriptions, requirements, rewards, and progress fields
  when the game exposes them through the supported interfaces.

No payment details, passwords, session cookies, chat, player IP address, replay,
battle history, opponent information, or Wargaming authentication tokens are
read or transmitted. The package contains **no credentials, individual receiver
address, player nickname, account identifier or personal configuration**.

The client uses the cached GUI inventory objects; it does not scrape memory,
intercept Wargaming network traffic or read private game files. Alternate
equipment/ammo loadouts are not exported in this initial version: the **active
configuration** is the one reported. If any owned vehicle cannot be read, the
snapshot fails closed rather than silently replacing a complete garage with
partial data.

## Session Statistics integration

Set `include_session_stats` to `true` and install a Session Stats build with
`read_hangar_stats` to enable vehicle WN8,
recorded Random Battle counts, net credit earnings, last-played timestamps and
daily counts for the latest 366 calendar days. Hangar reads the already running
mod through its bounded public API. It never opens that mod's ledger or calculates
WN8 or finances. A missing or unsupported provider leaves the garage available.
While Session Stats loads or refreshes history, Hangar Sync waits for the next
capture so it can keep the previous snapshot available on the receiver.
An ownership-start date is unknown because the game exposes no reliable current
purchase timestamp.

This version sends
the native vehicle icon identifier, mission condition identifiers and reward
labels so the receiver can select the corresponding graphics.

## Installation

1. Download `GRZ_Hangar_Sync-v<version>.zip` from the
   [latest WotMods Release](https://github.com/Szwarceneger16/WotMods/releases/latest).
2. Extract it into the **physical World of Tanks installation**. The ZIP
   contains `GRZ_Hangar_Sync.wotmod` under the WoT client directory selected
   for that release. Replace the previous copy for that client version.
3. In `mods/configs`, copy `GRZ_Hangar_Sync.json.example` to
   `GRZ_Hangar_Sync.json`.
4. Set `endpoint_url` to the full HTTPS route provided by your receiver, such
   as `https://garage.example.invalid/api/sync`. Use a receiver you trust with
   the selected garage data. The receiver must implement the contract below.
5. Enter the receiver's device credential in `device_token`. If the receiver
   requires a separate bearer token, enter its bare value in `access_token`
   and set `access_token_header` to the header it expects. Leave
   `access_token` empty when the device credential is sufficient.
6. Set `display_name` to a label for your garage, choose the WoT `region` and
   enter one nickname in `allowed_players`, such as `["CommanderOne"]`.
   The mod matches the whole nickname without regard to case and verifies the
   client's region before collecting a snapshot.
7. Choose the optional sections to send, set `enabled` to `true` and restart
   WoT. The mod sends snapshots while the matched account is in the garage.

The installer ships a disabled `.example` template. Synchronization requires a
separate, fully validated `GRZ_Hangar_Sync.json` with explicit values for every
field, including a device credential and one allowed nickname. Keep that
file on your own PC and share the unmodified installer ZIP.

When upgrading a local preview, use the current template and copy your local
endpoint, credentials and account settings into it. Set `access_token_header`
to the header required by your receiver if it uses a separate access token.
Restart WoT after editing the config.

## Configuration

```json
{
  "enabled": false,
  "endpoint_url": "",
  "device_token": "",
  "access_token": "",
  "access_token_header": "Authorization",
  "region": "EU",
  "display_name": "",
  "allowed_players": [],
  "include_crew": false,
  "interval_seconds": 120,
  "include_missions": false,
  "include_session_stats": false,
  "mission_diagnostics": false
}
```

Keep your private URL, tokens and allowed nicknames in
`mods/configs/GRZ_Hangar_Sync.json`. The mod rejects missing, unknown and
duplicate fields, wrong types and invalid values. The sync interval must be
an integer from 30 to 600 seconds. `include_crew` enables the crew section,
including references to available portraits. `include_missions` enables missions
and Battle Pass. `include_session_stats` enables vehicle dossier dates and
the optional Session Stats section. The installer turns all three off.
The network client uses HTTPS with certificate and hostname verification,
rejects redirects, disables proxy discovery, times out after eight seconds and
backs off after failures. It never logs tokens, URLs, nicknames, headers,
exception text or snapshot bodies. Snapshot changes are sent
asynchronously from a daemon worker (the game thread never waits on HTTPS).
No permanent queue is written to disk. On game shutdown the process terminates
the worker; on explicit mod teardown it cancels its scheduled callbacks.

## Receiver contract

The mod sends a JSON POST to `endpoint_url` with `Content-Type: application/json`
and the device credential in `X-WoT-Device-Token`. A nonempty `access_token`
adds `Bearer <token>` in `access_token_header`, which defaults to
`Authorization`. The receiver should validate the device credential, accept
snapshot `schemaVersion: 1`, and return HTTP 200 with `{"ok":true}` after accepting
the snapshot. It should handle optional `missions`, `battlePass` and
`sessionStats` fields according to the enabled sections. The endpoint may use
a custom hostname, port and path over verified HTTPS. Put credentials in the
config's token fields. The URL must omit user info, query and fragment.

## First garage test

1. Install the updated `.wotmod`. Copy the example to a local config, keep
   `"enabled": false` and set `"mission_diagnostics": true` for a local-only test.
2. Start WoT, enter the garage, and open the Missions, Crucible, and Personal
   Missions tabs, including Operation Fossa if available. Leave WoT in the
   garage for about three minutes. No battle or mission activation is required.
3. Open `%APPDATA%\GRZ_Hangar_Sync` in Windows Explorer and share only
   `missions_diagnostics.log`. If AppData is unavailable the same folder is
   under `%LOCALAPPDATA%`.

The mission log contains timestamps, fixed categories and status codes,
recognized exception types, and counts of rows and available fields. It
excludes mission IDs and content, progress values, account details, paths,
URLs, and secrets. The probe runs up to nine times in the garage, about
20 seconds apart. This local probe runs independently of the sync switch and
nickname so you can diagnose mission support before configuring sync.
To stop these local scans, set `"mission_diagnostics": false` in a valid config.

## Build and validation

```bash
python3 -m unittest discover -s tests -v
python3 tools/build.py --client-version 2.4.1.1
```

The deterministic builder creates a self-contained Python 2.7 bytecode
bootstrap. The ZIP contains only the `.wotmod`, a safe example config,
documentation and checksums. No GitHub upload or remote publication is
required for local installation.

## Diagnostics and limitations

Private diagnostic logs are written to
`%APPDATA%\GRZ_Hangar_Sync\hangar_sync.log` on Windows. If `%APPDATA%` is
unavailable, `%LOCALAPPDATA%` is used. The log rotates at 512 KiB and keeps
two older files (`hangar_sync.log.1`, `hangar_sync.log.2`). No external
telemetry, crash reporter or background logger is installed. If the log cannot
be opened, network synchronization remains disabled.

Log entries use UTC timestamps and fixed diagnostic codes:

- `event=config_failed code=file_not_found`: copy the example config to
  `mods/configs/GRZ_Hangar_Sync.json`.
- `event=config_failed code=missing_fields` means the config lacks a required
  key. Compare it with the supplied example.
- `event=config_failed code=display_name_invalid` means the label is missing
  for an enabled config or has an invalid length or characters.
- `event=config_failed code=players_list_empty` means sync is enabled and
  the account list needs one nickname.
- `event=config_failed code=players_list_invalid` means the account list has
  an invalid format, a malformed nickname, or more than one entry.
- `event=config_failed code=endpoint_url_invalid`: check the HTTPS sync route.
- `event=config_failed code=tokens_missing_or_invalid`: verify the token
  settings; do not paste their values into a support ticket.
- `event=capture_skipped reason=player_not_allowed` means the signed-in account
  is outside the allowed list. The log omits its nickname.
- `event=capture_skipped reason=region_mismatch`: select the actual WoT region.
- `event=capture_failed error_type=...`: possible game inventory API change;
  only a known error type is logged, never a traceback or exception message.
- `event=send_failed kind=http http_status=401` or `403`: possible access,
  pairing or receiver authentication issue; check the private tokens locally.
- `event=send_failed kind=tls`, `timeout` or `connection`: inspect clock,
  network connectivity and certificate support.
- `event=send_success`: the receiver acknowledged a garage snapshot.
- `event=artwork_read`: counts of artwork found and requested for vehicles,
  items, and crew. No filenames are logged.
- `event=artwork_send_success` or `event=artwork_send_failed`: outcome of a
  separate artwork batch. A failed batch can retry on a later garage capture.

No log line contains credentials, URLs, nicknames, garage contents, HTTP
response bodies or full exception tracebacks. The log contains timestamps,
version, event/status codes, attempt/retry counts and payload sizes only.
It remains on your PC after WoT closes so you can inspect it later.

This code is based on the current decompiled EU client APIs. The active WoT
release may change them; local schema/build tests are not evidence that the
in-game integration works. Verify installation, inventory accuracy (including
field modifications), TLS compatibility and receiver pairing in a client
session before enabling for normal use or publishing a stable Release.

Relevant game modules include `gui/shared/gui_items/Vehicle.py`,
`gui/shared/gui_items/vehicle_equipment.py`,
`gui/veh_post_progression/models/progression.py` and
`gui/shared/gui_items/Tankman.py`.
