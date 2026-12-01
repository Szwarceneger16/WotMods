# -*- coding: ascii -*-
from __future__ import absolute_import

import unittest

from reticle_runtime_fixture import RuntimePollingCases, RuntimeScenario
from test_native_scene import MODULES, Value


HAS_AIMTIMER = any(native.__package__ == 'grz_aimtimer' for _, native, _ in MODULES)
if HAS_AIMTIMER:
    from grz_aimtimer import client, core, runtime


def value(**fields):
    result = Value()
    result.__dict__.update(fields)
    return result


@unittest.skipUnless(HAS_AIMTIMER, 'The aiming-time runtime belongs to AimTimer')
class AimTimerRuntimeTest(RuntimePollingCases, unittest.TestCase):
    def make_polling_scenario(self, enabled):
        return RuntimeScenario(runtime.Runtime, dict(core.DEFAULTS, enabled=enabled))


@unittest.skipUnless(HAS_AIMTIMER, 'The aiming snapshot belongs to AimTimer')
class AimSettlingTest(unittest.TestCase):
    def setUp(self):
        self.nominal = 0.003
        self.handler = value(ctrlModeName='arcade', isStarted=True)
        descriptor = value(hasDualAccuracy=False, gun=value(shotDispersionAngle=self.nominal))
        attached = value(id=1, inWorld=True, isStarted=True, isHidden=False,
                         typeDescriptor=descriptor)
        crosshair = value(getPosition=lambda: (512, 384))
        self.avatar = value(arena=Value(), inputHandler=self.handler,
                            isVehicleAlive=True, isObserver=lambda: False,
                            playerVehicleID=1, getVehicleAttached=lambda: attached,
                            gunRotator=value(getCurShotDispersionAngles=self._angles),
                            guiSessionProvider=value(shared=value(crosshair=crosshair)))
        self.avatar._PlayerAvatar__dispersionInfo = (1.0, 0.2, 0.2, 0.2, 2.0, 2.0)
        self.angle_reads = 0
        world = value(player=lambda: self.avatar, time=lambda: self.now)
        self.probe = client.BattleProbe(world, value(screenResolution=lambda: (1024, 768)),
                                        interface_scale_getter=lambda: 1.0,
                                        replay_getter=lambda: False)

    def _angles(self):
        self.angle_reads += 1
        return self.angles

    def _sample(self, stamp, current, floor, cached_current=None, forced=False):
        self.now = stamp
        self.avatar._PlayerAvatar__latestAimingInfo = (stamp, current, stamp, current)
        if cached_current is None:
            cached_current = current
        current_angle, floor_angle = self.nominal * cached_current, self.nominal * floor
        self.angles = ((current_angle, floor_angle, 0.0, 0.0) if forced else
                       (current_angle, floor_angle, current_angle, floor_angle))
        return self.probe.poll()

    def _reading(self, sample):
        self.assertTrue(sample['available'], sample['reason'])
        reading = core.format_reading(sample['remaining_s'], core.DEFAULTS, 'en')
        return reading['text'], reading['condition']

    def test_green_waits_for_the_native_floor_and_a_fresh_confirmation(self):
        self.assertEqual(('~0.02 s', None), self._reading(self._sample(10.0, 1.009, 1.003)))
        self.assertEqual(('~0.01 s', None), self._reading(self._sample(10.1, 1.003, 1.003)))
        self.now = 10.18
        self.assertEqual(('~0.01 s', None), self._reading(self.probe.poll()))
        # A small stationary-floor difference can remain after the circle stops.
        self.assertEqual(('0.00 s', True), self._reading(self._sample(10.2, 1.003, 1.003)))

    def test_shrinking_floor_and_camera_change_restart_confirmation(self):
        self.assertEqual(('~0.01 s', None), self._reading(self._sample(20.0, 1.009, 1.009)))
        self.assertEqual(('~0.01 s', None), self._reading(self._sample(20.1, 1.004, 1.004)))
        self.assertEqual(('0.00 s', True), self._reading(self._sample(20.2, 1.004, 1.004)))
        self.handler.ctrlModeName = 'sniper'
        self.assertEqual(('~0.01 s', None), self._reading(self._sample(20.3, 1.004, 1.004)))

    def test_mismatched_marker_uses_the_strict_stationary_estimate(self):
        # A cached server marker can disagree with the current own-vehicle factor.
        sample = self._sample(30.0, 1.006, 1.012, cached_current=1.012)
        self.assertEqual(core.estimate_remaining(1.006, 1.0, 2.0), sample['remaining_s'])
        self.assertIsNone(self._reading(sample)[1])

    def test_forced_marker_refresh_cannot_confirm_full_aim(self):
        self._sample(35.0, 1.006, 1.006, forced=True)
        sample = self._sample(35.1, 1.006, 1.006, forced=True)
        self.assertEqual(('~0.02 s', None), self._reading(sample))

    def test_large_bloom_keeps_a_positive_countdown_without_reading_marker(self):
        self.avatar._PlayerAvatar__dispersionInfo = (1.0, 0.2, 0.2, 0.2, 2.0, 0.3)
        sample = self._sample(40.0, 1.05, 1.05)
        self.assertEqual(('~0.02 s', None), self._reading(sample))
        self.assertEqual(0, self.angle_reads)
