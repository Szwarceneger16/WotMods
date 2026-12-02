#!/usr/bin/env python3
"""Package verified builds, migrate legacy snapshots, and write release download notes.

No builds or GitHub mutations happen here. Current-format installers are
validated and carried byte-for-byte unless their game directory must change.
"""
import argparse
import base64
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import re
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DATE = (2026, 10, 24, 0, 0, 0)
SEMVER = r'(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)'
CLIENT = '2.4.1.1'
SESSIONSTATS_PACKAGE = 'grz_sessions_stats.wotmod'
PREVIOUS_SESSIONSTATS_PACKAGE = 'GRZ_Session_Stats.wotmod'
KINDS = {
    'staysharp': ('StaySharp-Medkit-v', 'com.staysharp.medkitreminder_', 'Stay Sharp Medkit'),
    'sessionstats': ('Session-Stats-v', 'grz.sessionstats_', 'Session Stats'),
    'hangarsync': ('GRZ_Hangar_Sync-v', 'com.grz.hangarsync_', 'Hangar Sync'),
    'aimtimer': ('GRZ_AimTimer-v', 'com.grz.aimtimer_', 'GRZ AimTimer'),
    'rangefinder': ('GRZ_Rangefinder-v', 'com.grz.rangefinder_', 'GRZ Rangefinder'),
}
RETICLE_PACKAGES = {'aimtimer': 'GRZ_AimTimer.wotmod', 'rangefinder': 'GRZ_Rangefinder.wotmod'}
HANGAR_PACKAGE = 'GRZ_Hangar_Sync.wotmod'
HANGAR_CONFIG = 'mods/configs/GRZ_Hangar_Sync.json.example'
HANGAR_MODULES = {
    'mod_grz_hangar_sync', 'grz_hangar_battle_pass', 'grz_hangar_crew',
    'grz_hangar_stats', 'grz_hangar_mission_metadata',
}
HANGAR_EXAMPLE = {
    'enabled': False, 'endpoint_url': '', 'device_token': '',
    'access_token': '', 'access_token_header': 'Authorization',
    'region': 'EU', 'display_name': '',
    'allowed_players': [], 'include_crew': False, 'interval_seconds': 120,
    'include_missions': False, 'include_session_stats': False,
    'mission_diagnostics': False,
}
MEDKIT_INSTALLED_PACKAGE = 'GRZ_Medkit_Reminder.wotmod'
MEDKIT_GARAGE_RESOURCE = 'res/gui/gameface/mods/staysharp_medkit/footer.js'
OPENWG_PACKAGE = 'net.openwg.gameface_1.2.2.wotmod'
OPENWG_SHA256 = '2bb65f28663e3ab34b5a1102a1bbd1f6e17a65e1f6a898a8645c4ab732b50184'


def medkit_gameface_dependency():
    """Decode the existing, unmodified vendor package; never fetch at build time."""
    path = ROOT / 'mods/staysharp/assets/openwg_gameface_1.2.2.wotmod.b85'
    if path.is_symlink() or not path.is_file() or path.stat().st_size > 128 * 1024:
        raise ValueError('Missing or invalid bundled OpenWG dependency')
    payload = base64.b85decode(b''.join(path.read_bytes().split()))
    if digest(payload) != OPENWG_SHA256:
        raise ValueError('Bundled OpenWG dependency checksum mismatch')
    return payload


def digest(data):
    return hashlib.sha256(data).hexdigest()


def unique_json(data):
    def pairs(items):
        result = {}
        for key, value in items:
            if key in result:
                raise ValueError('Duplicate JSON field')
            result[key] = value
        return result
    return json.loads(data, object_pairs_hook=pairs)


def registered_kinds(path=None):
    """Require the current explicit registry, not every supported file format."""
    path = ROOT / 'scripts/release_modules.json' if path is None else Path(path)
    data = unique_json(path.read_text(encoding='utf-8'))
    if not isinstance(data, dict) or data.get('schema_version') != 1 or not isinstance(data.get('modules'), list):
        raise ValueError('Invalid release registry')
    ids = []
    for entry in data['modules']:
        if not isinstance(entry, dict):
            raise ValueError('Invalid module registry entry')
        kind = entry.get('id')
        if not isinstance(kind, str) or kind not in KINDS or entry.get('installer_prefix') != KINDS[kind][0]:
            raise ValueError('Unregistered installer format')
        ids.append(kind)
    if not ids or len(ids) != len(set(ids)):
        raise ValueError('Invalid registered installer module set')
    return set(ids)


