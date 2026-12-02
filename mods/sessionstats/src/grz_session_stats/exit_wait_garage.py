"""Temporarily release the active garage while awaiting battle results."""
from __future__ import absolute_import, unicode_literals

try:
    _INTS, _TEXT = (int, long), (str, unicode)
except NameError:
    _INTS, _TEXT = (int,), (str,)

IDLE, UNLOADING, DETACHED, RESTORING, RESTORED, FAILED, LOST = range(7)
STATUS_NAMES = tuple('exit_wait_garage_' + name for name in (
    'state', 'owned', 'restoring', 'needs_restore', 'restore_ready', 'lost', 'failed',
    'supported', 'preflights', 'unload_attempts', 'unloads', 'restore_attempts',
    'restorations', 'restore_polls', 'source_refusals', 'reentry_deferrals', 'faults'))


def _provider():
    from helpers import dependency
    from skeletons.gui.shared.utils import IHangarSpace
    from gui.shared.utils.HangarSpace import HangarSpace
    from gui.ClientHangarSpace import ClientHangarSpace
    return dependency.instance(IHangarSpace), HangarSpace, ClientHangarSpace


def _token(snapshot):
    value = snapshot.get('account') if type(snapshot) is dict else None
    if (type(value) is not tuple or len(value) != 4 or type(value[0]) not in _TEXT or
            not 1 <= len(value[0]) <= 128 or
            any(type(part) not in _INTS or not 0 < part < 2**64 for part in value[1:]) or
            type(snapshot.get('mode')) not in _TEXT or snapshot['mode'] != 'account' or
            snapshot.get('ready') is not True):
        return None
    return value


class _GarageOwnerChanged(ValueError):
    pass


