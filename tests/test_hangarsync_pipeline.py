"""Hangar candidates use the production builder, while publication uses the shared Release."""
import json
from pathlib import Path
import re
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[1]
WORKFLOWS = ROOT / '.github/workflows'
WORKFLOW = WORKFLOWS / 'hangarsync-ci.yml'
PUBLISH = WORKFLOWS / 'wotmods-release.yml'
BUILDER = ROOT / 'scripts/build_release_module.sh'
VALIDATE = ROOT / 'scripts/hangarsync/validate.sh'


def filters(text, event='pull_request'):
    block = text.split('  ' + event + ':\n', 1)[1].split('    paths:\n', 1)[1]
    paths = []
    for line in block.splitlines():
        if not line.startswith('      - '):
            break
        paths.append(line.strip()[2:].strip("'\""))
    return paths


def matches(path, patterns):
    for pattern in patterns:
        regex = re.escape(pattern).replace(r'\*\*', '.*').replace(r'\*', '[^/]*')
        if re.fullmatch(regex, path):
            return True
    return False


class HangarPipelineTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.workflow = WORKFLOW.read_text(encoding='utf-8')
        cls.publisher = PUBLISH.read_text(encoding='utf-8')
        cls.builder = BUILDER.read_text(encoding='utf-8')
        cls.validate = VALIDATE.read_text(encoding='utf-8')
        cls.paths = filters(cls.workflow)

    def test_candidate_checks_prs_into_main_and_has_no_publication_access(self):
        self.assertIn('  pull_request:\n    branches: [main]', self.workflow)
        self.assertIn('  workflow_dispatch:', self.workflow)
        self.assertIn('permissions:\n  contents: read', self.workflow)
        self.assertIn('persist-credentials: false', self.workflow)
        self.assertIn('ref: ${{ github.sha }}', self.workflow)
        for forbidden in ('contents: write', 'secrets.', 'environment:', 'pull_request_target',
                          '\n  push:', 'workflow_run', 'gh release', 'download-artifact'):
            self.assertNotIn(forbidden, self.workflow)

    def test_hangar_changes_and_its_build_dependencies_trigger_checks(self):
        for path in ('mods/hangarsync/source/hangar_crew.py', 'mods/hangarsync/VERSION',
                     'mods/hangarsync/GRZ_Hangar_Sync.json.example',
                     'scripts/hangarsync/privacy.py', 'scripts/hangarsync/bootstrap_smoke.py',
                     'tests/test_hangarsync_pipeline.py', 'tests/test_hangarsync_privacy.py',
                     'tests/test_hangar_release_installers.py', '.github/workflows/hangarsync-ci.yml',
                     '.github/workflows/wotmods-release.yml', 'scripts/release_modules.json',
                     'scripts/build_release_module.sh', 'scripts/release_installers.py',
                     'scripts/sessionstats/python27.sh', 'scripts/privacy_audit.py', 'scripts/wot_updates.py'):
            with self.subTest(path=path):
                self.assertTrue(matches(path, self.paths))

    def test_other_mods_do_not_trigger_hangar_candidates(self):
        for path in ('mods/staysharp/src/mod_staysharp_medkit.py', 'mods/aimtimer/VERSION',
                     'mods/sessionstats/src/grz_session_stats/runtime.py',
                     'mods/sessionstats/ui/session_stats.js', 'scripts/sessionstats/validate.sh',
                     '.github/workflows/sessionstats-ci.yml', 'README.md', 'docs/MULTIMOD_RELEASES.md'):
            with self.subTest(path=path):
                self.assertFalse(matches(path, self.paths))

    def test_hangar_candidates_use_the_shared_builder_with_client_version(self):
        self.assertIn('WOT_CLIENT_VERSION: ${{ needs.updates.outputs.client_version }}', self.workflow)
        self.assertIn('bash scripts/build_release_module.sh hangarsync "$version" "$client"', self.workflow)
        self.assertIn('mods/hangarsync/VERSION', self.workflow)
        self.assertIn('strict: false', self.workflow)
        references = re.findall(r'uses: (actions/[^\s]+)', self.workflow)
        self.assertEqual(references, [
            'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
            'actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9',
        ])

        build_step = next(line.strip() for line in self.publisher.splitlines()
                          if 'run: bash scripts/build_release_module.sh ' in line)
        self.assertIn('MODULE: ${{ matrix.mod }}', self.publisher)
        self.assertIn('scripts/build_release_module.sh "$MODULE" "$VERSION" "$WOT_CLIENT_VERSION"', build_step)
        native_build = self.builder.split('  hangarsync)\n', 1)[1].split('    ;;\n', 1)[0]
        self.assertIn('bash scripts/sessionstats/python27.sh', native_build)
        self.assertIn('bash scripts/hangarsync/validate.sh', native_build)
        self.assertIn("'--version', version, '--client-version', client", native_build)

    def test_pr_download_uploads_only_the_verified_numbered_zip(self):
        candidate, steps = self.workflow.split('- name: Name the verified ZIP', 1)
        naming, upload = steps.split('- name: Upload Hangar Sync test ZIP', 1)
        self.assertIn('bash scripts/build_release_module.sh hangarsync', candidate)
        self.assertIn('Check Hangar Sync workflow and privacy boundaries', candidate)
        for step in (naming, upload):
            self.assertIn("if: github.event_name == 'pull_request'", step)
        self.assertIn('release-module/GRZ_Hangar_Sync-v$version', naming)
        self.assertIn('suffix="$GITHUB_RUN_NUMBER"', naming)
        self.assertIn('suffix="${suffix}_${GITHUB_RUN_ATTEMPT}"', naming)
        self.assertIn('preview_zip="${stem}_$suffix.zip"', naming)
        self.assertIn('mv -- "$stem.zip" "$preview_zip"', naming)
        self.assertIn('path: ${{ steps.preview.outputs.path }}', upload)
        self.assertIn('archive: false', upload)
        self.assertIn('if-no-files-found: error', upload)
        self.assertIn('retention-days: 14', upload)

    def test_independent_installer_is_enabled_in_shared_release_only(self):
        self.assertFalse((WORKFLOWS / 'hangarsync-build.yml').exists())
        self.assertIn('  push:\n    branches: [main]', self.publisher)
        self.assertNotIn('  pull_request:', self.publisher)
        config = json.loads((ROOT / 'scripts/release_modules.json').read_text(encoding='utf-8'))
        entries = [entry for entry in config['modules'] if entry['id'] == 'hangarsync']
        self.assertEqual(len(entries), 1)
        self.assertEqual(entries[0]['base_version_file'], 'mods/hangarsync/VERSION')
        self.assertEqual(entries[0]['installer_prefix'], 'GRZ_Hangar_Sync-v')
        production_paths = filters(self.publisher, event='push')
        for path in ('mods/hangarsync/source/mod_grz_hangar_sync.py', 'scripts/hangarsync/validate.sh',
                     'scripts/release_modules.json'):
            self.assertTrue(matches(path, production_paths))

    def test_installation_docs_point_to_shared_release(self):
        readme = (ROOT / 'mods/hangarsync/README.md').read_text(encoding='utf-8')
        installation = readme.split('## Installation\n', 1)[1].split('\n## ', 1)[0]
        self.assertIn('/WotMods/releases/latest', installation)
        self.assertNotIn('/actions/', installation)
        self.assertNotIn('Build Hangar Sync installer', installation)

    def test_validator_repeats_native_build_and_audits_bytecode(self):
        self.assertIn('discover -s mods/hangarsync/tests -v', self.validate)
        self.assertIn('"$PYTHON27" -B -m unittest -v', self.validate)
        self.assertIn('test_personal_operations', self.validate)
        self.assertIn('build+=(--client-version "$WOT_CLIENT_VERSION")', self.validate)
        self.assertEqual(self.validate.count('"${build[@]}"'), 2)
        self.assertIn('"$PYTHON27" -B scripts/hangarsync/bootstrap_smoke.py', self.validate)
        self.assertIn('privacy.py --python27 "$PYTHON27" --scan-dist', self.validate)

    def test_shell_validator_is_syntactically_valid(self):
        subprocess.check_call(['bash', '-n', str(VALIDATE)])


if __name__ == '__main__':
    unittest.main()