def safe(name):
    return (name and not any(c in name for c in '\\\r\n\x00:') and
            not name.startswith('/') and
            all(p not in ('', '.', '..') for p in name.split('/')))


def read_zip(path):
    with zipfile.ZipFile(path) as archive:
        infos = archive.infolist()
        if len(infos) != len({i.filename for i in infos}):
            raise ValueError('Duplicate ZIP members')
        if sum(i.file_size for i in infos) > 100 * 1024 * 1024:
            raise ValueError('Installer exceeds size limit')
        result = {}
        for info in infos:
            if not safe(info.filename.rstrip('/')) or info.flag_bits & 1:
                raise ValueError('Unsafe ZIP member')
            if (info.external_attr >> 16) & 0o170000 == 0o120000:
                raise ValueError('Symlink ZIP member')
            if not info.is_dir():
                result[info.filename] = archive.read(info)
        return result


def check_manifest(files, manifest='SHA256SUMS.txt'):
    rows = files[manifest].decode('ascii').splitlines()
    expected = {}
    for row in rows:
        match = re.fullmatch(r'([0-9a-f]{64})  (.+)', row)
        if not match or not safe(match[2]) or match[2] in expected:
            raise ValueError('Invalid checksum manifest')
        expected[match[2]] = match[1]
    actual = {n: digest(b) for n, b in files.items() if n != manifest}
    if not actual or actual != expected:
        raise ValueError('Checksum manifest does not match complete contents')


def directory_files(directory):
    paths = list(Path(directory).iterdir())
    if any(not p.is_file() or p.is_symlink() for p in paths):
        raise ValueError('Expected regular release files')
    return {p.name: p.read_bytes() for p in paths}


def manifest(directory):
    files = directory_files(directory)
    (Path(directory) / 'SHA256SUMS.txt').write_text(''.join(
        digest(b) + '  ' + n + '\n' for n, b in sorted(files.items())
        if n != 'SHA256SUMS.txt'), encoding='ascii')


def identity(name):
    for kind, (prefix, _, _) in KINDS.items():
        if name.startswith(prefix) and name.endswith('.zip'):
            version = name[len(prefix):-4]
            if re.fullmatch(SEMVER, version):
                return kind, version
    raise ValueError('Unknown installer filename: ' + name)


def installer_name(kind, version):
    if not re.fullmatch(SEMVER, version):
        raise ValueError('Invalid version')
    return KINDS[kind][0] + version + '.zip'


def installed_package(kind, version, report=None):
    if kind == 'hangarsync':
        return HANGAR_PACKAGE
    if kind in RETICLE_PACKAGES:
        return RETICLE_PACKAGES[kind]
    legacy = KINDS[kind][1] + version + '.wotmod'
    if kind != 'sessionstats':
        return legacy
    name = (report or {}).get('installed_package', legacy)
    if name not in (legacy, SESSIONSTATS_PACKAGE, PREVIOUS_SESSIONSTATS_PACKAGE):
        raise ValueError('Invalid installed package filename')
    return name


def bundled_languages(report, package):
    resource = report.get('languages_resource')
    if resource != 'res/grz_session_stats/languages.json' or 'languages_config_sha256' in report:
        raise ValueError('Invalid bundled language metadata')
    if resource not in package or digest(package[resource]) != report.get('languages_resource_sha256'):
        raise ValueError('Bundled language resource hash mismatch')
    catalog = json.loads(package[resource].decode('utf-8'))
    if (type(catalog.get('schema_version')) is not int or catalog['schema_version'] != 1 or
            set(catalog.get('languages', {})) != {'en', 'pl', 'ru', 'fr', 'de', 'es', 'uk'}):
        raise ValueError('Bundled language catalog does not match supported languages')
    return resource