class GarageSpaceLease(object):
    def __init__(self, bigworld, provider=None):
        self.bw, self.provider = bigworld, provider or _provider
        if not callable(self.provider):
            raise ValueError('invalid_garage_provider')
        self._state = IDLE
        self._owned = self._busy = self._restore_requested = self._init_sent = False
        self._lost = self.failed = self._supported = False
        self._restore_ready = True
        self._generation = 0
        self._operation_generation = None
        self._space = self._space_class = self._client_class = self._client = None
        self._player = self._account = self._premium = None
        self._lost_account = None
        # Numeric identity only: do NOT retain the destroyed native space or
        # native vehicle and accidentally keep their resource graphs alive.
        self._old_native_id = self._old_space_id = None
        self._new_native_id = self._new_space_id = None
        self._counts = dict.fromkeys(STATUS_NAMES, 0)

    @property
    def restoring(self):return self._owned and self._state == RESTORING
    @property
    def needs_restore(self):return self._owned
    @property
    def lost(self):return self._lost
    @property
    def restore_ready(self):return self._restore_ready

    def owns_unloaded(self, snapshot):
        """Read-only evidence that completed destruction still owns an empty scene."""
        if self._state != DETACHED or not self._owned or self._lost or self.failed:
            return False
        generation = self._generation
        try:
            row = self._read()
            player = self.bw.player()
            return (generation == self._generation and self._state == DETACHED and self._owned and
                    self._same(row) and self._account_ok(snapshot, player) and self._empty(row) and self._commit(row))
        except Exception:
            return False

    def _count(self, field):self._counts['exit_wait_garage_'+field] += 1

    def _read(self):
        value = self.provider()
        if type(value) is not tuple or len(value) != 3:
            raise ValueError('invalid_garage_provider')
        space, space_class, client_class = value
        if self._owned and (space is not self._space or space_class is not self._space_class or client_class is not self._client_class):
            raise _GarageOwnerChanged('garage_owner_changed')
        if type(space) is not space_class:
            raise ValueError('foreign_garage_type')
        client = getattr(space, '_HangarSpace__space', None)
        if self._owned and client is not self._client:
            raise _GarageOwnerChanged('client_garage_owner_changed')
        if type(client) is not client_class:
            raise ValueError('foreign_client_garage_type')
        native = getattr(client, '_ClientHangarSpace__space', None)
        native_id = id(native) if native is not None else None
        space_id = getattr(native, 'id', None) if native is not None else None
        flags = (space.inited, space.spaceInited, space.isModelLoaded, space.spaceLoading())
        if any(type(flag) is not bool for flag in flags):
            raise ValueError('invalid_garage_flags')
        releasing_ours = (self._state == UNLOADING and self._busy and self._owned and
                          (native_id,space_id) == (self._old_native_id,self._old_space_id))
        if native is not None:
            if (type(space_id) not in _INTS or not 0 <= space_id < 2**32 or
                    self.bw.isClientSpace(space_id) is not True and not releasing_ours):
                raise ValueError('not_client_garage_space')
        public_id = space.spaceID
        if public_id != space_id and not (releasing_ours and public_id is None):
            raise ValueError('garage_space_identity_changed')
        vehicle = space.getVehicleEntity()
        loaded = getattr(vehicle, 'isVehicleLoaded', False) if vehicle is not None else False
        if type(loaded) is not bool:
            raise ValueError('invalid_vehicle_flags')
        return dict(space=space, space_class=space_class, client_class=client_class, client=client,
                    native_id=native_id, space_id=space_id, flags=flags, premium=space.isPremium,
                    vehicle=vehicle is not None, vehicle_loaded=loaded,
                    destroy=space.destroy, init=space.init)

    @staticmethod
    def _unload_ready(row):
        inited, space_inited, unused_model_loaded, space_loading = row['flags']
        # The native HangarSpace.refreshSpace can destroy an initialized
        # scene during a vehicle update. Only the space loader needs drawing.
        return (row['native_id'] is not None and inited and space_inited and
                not space_loading and row['vehicle'])

    @classmethod
    def _ready(cls, row):
        return cls._unload_ready(row) and row['flags'][2] and row['vehicle_loaded']

    @staticmethod
    def _empty(row):
        return (row['native_id'] is None and row['space_id'] is None and
                row['flags'] == (False,False,False,False) and not row['vehicle'])

    def _same(self, row):
        return (row['space'] is self._space and row['space_class'] is self._space_class and
                row['client_class'] is self._client_class and row['client'] is self._client)

    @staticmethod
    def _commit(row):
        """Only private data identities after the LAST external provider."""
        space, client = row['space'], row['client']
        if (type(space) is not row['space_class'] or type(client) is not row['client_class'] or
                object.__getattribute__(space,'_HangarSpace__space') is not client):
            return False
        native = object.__getattribute__(client,'_ClientHangarSpace__space')
        flags = (object.__getattribute__(space,'_HangarSpace__inited'),
                 object.__getattribute__(space,'_HangarSpace__spaceInited'),
                 object.__getattribute__(space,'_HangarSpace__isModelLoaded'),
                 object.__getattribute__(client,'_ClientHangarSpace__waitCallback') is not None)
        return ((id(native) if native is not None else None) == row['native_id'] and flags == row['flags'])

    def _account_ok(self, snapshot, player):
        return (_token(snapshot) == self._account and self._account is not None and
                player is self._player and id(player) == self._account[1])

    @staticmethod
    def _scene_identity(token, row):
        return token, id(row['space']), id(row['client']), row['native_id'], row['space_id']

    def inspect_unload(self, snapshot):
        """Return the exact current scene and readiness, without acquiring it."""
        if self._busy or self._owned or self._lost or self._state == FAILED:
            return None
        token = _token(snapshot)
        if token is None or snapshot.get('hangar_stable') is not True:
            return None
        generation = self._generation
        try:
            row = self._read()
            player = self.bw.player()
            if (generation != self._generation or _token(snapshot) != token or id(player) != token[1] or
                    row['native_id'] is None or not self._commit(row)):
                return None
            ready = self._unload_ready(row)
            if ready and type(row['premium']) is not bool:
                return None
            return self._scene_identity(token, row), ready
        except Exception:
            return None

    def _clear_owner(self):
        self._owned = False
        self._space = self._space_class = self._client_class = self._client = None
        self._player = self._account = self._premium = None
        self._old_native_id = self._old_space_id = self._new_native_id = self._new_space_id = None

    def _lose(self):
        self._generation += 1
        self._count('source_refusals')
        self._lost_account = self._account
        self._lost, self._restore_ready = True, False
        self._state = LOST
        self._clear_owner()

    def prepare(self, snapshot):
        if self._busy or self._owned:
            return False
        generation = self._generation
        self._busy = True
        self._count('preflights')
        try:
            token = _token(snapshot)
            if token is None or snapshot.get('hangar_stable') is not True:
                self._count('source_refusals');return False
            if self._lost and token == self._lost_account:
                return False
            row = self._read();player = self.bw.player()
            ready = (generation == self._generation and _token(snapshot) == token and
                     id(player) == token[1] and self._unload_ready(row) and type(row['premium']) is bool and self._commit(row))
            self._supported = bool(ready)
            if ready and self._lost:
                self._state, self._restore_ready = IDLE, True
                self._lost, self.failed = False, False
                self._lost_account = None
            return self._supported
        except Exception:
            self._count('faults');self.failed = True
            return False
        finally:
            self._busy = False
            if self._restore_requested:
                self._restore_requested = False
                self.restore()

    def suspend(self, snapshot, expected_identity=None):
        if self._owned:
            return self.maintain(snapshot)
        if self._busy or self._lost or self._state == FAILED:
            return False
        self._busy = True
        generation = self._generation
        try:
            token = _token(snapshot)
            if token is None or snapshot.get('hangar_stable') is not True:
                self._count('source_refusals');return False
            row = self._read();player = self.bw.player()
            if (generation != self._generation or _token(snapshot) != token or id(player) != token[1] or
                    not self._unload_ready(row) or type(row['premium']) is not bool or not self._commit(row) or
                    (expected_identity is not None and self._scene_identity(token, row) != expected_identity)):
                self._count('source_refusals');return False
            self._space, self._space_class, self._client_class, self._client = (
                row['space'],row['space_class'],row['client_class'],row['client'])
            self._player,self._account,self._premium = player,token,row['premium']
            self._old_native_id,self._old_space_id = row['native_id'],row['space_id']
            self._new_native_id = self._new_space_id = None
            self._owned,self._restore_ready,self._init_sent = True,False,False
            self._state,self._operation_generation = UNLOADING,generation
            self._count('unload_attempts')
            row['destroy']()
            after = self._read();player = self.bw.player()
            if not self._owned or self._lost:
                return False
            if not self._same(after) or not self._account_ok(snapshot,player) or not self._commit(after):
                self._lose();return False
            if not self._empty(after):
                raise ValueError('garage_not_detached')
            self._state = DETACHED
            self._supported = True;self.failed = False
            self._count('unloads')
            return generation == self._generation
        except _GarageOwnerChanged:
            self._lose();return False
        except Exception:
            self._count('faults');self.failed = True
            if self._owned:self._state = FAILED
            return False
        finally:
            self._busy = False
            self._operation_generation = None
            if self._restore_requested:
                self._restore_requested = False
                self.restore()

    def owns_detached(self, snapshot):
        if not self._owned or self._lost or self.failed:
            return False
        generation = self._generation
        try:
            row = self._read();player = self.bw.player()
            if generation != self._generation or not self._owned:
                return False
            if not self._same(row) or not self._account_ok(snapshot,player) or not self._commit(row):
                self._lose();return False
            if self._state == UNLOADING and self._busy:
                native_ours = ((row['native_id'],row['space_id']) == (self._old_native_id,self._old_space_id) or self._empty(row))
                if self._operation_generation != generation and self._restore_requested and native_ours:
                    # Our Cancel revoked snapshot authority while the native
                    # destructor is still on-stack. Preserve the deferred
                    # restoration; it may start only after that stack returns.
                    return False
                result = self._operation_generation == generation and native_ours
            elif self._state == DETACHED:
                result = self._empty(row)
            elif self._state == RESTORING:
                result = (self._new_native_id is not None and
                          (row['native_id'],row['space_id']) == (self._new_native_id,self._new_space_id))
                # An in-progress init has not yet returned its native identity.
                # Do not grant ownership over an unobserved replacement.
                if self._busy and self._new_native_id is None:return False
            else:
                return False
            if not result:self._lose()
            return bool(result)
        except _GarageOwnerChanged:
            self._lose();return False
        except Exception:
            self._count('faults');self.failed = True
            return False

    def maintain(self, snapshot):
        if not self._owned:
            return not self._lost and not self.failed
        return self.owns_detached(snapshot)

    def restore(self):
        if self._busy:
            self._generation += 1
            self._restore_requested = True
            self._count('reentry_deferrals')
            return False
        if not self._owned:
            return self._restore_ready and not self._lost
        self._busy = True
        try:
            row = self._read();player = self.bw.player()
            if not self._same(row) or player is not self._player or not self._commit(row):
                self._lose();return False
            if self._init_sent:
                self._count('restore_polls')
                if (self._new_native_id is None or
                        (row['native_id'],row['space_id']) != (self._new_native_id,self._new_space_id)):
                    self._lose();return False
            else:
                if not self._empty(row):
                    # Partial unload or native takeover: never overwrite an
                    # extant client space or repeat somebody else's teardown.
                    if (row['native_id'],row['space_id']) != (self._old_native_id,self._old_space_id):self._lose()
                    else:self.failed = True;self._state = FAILED
                    return False
                premium = self._premium
                self._state,self._init_sent = RESTORING,True
                self._count('restore_attempts')
                row['init'](premium)
                row = self._read();player = self.bw.player()
                if not self._owned or self._lost:return False
                if not self._same(row) or player is not self._player or not self._commit(row):
                    self._lose();return False
                if row['native_id'] is None:
                    raise ValueError('garage_restore_not_started')
                self._new_native_id,self._new_space_id = row['native_id'],row['space_id']
            if not self._ready(row):
                return False
            self._count('restorations')
            self._state, self._restore_ready = RESTORED, True
            self.failed = False
            self._clear_owner()
            return True
        except _GarageOwnerChanged:
            self._lose();return False
        except Exception:
            self._count('faults');self.failed = True
            if self._owned:self._state = FAILED
            return False
        finally:
            self._busy = False
            self._restore_requested = False  # Reentry asked for this same restore.

    def status(self):
        result = dict(self._counts)
        result.update(exit_wait_garage_state=self._state,exit_wait_garage_owned=int(self._owned),
            exit_wait_garage_restoring=int(self.restoring),exit_wait_garage_needs_restore=int(self.needs_restore),
            exit_wait_garage_restore_ready=int(self.restore_ready),exit_wait_garage_lost=int(self.lost),
            exit_wait_garage_failed=int(self.failed),exit_wait_garage_supported=int(self._supported))
        return result

    def __repr__(self):return '<GarageSpaceLease private>'
    def __reduce_ex__(self,protocol):raise TypeError('private_garage_lease_unserializable')
