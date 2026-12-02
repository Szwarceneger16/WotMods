"""Synthetic quit continuations, timers and rendering; no game/UI/process API."""
from __future__ import absolute_import, unicode_literals
import json
import os
import pickle
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(__file__)), 'src'))
from grz_session_stats.exit_wait import ExitWaitController, ExitWaitQuitHook, LobbyMenuQuitHook, WorldDrawLease, REGISTRY


class State(object):
    def __init__(self, **fields):self.__dict__.update(fields)


class Clock(object):
    value=1000.0
    def __call__(self):return self.value


class Scheduler(object):
    def __init__(self, clock):self.clock=clock;self.jobs={};self.history=[];self.counter=0
    def schedule(self, delay, callback):
        self.counter+=1;self.jobs[self.counter]=(delay,callback);self.history.append((delay,callback));return self.counter
    def cancel(self, handle):self.jobs.pop(handle,None)
    def run(self):
        handle=min(self.jobs);delay,callback=self.jobs.pop(handle)
        self.clock.value+=delay;return callback()


class Dialog(object):
    def __init__(self):self.shows=[];self.updates=[];self.closes=0;self.action=None;self.on_show=None
    def show(self, model, action):
        self.shows.append(dict(model));self.action=action
        if self.on_show:self.on_show()
    def update(self, model):self.updates.append(dict(model))
    def close(self):self.closes+=1


class Render(object):
    failed=False
    def __init__(self):self.suspends=self.restores=self.maintains=0;self.on_suspend=None
    def suspend(self, snapshot):
        self.suspends+=1
        if self.on_suspend:self.on_suspend()
        return True
    def maintain(self, snapshot):self.maintains+=1;return True
    def restore(self):self.restores+=1;return True


class BigWorld(object):
    def __init__(self):self.current=object();self.draw=True;self.sets=[];self.on_get=None;self.fail_set=False;self.quits=[]
    def player(self):return self.current
    def worldDrawEnabled(self,*args):
        if args:
            if self.fail_set:raise ValueError('setter_failure')
            self.draw=args[0];self.sets.append(args[0]);return None
        if self.on_get:self.on_get()
        return self.draw
    def quit(self,*args,**kwargs):self.quits.append((args,kwargs));return 'native-return'