def verify(path):
    kind, version = identity(path.name)
    files = read_zip(path)
    if kind == 'hangarsync':
        return verify_hangar(version, files)
    doc = 'docs/' + kind + '/'
    check_manifest(files, doc + 'SHA256SUMS.txt')
    report = json.loads(files[doc + 'INSTALLER.json'])
    if report != {'format': 1, 'mod': kind, 'version': version,
                  'client_version': report.get('client_version')}:
        raise ValueError('Installer identity mismatch')
    client = report['client_version']
    if not isinstance(client, str) or not re.fullmatch(r'[0-9]+(?:\.[0-9]+){3}', client):
        raise ValueError('Invalid client version')
    build_report = json.loads(files.get(doc + 'BUILD.json', b'{}')) if kind == 'sessionstats' else None
    primary = 'mods/' + client + '/' + installed_package(kind, version, build_report)
    if primary not in files:
        stable = 'mods/' + client + '/' + MEDKIT_INSTALLED_PACKAGE
        if kind == 'staysharp' and stable in files:
            primary = stable
        else:
            raise ValueError('Missing primary mod')
    package = read_zip(io.BytesIO(files[primary]))
    import xml.etree.ElementTree as ET
    meta = ET.fromstring(package['meta.xml'])
    if meta.findtext('id') != KINDS[kind][1][:-1] or meta.findtext('version') != version:
        raise ValueError('Primary metadata does not match installer')
    for name in files:
        if name.startswith('mods/'):
            if name.startswith('mods/configs/'):
                if not name.endswith('.json.example'):
                    raise ValueError('Active configuration in installer')
                json.loads(files[name].decode('utf-8'))
            elif not (name.startswith('mods/' + client + '/') and name.endswith('.wotmod')):
                raise ValueError('Unexpected installation path')
        elif not name.startswith(doc):
            raise ValueError('Unexpected documentation path')
    wanted = {primary}
    if kind in RETICLE_PACKAGES:
        dependency = 'mods/' + client + '/net.openwg/' + OPENWG_PACKAGE
        wanted.add(dependency)
        validate_reticle_installer(kind, version, files, package, primary, dependency, doc)
    elif kind == 'sessionstats':
        wanted.add('mods/' + client + '/net.openwg/net.openwg.gameface_1.2.2.wotmod')
        if not wanted <= files.keys():
            raise ValueError('Missing OpenWG dependency')
        embedded = build_report.get('languages_resource')
        examples = ('grz.sessionstats.json',) if embedded else ('grz.sessionstats.json', 'grz.sessionstats.languages.json')
        if embedded:
            bundled_languages(build_report, package)
            if 'mods/configs/grz.sessionstats.languages.json.example' in files:
                raise ValueError('External translations in bundled-language installer')
        for filename in examples:
            if 'mods/configs/' + filename + '.example' not in files:
                raise ValueError('Missing configuration example')
    elif 'mods/configs/staysharp.medkit.json.example' not in files:
        raise ValueError('Missing configuration example')
    if kind == 'staysharp' and MEDKIT_GARAGE_RESOURCE in package:
        dependency = 'mods/' + client + '/net.openwg/' + OPENWG_PACKAGE
        wanted.add(dependency)
        if dependency not in files or digest(files[dependency]) != OPENWG_SHA256:
            raise ValueError('Missing or modified medkit OpenWG dependency')
        if doc + 'OPENWG_LICENSE' not in files:
            raise ValueError('Missing medkit OpenWG license')
    if {n for n in files if n.startswith('mods/') and n.endswith('.wotmod')} != wanted:
        raise ValueError('Unexpected mod package')
    return kind, version, client, files, primary


