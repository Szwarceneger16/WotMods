# -*- coding: ascii -*-
from __future__ import absolute_import

import math
import unittest

from reticle_runtime_fixture import RuntimePollingCases, RuntimeScenario
from test_native_scene import MODULES


HAS_AIMTIMER = any(native.__package__ == 'grz_aimtimer' for _, native, _ in MODULES)
if HAS_AIMTIMER:
    from grz_aimtimer import core, runtime


@unittest.skipUnless(HAS_AIMTIMER, 'The aiming-time runtime belongs to AimTimer')
class AimTimerRuntimeTest(RuntimePollingCases, unittest.TestCase):
    def make_polling_scenario(self, enabled):
        return RuntimeScenario(runtime.Runtime, dict(core.DEFAULTS, enabled=enabled))

    def test_settled_circle_does_not_hold_a_gray_hundredth(self):
        config, aiming_time = core.DEFAULTS, 2.0
        readings = []
        for seconds in (0.32, 0.22, 0.12, 0.02, 0.02, 0.01, 0.0):
            factor = math.exp(seconds / aiming_time)
            remaining = core.estimate_remaining(factor, 1.0, aiming_time)
            readings.append(core.format_reading(remaining, config, 'en'))
        self.assertEqual(['~0.32 s', '~0.22 s', '~0.12 s'] + ['0.00 s'] * 4,
                         [reading['text'] for reading in readings])
        self.assertEqual([None] * 3 + [True] * 4,
                         [reading['condition'] for reading in readings])

    def test_ready_tolerance_requires_both_small_bloom_and_little_time(self):
        fast_gun = core.estimate_remaining(1.05, 1.0, 0.3)
        slow_gun = core.estimate_remaining(1.01, 1.0, 3.0)
        self.assertGreater(fast_gun, 0.0)
        self.assertLess(fast_gun, 0.02)
        self.assertGreater(slow_gun, 0.02)
        for remaining in (fast_gun, slow_gun):
            reading = core.format_reading(remaining, core.DEFAULTS, 'en')
            self.assertEqual(core.COLOURS['neutral'], reading['colour'][:3])