class ExitWaitTests(unittest.TestCase):
    def setUp(self):
        self.clock=Clock();self.timer=Scheduler(self.clock);self.ui=Dialog();self.render=Render();self.notices=[];self.calls=[]
        self.state=dict(account=('EU:7',11,12,13),mode='account',ready=True,
            pending=(('99',1100.0),),processing=False,storage_error=False,hangar_stable=True)
        self.on_snapshot=None
        self.controller=ExitWaitController(self.snapshot,self.timer.schedule,self.timer.cancel,
            self.ui,self.render,self.clock,self.notices.append)
        self.addCleanup(self.controller.dispose)
    def snapshot(self):
        if self.on_snapshot:self.on_snapshot()
        return dict(self.state)
    def quit(self,*args,**kwargs):self.calls.append((args,kwargs));return 'native-return'
    def request(self):return self.controller.request_quit(self.quit,('argument',),{'key':'value'})
    def wait(self):self.request();self.assertTrue(self.controller.action('wait'))
    def test_zero_pending_quits_immediately_with_original_return_and_arguments(self):
        self.state['pending']=()
        self.assertEqual(self.request(),'native-return')
        self.assertEqual(self.calls,[(('argument',),{'key':'value'})])
        self.assertFalse(self.ui.shows);self.assertFalse(self.timer.jobs)
    def test_zero_pending_but_native_callback_processing_defers_to_next_loop(self):
        self.state.update(pending=(),processing=True)
        self.assertIsNone(self.request());self.assertFalse(self.calls)
        self.assertFalse(self.ui.shows);self.assertEqual(self.timer.history[-1][0],0.0)
        self.state['processing']=False;self.timer.run()
        self.assertEqual(len(self.calls),1)
    def test_pending_shows_prompt_and_does_not_disable_rendering_before_wait(self):
        self.request()
        self.assertEqual(self.ui.shows[-1]['state'],'prompt')
        self.assertEqual(self.ui.shows[-1]['remaining_seconds'],100)
        self.assertEqual(self.render.suspends,0)
        self.assertEqual(len(self.timer.jobs),1)
    def test_results_and_deadline_do_not_automatically_accept_prompt(self):
        self.request();self.state['pending']=();self.timer.run()
        self.assertEqual(self.controller.model()['state'],'prompt');self.assertFalse(self.calls)
        self.assertEqual(self.controller.model()['reason'],'complete')
        self.clock.value=1101;self.timer.run()
        self.assertFalse(self.calls);self.assertEqual(self.timer.history[-1][0],1.0)
        self.controller.action('wait');self.assertFalse(self.calls);self.timer.run()
        self.assertEqual(len(self.calls),1)

    def test_wait_preserves_all_prompt_targets_when_results_arrive_before_the_click(self):
        target = (('99', None), ('100', None))
        captured = []
        self.controller.on_wait = lambda snapshot: captured.append(tuple(sorted(snapshot['pending'])))
        for remaining in ((), (('100', None),)):
            self.state['pending'] = target
            self.assertIsNone(self.request())
            self.state['pending'] = remaining
            self.assertTrue(self.controller.action('wait'))
            self.assertTrue(self.controller.action('cancel'))
        self.assertEqual(captured, [tuple(sorted(target))] * 2)
        self.assertFalse(self.calls)
    def test_wait_requires_durable_empty_pending_and_processing_then_a_separate_tick(self):
        self.wait();self.assertEqual(self.render.suspends,1)
        self.state.update(pending=(),processing=True);self.timer.run()
        self.assertFalse(self.calls);self.assertEqual(self.controller.model()['state'],'waiting')
        self.state['processing']=False;self.timer.run()
        self.assertFalse(self.calls);self.assertEqual(self.controller.model()['state'],'releasing')
        stale=self.timer.history[-1][1];self.timer.run();stale()
        self.assertEqual(len(self.calls),1)
    def test_release_rechecks_account_storage_and_new_battle_before_native_quit(self):
        for changed in ('account','storage','battle','pending'):
            if not self.controller.active:self.wait()
            self.state['pending']=();self.timer.run()
            if changed=='account':self.state['account']=('EU:8',21,22,23)
            elif changed=='storage':self.state['storage_error']=True
            elif changed=='battle':self.state['mode']='battle'
            else:self.state['pending']=(('100',1100.0),)
            self.timer.run();self.assertFalse(self.calls,changed)
            self.assertFalse(self.controller.active,changed)
            self.state.update(account=('EU:7',11,12,13),mode='account',storage_error=False,pending=(('99',1100.0),))
    def test_new_battle_cancel_invalidates_even_scheduled_automatic_release(self):
        self.wait();self.state['pending']=();self.timer.run();stale=self.timer.history[-1][1]
        self.controller.action('cancel');stale()
        self.assertFalse(self.calls);self.assertFalse(self.timer.jobs)
        self.assertGreater(self.render.restores,0)
    def test_timeout_uses_original_deadline_and_quits_without_a_stuck_pending_result(self):
        self.state['pending']=(('99',1001.0),);self.wait()
        self.timer.run();self.assertFalse(self.calls)
        self.assertIn('timeout',self.notices);self.timer.run()
        self.assertEqual(len(self.calls),1)
        self.assertFalse(self.timer.jobs)
    def test_completed_newer_battle_never_extends_the_older_remaining_deadline(self):
        self.state['pending']=(('99',1002.0),('100',1100.0));self.wait()
        self.state['pending']=(('99',1002.0),);self.timer.run()
        self.assertEqual(self.controller._deadline,1002.0)
        self.timer.run();self.timer.run()
        self.assertEqual(len(self.calls),1)
    def test_repeated_quit_preserves_original_pins_and_does_not_renew_deadline(self):
        self.wait();deadline=self.controller._deadline;timer_count=self.timer.counter
        self.controller.request_quit(lambda: self.calls.append('wrong'))
        self.assertEqual(self.controller._deadline,deadline)
        self.assertEqual(self.timer.counter,timer_count)
        self.assertEqual(len(self.ui.shows),2)
        self.controller.action('quit_now')
        self.assertEqual(self.calls,[(('argument',),{'key':'value'})])
    def test_cancel_closes_ui_restores_and_late_buttons_or_timers_cannot_quit(self):
        self.wait();button=self.ui.action;stale=self.timer.history[-1][1]
        self.controller.action('cancel');button('quit_now');stale()
        self.assertFalse(self.calls);self.assertFalse(self.controller.active)
        self.assertFalse(self.timer.jobs)
    def test_storage_or_disconnect_cancels_wait_without_issuing_quit(self):
        self.wait();self.state['storage_error']=True;self.timer.run()
        self.assertFalse(self.calls);self.assertIn('storage_error',self.notices)
        self.state['storage_error']=False;self.wait();self.state['ready']=False;self.timer.run()
        self.assertFalse(self.calls);self.assertIn('disconnected',self.notices)
    def test_initial_owned_pending_storage_error_requires_explicit_quit_now_or_cancel(self):
        self.state['storage_error']=True
        self.request()
        self.assertFalse(self.calls);self.assertFalse(self.timer.jobs)
        self.assertEqual(self.ui.shows[-1]['state'],'error')
        self.assertEqual(self.ui.shows[-1]['reason'],'storage_error')
        self.assertFalse(self.controller.action('wait'))
        self.controller.action('cancel');self.assertFalse(self.calls)
        self.request();self.controller.action('quit_now')
        self.assertEqual(len(self.calls),1)
    def test_snapshot_error_on_manual_quit_fails_open_but_callback_error_cancels_wait(self):
        def broken():raise ValueError('PRIVATE_PROVIDER_ERROR')
        self.controller.snapshot=broken
        self.assertEqual(self.request(),'native-return');self.assertEqual(len(self.calls),1)
        self.controller.snapshot=self.snapshot;self.wait();self.controller.snapshot=broken;self.timer.run()
        self.assertEqual(len(self.calls),1);self.assertFalse(self.controller.active)
        self.assertIn('callback_error',self.notices)
    def test_synchronous_dialog_wait_and_provider_cancel_do_not_repopulate_closed_state(self):
        self.ui.on_show=lambda:self.ui.action('wait')
        self.request();self.assertEqual(self.controller.model()['state'],'waiting')
        self.controller.action('cancel')
        self.on_snapshot=lambda:self.controller.action('cancel')
        self.request();self.assertFalse(self.controller.active)
        self.assertIsNone(self.controller._account);self.assertFalse(self.controller._pending)
        self.assertFalse(self.calls)
    def test_reentrant_snapshot_quit_is_one_forced_continuation_not_recursion(self):
        self.on_snapshot=lambda:self.controller.request_quit(self.quit)
        self.request();self.assertEqual(len(self.calls),1)
        self.assertFalse(self.timer.jobs)
    def test_inline_scheduler_never_becomes_a_busy_loop_and_manual_quit_fails_open(self):
        self.controller.schedule=lambda delay,callback:callback()
        self.assertEqual(self.request(),'native-return')
        self.assertEqual(len(self.calls),1);self.assertFalse(self.controller.active)
    def test_native_return_exception_is_preserved_and_cleanup_cannot_repeat_native_call(self):
        marker=ValueError('native-failure')
        def failed():self.calls.append('native');raise marker
        self.state['pending']=()
        with self.assertRaises(ValueError) as caught:self.controller.request_quit(failed)
        self.assertIs(caught.exception,marker);self.assertEqual(self.calls,['native'])
    def test_deadline_mutation_invalid_clock_and_oversized_targets_do_not_create_a_lease(self):
        for kind in ('deadline','clock','many'):
            self.controller.action('cancel')
            self.state['pending']=(('99',1100.0),)
            if kind=='deadline':self.state['pending']=(('99',2000.1),)
            elif kind=='clock':self.clock.value=float('nan')
            else:self.state['pending']=tuple((str(n+1),1100.0) for n in range(65))
            self.request();self.assertFalse(self.controller.active)
            self.clock.value=1000.0
        self.assertEqual(len(self.calls),3)
    def test_models_and_repr_do_not_contain_private_account_or_battle_identifiers(self):
        self.request();rendered=json.dumps(self.controller.model())+repr(self.controller)
        self.assertNotIn('EU:7',rendered);self.assertNotIn('account',self.controller.model())
        self.assertNotIn('pending',self.controller.model())
        self.assertRaises(TypeError,pickle.dumps,self.controller)
    def test_repeat_prompt_provider_reentry_cannot_recursively_open_dialogs(self):
        self.request()
        self.ui.on_show=lambda:self.controller.request_quit(self.quit)
        self.request()
        self.assertEqual(len(self.ui.shows),2)
        self.assertFalse(self.calls)
    def test_cleanup_provider_reentry_cannot_invoke_native_before_primary_continuation(self):
        self.request()
        original=self.render.restore
        def restore():
            self.controller.request_quit(self.quit)
            return original()
        self.render.restore=restore
        self.controller.action('quit_now')
        self.assertEqual(len(self.calls),1)
    def test_cancel_then_provider_error_does_not_raise_or_repopulate_authority(self):
        def cancel_and_fail():
            self.controller.action('cancel')
            raise ValueError('PRIVATE_PROVIDER_ERROR')
        self.on_snapshot=cancel_and_fail
        self.assertIsNone(self.request());self.assertFalse(self.calls)
        self.assertIsNone(self.controller._account);self.assertFalse(self.controller.active)
    def test_scheduler_refusal_fails_open_manually_and_cancels_an_existing_wait(self):
        original=self.controller.schedule
        self.controller.schedule=lambda delay,callback:None
        self.assertEqual(self.request(),'native-return')
        self.controller.schedule=original;self.wait()
        self.controller.schedule=lambda delay,callback:None
        self.timer.run()
        self.assertFalse(self.controller.active)
        self.assertEqual(len(self.calls),1)
        self.assertIn('callback_error',self.notices)
    def test_unavailable_real_dialog_false_cannot_create_an_invisible_hold(self):
        self.ui.show=lambda model,action:False
        self.assertEqual(self.request(),'native-return')
        self.assertEqual(len(self.calls),1)
        self.assertFalse(self.controller.active);self.assertFalse(self.timer.jobs)
    def test_repeated_existing_real_dialog_updates_instead_of_showing_again(self):
        self.request();self.ui.is_open=lambda:True
        self.ui.show=lambda *args:self.fail('existing native window must not be shown twice')
        self.request()
        self.assertFalse(self.calls);self.assertTrue(self.controller.active)
        self.assertEqual(len(self.ui.updates),1)
    def test_lost_real_dialog_false_update_cancels_wait_and_restores_rendering(self):
        self.wait();self.ui.update=lambda model:False
        self.timer.run()
        self.assertFalse(self.calls);self.assertFalse(self.controller.active)
        self.assertGreater(self.render.restores,0);self.assertIn('callback_error',self.notices)