def validate_reticle_installer(kind, version, files, package, primary, dependency, doc):
    allowed = {primary, dependency, *(doc + name for name in (
        'INSTALLER.json', 'INSTALL.txt', 'README.md', 'OPENWG_LICENSE',
        'SHA256SUMS.txt', 'COMPATIBILITY.txt'
    ))}
    if set(files) - allowed or not files.get(doc + 'README.md') or not files.get(doc + 'INSTALL.txt'):
        raise ValueError('Unexpected reticle installer members')
    if dependency not in files or digest(files[dependency]) != OPENWG_SHA256 or not files.get(doc + 'OPENWG_LICENSE'):
        raise ValueError('Missing or modified reticle OpenWG dependency')
    prefix = 'grz_' + kind
    bootstrap = 'res/scripts/client/gui/mods/mod_' + prefix + '.pyc'
    resource_version = 'v' + version.replace('.', '_')
    ui = 'res/gui/gameface/mods/' + prefix + '/' + resource_version + '/'
    registry = 'res/gui/gen_resources/grz.' + kind + '.' + resource_version + '.json'
    title = RETICLE_PACKAGES[kind][len('GRZ_'):-len('.wotmod')]
    flash = 'res/gui/flash/grz' + title
    hosts = {flash + name + '_' + resource_version + '.swf'
             for name in ('ReticleDecorPreview', 'BattleMechanicsPreview')}
    expected = {bootstrap, registry, *hosts, *(ui + name for name in (
        'settings.html', 'settings.js', 'settings.css', 'footer.js', 'footer.css', 'preview_scenes.js'
    ))}
    if not expected <= package.keys():
        raise ValueError('Missing reticle runtime or settings resources')
    for name, data in package.items():
        if name in {'meta.xml', registry, *hosts}:
            continue
        if name.startswith(ui) and name.endswith(('.html', '.css', '.js', '.png')):
            continue
        if name.startswith('res/gui/maps/' + prefix + '/') and name.endswith('.dds'):
            continue
        if (name == bootstrap or name.startswith('res/scripts/client/' + prefix + '/')):
            if name.endswith('.pyc') and len(data) > 8 and data.startswith(b'\x03\xf3\r\n'):
                continue
        raise ValueError('Unexpected reticle package resource: ' + name)


def verify_hangar(version, files):
    """Verify the native ZIP without executing or rewrapping its bytecode."""
    primaries = [name for name in files if re.fullmatch(
        r'mods/[0-9]+(?:\.[0-9]+){3}/GRZ_Hangar_Sync\.wotmod', name)]
    if len(primaries) != 1:
        raise ValueError('Missing or ambiguous Hangar package')
    primary = primaries[0]
    client = primary.split('/')[1]
    if set(files) != {primary, HANGAR_CONFIG, 'README.md', 'SHA256SUMS.txt'}:
        raise ValueError('Unexpected Hangar installer members')
    # The native format hashes installable bytes; its README is a separate,
    # bounded text member. The external Release manifest covers the entire ZIP.
    check_manifest({name: files[name] for name in (primary, HANGAR_CONFIG, 'SHA256SUMS.txt')})
    example = unique_json(files[HANGAR_CONFIG].decode('utf-8'))
    if (example != HANGAR_EXAMPLE or not isinstance(example, dict) or
            any(type(example[key]) is not type(value) for key, value in HANGAR_EXAMPLE.items())):
        raise ValueError('Hangar example must be disabled and credential-free')
    if not files['README.md'] or len(files['README.md']) > 512 * 1024:
        raise ValueError('Invalid Hangar README')
    files['README.md'].decode('utf-8')
    package = read_zip(io.BytesIO(files[primary]))
    expected = {'meta.xml'} | {
        'res/scripts/client/gui/mods/' + name + '.pyc' for name in HANGAR_MODULES}
    if set(package) != expected:
        raise ValueError('Unexpected Hangar package resources')
    import xml.etree.ElementTree as ET
    meta = ET.fromstring(package['meta.xml'])
    if (meta.tag != 'root' or len(meta.findall('id')) != 1 or len(meta.findall('version')) != 1
            or meta.findtext('id') != 'com.grz.hangarsync' or meta.findtext('version') != version):
        raise ValueError('Hangar metadata does not match installer')
    if any(len(package[name]) <= 8 or not package[name].startswith(b'\x03\xf3\r\n')
           for name in expected - {'meta.xml'}):
        raise ValueError('Invalid Hangar Python 2.7 resource')
    return 'hangarsync', version, client, files, primary


