# -*- coding: utf-8 -*-
"""Builder contracts; Python 2.7 runs only the game-runtime tests."""
from __future__ import unicode_literals
import hashlib
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unittest


@unittest.skipUnless(sys.version_info[0] >= 3, 'Packaging uses Python 3')
class BuildContracts(unittest.TestCase):
    def setUp(self):
        import importlib.util
        from pathlib import Path
        root = Path(__file__).resolve().parents[1]
        spec = importlib.util.spec_from_file_location('sessionstats_builder', root/'tools/build.py')
        self.build = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.build)
        self.directory = Path(tempfile.mkdtemp(prefix='sessionstats-builder-test-'))

    def tearDown(self):
        shutil.rmtree(str(self.directory))

    def test_generated_preview_is_reproducible_and_uses_requested_version(self):
        import importlib.util
        import json

        spec = importlib.util.spec_from_file_location('sessionstats_preview', self.build.ROOT/'tools/make_preview.py')
        preview = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(preview)
        files, summary = preview.preview_files('9.8.7')
        self.assertEqual(files, preview.preview_files('9.8.7')[0])
        self.assertIn('"version":"9.8.7"', files['PREVIEW.html'])
        fixtures = json.loads(files['demo_snapshot.json'])
        self.assertEqual([fixtures[name]['version'] for name in ('normal', 'reset')], ['9.8.7', '9.8.7'])
        normal, reset = (fixtures[name]['scopes'] for name in ('normal', 'reset'))
        self.assertEqual(normal['launch']['period_id'], reset['launch']['period_id'])
        self.assertNotEqual(normal['manual']['period_id'], reset['manual']['period_id'])
        self.assertEqual(summary['manual_battles'], normal['manual']['summary']['battles'])
        self.assertNotEqual(summary['manual_battles'], reset['manual']['summary']['battles'])
        self.assertTrue(all(row['vehicle_id'] for row in normal['launch']['battles']))

    def test_active_guides_use_requested_package_and_client_versions(self):
        major, minor, patch = map(int, self.build.VERSION.split('.'))
        version = '%d.%d.%d' % (major, minor, patch + 1)
        source_package = ('grz.sessionstats_' + self.build.VERSION + '.wotmod').encode('ascii')
        target_package = b'grz_sessions_stats.wotmod'
        for name in self.build.RELEASE_GUIDES:
            original = (self.build.ROOT/name).read_bytes()
            rendered = self.build.render_guide(name, original, version, '2.5.0.0')
            self.assertNotIn(source_package, rendered)
            if target_package in original:
                self.assertIn(target_package, rendered)
            self.assertNotIn(b'mods/2.4.1.0/', rendered)
        guide = self.build.render_guide('USER_GUIDE.txt', (self.build.ROOT/'USER_GUIDE.txt').read_bytes(), version, '2.5.0.0')
        self.assertIn(('Version ' + version).encode('ascii'), guide)

    def test_native_package_requires_its_offline_maps_and_exit_dialog(self):
        import json
        import zipfile
        package = self.directory/'map-resource.wotmod'
        modules = 'res/scripts/client/gui/mods/grz_session_stats/'
        module = modules + 'map_names.pyc'
        resource = 'res/grz_session_stats/map_names.json'
        languages = 'res/grz_session_stats/languages.json'
        entries = {
            'res/scripts/client/gui/mods/mod_grz_session_stats.pyc': self.build.MAGIC27,
            module: self.build.MAGIC27,
            'res/gui/gen_resources/grz.sessionstats.json': (self.build.ROOT/'resources/grz.sessionstats.json').read_bytes(),
            'res/gui/gameface/mods/grz_session_stats/SessionStats.html': b'layout',
            'res/gui/gameface/mods/grz_session_stats/ExitWait.html': b'exit layout',
            'res/gui/gameface/mods/grz_session_stats/exit_wait.css': b'exit styles',
            'res/gui/gameface/mods/grz_session_stats/exit_wait.js': b'exit actions',
            'res/gui/gameface/mods/grz_session_stats/session_stats.css': b'shared styles',
            'res/gui/gameface/mods/grz_session_stats/wn8.js': b'shared rating',
            'res/gui/gameface/mods/grz_session_stats/session_stats_camo.png': b'texture',
            'res/grz_session_stats/wn8exp.json': (self.build.ROOT/'data/wn8exp.json').read_bytes(),
            languages: (self.build.ROOT/'data/languages.json').read_bytes(),
            resource: (self.build.ROOT/'data/map_names.json').read_bytes(),
        }
        entries.update((modules + name + '.pyc', self.build.MAGIC27) for name in self.build.EXIT_WAIT_MODULES)
        def write(values):
            with zipfile.ZipFile(package, 'w', zipfile.ZIP_STORED) as archive:
                for name, value in values.items():
                    archive.writestr(name, value)
        write(entries)
        self.assertEqual(self.build.check_package(package), len(entries))
        for missing in (module, modules + 'exit_wait_view.pyc', resource,
                        'res/gui/gameface/mods/grz_session_stats/ExitWait.html',
                        'res/gui/gameface/mods/grz_session_stats/exit_wait.css',
                        'res/gui/gameface/mods/grz_session_stats/exit_wait.js',
                        'res/gui/gameface/mods/grz_session_stats/wn8.js'):
            write(dict((key, value) for key, value in entries.items() if key != missing))
            with self.assertRaises((AssertionError, KeyError)):
                self.build.check_package(package)
        invalid = json.loads(entries[resource].decode('utf-8'))
        invalid['maps']['59_asia_great_wall'].pop('uk')
        write(dict(entries, **{resource: json.dumps(invalid).encode('utf-8')}))
        self.assertRaises(AssertionError, self.build.check_package, package)
        invalid = json.loads(entries[languages])
        invalid['languages']['uk'].pop('exit_wait.title_prompt')
        write(dict(entries, **{languages: json.dumps(invalid).encode('utf-8')}))
        self.assertRaises(AssertionError, self.build.check_package, package)

    def test_historical_changelog_is_not_rewritten(self):
        content = (self.build.ROOT/'CHANGELOG.md').read_bytes()
        self.assertEqual(self.build.render_guide('CHANGELOG.md', content, '0.2.8', '2.5.0.0'), content)

    def test_every_release_field_advances_again_from_a_stamped_source_bundle(self):
        fields = {
            'USER_GUIDE.txt': ('Version {version} ',),
            'README.md': ('Version {version} source:',),
            'CONTRACT.txt': ('IMPLEMENTATION CONTRACT v{version} ', " version: '{version}',"),
            'docs/APPEARANCE_CONFIG.md': ('# Appearance and scrolling configuration — {version}\n',),
        }
        source_version = self.build.VERSION
        guides = {name: (self.build.ROOT/name).read_bytes() for name in fields}
        major, minor, patch = map(int, source_version.split('.'))
        versions = ('%d.%d.%d' % (major, minor, patch + 1), '%d.0.0' % (major + 1))
        try:
            for version in versions:
                guides = {name: self.build.render_guide(name, content, version, '2.5.0.0')
                          for name, content in guides.items()}
                for name, markers in fields.items():
                    for marker in markers:
                        self.assertIn(marker.format(version=version).encode('utf-8'), guides[name], name)
                        self.assertNotIn(marker.format(version=self.build.VERSION).encode('utf-8'), guides[name], name)
                # The extracted builder reads the new source/VERSION on rebuild.
                self.build.VERSION = version
        finally:
            self.build.VERSION = source_version

    def test_active_guides_keep_explicit_historical_version_evidence(self):
        historical = {
            'README.md': b'The user tested 0.2.4',
            'USER_GUIDE.txt': b'Since 0.2.7,',
            'CONTRACT.txt': b'Historical compatibility: upgrading from 0.2.6 to 0.2.7',
        }
        for name, marker in historical.items():
            original = (self.build.ROOT/name).read_bytes()
            self.assertIn(marker, original)
            self.assertIn(marker, self.build.render_guide(name, original, '1.0.0', '2.5.0.0'))

    def test_guides_are_byte_identical_when_version_and_client_are_unchanged(self):
        for name in self.build.RELEASE_GUIDES:
            content = (self.build.ROOT/name).read_bytes()
            current = re.search(br'(?:mods/|Wargaming EU )([0-9]+(?:\.[0-9]+){3})', content)
            client = current.group(1).decode('ascii') if current else '2.4.1.0'
            self.assertEqual(self.build.render_guide(name, content, self.build.VERSION, client), content)

    def test_rebuilt_guides_restamp_every_client_installation_and_target_field(self):
        for name in self.build.RELEASE_GUIDES:
            content = (self.build.ROOT/name).read_bytes()
            for client in ('2.5.0.0', '2.6.0.0', '2.4.1.0'):
                content = self.build.render_guide(name, content, self.build.VERSION, client)
                for other in {'2.4.1.0', '2.5.0.0', '2.6.0.0'} - {client}:
                    self.assertNotIn(other.encode('ascii'), content, name)
                if name == 'USER_GUIDE.txt':
                    for marker in ('target: Wargaming EU ', 'For client ',
                                   'active mods directory is not ', '--client-version ', 'mods/'):
                        self.assertIn((marker+client).encode('ascii'), content)
                if name == 'CONTRACT.txt':
                    self.assertIn(('Target: World of Tanks PC Wargaming EU '+client).encode('ascii'), content)
                if name != 'README.md':
                    self.assertIn(('mods/'+client+'/').encode('ascii'), content)

    def test_client_restamping_preserves_historical_evidence_and_unrelated_versions(self):
        content = b'Historical WoT 2.4.1 source; Python 2.7.18; OpenWG 1.2.2.\n'
        self.assertEqual(self.build.render_guide('README.md', content, '0.2.8', '2.6.0.0'), content)
        for name in ('CHANGELOG.md', 'docs/UI_0.2.2_SOURCE_EVIDENCE.md'):
            content = (self.build.ROOT/name).read_bytes()
            self.assertEqual(self.build.render_guide(name, content, '0.2.8', '2.6.0.0'), content)

    def test_client_version_rejects_a_trailing_newline_before_invoking_the_compiler(self):
        result = subprocess.run([sys.executable, str(self.build.ROOT/'tools/build.py'),
                                 '--python27', 'unused-compiler', '--client-version', '2.5.0.0\n'],
                                stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        self.assertEqual(result.returncode, 2)
        self.assertIn(b'Client version must have four numeric parts', result.stderr)

    def test_installer_manifest_verifies_from_extracted_archive_root(self):
        files=[]
        for name, relative in [('grz_sessions_stats.wotmod','mods/2.5.0.0/'),
                               ('net.openwg.gameface_1.2.2.wotmod','mods/2.5.0.0/net.openwg/'),
                               ('grz.sessionstats.json.example','mods/configs/')]:
            path = self.directory/relative/name
            path.parent.mkdir(parents=True,exist_ok=True)
            path.write_bytes(name.encode('ascii')); files.append(path)
        config=self.directory/'grz.sessionstats.json'
        config.write_bytes(files[2].read_bytes())
        manifest = self.build.installer_checksums(files[0], files[1], config, '2.5.0.0')
        (self.directory/'SHA256SUMS.txt').write_bytes(manifest)
        self.assertEqual(len(manifest.splitlines()),3)
        for line in manifest.decode('ascii').splitlines():
            checksum, relative = line.split('  ', 1)
            self.assertEqual(hashlib.sha256((self.directory/relative).read_bytes()).hexdigest(), checksum)
        if shutil.which('sha256sum'):
            subprocess.check_output(['sha256sum','-c','SHA256SUMS.txt'],cwd=str(self.directory))

    def test_versioned_build_artifact_is_checksummed_at_the_stable_install_path(self):
        raw=self.directory/'grz.sessionstats_0.3.3.wotmod'
        dependency=self.directory/'net.openwg.gameface_1.2.2.wotmod'
        config=self.directory/'grz.sessionstats.json'
        for path in (raw,dependency,config): path.write_bytes(path.name.encode('ascii'))
        result=self.build.installer_checksums(raw,dependency,config,'2.5.0.0')
        self.assertIn(b'  mods/2.5.0.0/grz_sessions_stats.wotmod\n',result)
        self.assertNotIn(b'grz.sessionstats_0.3.3.wotmod\n',result)
        self.assertIn(b'  mods/configs/grz.sessionstats.json.example\n',result)


if __name__ == '__main__': unittest.main()
