# -*- coding: ascii -*-
from __future__ import absolute_import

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