def write_hangar(directory, version, client, files):
    """Retarget a verified native archive while retaining every payload byte."""
    primary = 'mods/' + client + '/' + HANGAR_PACKAGE
    files['SHA256SUMS.txt'] = ''.join(
        digest(files[name]) + '  ' + name + '\n' for name in (primary, HANGAR_CONFIG)).encode('ascii')
    target = directory / installer_name('hangarsync', version)
    with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, data in files.items():
            info = zipfile.ZipInfo(name, (2026, 11, 3, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            archive.writestr(info, data)
    verify(target)
    return target


def write_installer(directory, kind, version, client, files):
    doc = 'docs/' + kind + '/'
    files[doc + 'INSTALLER.json'] = (json.dumps({
        'format': 1, 'mod': kind, 'version': version, 'client_version': client
    }, sort_keys=True) + '\n').encode('ascii')
    upgrade = ('Target client: ' + client + '. Remove older versions of this same mod\n'
               'from the active mods/' + client + '/ folder before starting the game.\n\n')
    mod_dir = 'mods/' + client + '/'
    if kind == 'staysharp' and mod_dir + MEDKIT_INSTALLED_PACKAGE in files:
        upgrade = ('Target client: ' + client + '. Installed file: ' + MEDKIT_INSTALLED_PACKAGE + '.\n'
                   'When upgrading from versioned filenames, first remove the old\n'
                   'com.staysharp.medkitreminder_*.wotmod files from mods/' + client + '/.\n'
                   'Later updates overwrite the same ' + MEDKIT_INSTALLED_PACKAGE + ' file.\n'
                   'The ZIP filename and the mod metadata retain the version number.\n\n')
    elif kind == 'staysharp':
        filename = installed_package(kind, version)
        upgrade = ('Target client: ' + client + '. Installed file: ' + filename + '.\n'
                   'Remove any other versions of this same mod from ' + mod_dir + '\n'
                   'before starting the game. Keep the installed ' + filename + ' file.\n\n')
    includes_medkit_footer = kind == 'staysharp' and (
        'mods/' + client + '/net.openwg/' + OPENWG_PACKAGE in files)
    dependency_note = ('OpenWG Gameface is included for the garage settings button.\n'
                       'Its shared package is identical to the one used by Session Stats.\n'
                       'Keep it when uninstalling if another mod still uses it.\n'
                       'Record shortcuts in the garage medkit popup; successful changes\n'
                       'are saved in mods/configs/staysharp.medkit.json immediately.\n'
                       if includes_medkit_footer else
                       'OpenWG is included in Session Stats; no separate download is required.\n')
    configuration_note = (
        'The mod works with its built-in defaults. Configuration examples in\n'
        'mods/configs/ end in .json.example and are not loaded. To customize,\n'
        'copy the desired example, remove only .example, then edit the JSON.\n'
        'Keep your existing .json files when updating. Restart the game after edits.\n'
        + dependency_note
    )
    if kind in RETICLE_PACKAGES:
        filename = RETICLE_PACKAGES[kind]
        upgrade = ('Target client: ' + client + '. Installed file: ' + filename + '.\n'
                   'Remove older preview copies named ' + filename[:-7] + '_v*.wotmod\n'
                   'from this client version folder before starting the game.\n\n')
        configuration_note = ('Use the mod settings in the game. Existing settings are kept.\n'
                              'The same OpenWG Gameface package is shared by compatible mods.\n'
                              'See README.md for setup and the optional companion mod.\n')
    files[doc + 'INSTALL.txt'] = (
        KINDS[kind][2] + ' ' + version + '\n\n'
        'Close World of Tanks. Extract this ZIP into the game installation folder\n'
        '(the folder containing WorldOfTanks.exe), preserving the mods/ paths.\n'
        + upgrade +
        configuration_note
    ).encode('utf-8')
    files[doc + 'SHA256SUMS.txt'] = ''.join(digest(b) + '  ' + n + '\n'
        for n, b in sorted(files.items())).encode('ascii')
    target = directory / installer_name(kind, version)
    with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, data in sorted(files.items()):
            info = zipfile.ZipInfo(name, DATE)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data)
    verify(target)
    return target


def package(source, destination, kind, client=CLIENT):
    source, destination = Path(source), Path(destination)
    files = directory_files(source)
    if kind == 'hangarsync':
        installers = [name for name in files if name.startswith(KINDS[kind][0]) and name.endswith('.zip')]
        if len(installers) != 1 or set(files) != {HANGAR_PACKAGE, installers[0]}:
            raise ValueError('Unexpected Hangar build assets')
        original = source / installers[0]
        _, _, actual_client, bundle, primary = verify(original)
        if actual_client != client or bundle[primary] != files[HANGAR_PACKAGE]:
            raise ValueError('Hangar installer and verified build disagree')
        expected_example = ROOT / 'mods/hangarsync/GRZ_Hangar_Sync.json.example'
        if (expected_example.is_symlink() or not expected_example.is_file() or
                bundle[HANGAR_CONFIG] != expected_example.read_bytes()):
            raise ValueError('Hangar installer and reviewed example disagree')
        destination.mkdir(parents=True, exist_ok=True)
        target = destination / original.name
        target.write_bytes(files[original.name])
        verify(target)
        return target
    check_manifest(files)
    _, primary_prefix, _ = KINDS[kind]
    primaries = [n for n in files if n.startswith(primary_prefix) and n.endswith('.wotmod')]
    if len(primaries) != 1:
        raise ValueError('Expected exactly one primary package')
    primary = primaries[0]
    version = primary[len(primary_prefix):-7]
    installer_name(kind, version)
    payload = {}
    if kind == 'sessionstats':
        report = json.loads(files['BUILD.json'])
        if report['version'] != version:
            raise ValueError('Build version mismatch')
        client = report['client_target']
        installed_primary = installed_package(kind, version, report)
        config_name = 'grz.sessionstats.json' + ('.example' if installed_primary in
            (SESSIONSTATS_PACKAGE, PREVIOUS_SESSIONSTATS_PACKAGE) else '')
        bundle = read_zip(io.BytesIO(files['wot-statystyki-sesji-v' + version + '.zip']))
        # Check the exact files against the separately verified build; a stale
        # installer must never replace the validated package/config/dependency.
        for name, expected in (
            ('mods/' + client + '/' + installed_primary, files[primary]),
            ('mods/' + client + '/net.openwg/net.openwg.gameface_1.2.2.wotmod',
             files['net.openwg.gameface_1.2.2.wotmod']),
            ('mods/configs/' + config_name, files['grz.sessionstats.json']),
        ):
            if bundle.get(name) != expected:
                raise ValueError('Installer and verified build disagree')
        embedded = report.get('languages_resource')
        if embedded:
            resources = read_zip(io.BytesIO(files[primary]))
            bundled_languages(report, resources)
            if 'mods/configs/grz.sessionstats.languages.json' in bundle:
                raise ValueError('External translations in bundled-language build')
        else:
            # Preserve previously published installers byte-for-byte on carry-forward.
            language = bundle['mods/configs/grz.sessionstats.languages.json']
            if digest(language) != report['languages_config_sha256']:
                raise ValueError('Language configuration hash mismatch')
        for name, data in bundle.items():
            if name == 'SHA256SUMS.txt':
                continue
            if name.startswith('mods/configs/'):
                payload[name if name.endswith('.json.example') else name + '.example'] = data
            elif name.startswith('mods/'):
                payload[name] = data
            else:
                # Preserve licenses, source and build information; keep guides
                # for each mod separate when both ZIPs are extracted together.
                payload['docs/sessionstats/' + name] = data
    elif kind in RETICLE_PACKAGES:
        if set(files) != {primary, 'SHA256SUMS.txt'}:
            raise ValueError('Unexpected reticle build assets')
        payload['mods/' + client + '/' + RETICLE_PACKAGES[kind]] = files[primary]
        payload['mods/' + client + '/net.openwg/' + OPENWG_PACKAGE] = medkit_gameface_dependency()
        payload['docs/' + kind + '/README.md'] = (ROOT / 'mods' / kind / 'README.md').read_bytes()
        payload['docs/' + kind + '/OPENWG_LICENSE'] = (ROOT / 'mods/staysharp/assets/OPENWG_LICENSE').read_bytes()
    else:
        module = ROOT / 'mods/staysharp'
        payload['mods/' + client + '/' + MEDKIT_INSTALLED_PACKAGE] = files[primary]
        resources = read_zip(io.BytesIO(files[primary]))
        if MEDKIT_GARAGE_RESOURCE in resources:
            payload['mods/' + client + '/net.openwg/' + OPENWG_PACKAGE] = medkit_gameface_dependency()
            license_path = module / 'assets/OPENWG_LICENSE'
            if license_path.is_symlink() or not license_path.is_file():
                raise ValueError('Missing bundled OpenWG license')
            payload['docs/staysharp/OPENWG_LICENSE'] = license_path.read_bytes()
            guide = module / 'docs/INSTALACJA.md'
            if guide.is_file():
                payload['docs/staysharp/INSTALACJA.md'] = guide.read_bytes()
        sample = module / 'staysharp.medkit.example.json'
        payload['mods/configs/staysharp.medkit.json.example'] = (
            sample.read_bytes() if sample.is_file() else b'{\n  "language": "auto"\n}\n')
        for name in ('CHANGELOG.md', 'docs/AUDIO.md', 'assets/VOICE_NOTICE.txt'):
            path = module / name
            if path.is_file():
                payload['docs/staysharp/' + path.name] = path.read_bytes()
    destination.mkdir(parents=True, exist_ok=True)
    return write_installer(destination, kind, version, client, payload)


def retarget_installers(directory, client):
    seen = set()
    reports = []
    for path in sorted(directory.iterdir()):
        report = verify(path)
        kind = report[0]
        if kind in seen:
            raise ValueError('Multiple versions of the same installer')
        seen.add(kind)
        reports.append(report)
    # A new game directory requires both installers to move together.
    # Verify all source archives first and never roll a newer target back.
    target = tuple(map(int, client.split('.')))
    if any(tuple(map(int, report[2].split('.'))) > target for report in reports):
        raise ValueError('Refusing to downgrade a newer game client target')
    with tempfile.TemporaryDirectory() as temporary:
        for kind, version, previous, payload, _ in reports:
            if previous == client:
                continue
            doc = 'docs/' + kind + '/'
            payload = dict(payload)
            if kind == 'hangarsync':
                prefix = 'mods/' + previous + '/'
                payload = {(('mods/' + client + '/' + name[len(prefix):])
                            if name.startswith(prefix) else name): data
                           for name, data in payload.items()}
                write_hangar(Path(temporary), version, client, payload)
                continue
            del payload[doc + 'SHA256SUMS.txt']
            prefix = 'mods/' + previous + '/'
            payload = {(('mods/' + client + '/' + name[len(prefix):])
                        if name.startswith(prefix) else name): data
                       for name, data in payload.items()}
            payload[doc + 'COMPATIBILITY.txt'] = (
                'Installer retargeted from ' + previous + ' to ' + client + '.\n'
                'The mod binaries were carried forward unchanged; this is not an in-game compatibility test.\n'
                'Historical build metadata and source documentation describe the original build.\n'
            ).encode('ascii')
            write_installer(Path(temporary), kind, version, client, payload)
        for path in Path(temporary).iterdir():
            (directory / path.name).write_bytes(path.read_bytes())


def normalize(directory, client=CLIENT):
    """Validate a new snapshot, or convert a checksum-verified legacy snapshot."""
    directory = Path(directory)
    files = directory_files(directory)
    modern = [n for n in files if n.startswith(tuple(v[0] for v in KINDS.values()))]
    if modern:
        if set(files) - set(modern):
            raise ValueError('Mixed legacy/current snapshot')
        retarget_installers(directory, client)
    else:
        check_manifest(files)
        with tempfile.TemporaryDirectory() as temporary:
            output = Path(temporary)
            for kind, (_, prefix, _) in KINDS.items():
                if any(n.startswith(prefix) and n.endswith('.wotmod') for n in files):
                    package(directory, output, kind, client)
            if not list(output.iterdir()):
                raise ValueError('No known mod in previous release')
            # Only retire recognized legacy assets after the entire snapshot
            # has verified and every available mod has converted successfully.
            known = {'SHA256SUMS.txt', 'BUILD.json', 'grz.sessionstats.json'}
            if any(n not in known and not re.fullmatch(
                r'(?:com\.staysharp\.medkitreminder_|grz\.sessionstats_|net\.openwg\.gameface_).+\.wotmod|wot-statystyki-sesji-v.+\.zip', n)
                for n in files):
                raise ValueError('Unknown legacy release asset')
            retarget_installers(output, client)
            converted = {p.name: p.read_bytes() for p in output.iterdir()}
            for p in directory.iterdir():
                p.unlink()
            for name, data in converted.items():
                (directory / name).write_bytes(data)
    manifest(directory)


def verify_directory(directory, expected_kinds=None):
    expected = registered_kinds() if expected_kinds is None else set(expected_kinds)
    if not expected or not expected <= set(KINDS):
        raise ValueError('Invalid expected installer module set')
    paths = list(Path(directory).iterdir())
    if len(paths) != len(expected) or any(not p.is_file() or p.is_symlink() for p in paths):
        raise ValueError('Release must contain exactly the expected installer ZIPs')
    reports = [verify(p) for p in paths]
    if {r[0] for r in reports} != expected:
        raise ValueError('Release needs one installer for each expected mod')
    if len({r[2] for r in reports}) != 1:
        raise ValueError('Installers target different game clients')
    # Compare IDs and resource paths without compiling/rebuilding either mod.
    resources, ids, packages = set(), set(), {}
    import xml.etree.ElementTree as ET
    for report in reports:
        for name, data in report[3].items():
            if not name.startswith('mods/') or not name.endswith('.wotmod'):
                continue
            if name in packages:
                # Both installers may carry the same verified shared library.
                # No other duplicate install path or package ID is permitted.
                shared = 'mods/' + report[2] + '/net.openwg/' + OPENWG_PACKAGE
                if name == shared and packages[name] == data and digest(data) == OPENWG_SHA256:
                    continue
                raise ValueError('Conflicting package install paths')
            contents = read_zip(io.BytesIO(data))
            identifier = ET.fromstring(contents['meta.xml']).findtext('id')
            paths = {n for n in contents if n.startswith('res/')}
            if not identifier or identifier in ids or paths & resources:
                raise ValueError('Conflicting package IDs/resources')
            ids.add(identifier)
            resources.update(paths)
            packages[name] = data
    return reports


def notes(directory, output, repository, tag):
    reports = verify_directory(directory)
    lines = ['## Downloads', '', '| Mod | Version | Download |', '| --- | --- | --- |']
    for kind, version, _, _, _ in sorted(reports):
        name = installer_name(kind, version)
        url = 'https://github.com/' + repository + '/releases/download/' + tag + '/' + name
        lines.append('| ' + KINDS[kind][2] + ' | ' + version + ' | [' + name + '](' + url + ') |')
    lines += ['', '## Installation', '',
        'Close WoT and extract the ZIP into the folder containing `WorldOfTanks.exe`. '
        'Keep the nested `mods/` folders. All installers target client **' + reports[0][2] + '**.', '',
        'A matching install path does not by itself confirm in-game compatibility. '
        'An installer may carry forward unchanged mod binaries from an earlier client.', '',
        'Session Stats includes OpenWG Gameface. Install the mods you need. '
        'Remove older `.wotmod` versions of the same mod from the active version folder.', '',
        'Configuration files are optional examples in `mods/configs/*.json.example`. '
        'Stay Sharp and Session Stats work with their built-in defaults. Hangar Sync requires '
        'a separate validated local configuration with explicit destination, credentials and player allowlist. '
        'Follow the included Hangar README; never publish your configuration. Existing `.json` '
        'settings are preserved. Restart WoT after editing.', '',
        'Instructions, licenses, source where applicable and build/checksum information '
        'are inside the corresponding `docs/<mod>/` folder or the native Hangar `README.md` in each ZIP. '
        'GitHub source archives are for developers.', '',
        '<details>', '<summary>Installer SHA-256 checksums</summary>', '', '```text']
    for path in sorted(Path(directory).iterdir()):
        lines.append(digest(path.read_bytes()) + '  ' + path.name)
    lines += ['```', '', '</details>', '', '## Changes', '']
    Path(output).write_text('\n'.join(lines), encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('operation', choices=['package', 'normalize', 'verify', 'notes'])
    parser.add_argument('directory', type=Path)
    parser.add_argument('--source', type=Path)
    parser.add_argument('--mod', choices=KINDS)
    parser.add_argument('--client-version', default=CLIENT)
    parser.add_argument('--output', type=Path)
    parser.add_argument('--repository')
    parser.add_argument('--tag')
    args = parser.parse_args()
    if args.operation == 'package':
        if args.source is None or args.mod is None:
            parser.error('package requires --source and --mod')
        package(args.source, args.directory, args.mod, args.client_version)
        manifest(args.directory)
    elif args.operation == 'normalize':
        normalize(args.directory, args.client_version)
    elif args.operation == 'verify':
        verify_directory(args.directory)
    else:
        if not all((args.output, args.repository, args.tag)):
            parser.error('notes requires --output, --repository and --tag')
        notes(args.directory, args.output, args.repository, args.tag)


if __name__ == '__main__':
    main()
