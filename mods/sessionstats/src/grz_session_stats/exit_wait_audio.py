"""Mute and restore the game audio during an exit wait."""
from __future__ import absolute_import, unicode_literals

import math
import sys

try:
    _INTS, _TEXT = (int, long), (str, unicode)
except NameError:
    _INTS, _TEXT = (int,), (str,)

STATUS_NAMES = ('audio_available', 'audio_mute_requested', 'audio_mute_verified',
                'audio_cached_restore', 'audio_voice_chat_covered',
                'audio_restore_requested', 'audio_owned')


def _provider():
    # In a ready garage these modules already exist. Importing SoundGroups
    # on an unsupported startup path could construct a new preferences owner.
    sound_groups, wwise = sys.modules.get('SoundGroups'), sys.modules.get('WWISE')
    return getattr(sound_groups, 'g_instance', None), wwise


def _volume(value):
    return (type(value) in _INTS + (float,) and not math.isnan(value) and
            not math.isinf(value) and 0.0 <= value <= 1.0)


class AudioMuteLease(object):
    """Optional soft capability, with read-only preparation and one mute call.

    ``provider`` returns (existing SoundGroups instance, WWISE module). Acquire
    is pinned to the current account. Cleanup can cross an account transition
    only for the exact same global audio resources and unchanged cache: leaving
    this process's own mute in place would otherwise silence the new account.
    No periodic reassertion overrides a user's later volume change.
    """
    def __init__(self, bigworld, provider=None):
        self.bw, self.provider = bigworld, provider or _provider
        self.failed = False
        self._generation = 0
        self._busy = self._deferred_restore = self._owned = self._attempted = False
        self._draining_restore = False
        self._available = self._requested = self._restore_sent = False
        self._resource = self._player = self._account = None

    def _scope(self, snapshot):
        token = snapshot.get('account') if type(snapshot) is dict else None
        return (type(token) is tuple and len(token) == 4 and
                type(token[0]) in _TEXT and 1 <= len(token[0]) <= 128 and
                all(type(part) in _INTS and part > 0 for part in token[1:]) and
                snapshot.get('mode') == 'account' and snapshot.get('ready') is True and
                id(self.bw.player()) == token[1])

    def _read(self):
        source, module = self.provider()
        setter = getattr(module, 'WW_setMasterVolume', None)
        prior = getattr(source, '_SoundGroups__masterVolume', None)
        muffled = getattr(source, '_SoundGroups__muffled', None)
        replay = getattr(source, '_SoundGroups__muffledByReplay', None)
        if (source is None or not callable(setter) or not _volume(prior) or
                type(muffled) is not bool or type(replay) is not bool):
            raise ValueError('audio_unavailable')
        return source, module, setter, prior, muffled, replay

    def _same(self, current):
        prior = self._resource
        return (prior is not None and all(current[index] is prior[index] for index in (0, 1, 2)) and
                type(current[3]) is type(prior[3]) and current[3:] == prior[3:])

    def _forget(self):
        self._owned = False
        self._resource = self._player = self._account = None

    def _finish(self):
        self._busy = False
        if self._deferred_restore and not self._draining_restore:
            self._deferred_restore = False
            self._draining_restore = True
            try:
                self.restore()
            finally:
                self._draining_restore = False

    def prepare(self, snapshot):
        """Resolve the existing source/configuration only; never call a setter."""
        if self._busy:
            return False
        self._busy = True
        generation = self._generation
        try:
            if not self._scope(snapshot):
                self._available = False
                return False
            player = self.bw.player()
            resource = self._read()
            if (generation != self._generation or self.bw.player() is not player or
                    not self._scope(snapshot) or generation != self._generation):
                return False
            self._available = not resource[4] and not resource[5]
            self.failed = not self._available
            return self._available
        except Exception:
            self._available = False
            self.failed = True
            return False
        finally:
            self._finish()

    def suspend(self, snapshot):
        if self._owned or self._attempted:
            return self.maintain(snapshot)
        if self._busy:
            return False
        self._busy = self._attempted = True
        self._requested = self._restore_sent = False
        generation = self._generation
        try:
            if not self._scope(snapshot):
                self.failed = True
                return False
            player = self.bw.player()
            resource = self._read()
            if (generation != self._generation or self.bw.player() is not player or
                    not self._scope(snapshot) or generation != self._generation):
                return False
            self._available = not resource[4] and not resource[5]
            if not self._available:
                self.failed = True
                return False
            self._resource, self._player, self._account = resource, player, snapshot['account']
            # Own the attempt first: a native setter can mutate before raising.
            self._owned = self._requested = True
            resource[2](0.0)
            if generation != self._generation or not self._owned:
                return False
            if self.bw.player() is not player or not self._scope(snapshot):
                self._deferred_restore = True
                return False
            self.failed = False
            return True
        except Exception:
            self.failed = True
            self._deferred_restore = True
            return False
        finally:
            self._finish()

    def maintain(self, snapshot):
        if self._busy:
            return False
        if not self._owned:
            return False  # No re-muting after unsupported/user-modified state.
        self._busy = True
        generation = self._generation
        try:
            if (not self._scope(snapshot) or snapshot['account'] != self._account or
                    self.bw.player() is not self._player):
                self._deferred_restore = True
                return False
            current = self._read()
            if generation != self._generation or not self._owned:
                return False
            if not self._same(current):
                # Another owner has changed the desired volume, muffling or
                # implementation. Do not overwrite or periodically re-mute it.
                self._forget()
                return False
            if (not self._scope(snapshot) or snapshot['account'] != self._account or
                    self.bw.player() is not self._player):
                self._deferred_restore = True
                return False
            return True
        except Exception:
            self.failed = True
            self._deferred_restore = True
            return False
        finally:
            self._finish()

    def restore(self):
        self._generation += 1
        if self._busy:
            self._deferred_restore = True
            return True
        self._busy = True
        self._deferred_restore = False
        self._attempted = False
        generation = self._generation
        try:
            if not self._owned:
                return True
            current = self._read()
            if generation != self._generation or not self._owned:
                return False
            if not self._same(current):
                self._forget()
                return True
            self._restore_sent = True
            current[2](self._resource[3])
            if generation != self._generation:
                return False
            self._forget()
            return True
        except Exception:
            self.failed = True
            # Retain this lease for a later explicit cleanup retry. No
            # timer, blocking error dialog or native-quit prohibition is added.
            return False
        finally:
            self._finish()

    def status(self):
        return dict(audio_available=int(self._available), audio_mute_requested=int(self._requested),
                    audio_mute_verified=0, audio_cached_restore=1, audio_voice_chat_covered=0,
                    audio_restore_requested=int(self._restore_sent), audio_owned=int(self._owned))
