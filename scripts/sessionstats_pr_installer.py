#!/usr/bin/env python3
"""Resolve the Session Stats version and installer name for a validation run."""
import argparse
import json
from pathlib import Path
import subprocess

from release_coordinator import next_version
from release_installers import KINDS, identity, installer_name


BASELINE = Path(__file__).resolve().parents[1] / 'mods/sessionstats/VERSION'


def github_json(*args):
    return json.loads(subprocess.check_output(['gh', *args], encoding='utf-8'))


def published_stats_version(repository):
    releases = github_json('release', 'list', '--repo', repository, '--limit', '2000',
                           '--json', 'tagName,isDraft,isPrerelease,isLatest,isImmutable')
    published = [release for release in releases if not (release['isDraft'] or release['isPrerelease'])]
    if not published:
        return None
    latest = [release for release in published if release['isLatest']]
    if len(latest) != 1 or not latest[0]['isImmutable']:
        raise ValueError('Expected one published immutable Latest Release')

    release = github_json('release', 'view', '--repo', repository, '--json', 'assets',
                          '--', latest[0]['tagName'])
    prefix = KINDS['sessionstats'][0]
    installers = [asset['name'] for asset in release['assets'] if asset['name'].startswith(prefix)]
    if len(installers) != 1:
        raise ValueError('Latest Release must contain exactly one Session Stats installer')
    return identity(installers[0])[1]


def preview_installer(baseline, previous, run_number, run_attempt):
    if run_number < 1 or run_attempt < 1:
        raise ValueError('Actions run number and attempt must be positive')
    version = next_version(baseline, previous)
    name = installer_name('sessionstats', version)
    suffix = str(run_number) if run_attempt == 1 else f'{run_number}_{run_attempt}'
    return version, f'{name[:-4]}_{suffix}.zip'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('repository')
    parser.add_argument('run_number', type=int)
    parser.add_argument('run_attempt', type=int)
    args = parser.parse_args()
    version, archive = preview_installer(
        BASELINE.read_text(encoding='ascii').strip(), published_stats_version(args.repository),
        args.run_number, args.run_attempt)
    print(f'SESSIONSTATS_VERSION={version}')
    print(f'SESSIONSTATS_PR_INSTALLER={archive}')


if __name__ == '__main__':
    main()