class LobbyMenuQuitTests(unittest.TestCase):
    def setUp(self):
        self.clock = Clock()
        self.timer = Scheduler(self.clock)
        self.dialog = Dialog()
        self.bw = BigWorld()
        self.vanilla = []
        self.routes = []
        self.render = Render()
        self.snapshot = dict(account=('EU:7', id(self.bw.current), 12, 13), mode='account', ready=True,
                             pending=(('99', None),), processing=False, storage_error=False, hangar_stable=True)
        self.controller = ExitWaitController(lambda: dict(self.snapshot), self.timer.schedule, self.timer.cancel,
                                             self.dialog, self.render, self.clock, on_dispatch=self.routes.append)
        self.quit_hook = ExitWaitQuitHook(self.bw, self.controller)
        self.assertTrue(self.quit_hook.ensure())
        self.addCleanup(self.quit_hook.uninstall)
        vanilla, dialog, render = self.vanilla, self.dialog, self.render
        class Menu(object):
            def __init__(self):
                self.open = True
                self.closes = []

            def quitClick(self):
                vanilla.append(1)
                return 'native-confirmation'

            def _isDAAPIInited(self):
                return self.open

            def cancelClick(self):
                self.closes.append((dialog.closes, render.restores))
                self.open = False

        self.menu = Menu()
        self.menu_hook = LobbyMenuQuitHook(Menu, self.quit_hook)
        self.assertTrue(self.menu_hook.ensure())
        self.addCleanup(self.menu_hook.uninstall)

    def test_repeated_menu_selection_is_available_after_each_cancel(self):
        for index in range(8):
            self.assertIsNone(self.menu.quitClick())
            self.assertEqual(len(self.dialog.shows), index + 1)
            self.assertTrue(self.controller.action('wait'))
            self.assertTrue(self.controller.action('cancel'))
        self.menu.quitClick()
        self.controller.action('quit_now')
        self.assertEqual(self.vanilla, [])
        self.assertEqual(len(self.bw.quits), 1)
        self.assertEqual(self.routes, ['quit_now'])
        self.assertEqual(self.menu.closes, [])

    def test_return_to_garage_closes_only_the_menu_that_opened_the_dialog(self):
        other = type(self.menu)()
        self.menu.quitClick()
        self.assertTrue(self.dialog.action('wait'))
        self.assertTrue(self.dialog.action('return_to_garage'))
        self.assertEqual(self.menu.closes, [(1, 1)])
        self.assertFalse(self.menu.open)
        self.assertTrue(other.open)
        self.assertFalse(self.controller.active)
        self.assertEqual(self.bw.quits, [])
        self.assertEqual(self.vanilla, [])

    def test_return_does_not_close_a_disposed_menu_or_reuse_an_old_menu(self):
        self.menu.quitClick()
        self.menu.open = False
        self.assertTrue(self.dialog.action('return_to_garage'))
        self.assertEqual(self.menu.closes, [])

        self.menu.open = True
        self.menu.quitClick()
        self.assertTrue(self.dialog.action('cancel'))
        self.bw.quit()
        self.assertTrue(self.dialog.action('return_to_garage'))
        self.assertTrue(self.menu.open)
        self.assertEqual(self.menu.closes, [])
        self.assertEqual(self.bw.quits, [])

    def test_no_pending_or_unavailable_mod_dialog_uses_vanilla_confirmation(self):
        self.snapshot['pending'] = ()
        self.assertEqual(self.menu.quitClick(), 'native-confirmation')
        self.snapshot['pending'] = (('99', None),)
        self.dialog.show = lambda *unused: False
        self.assertEqual(self.menu.quitClick(), 'native-confirmation')
        self.assertEqual(self.vanilla, [1, 1])
        self.assertEqual(self.bw.quits, [])
        self.assertEqual(self.routes, [])

    def test_menu_prompts_and_preserves_a_replaced_engine_quit_callable(self):
        foreign_calls = []
        self.bw.quit = lambda: foreign_calls.append('native')
        self.assertFalse(self.quit_hook.ensure())
        self.assertIsNone(self.menu.quitClick())
        self.assertEqual(self.dialog.shows[-1]['pending_count'], 1)
        self.assertTrue(self.controller.action('wait'))
        self.snapshot['pending'] = ()
        self.timer.run()
        self.timer.run()
        self.assertEqual(foreign_calls, ['native'])
        self.assertEqual(self.vanilla, [])

    def test_automatic_close_dispatches_native_quit_once_without_requesting_confirmation(self):
        self.menu.quitClick()
        self.controller.action('wait')
        self.snapshot['pending'] = ()
        self.timer.run()
        self.assertEqual(self.bw.quits, [])
        self.timer.run()
        self.assertEqual(self.vanilla, [])
        self.assertEqual(len(self.bw.quits), 1)
        self.assertEqual(self.routes, ['complete'])


