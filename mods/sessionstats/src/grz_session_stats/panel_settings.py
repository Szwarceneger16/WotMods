# -*- coding: utf-8 -*-
"""Configuration sections editable through the statistics window."""
from __future__ import unicode_literals

import errno
import io
import json
import logging

from .localization import text_type
from .storage import check_json_depth, native_data_path

LOG = logging.getLogger('grz.sessionstats')
LOCAL_DEFAULTS = {'hotkey': 'CTRL+F10', 'footer_button': True}
SECTIONS = ('date_time', 'window', 'sessions', 'maps', 'scroll', 'cards', 'wide_cards',
            'colors', 'graph_palette', 'radii', 'opacity', 'startup')


def hotkey_parts(value):
    if not isinstance(value, text_type) or len(value) > 64:
        raise ValueError('invalid_hotkey')
    parts = value.upper().replace(' ', '').split('+')
    modifiers = set(parts[:-1])
    if parts[-1] not in ('F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'):
        raise ValueError('invalid_function_key')
    if not modifiers.issubset({'CTRL', 'SHIFT', 'ALT'}):
        raise ValueError('invalid_modifier')
    return parts[-1], modifiers


def load_local_settings(path):
    from .appearance import MAX_CONFIG_BYTES, _object_pairs, _reject_constant
    result = dict(LOCAL_DEFAULTS)
    try:
        with io.open(native_data_path(path), 'rb') as handle:
            raw = handle.read(MAX_CONFIG_BYTES + 1)
        if len(raw) > MAX_CONFIG_BYTES:
            raise ValueError('local_config_size')
        local = json.loads(raw.decode('utf-8-sig'), object_pairs_hook=_object_pairs, parse_constant=_reject_constant)
        check_json_depth(local)
        if not isinstance(local, dict):
            raise ValueError('local_config_object')
        if isinstance(local.get('hotkey'), text_type) and len(local['hotkey']) <= 64:
            result['hotkey'] = local['hotkey']
        if isinstance(local.get('footer_button'), bool):
            result['footer_button'] = local['footer_button']
    except (IOError, OSError) as error:
        if error.errno != errno.ENOENT:
            LOG.warning('Local configuration is unavailable; using defaults.')
    except (RuntimeError, ValueError, TypeError):
        LOG.warning('Invalid local configuration; using defaults.')
    return result


def settings_values(config, local_path):
    from .appearance import default_config
    config = config if config is not None else default_config()
    values = dict((section, dict(config[section])) for section in SECTIONS if section != 'startup')
    # These use the existing immediate-save controls.
    values['window'].pop('background_transparency')
    values['startup'] = load_local_settings(local_path)
    return values


class _RejectInvalid(object):
    def issue(self, key, reason):
        raise ValueError(key + ':' + reason)


def save_section(appearance_path, local_path, section, patch):
    from .appearance import DEFAULT_CONFIG, MAX_GRAPH_PALETTE_OVERRIDES, validate_config
    from .config_files import _save_config
    if section not in SECTIONS or not isinstance(patch, dict) or not patch:
        return False
    allowed = LOCAL_DEFAULTS if section == 'startup' else DEFAULT_CONFIG[section]
    if ((section != 'graph_palette' and any(key not in allowed for key in patch)) or
            (section == 'window' and 'background_transparency' in patch)):
        return False
    try:
        if section == 'startup':
            if 'hotkey' in patch:
                key, modifiers = hotkey_parts(patch['hotkey'])
                patch = dict(patch, hotkey='+'.join([name for name in ('CTRL', 'SHIFT', 'ALT') if name in modifiers] + [key]))
            if 'footer_button' in patch and not isinstance(patch['footer_button'], bool):
                return False
            return _save_config(local_path, lambda document: document.update(patch), 'startup', versioned=False)
        validated = validate_config({section: patch}, reporter=_RejectInvalid())[section]
    except ValueError:
        return False

    def apply(document):
        values = document.setdefault(section, {})
        if not isinstance(values, dict):
            raise ValueError('config_section_object')
        if section == 'graph_palette':
            for key, color in validated.items():
                if color == 'auto':
                    values.pop(key, None)
                else:
                    values[key] = color
            if len(values) > MAX_GRAPH_PALETTE_OVERRIDES:
                raise ValueError('graph_palette_limit')
        else:
            values.update((key, validated[key]) for key in patch)
    return _save_config(appearance_path, apply, section)
