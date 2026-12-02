# -*- coding: utf-8 -*-
"""Create optional configuration without overwriting existing user files."""
from __future__ import absolute_import, unicode_literals

from contextlib import contextmanager
import errno
import io
import json
import logging
import os
import sys
import tempfile

from .appearance import MAX_CONFIG_BYTES, default_config
from .storage import _PROCESS_LOCK, _WriteLock, _ensure_directory, native_data_path

LOG = logging.getLogger('grz.sessionstats')


def _publish_new(path, raw):
    """Publish a complete file atomically, refusing a concurrent destination."""
    directory = os.path.dirname(path)
    try:
        os.makedirs(directory)
    except OSError as error:
        if error.errno != errno.EEXIST or not os.path.isdir(directory):
            raise
    descriptor, temporary = tempfile.mkstemp(prefix='.grz-sessionstats-', suffix='.tmp', dir=directory)
    try:
        with os.fdopen(descriptor, 'wb') as handle:
            handle.write(raw)
            handle.flush()
            os.fsync(handle.fileno())
        try:
            if os.name == 'nt':
                # Windows rename refuses to replace an existing destination.
                os.rename(temporary, path)
            else:
                # POSIX rename would overwrite; a hard link is create-only.
                os.link(temporary, path)
        except OSError:
            if os.path.lexists(path):
                return False
            raise
        return True
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def _prepare_file(path, legacy, limit, defaults=None):
    if os.path.lexists(path):
        return
    try:
        with io.open(native_data_path(legacy), 'rb') as handle:
            raw = handle.read(limit + 1)
    except (IOError, OSError) as error:
        if error.errno != errno.ENOENT:
            raise
        if defaults is None:
            return
        raw = (json.dumps(defaults(), ensure_ascii=True, indent=2, sort_keys=True) + '\n').encode('utf-8')
        action = 'created_defaults'
    else:
        if len(raw) > limit:
            raise ValueError('legacy_size_limit')
        # Preserve even a malformed user's file verbatim. The ordinary bounded
        # loader validates it and reports errors without rewriting its contents.
        action = 'copied_legacy'
    if _publish_new(path, raw):
        LOG.info('CONFIG_SETUP file=%s action=%s.', os.path.basename(path), action)


def prepare_config(path, legacy):
    """Best-effort migration/defaults; old files and existing targets stay intact."""
    try:
        path = native_data_path(os.path.abspath(path))
        if os.path.lexists(path) and not os.path.lexists(path + '.language-backup'):
            return
        with _settings_lock(path):
            _recover_language_backup(path)
            _prepare_file(path, legacy, MAX_CONFIG_BYTES, default_config)
    except Exception as error:
        LOG.warning('CONFIG_SETUP file=%s failed (%s); existing files are unchanged.',
                    os.path.basename(path), type(error).__name__)


@contextmanager
def _settings_lock(path):
    directory = os.path.dirname(path)
    _ensure_directory(directory)
    name = '.' + os.path.basename(path) + '.lock'
    if sys.platform == 'win32':
        # The embedded client can omit msvcrt. All Windows writers acquire the
        # same create-only lock and the OS drops it even if a writer crashes.
        flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_TEMPORARY | os.O_NOINHERIT
        with _PROCESS_LOCK:
            descriptor = os.open(os.path.join(directory, name), flags, 0o600)
            try:
                yield
            finally:
                os.close(descriptor)
    else:
        # Keep the POSIX lock file in place so all processes lock the same inode.
        with _WriteLock(directory, name):
            yield


def _recover_language_backup(path):
    """Recover an interrupted embedded-Windows replacement before defaults."""
    backup = path + '.language-backup'
    if not os.path.lexists(backup):
        return
    if not os.path.lexists(path):
        os.rename(backup, path)
    else:
        os.unlink(backup)


def _replace_without_ctypes(source, destination):
    # Some embedded clients do not ship _ctypes. Windows rename is create-only;
    # keep the old complete file until the new complete file is in place. The
    # fixed backup name also permits recovery if the client stops between moves.
    backup = destination + '.language-backup'
    os.rename(destination, backup)
    try:
        os.rename(source, destination)
    except Exception:
        if not os.path.lexists(destination):
            os.rename(backup, destination)
        raise
    try:
        os.unlink(backup)
    except OSError:
        # Publication succeeded; cleanup must not report a false save failure.
        LOG.warning('CONFIG language backup cleanup deferred.')