class RenderAndHookTests(unittest.TestCase):
    def snapshot(self,bw):return dict(account=('EU:7',id(bw.current),12,13),mode='account',ready=True,hangar_stable=True)
    def test_render_getter_prior_false_or_true_is_restored_exactly(self):
        for prior in (False,True):
            bw=BigWorld();bw.draw=prior;lease=WorldDrawLease(bw)
            self.assertTrue(lease.suspend(self.snapshot(bw)));self.assertFalse(bw.draw)
            self.assertTrue(lease.restore());self.assertIs(bw.draw,prior)
    def test_render_getter_reentry_changes_player_before_setter_so_no_disable_occurs(self):
        bw=BigWorld();lease=WorldDrawLease(bw);snapshot=self.snapshot(bw)
        bw.on_get=lambda:setattr(bw,'current',object())
        self.assertFalse(lease.suspend(snapshot));self.assertFalse(bw.sets)
    def test_render_cancel_during_suspend_or_maintain_never_hides_after_restore(self):
        bw=BigWorld();lease=WorldDrawLease(bw);snapshot=self.snapshot(bw)
        self.assertTrue(lease.suspend(snapshot));bw.draw=True
        bw.on_get=lease.restore
        # Avoid a recursive artificial getter in restore itself.
        def cancel_once():bw.on_get=None;lease.restore()
        bw.on_get=cancel_once
        self.assertFalse(lease.maintain(snapshot));self.assertTrue(bw.draw)
    def test_player_switch_leaves_rendering_to_native_battle_loading(self):
        bw=BigWorld();lease=WorldDrawLease(bw);lease.suspend(self.snapshot(bw))
        bw.current=object();sets=list(bw.sets)
        self.assertTrue(lease.restore());self.assertEqual(bw.sets,sets)
    def test_failed_render_restore_remains_retryable_and_does_not_block_forced_quit(self):
        bw=BigWorld();lease=WorldDrawLease(bw);lease.suspend(self.snapshot(bw))
        bw.fail_set=True;self.assertFalse(lease.restore());self.assertTrue(lease._owned)
        bw.fail_set=False;self.assertTrue(lease.restore());self.assertTrue(bw.draw)
    def test_unstable_hangar_never_changes_world_drawing(self):
        bw=BigWorld();lease=WorldDrawLease(bw);snapshot=self.snapshot(bw);snapshot['hangar_stable']=False
        self.assertFalse(lease.suspend(snapshot));self.assertFalse(bw.sets)
    def test_hook_preserves_wrapped_chain_registry_and_does_not_steal_foreign_owner(self):
        bw=BigWorld();controller=State(request_quit=lambda fn,args,kwargs:fn(*args,**kwargs),dispose=lambda:None)
        hook=ExitWaitQuitHook(bw,controller);self.assertTrue(hook.install());own=hook.wrapper
        self.assertIs(getattr(bw,REGISTRY),hook)
        def outer(*a,**kw):return own(*a,**kw)
        outer.__wrapped__=own;bw.quit=outer
        self.assertTrue(hook.ensure());self.assertIs(bw.quit,outer)
        self.assertEqual(bw.quit(1,x=2),'native-return')
        hook.uninstall();self.assertIs(bw.quit,outer);self.assertFalse(hasattr(bw,REGISTRY))
        foreign=object();setattr(bw,REGISTRY,foreign)
        self.assertFalse(ExitWaitQuitHook(bw,controller).install());self.assertIs(getattr(bw,REGISTRY),foreign)

if __name__=='__main__':unittest.main()