def _replace_file(source, destination):
    if os.name != 'nt':
        os.rename(source, destination)
        return
    # CPython 2.7 has no os.replace; Windows rename cannot replace a file.
    try:
        import ctypes
        from ctypes import wintypes
        loader = ctypes.WinDLL
    except (ImportError, AttributeError):
        _replace_without_ctypes(source, destination)
        return
    import sys
    from .localization import text_type
    def wide(value):
        return value if isinstance(value, text_type) else value.decode(sys.getfilesystemencoding() or 'utf-8')
    move = loader('kernel32', use_last_error=True).MoveFileExW
    move.argtypes = (wintypes.LPCWSTR, wintypes.LPCWSTR, wintypes.DWORD)
    move.restype = wintypes.BOOL
    if not move(wide(source), wide(destination), 0x1 | 0x8):
        raise ctypes.WinError(ctypes.get_last_error())


def _save_config(path, update, label, versioned=True):
    """Apply a validated mutation to raw JSON, retaining all unrelated fields."""
    from .appearance import _object_pairs, _reject_constant, SCHEMA_VERSION, integer_types
    from .storage import check_json_depth
    if not path:
        return False
    temporary = None
    try:
        path = native_data_path(os.path.abspath(path))

        def current():
            try:
                with io.open(path, 'rb') as handle:
                    return handle.read(MAX_CONFIG_BYTES + 1)
            except (IOError, OSError) as error:
                if error.errno == errno.ENOENT:
                    return None
                raise

        with _settings_lock(path):
            _recover_language_backup(path)
            original = current()
            if original is not None and len(original) > MAX_CONFIG_BYTES:
                raise ValueError('config_size_limit')
            document = {} if original is None else json.loads(
                original.decode('utf-8-sig'), object_pairs_hook=_object_pairs, parse_constant=_reject_constant)
            if not isinstance(document, dict):
                raise ValueError('config_object_required')
            version = document.get('schema_version', SCHEMA_VERSION)
            if versioned and (isinstance(version, bool) or not isinstance(version, integer_types) or version != SCHEMA_VERSION):
                raise ValueError('unsupported_schema')
            check_json_depth(document)
            update(document)
            raw = (json.dumps(document, ensure_ascii=False, indent=2, sort_keys=True, allow_nan=False) + '\n').encode('utf-8')
            if len(raw) > MAX_CONFIG_BYTES:
                raise ValueError('config_size_limit')
            if original is None:
                return _publish_new(path, raw)
            descriptor, temporary = tempfile.mkstemp(prefix='.grz-settings-', suffix='.tmp', dir=os.path.dirname(path))
            with os.fdopen(descriptor, 'wb') as handle:
                handle.write(raw)
                handle.flush()
                os.fsync(handle.fileno())
            if current() != original:
                raise ValueError('config_changed')
            _replace_file(temporary, path)
            return True
    except Exception as error:
        LOG.warning('CONFIG %s save failed (%s); previous configuration preserved.', label, type(error).__name__)
        return False
    finally:
        if temporary is not None and os.path.exists(temporary):
            try:
                os.unlink(temporary)
            except OSError:
                LOG.warning('CONFIG %s temporary-file cleanup failed.', label)


def save_language(path, language):
    """Change only language, atomically; reject invalid or concurrently edited JSON."""
    from .localization import SUPPORTED, text_type
    if isinstance(language, bytes) and not isinstance(language, text_type):
        try:
            language = language.decode('ascii')
        except UnicodeError:
            return False
    if not isinstance(language, text_type) or language not in ('auto',) + SUPPORTED:
        return False
    return _save_config(path, lambda document: document.update(language=language), 'language')


def save_window_settings(path, values):
    from .appearance import window_settings_patch
    checked = window_settings_patch(values)
    if checked is None:
        return False

    def update(document):
        existing = document.get('window', {})
        if not isinstance(existing, dict):
            raise ValueError('window_object_required')
        window = dict(existing)
        window.update(checked)
        document['window'] = window
    return _save_config(path, update, 'window')
