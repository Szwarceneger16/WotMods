/* GRZ Session Stats — no frameworks, no network calls, no demonstration data. */
(function () {
    'use strict';
    var root = document.getElementById('grz-session-stats');
    if (!root) { return; }
    var wn8Display = window.GRZSessionStatsWN8;
    var wn8Color = wn8Display.color, paintWN8 = wn8Display.paintValue, paintWN8Caption = wn8Display.paintCaption;

    var state = { scope: 'launch', group: 'vehicles', payload: null,
        dialog: false, bound: false, nativeSession: false, binding: null, retry: null, retryDelay: 100, actionError: null,
        nativeWidth: 0, nativeHeight: 0, nativeScale: 1, diagnostics: {}, dragging: false,
        scrollSpeed: 1, appearanceNode: null, appearanceCSS: '', destroyed: false,
        orders: {}, openSelect: null, summaryFinanceStatistic: 'sum', summaryFinanceControl: null,
        list: [], loadedCount: 40, renderedCount: 0,
        timelineSignature: null, customRangeKey: null, customDates: {}, openMaps: {}, mapContext: null,
        pendingBattle: null, battleJump: null, battleJumpTimer: null, highlightedBattle: null, navigationSequence: 0,
        battleReturn: null, battleReturnTimer: null, returnedSource: null, returnedSourceTimer: null,
        targetFocusTransfer: false, targetResizePress: false, targetTab: null,
        targetTimer: null, targetSequence: 0, feed: null, renderedFeed: null,
        feedSequence: 0, feedForceStart: null, pageJump: null, pageJumpTimer: null, filterShift: 0, orderIntent: null,
        orderClient: null, orderSequence: 0,
        openBattles: {}, resize: null, logicalSize: null,
        cardFlowToken: 0, cardFlowQueued: false, cardFlowAttempts: 0, cardFlowTimer: null,
        windowPrefs: null, windowSaved: null, windowPending: null, windowChanges: {}, windowStatusBeforeError: null,
        windowSequence: 0, windowTimer: null, windowTimerToken: 0, backgroundDrag: null,
        viewKey: null, scrollTarget: null, scrollbarDrag: null, scrollbarWork: null, resizeFeedGuard: null,
        resizeSequence: 0, timePointAccount: null, timePointRequest: null, timePointSequence: 0, timePointEdited: false,
        timePointSubmittedName: null, timePointDate: null,
        resizeQueued: false, resizeTimer: null, resizeLast: 0, resizeMeasureToken: 0 };
    // BEGIN GENERATED ENGLISH
    var english = {"battle.return": "Back to source", "battle.selected": "Selected battle", "cancel": "Cancel", "close": "Close", "close.symbol": "\u00d7", "core.account": "This save belongs to another account or region. Overwrite refused.", "core.battle": "Invalid battle record. Overwrite refused.", "core.boundaries": "Invalid session boundaries. Overwrite refused.", "core.closed": "This launch identifier is already closed. Reload data in a new process.", "core.create": "Could not create a session.", "core.current": "Invalid current period. Overwrite refused.", "core.invalid_id": "Invalid battle identifier.", "core.ledger": "Invalid ledger structure. Overwrite refused.", "core.load": "Could not safely load or initialize statistics. Data remains read-only.", "core.loading": "Loading history. New battle results are being saved.", "core.loading_timer": "History loading could not be scheduled. Restart the client; pending results remain saved.", "core.membership": "Some results have no known period: a reliable battle start time is missing.", "core.missing_id": "Missing battle identifier.", "core.more_notices": "Additional data notices are retained in local history.", "core.periods": "Saved periods are missing. Overwrite refused.", "core.reset_time": "Invalid reset time.", "core.result": "Invalid result record.", "core.time": "Invalid time.", "core.wn8": "No valid WN8 table. Other statistics remain available.", "coverage.battles": "{0} battles", "coverage.legend": "x/y: battles with this value / recorded battles.", "coverage.missing": "Incomplete statistics: results for {0} of {1} recorded battles. Percentages, averages and totals use received data.", "coverage.partial": "Incomplete data in {0} results. Missing values are marked beside each statistic.", "coverage.value": "Data available for {0} of {1} recorded battles.", "coverage.wn8.battle": "Insufficient data to calculate this battle\u2019s WN8.", "coverage.wn8.period": "Period WN8: data for {0} battles.", "error.action": "Could not complete the action. Try again.", "error.connection": "No connection to the game.", "error.snapshot": "Could not read statistics data.", "exit_wait.body_bonus": "The daily XP bonus is being processed\u2026", "exit_wait.body_error": "Automatic closing has been cancelled. You can exit now or return to the garage.", "exit_wait.body_prompt": "The game can wait for these battle results and close automatically after saving them.", "exit_wait.body_saving": "Saving received results\u2026", "exit_wait.body_waiting": "The game will close automatically when the pending results have been saved.", "exit_wait.bonus_battle": "Battle {0}", "exit_wait.bonus_down": "Move down", "exit_wait.bonus_left": "Daily bonuses left: {0}", "exit_wait.bonus_order": "Battle priority for bonuses", "exit_wait.bonus_to_assign": "Bonuses available to assign: {0} of {1}", "exit_wait.bonus_unavailable": "Daily XP bonuses are currently unavailable.", "exit_wait.bonus_up": "Move up", "exit_wait.bonus_use": "Use the \u00d73 XP bonus on victories", "exit_wait.cancel": "Return to garage", "exit_wait.close": "Return to garage", "exit_wait.connection_error": "The session is no longer available.", "exit_wait.hint": "Press Esc to return to the garage.", "exit_wait.pending": "Results pending", "exit_wait.quit_now": "Exit now", "exit_wait.reason.account_changed": "The account changed. Automatic closing has been cancelled.", "exit_wait.reason.bonus_failed": "The XP bonus could not be confirmed. Automatic closing was cancelled.", "exit_wait.reason.connection_lost": "The connection was lost. Automatic closing has been cancelled.", "exit_wait.reason.save_failed": "The results could not be saved. Automatic closing has been cancelled.", "exit_wait.reason.timeout": "The waiting limit has been reached. Some results may still be missing.", "exit_wait.reason.unavailable": "Waiting is unavailable. You can exit normally.", "exit_wait.reason.unknown": "Waiting stopped. You can exit now or return to the garage.", "exit_wait.title_error": "Waiting stopped", "exit_wait.title_prompt": "Wait for battle results?", "exit_wait.title_waiting": "Waiting for battle results", "exit_wait.wait": "Wait and close", "exit_wait.wn8_damage_hint": "Damage-based WN8 estimate from the battle HUD. The full value uses the battle report.", "explain.costs": "Costs include settled battle expenses. Base and received credits share the same actual costs.", "explain.wn8": "Average battle WN8 may differ from period WN8.", "finance.battle": "Battle finances", "finance.bonds": "Bonds", "finance.costs": "Costs", "finance.credits": "Credits", "finance.credits_base": "Credits (base)", "finance.credits_income_base": "Base income", "finance.credits_income_received": "Received income", "finance.credits_net_base": "Base net", "finance.credits_net_received": "Received net", "finance.credits_received": "Credits (received)", "finance.currency": "Currency", "finance.gold": "Gold", "finance.income": "Income", "finance.net": "Net", "finance.period": "Battle finances", "finance.statistic": "Statistic", "finance.statistic_all": "All", "finance.statistic_avg": "Avg", "finance.statistic_help": "{0}: data from {1} of {2} recorded battles.", "finance.statistic_max": "Max", "finance.statistic_min": "Min", "footer.idle": "Session statistics: battles, win rate and WN8", "footer.processing": "Processing results", "footer.waiting": "Waiting for results: {0}", "format.date": "{0}.{1}.{2}, {3}:{4}", "format.date.short": "{0}.{1}, {2}:{3}", "format.decimal": ".", "format.missing": "\u2014", "format.thousands": "\u00a0", "graphs.all": "All battles", "graphs.ammo": "Ammunition", "graphs.axes": "X: {0} \u00b7 Y: {1} \u00b7 Z: time", "graphs.choose": "Choose a group", "graphs.compare": "Compare by", "graphs.consumables": "Consumables", "graphs.credits_breakdown": "Credit breakdown", "graphs.credits_category": "Category", "graphs.credits_cost_ring": "The ring shows the share of expenses.", "graphs.credits_cost_share": "% of costs", "graphs.credits_deficit": "Loss", "graphs.credits_gross": "Gross income", "graphs.credits_income_share": "% of income", "graphs.credits_no_data": "No battle has both credit income and costs recorded.", "graphs.credits_retained": "Kept", "graphs.credits_unallocated": "Unitemized costs", "graphs.defense": "Defense points", "graphs.directives": "Directives", "graphs.empty": "No dated battles for this selection.", "graphs.error": "Could not load the chart data.", "graphs.filter": "Selected group", "graphs.filter_by": "Filter by", "graphs.inspect": "Hover over a point or use the arrow keys to see its value.", "graphs.interval": "Time interval", "graphs.interval.day": "Per day", "graphs.interval.hour": "Per hour", "graphs.interval.minute": "Per minute", "graphs.interval.month": "Per month", "graphs.interval.week": "Per week", "graphs.line": "2D line", "graphs.loading": "Loading\u2026", "graphs.metric": "Metric", "graphs.mode": "Chart type", "graphs.no_metric": "Battles found, but this statistic is unavailable.", "graphs.outcomes": "Battle outcomes", "graphs.partial": "Partial reports", "graphs.range": "Date range", "graphs.range.all": "Entire history", "graphs.range.custom": "Custom range", "graphs.range.hour": "Last hour", "graphs.range.month": "Last 30 days", "graphs.range.quarter": "Last 90 days", "graphs.range.today": "Last 24 hours", "graphs.range.week": "Last 7 days", "graphs.range.year": "Last 12 months", "graphs.renderer_error": "The chart could not be drawn in this view.", "graphs.repair": "Repairs", "graphs.reset_view": "Reset view", "graphs.rotate": "Drag or use the arrow keys to rotate. Scroll to zoom. Click a point to pin its details.", "graphs.search": "Search groups", "graphs.series": "Series", "graphs.series_count": "{0} of {1} selected", "graphs.spots": "Vehicles spotted", "graphs.sum": "Total", "graphs.surface": "3D surface", "graphs.surface_insufficient": "Choose another interval to draw the surface.", "graphs.surface_interpolated": "Interpolated surface with extended edges", "graphs.too_many": "Choose a shorter range or a larger interval. Up to {0} intervals fit in one chart.", "graphs.unit_billion": "{0}B", "graphs.unit_million": "{0}M", "graphs.unit_thousand": "{0}k", "graphs.win_rate": "Win rate", "groups.battles": "Battles", "groups.battles.aria": "Battle results", "groups.battles.count": "{0} battles", "groups.battles.total": "{0} battles", "groups.empty": "No recorded battles in this period. Results appear after a battle ends.", "groups.label": "Group results", "groups.maps": "Maps", "groups.maps.aria": "Results by map", "groups.maps.count": "{0} maps", "groups.maps.total": "{0} maps", "groups.tiers": "Tiers", "groups.tiers.aria": "Results by tier", "groups.tiers.count": "{0} tiers", "groups.tiers.total": "{0} tiers", "groups.vehicles": "Vehicles", "groups.vehicles.aria": "Results by vehicle", "groups.vehicles.count": "{0} vehicles", "groups.vehicles.total": "{0} vehicles", "health.log": "game.log (dedicated log unavailable)", "health.notice": "Session statistics: the compatibility check detected an unsupported or incomplete data format, or a result read error. Some statistics may be incomplete. Fields: {0}. Details: {1}", "health.warning": "A result format or read problem was detected during this launch. See the mod log.", "help.credits.base_received": "Base: before bonuses; received: settled earnings.", "help.credits.incomplete_brief": "Base credits incomplete; Min/Max unavailable.", "help.info": "Information", "help.stats.compact": "Results: {0}/{1}.", "help.wn8.combined": "Like an account\u2019s overall WN8, but limited to the battles in this group. Rating of this whole set of battles: damage, kills, spotting, defence and wins are combined and compared with the expected results for the vehicles used. The Average below instead averages the WN8 ratings calculated separately for each battle.", "installation.save": "Installation history could not be saved; previous data was preserved.", "installation.unavailable": "Shared installation statistics are unavailable; account statistics remain active.", "language.auto": "Automatic", "language.de": "Deutsch", "language.en": "English", "language.es": "Espa\u00f1ol", "language.fr": "Fran\u00e7ais", "language.label": "Language", "language.pl": "Polski", "language.ru": "\u0420\u0443\u0441\u0441\u043a\u0438\u0439", "language.save_error": "Could not save the language. Your configuration was preserved.", "language.uk": "\u0423\u043a\u0440\u0430\u0457\u043d\u0441\u044c\u043a\u0430", "log.close": "Could not close the mod log ({0}).", "log.prepare": "Could not prepare a log entry ({0}).", "log.start": "Could not start the mod log ({0}).", "log.write": "Could not write the mod log ({0}).", "maintenance.configuration": "Configuration", "maintenance.delete": "Delete", "maintenance.delete_prompt": "Delete \u201c{0}\u201d?", "maintenance.display": "Display", "maintenance.field.cards.battles": "Battles", "maintenance.field.cards.maps": "Maps", "maintenance.field.cards.tiers": "Tiers", "maintenance.field.cards.vehicles": "Vehicles", "maintenance.field.colors.battle_label_text": "Battle metric label \u00b7 Text", "maintenance.field.colors.battle_measure_background": "Battle metric \u00b7 Background", "maintenance.field.colors.battle_measure_following_background": "Following battle metrics \u00b7 Background", "maintenance.field.colors.battle_outcome_background": "Battle outcome \u00b7 Background", "maintenance.field.colors.battle_outcome_text": "Battle outcome \u00b7 Text", "maintenance.field.colors.battle_value_text": "Battle metric value \u00b7 Text", "maintenance.field.colors.battle_wn8_text": "Battle WN8 \u00b7 Text", "maintenance.field.colors.body_background": "Page \u00b7 Background", "maintenance.field.colors.body_text": "Page \u00b7 Text", "maintenance.field.colors.button_background_end": "Button \u00b7 Gradient end", "maintenance.field.colors.button_background_middle": "Button \u00b7 Gradient middle", "maintenance.field.colors.button_background_start": "Button \u00b7 Gradient start", "maintenance.field.colors.button_border": "Button \u00b7 Border", "maintenance.field.colors.button_confirm_background_end": "Confirm button \u00b7 Gradient end", "maintenance.field.colors.button_confirm_background_start": "Confirm button \u00b7 Gradient start", "maintenance.field.colors.button_confirm_text": "Confirm button \u00b7 Text", "maintenance.field.colors.button_hover_background_end": "Button \u00b7 Gradient end \u00b7 On hover", "maintenance.field.colors.button_hover_background_start": "Button \u00b7 Gradient start \u00b7 On hover", "maintenance.field.colors.button_hover_text": "Button \u00b7 Text \u00b7 On hover", "maintenance.field.colors.button_quiet_background": "Secondary button \u00b7 Background", "maintenance.field.colors.button_quiet_border_color": "Secondary button \u00b7 Border", "maintenance.field.colors.button_shadow_1": "Button \u00b7 First shadow", "maintenance.field.colors.button_shadow_2": "Button \u00b7 Second shadow", "maintenance.field.colors.button_text": "Button \u00b7 Text", "maintenance.field.colors.close_background": "Close button \u00b7 Background", "maintenance.field.colors.close_hover_text": "Close button \u00b7 Text \u00b7 On hover", "maintenance.field.colors.close_text": "Close button \u00b7 Text", "maintenance.field.colors.confirmation_background_end": "Confirmation \u00b7 Gradient end", "maintenance.field.colors.confirmation_background_start": "Confirmation \u00b7 Gradient start", "maintenance.field.colors.confirmation_border": "Confirmation \u00b7 Border", "maintenance.field.colors.confirmation_message_text": "Confirmation message \u00b7 Text", "maintenance.field.colors.confirmation_shadow": "Confirmation \u00b7 Shadow", "maintenance.field.colors.confirmation_title_text": "Confirmation heading \u00b7 Text", "maintenance.field.colors.coverage_notice_text": "Coverage notice \u00b7 Text", "maintenance.field.colors.data_notice_text": "Data notice \u00b7 Text", "maintenance.field.colors.date_unavailable_background": "Unavailable date \u00b7 Background", "maintenance.field.colors.date_unavailable_border": "Unavailable date \u00b7 Border", "maintenance.field.colors.date_unavailable_text": "Unavailable date \u00b7 Text", "maintenance.field.colors.detail_title_text": "Details heading \u00b7 Text", "maintenance.field.colors.details_separator_border_top": "Details separator \u00b7 Top border", "maintenance.field.colors.draw_background": "Draw \u00b7 Background", "maintenance.field.colors.draw_text": "Draw \u00b7 Text", "maintenance.field.colors.economy_separator_border_left": "Finance separator \u00b7 Left border", "maintenance.field.colors.economy_separator_border_top": "Finance separator \u00b7 Top border", "maintenance.field.colors.empty_text": "Empty state \u00b7 Text", "maintenance.field.colors.explanation_text": "Explanation \u00b7 Text", "maintenance.field.colors.extreme_link_background": "Go to result \u00b7 Background", "maintenance.field.colors.extreme_link_hover_background": "Go to result \u00b7 Background \u00b7 On hover", "maintenance.field.colors.extreme_link_text": "Go to result \u00b7 Text", "maintenance.field.colors.free_xp_label_text": "Free XP label \u00b7 Text", "maintenance.field.colors.free_xp_value_text": "Free XP value \u00b7 Text", "maintenance.field.colors.game_mode_text": "Battle mode \u00b7 Text", "maintenance.field.colors.garage_bars_background": "Garage icon bars \u00b7 Background", "maintenance.field.colors.garage_bars_hover_background": "Garage icon bars \u00b7 Background \u00b7 On hover", "maintenance.field.colors.garage_button_background": "Garage button \u00b7 Background", "maintenance.field.colors.garage_button_focus_outline": "Garage button \u00b7 Focus outline", "maintenance.field.colors.garage_button_hover_background": "Garage button \u00b7 Background \u00b7 On hover", "maintenance.field.colors.garage_button_hover_text": "Garage button \u00b7 Text \u00b7 On hover", "maintenance.field.colors.garage_button_text": "Garage button \u00b7 Text", "maintenance.field.colors.garage_spinner_border": "Garage loading indicator \u00b7 Border", "maintenance.field.colors.garage_spinner_border_top_color": "Garage loading indicator \u00b7 Top border color", "maintenance.field.colors.garage_wn8_hover_text": "Garage WN8 \u00b7 Text \u00b7 On hover", "maintenance.field.colors.garage_wn8_text": "Garage WN8 \u00b7 Text", "maintenance.field.colors.garage_wn8_text_shadow": "Garage WN8 \u00b7 Text shadow", "maintenance.field.colors.group_card_background_end": "Group card \u00b7 Gradient end", "maintenance.field.colors.group_card_background_start": "Group card \u00b7 Gradient start", "maintenance.field.colors.group_card_shadow": "Group card \u00b7 Shadow", "maintenance.field.colors.group_subtitle_text": "Group subheading \u00b7 Text", "maintenance.field.colors.group_tab_active_background_end": "Group tab \u00b7 Gradient end \u00b7 Active", "maintenance.field.colors.group_tab_active_background_start": "Group tab \u00b7 Gradient start \u00b7 Active", "maintenance.field.colors.group_tab_active_shadow": "Group tab \u00b7 Shadow \u00b7 Active", "maintenance.field.colors.group_tab_active_text": "Group tab \u00b7 Text \u00b7 Active", "maintenance.field.colors.group_tab_background": "Group tab \u00b7 Background", "maintenance.field.colors.group_tab_hover_background": "Group tab \u00b7 Background \u00b7 On hover", "maintenance.field.colors.group_tab_hover_text": "Group tab \u00b7 Text \u00b7 On hover", "maintenance.field.colors.group_tab_text": "Group tab \u00b7 Text", "maintenance.field.colors.group_tabs_border_bottom": "Group tabs \u00b7 Bottom border", "maintenance.field.colors.group_tabs_border_top": "Group tabs \u00b7 Top border", "maintenance.field.colors.group_title_text": "Group heading \u00b7 Text", "maintenance.field.colors.kpi_label_text": "Key metric label \u00b7 Text", "maintenance.field.colors.kpi_separator_border_left": "Key metric separator \u00b7 Left border", "maintenance.field.colors.kpi_value_text": "Key metric value \u00b7 Text", "maintenance.field.colors.kpi_wn8_text": "Summary WN8 \u00b7 Text", "maintenance.field.colors.list_meta_text": "List summary \u00b7 Text", "maintenance.field.colors.loading_scrim_background": "Loading overlay \u00b7 Background", "maintenance.field.colors.loss_background": "Defeat \u00b7 Background", "maintenance.field.colors.loss_text": "Defeat \u00b7 Text", "maintenance.field.colors.metric_label_text": "Metric label \u00b7 Text", "maintenance.field.colors.metric_value_text": "Metric value \u00b7 Text", "maintenance.field.colors.money_label_text": "Currency label \u00b7 Text", "maintenance.field.colors.negative_text": "Negative value \u00b7 Text", "maintenance.field.colors.outcome_summary_text": "Outcome summary \u00b7 Text", "maintenance.field.colors.outcome_summary_value_text": "Outcome summary value \u00b7 Text", "maintenance.field.colors.panel_footer_background_end": "Panel footer \u00b7 Gradient end", "maintenance.field.colors.panel_footer_background_start": "Panel footer \u00b7 Gradient start", "maintenance.field.colors.panel_footer_border_top": "Panel footer \u00b7 Top border", "maintenance.field.colors.partial_count_text": "Partial data count \u00b7 Text", "maintenance.field.colors.period_text": "Period \u00b7 Text", "maintenance.field.colors.positive_text": "Positive value \u00b7 Text", "maintenance.field.colors.reset_backdrop_background": "Reset overlay \u00b7 Background", "maintenance.field.colors.scrollbar_thumb_background": "Scroll thumb \u00b7 Background", "maintenance.field.colors.scrollbar_thumb_border": "Scroll thumb \u00b7 Border", "maintenance.field.colors.scrollbar_track_background": "Scroll track \u00b7 Background", "maintenance.field.colors.session_tab_active_background_end": "Period tab \u00b7 Gradient end \u00b7 Active", "maintenance.field.colors.session_tab_active_background_middle": "Period tab \u00b7 Gradient middle \u00b7 Active", "maintenance.field.colors.session_tab_active_background_start": "Period tab \u00b7 Gradient start \u00b7 Active", "maintenance.field.colors.session_tab_active_text": "Period tab \u00b7 Text \u00b7 Active", "maintenance.field.colors.session_tab_active_text_shadow": "Period tab \u00b7 Text shadow \u00b7 Active", "maintenance.field.colors.session_tab_background_end": "Period tab \u00b7 Gradient end", "maintenance.field.colors.session_tab_background_middle": "Period tab \u00b7 Gradient middle", "maintenance.field.colors.session_tab_background_start": "Period tab \u00b7 Gradient start", "maintenance.field.colors.session_tab_hover_text": "Period tab \u00b7 Text \u00b7 On hover", "maintenance.field.colors.session_tab_marker_background": "Period tab marker \u00b7 Background", "maintenance.field.colors.session_tab_marker_border_bottom": "Period tab marker \u00b7 Bottom border", "maintenance.field.colors.session_tab_marker_border_right": "Period tab marker \u00b7 Right border", "maintenance.field.colors.session_tab_separator_border_left": "Period tab separator \u00b7 Left border", "maintenance.field.colors.session_tab_shadow": "Period tab \u00b7 Shadow", "maintenance.field.colors.session_tab_text": "Period tab \u00b7 Text", "maintenance.field.colors.session_tabs_border": "Period tabs \u00b7 Border", "maintenance.field.colors.sort_active_background": "Sorting \u00b7 Background \u00b7 Active", "maintenance.field.colors.sort_warning_glow": "Sorting warning \u00b7 Glow", "maintenance.field.colors.sort_warning_inner_shadow": "Sorting warning \u00b7 Inner shadow", "maintenance.field.colors.sort_warning_text": "Sorting warning \u00b7 Text", "maintenance.field.colors.status_text": "Status \u00b7 Text", "maintenance.field.colors.table_header_background_end": "Table header \u00b7 Gradient end", "maintenance.field.colors.table_header_background_start": "Table header \u00b7 Gradient start", "maintenance.field.colors.table_header_cell_text": "Table header cell \u00b7 Text", "maintenance.field.colors.table_header_text": "Table header \u00b7 Text", "maintenance.field.colors.table_row_background": "Table row \u00b7 Background", "maintenance.field.colors.table_row_following_background": "Following table rows \u00b7 Background", "maintenance.field.colors.table_row_following_border_top": "Following table rows \u00b7 Top border", "maintenance.field.colors.table_row_hover_background": "Table row \u00b7 Background \u00b7 On hover", "maintenance.field.colors.title_text": "Window title \u00b7 Text", "maintenance.field.colors.title_text_shadow": "Window title \u00b7 Text shadow", "maintenance.field.colors.titlebar_background_end": "Title bar \u00b7 Gradient end", "maintenance.field.colors.titlebar_background_start": "Title bar \u00b7 Gradient start", "maintenance.field.colors.unknown_text": "Unavailable value \u00b7 Text", "maintenance.field.colors.win_background": "Victory \u00b7 Background", "maintenance.field.colors.win_text": "Victory \u00b7 Text", "maintenance.field.colors.window_background": "Window \u00b7 Background", "maintenance.field.colors.window_border": "Window \u00b7 Border", "maintenance.field.colors.window_shadow_1": "Window \u00b7 First shadow", "maintenance.field.colors.window_shadow_2": "Window \u00b7 Second shadow", "maintenance.field.colors.xp_picker_border": "XP selector \u00b7 Border", "maintenance.field.colors.xp_toggle_active_background_end": "XP toggle \u00b7 Gradient end \u00b7 Active", "maintenance.field.colors.xp_toggle_active_background_start": "XP toggle \u00b7 Gradient start \u00b7 Active", "maintenance.field.colors.xp_toggle_active_shadow": "XP toggle \u00b7 Shadow \u00b7 Active", "maintenance.field.colors.xp_toggle_active_text": "XP toggle \u00b7 Text \u00b7 Active", "maintenance.field.colors.xp_toggle_background": "XP toggle \u00b7 Background", "maintenance.field.colors.xp_toggle_hover_text": "XP toggle \u00b7 Text \u00b7 On hover", "maintenance.field.colors.xp_toggle_text": "XP toggle \u00b7 Text", "maintenance.field.date_time.first_weekday": "First day of the week", "maintenance.field.date_time.hour_format": "Clock format", "maintenance.field.date_time.order": "Date order", "maintenance.field.date_time.separator": "Date separator", "maintenance.field.maps.preview_mode": "Map preview", "maintenance.field.opacity.date_unavailable": "Unavailable date", "maintenance.field.opacity.disabled_controls": "Disabled controls", "maintenance.field.opacity.garage_button": "Garage button", "maintenance.field.opacity.target_dimmed": "Selected battle after highlight fades", "maintenance.field.opacity.window": "Window", "maintenance.field.radii.battle_measure": "Battle metric", "maintenance.field.radii.battle_outcome": "Battle outcome", "maintenance.field.radii.confirmation": "Confirmation", "maintenance.field.radii.control": "Control", "maintenance.field.radii.extreme_link": "Go to result", "maintenance.field.radii.garage_spinner": "Garage loading indicator", "maintenance.field.radii.group_card": "Group card", "maintenance.field.radii.group_tabs": "Group tabs", "maintenance.field.radii.panel_footer": "Panel footer", "maintenance.field.radii.scrollbar_thumb": "Scroll thumb", "maintenance.field.radii.sort_switch_thumb": "Sort switch thumb", "maintenance.field.radii.sort_switch_track": "Sort switch track", "maintenance.field.radii.sort_warning": "Sorting warning", "maintenance.field.radii.table_header": "Table header", "maintenance.field.radii.table_row": "Table row", "maintenance.field.radii.titlebar": "Title bar", "maintenance.field.radii.window": "Window", "maintenance.field.scroll.speed_multiplier": "Scroll speed multiplier", "maintenance.field.sessions.instance_tab": "Show installation session", "maintenance.field.startup.footer_button": "Show garage button", "maintenance.field.startup.hotkey": "Keyboard shortcut", "maintenance.field.wide_cards.battles": "Battles", "maintenance.field.wide_cards.maps": "Maps", "maintenance.field.wide_cards.tiers": "Tiers", "maintenance.field.wide_cards.vehicles": "Vehicles", "maintenance.field.window.maximized": "Open maximized", "maintenance.field.window.restored_height": "Restored height", "maintenance.field.window.restored_width": "Restored width", "maintenance.invalid": "Enter a valid number.", "maintenance.load_error": "Could not load the settings.", "maintenance.map.image": "Landscape", "maintenance.map.minimap": "Minimap", "maintenance.no_fields": "No settings match this search.", "maintenance.no_points": "No saved time points.", "maintenance.off": "Off", "maintenance.on": "On", "maintenance.order.DMY": "Day\u2013month\u2013year", "maintenance.order.MDY": "Month\u2013day\u2013year", "maintenance.order.YMD": "Year\u2013month\u2013day", "maintenance.palette_hint": "Enter #RGB or #RRGGBB. Clear a field to restore its WN8 color.", "maintenance.palette_invalid": "Enter a color in #RGB or #RRGGBB format.", "maintenance.palette_stop": "From {0} WN8", "maintenance.point_create_done": "Time point created.", "maintenance.point_delete_done": "Time point deleted.", "maintenance.point_error": "Could not save this time point change.", "maintenance.point_rename_done": "Time point renamed.", "maintenance.points": "Time points", "maintenance.points_unavailable": "Time points become available when account history loads.", "maintenance.rename": "Rename", "maintenance.restart": "These settings apply after restarting the game.", "maintenance.save": "Save settings", "maintenance.save_error": "Settings could not be saved. Check the values and try again.", "maintenance.save_name": "Save name", "maintenance.saved": "Settings saved.", "maintenance.saved_restart": "Saved. Applies after restarting the game.", "maintenance.saving": "Saving settings\u2026", "maintenance.search": "Search settings", "maintenance.section": "Section", "maintenance.section.cards": "Card widths", "maintenance.section.colors": "Colors", "maintenance.section.date_time": "Date and time", "maintenance.section.graph_palette": "3D chart palette", "maintenance.section.maps": "Maps", "maintenance.section.opacity": "Opacity", "maintenance.section.radii": "Corner radii", "maintenance.section.scroll": "Scrolling", "maintenance.section.sessions": "Sessions", "maintenance.section.startup": "Game startup", "maintenance.section.wide_cards": "Wide card widths", "maintenance.section.window": "Window", "maps.battles": "Battles on this map", "maps.empty": "No battles available", "maps.loading": "Loading battles\u2026", "maps.open_battle": "Show battle", "maps.preview": "{0} \u2014 map preview", "metric.avg": "Average", "metric.battle_wn8": "WN8", "metric.battles": "Battles", "metric.combined_wn8": "Combined WN8", "metric.confirmed": "Results received", "metric.draws": "Draws", "metric.losses": "Losses", "metric.max": "Max", "metric.min": "Min", "metric.period_wn8": "Period WN8", "metric.win_rate": "Win rate", "metric.wins": "Wins", "metric.wn8": "WN8", "mode.random": "Random battles", "more.active": "Active in this battle", "more.bonus.additional": "Applied post-battle bonus: \u00d7{0} XP", "more.bonus.applied": "Post-battle XP bonus applied", "more.bonus.clan.credits": "Clan reserve: +{0} credits", "more.bonus.clan.crew_xp": "Clan reserve: +{0} Crew XP", "more.bonus.clan.free_xp": "Clan reserve: +{0} Free XP", "more.bonus.clan.xp": "Clan reserve: +{0} XP", "more.bonus.daily": "First victory: \u00d7{0} XP", "more.bonus.event.bonds": "Mission or event reward: +{0} bonds", "more.bonus.event.credits": "Event: +{0} credits", "more.bonus.event.free_xp": "Event: +{0} Free XP", "more.bonus.event.xp": "Event: +{0} XP", "more.bonus.platoon.xp": "Platoon: +{0} XP", "more.bonus.plus.credits": "WoT Plus: +{0} credits", "more.bonus.plus.crew_xp": "WoT Plus: +{0} Crew XP", "more.bonus.plus.free_xp": "WoT Plus: +{0} Free XP", "more.bonus.plus.xp": "WoT Plus: +{0} XP", "more.bonus.premium.credits": "Premium account: +{0} credits", "more.bonus.premium.crew_xp": "Premium account: +{0} Crew XP", "more.bonus.premium.free_xp": "Premium account: +{0} Free XP", "more.bonus.premium.xp": "Premium account: +{0} XP", "more.bonus.premium_vehicle.xp": "Premium vehicle: +{0} XP", "more.bonus.reserve.credits": "Personal reserve: +{0} credits", "more.bonus.reserve.crew_xp": "Personal reserve: +{0} Crew XP", "more.bonus.reserve.free_xp": "Personal reserve: +{0} Free XP", "more.bonus.reserve.xp": "Personal reserve: +{0} XP", "more.bonuses": "Bonuses", "more.button": "More", "more.column.crew_xp": "Crew XP", "more.column.free_xp": "Free XP", "more.column.xp": "XP", "more.empty": "No mission or bonus details are available for this battle.", "more.kind.battle_matters": "Battle Matters", "more.kind.crucible": "Crucible", "more.kind.daily": "Daily mission", "more.kind.daily_bonus": "Bonus daily mission", "more.kind.daily_epic": "Epic daily reward", "more.kind.other": "Mission", "more.kind.personal": "Personal mission", "more.kind.premium": "Premium mission", "more.kind.weekly": "Weekly mission", "more.less": "Less", "more.mission.completed": "Completed", "more.mission.failed": "Failed \u00b7 shield used", "more.mission.honors": "Completed with honors", "more.mission.observed": "No confirmed result", "more.mission.progress": "Progress recorded", "more.mission.reset": "Streak reset", "more.missions": "Missions", "more.pass": "Battle Pass", "more.pass.battle": "Battle result: +{0}", "more.pass.missions": "Missions: +{0}", "more.pass.total": "{0} points earned", "more.pass.vehicle": "Vehicle limit bonus: +{0}", "more.progress": "Battle counter: {0} \u2192 {1}", "more.progress.change": "{0}: {1}", "more.progress.none": "No progress recorded", "more.progress.range": "{0}: {1} \u2192 {2} ({3})", "more.progress.target": "{0}: {1}/{2}", "more.progress.unavailable": "Battle progress unavailable", "more.progress.unit.battles": "Battles", "more.progress.unit.counter": "Progress", "more.progress.unit.damage": "Damage", "more.progress.unit.kills": "Vehicles destroyed", "more.progress.unit.seconds": "Seconds", "more.progress.unit.vehicles": "Vehicles", "more.progress.unit.xp": "XP", "more.progress.vehicles": "Unique vehicles: {0} \u2192 {1}", "more.stage": "Stage {0}", "more.suicide": "The game recorded a suicide violation.", "normalize.costs": "Inconsistent consumable/directive cost breakdown.", "normalize.factor": "Incomplete credits: the deduction multiplier is missing.", "normalize.finance": "Some financial data is not yet available.", "normalize.map": "Map name is unavailable in this client version.", "normalize.platoon": "Incomplete credits: platoon deductions are missing.", "normalize.reserve": "Deferred credits do not increase this balance.", "normalize.vehicle": "Vehicle name is unavailable in this client version.", "outcome.draw": "Draw", "outcome.loss": "Defeat", "outcome.unknown": "Unknown result", "outcome.win": "Victory", "page.error": "Could not load this page.", "page.loading": "Loading page\u2026", "page.next": "Next", "page.previous": "Previous", "page.retry": "Retry", "page.status": "Page {0} of {1}", "page.top": "Back to top", "performance.battle": "Battle performance", "performance.period": "Battle performance", "period.installation": "All accounts \u00b7 Since {0}", "period.since": "Since {0}", "preview.label": "Preview \u00b7 synthetic data", "preview.open": "Open panel", "preview.restore": "Restore example", "recovery.code": "Client code: {0}", "recovery.details": "Attempts: {0} \u00b7 Last attempt: {1} \u00b7 Next attempt: {2}", "recovery.legend": "Complete, partial with a known outcome, and unknown are separate groups in this period. Fetching is a current-account activity count and may overlap these groups.", "recovery.limit": "Recovery requires a report from WoT. Server availability and retention are not guaranteed. Missing results are never estimated.", "recovery.reason.account": "The response does not confirm this account.", "recovery.reason.arena": "The response has no valid battle identifier.", "recovery.reason.excluded": "The response is outside supported random battles.", "recovery.reason.identity_mismatch": "The response does not match the requested battle.", "recovery.reason.malformed_structure": "The report structure could not be read.", "recovery.reason.missing_combat": "Some combat data is missing.", "recovery.reason.missing_finance": "Some financial data is missing.", "recovery.reason.missing_xp": "Some XP data is missing.", "recovery.reason.outcome_missing": "The outcome could not be confirmed.", "recovery.reason.request_failed": "The report request could not be started.", "recovery.reason.team_missing": "The player\u2019s team is missing.", "recovery.reason.vehicle": "The response does not confirm the recorded vehicle.", "recovery.reason.winner_missing": "The winning team is missing.", "recovery.report.complete": "Complete report.", "recovery.report.never_received": "No report received.", "recovery.report.outcome_missing": "A report was received without a confirmed outcome.", "recovery.report.partial_report": "The outcome is known; some report fields are missing.", "recovery.retry": "Retry result", "recovery.source": "Last data source: {0}", "recovery.source.cache": "Native cache", "recovery.source.event": "Result event", "recovery.source.late": "Late response", "recovery.source.observer": "Observed client read", "recovery.source.processed": "Processed result", "recovery.status.complete": "Complete", "recovery.status.cooldown": "Client cooldown", "recovery.status.disconnected": "Disconnected", "recovery.status.in_flight": "Fetching report", "recovery.status.not_ready": "Waiting for garage", "recovery.status.not_returned": "No response", "recovery.status.outcome_missing": "Outcome missing", "recovery.status.partial": "Partial report", "recovery.status.queued": "Queued", "recovery.status.rate_limited": "Server rate limit", "recovery.status.rejected": "Report not recognized", "recovery.status.unavailable": "Report unavailable", "recovery.summary": "Complete {0} \u00b7 Partial {1} \u00b7 Unknown {2} \u00b7 Fetching (account) {3}", "refresh": "Refresh", "reset": "Reset period", "reset.instance.body": "A new shared period starts for this installation and persists across game restarts. Account histories and their manual resets remain unchanged.", "reset.instance.title": "Reset \u201cInstallation\u201d?", "reset.manual.body": "A new period starts now for the current account. Other accounts keep their history.", "reset.manual.title": "Reset \u201cSince reset\u201d?", "runtime.account_wait": "Waiting for account data.", "runtime.backlog": "Incomplete earlier battle results: {0}. History is preserved; recovery continues in the background. You can also select Refresh.", "runtime.begin": "Could not read a battle beginning; some results may remain pending.", "runtime.bonus": "Post-battle bonus XP cannot be read; received XP may be incomplete.", "runtime.bonus_refresh": "Automatic bonus XP refresh is unavailable; select Refresh after using a bonus.", "runtime.bonus_timer": "Bonus XP refresh is unavailable; select Refresh after using a bonus.", "runtime.cache": "Pending results cannot be read; missing battles remain pending.", "runtime.data_dir": "Local user data directory was not found.", "runtime.diagnostics": "Some mod diagnostics are unavailable; check game.log.", "runtime.direct": "Direct result events are unavailable; some results may be delayed.", "runtime.events": "Some client events could not be handled; statistics may be incomplete.", "runtime.garage": "Session statistics will be available after the account loads in the garage.", "runtime.hotkey": "Keyboard shortcut is unavailable; use the garage statistics button.", "runtime.late": "Could not complete a late result; the battle remains pending.", "runtime.log_failed": "Cannot write the dedicated mod log. Diagnostics remain in game.log.", "runtime.log_notice": "Session statistics: cannot write the dedicated mod log. Check access to the data directory; details remain in game.log.", "runtime.log_unavailable": "Dedicated mod log is unavailable.", "runtime.observer": "Additional client result reads are unavailable; events and recovery queue remain active.", "runtime.open_files": "Could not open session statistics. Check mod files and game.log.", "runtime.open_log": "Could not open session statistics. Details were recorded in game.log.", "runtime.panel": "Statistics panel is unavailable; result collection remains active.", "runtime.panel_update": "Could not update the panel; saved results remain available.", "runtime.pending": "Could not read a pending result; the battle remains pending.", "runtime.polling": "Periodic backlog reads are unavailable; client result events remain active.", "runtime.posted": "Processed result notifications are unavailable; bonus XP may require Refresh.", "runtime.processed": "Could not read a processed result; the raw result remains available.", "runtime.results": "Could not read some battle results; statistics may be incomplete.", "runtime.saved": "Could not open saved statistics.", "runtime.thumbnails": "Thumbnails are unavailable in this client version; results remain available.", "runtime.tick": "Periodic result reading failed; statistics may be incomplete.", "runtime.wn8_invalid": "Bundled WN8 table is invalid.", "runtime.wn8_load": "Could not load the WN8 table; other statistics remain available.", "runtime.wn8_missing": "Bundled WN8 expected values table is missing.", "scope.group": "Session period", "scope.instance": "Installation", "scope.instance.title": "All accounts in this installation; saved until manual reset", "scope.launch": "Since launch", "scope.launch.short": "Since launch", "scope.launch.title": "Since game launch \u2014 current account", "scope.manual": "Since reset", "scope.manual.title": "Since manual reset \u2014 current account", "scope.timeline": "Timeline", "scope.timeline.title": "Filter this account\u2019s battle history between saved time points", "sort.active_value": "Sorting value: {0}", "sort.asc": "Ascending", "sort.avg": "Avg", "sort.base_extrema_unavailable": "{0}: incomplete base data ({1}/{2}); Min/Max unavailable.", "sort.battles": "Battles", "sort.card_base_xp": "Base XP", "sort.card_first": "First battle", "sort.card_last": "Last battle", "sort.card_received_xp": "Rec. XP", "sort.card_source": "Source battle", "sort.chronology": "Battle date", "sort.credits": "Credits income (net)", "sort.credits.caption": "Credits income (net)", "sort.credits_costs": "Credits costs", "sort.credits_gross": "Credits income (gross)", "sort.credits_gross.caption": "Credits income (gross)", "sort.credits_income_base": "Credits income (base)", "sort.credits_income_base.caption": "Cr. income (base)", "sort.credits_income_received": "Credits income (received)", "sort.credits_income_received.caption": "Cr. income (received)", "sort.credits_net_base": "Credits income (net, base)", "sort.credits_net_base.caption": "Net credits (base)", "sort.credits_net_received": "Credits income (net, received)", "sort.credits_net_received.caption": "Net credits (received)", "sort.desc": "Descending", "sort.direction": "Order", "sort.extreme_battle": "Battle for {0}", "sort.field_coverage": "This field is available in {0} of {1} received results.", "sort.first_newest": "First battle \u2193", "sort.first_newest.description": "First battle: newest first", "sort.first_oldest": "First battle \u2191", "sort.first_oldest.description": "First battle: oldest first", "sort.incomplete": "Results may be unreliable: incomplete data.", "sort.label": "Sort results", "sort.last_newest": "Last battle \u2193", "sort.last_newest.description": "Last battle: newest first", "sort.last_oldest": "Last battle \u2191", "sort.last_oldest.description": "Last battle: oldest first", "sort.metric": "Sort by", "sort.metric_stat": "{0} {1}", "sort.newest": "Newest first", "sort.off": "Off", "sort.oldest": "Oldest first", "sort.on": "On", "sort.partial": "Available results only. With one available result, Min, Average and Max are equal.", "sort.statistic": "Statistic", "sort.sum": "All", "sort.sum.description": "Sum of the available values", "sort.tier_asc": "Tier: lowest first", "sort.tier_desc": "Tier: highest first", "sort.value_battles": "Recorded battles: {0}", "sort.value_per_battle": "{0} {1} / battle: {2}", "sort.value_total": "Total {0}: {1}", "sort.value_wn8": "{0} battle WN8: {1}", "sort.win_rate": "Win rate", "sort.xp_base": "Base XP", "sort.xp_received": "Received XP", "stats.period": "Whole period", "stats.region": "Statistics and results", "status.incomplete": "Incomplete data: results {0} / {1}", "status.notes": "Data notices: {0}", "status.pending": "Pending: {0}", "status.settled": "{0} completed battles", "storage.busy": "Data is in use by another process or the file lock is unavailable.", "storage.changed": "Another process changed the data. Reload it before saving.", "storage.collision": "Save generation conflict; previous data is preserved.", "storage.corrupt": "No valid save was found. Corrupted files were not overwritten.", "storage.failed": "Could not save statistics durably. The previous valid save is preserved.", "storage.format": "Unsupported storage format. Data remains read-only.", "storage.no_lock": "System file locking is unavailable; process protection and generation conflict detection remain active. Use one client to write this data.", "storage.readonly": "Saving is blocked: data is read-only.", "storage.recovered": "Recovered the previous valid save; the latest save was corrupted. Some recent results may need to be retrieved again.", "storage.schema": "Unsupported storage schema. Data remains read-only.", "storage.unsupported_write": "Cannot write an unsupported schema.", "tab.graphs": "Graphs", "tab.maintenance": "Maintenance", "tab.statistics": "Statistics", "timeline.beginning": "Beginning of history", "timeline.calendar": "Choose date and time", "timeline.calendar_clock_help": "Choose hours or minutes above. Click or drag the clock hand; arrow keys adjust one step.", "timeline.calendar_hour": "Hour", "timeline.calendar_minute": "Minute", "timeline.calendar_month": "Month", "timeline.calendar_months": "January|February|March|April|May|June|July|August|September|October|November|December", "timeline.calendar_next": "Next month", "timeline.calendar_previous": "Previous month", "timeline.calendar_weekdays": "Mon|Tue|Wed|Thu|Fri|Sat|Sun", "timeline.calendar_year": "Year", "timeline.create": "Create time point", "timeline.create_error": "Could not save a time point.", "timeline.custom": "Custom date", "timeline.custom_apply": "Apply", "timeline.custom_enter": "Enter to apply", "timeline.custom_future": "Choose a date and time no later than now.", "timeline.custom_hint": "DD.MM.YYYY HH:mm \u00b7 Enter to apply", "timeline.custom_invalid": "Enter a valid date and time.", "timeline.custom_order": "From must be earlier than To.", "timeline.custom_placeholder": "dd.mm.yyyy HH:mm", "timeline.from": "From", "timeline.name": "Time point name", "timeline.now": "Now", "timeline.point_menu": "Choose a time point", "timeline.to": "To", "title": "Session statistics", "unknown": "Unknown", "unknown.map": "Unknown map", "unknown.map_id": "Map {0}", "unknown.tier": "Unknown tier", "unknown.vehicle": "Unknown vehicle", "unknown.vehicle_id": "Vehicle {0}", "vehicle.AT_SPG": "Tank destroyer", "vehicle.SPG": "SPG", "vehicle.heavyTank": "Heavy tank", "vehicle.lightTank": "Light tank", "vehicle.mediumTank": "Medium tank", "vehicle.role.role_ATSPG_assault.description": "Armored tank destroyers for frontline attacks and close-range support.", "vehicle.role.role_ATSPG_assault.name": "Assault tank destroyer", "vehicle.role.role_ATSPG_sniper.description": "Tank destroyers suited to concealed positions and accurate long-range fire.", "vehicle.role.role_ATSPG_sniper.name": "Sniper tank destroyer", "vehicle.role.role_ATSPG_support.description": "Tank destroyers that support allies with powerful guns from behind the front line.", "vehicle.role.role_ATSPG_support.name": "Support tank destroyer", "vehicle.role.role_ATSPG_universal.description": "Tank destroyers that combine firepower with flexible positioning.", "vehicle.role.role_ATSPG_universal.name": "Versatile tank destroyer", "vehicle.role.role_HT_assault.description": "Armored heavy vehicles for close-range combat and holding positions.", "vehicle.role.role_HT_assault.name": "Assault heavy tank", "vehicle.role.role_HT_break.description": "Heavy vehicles that use armor and firepower to force a breakthrough.", "vehicle.role.role_HT_break.name": "Breakthrough heavy tank", "vehicle.role.role_HT_support.description": "Heavy vehicles that support allied pushes with concentrated fire.", "vehicle.role.role_HT_support.name": "Support heavy tank", "vehicle.role.role_HT_universal.description": "Heavy vehicles that balance protection, mobility and firepower.", "vehicle.role.role_HT_universal.name": "Versatile heavy tank", "vehicle.role.role_LT_scout.description": "Light vehicles focused on concealment, enemy detection and reconnaissance.", "vehicle.role.role_LT_scout.name": "Scout light tank", "vehicle.role.role_LT_support.description": "Light vehicles focused on fire support and opportunistic reconnaissance.", "vehicle.role.role_LT_support.name": "Support light tank", "vehicle.role.role_LT_universal.description": "Light vehicles that combine reconnaissance with damage support.", "vehicle.role.role_LT_universal.name": "Versatile light tank", "vehicle.role.role_MT_assault.description": "Protected medium vehicles for close-range support and flanking attacks.", "vehicle.role.role_MT_assault.name": "Assault medium tank", "vehicle.role.role_MT_sniper.description": "Medium vehicles suited to accurate fire from a distance.", "vehicle.role.role_MT_sniper.name": "Sniper medium tank", "vehicle.role.role_MT_support.description": "Medium vehicles that support allied attacks with concentrated fire.", "vehicle.role.role_MT_support.name": "Support medium tank", "vehicle.role.role_MT_universal.description": "Adaptable medium vehicles for supporting allies and changing flanks.", "vehicle.role.role_MT_universal.name": "Versatile medium tank", "vehicle.role.role_SPG.description": "Artillery provides long-range fire support from the rear.", "vehicle.role.role_SPG.name": "SPG", "vehicles.battles": "Battles in this vehicle", "visual.map": "Map", "visual.vehicle": "Vehicle", "waiting.data": "Waiting for data", "waiting.game": "Waiting for game data.", "waiting.results": "Waiting for battle results\u2026", "window.background": "Transparency", "window.background_transparency": "Background transparency", "window.maximize": "Maximize window", "window.resize": "Resize window (drag or use arrow keys)", "window.restore": "Restore window", "window.save_error": "Could not save window settings. Your configuration was preserved.", "xp.base": "Base XP", "xp.base_total": "Total base XP:", "xp.free": "Free XP:", "xp.group": "Experience type", "xp.received": "Received XP", "xp.received_total": "Total received XP:"};
    // END GENERATED ENGLISH
    var translations = english;
    function t(key, args) {
        var value = translations[key];
        if (typeof value !== 'string') { value = english[key] || key; }
        return value.replace(/\{([0-9])\}/g, function (match, index) {
            return args && args[index] !== undefined ? String(args[index]) : match;
        });
    }
    function applyLanguage(value) {
        translations = value && value.messages && typeof value.messages === 'object' ? value.messages : english;
        var language = value && typeof value.language === 'string' ? value.language : 'en';
        if (state.language !== language) { state.timelineSignature = null; state.language = language; }
        if (document.documentElement.getAttribute('lang') !== language) {
            document.documentElement.setAttribute('lang', language);
        }
        var attributes = [['data-i18n', null], ['data-i18n-title', 'title'], ['data-i18n-aria', 'aria-label']];
        var index, list, item;
        for (index = 0; index < attributes.length; index += 1) {
            list = document.querySelectorAll('[' + attributes[index][0] + ']');
            for (item = 0; item < list.length; item += 1) {
                var text = t(list[item].getAttribute(attributes[index][0]));
                if (attributes[index][1]) { list[item].setAttribute(attributes[index][1], text); }
                else if (list[item].textContent !== text) { list[item].textContent = text; }
            }
        }
        var labels = document.querySelectorAll('.ss-control-label');
        for (index = 0; index < labels.length; index += 1) {
            if (!labels[index].parentNode.hasAttribute('data-i18n-title')) {
                labels[index].parentNode.setAttribute('title', labels[index].textContent);
            }
        }
        renderLanguage();
        if (state.dialog) { resetText(); }
    }
    var nodes = {};
    var workspace = null, statisticsScrollTop = 0;
    var ids = ['started', 'summary', 'groups', 'scroll', 'status', 'version', 'reset',
        'reset-overlay', 'reset-cancel', 'reset-confirm', 'close', 'refresh',
        'group-tabs', 'list-meta', 'titlebar', 'timeline', 'time-point', 'graphs', 'maintenance',
        'time-point-create', 'time-point-date', 'time-point-name', 'maintenance-points', 'resize-grip', 'maximize', 'window-background',
        'background-transparency', 'background-transparency-track', 'background-transparency-thumb',
        'background-transparency-value', 'filter-panel', 'scroll-top', 'scrollbar', 'scrollbar-thumb'];
    var i;
    for (i = 0; i < ids.length; i += 1) { nodes[ids[i]] = document.getElementById('ss-' + ids[i]); }

    function element(tag, className, value) {
        var result = document.createElement(tag);
        if (className) { result.className = className; }
        if (value !== undefined && value !== null) { result.textContent = String(value); }
        return result;
    }
    function append(parent, child) { parent.appendChild(child); return child; }
    function clear(node) { while (node.firstChild) { node.removeChild(node.firstChild); } }
    var helpTarget = null, helpPending = null, helpTimer = null, helpPointer = null;
    var helpTooltipAnchor = append(root, element('div', 'ss-help-tooltip-anchor'));
    var helpTooltip = append(helpTooltipAnchor, element('div', 'ss-help-tooltip'));
    helpTooltip.id = 'ss-help-tooltip';
    helpTooltip.setAttribute('role', 'tooltip');
    helpTooltip.style.display = 'none';
    function hideHelp() {
        if (helpTimer !== null) { window.clearTimeout(helpTimer); helpTimer = null; }
        helpPending = null;
        helpPointer = null;
        if (helpTarget) {
            helpTarget.removeAttribute('aria-describedby');
            helpTarget.setAttribute('aria-expanded', 'false');
        }
        helpTarget = null;
        helpTooltip.style.display = 'none';
    }
    function clearHelp(node) {
        node._ssBriefHelp = null;
        var button = node._ssHelpButton;
        if (button) {
            if (helpTarget === button || helpPending === button) { hideHelp(); }
            if (button.parentNode) { button.parentNode.removeChild(button); }
            node._ssHelpButton = null;
        }
    }
    function helpLocation(node) {
        var current = node, section = null, inSummary = false;
        while (current && current !== root) {
            if (/(^|\s)ss-group(\s|$)/.test(current.className)) {
                return {owner:current, anchor:current.querySelector('.ss-group-heading') || current};
            }
            if (!section && /(^|\s)ss-(performance|economy)(\s|$)/.test(current.className)) { section = current; }
            if (current === nodes.summary) { inSummary = true; }
            current = current.parentNode;
        }
        if (section) { return {owner:section, anchor:section.querySelector('.ss-detail-title') || section}; }
        if (inSummary || node === nodes.status) {
            return {owner:nodes.summary, anchor:nodes.summary.querySelector('.ss-summary-main .ss-kpi-label, .ss-data-notice') || nodes.summary};
        }
        return {owner:node, anchor:node};
    }
    function help(node, text) {
        if (!text) { return; }
        var location = helpLocation(node), owner = location.owner, button = owner._ssHelpButton;
        if (!button || !owner.contains(button)) {
            var title = location.anchor.querySelector('.ss-group-title');
            var label = owner === nodes.summary ? t('stats.period') : (title || location.anchor).textContent;
            button = append(location.anchor, element('button', 'ss-info-button'));
            append(button, element('span', 'ss-info-symbol', 'i')).setAttribute('aria-hidden', 'true');
            button.type = 'button';
            button.setAttribute('aria-label', t('help.info') + (label ? ': ' + label : ''));
            button.setAttribute('aria-controls', helpTooltip.id);
            button.setAttribute('aria-expanded', 'false');
            owner._ssHelpButton = button;
        }
        if (owner._ssBriefHelp) {
            button.setAttribute('data-ss-help', owner._ssBriefHelp);
            return;
        }
        var previous = button.getAttribute('data-ss-help') || '';
        if (previous.split('\n').indexOf(text) < 0) {
            button.setAttribute('data-ss-help', previous ? previous + '\n' + text : text);
        }
    }
    function helpAncestor(target) {
        while (target && target !== root) {
            if (target.nodeType === 1 && /(^|\s)ss-(info-button|hover-help)(\s|$)/.test(target.className)) {
                // A numeric cell and its arrow are one help target. Crossing
                // between them must not restart the same entry delay.
                var owner = target;
                while (owner && owner !== root) {
                    if (/(^|\s)ss-extreme-cell(\s|$)/.test(owner.className) &&
                            owner.getAttribute('data-ss-help') === target.getAttribute('data-ss-help')) {
                        var action = owner.querySelector('.ss-metric-battle-link');
                        if (action && action.getAttribute('data-ss-help') === target.getAttribute('data-ss-help')) { target = action; }
                        owner.removeAttribute('title'); break;
                    }
                    owner = owner.parentNode;
                }
                // The panel owns this hint's timing, rather than an additional
                // browser/client title tooltip with a separate late delay.
                target.removeAttribute('title');
                return target;
            }
            target = target.parentNode;
        }
        return null;
    }
    function showHelp(target) {
        if (!target || !root.contains(target) || state.destroyed || state.dragging || state.resize || state.dialog) { hideHelp(); return; }
        if (target === helpTarget) { return; }
        hideHelp();
        helpTarget = target;
        target.setAttribute('aria-describedby', helpTooltip.id);
        target.setAttribute('aria-expanded', 'true');
        helpTooltip.textContent = target.getAttribute('data-ss-help');
        helpTooltip.style.display = 'block';
        var bounds = root.getBoundingClientRect(), anchor = target.getBoundingClientRect();
        var scale = state.nativeScale, inset = 10 * scale, gap = 12 * scale;
        // Bound the positioning container, then let the visible box take the
        // width of its text. This does not need a fresh Gameface measurement.
        var anchorTop = Math.max(inset, Math.min(anchor.top - bounds.top, bounds.height - inset));
        var anchorBottom = Math.max(inset, Math.min(anchor.bottom - bounds.top, bounds.height - inset));
        var below = bounds.height - anchorBottom - gap - inset, above = anchorTop - gap - inset;
        var rightEdge = bounds.width - inset;
        var anchorLeft = Math.max(inset, Math.min(anchor.left - bounds.left, rightEdge));
        var anchorRight = Math.max(inset, Math.min(anchor.right - bounds.left, rightEdge));
        var roomRight = rightEdge - anchorLeft, roomLeft = anchorRight - inset;
        var rightAligned = roomRight < 320 * scale && roomLeft > roomRight;
        var width = Math.max(1, Math.min(320 * scale, rightAligned ? roomLeft : roomRight));
        helpTooltipAnchor.style.width = width + 'px';
        helpTooltipAnchor.style.left = (rightAligned ? anchorRight - width : anchorLeft) + 'px';
        helpTooltipAnchor.style.alignItems = rightAligned ? 'flex-end' : 'flex-start';
        helpTooltip.style.maxHeight = Math.max(1, Math.max(above, below)) + 'px';
        helpTooltipAnchor.style.top = below >= above ? anchorBottom + gap + 'px' : 'auto';
        helpTooltipAnchor.style.bottom = below >= above ? 'auto' : bounds.height - anchorTop + gap + 'px';
    }
    function waitForHelp(event) {
        var target = helpAncestor(event.target);
        if (!target || state.dragging || state.resize || state.dialog) { hideHelp(); return; }
        if (target === helpTarget) { return; }
        if (target === helpPending) { return; }
        hideHelp();
        helpPending = target;
        helpPointer = {x:event.clientX, y:event.clientY};
        helpTimer = window.setTimeout(function () {
            helpTimer = null;
            if (helpPending === target) { showHelp(target); }
        }, 500);
    }
    function focusHelp(event) { showHelp(helpAncestor(event.target)); }
    function pressHelp(event) {
        // A pointer click must not leave the icon keyboard-focused after the
        // tooltip closes. Keyboard focus retains its normal accessible help.
        var target = helpAncestor(event.target);
        if (target && /(^|\s)ss-info-button(\s|$)/.test(target.className) &&
                (event.button === undefined || event.button === 0)) { event.preventDefault(); }
    }
    function clickHelp(event) {
        var target = helpAncestor(event.target);
        if (target && /(^|\s)ss-info-button(\s|$)/.test(target.className)) {
            event.preventDefault();
            var wasOpen = target === helpTarget;
            if (event.detail > 0 && document.activeElement === target && typeof target.blur === 'function') { target.blur(); }
            if (wasOpen) { hideHelp(); } else { showHelp(target); }
        }
        else { hideHelp(); }
    }
    function leaveHelp(event) {
        var target = helpAncestor(event.relatedTarget);
        if (!target || (target !== helpTarget && target !== helpPending)) { hideHelp(); }
    }
    root.addEventListener('mouseover', waitForHelp);
    root.addEventListener('mousemove', waitForHelp);
    root.addEventListener('mouseout', leaveHelp);
    root.addEventListener('focusin', focusHelp);
    root.addEventListener('focusout', leaveHelp);
    root.addEventListener('mousedown', pressHelp);
    root.addEventListener('click', clickHelp);
    nodes.scroll.addEventListener('scroll', hideHelp);
    window.addEventListener('blur', hideHelp);
    window.addEventListener('resize', hideHelp);
    function hasNumber(value) { return typeof value === 'number' && isFinite(value); }
    function integer(value) { return hasNumber(value) ? String(Math.round(value)) : t('format.missing'); }
    function number(value) {
        if (!hasNumber(value)) { return t('format.missing'); }
        return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, function () { return t('format.thousands'); });
    }
    function signed(value) {
        if (!hasNumber(value)) { return t('format.missing'); }
        return value > 0 ? '+' + number(value) : (value < 0 ? '-' + number(-value) : '0');
    }
    function cost(value) {
        if (!hasNumber(value)) { return t('format.missing'); }
        return value === 0 ? '0' : '-' + number(Math.abs(value));
    }
    function rate(value) { return hasNumber(value) ? value.toFixed(1).replace('.', t('format.decimal')) + '%' : t('format.missing'); }
    function pad(value) { return value < 10 ? '0' + value : String(value); }
    function date(value, shortDate) {
        if (!hasNumber(value)) { return t('format.missing'); }
        var d = new Date(value * 1000);
        if (!isFinite(d.getTime())) { return t('format.missing'); }
        if (state.payload && state.payload.localization && state.payload.localization.date_settings) {
            var formatted = customDateText(value), year = String(d.getFullYear());
            if (shortDate) { formatted = formatted.replace(new RegExp('(^' + year + '[./-]|[./-]' + year + '(?= ))'), ''); }
            return formatted;
        }
        return shortDate ? t('format.date.short', [pad(d.getDate()), pad(d.getMonth() + 1), pad(d.getHours()), pad(d.getMinutes())]) :
            t('format.date', [pad(d.getDate()), pad(d.getMonth() + 1), d.getFullYear(), pad(d.getHours()), pad(d.getMinutes())]);
    }
    function unwrap(value) {
        if (value && typeof value === 'object' && value.value !== undefined) { return value.value; }
        return value;
    }
    function appearanceFailure() {
        if (state.diagnostics.appearance) { return; }
        state.diagnostics.appearance = true;
        try {
            if (window.console && typeof window.console.warn === 'function') {
                window.console.warn('GRZ Session Stats: appearance bridge unavailable; using stylesheet defaults.');
            }
        } catch (ignored) { /* A cosmetic failure must not interrupt statistics. */ }
    }
    function clearAppearance() {
        try {
            if (state.appearanceNode && state.appearanceNode.parentNode) {
                state.appearanceNode.parentNode.removeChild(state.appearanceNode);
            }
        } catch (error) {
            try { state.appearanceNode.textContent = ''; } catch (ignored) { /* Native DOM may be gone. */ }
            appearanceFailure();
        }
        state.appearanceNode = null;
        state.appearanceCSS = '';
    }
    function windowDefaults() {
        return {background_transparency:0, maximized:false, restored_width:700, restored_height:620};
    }
    function copyWindowSettings(value) {
        var result = windowDefaults();
        if (!value || typeof value !== 'object' || Array.isArray(value)) { return result; }
        Object.keys(result).forEach(function (key) {
            var item = unwrap(value[key]);
            if (key === 'maximized') { if (typeof item === 'boolean') { result[key] = item; } }
            else if (hasNumber(item) && Math.floor(item) === item &&
                    (key === 'background_transparency' ? item >= 0 && item <= 100 : item >= 1 && item <= 32768)) {
                result[key] = item;
            }
        });
        return result;
    }
    function mergeWindowSettings(base, changes) {
        var result = copyWindowSettings(base);
        Object.keys(changes).forEach(function (key) { result[key] = changes[key]; });
        return result;
    }
    function showWindowSettings(previous) {
        var prefs = state.windowPrefs || windowDefaults(), percent = prefs.background_transparency;
        if (nodes['window-background']) { nodes['window-background'].style.opacity = String(1 - percent / 100); }
        if (nodes['background-transparency']) {
            nodes['background-transparency'].setAttribute('aria-valuenow', String(percent));
            nodes['background-transparency'].setAttribute('aria-valuetext', String(percent) + '%');
        }
        if (nodes['background-transparency-thumb']) { nodes['background-transparency-thumb'].style.left = percent + '%'; }
        if (nodes['background-transparency-value']) { nodes['background-transparency-value'].textContent = percent + '%'; }
        if (nodes.maximize) {
            var key = prefs.maximized ? 'window.restore' : 'window.maximize';
            nodes.maximize.setAttribute('aria-pressed', String(prefs.maximized));
            nodes.maximize.setAttribute('aria-label', t(key));
            nodes.maximize.setAttribute('title', t(key));
            nodes.maximize.setAttribute('data-i18n-aria', key);
            nodes.maximize.setAttribute('data-i18n-title', key);
        }
        if (prefs.maximized) { root.classList.add('ss-window-maximized'); }
        else { root.classList.remove('ss-window-maximized'); }
        if (previous && !prefs.maximized && (previous.maximized ||
                previous.restored_width !== prefs.restored_width || previous.restored_height !== prefs.restored_height)) {
            if (!state.resize) {
                // Keep the requested size when a smaller viewport temporarily
                // clamps the surface. A later viewport expansion can restore it.
                state.logicalSize = {width:prefs.restored_width, height:prefs.restored_height};
                queueResize();
            }
        }
    }
    function cancelWindowCommit() {
        state.windowTimerToken += 1;
        var timer = state.windowTimer;
        state.windowTimer = null;
        if (timer !== null) {
            try { window.clearTimeout(timer); } catch (error) { /* The generation guard retires stale callbacks. */ }
        }
    }
    function retireWindowPending() {
        var pending = state.windowPending;
        state.windowPending = null;
        if (pending) { cancelUITimer(pending.timer); }
    }
    function resetWindowSettings() {
        cancelWindowCommit();
        finishBackgroundDrag(null, false);
        retireWindowPending();
        state.windowChanges = {};
        state.windowSaved = null;
        state.windowPrefs = null;
        state.windowStatusBeforeError = null;
    }
    function windowSaveFailed() {
        var previous = state.windowPrefs;
        retireWindowPending();
        // Roll back the rejected write, preserving newer unsent user changes.
        state.windowPrefs = mergeWindowSettings(state.windowSaved, state.windowChanges);
        showWindowSettings(previous);
        var error = t('window.save_error');
        if (state.actionError !== error) {
            state.windowStatusBeforeError = {error:state.actionError, text:nodes.status.textContent};
        }
        setActionError(error);
        queueResize();
        if (Object.keys(state.windowChanges).length && !state.backgroundDrag && state.windowTimer === null) {
            scheduleWindowCommit(0);
        }
    }
    function commitWindowSettings() {
        cancelWindowCommit();
        if (state.destroyed || state.windowPending || !Object.keys(state.windowChanges).length) { return; }
        if (!state.bound) {
            state.windowSaved = copyWindowSettings(state.windowPrefs);
            state.windowChanges = {};
            return;
        }
        var account = state.payload && state.payload.account_key;
        if (!account) {
            state.windowChanges = {};
            windowSaveFailed();
            return;
        }
        var changes = state.windowChanges;
        state.windowChanges = {};
        var request = 'window-' + Date.now().toString(36) + '-' + (++state.windowSequence);
        var pending = {id:request, changes:changes, timer:null};
        state.windowPending = pending;
        pending.timer = window.setTimeout(function () {
            if (state.destroyed || state.windowPending !== pending) { return; }
            windowSaveFailed();
            // Read the model even if the original lightweight reply was lost.
            invoke('viewport');
        }, 10000);
        var args = {account_key:account, request_id:request};
        Object.keys(changes).forEach(function (key) { args[key] = changes[key]; });
        if (!invoke('window_settings', args) && state.windowPending === pending) { windowSaveFailed(); }
    }
    function scheduleWindowCommit(delay) {
        cancelWindowCommit();
        var token = state.windowTimerToken;
        state.windowTimer = window.setTimeout(function () {
            if (state.destroyed || token !== state.windowTimerToken) { return; }
            state.windowTimer = null;
            commitWindowSettings();
        }, delay);
    }
    function previewWindowSettings(changes, commit, sizeAlreadyApplied) {
        var previous = state.windowPrefs || windowDefaults();
        state.windowPrefs = mergeWindowSettings(previous, changes);
        Object.keys(changes).forEach(function (key) { state.windowChanges[key] = changes[key]; });
        showWindowSettings(sizeAlreadyApplied ? null : previous);
        if (!sizeAlreadyApplied) { queueResize(); }
        if (commit) { commitWindowSettings(); }
    }
    function applyWindowSettings(raw, acknowledgement) {
        var value = unwrap(raw), ack = unwrap(acknowledgement), previous = state.windowPrefs;
        if (!value || typeof value !== 'object' || Array.isArray(value)) {
            if (!state.windowPrefs) { state.windowSaved = windowDefaults(); state.windowPrefs = windowDefaults(); }
            showWindowSettings();
            return;
        }
        state.windowSaved = copyWindowSettings(value);
        var pending = state.windowPending;
        if (pending && ack && unwrap(ack.request_id) === pending.id) {
            if (unwrap(ack.saved) !== true) { windowSaveFailed(); return; }
            retireWindowPending();
            if (state.windowStatusBeforeError && state.actionError === t('window.save_error')) {
                setActionError(state.windowStatusBeforeError.error);
                setStatus(state.windowStatusBeforeError.text);
            }
            state.windowStatusBeforeError = null;
        }
        var changes = state.windowChanges;
        if (state.windowPending) {
            changes = {};
            Object.keys(state.windowPending.changes).forEach(function (key) { changes[key] = state.windowPending.changes[key]; });
            Object.keys(state.windowChanges).forEach(function (key) { changes[key] = state.windowChanges[key]; });
        }
        state.windowPrefs = Object.keys(changes).length ? mergeWindowSettings(state.windowSaved, changes) : copyWindowSettings(state.windowSaved);
        showWindowSettings(previous);
        if (pending && !state.windowPending && Object.keys(state.windowChanges).length && !state.backgroundDrag && state.windowTimer === null) {
            commitWindowSettings();
        }
    }
    function toggleMaximize() {
        if (state.destroyed || state.resize || state.dragging || state.dialog) { return; }
        var prefs = state.windowPrefs || windowDefaults(), changes = {maximized:!prefs.maximized};
        if (!prefs.maximized) {
            // The surface may be temporarily clamped by the viewport. Keep
            // its requested regular size so maximize cannot replace that preference.
            var size = state.logicalSize || resizePanelDimensions(root.getBoundingClientRect());
            changes.restored_width = Math.round(size.width);
            changes.restored_height = Math.round(size.height);
        }
        suspendResizePrefetch();
        retainBattleTargetAfterResize();
        previewWindowSettings(changes, true);
    }
    function backgroundPosition(event) {
        var track = nodes['background-transparency-track'];
        if (!track || !hasNumber(event.clientX)) { return; }
        var box = track.getBoundingClientRect();
        if (!(box.width > 1)) { return; }
        var value = Math.max(0, Math.min(100, Math.round((event.clientX - box.left) * 20 / box.width) * 5));
        previewWindowSettings({background_transparency:value}, false);
    }
    function beginBackgroundDrag(event) {
        if (event.button !== 0 || state.destroyed || state.resize || state.dragging || state.dialog ||
                state.backgroundDrag || state.scrollbarDrag) { return; }
        consumeResizeInput(event);
        cancelWindowCommit();
        var slider = nodes['background-transparency'];
        state.backgroundDrag = {pointer:event.pointerId};
        focusControl(slider);
        if (event.pointerId !== undefined && slider && typeof slider.setPointerCapture === 'function') {
            try { slider.setPointerCapture(event.pointerId); } catch (error) { /* Document listeners retain the gesture. */ }
        }
        backgroundPosition(event);
    }
    function pointerUp(event) {
        return event && (event.type === 'mouseup' || event.type === 'pointerup');
    }
    function otherButtonReleased(event) {
        return pointerUp(event) && hasNumber(event.button) && event.button !== 0;
    }
    function matchesDragPointer(drag, event) {
        // Pointer events and their compatibility mouse events are delivered
        // together. Only the stream that started a gesture can move or release it.
        return !event || event.type === 'blur' || drag.pointer === event.pointerId;
    }
    function primaryButtonMissing(event) {
        return (event.type === 'mousemove' || event.type === 'pointermove') &&
            hasNumber(event.buttons) && !(event.buttons & 1);
    }
    function moveBackgroundDrag(event) {
        var drag = state.backgroundDrag;
        if (!drag || !matchesDragPointer(drag, event)) { return; }
        if (primaryButtonMissing(event)) { finishBackgroundDrag(); return; }
        consumeResizeInput(event);
        backgroundPosition(event);
    }
    function finishBackgroundDrag(event, commit) {
        var drag = state.backgroundDrag;
        if (!drag || !matchesDragPointer(drag, event) || otherButtonReleased(event)) { return; }
        if (pointerUp(event)) { moveBackgroundDrag(event); }
        state.backgroundDrag = null;
        var slider = nodes['background-transparency'];
        if (drag.pointer !== undefined && slider && typeof slider.releasePointerCapture === 'function') {
            try { slider.releasePointerCapture(drag.pointer); } catch (error) { /* A release may already have retired capture. */ }
        }
        if (commit !== false && !state.destroyed) { commitWindowSettings(); }
    }
    function backgroundKey(event) {
        var key = event.key || ({37:'ArrowLeft',38:'ArrowUp',39:'ArrowRight',40:'ArrowDown',33:'PageUp',34:'PageDown',36:'Home',35:'End'})[event.keyCode];
        var value = (state.windowPrefs || windowDefaults()).background_transparency, step = event.shiftKey ? 10 : 5, change = 0;
        if (key === 'Home') { value = 0; }
        else if (key === 'End') { value = 100; }
        else if (key === 'ArrowLeft' || key === 'ArrowDown') { change = -step; }
        else if (key === 'ArrowRight' || key === 'ArrowUp') { change = step; }
        else if (key === 'PageDown') { change = -10; }
        else if (key === 'PageUp') { change = 10; }
        else { return; }
        // Legacy arbitrary percentages stay readable until an interaction;
        // every new user value lands on a five-percent tick.
        if (change) { value = (change > 0 ? Math.floor(value / 5) : Math.ceil(value / 5)) * 5 + change; }
        consumeResizeInput(event);
        previewWindowSettings({background_transparency:Math.max(0, Math.min(100, value))}, false);
        scheduleWindowCommit(200);
    }
    if (nodes.maximize) { nodes.maximize.onclick = toggleMaximize; }
    if (nodes['background-transparency']) {
        var sliderEvents = typeof window.PointerEvent === 'function';
        nodes['background-transparency'].addEventListener(sliderEvents ? 'pointerdown' : 'mousedown', beginBackgroundDrag);
        document.addEventListener(sliderEvents ? 'pointermove' : 'mousemove', moveBackgroundDrag);
        document.addEventListener(sliderEvents ? 'pointerup' : 'mouseup', finishBackgroundDrag);
        document.addEventListener('pointercancel', finishBackgroundDrag);
        nodes['background-transparency'].addEventListener('lostpointercapture', finishBackgroundDrag);
        nodes['background-transparency'].addEventListener('keydown', backgroundKey);
        window.addEventListener('blur', finishBackgroundDrag);
    }
    function applyAppearance(raw) {
        state.scrollSpeed = 1;
        state.cardWidths = {battles:500, vehicles:560, maps:560, tiers:520};
        state.wideCardWidths = {battles:720, vehicles:720, maps:720, tiers:720};
        try {
            var value = unwrap(raw);
            applyWindowSettings(value && value.window_settings, value && value.window_settings_result);
            if (value === undefined || value === null) { clearAppearance(); return; }
            if (typeof value !== 'object' || Array.isArray(value)) { throw new Error('appearance shape'); }
            var widths = unwrap(value.card_widths);
            if (widths && typeof widths === 'object' && !Array.isArray(widths)) {
                Object.keys(state.cardWidths).forEach(function (key) {
                    var width = unwrap(widths[key]);
                    if (hasNumber(width) && width >= 480 && width <= 900) { state.cardWidths[key] = width; }
                });
            }
            var wideWidths = unwrap(value.wide_card_widths);
            if (wideWidths && typeof wideWidths === 'object' && !Array.isArray(wideWidths)) {
                Object.keys(state.wideCardWidths).forEach(function (key) {
                    var width = unwrap(wideWidths[key]);
                    if (hasNumber(width) && width >= 480 && width <= 1200) { state.wideCardWidths[key] = width; }
                });
            }
            var speed = unwrap(value.scroll_speed);
            if (speed !== undefined && speed !== null) {
                if (hasNumber(speed) && speed >= 0.1 && speed <= 8) { state.scrollSpeed = speed; }
                else { appearanceFailure(); }
            }
            // Python accepts only the documented colour/number fields and
            // compiles these declarations. No user CSS or markup is evaluated.
            var css = unwrap(value.panel_css);
            if (css === undefined || css === null || css === '') { clearAppearance(); return; }
            // The compiled panel template exceeds 64 KiB; retain a bounded
            // allowance for supported colors/radii without rejecting native CSS.
            if (typeof css !== 'string' || css.length > 128 * 1024 || css.indexOf('\u0000') !== -1 || css.indexOf('<') !== -1) {
                throw new Error('appearance CSS shape');
            }
            if (css === state.appearanceCSS && state.appearanceNode && state.appearanceNode.parentNode) { return; }
            if (!state.appearanceNode || !state.appearanceNode.parentNode) {
                state.appearanceNode = document.createElement('style');
                state.appearanceNode.id = 'grz-session-stats-appearance';
                document.head.appendChild(state.appearanceNode);
            }
            state.appearanceNode.textContent = css;
            state.appearanceCSS = css;
        } catch (error) {
            clearAppearance();
            appearanceFailure();
        }
    }
    function series(value) {
        return value || { min: null, avg: null, max: null, sum: null, count: 0 };
    }
    function coverage(count, total) {
        return hasNumber(count) && count < total ? String(count) + '/' + String(total) : '';
    }
    function missingReceivedField(stats, data) {
        var received = stats && stats.battles;
        var count = data && hasNumber(data.count) ? Math.max(0, data.count) : 0;
        return hasNumber(received) && received > 0 && count < received;
    }
    function explainCoverage(node, count, total, label) {
        var text = t('coverage.value', [number(count), number(total)]);
        if (label) { text = label + ' ' + text; }
        node.setAttribute('aria-label', text);
        // Availability belongs in the existing section/card help. Only the
        // result headline and one partial-group badge show a visible ratio.
        help(node, text);
        return node;
    }
    function uniqueNotices(values) {
        var result = [], seen = {}, index, value, key;
        if (!Array.isArray(values)) { return result; }
        for (index = 0; index < values.length; index += 1) {
            value = values[index];
            if (typeof value !== 'string' || !value) { continue; }
            key = '$' + value;
            if (!Object.prototype.hasOwnProperty.call(seen, key)) {
                seen[key] = true;
                result.push(value);
            }
        }
        return result;
    }
    function informationalNotice(value) {
        return ['normalize.reserve', 'runtime.backlog', 'coverage.missing', 'coverage.partial',
            'coverage.legend', 'explain.wn8', 'explain.costs'].some(function (key) {
            return [t(key), english[key]].some(function (pattern) {
                var parts = pattern.split(/\{[0-9]\}/), position = 0, index;
                if (value.indexOf(parts[0]) !== 0) { return false; }
                position = parts[0].length;
                for (index = 1; index < parts.length; index += 1) {
                    position = value.indexOf(parts[index], position);
                    if (position < 0) { return false; }
                    position += parts[index].length;
                }
                return position === value.length;
            });
        });
    }
    function observedTotal(stats) {
        return hasNumber(stats.observed_battles) && stats.observed_battles >= (stats.battles || 0) ?
            stats.observed_battles : (stats.battles || 0);
    }
    function battleCount(stats) {
        var total = observedTotal(stats);
        return number(stats.battles) + (total > (stats.battles || 0) ? ' / ' + number(total) : '');
    }
    function selected(id, active) {
        var button = document.getElementById(id);
        button.className = button.className.replace(/\s*is-active/g, '') + (active ? ' is-active' : '');
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    function quantityClass(value) {
        return !hasNumber(value) ? ' ss-unknown' : (value > 0 ? ' ss-positive' : (value < 0 ? ' ss-negative' : ''));
    }
    function paintWN8Card(card, value) {
        var color = wn8Color(value), border = card.querySelector('.ss-wn8-card-border');
        if (!color) {
            if (border && border.parentNode) { border.parentNode.removeChild(border); }
            card.removeAttribute('data-wn8-border-value');
            return null;
        }
        if (!border) {
            border = append(card, element('span', 'ss-wn8-card-border'));
            border.setAttribute('aria-hidden', 'true');
        }
        var rgb = parseInt(color.slice(1, 3), 16) + ',' + parseInt(color.slice(3, 5), 16) + ',' +
            parseInt(color.slice(5, 7), 16);
        var borderColor = 'rgba(' + rgb + ',0.62)';
        border.style.borderColor = borderColor;
        // A bright close halo fades into two softer, centered shadows.
        border.style.boxShadow = '0 0 4rem rgba(' + rgb + ',0.78), ' +
            '0 0 12rem rgba(' + rgb + ',0.32), 0 0 20rem rgba(' + rgb + ',0.12)';
        card.setAttribute('data-wn8-border-value', String(Math.round(value)));
        return borderColor;
    }
    function headlineStat(parent, label, value, wn8, compact, rating) {
        var holder = append(parent, element('div', compact ? 'ss-group-kpi' : 'ss-kpi'));
        var name = append(holder, element('span', 'ss-kpi-label', label));
        var output = append(holder, element('strong', 'ss-kpi-value' + (wn8 ? ' ss-wn8' : ''), value));
        if (wn8) { paintWN8Caption(name, rating); paintWN8(output, rating); }
        return holder;
    }
    function headlineBattleCount(parent, stats) {
        // Battles sorting uses every recorded battle; received/recorded data
        // availability has its one separate badge beside the group name.
        var total = observedTotal(stats), holder = headlineStat(parent, t('metric.battles'), number(total), false, true);
        holder.className += ' ss-group-count';
        var label = t('metric.battles') + ': ' + number(total);
        if (coverage(stats.battles, total)) { label += '. ' + t('metric.confirmed') + ': ' +
            t('coverage.value', [number(stats.battles), number(total)]); }
        holder.setAttribute('aria-label', label);
        var value = holder.querySelector('.ss-kpi-value'), digits = number(total).length;
        if (digits > 6) { value.style.fontSize = (digits > 9 ? 10 : digits > 8 ? 12 : 14) + 'rem'; }
        return holder;
    }
    function measureRow(parent, label, data, wn8, total, metric, intrinsic) {
        var row = append(parent, element('div', 'ss-metric-row'));
        if (metric) { row.setAttribute('data-ss-metric', metric); }
        var name = append(row, element('div', 'ss-metric-name'));
        append(name, element('span', 'ss-cell-value', label));
        if (coverage(data.count, total)) { explainCoverage(row, data.count, total, label); }
        ['min', 'avg', 'max'].forEach(function (field) {
            var output = append(row, element('div', 'ss-metric-number', wn8 ? integer(data[field]) : number(data[field])));
            if (wn8) { paintWN8(output, data[field]); }
            if (intrinsic) {
                var text = output.querySelector('.ss-wn8-low-ink');
                if (text) { text.className += ' ss-table-text'; }
                else {
                    text = element('span', 'ss-table-text');
                    while (output.firstChild) { text.appendChild(output.firstChild); }
                    append(output, text);
                }
            }
        });
    }
    function battleMeasure(parent, label, value, wn8, metric) {
        var row = append(parent, element('div', 'ss-battle-measure'));
        if (metric) { row.setAttribute('data-ss-metric', metric); }
        var name = append(row, element('span', 'ss-battle-label', label));
        var output = append(row, element('strong', 'ss-battle-value' + (wn8 ? ' ss-wn8' : ''),
            wn8 ? integer(value) : number(value)));
        if (wn8) { paintWN8Caption(name, value); paintWN8(output, value); }
        var text = output.querySelector('.ss-wn8-low-ink');
        if (text) { text.className += ' ss-table-text'; }
        else {
            text = element('span', 'ss-table-text');
            while (output.firstChild) { text.appendChild(output.firstChild); }
            append(output, text);
        }
    }
    function summaryFinanceStatistic() {
        return ['sum', 'min', 'avg', 'max'].indexOf(state.summaryFinanceStatistic) >= 0 ? state.summaryFinanceStatistic : 'sum';
    }
    function summaryFinanceStatisticLabel(statistic) {
        return t('finance.statistic_' + (statistic === 'sum' ? 'all' : statistic));
    }
    function summaryFinanceSample(data, statistic) {
        var count = hasNumber(data.count) ? data.count : 0;
        if (statistic === 'sum') { return {value:data.value, count:count}; }
        var stats = data.item && data.item.stats || {}, currencies = stats.currency_series || {};
        var availability = baseCreditAvailability(stats, data.metric);
        if (availability && !availability.complete) { return {value:null, count:availability.count}; }
        var distribution = currencies[data.currency] && currencies[data.currency][data.field];
        if ((!distribution || !hasNumber(distribution.count)) && data.metric) { distribution = stats[data.metric]; }
        if (distribution && hasNumber(distribution.count)) {
            count = distribution.count;
            var value = count > 0 && hasNumber(distribution[statistic]) ? distribution[statistic] : null;
            if (statistic === 'avg' && count > 0 && !hasNumber(value) && hasNumber(distribution.sum)) {
                value = distribution.sum / count;
            }
            return {value:hasNumber(value) ? value : null, count:count};
        }
        // Older payloads expose currency sums/counts, but no per-battle extrema.
        return {value:statistic === 'avg' && count > 0 && hasNumber(data.value) ? data.value / count : null, count:count};
    }
    function renderSummaryFinanceCell(cell) {
        var data = cell._ssSummaryFinance;
        if (!data) { return; }
        var statistic = summaryFinanceStatistic(), sample = summaryFinanceSample(data, statistic);
        var figure = cell.querySelector('.ss-cell-value'), value = sample.value;
        if (statistic === 'avg' && hasNumber(value) && Math.abs(value) < 0.5) { value = 0; }
        figure.textContent = data.field === 'costs' ? cost(value) :
            (data.field === 'net' || data.field === 'net_base' ? signed(value) : number(value));
        cell.className = cell.className.replace(/\s+ss-(positive|negative|unknown)\b/g, '');
        if (data.field === 'net' || data.field === 'net_base') { cell.className += quantityClass(value); }
        else if (!hasNumber(value)) { cell.className += ' ss-unknown'; }
        cell.setAttribute('data-ss-finance-statistic', statistic);
        cell.setAttribute('data-ss-finance-count', String(sample.count));
        cell.setAttribute('data-ss-finance-total', String(data.total));
        if (statistic === 'sum') {
            figure.classList.remove('ss-hover-help');
            ['data-ss-help', 'aria-label', 'aria-controls', 'aria-expanded', 'aria-describedby', 'tabindex'].forEach(function (name) {
                figure.removeAttribute(name);
            });
        } else {
            var description = t('finance.statistic_help', [summaryFinanceStatisticLabel(statistic), number(sample.count), number(data.total)]);
            figure.classList.add('ss-hover-help');
            figure.setAttribute('data-ss-help', description); figure.setAttribute('aria-label', figure.textContent + ': ' + description);
            figure.setAttribute('aria-controls', helpTooltip.id); figure.setAttribute('aria-expanded', 'false');
            figure.setAttribute('tabindex', '0');
        }
    }
    function renderSummaryFinanceControl(title) {
        var holder = append(title, element('div', 'ss-select ss-summary-finance-statistic'));
        holder.id = 'ss-summary-finance-statistic';
        var choices = [['sum', 'finance.statistic_all'], ['min', 'finance.statistic_min'],
            ['avg', 'finance.statistic_avg'], ['max', 'finance.statistic_max']];
        var control = makeSelect('summary-finance-statistic', holder, choices, function (value) {
            if (state.destroyed || !nodes.summary.contains(holder)) { return; }
            state.summaryFinanceStatistic = value;
            hideHelp(); refresh();
            var economy = holder.closest ? holder.closest('.ss-economy') : null;
            if (!economy) { economy = nodes.summary.querySelector('.ss-economy'); }
            economy.setAttribute('data-ss-finance-statistic', summaryFinanceStatistic());
            Array.prototype.forEach.call(economy.querySelectorAll('[data-ss-finance-field]'), renderSummaryFinanceCell);
            layoutSummary();
        });
        function refresh() {
            var statistic = summaryFinanceStatistic(), label = t('finance.period') + ': ' + t('finance.statistic');
            holder.setAttribute('data-ss-finance-statistic', statistic);
            control.trigger.setAttribute('aria-label', label);
            control.trigger.setAttribute('title', t('finance.period') + ': ' + summaryFinanceStatisticLabel(statistic));
            control.trigger.setAttribute('aria-valuetext', summaryFinanceStatisticLabel(statistic));
            control.menu.setAttribute('aria-label', label);
            choices.forEach(function (choice, index) {
                var caption = t(choice[1]);
                control.options[index].querySelector('.ss-control-label').textContent = caption;
                control.options[index].setAttribute('aria-selected', String(choice[0] === statistic));
                if (choice[0] === statistic) { control.label.textContent = caption; }
            });
        }
        state.summaryFinanceControl = control;
        refresh();
    }
    function moneyCell(parent, data, field, total, metric, item, global, battle, label, currency) {
        var count = data[field + '_count'];
        var value = hasNumber(count) && count <= 0 ? null : data[field];
        var output = field === 'costs' ? cost(value) : (field === 'net' ? signed(value) : number(value));
        var cell = append(parent, element('div', 'ss-money-value' +
            (field === 'net' ? quantityClass(value) : (!hasNumber(value) ? ' ss-unknown' : ''))));
        var figure = append(cell, element('span', 'ss-cell-value', !global ? '' : output));
        if (!global) { append(figure, element('span', 'ss-table-text', output)); }
        if (coverage(data[field + '_count'], total)) {
            explainCoverage(cell, data[field + '_count'], total, label + ' ' + t('finance.' + field));
        }
        if (metric) {
            cell.setAttribute('data-ss-metric', metric);
            if (!battle) {
                cell.className += ' ss-credit-cell';
                var actions = append(cell, element('span', 'ss-credit-extreme-actions'));
                var availability = baseCreditAvailability(item && item.stats || {}, metric);
                if ((availability && !availability.complete) ||
                        (item && item.extrema_battles && item.extrema_battles[metric])) {
                    createMetricBattleLink(actions, item, metric, 'min', global, t('metric.min'));
                    createMetricBattleLink(actions, item, metric, 'max', global, t('metric.max'));
                }
                if (!actions.querySelector('.ss-metric-battle-link')) { cell.removeChild(actions); }
            }
        }
        if (global) {
            var summaryField = metric === 'credits_income_base' ? 'income_base' : metric === 'credits_net_base' ? 'net_base' : field;
            cell._ssSummaryFinance = {item:item, currency:currency || 'credits', field:summaryField,
                metric:metric, value:value, count:count, total:total};
            cell.setAttribute('data-ss-finance-currency', currency || 'credits');
            cell.setAttribute('data-ss-finance-field', summaryField);
            renderSummaryFinanceCell(cell);
        }
        return cell;
    }
    function moneyRow(parent, name, data, total, metrics, item, global, battle, currency) {
        data = data || {};
        var row = append(parent, element('div', 'ss-money-row'));
        append(row, element('div', 'ss-money-label', name));
        moneyCell(row, data, 'income', total, metrics && metrics.income, item, global, battle, name, currency);
        moneyCell(row, data, 'costs', total, metrics && metrics.costs, item, global, battle, name, currency);
        moneyCell(row, data, 'net', total, metrics && metrics.net, item, global, battle, name, currency);
    }
    function creditPair(parent, base, received, total, item, global, battle) {
        var pair = append(parent, element('div', 'ss-money-row ss-credit-pair'));
        var rows = [{key:'base', name:t('finance.credits_base'), data:base,
            income:'credits_income_base', net:'credits_net_base'},
            {key:'received', name:t('finance.credits_received'), data:received,
                income:'credits_income_received', net:'credits_net_received'}];
        var labels = append(pair, element('div', 'ss-credit-label-column'));
        rows.forEach(function (row) {
            var label = append(labels, element('div', 'ss-money-label ss-credit-row-label'));
            append(label, element('span', 'ss-credit-label-text', row.name));
            label.setAttribute('data-ss-credit-row', row.key);
        });
        var incomes = append(pair, element('div', 'ss-credit-column ss-credit-income-column'));
        rows.forEach(function (row) {
            var cell = moneyCell(incomes, row.data, 'income', total, row.income, item, global, battle, row.name);
            cell.setAttribute('data-ss-credit-row', row.key);
            var label = element('span', 'ss-credit-inline-label', row.name);
            label.setAttribute('aria-hidden', 'true');
            cell.insertBefore(label, cell.firstChild);
        });
        var costs = moneyCell(pair, received, 'costs', total, 'credits_costs', item, global, battle, t('finance.credits'));
        costs.className += ' ss-credit-shared-cost';
        if (!costs.getAttribute('aria-label')) { costs.setAttribute('aria-label', t('finance.credits') + ' ' + t('finance.costs')); }
        var nets = append(pair, element('div', 'ss-credit-column ss-credit-net-column'));
        rows.forEach(function (row) {
            var cell = moneyCell(nets, row.data, 'net', total, row.net, item, global, battle, row.name);
            cell.setAttribute('data-ss-credit-row', row.key);
        });
        return pair;
    }
    function assignFinanceBudget(economy, width, numberWidth, paired) {
        economy.classList[paired ? 'add' : 'remove']('ss-finance-inset');
        if (!width) {
            economy.removeAttribute('data-ss-finance-content-width');
            economy.removeAttribute('data-ss-finance-number-width');
            return;
        }
        // The paired tables paint an 8rem gutter and a 1rem divider. The
        // engine can omit both from its computed-style report during layout.
        economy.setAttribute('data-ss-finance-content-width', String(Math.max(1, width - (paired ? 9 : 0))));
        economy.setAttribute('data-ss-finance-number-width', String(numberWidth));
    }
    function layoutCreditPairs(owner) {
        var scale = state.nativeScale || 1, measurements = [];
        Array.prototype.forEach.call(owner.querySelectorAll('.ss-economy'), function (economy) {
            var assigned = Number(economy.getAttribute('data-ss-finance-content-width')) || 0;
            var head = economy.querySelector('.ss-money-head');
            var width = assigned || (head && head.getBoundingClientRect().width / scale);
            var numberWidth = Number(economy.getAttribute('data-ss-finance-number-width')) || 0;
            var battle = economy.parentNode.classList.contains('ss-battle-details');
            if (width > 0) { measurements.push({node:economy, width:width, assigned:assigned > 0, numberWidth:numberWidth,
                battle:battle, compact:(battle && width <= 300) ||
                    (numberWidth > 0 ? width - numberWidth * 3 < 64 : width <= 300)}); }
        });
        measurements.forEach(function (measurement) {
            var active = measurement.node.classList.contains('ss-credit-compact');
            if (active !== measurement.compact) {
                measurement.node.classList[measurement.compact ? 'add' : 'remove']('ss-credit-compact');
            }
            var captionWidth = measurement.numberWidth > 0 && !measurement.compact ?
                measurement.width - measurement.numberWidth * 3 : 0;
            if (measurement.battle && !measurement.compact) {
                captionWidth = Math.min(captionWidth, measurement.width *
                    (measurement.node.classList.contains('ss-long-finance') ? 0.245 : 0.35));
            }
            if (measurement.assigned && !measurement.compact) {
                // Captions may ellipsize; spare room also belongs to figures.
                captionWidth = Math.min(captionWidth, Math.max(64, measurement.width * 0.35));
            }
            var numericWidth = measurement.assigned ? (measurement.width - captionWidth) / 3 : measurement.numberWidth;
            function setColumn(cell, width) {
                var value = measurement.assigned ? width + 'rem' : '';
                cell.style.width = value;
                cell.style.flex = measurement.assigned ? '0 0 ' + value : '';
            }
            var pair = measurement.node.querySelector('.ss-credit-pair');
            var labels = pair.querySelector('.ss-credit-label-column');
            setColumn(labels, captionWidth);
            Array.prototype.forEach.call(pair.children, function (column) {
                if (column.classList.contains('ss-credit-column') || column.classList.contains('ss-credit-shared-cost')) {
                    setColumn(column, numericWidth);
                }
            });
            // Gameface can return stale geometry after changing a flex lane.
            // Keep every lane inside the assigned budget and visit direct rows;
            // no compound selector or same-pass remeasurement owns these widths.
            Array.prototype.forEach.call(measurement.node.children, function (row) {
                if (!row.classList.contains('ss-money-head') &&
                        (!row.classList.contains('ss-money-row') || row.classList.contains('ss-credit-pair'))) { return; }
                Array.prototype.forEach.call(row.children, function (cell, index) {
                    setColumn(cell, index ? numericWidth : measurement.compact ? measurement.width : captionWidth);
                });
            });
        });
        // Flex columns share the two natural row heights. Measure their real
        // contents, not a previously stretched cell or an empty action lane.
        var rows = [];
        measurements.forEach(function (measurement) {
            var pair = measurement.node.querySelector('.ss-credit-pair');
            ['base', 'received'].forEach(function (key) {
                var cells = [], captionHeight = 0, height = 0;
                Array.prototype.forEach.call(pair.querySelectorAll('[data-ss-credit-row="' + key + '"]'), function (cell) {
                    if (!(cell.getBoundingClientRect().width > 0)) { return; }
                    var style = window.getComputedStyle(cell), content = 0, caption = 0, amount = null;
                    Array.prototype.forEach.call(cell.children, function (child) {
                        var box = child.getBoundingClientRect();
                        if (!(box.width > 0) || !(box.height > 0)) { return; }
                        var childStyle = window.getComputedStyle(child);
                        var childHeight = box.height + (parseFloat(childStyle.marginTop) || 0) + (parseFloat(childStyle.marginBottom) || 0);
                        if (child.classList.contains('ss-cell-value')) {
                            amount = child;
                            // A prior alignment margin is not intrinsic content.
                            if (child.style.marginTop) { childHeight -= parseFloat(childStyle.marginTop) || 0; }
                        }
                        if (child.classList.contains('ss-credit-inline-label')) { caption = childHeight; }
                        content += childHeight;
                    });
                    var naturalHeight = content + (parseFloat(style.paddingTop) || 0) +
                        (parseFloat(style.paddingBottom) || 0) + (parseFloat(style.borderTopWidth) || 0) +
                        (parseFloat(style.borderBottomWidth) || 0);
                    captionHeight = Math.max(captionHeight, caption);
                    cells.push({node:cell, amount:amount, caption:caption, height:naturalHeight});
                });
                cells.forEach(function (cell) {
                    cell.offset = cell.amount ? captionHeight - cell.caption : 0;
                    height = Math.max(height, cell.height + cell.offset);
                });
                rows.push({cells:cells, height:Math.ceil(height / scale) + 'rem'});
            });
        });
        rows.forEach(function (row) {
            row.cells.forEach(function (cell) {
                if (cell.node.style.height !== row.height) { cell.node.style.height = row.height; }
                var offset = cell.offset / scale + 'rem';
                if (cell.amount && cell.amount.style.marginTop !== offset) { cell.amount.style.marginTop = offset; }
            });
        });
    }
    function freeXP(parent, stats) {
        var free = append(parent, element('div', 'ss-free-xp'));
        var caption = t('xp.free'), amount = number(series(stats.free_xp).sum);
        append(free, element('span', '', caption));
        append(free, element('strong', '', amount));
        free._ssAmountWidth = Math.max(26, amount.length * 7 + 4) + 'rem';
        var count = series(stats.free_xp).count, total = observedTotal(stats);
        if (coverage(count, total)) { explainCoverage(free, count, total, t('xp.free')); }
    }
    function totalXP(parent, stats, metric) {
        var data = series(stats[metric]);
        var total = observedTotal(stats), value = data.count > 0 ? data.sum : null;
        var labels = {xp_base:'xp.base_total', xp_received:'xp.received_total', free_xp:'xp.free'};
        var label = append(parent.querySelector('.ss-summary-xp-head'), element('span', 'ss-xp-total-label'));
        append(label, element('span', 'ss-xp-total-caption', t(labels[metric])));
        label.id = 'ss-total-' + metric + '-label';
        label.setAttribute('data-xp-metric', metric); label.setAttribute('role', 'columnheader');
        var holder = append(parent.querySelector('.ss-summary-xp-values'), element('div', 'ss-free-xp ss-summary-xp-total'));
        holder.setAttribute('data-xp-metric', metric); holder.setAttribute('role', 'cell');
        holder.setAttribute('aria-labelledby', label.id);
        var amount = append(holder, element('div', 'ss-xp-total-amount'));
        append(amount, element('strong', 'ss-xp-total-value' + (!hasNumber(value) ? ' ss-unknown' : ''), number(value)));
        var partial = coverage(data.count, total);
        // The headline already shows the result count. Keep metric-specific
        // availability in the existing help instead of repeating visible x/y.
        if (partial) { explainCoverage(amount, data.count, total, t(labels[metric])); }
    }
    function groupCoverage(parent, stats, battle) {
        var total = observedTotal(stats), count = stats.battles;
        if (!battle && coverage(count, total)) {
            var badge = append(parent, element('span', 'ss-group-coverage', number(count) + '/' + number(total)));
            explainCoverage(badge, count, total, t('metric.confirmed'));
        }
        var partial = coverage(stats.wn8_count, total);
        if (partial) {
            help(parent, battle ? t('coverage.wn8.battle') : t('coverage.wn8.period', [partial]));
        }
    }
    function baseCreditAvailability(stats, metric) {
        var field = metric === 'credits_income_base' ? 'income_base' : metric === 'credits_net_base' ? 'net_base' : '';
        if (!field) { return null; }
        var credits = (stats.currencies || {}).credits || {}, data = metricSeries(stats, metric);
        var count = hasNumber(credits[field + '_count']) ? credits[field + '_count'] :
            (hasNumber(data.count) ? data.count : 0);
        var total = hasNumber(stats.battles) ? stats.battles : observedTotal(stats);
        var value = credits[field];
        // Older snapshots blanked the amount while a battle was pending.
        // Their original base distribution still contains the received sum.
        if (!hasNumber(value) && (value === undefined || observedTotal(stats) > total) &&
                data.count === count) {
            value = data.sum;
        }
        var complete = count > 0 && count === total && hasNumber(value);
        return {count:count, total:total, complete:complete, value:complete ? value : null};
    }
    function compactStatsHelp(holder, stats, global, battle) {
        var total = observedTotal(stats);
        var count = t('help.stats.compact', [number(stats.battles || 0), number(total)]);
        var baseIncome = baseCreditAvailability(stats, 'credits_income_base');
        var baseNet = baseCreditAvailability(stats, 'credits_net_base');
        var incompleteBase = total > 0 && (!baseIncome.complete || !baseNet.complete);
        var base = t(incompleteBase ? 'help.credits.incomplete_brief' : 'help.credits.base_received');
        var common = [count];
        if (!battle) { common.push(t('explain.wn8')); }
        common.push(base);
        function assign(node, lines) {
            var owner = helpLocation(node).owner;
            owner._ssBriefHelp = lines.join('\n');
            help(node, owner._ssBriefHelp);
        }
        if (global) {
            if (nodes.summary._ssHelpButton && nodes.summary.contains(nodes.summary._ssHelpButton)) {
                assign(nodes.summary, common);
            }
            assign(holder.querySelector('.ss-performance'), [count, t('explain.wn8')]);
            var finance = [count, base], reserve = t('normalize.reserve');
            if (uniqueNotices((state.payload || {}).warnings).some(function (warning) {
                return warning === reserve || warning === english['normalize.reserve'];
            })) { finance.push(reserve); }
            assign(holder.querySelector('.ss-economy'), finance);
        } else { assign(holder, common); }
    }
    function details(parent, stats, global, battle, item) {
        stats = stats || {};
        var total = observedTotal(stats);
        var holder = append(parent, element('div', global ? 'ss-summary-details' :
            'ss-details' + (battle ? ' ss-battle-details' : '')));
        var performance = append(holder, element('div', 'ss-performance' + (battle ? ' ss-battle-performance' : '')));
        if (!global) { append(performance, element('h3', 'ss-detail-title', battle ? t('performance.battle') : t('performance.period'))); }
        var baseXP = series(stats.xp_base), receivedXP = series(stats.xp_received);
        if (battle) {
            /* Both recorded XP values stay visible. Missing coverage cannot
               turn an unavailable sum into a plausible zero. */
            battleMeasure(performance, t('xp.base'), baseXP.count === 1 ? baseXP.sum : null, false, 'xp_base');
            battleMeasure(performance, t('xp.received'), receivedXP.count === 1 ? receivedXP.sum : null, false, 'xp_received');
            battleMeasure(performance, t('metric.wn8'), stats.wn8_count === 1 ? stats.wn8 : null, true, 'battle_wn8');
        } else {
            var battleWN8 = series(stats.battle_wn8);
            var performanceValues = [baseXP.min, baseXP.avg, baseXP.max, receivedXP.min, receivedXP.avg, receivedXP.max,
                battleWN8.min, battleWN8.avg, battleWN8.max];
            if (performanceValues.some(function (value) {
                return hasNumber(value) && Math.abs(value) >= 100000;
            })) { performance.className += ' ss-long-metrics'; }
            if (performanceValues.some(function (value) {
                return hasNumber(value) && Math.abs(value) >= 10000000;
            })) {
                performance.className += ' ss-wide-metrics';
                if (global) { holder.className += ' ss-wide-performance'; }
            }
            var header = append(performance, element('div', 'ss-metric-head'));
            var countHeader = append(header, element('div', 'ss-metric-name' +
                (global ? ' ss-summary-table-heading' : ''), ''));
            if (global) {
                var performanceTitle = append(countHeader, element('h3', 'ss-detail-title ss-summary-table-title'));
                append(performanceTitle, element('span', 'ss-table-heading-text', t('performance.period')));
            }
            ['min', 'avg', 'max'].forEach(function (field) {
                var cell = append(header, element('div', 'ss-metric-number', global ? t('metric.' + field) : ''));
                if (!global) { append(cell, element('span', 'ss-table-text', t('metric.' + field))); }
            });
            measureRow(performance, t('xp.base'), baseXP, false, total, 'xp_base', !global);
            measureRow(performance, t('xp.received'), receivedXP, false, total, 'xp_received', !global);
            measureRow(performance, t('metric.battle_wn8'), battleWN8, true, total, 'battle_wn8', !global);
        }
        if (!battle) { help(performance, t('explain.wn8')); }
        var economy = append(holder, element('div', 'ss-economy'));
        if (!global) { append(economy, element('h3', 'ss-detail-title', battle ? t('finance.battle') : t('finance.period'))); }
        var currencies = stats.currencies || {}, credits = currencies.credits || {};
        // The base view changes earnings, not the actual expenses incurred.
        // Both earnings rows stay visible. Base totals remain unknown when
        // a received report lacks the corresponding base field.
        // Repair, ammunition and equipment are one shared settled expense.
        var baseIncome = baseCreditAvailability(stats, 'credits_income_base');
        var baseNet = baseCreditAvailability(stats, 'credits_net_base');
        var baseCredits = {income:baseIncome.value, net:baseNet.value, income_count:baseIncome.count, net_count:baseNet.count};
        var baseAvailable = baseIncome.count > 0 || baseNet.count > 0;
        var currencyRows = [{currency:'bonds', name:t('finance.bonds'), data:currencies.bonds || {}}];
        var gold = currencies.gold || {};
        if ((hasNumber(gold.income) && gold.income !== 0) ||
                (hasNumber(gold.costs) && gold.costs !== 0) ||
                (hasNumber(gold.net) && gold.net !== 0)) {
            currencyRows.push({currency:'gold', name:t('finance.gold'), data:gold});
        }
        if (!global && [{data:baseCredits}, {data:credits}].concat(currencyRows).some(function (currency) {
            return ['income', 'costs', 'net'].some(function (field) {
                return hasNumber(currency.data[field]) && Math.abs(currency.data[field]) >= 10000000;
            });
        })) { economy.className += ' ss-long-finance'; }
        var moneyHeader = append(economy, element('div', 'ss-money-head'));
        var currencyHeader = append(moneyHeader, element('div', 'ss-money-label' +
            (global ? ' ss-summary-table-heading' : ''), global ? '' : t('finance.currency')));
        if (global) {
            var financeTitle = append(currencyHeader, element('h3', 'ss-detail-title ss-summary-table-title'));
            renderSummaryFinanceControl(financeTitle);
            economy.setAttribute('data-ss-finance-statistic', summaryFinanceStatistic());
        }
        append(moneyHeader, element('div', 'ss-money-value', t('finance.income')));
        append(moneyHeader, element('div', 'ss-money-value ss-money-cost-heading', t('finance.costs')));
        append(moneyHeader, element('div', 'ss-money-value', t('finance.net')));
        creditPair(economy, baseCredits, credits, total, item, global, battle);
        currencyRows.forEach(function (currency) {
            moneyRow(economy, currency.name, currency.data, total, currency.metrics, item, global, battle, currency.currency);
        });
        help(economy, t('explain.costs'));
        help(economy, t('help.credits.base_received'));
        if (!baseAvailable) {
            help(economy, t('sort.credits_income_base') + ': ' + t('coverage.value', [0, number(total)]));
            help(economy, t('sort.credits_net_base') + ': ' + t('coverage.value', [0, number(total)]));
        }
        uniqueNotices((state.payload || {}).warnings).forEach(function (warning) {
            if (warning === t('normalize.reserve') || warning === english['normalize.reserve']) { help(economy, warning); }
        });
        compactStatsHelp(holder, stats, global, battle);
        if (global) {
            var financeInfo = economy.querySelector('.ss-info-button');
            if (financeInfo) { financeInfo.setAttribute('aria-label', t('help.info') + ': ' + t('finance.period')); }
        }
    }
    function layoutSummary() {
        var scale = state.nativeScale || 1, payload = state.payload || {}, viewport = payload.viewport || {};
        var preferred = state.logicalSize && state.logicalSize.width;
        if (!hasNumber(preferred) && payload.window_size) { preferred = payload.window_size[0]; }
        if (!hasNumber(preferred)) { preferred = 700; }
        var available = hasNumber(viewport.width) ? viewport.width : window.innerWidth;
        var width = Math.max(0, Math.min(preferred, (available - (state.bound ? 20 : 0)) / scale) - 34);
        nodes.summary.className = 'ss-summary' + (width < 1110 ? ' ss-summary-wrap' : '') +
            (width < 650 ? ' ss-summary-stacked' : '') + (width < 350 ? ' ss-narrow-summary' : '');
        layoutCreditPairs(nodes.summary);
    }
    function renderSummary(stats, scope) {
        if (state.openSelect && state.openSelect === state.summaryFinanceControl) { closeSelect(false); }
        clear(nodes.summary);
        clearHelp(nodes.summary);
        var layout = append(nodes.summary, element('div', 'ss-summary-layout ss-details'));
        var main = append(layout, element('div', 'ss-summary-main'));
        var headline = append(main, element('div', 'ss-headline'));
        var missing = observedTotal(stats) > (stats.battles || 0);
        headlineStat(headline, missing ? t('metric.confirmed') : t('metric.battles'), battleCount(stats), false, false);
        headlineStat(headline, missing ? t('metric.win_rate') + '*' : t('metric.win_rate'), rate(stats.win_rate), false, false);
        headlineStat(headline, t('metric.period_wn8'), integer(stats.wn8), true, false, stats.wn8);
        var outcomes = append(main, element('p', 'ss-outcomes'));
        append(outcomes, element('span', '', t('metric.wins') + ' '));
        append(outcomes, element('strong', '', number(stats.wins)));
        append(outcomes, element('span', '', '  ·  ' + t('metric.losses') + ' '));
        append(outcomes, element('strong', '', number(stats.losses)));
        append(outcomes, element('span', '', '  ·  ' + t('metric.draws') + ' '));
        append(outcomes, element('strong', '', number(stats.draws)));
        if (scope.pending > 0) {
            if (state.payload.recovery && state.scope !== 'instance') {
                append(outcomes, element('span', 'ss-recovery-summary', recoverySummary(stats)));
                help(nodes.summary, t('recovery.legend'));
            } else { append(outcomes, element('span', '', '  ·  ' + t('status.pending', [number(scope.pending)]))); }
        }
        if (missing) {
            help(nodes.summary, t('coverage.missing', [number(stats.battles), number(observedTotal(stats))]));
        } else if (stats.partial_results > 0) {
            help(nodes.summary, t('coverage.partial', [number(stats.partial_results)]));
        }
        var summaryMeta = append(main, element('div', 'ss-summary-meta'));
        var xpTotals = append(summaryMeta, element('div', 'ss-summary-xp-totals'));
        xpTotals.setAttribute('role', 'table'); xpTotals.setAttribute('aria-label', t('xp.group'));
        append(xpTotals, element('div', 'ss-summary-xp-head')).setAttribute('role', 'row');
        append(xpTotals, element('div', 'ss-summary-xp-values')).setAttribute('role', 'row');
        totalXP(xpTotals, stats, 'xp_base');
        totalXP(xpTotals, stats, 'xp_received');
        totalXP(xpTotals, stats, 'free_xp');
        var wn8Partial = coverage(stats.wn8_count, observedTotal(stats));
        if (wn8Partial) { help(nodes.summary, t('coverage.wn8.period', [wn8Partial])); }
        details(layout, stats, true, false, {stats:stats, extrema_battles:scope.extrema_battles});
        attachMetricBattleLinks(nodes.summary, {stats:stats, extrema_battles:scope.extrema_battles}, false, true);
        layoutSummary();
        if (missing) { help(nodes.summary, t('coverage.legend')); }
    }
    function tierText(tier) {
        return ['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][tier] || '';
    }
    function vehicleType(type) {
        if (typeof type !== 'string') { return ''; }
        if (type === 'AT-SPG') { type = 'AT_SPG'; }
        var labels = { lightTank:t('vehicle.lightTank'), mediumTank:t('vehicle.mediumTank'), heavyTank:t('vehicle.heavyTank'),
            AT_SPG:t('vehicle.AT_SPG'), SPG:t('vehicle.SPG') };
        return Object.prototype.hasOwnProperty.call(labels, type) ? labels[type] : '';
    }
    function vehicleBadgeSource(src, kind, key, elite) {
        if (typeof src !== 'string') { return null; }
        if (kind === 'vehicle_class' &&
                /^img:\/\/gui\/maps\/icons\/vehicleTypes\/24x24_metal\/(lightTank|mediumTank|heavyTank|AT-SPG|SPG)(_elite)?\.(png|dds)$/.test(src)) {
            var expected = (key === 'AT_SPG' ? 'AT-SPG' : key) + (elite === true ? '_elite' : '');
            return src.slice(src.lastIndexOf('/') + 1).replace(/\.(png|dds)$/, '') === expected ? src : null;
        }
        if (kind === 'vehicle_role' && typeof key === 'string' && /^role_[A-Za-z0-9_]{1,64}$/.test(key)) {
            var folder = key === 'role_SPG' ? '22x22/' : '24x24/';
            var base = 'img://gui/maps/icons/roleExp/roles/' + folder + key;
            if (src === base + '.png' || src === base + '.dds') { return src; }
        }
        return null;
    }
    function appendVehicleMetadata(parent, item, withTier) {
        var metadata = item.vehicle_meta || {}, kind = metadata['class'] || item.type;
        if (kind === 'AT-SPG') { kind = 'AT_SPG'; }
        var className = vehicleType(kind), classIcon = metadata.class_icon || {};
        var classSource = classIcon.kind === 'vehicle_class' && vehicleBadgeSource(classIcon.src, 'vehicle_class', kind, metadata.elite);
        var role = metadata.role || {};
        if (typeof role.key !== 'string' || !/^role_[A-Za-z0-9_]{1,64}$/.test(role.key)) { role = {}; }
        var roleIcon = role.icon || {};
        var roleSource = roleIcon.kind === 'vehicle_role' && vehicleBadgeSource(roleIcon.src, 'vehicle_role', role.key);
        // The native descriptor supplies identity and verified artwork. Its
        // cached paragraphs follow the game language, so tooltip text instead
        // follows the mod catalog and its English fallback after a UI change.
        var knownRole = ['role_HT_assault', 'role_HT_break', 'role_HT_universal', 'role_HT_support',
            'role_MT_assault', 'role_MT_universal', 'role_MT_sniper', 'role_MT_support',
            'role_ATSPG_assault', 'role_ATSPG_universal', 'role_ATSPG_sniper', 'role_ATSPG_support',
            'role_LT_universal', 'role_LT_scout', 'role_LT_support', 'role_SPG'].indexOf(role.key) >= 0;
        var rolePrefix = 'vehicle.role.' + role.key;
        var roleName = knownRole ? t(rolePrefix + '.name') : '';
        var description = knownRole ? t(rolePrefix + '.description') : '';
        var roleHelp = roleName + (description ? '\n' + description : '');
        var recordedTier = typeof item.tier === 'number' && isFinite(item.tier) &&
            item.tier >= 1 && item.tier <= 11 && Math.floor(item.tier) === item.tier ? item.tier : metadata.tier;
        var tier = withTier ? tierText(recordedTier) : '';
        if (!tier && !classSource && !roleSource) { return; }
        var row = append(parent, element('div', 'ss-group-subtitle ss-vehicle-meta'));
        var tierNode = tier ? append(row, element('span', 'ss-vehicle-tier', tier)) : null;
        function explain(node, caption, text) {
            node.className += ' ss-hover-help'; node.setAttribute('tabindex', '0');
            node.setAttribute('aria-label', caption); node.setAttribute('data-ss-help', text);
            node.setAttribute('aria-controls', helpTooltip.id); node.setAttribute('aria-expanded', 'false');
            node.removeAttribute('title');
        }
        if (classSource) {
            var badge = append(row, element('span', 'ss-vehicle-class-icon ss-vehicle-icon'));
            badge.style.backgroundImage = 'url("' + classSource + '")';
            badge.setAttribute('role', 'img'); badge.setAttribute('data-vehicle-class', kind);
            badge.setAttribute('data-vehicle-elite', metadata.elite === true ? 'true' : 'false');
            explain(badge, className, className + (!roleSource && roleHelp ? '\n' + roleHelp : ''));
        } else if (tierNode && className) {
            // An unavailable texture keeps its class accessible without a fake icon.
            explain(tierNode, className, className + (roleHelp ? '\n' + roleHelp : ''));
        }
        if (roleSource) {
            var roleBadge = append(row, element('span', 'ss-vehicle-role-icon ss-vehicle-icon'));
            roleBadge.style.backgroundImage = 'url("' + roleSource + '")';
            roleBadge.setAttribute('role', 'img'); roleBadge.setAttribute('data-vehicle-role', role.key);
            explain(roleBadge, roleName || className, roleHelp || className);
        }
        return row;
    }
    function battleOutcome(outcome) {
        var label = { win:t('outcome.win'), loss:t('outcome.loss'), draw:t('outcome.draw') }[outcome] || t('outcome.unknown');
        return label.toUpperCase();
    }
    function appendOutcome(parent, item, className) {
        var outcome = {win:'win', loss:'loss', draw:'draw'}[item.outcome] || 'unknown';
        var badge = append(parent, element('span', (className || 'ss-battle-outcome') + ' ss-outcome-' + outcome));
        var visual = item.outcome_visual, src = visual && visual.src;
        var name = {win:'Victory', loss:'Defeat', draw:'Draw'}[outcome];
        var base = name && 'img://gui/maps/icons/library/BgBattleResultIcon' + name + '-1';
        /* Only the verified WG artwork for this exact result; labels remain
           translated text and survive missing textures or rejected URLs. */
        if (visual && visual.kind === 'outcome' && base && (src === base + '.png' || src === base + '.dds')) {
            badge.className += ' ss-outcome-art';
            var art = append(badge, element('span', 'ss-outcome-image'));
            art.setAttribute('aria-hidden', 'true');
            // WG's notification backgrounds have intrinsic alpha (the PNG
            // peaks below 40%). Composite the unchanged texture in a finite
            // stack on an opaque frame; CSS opacity=1 alone cannot undo that
            // fade. Positioned layers do not change layout or accessibility.
            for (var layer = 0; layer < 12; layer += 1) {
                var paint = append(art, element('span', 'ss-outcome-image-layer'));
                paint.style.backgroundImage = 'url("' + src + '")';
            }
        }
        append(badge, element('span', 'ss-outcome-label', battleOutcome(item.outcome)));
    }
    function recoverySummary(stats) {
        var partial = Math.max(0, stats.partial_results || 0);
        return t('recovery.summary', [number(Math.max(0, (stats.battles || 0) - partial)),
            number(partial), number(stats.missing_results || 0), number((state.payload.recovery || {}).in_flight || 0)]);
    }
    function recoveryData(battle) {
        if (state.scope === 'instance') { return null; }
        var selected = state.payload.recovery && state.payload.recovery.selected;
        if (selected && String(selected.id) === String(battle.id)) { return selected; }
        if (battle.recovery && typeof battle.recovery === 'object') { return battle.recovery; }
        if (['win', 'loss', 'draw'].indexOf(battle.outcome) < 0) {
            return {report_state:'never_received', status:'queued', reason:'never_received'};
        }
        if (battle.stats && battle.stats.partial_results > 0) {
            return {report_state:'partial_report', status:'queued'};
        }
        return null;
    }
    function recoveryLabel(prefix, value, fallback) {
        if (prefix === 'recovery.status.' && value === 'partial_report') { value = 'partial'; }
        var key = prefix + value;
        return Object.prototype.hasOwnProperty.call(english, key) ? t(key) : t(fallback);
    }
    function recoveryHelp(recovery) {
        var lines = [recoveryLabel('recovery.report.', recovery.report_state, 'recovery.report.partial_report'),
            recoveryLabel('recovery.status.', recovery.status, 'recovery.status.queued')];
        if (recovery.reason && recovery.reason !== 'never_received' && recovery.reason !== 'complete') {
            var reason = {invalid_container:'malformed_structure', invalid_common:'malformed_structure',
                invalid_personal:'malformed_structure', invalid_avatar:'malformed_structure',
                account_missing:'account', wrong_account:'account', missing_vehicle:'vehicle',
                vehicle_mismatch:'vehicle', deferred_vehicle:'vehicle', unsupported_mode:'excluded', replay:'excluded',
                missing_arena_id:'arena', invalid_status:'malformed_structure'}[recovery.reason] || recovery.reason;
            lines.push(reason === 'timeout' ? t('recovery.status.not_returned') :
                recoveryLabel('recovery.reason.', reason, 'recovery.reason.malformed_structure'));
        }
        lines.push(t('recovery.details', [number(recovery.attempts || 0), date(recovery.last_attempt > 0 ? recovery.last_attempt : null, false),
            date(recovery.next_attempt > 0 ? recovery.next_attempt : null, false)]));
        var source = {native_cache:'observer', posted:'processed', postbattle:'processed', refresh:'processed', late_cache:'late'}[recovery.source] || recovery.source;
        if (['cache', 'event', 'observer', 'processed', 'late'].indexOf(source) >= 0) {
            lines.push(t('recovery.source', [recoveryLabel('recovery.source.', source, 'recovery.source.cache')]));
        }
        if ([-1, -2, -3, -4, -5, -6, -7, -8, -9, -10, -11, -12, -13, -14].indexOf(recovery.code) >= 0) {
            lines.push(t('recovery.code', [integer(recovery.code)]));
        }
        lines.push(t('recovery.limit'));
        return lines.join('\n');
    }
    function updateBattleRecovery(card, battle) {
        card._ssRecoveryBattle = battle;
        var recovery = recoveryData(battle), row = card.querySelector('.ss-recovery');
        if (!recovery || recovery.report_state === 'complete') {
            if (row && row.parentNode) {
                if ((helpTarget && row.contains(helpTarget)) || (helpPending && row.contains(helpPending))) { hideHelp(); }
                row.parentNode.removeChild(row);
            }
            return;
        }
        if (!row) {
            row = element('div', 'ss-recovery');
            card.insertBefore(row, card.querySelector('.ss-details'));
            var status = append(row, element('span', 'ss-recovery-status ss-group-subtitle ss-hover-help'));
            status.setAttribute('tabindex', '0');
            status.setAttribute('aria-controls', helpTooltip.id); status.setAttribute('aria-expanded', 'false');
            var retry = append(row, element('button', 'ss-control ss-button ss-recovery-retry'));
            retry.type = 'button';
            append(retry, element('span', 'ss-control-label', t('recovery.retry')));
            retry.onclick = function () {
                var current = card._ssRecoveryBattle, details = recoveryData(current), context = card._ssRecoveryContext;
                if (!sameContext(context) || !root.contains(card) || !details || details.retry_allowed !== true ||
                        details.report_state === 'complete' || details.status === 'in_flight' || retry.disabled) { return; }
                retry.disabled = true;
                if (!invoke('retry_result', {account_key:context.account_key, arena_id:current.id})) { retry.disabled = false; }
            };
        }
        card._ssRecoveryContext = viewContext();
        var label = row.querySelector('.ss-recovery-status'), button = row.querySelector('.ss-recovery-retry');
        var text = recoveryLabel('recovery.status.', recovery.status, 'recovery.status.queued');
        if (label.textContent !== text) { label.textContent = text; }
        var description = recoveryHelp(recovery);
        label.setAttribute('data-ss-help', description);
        label.setAttribute('aria-label', description);
        button.disabled = recovery.retry_allowed !== true || recovery.status === 'in_flight';
        row.setAttribute('data-report-state', recovery.report_state || 'partial_report');
        row.setAttribute('data-recovery-status', recovery.status || 'queued');
    }
    var defaultOrder = {metric:'off', statistic:'avg', direction:'desc', chronology:'newest'};
    var defaultTierOrder = {metric:'off', statistic:'avg', direction:'desc', chronology:'tier_desc'};
    var selectOptions = {
        language:[['auto','language.auto'],['en','language.en'],['pl','language.pl'],['ru','language.ru'],['fr','language.fr'],['de','language.de'],['es','language.es'],['uk','language.uk']],
        chronology:[['newest','sort.last_newest.description'],['last_asc','sort.last_oldest.description'],['first_desc','sort.first_newest.description'],['oldest','sort.first_oldest.description'],['tier_desc','sort.tier_desc'],['tier_asc','sort.tier_asc']],
        statistic:[['min','metric.min'],['avg','sort.avg'],['max','metric.max'],['sum','sort.sum','sort.sum.description']],
        metric:[['off','sort.off'],['xp_base','sort.xp_base'],['xp_received','sort.xp_received'],['credits_income_base','sort.credits_income_base.caption','sort.credits_income_base'],['credits_income_received','sort.credits_income_received.caption','sort.credits_income_received'],['credits_net_base','sort.credits_net_base.caption','sort.credits_net_base'],['credits_net_received','sort.credits_net_received.caption','sort.credits_net_received'],['credits_costs','sort.credits_costs'],['battle_wn8','metric.wn8'],['win_rate','sort.win_rate'],['battles','sort.battles']],
        direction:[['asc','sort.asc'],['desc','sort.desc']]
    };
    function orderKey(scope) {
        return String((state.payload || {}).account_key) + '/' + state.scope + '/' + String(scope.period_id || scope.started_at) + '/' + state.group;
    }
    function canonicalMetric(metric) {
        return metric === 'credits_gross' ? 'credits_income_received' :
            metric === 'credits_net' ? 'credits_net_received' : metric;
    }
    function creditMetric(metric) {
        return ['credits_income_base', 'credits_income_received', 'credits_net_base',
            'credits_net_received', 'credits_costs'].indexOf(canonicalMetric(metric)) >= 0;
    }
    function netCreditMetric(metric) {
        metric = canonicalMetric(metric);
        return metric === 'credits_net_base' || metric === 'credits_net_received';
    }
    function metricSeries(stats, metric) {
        metric = canonicalMetric(metric);
        // Old snapshots retain received income/net under their original keys.
        // Their absent base series stays unavailable rather than borrowing it.
        return stats[metric] || (metric === 'credits_income_received' ? stats.credits_gross :
            metric === 'credits_net_received' ? stats.credits_net : null) || {};
    }
    function getOrder(scope) {
        var options = state.orderIntent && state.orderIntent.group === state.group && sameContext(state.orderIntent.context) ?
            state.orderIntent.options : (state.nativeSession && scope.ordering && scope.ordering[state.group]) ||
            state.orders[orderKey(scope)] || (state.group === 'tiers' ? defaultTierOrder : defaultOrder);
        if (options.metric !== canonicalMetric(options.metric)) {
            options = {metric:canonicalMetric(options.metric), statistic:options.statistic,
                direction:options.direction, chronology:options.chronology};
        }
        // Retire legacy per-battle win-rate preferences even before the next
        // native snapshot; a single result has no useful percentage order.
        if (state.group === 'battles' && options.metric === 'win_rate') { return defaultOrder; }
        if (options.statistic === 'sum' && (state.group === 'battles' ||
                options.metric !== 'off' && !summableMetric(options.metric))) {
            return {metric:options.metric, statistic:'avg', direction:options.direction, chronology:options.chronology};
        }
        return options;
    }
    function summableMetric(metric) {
        return metric === 'xp_base' || metric === 'xp_received' || creditMetric(metric);
    }
    function orderMetricAvailable(group, metric) {
        return (metric !== 'battles' || group === 'vehicles' || group === 'maps') &&
            (metric !== 'win_rate' || group !== 'battles');
    }
    function orderStatisticApplicable(group, metric) {
        return group !== 'battles' && metric !== 'battles' && metric !== 'win_rate';
    }
    function orderStatisticAvailable(group, metric, statistic) {
        return orderStatisticApplicable(group, metric) && (statistic !== 'sum' || summableMetric(metric));
    }
    function orderCaption(field, value) {
        var choice = selectOptions[field].filter(function (item) { return item[0] === value; })[0];
        return choice ? t(choice[1]) : '';
    }
    function groupSortValue(item, options) {
        var stats = item.stats || {};
        if (options.metric === 'battles') { return hasNumber(stats.observed_battles) ? stats.observed_battles : stats.battles; }
        if (options.metric === 'win_rate') { return stats.win_rate; }
        if (options.statistic === 'sum') {
            var base = baseCreditAvailability(stats, options.metric);
            if (base) { return base.value; }
        }
        var data = metricSeries(stats, options.metric);
        if (!hasNumber(data.count) || data.count <= 0) { return null; }
        return data[options.statistic];
    }
    function ordered(items, options) {
        var copy = items.slice(0);
        copy.sort(function (a, b) {
            var left, right, metric = options.metric;
            if (metric !== 'off') {
                left = groupSortValue(a, options);
                right = groupSortValue(b, options);
                if (hasNumber(left) !== hasNumber(right)) { return hasNumber(left) ? -1 : 1; }
                if (hasNumber(left) && left !== right) { return options.direction === 'asc' ? left - right : right - left; }
            }
            if (metric === 'off' && state.group === 'tiers' && (options.chronology === 'tier_asc' || options.chronology === 'tier_desc')) {
                left = hasNumber(a.tier) && Math.floor(a.tier) === a.tier && a.tier >= 1 && a.tier <= 11 ? a.tier : null;
                right = hasNumber(b.tier) && Math.floor(b.tier) === b.tier && b.tier >= 1 && b.tier <= 11 ? b.tier : null;
                if ((left === null) !== (right === null)) { return left === null ? 1 : -1; }
                if (left !== right) { return options.chronology === 'tier_asc' ? left - right : right - left; }
            }
            var oldest = metric === 'off' && (options.chronology === 'oldest' || options.chronology === 'last_asc');
            var first = metric === 'off' && (options.chronology === 'oldest' || options.chronology === 'first_desc');
            left = first ? a.first_started_at : a.started_at;
            right = first ? b.first_started_at : b.started_at;
            // Individual battles have one timestamp; old previews may omit
            // the group's first timestamp and retain their former fallback.
            if (first && a.first_started_at === undefined) { left = a.started_at; }
            if (first && b.first_started_at === undefined) { right = b.started_at; }
            if (hasNumber(left) !== hasNumber(right)) { return hasNumber(left) ? -1 : 1; }
            if (hasNumber(left) && left !== right) { return oldest ? left - right : right - left; }
            left = String(a.id || ''), right = String(b.id || '');
            return left < right ? -1 : (left > right ? 1 : 0);
        });
        return copy;
    }
    function closeSelect(restoreFocus) {
        var control = state.openSelect;
        if (!control) { return; }
        control.menu.style.display = 'none';
        control.trigger.setAttribute('aria-expanded','false');
        if (control.input) { control.input.setAttribute('aria-expanded', 'false'); }
        state.openSelect = null;
        if (restoreFocus) { focusControl(control.trigger); }
    }
    function positionSelect() {
        var control = state.openSelect;
        if (!control || state.destroyed) { return; }
        var holder = control.holder, menu = control.menu, scale = state.nativeScale || 1;
        var inScroll = nodes.scroll.contains(holder);
        var panel = workspace && nodes[workspace.tab()];
        var scroller = inScroll ? nodes.scroll : panel && panel.contains(holder) ? panel : root;
        var bounds = scroller.getBoundingClientRect();
        var anchor = control.trigger.getBoundingClientRect(), origin = holder.getBoundingClientRect();
        var left = bounds.left + 4 * scale, right = bounds.right - (inScroll ? 20 : 4) * scale;
        var top = bounds.top + 4 * scale, bottom = bounds.bottom - 4 * scale;
        var filter = nodes['filter-panel'];
        if (inScroll && !filter.contains(holder)) {
            var separator = filter.getBoundingClientRect();
            if (filter.classList.contains('is-pinned')) { top = Math.max(top, separator.bottom + 4 * scale); }
            else if (separator.top > anchor.bottom) { bottom = Math.min(bottom, separator.top - 4 * scale); }
        }
        if (anchor.height > 0 && (anchor.bottom <= top || anchor.top >= bottom)) { closeSelect(false); return; }
        if (!(right > left && bottom > top)) { return; }
        var maxWidth = Math.min(260 * scale, right - left);
        var maxHeight = control.timeline ? Math.min(200 * scale, bottom - top) : bottom - top;
        menu.style.minWidth = Math.min(origin.width, maxWidth) + 'px';
        menu.style.maxWidth = maxWidth + 'px';
        menu.style.maxHeight = maxHeight + 'px';
        menu.style.right = 'auto';
        var rect = menu.getBoundingClientRect(), width = rect.width, height = rect.height;
        if (!(width > 0 && height > 0)) { return; }
        var x = control.alignRight ? origin.right - width : origin.left;
        var above = anchor.top - top, below = bottom - anchor.bottom;
        var y = height > below && (height <= above || above > below) ? anchor.top - height : anchor.bottom;
        // An overlapping list is preferable to clipped choices when neither side
        // fits. The original holder keeps ownership and applies the same scroll
        // and pinned-filter translation to the trigger and menu.
        menu.style.left = (Math.max(left, Math.min(x, right - width)) - origin.left) + 'px';
        menu.style.top = (Math.max(top, Math.min(y, bottom - height)) - origin.top) + 'px';
    }
    function focusSelectOption(control, option) {
        focusControl(option);
        var menu = control.menu, bounds = menu.getBoundingClientRect(), box = option.getBoundingClientRect();
        var viewportTop = bounds.top + (menu.clientTop || 0), viewportBottom = viewportTop + (menu.clientHeight || bounds.height);
        if (box.top < viewportTop) { menu.scrollTop -= viewportTop - box.top; }
        else if (box.bottom > viewportBottom) { menu.scrollTop += box.bottom - viewportBottom; }
    }
    function wheelSelect(control, event) {
        if (state.openSelect !== control) { return; }
        event.stopPropagation();
        if (event.cancelable === false) { return; }
        event.preventDefault();
        var vertical = event.deltaY, horizontal = event.deltaX || 0, scale = state.nativeScale || 1;
        if (!hasNumber(vertical) || event.shiftKey || Math.abs(vertical) <= Math.abs(horizontal)) { return; }
        var menu = control.menu, movement = vertical;
        if (event.deltaMode === 2) { movement = (state.bound ? -1 : 1) * vertical * menu.clientHeight; }
        else if (state.bound) { movement = (vertical < 0 ? 36 : -36) * scale; }
        else if (event.deltaMode === 1) { movement *= 18 * scale; }
        menu.scrollTop = Math.max(0, Math.min(menu.scrollHeight - menu.clientHeight, menu.scrollTop + movement));
    }
    function orderingUnavailable(scope, payload) {
        payload = payload || state.payload;
        return !scope || !!scope.loading || !!scope.load_error ||
            (state.scope !== 'instance' && (!!payload.loading || !!payload.load_error));
    }
    function clearOrderIntent() {
        var intent = state.orderIntent;
        state.orderIntent = null;
        if (intent) { cancelUITimer(intent.timer); }
    }
    function orderRequestId() {
        if (!state.orderClient) {
            state.orderClient = 'sort-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + '-';
        }
        return state.orderClient + (++state.orderSequence);
    }
    function orderReplySequence(meta) {
        var id = meta && meta.order_request_id;
        return typeof id === 'string' && id.indexOf(state.orderClient) === 0 ?
            Number(id.slice(state.orderClient.length)) : null;
    }
    function hasOlderOrderReply(snapshot) {
        if (!state.payload || state.payload.account_key !== snapshot.account_key) { return false; }
        var displayed = state.payload.scopes;
        return Object.keys(displayed).some(function (name) {
            var prior = displayed[name], next = snapshot.scopes[name];
            if (prior && next && earlierDataRevision(next.order_epoch, prior.order_epoch)) { return true; }
            // A new projection owner can legitimately have no known requests.
            if (!state.orderClient || !prior || !next || !prior.order_epoch || prior.order_epoch !== next.order_epoch ||
                    prior.period_id !== next.period_id || !prior.pagination || !next.pagination ||
                    next.loading || next.load_error) { return false; }
            return Object.keys(prior.pagination).some(function (group) {
                if (!next.pagination[group]) { return false; }
                var latest = orderReplySequence(prior.pagination[group]), received = orderReplySequence(next.pagination[group]);
                return latest !== null && (received === null || received < latest);
            });
        });
    }
    function changeOrder(field, value) {
        if (workspace && workspace.tab() === 'graphs') { workspace.changeGraphOrder(field, value); return; }
        if (state.destroyed || !state.payload || !state.payload.scopes) { return; }
        var scope = currentScope(), current = getOrder(scope);
        if (orderingUnavailable(scope) || (field === 'chronology' && current.metric !== 'off') ||
                (field === 'chronology' && state.group === 'battles' && (value === 'first_desc' || value === 'last_asc')) ||
                (field === 'chronology' && (value === 'tier_asc' || value === 'tier_desc') && state.group !== 'tiers') ||
                (field === 'statistic' && !orderStatisticAvailable(state.group, current.metric, value)) ||
                (field === 'metric' && !orderMetricAvailable(state.group, value)) ||
                !selectOptions[field] || !selectOptions[field].some(function (choice) { return choice[0] === value; })) { return; }
        cancelBattleNavigation();
        var options = {}, key;
        for (key in defaultOrder) { options[key] = current[key]; }
        options[field] = value;
        if (options.statistic === 'sum' && options.metric !== 'off' && !summableMetric(options.metric)) { options.statistic = 'avg'; }
        state.loadedCount = 40;
        if (state.nativeSession && scope.pagination) {
            var deferred = state.orderIntent && state.orderIntent.deferred;
            clearOrderIntent();
            state.actionError = null;
            var intent = {context:viewContext(), group:state.group, options:options, id:orderRequestId(),
                epoch:scope.order_epoch, timer:null, deferred:deferred};
            state.orderIntent = intent;
            intent.timer = window.setTimeout(function () {
                if (state.orderIntent !== intent) { return; }
                clearOrderIntent();
                if (!sameContext(intent.context) || state.group !== intent.group) { return; }
                if (intent.deferred) { update(intent.deferred); }
                renderSelects(currentScope());
                setActionError(t('error.action'));
            }, 10000);
            renderSelects(scope);
            options.scope = scopeName(); options.group = state.group;
            options.period_id = scope.period_id; options.account_key = state.payload.account_key; options.request_id = intent.id;
            if (intent.epoch) { options.order_epoch = intent.epoch; }
            if (!invoke('sort',options) && state.orderIntent === intent) { clearOrderIntent(); renderSelects(scope); }
        } else {
            if (options.metric !== 'off') { rememberedMetric(scope, options.metric); }
            state.orders[orderKey(scope)] = options;
            render();
        }
    }
    var selects = {};
    function rememberedMetric(scope, metric) {
        var values = state.lastSortMetrics || (state.lastSortMetrics = {}), key = orderKey(scope);
        if (metric && metric !== 'off') { values[key] = metric; }
        return values[key] && !(state.group === 'battles' && values[key] === 'win_rate') ? values[key] : 'xp_base';
    }
    function toggleMetricOrder() {
        if (state.destroyed || !state.payload || !state.wideFilters || orderingUnavailable(currentScope())) { return; }
        var scope = currentScope(), current = getOrder(scope);
        changeOrder('metric', current.metric === 'off' ? rememberedMetric(scope) : 'off');
    }
    function makeSelect(field, holder, choices, chooseValue) {
        holder = holder || document.getElementById(field === 'language' ? 'ss-language' : 'ss-sort-' + field);
        choices = choices || selectOptions[field];
        chooseValue = chooseValue || (field === 'language' ? changeLanguage : function (value) { changeOrder(field, value); });
        var trigger = append(holder,element('button','ss-control ss-button ss-select-trigger'));
        trigger.type = 'button'; trigger.setAttribute('tabindex','0'); trigger.setAttribute('role','combobox');
        trigger.setAttribute('aria-haspopup','listbox'); trigger.setAttribute('aria-expanded','false');
        trigger.setAttribute('aria-controls','ss-options-' + field);
        var label = append(trigger,element('span','ss-control-label'));
        append(trigger,element('span','ss-select-arrow')).setAttribute('aria-hidden','true');
        var menu = append(holder,element('div','ss-select-options'));
        menu.id = 'ss-options-' + field; menu.setAttribute('role','listbox'); menu.style.display = 'none';
        var control = {holder:holder,trigger:trigger,label:label,menu:menu,options:[],owner:null,
            alignRight:field === 'direction' || field === 'language', timeline:field.indexOf('timeline-') === 0};
        menu.addEventListener('wheel', function (event) { wheelSelect(control, event); });
        function available(option) { return option && option.style.display !== 'none' && !option.disabled && option.getAttribute('aria-disabled') !== 'true'; }
        function visibleOptions() { return control.options.filter(available); }
        function open(position) {
            if (state.destroyed || trigger.disabled || trigger.getAttribute('aria-disabled') === 'true') { return; }
            if (control.beforeOpen) { control.beforeOpen(); }
            closeDatePicker(false); closeSelect(false); menu.style.display = 'block'; trigger.setAttribute('aria-expanded','true');
            if (control.input) { control.input.setAttribute('aria-expanded','true'); }
            state.openSelect = control;
            menu.scrollTop = 0;
            positionSelect();
            if (state.openSelect !== control) { return; }
            if (typeof window.requestAnimationFrame === 'function') {
                window.requestAnimationFrame(function () { if (state.openSelect === control) { positionSelect(); } });
            }
            var visible = visibleOptions(), selectedIndex = 0, index;
            for (index = 0; index < visible.length; index += 1) {
                if (visible[index].getAttribute('aria-selected') === 'true') { selectedIndex = index; }
            }
            if (visible.length) { focusSelectOption(control, visible[position === undefined ? selectedIndex : Math.min(position, visible.length - 1)]); }
        }
        function choose(value, owner) {
            var option = null;
            control.options.some(function (item) { if (item.getAttribute('data-value') === value) { option = item; return true; } return false; });
            if (state.destroyed || trigger.disabled || !available(option) || (owner && owner !== control.owner)) { return; }
            if (control.multi) { chooseValue(value); return; }
            closeSelect(true); chooseValue(value);
        }
        function bindOption(button, option, owner) {
            button.onclick = function () { choose(option[0], owner); };
            button.onkeydown = function (event) {
                if (owner && owner !== control.owner) { return; }
                var visible = visibleOptions(), index = visible.indexOf(button);
                if (index < 0 || trigger.disabled) { return; }
                var key = event.key || event.keyCode, target = null;
                if (key === 'ArrowDown' || key === 40) { target = (index + 1) % visible.length; }
                if (key === 'ArrowUp' || key === 38) { target = (index + visible.length - 1) % visible.length; }
                if (key === 'Home' || key === 36) { target = 0; }
                if (key === 'End' || key === 35) { target = visible.length - 1; }
                if (target !== null) { event.preventDefault(); event.stopPropagation(); focusSelectOption(control, visible[target]); }
                if (key === 'Enter' || key === 13 || key === ' ' || key === 32) { event.preventDefault(); choose(option[0], owner); }
                if (key === 'Tab' || key === 9) { closeSelect(true); }
            };
        }
        choices.forEach(function (option, index) {
            var button = append(menu,element('button','ss-control ss-select-option'));
            button.type = 'button'; button.setAttribute('role','option'); button.setAttribute('tabindex','-1');
            button.setAttribute('data-value',option[0]); button.setAttribute('aria-selected','false');
            append(button,element('span','ss-control-label'));
            bindOption(button, option, null);
            control.options.push(button);
        });
        control.setOwner = function (owner) { control.owner = owner; control.options.forEach(function (button, index) { bindOption(button, choices[index], owner); }); };
        control.open = open;
        trigger.onclick = function () { if (state.openSelect === control) { closeSelect(false); } else { open(); } };
        trigger.onkeydown = function (event) {
            var key = event.key || event.keyCode;
            if (key === 'ArrowDown' || key === 40 || key === 'ArrowUp' || key === 38) { event.preventDefault(); open(); }
        };
        return control;
    }
    function changeLanguage(value) {
        if (!state.payload || state.destroyed) { return; }
        invoke('language',{language:value,account_key:state.payload.account_key});
    }
    function renderLanguage() {
        var control = selects.language;
        if (!control) { return; }
        var localization = state.payload && state.payload.localization;
        var value = localization && (localization.selected || localization.language) || 'auto';
        control.trigger.setAttribute('aria-label',t('language.label'));
        control.menu.setAttribute('aria-label',t('language.label'));
        selectOptions.language.forEach(function (choice,index) {
            var caption = t(choice[1]);
            control.options[index].querySelector('.ss-control-label').textContent = caption;
            control.options[index].setAttribute('aria-selected',String(choice[0] === value));
            if (choice[0] === value) { control.label.textContent = caption; control.trigger.setAttribute('title',t('language.label') + ': ' + caption); }
        });
    }
    function renderOrderSelect(field, value, disabled, owner, group, available) {
        var control = selects[field], labelKey = 'sort.' + field;
        if (control.setOwner) { control.setOwner(owner); }
        control.trigger.disabled = disabled;
        if (disabled && state.openSelect === control) { closeSelect(false); }
        control.trigger.setAttribute('aria-disabled', String(disabled));
        control.trigger.classList[disabled ? 'add' : 'remove']('ss-select-disabled');
        control.trigger.classList[field === 'metric' && value === 'off' ? 'add' : 'remove']('ss-sort-off-choice');
        control.trigger.setAttribute('aria-label', t(labelKey));
        control.menu.setAttribute('aria-label', t(labelKey));
        selectOptions[field].forEach(function (choice, index) {
            var option = control.options[index], caption = t(choice[1]), description = t(choice[2] || choice[1]);
            option.classList[field === 'metric' && choice[0] === 'off' ? 'add' : 'remove']('ss-sort-off-choice');
            if (field === 'chronology' && group === 'battles' && (choice[0] === 'newest' || choice[0] === 'oldest')) {
                caption = t(choice[0] === 'newest' ? 'sort.newest' : 'sort.oldest'); description = caption;
            }
            option.style.display = available(choice[0]) ? '' : 'none';
            option.querySelector('.ss-control-label').textContent = caption;
            option.setAttribute('aria-label', description); option.title = description;
            option.setAttribute('aria-selected', String(choice[0] === value));
            if (choice[0] === value) {
                control.label.textContent = caption; control.trigger.setAttribute('title', t(labelKey) + ': ' + description);
            }
        });
    }
    function showOrderStatistic(applicable) {
        var statistic = document.querySelector('.ss-sort-statistic'), sorting = document.getElementById('ss-sorting');
        if (statistic) {
            statistic.style.display = applicable ? '' : 'none';
            statistic.setAttribute('aria-hidden', String(!applicable));
        }
        if (sorting) { sorting.classList[applicable ? 'remove' : 'add']('ss-sort-without-statistic'); }
    }
    function renderSelects(scope) {
        if (workspace && workspace.tab() !== 'statistics') { return; }
        var options = getOrder(scope);
        var remembered = state.orderIntent && options.metric !== 'off' ? options.metric : rememberedMetric(scope, options.metric);
        var off = document.getElementById('ss-sort-off'), group = state.group;
        var statisticMetric = options.metric === 'off' ? remembered : options.metric;
        var applicable = orderStatisticApplicable(group, statisticMetric);
        showOrderStatistic(applicable);
        if (off) {
            off.style.display = state.wideFilters ? 'flex' : 'none';
            off.disabled = orderingUnavailable(scope); off.setAttribute('aria-disabled', String(off.disabled));
            off.setAttribute('aria-pressed', String(options.metric !== 'off'));
            off.setAttribute('aria-checked', String(options.metric !== 'off'));
            off.setAttribute('aria-label', t('sort.label'));
            off.querySelector('.ss-control-label').textContent = t(options.metric === 'off' ? 'sort.off' : 'sort.on');
            off.classList[options.metric !== 'off' ? 'add' : 'remove']('is-active');
            var owner = {context:viewContext(), group:state.group};
            off.onclick = function () { if (sameContext(owner.context) && state.group === owner.group) { toggleMetricOrder(); } };
        }
        ['chronology', 'metric', 'statistic', 'direction'].forEach(function (field) {
            var disabled = orderingUnavailable(scope) ||
                (field === 'chronology' && options.metric !== 'off') ||
                (field === 'statistic' && !applicable) ||
                (field === 'metric' && state.wideFilters && options.metric === 'off') ||
                (options.metric === 'off' && (field === 'statistic' || field === 'direction'));
            var value = field === 'metric' && state.wideFilters && options.metric === 'off' ? remembered : options[field];
            renderOrderSelect(field, value, disabled, {context:viewContext(), group:group}, group, function (candidate) {
                if (field === 'chronology') {
                    return !(((candidate === 'tier_asc' || candidate === 'tier_desc') && group !== 'tiers') ||
                        ((candidate === 'first_desc' || candidate === 'last_asc') && group === 'battles'));
                }
                if (field === 'metric') {
                    return (candidate !== 'off' || !state.wideFilters) && orderMetricAvailable(group, candidate);
                }
                return field !== 'statistic' || candidate !== 'sum' || orderStatisticAvailable(group, statisticMetric, candidate);
            });
        });
        renderFilterActivity(scope);
        renderSortDataWarning(scope);
    }
    function appendClientWarning(parent, extraClass) {
        var icon = append(parent, element('span', 'ss-warning-icon' + (extraClass ? ' ' + extraClass : '')));
        icon.setAttribute('aria-hidden', 'true');
        return icon;
    }
    function renderSortDataWarning(scope) {
        var warning = document.getElementById('ss-sort-data-warning');
        if (!warning) { return; }
        var options = scope ? getOrder(scope) : defaultOrder, metric = canonicalMetric(options.metric);
        var stats = scope && scope.summary || {}, received = stats.battles;
        var eligible = metric !== 'off' && metric !== 'battles' && metric !== 'win_rate';
        var data = metricSeries(stats, metric), count = hasNumber(data.count) ? Math.max(0, data.count) : 0;
        // Pending reports have their own headline. This warning concerns fields
        // missing inside reports already received for the selected whole range.
        var incomplete = eligible && !orderingUnavailable(scope) && missingReceivedField(stats, data);
        var message = warning.querySelector('.ss-warning-message');
        if (!message) {
            warning.textContent = '';
            var frame = append(warning, element('div', 'ss-client-warning'));
            message = append(frame, element('span', 'ss-warning-message'));
            appendClientWarning(frame);
        }
        var text = incomplete ? t('sort.incomplete') : '';
        if (message.textContent !== text) { message.textContent = text; }
        warning.style.display = incomplete ? 'flex' : 'none';
        warning.setAttribute('aria-hidden', String(!incomplete));
        if (incomplete) {
            warning.title = sortMetricLabel(options, state.group === 'battles') + '. ' +
                t('sort.field_coverage', [number(count), number(received)]);
        } else { warning.removeAttribute('title'); }
    }
    function renderFilterActivity(scope) {
        var slot = document.getElementById('ss-filter-loading');
        if (!slot) { return; }
        var payload = state.payload, failed = !!state.actionError || !!(scope && scope.load_error) ||
            (state.scope !== 'instance' && !!(payload && payload.load_error));
        var busy = !!payload && !state.destroyed && !failed &&
            (orderingUnavailable(scope) || !!state.orderIntent || !!state.pendingBattle || !!(state.feed && state.feed.pending));
        // Keep one synchronous owner: errors, acknowledgements and teardown
        // clear the scrim without retaining another timer or layout callback.
        slot.style.visibility = busy ? 'visible' : 'hidden';
        slot.setAttribute('aria-hidden', String(!busy)); slot.setAttribute('aria-label', t('page.loading'));
        var label = slot.querySelector('.ss-filter-loading-label');
        if (label) { label.textContent = t('page.loading'); }
        root.classList[busy ? 'add' : 'remove']('ss-is-loading');
        root.setAttribute('aria-busy', String(busy));
        document.getElementById('ss-sorting').setAttribute('aria-busy', String(busy));
    }
    function filterLayoutWidth() {
        // Use the requested, viewport-capped panel width. Native rectangles can
        // still describe the preceding frame while Wulf resizes its surface.
        // Reserve the widest shipped scroll padding (12 + 24) and the two
        // frame borders. The owned native scrollbar is width zero. Do not
        // derive its gutter from potentially mismatched native rectangles.
        var width = resizePanelDimensions().width - 38;
        return hasNumber(width) && width > 1 ? Math.floor(width + 0.01) : 0;
    }
    function cancelFilterLayout() {
        state.filterLayoutToken = (state.filterLayoutToken || 0) + 1;
        state.filterLayoutQueued = false;
    }
    function applyFilterLayout(controls, width, wide) {
        var compact = width < 340, changed = state.wideFilters !== wide;
        // Keep the sorting row stable even when Statistic is inapplicable.
        // A full wrapped control set needs 150 + 340 + 294 rem plus margins.
        var inline = !wide && width >= 808;
        if (controls.classList.contains('ss-filters-wide') !== wide) { controls.classList[wide ? 'add' : 'remove']('ss-filters-wide'); }
        if (controls.classList.contains('ss-filters-wrapped') === wide) { controls.classList[wide ? 'remove' : 'add']('ss-filters-wrapped'); }
        if (controls.classList.contains('ss-filters-compact') !== compact) { controls.classList[compact ? 'add' : 'remove']('ss-filters-compact'); }
        if (controls.classList.contains('ss-filters-inline') !== inline) { controls.classList[inline ? 'add' : 'remove']('ss-filters-inline'); }
        var mode = wide ? 'wide' : 'wrapped';
        if (controls.getAttribute('data-filter-layout') !== mode) { controls.setAttribute('data-filter-layout', mode); }
        if (controls.getAttribute('data-filter-width') !== String(width)) { controls.setAttribute('data-filter-width', String(width)); }
        state.wideFilters = wide;
        var off = document.getElementById('ss-sort-off'), display = wide ? 'flex' : 'none';
        if (off && off.style.display !== display) { off.style.display = display; }
        if (changed) { closeSelect(false); renderSelects(currentScope()); }
    }
    function layoutFilterControls(flush) {
        if (workspace && workspace.tab() !== 'statistics') { return; }
        var controls = document.getElementById('ss-list-controls');
        if (state.destroyed || !controls || !state.payload || !currentScope()) { return; }
        var width = filterLayoutWidth();
        if (!width) { return; }
        // Fit the largest control set: 150 meta + 340 pager + 357 sort +
        // 16 gaps + 12 spare. A metric change can compact the row without
        // moving controls between rows. The loading overlay has its own layer.
        var wideWidth = 875, wide = width >= wideWidth;
        if (state.filterLayoutWidth !== width) {
            state.filterLayoutWidth = width;
            state.filterLayoutDue = Date.now() + 120;
            state.filterLayoutFrames = 0;
        }
        if (state.wideFilters === undefined || !wide || state.wideFilters === wide || flush === true) {
            cancelFilterLayout(); applyFilterLayout(controls, width, wide); return;
        }
        // Falling back never leaves controls outside a shrinking window.
        // Promotion waits for resize input to settle; repeated measurements at
        // the same width neither restart this work nor touch the visible DOM.
        if (state.resize) { cancelFilterLayout(); return; }
        if (state.filterLayoutQueued) { return; }
        state.filterLayoutQueued = true;
        var ticket = state.filterLayoutToken = (state.filterLayoutToken || 0) + 1;
        function settle() {
            if (state.destroyed || ticket !== state.filterLayoutToken) { return; }
            var current = filterLayoutWidth();
            if (current !== state.filterLayoutWidth) {
                state.filterLayoutWidth = current; state.filterLayoutDue = Date.now() + 120; state.filterLayoutFrames = 0;
            }
            if (current < wideWidth || state.resize) { state.filterLayoutQueued = false; layoutFilterControls(); return; }
            state.filterLayoutFrames += 1;
            if (Date.now() >= state.filterLayoutDue || state.filterLayoutFrames >= 8 ||
                    typeof window.requestAnimationFrame !== 'function') {
                state.filterLayoutQueued = false; applyFilterLayout(controls, current, true); queueResize(); return;
            }
            window.requestAnimationFrame(settle);
        }
        if (typeof window.requestAnimationFrame === 'function') { window.requestAnimationFrame(settle); }
        else { state.filterLayoutQueued = false; applyFilterLayout(controls, width, wide); }
    }
    function outsideSelect(event) {
        if (!state.openSelect) { return; }
        var node = event.target, holder = state.openSelect.holder || state.openSelect.trigger.parentNode;
        while (node) { if (node === holder) { return; } node = node.parentNode; }
        closeSelect(false);
    }
    ['chronology','statistic','metric','direction','language'].forEach(function (field) { selects[field] = makeSelect(field); });

    function scopeName() {
        return state.scope === 'manual' && state.payload.scopes.timeline ? 'timeline' : state.scope;
    }
    function currentScope() { return state.payload.scopes[scopeName()]; }

    function dateLocale() {
        var source = state.payload && state.payload.localization && state.payload.localization.date_settings || {};
        var fallback = /^\{0\}([./])\{1\}\1\{2\}/.exec(t('format.date'));
        var weekdays = t('timeline.calendar_weekdays').split('|');
        return {order:/^(DMY|MDY|YMD)$/.test(source.order) ? source.order : 'DMY',
            separator:/^[./-]$/.test(source.separator) ? source.separator : fallback ? fallback[1] : '.',
            first:typeof source.first_weekday === 'number' && source.first_weekday >= 0 && source.first_weekday <= 6 ? source.first_weekday : 1,
            hour12:source.hour12 === true, periods:source.periods && source.periods.length === 2 ? source.periods : ['AM', 'PM'],
            weekdays:[weekdays[6]].concat(weekdays.slice(0, 6)),
            months:t('timeline.calendar_months').split('|')};
    }
    function customDateSeparator() {
        return dateLocale().separator;
    }
    function customDateValue(value, format) {
        format = format || dateLocale();
        var separator = '\\' + format.separator, widths = format.order === 'YMD' ? [4, 2, 2] : [2, 2, 4];
        var pattern = new RegExp('^(\\d{' + widths[0] + '})' + separator + '(\\d{' + widths[1] + '})' + separator +
            '(\\d{' + widths[2] + '})(?:[ ](\\d{2}):(\\d{2})(?:[ ](.+))?)?$');
        var parts = pattern.exec(String(value).trim());
        if (!parts) { return null; }
        var date = {}, hour = +(parts[4] || 0), minute = +(parts[5] || 0);
        for (var index = 0; index < 3; index += 1) { date[format.order.charAt(index)] = +parts[index + 1]; }
        if (parts[6]) {
            var period = String(parts[6]).toLocaleLowerCase(), am = format.periods[0].toLocaleLowerCase(), pm = format.periods[1].toLocaleLowerCase();
            if (!format.hour12 || hour < 1 || hour > 12 || (period !== am && period !== pm)) { return null; }
            hour = hour % 12 + (period === pm ? 12 : 0);
        } else if (format.hour12 && parts[4]) { return null; }
        return customDateParts(date.Y, date.M, date.D, hour, minute);
    }
    function customDateParts(year, month, day, hour, minute) {
        if (year < 1970 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31 || hour < 0 || hour > 23 || minute < 0 || minute > 59) { return null; }
        var parsed = new Date(year, month - 1, day, hour, minute, 0, 0);
        if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day ||
                parsed.getHours() !== hour || parsed.getMinutes() !== minute || !hasNumber(parsed.getTime()) || parsed.getTime() < 0) { return null; }
        return parsed.getTime() / 1000;
    }
    function datePad(number) { return number < 10 ? '0' + number : String(number); }
    function customDateText(timestamp, format) {
        format = format || dateLocale();
        var value = new Date((hasNumber(timestamp) ? timestamp : Date.now() / 1000) * 1000);
        var parts = {D:datePad(value.getDate()), M:datePad(value.getMonth() + 1), Y:String(value.getFullYear())}, output = [];
        for (var index = 0; index < 3; index += 1) { output.push(parts[format.order.charAt(index)]); }
        return output.join(format.separator) + ' ' + datePad(format.hour12 ? value.getHours() % 12 || 12 : value.getHours()) + ':' + datePad(value.getMinutes()) +
            (format.hour12 ? ' ' + format.periods[value.getHours() < 12 ? 0 : 1] : '');
    }
    function customDatePlaceholder() {
        var format = dateLocale(), parts = {D:'dd', M:'mm', Y:'yyyy'}, output = [];
        for (var index = 0; index < 3; index += 1) { output.push(parts[format.order.charAt(index)]); }
        return output.join(format.separator) + ' ' + (format.hour12 ? 'hh:mm ' + format.periods[0] : 'HH:mm');
    }
    function customDateMask(value, format) {
        format = format || dateLocale();
        var text = String(value), digits = text.replace(/[^0-9]/g, '').slice(0, 12), output = '';
        var widths = format.order === 'YMD' ? [4, 6] : [2, 4];
        for (var index = 0; index < digits.length; index += 1) {
            if (index === widths[0] || index === widths[1]) { output += format.separator; }
            if (index === 8) { output += ' '; }
            if (index === 10) { output += ':'; }
            output += digits.charAt(index);
        }
        if (format.hour12) {
            var suffix = text.replace(/^[0-9./:\- ]*/, '').trim(), normalized = suffix.replace(/[./:\- ]/g, '').toLocaleLowerCase();
            var am = format.periods[0].replace(/[./:\- ]/g, '').toLocaleLowerCase(), pm = format.periods[1].replace(/[./:\- ]/g, '').toLocaleLowerCase();
            var shared = 0; while (shared < am.length && shared < pm.length && am.charAt(shared) === pm.charAt(shared)) { shared += 1; }
            if (normalized && (am.indexOf(normalized) === 0 || pm.indexOf(normalized) === 0) && normalized !== am && normalized !== pm) {
                // Keep unfinished localized day periods editable, including
                // labels whose first characters are shared (e.g. 오전/오후).
            } else if (normalized.indexOf(pm.slice(0, shared + 1)) === 0) { suffix = format.periods[1]; }
            else if (normalized.indexOf(am.slice(0, shared + 1)) === 0) { suffix = format.periods[0]; }
            if (suffix || digits.length === 12) { output += ' ' + (suffix || format.periods[0]); }
        }
        return output;
    }
    function dateCaret(value, digits) {
        var index = 0;
        while (index < value.length && digits > 0) { if (/[0-9]/.test(value.charAt(index))) { digits -= 1; } index += 1; }
        return index;
    }
    function maskDateInput(input) {
        var caret = typeof input.selectionStart === 'number' ? input.selectionStart : input.value.length;
        var prefix = input.value.slice(0, caret), digits = prefix.replace(/[^0-9]/g, '').length;
        var suffixChars = prefix.replace(/[0-9./:\- ]/g, '').length;
        input.value = customDateMask(input.value);
        if (typeof input.setSelectionRange === 'function') {
            try {
                var next = dateCaret(input.value, digits);
                if (dateLocale().hour12 && suffixChars) {
                    while (next < input.value.length && suffixChars > 0) { if (/[^0-9./:\- ]/.test(input.value.charAt(next))) { suffixChars -= 1; } next += 1; }
                }
                input.setSelectionRange(next, next);
            } catch (ignored) { /* Native text input remains usable. */ }
        }
    }
    function deleteDateSeparator(input, event) {
        var key = event.key || event.keyCode, at = input.selectionStart;
        if ((key !== 'Backspace' && key !== 8 && key !== 'Delete' && key !== 46) ||
                typeof at !== 'number' || at !== input.selectionEnd) { return; }
        var back = key === 'Backspace' || key === 8, next = back ? at - 1 : at;
        var lastDigit = input.value.replace(/[^0-9]*$/, '').length - 1;
        if (next < 0 || next >= lastDigit || !/[./:\- ]/.test(input.value.charAt(next))) { return; }
        while (next >= 0 && next < input.value.length && !/[0-9]/.test(input.value.charAt(next))) { next += back ? -1 : 1; }
        if (next < 0 || next >= input.value.length) { return; }
        event.preventDefault();
        var prefix = input.value.slice(0, next), digits = prefix.replace(/[^0-9]/g, '').length;
        input.value = customDateMask(prefix + input.value.slice(next + 1));
        if (typeof input.setSelectionRange === 'function') {
            try { var caret = dateCaret(input.value, digits); input.setSelectionRange(caret, caret); } catch (ignored) { /* Native text input remains usable. */ }
        }
        if (input.oninput) { input.oninput({}); }
    }
    function timelineError(field, message) {
        var input = document.getElementById('ss-custom-date-' + field);
        var error = document.getElementById('ss-custom-date-error-' + field);
        if (input) { input.setAttribute('aria-invalid', 'true'); }
        if (error) { error.textContent = message; error.style.display = 'block'; }
        setActionError(message);
    }
    function applyTimelineRange(timeline, field, value, account) {
        if (state.destroyed || !state.payload || state.payload.account_key !== account) { return; }
        var current = state.payload.scopes.timeline;
        if (!current || ['from_point', 'to_point', 'from_date', 'to_date'].some(function (key) {
            return timeline[key] !== current[key];
        })) { return; }
        timeline = current;
        var args = {account_key:state.payload.account_key}, bounds = {}, times = {};
        (timeline.time_points || []).forEach(function (point) { times[point[0]] = point[1]; });
        var valid = true;
        ['from', 'to'].forEach(function (side) {
            var point = side === field ? value : state.customDates[side] ? '__custom__' : timeline[side + '_point'] || '';
            args[side + '_point'] = point;
            if (point === '__custom__') {
                var draft = state.customDates[side];
                var timestamp = draft ? customDateValue(draft.value) : timeline[side + '_date'];
                if (!hasNumber(timestamp)) { timelineError(side, t('timeline.custom_invalid')); valid = false; }
                else if (timestamp > Date.now() / 1000) { timelineError(side, t('timeline.custom_future')); valid = false; }
                else { args[side + '_date'] = timestamp; bounds[side] = timestamp; }
            } else { bounds[side] = point ? times[point] : side === 'from' ? 0 : null; }
        });
        if (!valid) { return; }
        if (hasNumber(bounds.to) && bounds.from >= bounds.to) {
            timelineError(field, t('timeline.custom_order')); return;
        }
        if (value !== '__custom__') { delete state.customDates[field]; }
        cancelBattleNavigation();
        state.loadedCount = 40;
        retireFeed(); clearOrderIntent(); state.feedForceStart = 0;
        return invoke('timeline_range', args);
    }
    function timelineDateBound(timeline, field) {
        var draft = state.customDates[field], point = timeline[field + '_point'];
        if (draft) { return customDateValue(draft.value); }
        if (point === '__custom__') { return timeline[field + '_date']; }
        var points = timeline.time_points || [];
        for (var index = 0; index < points.length; index += 1) { if (points[index][0] === point) { return points[index][1]; } }
        return null;
    }
    function updateTimelinePointChoices(timeline, from, points, options) {
        var limit = timelineDateBound(timeline, from ? 'to' : 'from'), now = Date.now() / 1000;
        points.forEach(function (point, index) {
            var usable = point[1] <= now && (!hasNumber(limit) || (from ? point[1] < limit : point[1] > limit));
            options[index + 1].style.display = usable ? '' : 'none';
        });
    }
    function customDateBounds(timeline, field) {
        var minimum = customDateParts(2010, 1, 1, 0, 0), maximum = Math.floor(Date.now() / 60000) * 60;
        var opposite = timeline ? timelineDateBound(timeline, field === 'from' ? 'to' : 'from') : null;
        if (hasNumber(opposite)) {
            if (field === 'from') { maximum = Math.min(maximum, Math.ceil(opposite / 60) * 60 - 60); }
            else { minimum = Math.max(minimum, Math.floor(opposite / 60) * 60 + 60); }
        }
        return {minimum:minimum, maximum:maximum};
    }
    function boundedDateTime(year, month, day, hour, minute, limits) {
        var timestamp = customDateParts(year, month, day, hour, minute);
        if (timestamp === null) { return null; }
        var start = new Date(year, month - 1, day).getTime() / 1000;
        var end = new Date(year, month - 1, day + 1).getTime() / 1000 - 60;
        var minimum = Math.max(start, limits.minimum), maximum = Math.min(end, limits.maximum);
        return minimum <= maximum ? Math.max(minimum, Math.min(maximum, timestamp)) : null;
    }
    var datePicker = null;
    function closeDatePicker(restoreFocus) {
        var picker = datePicker;
        if (!picker) { return; }
        if (helpTarget && picker.node.contains(helpTarget)) { hideHelp(); }
        datePicker = null;
        picker.button.setAttribute('aria-expanded', 'false');
        if (picker.removeDrag) { picker.removeDrag(); }
        if (picker.node.parentNode) { picker.node.parentNode.removeChild(picker.node); }
        if (restoreFocus && root.contains(picker.input)) { focusControl(picker.input); }
    }
    function positionDatePicker() {
        var picker = datePicker;
        if (!picker || state.destroyed) { return; }
        var bounds = root.getBoundingClientRect(), target = picker.holder.getBoundingClientRect(), scale = state.nativeScale || 1;
        var gap = 8 * scale, width = Math.max(1, Math.min(286 * scale, bounds.width - 2 * gap));
        picker.node.style.width = width + 'px';
        picker.node.style.maxHeight = Math.max(1, bounds.height - 2 * gap) + 'px';
        var box = picker.node.getBoundingClientRect(), height = box.height > 1 ? box.height : Math.min(350 * scale, bounds.height - 2 * gap);
        var left = target.right - bounds.left + gap, top = target.top - bounds.top;
        if (left + width > bounds.width - gap) { left = target.left - bounds.left - width - gap; }
        if (left < gap) { left = target.left - bounds.left; top = target.bottom - bounds.top + gap; }
        picker.node.style.left = Math.max(gap, Math.min(left, bounds.width - width - gap)) + 'px';
        picker.node.style.top = Math.max(gap, Math.min(top, bounds.height - height - gap)) + 'px';
    }
    function outsideDatePicker(event) {
        if (datePicker && !datePicker.node.contains(event.target) && !datePicker.button.contains(event.target)) { closeDatePicker(false); }
    }
    function datePickerKey(event) {
        if (!datePicker || (event.key !== 'Escape' && event.keyCode !== 27)) { return; }
        event.preventDefault(); event.stopPropagation(); closeDatePicker(true);
    }
    function openDatePicker(field, holder, button, options) {
        var input = options.focusTarget || button, account = options.account;
        if (state.destroyed || !state.payload || state.payload.account_key !== account || !root.contains(input)) { return; }
        if (datePicker && datePicker.input === input) { closeDatePicker(true); return; }
        closeSelect(false); closeDatePicker(false);
        var date = new Date(hasNumber(options.timestamp) ? options.timestamp * 1000 : Date.now());
        var format = dateLocale(), lastYear = new Date().getFullYear(), limits = options.bounds();
        if (limits.minimum <= limits.maximum) { date = new Date(Math.max(limits.minimum, Math.min(limits.maximum, date.getTime() / 1000)) * 1000); }
        var picker = {field:field, holder:holder, input:input, button:button,
            node:append(root, element('div', 'ss-date-picker')), year:Math.max(2010, Math.min(lastYear, date.getFullYear())), month:date.getMonth() + 1, day:date.getDate(),
            hour:date.getHours(), minute:date.getMinutes(), mode:'days', clock:'hours'};
        picker.day = Math.min(picker.day, new Date(picker.year, picker.month, 0).getDate());
        datePicker = picker;
        picker.node.id = 'ss-date-picker-' + field; picker.node.setAttribute('role', 'dialog');
        picker.node.setAttribute('aria-modal', 'true'); picker.node.setAttribute('aria-label', options.label + ' · ' + t('timeline.calendar'));
        button.setAttribute('aria-expanded', 'true');
        function live() { return datePicker === picker && !state.destroyed && state.payload && state.payload.account_key === account && root.contains(input); }
        function action(parent, className, label, click) {
            var result = append(parent, element('button', 'ss-control ss-button ' + className)); result.type = 'button';
            result.setAttribute('aria-label', label); result.title = label;
            append(result, element('span', 'ss-control-label', label)); result.onclick = function () { if (live() && !result.disabled) { click(); } }; return result;
        }
        function unavailable(node, disabled) {
            node.disabled = !!disabled;
            node.setAttribute('aria-disabled', String(node.disabled));
            if (node.disabled) { node.classList.add('ss-date-unavailable'); }
            else { node.classList.remove('ss-date-unavailable'); }
        }
        var heading = append(picker.node, element('div', 'ss-date-picker-heading'));
        var previous = action(heading, 'ss-date-month-arrow ss-date-month-previous', t('timeline.calendar_previous'), function () { moveMonth(-1); });
        append(previous, element('span', 'ss-date-chevron')).setAttribute('aria-hidden', 'true');
        var title = append(heading, element('div', 'ss-date-picker-title')); title.setAttribute('aria-live', 'polite');
        var monthTitle = action(title, 'ss-date-heading-month', '', function () { picker.mode = picker.mode === 'months' ? 'days' : 'months'; draw(); });
        append(title, element('span', '', ' '));
        var yearTitle = action(title, 'ss-date-heading-year', '', function () { picker.mode = picker.mode === 'years' ? 'days' : 'years'; draw(); });
        monthTitle.setAttribute('data-date-part', 'month'); yearTitle.setAttribute('data-date-part', 'year');
        var next = action(heading, 'ss-date-month-arrow ss-date-month-next', t('timeline.calendar_next'), function () { moveMonth(1); });
        append(next, element('span', 'ss-date-chevron')).setAttribute('aria-hidden', 'true');
        var body = append(picker.node, element('div', 'ss-date-picker-body'));
        var time = append(picker.node, element('div', 'ss-date-time'));
        var hour = action(time, 'ss-date-time-part', '', function () { picker.clock = 'hours'; draw(); focusClock(); });
        hour.setAttribute('data-date-part', 'hour');
        append(time, element('span', 'ss-date-time-colon', ':'));
        var minute = action(time, 'ss-date-time-part', '', function () { picker.clock = 'minutes'; draw(); focusClock(); });
        minute.setAttribute('data-date-part', 'minute');
        var periods = append(time, element('div', 'ss-date-periods'));
        var periodButtons = [];
        format.periods.forEach(function (label, index) {
            periodButtons.push(action(periods, 'ss-date-period', label, function () { choosePeriod(index); draw(); }));
        });
        periods.style.display = format.hour12 ? 'flex' : 'none';
        var info = append(time, element('button', 'ss-info-button ss-date-clock-info')); info.type = 'button';
        info.setAttribute('aria-label', t('timeline.calendar_clock_help')); info.setAttribute('data-ss-help', t('timeline.calendar_clock_help'));
        info.setAttribute('aria-controls', helpTooltip.id); info.setAttribute('aria-expanded', 'false');
        append(info, element('span', 'ss-info-symbol', 'i')).setAttribute('aria-hidden', 'true');
        var clockBody = append(picker.node, element('div', 'ss-date-clock-container'));
        var error = append(picker.node, element('div', 'ss-custom-date-error ss-date-picker-error')); error.setAttribute('role', 'alert'); error.style.display = 'none';
        var footer = append(picker.node, element('div', 'ss-date-picker-actions'));
        function fail(message) {
            error.textContent = message; error.style.display = 'block';
            if (options.error) { options.error(message); }
        }
        function focusDay() { var selected = body.querySelector('[data-day="' + picker.day + '"]'); if (selected) { focusControl(selected); } }
        function focusClock() { var face = clockBody.querySelector('.ss-date-clock'); if (face) { focusControl(face); } }
        function validTime(timestamp) { return timestamp !== null && timestamp >= limits.minimum && timestamp <= limits.maximum; }
        function available(year, month, day) {
            var start = new Date(year, month === undefined ? 0 : month - 1, day || 1).getTime() / 1000;
            var end = new Date(year + (month === undefined ? 1 : 0), month === undefined ? 0 : month - 1 + (day === undefined ? 1 : 0), day === undefined ? 1 : day + 1).getTime() / 1000 - 60;
            return Math.max(start, limits.minimum) <= Math.min(end, limits.maximum);
        }
        function hourMinute(hour, minute) { return customDateParts(picker.year, picker.month, picker.day, hour, minute); }
        var minuteCache = {}, minuteCacheKey = '';
        function allowedMinutes(hour) {
            var key = [picker.year, picker.month, picker.day, limits.minimum, limits.maximum].join(':');
            if (key !== minuteCacheKey) { minuteCache = {}; minuteCacheKey = key; }
            if (!minuteCache[hour]) {
                var values = [];
                for (var minute = 0; minute < 60; minute += 1) { if (validTime(hourMinute(hour, minute))) { values.push(minute); } }
                minuteCache[hour] = values;
            }
            return minuteCache[hour];
        }
        function hourAvailable(hour) {
            return allowedMinutes(hour).length > 0;
        }
        function chooseHour(hour) {
            if (!hourAvailable(hour)) { return false; }
            var selected = picker.minute, distance = 60, values = allowedMinutes(hour);
            for (var index = 0; index < values.length; index += 1) {
                var minute = values[index];
                if (Math.abs(minute - picker.minute) < distance) { selected = minute; distance = Math.abs(minute - picker.minute); }
            }
            picker.hour = hour; picker.minute = selected; return true;
        }
        function choosePeriod(period) {
            var desired = picker.hour % 12 + period * 12, selected = null, distance = 24;
            for (var hour = period * 12; hour < period * 12 + 12; hour += 1) {
                if (hourAvailable(hour) && Math.abs(hour - desired) < distance) { selected = hour; distance = Math.abs(hour - desired); }
            }
            if (selected !== null) { chooseHour(selected); }
        }
        function setDate(value, clamp) {
            limits = options.bounds();
            var year = value.getFullYear(), month = value.getMonth() + 1, day = value.getDate();
            if (year < 2010 || year > lastYear || !available(year, month, clamp ? undefined : day)) { return; }
            value = new Date(year, month - 1, day, picker.hour, picker.minute);
            if (clamp) { value = new Date(Math.max(limits.minimum, Math.min(limits.maximum, value.getTime() / 1000)) * 1000); }
            // Retain the chosen day while moving a stale clock to its nearest
            // permitted minute. Today must clamp to now, not to midnight.
            var timestamp = boundedDateTime(value.getFullYear(), value.getMonth() + 1, value.getDate(), value.getHours(), value.getMinutes(), limits);
            if (timestamp === null) { return; }
            value = new Date(timestamp * 1000);
            picker.year = value.getFullYear(); picker.month = value.getMonth() + 1; picker.day = value.getDate();
            picker.hour = value.getHours(); picker.minute = value.getMinutes();
            draw(); focusDay();
        }
        function moveMonth(direction) {
            if (!live()) { return; }
            var value = new Date(picker.year, picker.month - 1 + direction, 1);
            value.setDate(Math.min(picker.day, new Date(value.getFullYear(), value.getMonth() + 1, 0).getDate())); setDate(value, true);
        }
        function chooseYear(year) {
            picker.year = year; picker.day = Math.min(picker.day, new Date(year, picker.month, 0).getDate());
            picker.mode = 'months'; draw(); focusControl(body.querySelector('[aria-selected="true"]'));
        }
        function drawDays() {
            var grid = append(body, element('div', 'ss-date-grid')); grid.setAttribute('role', 'grid'); grid.setAttribute('aria-label', t('timeline.calendar'));
            var headers = append(grid, element('div', 'ss-date-week')); headers.setAttribute('role', 'row');
            for (var weekday = 0; weekday < 7; weekday += 1) {
                append(headers, element('span', 'ss-date-weekday', format.weekdays[(weekday + format.first) % 7])).setAttribute('role', 'columnheader');
            }
            var offset = (new Date(picker.year, picker.month - 1, 1).getDay() - format.first + 7) % 7;
            var count = new Date(picker.year, picker.month, 0).getDate(), row, cells = Math.ceil((offset + count) / 7) * 7;
            for (var index = 0; index < cells; index += 1) {
                if (index % 7 === 0) { row = append(grid, element('div', 'ss-date-week')); row.setAttribute('role', 'row'); }
                var day = index - offset + 1;
                if (day < 1 || day > count) { var blank = append(row, element('span', 'ss-date-day ss-date-blank')); blank.setAttribute('aria-hidden', 'true'); continue; }
                (function (day) {
                    var chosen = day === picker.day;
                    var label = customDateText(new Date(picker.year, picker.month - 1, day).getTime() / 1000, format).split(' ')[0];
                    var node = action(row, 'ss-date-day', label, function () { setDate(new Date(picker.year, picker.month - 1, day)); });
                    node.querySelector('.ss-control-label').textContent = String(day);
                    unavailable(node, !available(picker.year, picker.month, day));
                    node.setAttribute('role', 'gridcell'); node.setAttribute('data-day', String(day)); node.setAttribute('tabindex', chosen ? '0' : '-1'); node.setAttribute('aria-selected', String(chosen));
                    node.onkeydown = function (event) {
                        var key = event.key || event.keyCode, delta = key === 'ArrowLeft' || key === 37 ? -1 : key === 'ArrowRight' || key === 39 ? 1 :
                            key === 'ArrowUp' || key === 38 ? -7 : key === 'ArrowDown' || key === 40 ? 7 : null;
                        if (delta !== null) { event.preventDefault(); event.stopPropagation(); setDate(new Date(picker.year, picker.month - 1, day + delta)); }
                        if (key === 'PageUp' || key === 33 || key === 'PageDown' || key === 34) { event.preventDefault(); event.stopPropagation(); moveMonth(key === 'PageUp' || key === 33 ? -1 : 1); }
                        if (key === 'Home' || key === 36 || key === 'End' || key === 35) { event.preventDefault(); event.stopPropagation(); setDate(new Date(picker.year, picker.month - 1, key === 'Home' || key === 36 ? 1 : count), true); }
                    };
                }(day));
            }
        }
        function drawOptions(kind) {
            var grid = append(body, element('div', 'ss-date-options ss-date-' + kind)); grid.setAttribute('role', 'grid'); grid.setAttribute('aria-label', t('timeline.calendar_' + (kind === 'years' ? 'year' : 'month')));
            function option(value, label) {
                var chosen = value === (kind === 'years' ? picker.year : picker.month);
                var node = action(grid, 'ss-date-option', label, function () {
                    if (kind === 'years') { chooseYear(value); }
                    else { picker.mode = 'days'; setDate(new Date(picker.year, value - 1, Math.min(picker.day, new Date(picker.year, value, 0).getDate())), true); }
                });
                unavailable(node, kind === 'years' ? !available(value) : !available(picker.year, value));
                node.setAttribute('role', 'gridcell'); node.setAttribute('data-' + (kind === 'years' ? 'year' : 'month'), String(value)); node.setAttribute('aria-selected', String(chosen));
                node.onkeydown = function (event) {
                    var key = event.key || event.keyCode, delta = key === 'ArrowLeft' || key === 37 ? -1 : key === 'ArrowRight' || key === 39 ? 1 : key === 'ArrowUp' || key === 38 ? -3 : key === 'ArrowDown' || key === 40 ? 3 : null;
                    if (delta !== null) { var options = grid.querySelectorAll('button'), index = Array.prototype.indexOf.call(options, node), target = options[index + delta];
                        event.preventDefault(); event.stopPropagation(); while (target && target.disabled) { index += delta; target = options[index + delta]; } if (target) { focusControl(target); } }
                };
            }
            if (kind === 'years') { for (var year = lastYear; year >= 2010; year -= 1) { option(year, String(year)); } }
            else { format.months.forEach(function (label, index) { option(index + 1, label); }); }
        }
        function setClock(value) {
            if (picker.clock === 'hours') { if (!chooseHour(format.hour12 ? value % 12 + (picker.hour >= 12 ? 12 : 0) : value)) { return; } }
            else { if (!validTime(hourMinute(picker.hour, value))) { return; } picker.minute = value; }
            updateTime(); updateHand();
        }
        function updateHand() {
            var face = clockBody.querySelector('.ss-date-clock'), hand = clockBody.querySelector('.ss-date-clock-hand');
            if (!face || !hand) { return; }
            var hours = picker.clock === 'hours', value = hours ? picker.hour : picker.minute;
            var angle = (hours ? value % 12 * 30 : value * 6);
            var inner = hours && !format.hour12 && value >= 12;
            hand.style.height = (inner ? 25 : 38) + '%'; hand.style.transform = 'rotate(' + angle + 'deg)';
            face.setAttribute('aria-valuenow', String(hours && format.hour12 ? value % 12 || 12 : value));
            face.setAttribute('aria-valuetext', datePad(format.hour12 ? picker.hour % 12 || 12 : picker.hour) + ':' + datePad(picker.minute) + (format.hour12 ? ' ' + format.periods[picker.hour < 12 ? 0 : 1] : ''));
            var numbers = face.querySelectorAll('[data-clock-value]');
            for (var index = 0; index < numbers.length; index += 1) {
                var number = numbers[index], selected = +number.getAttribute('data-clock-value') === (hours && format.hour12 ? value % 12 || 12 : value);
                number.setAttribute('aria-pressed', String(selected));
                var clockValue = +number.getAttribute('data-clock-value');
                unavailable(number, hours ? !hourAvailable(format.hour12 ? clockValue % 12 + (picker.hour >= 12 ? 12 : 0) : clockValue) : !validTime(hourMinute(picker.hour, clockValue)));
            }
        }
        function clockPoint(event) {
            if (!live()) { return; }
            var face = clockBody.querySelector('.ss-date-clock'); if (!face) { return; }
            var rect = face.getBoundingClientRect(), x = event.clientX - rect.left - rect.width / 2, y = event.clientY - rect.top - rect.height / 2;
            var angle = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
            if (picker.clock === 'minutes') { setClock(Math.round(angle / 6) % 60); }
            else { var number = Math.round(angle / 30) % 12;
                if (format.hour12) { setClock(number || 12); }
                else { var inner = Math.sqrt(x * x + y * y) < rect.width * 0.32; setClock(inner ? number + 12 : number); } }
        }
        function drawClock() {
            var hours = picker.clock === 'hours';
            var face = append(clockBody, element('div', 'ss-date-clock')); face.setAttribute('role', 'slider'); face.setAttribute('tabindex', '0');
            face.setAttribute('aria-label', t('timeline.calendar_' + (hours ? 'hour' : 'minute'))); face.title = t('timeline.calendar_clock_help');
            face.setAttribute('aria-valuemin', hours && format.hour12 ? '1' : '0'); face.setAttribute('aria-valuemax', hours ? format.hour12 ? '12' : '23' : '59');
            var hand = append(face, element('span', 'ss-date-clock-hand')); hand.setAttribute('aria-hidden', 'true');
            append(face, element('span', 'ss-date-clock-pivot')).setAttribute('aria-hidden', 'true');
            function number(value, angle, radius, label) {
                var node = action(face, 'ss-date-clock-number' + (radius === 25 ? ' ss-date-clock-inner' : ''), label, function () {
                    setClock(value); if (hours) { picker.clock = 'minutes'; draw(); focusClock(); }
                });
                node.setAttribute('data-clock-value', String(value)); node.setAttribute('aria-label', t('timeline.calendar_' + (hours ? 'hour' : 'minute')) + ': ' + label); node.setAttribute('tabindex', '-1');
                var radians = angle * Math.PI / 180; node.style.left = (50 + radius * Math.sin(radians)) + '%'; node.style.top = (50 - radius * Math.cos(radians)) + '%';
            }
            for (var index = 0; index < 12; index += 1) {
                if (hours) { var outer = index || (format.hour12 ? 12 : 0); number(outer, index * 30, 40, outer === 0 ? '00' : String(outer)); if (!format.hour12) { number(index + 12, index * 30, 25, datePad(index + 12)); } }
                else { number(index * 5, index * 30, 40, datePad(index * 5)); }
            }
            face.onmousedown = function (event) {
                if (event.button !== 0) { return; }
                var target = event.target; while (target && target !== face) { if (target.tagName === 'BUTTON') { return; } target = target.parentNode; }
                event.preventDefault(); focusControl(face); picker.dragging = true; clockPoint(event);
            };
            face.onkeydown = function (event) {
                var key = event.key || event.keyCode, delta = key === 'ArrowLeft' || key === 37 || key === 'ArrowDown' || key === 40 ? -1 : key === 'ArrowRight' || key === 39 || key === 'ArrowUp' || key === 38 ? 1 : null;
                var value = hours ? picker.hour : picker.minute, max = hours ? 24 : 60;
                if (delta !== null) {
                    event.preventDefault(); event.stopPropagation();
                    for (var step = 1; step < max; step += 1) {
                        var nextValue = (value + delta * step + max * step) % max;
                        if (hours ? hourAvailable(nextValue) : validTime(hourMinute(picker.hour, nextValue))) {
                            if (hours) { chooseHour(nextValue); updateTime(); updateHand(); } else { setClock(nextValue); } break;
                        }
                    }
                }
                if (key === 'Home' || key === 36 || key === 'End' || key === 35) {
                    event.preventDefault(); event.stopPropagation();
                    var first = key === 'Home' || key === 36;
                    for (var index = 0; index < max; index += 1) {
                        var endpoint = first ? index : max - index - 1;
                        if (hours ? hourAvailable(endpoint) : validTime(hourMinute(picker.hour, endpoint))) {
                            if (hours) { chooseHour(endpoint); updateTime(); updateHand(); } else { setClock(endpoint); } break;
                        }
                    }
                }
                if (key === 'Enter' || key === 13 || key === ' ' || key === 32) { event.preventDefault(); event.stopPropagation(); picker.clock = hours ? 'minutes' : 'hours'; draw(); focusClock(); }
            };
            updateHand();
        }
        function cancelClockDrag() { picker.dragging = false; }
        function dragClock(event) {
            if (!live() || !picker.dragging) { return; }
            if (primaryButtonMissing(event)) { cancelClockDrag(); return; }
            event.preventDefault(); clockPoint(event);
        }
        function releaseClock(event) {
            if (!picker.dragging || otherButtonReleased(event)) { return; }
            cancelClockDrag();
            if (live() && picker.clock === 'hours') { picker.clock = 'minutes'; draw(); focusClock(); }
        }
        document.addEventListener('mousemove', dragClock, true);
        document.addEventListener('mouseup', releaseClock, true);
        window.addEventListener('blur', cancelClockDrag);
        picker.removeDrag = function () {
            document.removeEventListener('mousemove', dragClock, true);
            document.removeEventListener('mouseup', releaseClock, true);
            window.removeEventListener('blur', cancelClockDrag);
        };
        function updateTime() {
            hour.querySelector('.ss-control-label').textContent = datePad(format.hour12 ? picker.hour % 12 || 12 : picker.hour);
            minute.querySelector('.ss-control-label').textContent = datePad(picker.minute);
            hour.setAttribute('aria-label', t('timeline.calendar_hour') + ': ' + hour.textContent); minute.setAttribute('aria-label', t('timeline.calendar_minute') + ': ' + minute.textContent);
            hour.setAttribute('aria-pressed', String(picker.clock === 'hours')); minute.setAttribute('aria-pressed', String(picker.clock === 'minutes'));
            periodButtons.forEach(function (node, index) {
                node.setAttribute('aria-pressed', String(index === (picker.hour < 12 ? 0 : 1)));
                var usable = false; for (var value = index * 12; value < index * 12 + 12; value += 1) { usable = usable || hourAvailable(value); }
                unavailable(node, !usable);
            });
            unavailable(apply, !validTime(hourMinute(picker.hour, picker.minute)));
        }
        function draw() {
            if (!live()) { return; }
            limits = options.bounds();
            clear(body); clear(clockBody); picker.dragging = false;
            monthTitle.querySelector('.ss-control-label').textContent = format.months[picker.month - 1] || datePad(picker.month);
            yearTitle.querySelector('.ss-control-label').textContent = String(picker.year);
            monthTitle.setAttribute('aria-label', t('timeline.calendar_month') + ': ' + monthTitle.textContent); yearTitle.setAttribute('aria-label', t('timeline.calendar_year') + ': ' + picker.year);
            monthTitle.setAttribute('aria-expanded', String(picker.mode === 'months')); yearTitle.setAttribute('aria-expanded', String(picker.mode === 'years'));
            previous.style.visibility = next.style.visibility = picker.mode === 'days' ? 'visible' : 'hidden';
            var before = new Date(picker.year, picker.month - 2, 1), after = new Date(picker.year, picker.month, 1);
            unavailable(previous, !available(before.getFullYear(), before.getMonth() + 1));
            unavailable(next, !available(after.getFullYear(), after.getMonth() + 1));
            if (picker.mode === 'days') { drawDays(); }
            else if (picker.mode === 'months' || picker.mode === 'years') { drawOptions(picker.mode); }
            drawClock();
            updateTime(); positionDatePicker();
        }
        var apply = action(footer, 'ss-custom-date-apply', t('timeline.custom_apply'), function () {
            var timestamp = customDateParts(picker.year, picker.month, picker.day, picker.hour, picker.minute);
            if (!validTime(timestamp)) {
                fail(t(timestamp > Date.now() / 1000 ? 'timeline.custom_future' : options.invalidKey || 'timeline.custom_invalid'));
                return;
            }
            if (options.apply(timestamp)) { closeDatePicker(true); }
            else { fail(state.actionError || t('timeline.custom_invalid')); }
        });
        apply.id = 'ss-custom-date-apply-' + field;
        action(footer, 'ss-date-picker-cancel', t('cancel'), function () { closeDatePicker(true); });
        picker.node.onkeydown = function (event) {
            if (event.key !== 'Tab' && event.keyCode !== 9) { return; }
            var choices = Array.prototype.filter.call(picker.node.querySelectorAll('button,[role="slider"]'), function (node) { return !node.disabled && node.getAttribute('tabindex') !== '-1' && node.offsetWidth > 0 && node.style.visibility !== 'hidden'; });
            var first = choices[0], last = choices[choices.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); focusControl(last); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); focusControl(first); }
        };
        draw(); focusDay();
    }
    function renderTimeline(timeline, disabled) {
        var timelineScope = !!timeline && state.scope === 'manual';
        var visible = timelineScope && !disabled;
        nodes.started.style.display = timelineScope ? 'none' : 'block';
        nodes.timeline.style.display = visible ? 'flex' : 'none';
        if (!visible) { closeDatePicker(false); return; }
        var points = timeline.time_points || [], names = timeline.time_point_names || {}, account = state.payload.account_key;
        var rangeKey = JSON.stringify([state.payload.account_key, timeline.from_point, timeline.to_point, timeline.from_date, timeline.to_date]);
        if (rangeKey !== state.customRangeKey) { state.customDates = {}; state.customRangeKey = rangeKey; }
        ['from', 'to'].forEach(function (field) {
            if (timeline[field + '_point'] === '__custom__' && !state.customDates[field]) {
                state.customDates[field] = {value:customDateText(timeline[field + '_date'])};
            }
            var draft = state.customDates[field], format = dateLocale();
            if (draft && JSON.stringify(draft.format) !== JSON.stringify(format)) {
                var timestamp = draft.format ? customDateValue(draft.value, draft.format) : null;
                draft.value = timestamp === null ? customDateMask(draft.value, format) : customDateText(timestamp, format);
                draft.format = format;
            }
        });
        var signature = JSON.stringify([points, names, rangeKey, !!state.customDates.from, !!state.customDates.to, document.documentElement.getAttribute('lang'), dateLocale()]);
        if (state.timelineSignature === signature) { return; }
        state.timelineSignature = signature;
        if (state.openSelect && state.openSelect.timeline) { closeSelect(false); }
        closeDatePicker(false);
        ['from', 'to'].forEach(function (field) {
            var from = field === 'from', selected = state.customDates[field] ? '__custom__' : timeline[field + '_point'] || '';
            var label = t('timeline.' + field);
            var choices = [['', t(from ? 'timeline.beginning' : 'timeline.now')]];
            points.forEach(function (point, index) {
                choices.push([point[0], names[point[0]] || '#' + (index + 1) + ' · ' + date(point[1], false)]);
            });
            choices.push(['__custom__', t('timeline.custom')]);
            var holder = document.getElementById('ss-timeline-' + field);
            clear(holder);
            var control = makeSelect('timeline-' + field, holder, choices, function (value) {
                if (value === '__custom__') {
                    if (!state.customDates[field]) { state.customDates[field] = {value:customDateText(timeline[field + '_date'])}; }
                    state.timelineSignature = null;
                    renderTimeline(timeline, false);
                    var dateInput = document.getElementById('ss-custom-date-' + field);
                    focusControl(dateInput); if (dateInput && typeof dateInput.select === 'function') { dateInput.select(); }
                    queueResize();
                } else if (value !== selected) { applyTimelineRange(timeline, field, value, account); }
            });
            control.trigger.setAttribute('aria-label', label);
            control.menu.setAttribute('aria-label', label);
            // The opposite draft can change without remounting either editor.
            // Read its live bound whenever this list is opened.
            control.beforeOpen = function () {
                updateTimelinePointChoices(timeline, from, points, control.options);
            };
            control.beforeOpen();
            choices.forEach(function (choice, index) {
                control.options[index].title = choice[1];
                control.options[index].querySelector('.ss-control-label').textContent = choice[1];
                control.options[index].setAttribute('aria-selected', String(choice[0] === selected));
                if (choice[0] === selected) { control.label.textContent = choice[1]; control.trigger.title = choice[1]; }
            });
            if (selected === '__custom__') {
                var row = element('div', 'ss-date-editor'); holder.insertBefore(row, control.trigger);
                var input = append(row, element('input', 'ss-control ss-custom-date'));
                input.id = 'ss-custom-date-' + field;
                input.type = 'text'; input.maxLength = dateLocale().hour12 ? 84 : 16; input.value = state.customDates[field].value;
                input.setAttribute('inputmode', dateLocale().hour12 ? 'text' : 'numeric'); input.setAttribute('autocomplete', 'off'); input.setAttribute('spellcheck', 'false');
                input.setAttribute('placeholder', customDatePlaceholder());
                input.setAttribute('aria-label', label + ' · ' + t('timeline.custom'));
                input.setAttribute('aria-describedby', 'ss-custom-date-error-' + field);
                input.setAttribute('role', 'combobox'); input.setAttribute('aria-haspopup', 'listbox'); input.setAttribute('aria-expanded', 'false');
                input.setAttribute('aria-controls', control.menu.id); input.title = customDatePlaceholder() + ' · ' + t('timeline.custom_enter'); control.input = input;
                row.appendChild(control.trigger); control.trigger.className += ' ss-date-menu'; control.trigger.setAttribute('role', 'button');
                control.trigger.setAttribute('aria-label', label + ' · ' + t('timeline.point_menu')); control.trigger.title = t('timeline.point_menu');
                var calendar = append(row, element('button', 'ss-control ss-button ss-date-calendar')); calendar.type = 'button';
                calendar.id = 'ss-custom-date-calendar-' + field;
                calendar.setAttribute('aria-label', label + ' · ' + t('timeline.calendar')); calendar.title = t('timeline.calendar');
                calendar.setAttribute('aria-haspopup', 'dialog'); calendar.setAttribute('aria-expanded', 'false'); calendar.setAttribute('aria-controls', 'ss-date-picker-' + field);
                append(calendar, element('span', 'ss-date-calendar-icon')).setAttribute('aria-hidden', 'true');
                var error = append(holder, element('div', 'ss-custom-date-error'));
                error.id = 'ss-custom-date-error-' + field; error.setAttribute('data-field', field); error.setAttribute('role', 'alert');
                error.style.display = 'none';
                input.oninput = function (event) {
                    if (state.destroyed || state.payload.account_key !== account || !state.customDates[field] || !root.contains(input)) { return; }
                    if (!event || !event.isComposing) { maskDateInput(input); }
                    state.customDates[field].value = input.value; state.customDates[field].format = dateLocale();
                    input.removeAttribute('aria-invalid'); error.textContent = ''; error.style.display = 'none';
                };
                calendar.onclick = function () {
                    openDatePicker(field, holder, calendar, {focusTarget:input, account:account, label:label,
                        timestamp:customDateValue(input.value), bounds:function () { return customDateBounds(timeline, field); },
                        invalidKey:'timeline.custom_order', error:function (message) { timelineError(field, message); },
                        apply:function (timestamp) {
                            input.value = customDateText(timestamp); input.oninput({});
                            return applyTimelineRange(timeline, field, '__custom__', account);
                        }});
                };
                input.onkeydown = function (event) {
                    deleteDateSeparator(input, event);
                    if ((event.key === 'Enter' || event.keyCode === 13) && !event.isComposing) {
                        event.preventDefault(); event.stopPropagation(); applyTimelineRange(timeline, field, '__custom__', account);
                    }
                    if (event.altKey && (event.key === 'ArrowDown' || event.keyCode === 40)) {
                        event.preventDefault(); event.stopPropagation(); control.open();
                    }
                    if (event.key === 'F4' || event.keyCode === 115) {
                        event.preventDefault(); event.stopPropagation(); calendar.onclick();
                    }
                };
            }
        });
    }
    document.addEventListener('mousedown',outsideSelect);
    document.addEventListener('mousedown', outsideDatePicker, true);
    document.addEventListener('keydown', datePickerKey, true);
    window.addEventListener('resize', positionDatePicker);
    var mapPreviewTarget = null;
    var mapPreview = append(root, element('div', 'ss-map-preview'));
    mapPreview.id = 'ss-map-preview'; mapPreview.setAttribute('role', 'tooltip');
    var mapPreviewImage = append(mapPreview, element('div', 'ss-map-preview-image'));
    mapPreviewImage.setAttribute('role', 'img');
    function hideMapPreview() {
        if (mapPreviewTarget) {
            if (mapPreviewTarget.getAttribute('aria-describedby') === mapPreview.id) { mapPreviewTarget.removeAttribute('aria-describedby'); }
            mapPreviewTarget.setAttribute('aria-expanded', 'false');
        }
        mapPreviewTarget = null;
        mapPreview.style.display = 'none'; mapPreviewImage.style.backgroundImage = '';
    }
    function mapPreviewAncestor(target) {
        while (target && target !== root) {
            if (target.nodeType === 1 && target.hasAttribute('data-ss-map-preview')) { return target; }
            target = target.parentNode;
        }
        return null;
    }
    function showMapPreview(target) {
        if (!target || state.destroyed || (state.group !== 'maps' && state.group !== 'battles') || state.dialog || state.resize || state.dragging || !root.contains(target)) { hideMapPreview(); return; }
        if (target === mapPreviewTarget) { return; }
        hideMapPreview(); hideHelp();
        var bounds = root.getBoundingClientRect(), anchor = target.getBoundingClientRect(), scale = state.nativeScale || 1;
        var gap = 8 * scale;
        var frameX = 2 * scale, frameY = frameX, source = target.getAttribute('data-ss-map-preview') || '';
        if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
            try {
                var style = window.getComputedStyle(mapPreview);
                var horizontal = parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
                var vertical = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
                if (isFinite(horizontal) && horizontal >= 0) { frameX = horizontal; }
                if (isFinite(vertical) && vertical >= 0) { frameY = vertical; }
            } catch (error) { /* Keep the shipped native frame while styles mount. */ }
        }
        if (!(anchor.width > 1) || !(anchor.height > 1) || !(bounds.width > gap * 2 + frameX) || !(bounds.height > gap * 2 + frameY)) { return; }
        // Use the reviewed category defaults (8:5 loading art, 5:3 small
        // icons, square lobby maps), not the unrelated thumbnail frame.
        // Decorative loading art may crop edge variants; tactical and unknown
        // images always retain contain, so no part of a minimap is discarded.
        var aspect = anchor.width / anchor.height;
        var decorative = target.getAttribute('data-ss-map-preview-mode') !== 'minimap' &&
            source.indexOf('img://gui/maps/icons/map/screen/') === 0;
        if (target.getAttribute('data-ss-map-preview-mode') === 'minimap' ||
                /^img:\/\/gui\/maps\/icons\/map\/[A-Za-z0-9_-]+\.(png|dds)$/i.test(source)) { aspect = 1; }
        else if (decorative) { aspect = 8 / 5; }
        else if (source.indexOf('img://gui/maps/icons/map/small/') === 0) { aspect = 5 / 3; }
        var width = Math.min(anchor.width * 4, bounds.width - gap * 2,
            (bounds.height - gap * 2 - frameY) * aspect + frameX);
        var height = (width - frameX) / aspect + frameY;
        if (!(width > frameX) || !(height > frameY)) { return; }
        var left = anchor.right - bounds.left + gap;
        if (left + width > bounds.width - gap) { left = anchor.left - bounds.left - width - gap; }
        var top = anchor.top - bounds.top;
        mapPreviewTarget = target;
        mapPreview._ssAnchorTop = anchor.top;
        target.setAttribute('aria-describedby', mapPreview.id); target.setAttribute('aria-expanded', 'true');
        var label = t('maps.preview', [target.getAttribute('aria-label') || '']);
        mapPreview.setAttribute('aria-label', label); mapPreviewImage.setAttribute('aria-label', label);
        mapPreviewImage.style.backgroundImage = 'url("' + source + '")';
        mapPreviewImage.style.backgroundSize = decorative ? 'cover' : 'contain';
        mapPreview.style.width = width + 'px'; mapPreview.style.height = height + 'px';
        mapPreview.style.left = Math.max(gap, Math.min(left, bounds.width - width - gap)) + 'px';
        mapPreview.style.top = Math.max(gap, Math.min(top, bounds.height - height - gap)) + 'px';
        mapPreview.style.display = 'block';
    }
    function hoverMapPreview(event) { showMapPreview(mapPreviewAncestor(event.target)); }
    function leaveMapPreview(event) {
        if (mapPreviewAncestor(event.relatedTarget) !== mapPreviewTarget) { hideMapPreview(); }
    }
    function hideScrolledMapPreview() {
        // A queued scroll event can arrive after hover has already used the
        // new position. Retire the tooltip only when its anchor has moved.
        if (mapPreviewTarget && mapPreviewTarget.getBoundingClientRect().top !== mapPreview._ssAnchorTop) { hideMapPreview(); }
    }
    function mapPreviewKey(event) {
        if (mapPreviewTarget && (event.key === 'Escape' || event.keyCode === 27)) {
            event.preventDefault(); event.stopPropagation(); hideMapPreview();
        }
    }
    root.addEventListener('mouseover', hoverMapPreview);
    root.addEventListener('mouseout', leaveMapPreview);
    root.addEventListener('focusin', hoverMapPreview);
    root.addEventListener('focusout', leaveMapPreview);
    root.addEventListener('keydown', mapPreviewKey);
    nodes.scroll.addEventListener('scroll', hideScrolledMapPreview);
    window.addEventListener('blur', hideMapPreview);
    window.addEventListener('resize', hideMapPreview);
    function nativeVisualSource(src, kind) {
        var prefix = kind === 'vehicle' ? 'img://gui/maps/icons/vehicle/' : 'img://gui/maps/icons/map/';
        if (typeof src !== 'string' || src.indexOf(prefix) !== 0 || src.length <= prefix.length) { return null; }
        var path = src.slice(prefix.length);
        if (/[^A-Za-z0-9_./-]/.test(path) || /(^|\/)\.{1,2}(\/|$)/.test(path) ||
                path.indexOf('//') !== -1 || !/\.(png|dds)$/i.test(path)) { return null; }
        return src;
    }
    function appendVisual(parent, item, decorative) {
        var visual = item.visual;
        if (!visual || (visual.kind !== 'vehicle' && visual.kind !== 'map')) { return; }
        var src = nativeVisualSource(visual.src, visual.kind);
        /* URLs come from the native R/backport resolver, which checks ResMgr.isFile.
           UI accepts only these local asset families; no remote URLs or CSS escapes. */
        if (!src) { return; }
        var thumb = append(parent, element('div', 'ss-group-thumb'));
        if (decorative) { thumb.setAttribute('aria-hidden', 'true'); }
        else {
            thumb.setAttribute('role', 'img');
            thumb.setAttribute('aria-label', String(visual.alt || item.name || ''));
        }
        /* Gameface supports background sizing, not object-fit. Decorative map
           photos fill their fixed thumbnail; tactical maps stay complete. */
        thumb.style.backgroundImage = 'url("' + src + '")';
        if (visual.kind === 'map' && /^img:\/\/gui\/maps\/icons\/map\/(small|screen)\//.test(src)) {
            thumb.style.backgroundSize = 'cover';
        }
        if (visual.kind === 'map' && !decorative) {
            var preview = nativeVisualSource(visual.preview_src, 'map');
            thumb.setAttribute('data-ss-map-preview', preview || src);
            thumb.setAttribute('data-ss-map-preview-mode', preview && visual.preview_mode === 'minimap' ? 'minimap' : 'image');
            thumb.setAttribute('tabindex', '0');
            thumb.setAttribute('aria-controls', mapPreview.id); thumb.setAttribute('aria-expanded', 'false');
        }
        return thumb;
    }
    function appendBattleMap(parent, item) {
        if (!item.map_visual || item.map_visual.kind !== 'map') { return; }
        var visual = element('div', 'ss-battle-map-visual');
        var thumb = appendVisual(visual, {name:item.map, visual:item.map_visual});
        if (!thumb) { return; }
        thumb.className += ' ss-battle-map-thumb';
        var name = String(item.map || item.map_visual.alt || t('unknown.map'));
        var caption = append(visual, element('span', 'ss-battle-map-label', name));
        caption.title = name; caption.setAttribute('aria-hidden', 'true');
        append(parent, visual);
        return visual;
    }
    var bonusLabels = {
        eventCredits:'event.credits', eventXP:'event.xp', eventFreeXP:'event.free_xp',
        eventCrystal:'event.bonds',
        boosterCredits:'reserve.credits', boosterXP:'reserve.xp', boosterFreeXP:'reserve.free_xp',
        boosterTMenXP:'reserve.crew_xp', orderCredits:'clan.credits', orderXP:'clan.xp',
        orderFreeXP:'clan.free_xp', orderTMenXP:'clan.crew_xp',
        wotPlusCredits:'plus.credits', wotPlusXP:'plus.xp', wotPlusFreeXP:'plus.free_xp',
        wotPlusCrewXP:'plus.crew_xp', premiumVehicleXP:'premium_vehicle.xp', squadXP:'platoon.xp',
        dailyXPFactor10:'daily', additionalXPFactor10:'additional',
        appliedPremiumCreditsFactor100:'premium.credits', appliedPremiumXPFactor100:'premium.xp',
        appliedPremiumTmenXPFactor100:'premium.crew_xp',
        premiumCredits:'premium.credits', premiumXP:'premium.xp',
        premiumFreeXP:'premium.free_xp', premiumCrewXP:'premium.crew_xp'
    };
    var premiumBonusFactors = {premiumCredits:'appliedPremiumCreditsFactor100',
        premiumXP:'appliedPremiumXPFactor100', premiumFreeXP:'appliedPremiumXPFactor100',
        premiumCrewXP:'appliedPremiumTmenXPFactor100'};
    function battleBonusAmounts(battle) {
        var source = (battle.details || {}).bonuses || {}, bonuses = {}, key;
        for (key in source) { if (Object.prototype.hasOwnProperty.call(source, key)) { bonuses[key] = source[key]; } }
        // Older records retained original combat XP and sometimes original
        // credits. Received totals already include bonuses and cannot be used.
        var stats = battle.stats || {}, credits = (stats.currencies || {}).credits || {}, xp = stats.xp_base || {};
        [['premiumCredits', credits.income_base_count === 1 ? credits.income_base : null],
         ['premiumXP', xp.count === 1 ? xp.sum : null]].forEach(function (entry) {
            var field = entry[0], base = entry[1], factor = bonuses[premiumBonusFactors[field]];
            if (hasNumber(bonuses[field]) || !hasNumber(base) || base < 0 || base > 1000000000000 || Math.floor(base) !== base ||
                    !hasNumber(factor) || factor <= 100 || factor > 10000 || Math.floor(factor) !== factor) { return; }
            var delta = Math.floor(base / 100) * factor + Math.floor(((base % 100) * factor + 50) / 100) - base;
            if (delta <= 1000000000000) { bonuses[field] = delta; }
        });
        return bonuses;
    }
    function rewardRow(table, text) {
        var row = append(table, element('div', 'ss-more-value'));
        row.setAttribute('role', 'row');
        // Catalog reward messages use a label followed by a colon and amount.
        // Keep that localized wording while aligning the two cells for scanning.
        var separator = text.indexOf(':');
        if (separator >= 0) {
            var label = append(row, element('div', 'ss-more-label', text.slice(0, separator + 1)));
            label.setAttribute('role', 'rowheader');
            append(row, element('div', 'ss-more-amount', text.slice(separator + 1))).setAttribute('role', 'cell');
        } else {
            var value = append(row, element('div', 'ss-more-amount ss-more-total', text));
            value.setAttribute('role', 'cell');
            value.setAttribute('aria-colspan', '2');
        }
    }
    function rewardTable(parent, className) {
        // Gameface does not render HTML table tags. Use supported block/flex
        // elements and expose the same row and cell structure to accessibility.
        var table = append(parent, element('div', 'ss-more-table' + (className ? ' ' + className : '')));
        table.setAttribute('role', 'table');
        var body = append(table, element('div', 'ss-more-body'));
        body.setAttribute('role', 'rowgroup');
        return body;
    }
    function missionProgress(status, mission) {
        var terminal = ['completed', 'honors', 'failed', 'reset'].indexOf(mission.status) >= 0;
        var objectives = Array.isArray(mission.objectives) ? mission.objectives.slice(0, 12).filter(function (item) {
            return item && ['battles', 'vehicles', 'damage', 'kills', 'xp', 'seconds', 'counter'].indexOf(item.unit) >= 0;
        }) : [];
        var meaningful = objectives.some(function (item) {
            return item && (hasNumber(item.delta) || hasNumber(item.after));
        });
        if (terminal) { status.textContent = t('more.mission.' + mission.status); }
        else if (mission.progress_state === 'unchanged') { status.textContent = t('more.progress.none'); }
        else if (mission.progress_state === 'changed' && meaningful) { status.textContent = ''; }
        else { status.textContent = t('more.progress.unavailable'); }
        function amount(value) {
            return Math.floor(value) === value ? number(value) : value.toFixed(1).replace('.', t('format.decimal'));
        }
        objectives.forEach(function (item) {
            if (!item || ['battles', 'vehicles', 'damage', 'kills', 'xp', 'seconds', 'counter'].indexOf(item.unit) < 0) { return; }
            var label = typeof item.label === 'string' && item.label ? item.label : t('more.progress.unit.' + item.unit);
            var delta = hasNumber(item.delta) ? (item.delta > 0 ? '+' : item.delta < 0 ? '−' : '') + amount(Math.abs(item.delta)) : null;
            var text;
            if (hasNumber(item.after) && hasNumber(item.target) && item.target > 0) {
                text = t('more.progress.target', [label, amount(item.after), amount(item.target)]);
                if (delta !== null) { text += ' (' + delta + ')'; }
                if (item.unit === 'counter') { text += ' · ' + rate(item.after * 100 / item.target); }
            } else if (hasNumber(item.before) && hasNumber(item.after) && delta !== null) {
                text = t('more.progress.range', [label, amount(item.before), amount(item.after), delta]);
            } else if (delta !== null) { text = t('more.progress.change', [label, delta]); }
            else if (hasNumber(item.after)) { text = label + ': ' + amount(item.after); }
            if (text) {
                var line = append(status, element('div', 'ss-more-objective', text));
                line.setAttribute('data-unit', item.unit);
            }
        });
        if (!objectives.length && hasNumber(mission.before) && hasNumber(mission.after)) {
            var key = mission.progress_kind === 'vehicles' ? 'more.progress.vehicles' : 'more.progress';
            append(status, element('div', 'ss-more-mission-progress', t(key, [number(mission.before), number(mission.after)])));
        }
    }
    function renderBattleMore(panel, battle) {
        var data = battle.details || {}, points = data.pass_points || {};
        var missions = data.missions || {}, ids = Object.keys(missions);
        var bonuses = battleBonusAmounts(battle);
        if (hasNumber(points.credited) || ['battle', 'missions', 'vehicle'].some(function (key) { return hasNumber(points[key]); })) {
            var pass = append(panel, element('div', 'ss-more-reward-block ss-more-pass-block'));
            append(pass, element('h3', 'ss-more-title', t('more.pass')));
            var passTable = rewardTable(pass, 'ss-more-pass');
            if (hasNumber(points.credited)) { rewardRow(passTable, t('more.pass.total', [number(points.credited)])); }
            ['battle', 'missions', 'vehicle'].forEach(function (key) {
                if (points[key] > 0 || (!hasNumber(points.credited) && hasNumber(points[key]))) {
                    rewardRow(passTable, t('more.pass.' + key, [number(points[key])]));
                }
            });
        }
        var keys = Object.keys(bonusLabels).filter(function (key) { return hasNumber(bonuses[key]); });
        var hasBonuses = keys.length || battle.xp_bonus_applied;
        var detailColumns = ids.length || hasBonuses ? append(panel, element('div', 'ss-more-columns ss-more-columns-stacked')) : null;
        // Keep the reading order stable when either section is absent or wraps.
        var bonusBlock = hasBonuses ? append(detailColumns,
            element('div', 'ss-more-reward-block ss-more-bonus-block')) : null;
        if (ids.length) {
            var missionBlock = append(detailColumns, element('div', 'ss-more-mission-block'));
            missionBlock._ssMissionCount = ids.length;
            append(missionBlock, element('h3', 'ss-more-title', t('more.missions')));
            if (data.active_crucible && ids.indexOf(data.active_crucible) > 0) {
                ids.splice(ids.indexOf(data.active_crucible), 1);
                ids.unshift(data.active_crucible);
            }
            var missionTable = rewardTable(missionBlock, 'ss-more-missions');
            ids.forEach(function (id) {
                var mission = missions[id], kind = mission.kind || 'other';
                var row = append(missionTable, element('div', 'ss-more-mission'));
                row.setAttribute('role', 'row');
                var kindKey = 'more.kind.' + kind, kindLabel = t(kindKey);
                if (kindLabel === kindKey) { kindLabel = t('more.kind.other'); }
                var title = typeof mission.name === 'string' ? mission.name.trim() : '';
                if (title === id) { title = ''; }
                var metadata = title ? [kindLabel] : [];
                if (mission.operation) { metadata.push(mission.operation); }
                if (hasNumber(mission.stage)) { metadata.push(t('more.stage', [number(mission.stage)])); }
                if (id === data.active_crucible) { metadata.push(t('more.active')); }
                var identity = append(row, element('div', 'ss-more-mission-name'));
                identity.setAttribute('role', 'rowheader');
                append(identity, element('strong', '', title || kindLabel));
                if (metadata.length) { append(identity, element('div', 'ss-more-caption', metadata.join(' · '))); }
                var status = append(row, element('div', 'ss-more-mission-status',
                    t('more.mission.' + (mission.status || 'observed'))));
                status.setAttribute('role', 'cell');
                missionProgress(status, mission);
                if (mission.description) { append(row, element('div', 'ss-more-mission-description ss-more-caption', mission.description)); }
            });
        }
        if (bonusBlock) {
            append(bonusBlock, element('h3', 'ss-more-title', t('more.bonuses')));
            var columns = ['finance.credits', 'more.column.xp', 'more.column.free_xp', 'more.column.crew_xp', 'finance.bonds'];
            var premiumSource = ['premiumCredits', 'premiumXP', 'premiumFreeXP', 'premiumCrewXP'];
            var sources = [
                ['eventCredits', 'eventXP', 'eventFreeXP', null, 'eventCrystal'],
                ['boosterCredits', 'boosterXP', 'boosterFreeXP', 'boosterTMenXP'],
                ['orderCredits', 'orderXP', 'orderFreeXP', 'orderTMenXP'],
                ['wotPlusCredits', 'wotPlusXP', 'wotPlusFreeXP', 'wotPlusCrewXP'],
                [null, 'premiumVehicleXP'], [null, 'squadXP'],
                premiumSource,
                [null, 'dailyXPFactor10'], [null, 'additionalXPFactor10']
            ].filter(function (source) { return source.some(function (key) {
                return key && (hasNumber(bonuses[key]) || source === premiumSource && bonuses[premiumBonusFactors[key]] > 100);
            }); });
            var visible = columns.map(function (label, index) {
                return sources.some(function (source) { return source[index] && (hasNumber(bonuses[source[index]]) ||
                    source === premiumSource && bonuses[premiumBonusFactors[source[index]]] > 100); });
            });
            var longBonus = sources.some(function (source) {
                return source.some(function (key, index) {
                    return key && key.indexOf('Factor') < 0 && hasNumber(bonuses[key]) &&
                        Math.abs(bonuses[key]) >= (index === 1 ? 1000 : 1000000);
                });
            });
            if (longBonus) { bonusBlock.className += ' ss-long-bonus-values'; }
            function bonusOutput(key) {
                var value = key && bonuses[key];
                var divisor = key && (key.slice(-9) === 'Factor100' ? 100 : key.slice(-8) === 'Factor10' ? 10 : null);
                return hasNumber(value) ? (divisor ? '\u00d7' + String(value / divisor).replace('.', t('format.decimal')) : signed(value)) : t('format.missing');
            }
            // Reserve complete formatted amounts and unbroken heading words.
            // The source remains beside this strip whenever the card can fit it.
            var widths = columns.map(function (label, index) {
                if (!visible[index]) { return 0; }
                var words = t(label).split(/[\s\-\u2010-\u2015]+/), longest = 0;
                words.forEach(function (word) { longest = Math.max(longest, word.length); });
                var width = Math.max([60, 36, 42, 50, 42][index], longest * 6 + 6);
                sources.forEach(function (source) { width = Math.max(width, bonusOutput(source[index]).length * 7 + 6); });
                return Math.ceil(width);
            });
            var valuesWidth = widths.reduce(function (total, width) { return total + width; }, 0);
            var bonusWidth = longBonus ? 486 : Math.max(308, Math.min(486, 124 + valuesWidth));
            bonusBlock.style.width = bonusWidth + 'rem';
            bonusBlock.setAttribute('data-bonus-width', String(bonusWidth));
            bonusBlock.setAttribute('data-resource-count', String(visible.filter(function (value) { return value; }).length));
            var bonusTable = sources.length ? rewardTable(bonusBlock, 'ss-more-bonuses' + (longBonus ? ' ss-long-bonus-values' : '')) : null;
            var factors = null;
            if (sources.length) {
                var heading = append(bonusTable, element('div', 'ss-bonus-row ss-bonus-head'));
                heading.setAttribute('role', 'row');
                append(heading, element('div', 'ss-bonus-label', t('more.bonuses'))).setAttribute('role', 'columnheader');
                var headings = append(heading, element('div', 'ss-bonus-values'));
                headings.setAttribute('role', 'presentation'); headings.style.flexBasis = valuesWidth + 'rem';
                columns.forEach(function (label, index) {
                    if (visible[index]) {
                        var cell = append(headings, element('div', 'ss-bonus-number ss-bonus-column-' + index, t(label)));
                        cell.setAttribute('role', 'columnheader'); cell.style.flexBasis = widths[index] + 'rem';
                    }
                });
                sources.forEach(function (source) {
                    var first = source.filter(function (key) { return key && hasNumber(bonuses[key]); })[0] || source[0];
                    var caption = t('more.bonus.' + bonusLabels[first], ['']);
                    var separator = caption.indexOf(':');
                    var row = append(bonusTable, element('div', 'ss-bonus-row'));
                    row.setAttribute('role', 'row');
                    row.setAttribute('data-bonus-source', source === premiumSource ? 'premium' : first);
                    append(row, element('div', 'ss-bonus-label', separator >= 0 ? caption.slice(0, separator) : caption)).setAttribute('role', 'rowheader');
                    var values = append(row, element('div', 'ss-bonus-values'));
                    values.setAttribute('role', 'presentation'); values.style.flexBasis = valuesWidth + 'rem';
                    columns.forEach(function (label, index) {
                        if (!visible[index]) { return; }
                        var key = source[index];
                        var divisor = key && (key.slice(-9) === 'Factor100' ? 100 : key.slice(-8) === 'Factor10' ? 10 : null);
                        var cell = append(values, element('div', 'ss-bonus-number ss-bonus-column-' + index + (divisor ? ' ss-bonus-factor' : ''), bonusOutput(key)));
                        cell.setAttribute('role', 'cell'); cell.style.flexBasis = widths[index] + 'rem';
                    });
                });
            }
            if (battle.xp_bonus_applied && !hasNumber(bonuses.additionalXPFactor10)) {
                if (!factors) { factors = rewardTable(bonusBlock, 'ss-more-factors'); }
                rewardRow(factors, t('more.bonus.applied'));
            }
        }
        if (data.suicide) { append(panel, element('p', 'ss-more-caption', t('more.suicide'))); }
        if (!panel.firstChild) { append(panel, element('p', '', t('more.empty'))); }
    }
    var missionTwoColumnWidth = 440;
    function layoutMissionRows(missions, width) {
        if (missions._ssMissionWidth === width) { return; }
        var body = missions.querySelector('.ss-more-body');
        if (!body) { return; }
        var cards = Array.prototype.slice.call(body.querySelectorAll('.ss-more-mission'));
        // Two readable mission cells fill compact cards without squeezing the
        // independent bonus matrix. Explicit rows avoid native grid/wrap gaps.
        var count = cards.length > 1 && width >= missionTwoColumnWidth ? 2 : 1, gap = 8;
        if (body.getAttribute('data-mission-columns') !== String(count)) {
            clear(body);
            var row;
            cards.forEach(function (card, index) {
                if (index % count === 0) {
                    row = append(body, element('div', 'ss-more-mission-row'));
                    row.setAttribute('role', 'presentation');
                }
                row.appendChild(card);
            });
            body.setAttribute('data-mission-columns', String(count));
        }
        cards.forEach(function (card, index) {
            var paired = count === 2 && (index % 2 === 1 || index + 1 < cards.length);
            var value = (paired ? (width - gap) / 2 : width) + 'rem';
            if (card.style.width !== value) { card.style.width = value; }
            if (card.style.flex !== '0 0 ' + value) { card.style.flex = '0 0 ' + value; }
            var margin = paired && index % 2 === 0 ? gap + 'rem' : '0rem';
            if (card.style.marginRight !== margin) { card.style.marginRight = margin; }
        });
        missions._ssMissionWidth = width;
    }
    function layoutMoreColumns(card, availableWidth) {
        var columns = card.querySelector('.ss-more-columns');
        if (!columns) { return; }
        var scale = state.nativeScale || 1, measured = columns.getBoundingClientRect().width / scale;
        // Native flex wrapping can squeeze missions to a few pixels instead of
        // moving them below a rich bonus matrix. Resolve both widths ourselves.
        var width = Math.max(1, availableWidth);
        if (measured > 1) { width = Math.min(width, measured); }
        var bonus = columns.querySelector('.ss-more-bonus-block');
        var missions = columns.querySelector('.ss-more-mission-block');
        var preferred = bonus ? Number(bonus.getAttribute('data-bonus-width')) || 308 : 0;
        var bonusWidth = Math.min(width, preferred), gap = 8;
        // Keep a longer mission list together below the bonuses if two readable
        // mission columns cannot fit beside them.
        var minimumMissionWidth = missions && missions._ssMissionCount >= 4 ? missionTwoColumnWidth : 180;
        var paired = bonus && missions && width >= preferred + gap + minimumMissionWidth;
        columns.className = 'ss-more-columns ss-more-columns-' + (paired ? 'paired' : 'stacked');
        if (bonus) {
            bonus.style.width = bonusWidth + 'rem';
            // A stacked native block may retain vertical flex semantics. Only a
            // paired row may use a horizontal width as its flex basis.
            bonus.style.flex = paired ? '0 0 ' + bonusWidth + 'rem' : '0 0 auto';
            bonus.style.marginRight = paired ? gap + 'rem' : '0rem';
        }
        if (missions) {
            var missionWidth = paired ? width - bonusWidth - gap : width;
            missions.style.width = missionWidth + 'rem';
            missions.style.flex = paired ? '0 0 ' + missionWidth + 'rem' : '0 0 auto';
            missions.style.minWidth = paired ? minimumMissionWidth + 'rem' : '0rem';
            layoutMissionRows(missions, missionWidth);
        }
    }
    function attachBattleMore(card, header, battle) {
        var button = append(header, element('button', 'ss-control ss-button ss-more-button'));
        button.type = 'button';
        button.title = t('more.button');
        append(button, element('span', 'ss-control-label', t('more.button')));
        var panel = append(card, element('div', 'ss-more-panel'));
        function show(open) {
            button.setAttribute('aria-expanded', String(open));
            button.title = t(open ? 'more.less' : 'more.button');
            button.querySelector('.ss-control-label').textContent = button.title;
            panel.style.display = open ? 'flex' : 'none';
            if (open && !panel.firstChild) { renderBattleMore(panel, battle); }
            queueResize();
        }
        button.onclick = function () {
            var open = button.getAttribute('aria-expanded') !== 'true';
            if (open) { state.openBattles['$' + battle.id] = true; }
            else { delete state.openBattles['$' + battle.id]; }
            invalidateCardFlow();
            show(open);
        };
        show(state.openBattles['$' + battle.id] === true);
    }

    function viewContext() {
        var scope = currentScope();
        var context = {account_key:state.payload.account_key, scope:scopeName(), period_id:scope.period_id};
        if (scope.order_epoch) { context.order_epoch = scope.order_epoch; }
        return context;
    }
    function sameContext(context) {
        if (state.destroyed || !state.payload || !currentScope()) { return false; }
        var current = viewContext();
        return context.account_key === current.account_key && context.scope === current.scope &&
            context.period_id === current.period_id && context.order_epoch === current.order_epoch;
    }
    function sameBattleOriginOrder(left, right) {
        return !!left && !!right && canonicalMetric(left.metric) === canonicalMetric(right.metric) &&
            ['statistic', 'direction', 'chronology'].every(function (key) { return left[key] === right[key]; });
    }
    function copyBattleOriginFeed(feed) {
        if (!feed) { return null; }
        var copy = {}, cache = {}, signatures = {};
        ['key', 'collectionKey', 'contextKey', 'revision', 'context', 'group', 'start', 'last', 'current', 'pages', 'total', 'size', 'version'].forEach(function (key) { copy[key] = feed[key]; });
        Object.keys(feed.cache).forEach(function (key) { cache[key] = feed.cache[key].slice(0); signatures[key] = feed.signatures[key]; });
        copy.cache = cache; copy.signatures = signatures; copy.pending = null; copy.error = null;
        copy.navigationPage = null; copy.navigationDeadline = null; copy.topRequested = false; copy.prependAnchor = null; copy.refreshInput = null;
        return copy;
    }
    function summaryOriginCell(source) {
        if (!source || !source.summary) { return null; }
        var found = null, metric = canonicalMetric(source.metric);
        Array.prototype.some.call(nodes.summary.querySelectorAll('[data-ss-metric]'), function (node) {
            if (canonicalMetric(node.getAttribute('data-ss-metric')) !== metric) { return false; }
            if (node.classList.contains('ss-money-value')) { found = node; return true; }
            if (node.classList.contains('ss-metric-row') && (source.statistic === 'min' || source.statistic === 'max')) {
                found = node.children[source.statistic === 'min' ? 1 : 3]; return !!found;
            }
            return false;
        });
        return found;
    }
    function summaryOriginPosition(source, viewport) {
        var cell = summaryOriginCell(source), node = cell || nodes.summary;
        var box = node.getBoundingClientRect(), summary = nodes.summary.getBoundingClientRect();
        if (!(box.width > 1) || !(box.height > 1) || !(summary.width > 1) || !(summary.height > 1)) { return null; }
        // Nested native button offset-parent values can lag or use another
        // coordinate space. Element rectangles relative to the same summary
        // cancel its scroll translation; only the direct summary origin uses
        // normal-flow geometry.
        var origin = battleLayoutOffset(nodes.summary, nodes.scroll);
        if (origin === null) { origin = nodes.scroll.scrollTop + summary.top - viewport.top; }
        return {node:node, cell:!!cell, content:origin + box.top - summary.top};
    }
    function captureBattleOrigin(source) {
        var scope = currentScope(), order = getOrder(scope), origin = {context:viewContext(), group:state.group,
            order:{}, revision:scope.data_revision, language:state.language, loadedCount:state.loadedCount,
            scroll:nodes.scroll.scrollTop / (state.nativeScale || 1), anchors:[], source:null};
        ['metric', 'statistic', 'direction', 'chronology'].forEach(function (key) { origin.order[key] = order[key]; });
        // A result revision can stage a new feed while the previous window is
        // still visible. Retain that window's extent, never its stale values.
        var feed = state.renderedFeed && state.renderedFeed.contextKey === feedContextIdentity() ? state.renderedFeed : null;
        var meta = scope.pagination && scope.pagination[state.group];
        origin.feed = copyBattleOriginFeed(feed); origin.page = feed ? feed.current : meta ? meta.page : 0;
        var viewport = nodes.scroll.getBoundingClientRect(), edge = viewport.top + pinnedFilterHeight(), scale = state.nativeScale || 1;
        var visiblePages = [];
        (state.groupCards || []).forEach(function (card) {
            var box = origin.anchors.length < 3 ? card.getBoundingClientRect() : null, section = card.parentNode;
            if (box && box.height > 0 && box.bottom > edge && box.top < viewport.bottom) {
                origin.anchors.push({id:card.getAttribute('data-group-id'), offset:(box.top - viewport.top) / scale});
                while (section && section !== nodes.groups && !section.hasAttribute('data-page-index')) { section = section.parentNode; }
                if (origin.anchors.length === 1 && section && section !== nodes.groups) { origin.page = Number(section.getAttribute('data-page-index')); }
            }
        });
        if (feed) {
            (state.cardPages || []).forEach(function (page) {
                var box = page.section.getBoundingClientRect();
                if (box.bottom > edge && box.top < viewport.bottom) { visiblePages.push(page.index); }
            });
        }
        if (source && root.contains(source)) {
            var card = source;
            while (card && card !== root && !card.hasAttribute('data-group-id')) { card = card.parentNode; }
            origin.source = {summary:nodes.summary.contains(source), card:card && card !== root ? card.getAttribute('data-group-id') : null,
                metric:source.getAttribute('data-ss-source-metric'), statistic:source.getAttribute('data-ss-extreme'),
                battle:source.getAttribute('data-battle-id'), history:source.classList.contains('ss-map-battle-open')};
            if (origin.source.summary) {
                var cell = summaryOriginCell(origin.source);
                origin.source.summaryOffset = (nodes.summary.getBoundingClientRect().top - viewport.top) / scale;
                origin.source.cellOffset = cell ? (cell.getBoundingClientRect().top - viewport.top) / scale : null;
            } else if (origin.source.card !== null) {
                var page = (state.cardPages || []).filter(function (item) { return item.cards.indexOf(card) >= 0; })[0];
                origin.source.cardOffset = (card.getBoundingClientRect().top - viewport.top) / scale;
                origin.source.buttonOffset = (source.getBoundingClientRect().top - viewport.top) / scale;
                if (feed && page) {
                    origin.source.page = page.index;
                    origin.source.neighbor = visiblePages.indexOf(page.index - 1) >= 0 ? -1 :
                        visiblePages.indexOf(page.index + 1) >= 0 ? 1 : 0;
                }
            }
        }
        return origin;
    }
    function findBattleOriginFocus(origin) {
        var source = origin.source, owner = source && source.summary ? nodes.summary : nodes.groups, found = null;
        if (source) {
            Array.prototype.some.call(owner.querySelectorAll('[data-battle-id]'), function (node) {
                if (node.tagName !== 'BUTTON' || node.getAttribute('data-battle-id') !== source.battle ||
                        node.getAttribute('data-ss-source-metric') !== source.metric || node.getAttribute('data-ss-extreme') !== source.statistic) { return false; }
                var card = node;
                while (card && card !== owner && !card.hasAttribute('data-group-id')) { card = card.parentNode; }
                if (!source.summary && (!card || card.getAttribute('data-group-id') !== source.card)) { return false; }
                found = node; return true;
            });
        }
        return found || document.getElementById('ss-group-' + origin.group);
    }
    function clearReturnedSource() {
        var marker = state.returnedSource; state.returnedSource = null;
        var timer = state.returnedSourceTimer; state.returnedSourceTimer = null; cancelUITimer(timer);
        if (marker && marker.node) { marker.node.classList.remove('ss-source-returned'); }
    }
    function returnedSourceMatches(origin, source) {
        var saved = origin.source;
        if (!saved || !source || source.tagName !== 'BUTTON' || source.getAttribute('data-battle-id') !== saved.battle ||
                source.getAttribute('data-ss-source-metric') !== saved.metric || source.getAttribute('data-ss-extreme') !== saved.statistic) { return false; }
        var owner = saved.summary ? nodes.summary : nodes.groups;
        if (!owner.contains(source)) { return false; }
        if (saved.summary) { return true; }
        var card = source;
        while (card && card !== owner && !card.hasAttribute('data-group-id')) { card = card.parentNode; }
        return !!card && card !== owner && card.getAttribute('data-group-id') === saved.card;
    }
    function paintReturnedSource() {
        var marker = state.returnedSource;
        if (!marker) { return; }
        var scope = currentScope();
        if (Date.now() >= marker.until || !sameContext(marker.origin.context) || state.group !== marker.origin.group ||
                marker.revision !== String(scope.data_revision || JSON.stringify(scope.summary)) ||
                !sameBattleOriginOrder(marker.order, getOrder(scope))) { clearReturnedSource(); return; }
        var source = returnedSourceMatches(marker.origin, marker.node) ? marker.node : findBattleOriginFocus(marker.origin);
        if (returnedSourceMatches(marker.origin, source)) {
            if (marker.node && marker.node !== source) { marker.node.classList.remove('ss-source-returned'); }
            marker.node = source;
            if (!source.classList.contains('ss-source-returned')) { source.classList.add('ss-source-returned'); }
        } else if (marker.node) {
            marker.node.classList.remove('ss-source-returned'); marker.node = null;
        }
        if (state.returnedSourceTimer !== null) { return; }
        var timer = window.setTimeout(function () {
            if (state.returnedSourceTimer === timer) { state.returnedSourceTimer = null; }
            if (state.returnedSource === marker) { paintReturnedSource(); }
        }, Math.min(100, Math.max(0, marker.until - Date.now())));
        state.returnedSourceTimer = timer;
    }
    function markReturnedSource(origin, source) {
        clearReturnedSource();
        if (!returnedSourceMatches(origin, source)) { return; }
        var scope = currentScope(), order = getOrder(scope), savedOrder = {};
        ['metric', 'statistic', 'direction', 'chronology'].forEach(function (key) { savedOrder[key] = order[key]; });
        state.returnedSource = {origin:{context:origin.context, group:origin.group, source:origin.source}, node:source,
            order:savedOrder, revision:String(scope.data_revision || JSON.stringify(scope.summary)), until:Date.now() + 5000};
        paintReturnedSource();
    }
    function discardBattleReturnNeighbor(returning, feed) {
        var pending = feed && feed.pending;
        if (!pending || pending.page !== returning.neighbor ||
                !Object.prototype.hasOwnProperty.call(feed.cache, returning.page)) { return false; }
        cancelUITimer(pending.timer);
        feed.pending = null; feed.error = null;
        feed.start = feed.last = returning.page;
        returning.neighbor = null;
        return true;
    }
    function queueBattleReturn(returning) {
        if (state.battleReturn !== returning || state.battleReturnTimer !== null) { return; }
        var timer = window.setTimeout(function () {
            if (state.battleReturnTimer === timer) { state.battleReturnTimer = null; }
            if (state.battleReturn !== returning) { return; }
            if (!sameContext(returning.origin.context) || state.group !== returning.origin.group) {
                cancelBattleNavigation(); return;
            }
            var now = Date.now();
            // Mounting a fresh page can use up the remaining fetch time. Give
            // the mounted view a separate, bounded interval to settle and focus.
            if (returning.phase === 'restore' && returning.settleDeadline === null &&
                    !state.feedStaging && nodes.groups.getAttribute('aria-busy') !== 'true') {
                returning.settleDeadline = now + 2000;
            }
            if (now >= Math.max(returning.deadline, returning.settleDeadline || 0)) {
                if (returning.phase === 'restore' && discardBattleReturnNeighbor(returning, state.feed)) {
                    render(); queueBattleReturn(returning); return;
                }
                var deferred = state.orderIntent && state.orderIntent.id === returning.sortRequest && state.orderIntent.deferred;
                cancelBattleNavigation();
                if (deferred) { update(deferred); }
                else { render(); }
                setActionError(t('page.error')); return;
            }
            if (returning.phase === 'restore') { finishBattleReturn(returning); }
            else { queueBattleReturn(returning); }
        }, 100);
        state.battleReturnTimer = timer;
    }
    function requestBattleReturnPage(returning) {
        returning.phase = 'page';
        returning.request = 'return-' + Date.now().toString(36) + '-' + (++state.navigationSequence);
        var origin = returning.origin, scope = currentScope(), meta = scope.pagination && scope.pagination[origin.group];
        var revision = String(scope.data_revision || JSON.stringify(scope.summary));
        if (!earlierDataRevision(revision, returning.latestRevision)) { returning.latestRevision = revision; }
        var source = origin.source, page = source && hasNumber(source.page) ? source.page : origin.page;
        returning.page = Math.max(0, Math.min(page, meta ? meta.pages - 1 : page));
        var args = {account_key:origin.context.account_key, scope:origin.context.scope, period_id:origin.context.period_id,
            group:origin.group, page:returning.page, request_id:returning.request};
        if (origin.context.order_epoch) { args.order_epoch = origin.context.order_epoch; }
        if (source && source.card !== null && origin.group !== 'battles') { args.anchor_id = source.card; }
        if (args.anchor_id && source.history && source.battle) { args.history_anchor_id = source.battle; }
        returning.locatingSource = !!args.anchor_id;
        if (!invoke('page', args)) {
            cancelBattleNavigation(); setActionError(t('page.error'));
        }
    }
    function consumeBattleReturn(scope) {
        var returning = state.battleReturn;
        if (!returning) { return; }
        var origin = returning.origin;
        if (!sameContext(origin.context) || state.group !== origin.group) { cancelBattleNavigation(); return; }
        if (orderingUnavailable(scope)) { return; }
        if (!sameBattleOriginOrder(scope.ordering && scope.ordering[origin.group] || getOrder(scope), origin.order)) { return; }
        var meta = scope.pagination && scope.pagination[origin.group];
        if (returning.phase === 'sort') {
            if (meta && meta.order_request_id === returning.sortRequest) { requestBattleReturnPage(returning); }
            return;
        }
        var revision = String(scope.data_revision || JSON.stringify(scope.summary));
        var earlier = earlierDataRevision(revision, returning.latestRevision);
        if (!earlier) { returning.latestRevision = revision; }
        if (!earlier && returning.phase === 'restore' && returning.mounted && returning.revision !== revision) {
            // A newer projection invalidates both the source rank and its
            // surroundings while the return is still settling.
            retireFeed(); state.feedForceStart = null;
            returning.mounted = false; returning.neighbor = null;
            returning.requestedOffset = returning.lastOffset = returning.focused = null;
            returning.stable = 0; returning.settled = Date.now();
            requestBattleReturnPage(returning); return;
        }
        if (returning.phase !== 'page' || !meta || meta.request_id !== returning.request ||
                (!returning.locatingSource && meta.page !== returning.page)) { return; }
        if (earlier) { requestBattleReturnPage(returning); return; }
        returning.page = meta.page;
        returning.revision = revision;
        returning.phase = 'restore';
        if (!returning.mounted) {
            if (origin.feed && origin.feed.revision === returning.revision &&
                    origin.feed.collectionKey === feedCollectionIdentity(scope) && origin.language === state.language) {
                state.feed = copyBattleOriginFeed(origin.feed); state.renderedFeed = null;
                state.feed.key = feedIdentity(scope); state.feed.collectionKey = feedCollectionIdentity(scope); state.feed.contextKey = feedContextIdentity();
                state.feedForceStart = null;
            } else {
                state.feedForceStart = returning.page;
                var neighbor = origin.source && origin.source.neighbor ? returning.page + origin.source.neighbor : -1;
                if (neighbor >= 0 && neighbor < meta.pages && Date.now() < returning.deadline - 1000) {
                    returning.neighbor = neighbor;
                }
            }
            returning.mounted = true;
        }
        queueBattleReturn(returning);
    }
    function returnToBattleOrigin(target) {
        var origin = target && target.origin;
        if (!origin || state.highlightedBattle !== target || !sameContext(origin.context)) { return; }
        cancelBattleNavigation(); clearBattleTarget(); retireFeed();
        state.group = origin.group; state.loadedCount = origin.loadedCount; clearOrderIntent();
        var returning = {origin:origin, phase:'restore', deadline:Date.now() + 10000, settleDeadline:null,
            stable:0, settled:Date.now(), lastOffset:null, requestedOffset:null, focused:null};
        state.battleReturn = returning;
        var scope = currentScope(), actual = scope.ordering && scope.ordering[origin.group] || getOrder(scope);
        if (state.nativeSession && scope.pagination) {
            if (!sameBattleOriginOrder(actual, origin.order)) {
                returning.phase = 'sort';
                returning.sortRequest = orderRequestId();
                state.orderIntent = {context:origin.context, group:origin.group, options:origin.order,
                    id:returning.sortRequest, epoch:scope.order_epoch};
                var args = {account_key:origin.context.account_key, scope:origin.context.scope, period_id:origin.context.period_id,
                    group:origin.group, request_id:returning.sortRequest};
                if (scope.order_epoch) { args.order_epoch = scope.order_epoch; }
                ['metric', 'statistic', 'direction', 'chronology'].forEach(function (key) { args[key] = origin.order[key]; });
                if (!invoke('sort', args)) { cancelBattleNavigation(); setActionError(t('page.error')); }
            } else { requestBattleReturnPage(returning); }
        } else { state.orders[orderKey(scope)] = origin.order; }
        render(); queueBattleReturn(returning);
    }
    function finishBattleReturn(returning) {
        if (state.battleReturn !== returning || !sameContext(returning.origin.context) || state.group !== returning.origin.group) { return; }
        if (state.cardFlowQueued || state.groupMinHeight || state.feedStaging || nodes.groups.getAttribute('aria-busy') === 'true') {
            queueBattleReturn(returning); return;
        }
        var origin = returning.origin;
        var scale = state.nativeScale || 1, scroll = nodes.scroll, maximum = scrollbarMetrics().maximum;
        if (battleScrollPending(returning, true)) {
            queueBattleReturn(returning); return;
        }
        var viewport = scroll.getBoundingClientRect(), offset = origin.scroll * scale, anchor = null;
        origin.anchors.some(function (saved) {
            return (state.groupCards || []).some(function (card) {
                if (card.getAttribute('data-group-id') !== saved.id) { return false; }
                anchor = {card:card, saved:saved}; return true;
            });
        });
        var focus = findBattleOriginFocus(origin);
        if (returning.focused !== focus) { focusControl(focus); returning.focused = focus; }
        var sourcePosition = null, sourceOffset = null;
        if (origin.source && origin.source.summary) {
            sourcePosition = summaryOriginPosition(origin.source, viewport);
            if (!sourcePosition) { queueBattleReturn(returning); return; }
            var saved = sourcePosition.cell && hasNumber(origin.source.cellOffset) ? origin.source.cellOffset : origin.source.summaryOffset;
            sourceOffset = hasNumber(saved) ? saved * scale : 0;
        } else if (origin.source && origin.source.card !== null) {
            var card = (state.groupCards || []).filter(function (item) {
                return item.getAttribute('data-group-id') === origin.source.card;
            })[0];
            if (card) {
                var exact = returnedSourceMatches(origin, focus), sourceNode = exact ? focus : card;
                var cardBox = card.getBoundingClientRect(), sourceBox = exact ? sourceNode.getBoundingClientRect() : cardBox;
                if (!(sourceBox.width > 1) || !(sourceBox.height > 1)) { queueBattleReturn(returning); return; }
                var position = battleLayoutOffset(card, scroll);
                if (position === null) { position = scroll.scrollTop + cardBox.top - viewport.top; }
                sourcePosition = {node:sourceNode, content:position + sourceBox.top - cardBox.top};
                sourceOffset = (exact ? origin.source.buttonOffset : origin.source.cardOffset) * scale;
            }
        }
        if (sourcePosition) { offset = sourcePosition.content - sourceOffset; }
        else if (anchor) {
            var layout = battleLayoutOffset(anchor.card, scroll), box = anchor.card.getBoundingClientRect();
            if (!(box.width > 1) || !(box.height > 1)) { queueBattleReturn(returning); return; }
            offset = (layout === null ? scroll.scrollTop + box.top - viewport.top : layout) - anchor.saved.offset * scale;
        }
        var unclampedOffset = offset;
        offset = Math.max(0, Math.min(maximum, offset));
        if (returning.lastOffset === null || Math.abs(returning.lastOffset - offset) > scale) {
            returning.stable = 0; returning.settled = Date.now(); returning.lastOffset = offset;
        }
        returning.requestedOffset = offset; state.scrollTarget = offset; scroll.scrollTop = offset;
        var sourceAligned = true;
        if (sourcePosition) {
            var alignedSource = sourcePosition.node.getBoundingClientRect();
            sourceAligned = alignedSource.width > 1 && alignedSource.height > 1 &&
                Math.abs(alignedSource.top - viewport.top - sourceOffset - unclampedOffset + offset) <= scale;
        }
        if (!battleScrollPending(returning) && Math.abs(scroll.scrollTop - offset) <= scale && sourceAligned) { returning.stable += 1; }
        else { returning.stable = 0; returning.settled = Date.now(); }
        if (returning.stable >= 3 && Date.now() - returning.settled >= 300) {
            suspendResizePrefetch();
            state.battleReturn = null; state.battleReturnTimer = null;
            markReturnedSource(origin, focus); syncScrollbar(); return;
        }
        queueBattleReturn(returning);
    }
    function clearBattleTarget() {
        state.targetSequence += 1;
        var timer = state.targetTimer; state.targetTimer = null;
        state.highlightedBattle = null;
        state.targetResizePress = false; state.targetTab = null;
        cancelUITimer(timer);
        (state.groupCards || []).forEach(function (card) {
            var outline = card.querySelector('.ss-battle-target-outline');
            if (outline && outline.parentNode) { outline.parentNode.removeChild(outline); }
            var banner = card.querySelector('.ss-battle-selection-banner');
            if (banner && banner.parentNode) {
                if (card.getAttribute('aria-describedby') === banner.id) { card.removeAttribute('aria-describedby'); }
                banner.parentNode.removeChild(banner);
            }
            ['ss-battle-target', 'ss-target-pulsing', 'ss-target-muted'].forEach(function (name) { card.classList.remove(name); });
        });
        // Selection decorations are overlays; removing them never changes
        // card heights or restarts the independent lane layout.
        queueResize();
    }
    function paintBattleTarget(card) {
        var target = state.highlightedBattle;
        if (!target || !sameContext(target.context) || card.getAttribute('data-group-id') !== target.id) { return; }
        var outline = card.querySelector('.ss-battle-target-outline');
        if (!outline) { outline = append(card, element('span', 'ss-battle-target-outline')); outline.setAttribute('aria-hidden', 'true'); }
        var banner = card.querySelector('.ss-battle-selection-banner');
        if (!banner) {
            banner = element('div', 'ss-battle-selection-banner', target.origin ? '' : t('battle.selected'));
            banner.id = card.id + '-selection';
            if (target.origin) {
                var back = append(banner, element('button', 'ss-control ss-battle-return'));
                back.type = 'button'; back.setAttribute('aria-label', t('battle.return')); back.title = t('battle.return');
                append(back, element('span', 'ss-battle-return-arrow')).setAttribute('aria-hidden', 'true');
                back.onclick = function () { if (root.contains(back)) { returnToBattleOrigin(target); } };
                append(banner, element('span', 'ss-battle-selection-label', t('battle.selected'))).setAttribute('data-i18n', 'battle.selected');
            } else { banner.setAttribute('data-i18n', 'battle.selected'); }
            banner.setAttribute('role', 'status');
            card.insertBefore(banner, card.firstChild);
            card.setAttribute('aria-describedby', banner.id);
        }
        card.classList.add('ss-battle-target');
        var pulsing = Date.now() < target.until;
        card.classList[pulsing ? 'add' : 'remove']('ss-target-pulsing');
        card.classList[pulsing ? 'remove' : 'add']('ss-target-muted');
        card.setAttribute('tabindex', '-1');
    }
    function renderedBattleTarget(id) {
        var target = null;
        (state.groupCards || []).some(function (card) {
            if (card.getAttribute('data-group-id') === id) { target = card; return true; }
            return false;
        });
        return target;
    }
    function isResizeControl(node) {
        while (node && node !== root) {
            if (node.classList && (node.classList.contains('ss-resize-grip') || node.classList.contains('ss-window-toggle'))) { return true; }
            node = node.parentNode;
        }
        return false;
    }
    function targetPointerDown(event) {
        if (event.button === 0) { state.targetResizePress = isResizeControl(event.target); }
    }
    function targetClick(event) {
        // Some native surfaces retarget the release click to the panel root.
        var resizeClick = state.targetResizePress &&
            (state.resize || event.target === root || event.target === document.body || event.target === document.documentElement);
        state.targetResizePress = false;
        if (!state.highlightedBattle || resizeClick || isResizeControl(event.target)) { return; }
        var target = renderedBattleTarget(state.highlightedBattle.id);
        if (!target || !target.contains(event.target)) { clearBattleTarget(); }
    }
    function targetTab(event) {
        if (!state.highlightedBattle || (event.key !== 'Tab' && event.keyCode !== 9)) { return; }
        // Native layout also changes DOM focus. Only follow a focus event from
        // the current Tab press, and let the game settle focus after resizing.
        var press = {}; state.targetTab = press;
        window.setTimeout(function () { if (state.targetTab === press) { state.targetTab = null; } }, 0);
    }
    function targetFocusIn(event) {
        if (!state.highlightedBattle || !state.targetTab || state.resize || state.targetFocusTransfer) { return; }
        state.targetTab = null;
        var target = renderedBattleTarget(state.highlightedBattle.id);
        if (target && !target.contains(event.target) && !isResizeControl(event.target)) { clearBattleTarget(); }
    }
    document.addEventListener('pointerdown', targetPointerDown, true);
    document.addEventListener('mousedown', targetPointerDown, true);
    document.addEventListener('click', targetClick, true);
    document.addEventListener('keydown', targetTab, true);
    document.addEventListener('focusin', targetFocusIn);
    function cancelBattleNavigation() {
        var pending = state.pendingBattle;
        state.pendingBattle = null; state.battleJump = null;
        if (pending) {
            cancelUITimer(pending.timer);
            if (!state.destroyed) { renderFilterActivity(currentScope()); }
        }
        var timer = state.battleJumpTimer; state.battleJumpTimer = null; cancelUITimer(timer);
        if (state.battleReturn && state.orderIntent && state.orderIntent.options === state.battleReturn.origin.order) { clearOrderIntent(); }
        state.battleReturn = null;
        var returnTimer = state.battleReturnTimer; state.battleReturnTimer = null; cancelUITimer(returnTimer);
    }
    function cancelPageJump() {
        state.pageJump = null;
        var timer = state.pageJumpTimer; state.pageJumpTimer = null; cancelUITimer(timer);
        if (state.feed) { state.feed.navigationPage = null; state.feed.navigationDeadline = null; }
    }
    function selectMapBattle(id, context, source) {
        if (!sameContext(context)) { return; }
        cancelBattleNavigation(); cancelPageJump();
        state.actionError = null; state.scrollbarWork = null;
        clearReturnedSource();
        var request = 'battle-' + Date.now().toString(36) + '-' + (++state.navigationSequence);
        var pending = {id:String(id), request_id:request, context:context, origin:captureBattleOrigin(source), timer:null};
        state.pendingBattle = pending;
        pending.timer = window.setTimeout(function () {
            if (state.destroyed || state.pendingBattle !== pending) { return; }
            cancelBattleNavigation(); setActionError(t('page.error'));
        }, 10000);
        renderFilterActivity(currentScope());
        var args = {account_key:context.account_key, scope:context.scope, period_id:context.period_id, id:id, request_id:request};
        if (context.order_epoch) { args.order_epoch = context.order_epoch; }
        if (!invoke('battle_select', args) &&
                state.pendingBattle === pending) { cancelBattleNavigation(); }
    }
    function consumeBattleFocus(scope) {
        var pending = state.pendingBattle, focus = scope.battle_focus;
        if (pending && !sameContext(pending.context)) { cancelBattleNavigation(); return; }
        if (!pending || !focus || focus.request_id !== pending.request_id || String(focus.id) !== pending.id) { return; }
        cancelBattleNavigation();
        clearBattleTarget();
        // A summary source can select another page while Battles is already
        // open. Retire its existing feed so the accepted native page becomes
        // the rendered range even when the result revision has not changed.
        retireFeed();
        state.group = 'battles'; state.loadedCount = 40;
        state.feedForceStart = scope.pagination && scope.pagination.battles ? scope.pagination.battles.page : 0;
        // Own the selection as soon as its native reply is accepted. Cards
        // paint it during construction, before any layout/focus retry can
        // stall or expire; only scrolling depends on measurable geometry.
        state.highlightedBattle = {id:pending.id, request_id:pending.request_id, context:pending.context, origin:pending.origin,
            followViewport:true, until:Date.now() + 5000};
        var sequence = ++state.targetSequence;
        state.targetTimer = window.setTimeout(function () {
            if (state.destroyed || sequence !== state.targetSequence || !state.highlightedBattle) { return; }
            state.targetTimer = null; state.highlightedBattle.until = 0;
            (state.groupCards || []).forEach(paintBattleTarget);
        }, 5000);
        cancelPageJump();
        startBattleJump(state.highlightedBattle, false);
    }
    function startBattleJump(target, revealOnly) {
        cancelUITimer(state.battleJumpTimer); state.battleJumpTimer = null;
        state.battleJump = {id:target.id, context:target.context, revealOnly:revealOnly, attempts:0, deadline:Date.now() + 10000,
            lastOffset:null, settledSince:null, stable:0, target:null, focused:null, requestedOffset:null};
    }
    function retainBattleTargetAfterResize() {
        var target = state.highlightedBattle;
        if (state.destroyed || !target || state.group !== 'battles' || !sameContext(target.context)) { return; }
        // Resize reveals the selection once. It cannot revive ownership
        // released by an intentional wheel or scrollbar movement.
        var jump = state.battleJump;
        startBattleJump(target, !jump || jump.revealOnly);
    }
    function battleOwnsViewport() {
        return state.group === 'battles' && state.highlightedBattle && state.highlightedBattle.followViewport;
    }
    function keepSelectedBattleVisible() {
        if (!battleOwnsViewport() || state.battleJump || state.resize || state.feedStaging) { return; }
        var card = renderedBattleTarget(state.highlightedBattle.id);
        var marker = card && card.querySelector('.ss-battle-selection-banner');
        if (!marker) { return; }
        var viewport = nodes.scroll.getBoundingClientRect(), box = marker.getBoundingClientRect(), scale = state.nativeScale || 1;
        var visibleTop = viewport.top + pinnedFilterHeight(), top = nodes.scroll.scrollTop;
        if (!(box.height > 1) || visibleTop + box.height >= viewport.bottom) { return; }
        if ((box.top < visibleTop - scale && top > scale) ||
                (box.bottom > viewport.bottom + scale && top < scrollbarMetrics().maximum - scale)) {
            startBattleJump(state.highlightedBattle, true);
        }
    }
    function battleLayoutOffset(node, ancestor) {
        var offset = 0, count = 0;
        while (node && node !== ancestor && count < 24) {
            if (!hasNumber(node.offsetTop)) { return null; }
            offset += node.offsetTop;
            node = node.offsetParent; count += 1;
            if (node && node !== ancestor && hasNumber(node.clientTop)) { offset += node.clientTop; }
        }
        return node === ancestor ? offset : null;
    }
    function battleScrollPending(jump, retry) {
        if (!jump || !hasNumber(jump.requestedOffset)) { return false; }
        var scale = state.nativeScale || 1, scroll = nodes.scroll;
        if (retry) {
            // A native write can be dropped, or the range can shrink before
            // the renderer acknowledges the previous destination.
            var offset = Math.min(scrollbarMetrics().maximum, jump.requestedOffset);
            if (offset !== jump.requestedOffset || Math.abs(scroll.scrollTop - offset) > scale) {
                jump.requestedOffset = state.scrollTarget = offset;
                scroll.scrollTop = offset;
                return true;
            }
        }
        if (Math.abs(scroll.scrollTop - jump.requestedOffset) > scale) { return true; }
        var origin = battleLayoutOffset(nodes.groups, scroll);
        if (origin === null) { return false; }
        var content = nodes.groups.getBoundingClientRect(), viewport = scroll.getBoundingClientRect();
        return hasNumber(content.top) && hasNumber(viewport.top) &&
            Math.abs(content.top - viewport.top + scroll.scrollTop - origin) > scale;
    }
    function retryBattleJump(jump) {
        if (state.battleJump !== jump || state.battleJumpTimer !== null) { return; }
        if (Date.now() >= jump.deadline || jump.attempts >= 100) { cancelBattleNavigation(); return; }
        jump.attempts += 1;
        var timer = window.setTimeout(function () {
            if (state.battleJumpTimer === timer) { state.battleJumpTimer = null; }
            if (state.battleJump === jump && !state.destroyed) { finishBattleJump(); }
        }, 100);
        state.battleJumpTimer = timer;
    }
    function finishBattleJump() {
        var jump = state.battleJump;
        if (!jump || state.resize) { return; }
        if (state.group !== 'battles' || !sameContext(jump.context)) { cancelBattleNavigation(); return; }
        // Loading a selected page and native layout can take several seconds.
        // Own the destination until its actual position settles, while keeping
        // a bounded lifetime and yielding immediately to newer user input.
        if (Date.now() >= jump.deadline || jump.attempts >= 100) {
            cancelBattleNavigation(); return;
        }
        if (!state.highlightedBattle || state.highlightedBattle.id !== jump.id) {
            cancelBattleNavigation(); return;
        }
        if (state.cardFlowQueued || state.groupMinHeight || state.feedStaging ||
                nodes.groups.getAttribute('aria-busy') === 'true') { retryBattleJump(jump); return; }
        // Native rectangles and scrollTop can acknowledge a setter in either
        // order. Never mix samples from opposite sides of that handoff.
        if (battleScrollPending(jump, true)) { retryBattleJump(jump); return; }
        jump.requestedOffset = null;
        var target = renderedBattleTarget(jump.id);
        var scroll = nodes.scroll, box = target && target.getBoundingClientRect(), container = scroll.getBoundingClientRect();
        function validRect(rect) {
            return rect && hasNumber(rect.top) && hasNumber(rect.width) && hasNumber(rect.height) && rect.width > 1 && rect.height > 1;
        }
        if (!validRect(box) || !validRect(container)) { retryBattleJump(jump); return; }
        var scale = state.nativeScale || 1, filterHeight = pinnedFilterHeight();
        var layoutOffset = battleLayoutOffset(target, scroll);
        var top = layoutOffset === null ? scroll.scrollTop + box.top - container.top : layoutOffset;
        var inset = filterHeight + 16 * scale, offset = top - inset;
        if (jump.revealOnly && box.height <= container.height - inset) {
            offset = Math.max(top + box.height - container.height, Math.min(offset, scroll.scrollTop));
        }
        offset = Math.max(0, Math.min(scrollbarMetrics().maximum, offset));
        var now = Date.now();
        if (jump.target !== target || jump.lastOffset === null || Math.abs(jump.lastOffset - offset) > scale) {
            jump.target = target; jump.lastOffset = offset; jump.settledSince = now; jump.stable = 0;
        }
        if (!jump.revealOnly && jump.focused !== target) { focusControl(target); jump.focused = target; }
        cancelPageJump();
        if (state.feed) { state.feed.navigationPage = null; }
        jump.requestedOffset = offset;
        state.scrollTarget = offset; scroll.scrollTop = offset;
        // A first non-zero rectangle can still precede font, lane or native
        // surface settlement. Verify the position again instead of consuming
        // the jump after that first paint. Scroll setters may also lag a frame.
        var aligned = target.getBoundingClientRect(), actualTop = scroll.scrollTop;
        var visible = validRect(aligned) && aligned.top >= container.top + filterHeight - scale && aligned.top < container.bottom - scale;
        var acknowledged = !battleScrollPending(jump);
        if (visible && acknowledged && Math.abs(actualTop - offset) <= scale) { jump.stable += 1; }
        else { jump.stable = 0; jump.settledSince = now; }
        if (acknowledged) { updatePinnedFilters(true); syncScrollbar(); }
        if (jump.stable >= 3 && now - jump.settledSince >= 500) {
            state.battleJump = null;
            var retryTimer = state.battleJumpTimer; state.battleJumpTimer = null; cancelUITimer(retryTimer);
            return;
        }
        retryBattleJump(jump);
    }
    function attachMapMore(card, header, map) {
        var vehicle = state.group === 'vehicles', kind = vehicle ? 'vehicle' : 'map';
        var context = viewContext(), key = JSON.stringify([context.account_key, context.scope, context.period_id, context.order_epoch, kind, String(map.id)]);
        var identifier = String(map.id), group = state.group, historyChronology = getOrder(currentScope()).chronology;
        var titleKey = vehicle ? 'vehicles.battles' : 'maps.battles';
        var button = append(header, element('button', 'ss-control ss-button ss-more-button ss-map-more-button' + (vehicle ? ' ss-vehicle-more-button' : '')));
        button.type = 'button';
        var caption = append(button, element('span', 'ss-control-label'));
        var panel = append(card, element('div', 'ss-map-battles' + (vehicle ? ' ss-vehicle-battles' : '')));
        panel.setAttribute('role', 'region'); panel.setAttribute('aria-label', t(titleKey));
        var body = null, pagination = null, previous = null, next = null, pageText = null;
        var loading = null, errorStatus = null, retry = null, rendered = null, renderedPage = null;
        var request = null, failedPage = null;
        function live() {
            return sameContext(context) && state.group === group && getOrder(currentScope()).chronology === historyChronology && document.documentElement.contains(card);
        }
        function expanded() { return button.getAttribute('aria-expanded') === 'true'; }
        function retireRequest() {
            var pending = request;
            request = null;
            if (pending) { cancelUITimer(pending.timer); cancelUITimer(pending.send); }
        }
        function showRequestStatus() {
            panel.setAttribute('aria-busy', String(expanded() && request !== null));
            var error = expanded() && failedPage !== null;
            if (loading) { loading.style.display = error ? 'none' : ''; }
            if (errorStatus && errorStatus.style.display !== (error ? 'flex' : 'none')) {
                if (!error && document.activeElement === retry) {
                    var intended = request && map.battle_list && request.page > map.battle_list.page ? next : previous;
                    var other = intended === next ? previous : next;
                    focusControl(!intended.disabled ? intended : !other.disabled ? other : button);
                }
                errorStatus.style.display = error ? 'flex' : 'none';
                invalidateCardFlow(); queueResize();
            }
        }
        function load(page, deferred) {
            if (request || (!deferred && !live())) { return; }
            var pending = {page:page, timer:null, send:null};
            request = pending;
            failedPage = null;
            showRequestStatus();
            function fail() {
                if (request !== pending) { return; }
                retireRequest();
                if (live() && expanded()) { failedPage = page; showRequestStatus(); }
            }
            function send() {
                pending.send = null;
                if (request !== pending) { return; }
                if (!live() || !expanded()) { retireRequest(); showRequestStatus(); return; }
                pending.timer = window.setTimeout(fail, 10000);
                var args = {account_key:context.account_key, scope:context.scope, period_id:context.period_id,
                    page:page, chronology:historyChronology};
                if (context.order_epoch) { args.order_epoch = context.order_epoch; }
                args[kind + '_id'] = identifier;
                if (!invoke(kind + '_battles', args)) { fail(); }
            }
            // An expanded card can be recreated by render before it is mounted.
            if (deferred) { pending.send = window.setTimeout(send, 0); }
            else { send(); }
        }
        function ensurePanel() {
            if (body) { return; }
            append(panel, element('h3', 'ss-more-title', t(titleKey)));
            body = append(panel, element('div', 'ss-history-body'));
            pagination = append(panel, element('div', 'ss-map-battles-pagination'));
            function pageButton(direction, name) {
                var control = append(pagination, element('button', 'ss-control ss-button ss-map-page-' + name));
                control.type = 'button';
                append(control, element('span', 'ss-control-label', t('page.' + name)));
                control.onclick = function () {
                    if (!control.disabled && map.battle_list) { load(map.battle_list.page + direction); }
                };
                return control;
            }
            previous = pageButton(-1, 'previous');
            pageText = append(pagination, element('span', 'ss-map-battles-page'));
            next = pageButton(1, 'next');
            errorStatus = append(panel, element('div', 'ss-page-status'));
            errorStatus.style.display = 'none';
            var errorText = append(errorStatus, element('span', '', t('page.error')));
            errorText.setAttribute('role', 'status');
            retry = append(errorStatus, element('button', 'ss-control ss-button ss-history-retry'));
            retry.type = 'button';
            append(retry, element('span', 'ss-control-label', t('page.retry')));
            retry.onclick = function () {
                if (failedPage !== null && live() && expanded()) { load(failedPage); }
            };
        }
        function renderHistory() {
            ensurePanel();
            var list = map.battle_list, signature = JSON.stringify(list || null);
            if (rendered === signature) { return; }
            var active = document.activeElement;
            var focusedPager = active === previous || active === next ? active : null;
            var globalScroll = nodes.scroll.scrollTop, pagerTop = null;
            if (list && renderedPage !== null && renderedPage !== list.page) {
                var pager = pagination.getBoundingClientRect(), viewport = nodes.scroll.getBoundingClientRect();
                if (pager.bottom > viewport.top + pinnedFilterHeight() && pager.top < viewport.bottom) { pagerTop = pager.top; }
            }
            clear(body);
            loading = null;
            if (!list) { loading = append(body, element('p', 'ss-map-empty', t('maps.loading'))); }
            else {
                if (!list.items || !list.items.length) { append(body, element('p', 'ss-map-empty', t('maps.empty'))); }
                (list.items || []).forEach(function (battle) {
                    var row = append(body, element('div', 'ss-map-battle-row'));
                    row.setAttribute('data-battle-id', String(battle.id));
                    var identity = append(row, element('div', 'ss-map-battle-info'));
                    var title = append(identity, element('div', 'ss-map-battle-identity'));
                    var name = vehicle ? (battle.map || t('unknown.map')) : (battle.name || t('unknown.vehicle'));
                    if (battle.visual && battle.visual.kind === (vehicle ? 'map' : 'vehicle')) {
                        appendVisual(title, {name:name, visual:battle.visual}, true);
                    }
                    append(title, element('span', 'ss-map-battle-name', name));
                    append(identity, element('div', 'ss-map-battle-date', date(battle.started_at, true)));
                    appendOutcome(row, battle, 'ss-map-battle-outcome');
                    var rating = append(row, element('span', 'ss-map-battle-wn8'));
                    wn8Display.renderInline(rating, battle.wn8, t('metric.wn8'), t('format.missing'));
                    var open = append(row, element('button', 'ss-control ss-button ss-map-battle-open'));
                    open.type = 'button'; open.setAttribute('data-battle-id', String(battle.id));
                    append(open, element('span', 'ss-control-label', t('maps.open_battle')));
                    open.onclick = function () {
                        if (live() && body.contains(open)) { selectMapBattle(battle.id, context, open); }
                    };
                });
            }
            previous.disabled = !list || list.page <= 0;
            next.disabled = !list || list.page + 1 >= list.pages;
            pageText.textContent = list ? t('page.status', [list.page + 1, list.pages]) : '';
            rendered = signature;
            renderedPage = list ? list.page : null;
            if (focusedPager) {
                var target = !focusedPager.disabled ? focusedPager : !previous.disabled ? previous : !next.disabled ? next : button;
                if (document.activeElement !== target) { focusControl(target); }
            }
            // A shorter page moves its controls up. Preserve their on-screen
            // position if they were visible, and retain scroll on refresh.
            if (pagerTop !== null) { globalScroll = nodes.scroll.scrollTop + pagination.getBoundingClientRect().top - pagerTop; }
            if (nodes.scroll.scrollTop !== globalScroll) { nodes.scroll.scrollTop = globalScroll; }
            return true;
        }
        function show(open) {
            button.setAttribute('aria-expanded', String(open));
            button.title = t(open ? 'more.less' : 'more.button'); caption.textContent = button.title;
            panel.style.display = open ? 'block' : 'none';
            if (open) { renderHistory(); }
            else { retireRequest(); failedPage = null; }
            showRequestStatus();
            queueResize();
        }
        card._ssHistoryDispose = retireRequest;
        card._ssHistoryUpdate = function (item) {
            if (!live() || !item || String(item.id) !== identifier) { return false; }
            var list = item.battle_list, wanted = request ? request.page : failedPage;
            if (list && list.chronology && list.chronology !== historyChronology) { return true; }
            // Polling can deliver the previous page while our request is in
            // flight. A clamped reply is valid when the final page disappeared.
            var clamped = list && wanted >= list.pages && list.page === list.pages - 1;
            if (wanted !== null && (!list || (list.page !== wanted && !clamped))) { return true; }
            map = item;
            if (list) { retireRequest(); failedPage = null; }
            if (expanded() && renderHistory()) {
                invalidateCardFlow();
                queueResize();
            }
            showRequestStatus();
            return true;
        };
        button.onclick = function () {
            if (!live()) { return; }
            var open = button.getAttribute('aria-expanded') !== 'true';
            if (open) { state.openMaps[key] = true; } else { delete state.openMaps[key]; }
            invalidateCardFlow(); show(open);
            if (open && !map.battle_list) { load(0); }
        };
        var restore = state.openMaps[key] === true;
        show(restore);
        if (restore && !map.battle_list) { load(0, true); }
    }
    function retireHistoryCards() {
        var cards = nodes.groups.querySelectorAll('.ss-group'), index;
        for (index = 0; index < cards.length; index += 1) {
            if (cards[index]._ssHistoryDispose) { cards[index]._ssHistoryDispose(); }
        }
    }

    function cardSortValue(item, options) {
        // Labels and figures must use the same series and selected statistic.
        // A paginated/retained card may carry sort_value from an earlier order.
        return groupSortValue(item, options);
    }
    function sortMetricLabel(options, battle) {
        var metric = options.metric, label = metric === 'battle_wn8' ? t('metric.wn8') :
            metric === 'win_rate' ? t('metric.win_rate') : metric === 'battles' ? t('metric.battles') :
            creditMetric(metric) ? t('sort.' + canonicalMetric(metric)) :
            t(metric === 'xp_base' ? 'xp.base' : 'xp.received');
        return battle || metric === 'win_rate' || metric === 'battles' ? label :
            t('sort.metric_stat', [t(options.statistic === 'avg' ? 'sort.avg' : options.statistic === 'sum' ? 'sort.sum' : 'metric.' + options.statistic), label]);
    }
    function markSortValue(node, metric, label) {
        if (!node) { return; }
        node.classList.add('ss-sort-active-value');
        node.setAttribute('data-ss-sort-active', metric);
        node.title = t('sort.active_value', [label]);
    }
    function highlightCardSort(card, meta, item, options, battle) {
        var metric = options.metric;
        if (metric === 'off' || (battle && metric === 'win_rate')) { return; }
        var label = sortMetricLabel(options, battle), kpis = card.querySelectorAll('.ss-group-kpi');
        var row, selected = options.statistic === 'min' ? 1 : options.statistic === 'max' ? 3 : 2;
        if (metric === 'win_rate' || metric === 'battles') {
            markSortValue(kpis[metric === 'battles' ? 0 : 1], metric, label);
        } else if (metric === 'battle_wn8' || metric === 'xp_base' || metric === 'xp_received') {
            if (!battle && options.statistic === 'sum') {
                // The distribution has no total column. Show the actual sum
                // without marking its average as if it were the same value.
                var total = append(meta, element('div', 'ss-group-sort-value ss-sort-active-value',
                    t('sort.value_total', [t(metric === 'xp_base' ? 'xp.base' : 'xp.received'), number(cardSortValue(item, options))])));
                var xp = series((item.stats || {})[metric]), partial = coverage(xp.count, observedTotal(item.stats || {}));
                if (partial) { explainCoverage(total, xp.count, observedTotal(item.stats || {}), total.textContent); }
                return;
            }
            if (!battle && metric === 'battle_wn8') { markSortValue(kpis[2], metric, label); }
            row = card.querySelector('[data-ss-metric="' + metric + '"]');
            // The selected figure owns the highlight; its column heading also
            // describes other metrics and must remain neutral.
            markSortValue(battle ? row : row && row.children[selected], metric, label);
        } else if (creditMetric(metric)) {
            var cell = card.querySelector('.ss-money-value[data-ss-metric="' + canonicalMetric(metric) + '"]');
            if (battle || options.statistic === 'sum') {
                markSortValue(cell && cell.querySelector('.ss-cell-value'), metric, label);
            } else {
                // A financial cell displays All; its permanent Min/Max links
                // are source actions. Only the badge shows the selected value.
                append(meta, element('div', 'ss-group-sort-value ss-sort-active-value', t('sort.value_per_battle', [
                    t(options.statistic === 'avg' ? 'sort.avg' : 'metric.' + options.statistic),
                    t('sort.' + canonicalMetric(metric)),
                    netCreditMetric(metric) ? signed(cardSortValue(item, options)) : number(cardSortValue(item, options))])));
            }
        }
    }
    function createMetricBattleLink(parent, item, metric, statistic, global, label) {
        if (statistic !== 'min' && statistic !== 'max') { return null; }
        var availability = baseCreditAvailability(item && item.stats || {}, metric);
        if (availability && !availability.complete) {
            var disabled = append(parent, element('button', 'ss-control ss-metric-battle-link ss-hover-help ss-metric-action-disabled' +
                (label ? ' ss-metric-extreme-action' : '')));
            var unavailable = t('sort.base_extrema_unavailable', [t('sort.' + metric), number(availability.count), number(availability.total)]);
            disabled.type = 'button'; disabled.disabled = true;
            disabled.setAttribute('aria-disabled', 'true');
            disabled.setAttribute('data-ss-source-metric', metric);
            disabled.setAttribute('data-ss-extreme', statistic);
            disabled.setAttribute('aria-label', label ? label + ': ' + unavailable : unavailable);
            disabled.setAttribute('data-ss-help', unavailable);
            disabled.setAttribute('aria-controls', helpTooltip.id);
            disabled.setAttribute('aria-expanded', 'false');
            if (label) { append(disabled, element('span', 'ss-control-label ss-metric-action-label', label)); }
            return disabled;
        }
        var references = item && item.extrema_battles, data = series(item && item.stats && item.stats[metric]);
        var reference = references && references[metric] && references[metric][statistic];
        if (!reference || !hasNumber(data.count) || data.count <= 0 ||
                reference.metric !== metric || reference.statistic !== statistic || !hasNumber(reference.value) ||
                !hasNumber(data[statistic]) || reference.value !== data[statistic] ||
                typeof reference.id !== 'string' || !reference.id) { return null; }
        var context = viewContext(), grouping = global ? null : state.group, revision = currentScope().data_revision;
        var identifier = reference.id;
        var link = append(parent, element('button', 'ss-control ss-metric-battle-link ss-hover-help' +
            (label ? ' ss-metric-extreme-action' : '')));
        link.type = 'button';
        link.setAttribute('data-battle-id', identifier);
        link.setAttribute('data-ss-source-metric', metric);
        link.setAttribute('data-ss-extreme', statistic);
        var value = metric === 'battle_wn8' ? integer(reference.value) : number(reference.value);
        var description = [t('sort.extreme_battle', [sortMetricLabel({metric:metric, statistic:statistic}, false) + ': ' + value]),
            t('visual.vehicle') + ': ' + (reference.name || t('unknown.vehicle')),
            t('visual.map') + ': ' + (reference.map || t('unknown.map')),
            date(reference.started_at, false)].join('\n');
        link.setAttribute('aria-label', t('maps.open_battle') + ': ' + description);
        link.setAttribute('data-ss-help', description);
        link.setAttribute('aria-controls', helpTooltip.id);
        link.setAttribute('aria-expanded', 'false');
        if (label) { append(link, element('span', 'ss-control-label ss-metric-action-label', label)); }
        link.onclick = function () {
            // Permanent extrema are independent of sorting. Global summary links
            // also survive unrelated tab changes while their DOM remains live.
            if (!sameContext(context) || !root.contains(link) ||
                    (global ? !nodes.summary.contains(link) : state.group !== grouping || !nodes.groups.contains(link))) { return; }
            var scope = currentScope();
            if (!scope || scope.data_revision !== revision || state.orderIntent || orderingUnavailable(scope)) { return; }
            hideHelp();
            selectMapBattle(identifier, context, link);
        };
        return link;
    }
    function attachMetricBattleLinks(container, item, battle, global) {
        if (battle || !item || !item.extrema_battles) { return; }
        Array.prototype.forEach.call(container.querySelectorAll('.ss-metric-row[data-ss-metric]'), function (row) {
            var metric = row.getAttribute('data-ss-metric');
            [['min', 1], ['max', 3]].forEach(function (entry) {
                var cell = row.children[entry[1]];
                if (!cell || cell.querySelector('.ss-metric-battle-link')) { return; }
                var link = createMetricBattleLink(cell, item, metric, entry[0], global);
                if (!link) { return; }
                // Native Gameface can turn anonymous cell text into a block or
                // collapse a button caption. Give the original value nodes their
                // own paint block outside the fixed-size button, then keep both
                // explicit flex items on the same nonwrapping row.
                var value = element('span', 'ss-extreme-number');
                while (cell.firstChild && cell.firstChild !== link) { value.appendChild(cell.firstChild); }
                cell.insertBefore(value, link);
                var cue = append(link, element('span', 'ss-extreme-link-cue'));
                cue.setAttribute('aria-hidden', 'true');
                append(cue, element('span', 'ss-extreme-link-arrow'));
                cell.className += ' ss-extreme-cell ss-hover-help';
                cell.setAttribute('data-ss-help', link.getAttribute('data-ss-help'));
                cell.setAttribute('aria-controls', helpTooltip.id);
                cell.setAttribute('aria-expanded', 'false');
                cell.onclick = function (event) {
                    // A button click already invokes its owned handler. A click
                    // on the number or spare cell space invokes it exactly once.
                    if (event && link.contains(event.target)) { return; }
                    link.onclick(event);
                };
            });
        });
    }
    function layoutGroupSortHost(card, item, options) {
        var host = card.querySelector('.ss-group-sort-host');
        if (!host) { return; }
        var badge = host.querySelector('.ss-group-sort-value'), label, value;
        if (badge) {
            var full = badge.textContent, accessible = badge.getAttribute('aria-label') || full;
            var metric = options.metric, statistic = t(options.statistic === 'avg' ? 'sort.avg' :
                options.statistic === 'sum' ? 'sort.sum' : 'metric.' + options.statistic);
            var name = metric === 'credits_costs' ? t('finance.costs') :
                creditMetric(metric) ? t('sort.' + canonicalMetric(metric) + '.caption') : t(metric === 'xp_base' ? 'sort.card_base_xp' : 'sort.card_received_xp');
            label = t('sort.metric_stat', [statistic, name]);
            value = netCreditMetric(metric) ? signed(cardSortValue(item, options)) : number(cardSortValue(item, options));
            // Preserve the whole figure even in the compact one-line slot.
            // The headline can allocate more caption width on larger cards.
            card._ssSortWidth = Math.max(100, 18 + value.length * 9);
            clear(badge);
            var caption = append(badge, element('span', 'ss-group-sort-caption'));
            append(caption, element('span', 'ss-group-sort-caption-text', label));
            append(badge, element('strong', 'ss-group-sort-number', value));
            badge.setAttribute('aria-label', accessible); badge.removeAttribute('title');
            var stats = item.stats || {}, data = metricSeries(stats, metric), total = observedTotal(stats);
            var count = hasNumber(data.count) ? Math.max(0, data.count) : 0;
            var missing = missingReceivedField(stats, data), description = full;
            if (missing || coverage(count, total)) {
                if (missing) { appendClientWarning(badge.querySelector('.ss-group-sort-caption'), 'ss-sort-partial-icon'); }
                explainCoverage(badge, count, total, label);
                description += '. ' + t('coverage.value', [number(count), number(total)]);
                if (hasNumber(stats.battles)) {
                    description += ' ' + t('sort.field_coverage', [number(count), number(stats.battles)]);
                }
                if (missing) { description += ' ' + t('sort.partial'); }
                else if (hasNumber(stats.battles) && total > stats.battles) {
                    description += ' ' + t('status.pending', [number(total - stats.battles)]);
                }
            }
            badge.className += ' ss-hover-help';
            badge.setAttribute('data-ss-help', description);
            badge.setAttribute('aria-label', description);
            badge.setAttribute('aria-controls', helpTooltip.id);
            badge.setAttribute('aria-expanded', 'false');
            badge.setAttribute('tabindex', '0');
            host.setAttribute('data-ss-sort-display', 'value'); host.removeAttribute('title');
            return;
        }
        host.setAttribute('data-ss-sort-display', 'empty'); host.removeAttribute('title');
    }
    function appendGroupBatch(limit, page) {
        invalidateCardFlow();
        page = page || state.cardPages[0];
        var list = page.items;
        var end = Math.min(list.length, limit);
        var fragment = document.createDocumentFragment();
        var index, item, stats, group, header, identity, subtitle, heading, meta, headline, sortHost;
        var battle = state.group === 'battles', sorting = getOrder(currentScope());
        for (index = page.renderedCount; index < end; index += 1) {
            item = list[index];
            stats = item.stats || {};
            group = append(fragment, element('div', 'ss-group' + (battle ? ' ss-battle' : ' ss-aggregate')));
            group.setAttribute('role', 'listitem');
            group.setAttribute('data-group-id', String(item.id || ''));
            group.setAttribute('data-list-index', String(page.offset + index));
            group.setAttribute('data-layout-index', String(index));
            group.id = 'ss-card-' + state.group + '-' + (page.offset + index);
            var headlineWN8 = !battle && sorting.metric === 'battle_wn8' ? cardSortValue(item, sorting) : stats.wn8;
            var wn8Border = paintWN8Card(group, headlineWN8);
            if (battle && state.highlightedBattle && String(item.id) === state.highlightedBattle.id && sameContext(state.highlightedBattle.context)) {
                paintBattleTarget(group);
            }
            state.groupCards.push(group); page.cards.push(group);
            header = append(group, element('div', 'ss-group-header'));
            var identityRow = battle ? header : append(header, element('div', 'ss-group-identity'));
            appendVisual(identityRow, item);
            identity = append(identityRow, element('div', 'ss-group-name'));
            heading = append(identity, element('div', 'ss-group-heading'));
            append(heading, element('h2', 'ss-group-title', item.name || t('unknown')));
            groupCoverage(heading, stats, battle);
            var hasBattleMap = battle && item.map_visual && item.map_visual.kind === 'map' && nativeVisualSource(item.map_visual.src, 'map');
            subtitle = battle ? date(item.started_at, true) + (hasBattleMap ? '' : ' · ' + (item.map || t('unknown.map'))) : '';
            meta = append(identity, element('div', 'ss-group-meta'));
            if (subtitle) { append(meta, element('div', 'ss-group-subtitle', subtitle)); }
            if (state.group === 'vehicles' || battle) { appendVehicleMetadata(meta, item, !battle); }
            freeXP(meta, stats);
            if (battle) {
                appendOutcome(header, item);
                appendBattleMap(header, item);
            } else {
                headline = append(header, element('div', 'ss-group-stats'));
                headlineBattleCount(headline, stats);
                headlineStat(headline, t('metric.win_rate'), rate(stats.win_rate), false, true).className += ' ss-group-rate';
                var wn8Headline = headlineStat(headline, sorting.metric === 'battle_wn8' ? sortMetricLabel(sorting, false) : t('metric.combined_wn8'),
                    integer(headlineWN8), true, true, headlineWN8);
                wn8Headline.className += ' ss-group-wn8-kpi';
                wn8Headline.setAttribute('data-wn8-kind', sorting.metric === 'battle_wn8' ? sorting.statistic : 'combined');
                if (sorting.metric !== 'battle_wn8') {
                    wn8Headline.title = t('help.wn8.combined');
                    help(group, t('help.wn8.combined'));
                }
                sortHost = append(headline, element('div', 'ss-group-sort-host'));
            }
            details(group, stats, false, battle, item);
            if (battle) { updateBattleRecovery(group, item); }
            highlightCardSort(group, battle ? meta : sortHost, item, sorting, battle);
            if (wn8Border && sorting.metric !== 'off') {
                var highlights = group.querySelectorAll('.ss-sort-active-value');
                for (var highlightIndex = 0; highlightIndex < highlights.length; highlightIndex += 1) {
                    highlights[highlightIndex].style.boxShadow = 'inset 0 0 0 1rem ' + wn8Border;
                }
            }
            if (!battle) { layoutGroupSortHost(group, item, sorting); }
            attachMetricBattleLinks(group, item, battle, false);
            if (battle) { attachBattleMore(group, header, item); }
            else if (state.group === 'maps' || state.group === 'vehicles') {
                attachMapMore(group, header, item);
                var more = header.querySelector('.ss-map-more-button');
                if (more) { headline.appendChild(more); }
            }
        }
        page.lanes[0].appendChild(fragment);
        page.renderedCount = end;
        state.renderedCount = state.groupCards.length;
        state.loadedCount = Math.max(40, state.renderedCount);
        layoutBattleCards();
        queueResize();
    }
    function invalidateCardFlow() {
        state.cardFlowToken += 1;
        state.cardFlowQueued = false;
        state.cardFlowAttempts = 0;
        if (state.cardFlowTimer !== null) {
            try { window.clearTimeout(state.cardFlowTimer); } catch (error) { /* The retired token also guards retained callbacks. */ }
            state.cardFlowTimer = null;
        }
    }
    function arrangeCardLanes(desired, page) {
        var focused = document.activeElement, scrollTop = nodes.scroll.scrollTop, moved = false;
        var wasTransferring = state.targetFocusTransfer; state.targetFocusTransfer = true;
        try {
            desired.forEach(function (cards, index) {
                var lane = page.lanes[index], cursor = lane.firstElementChild;
                cards.forEach(function (card) {
                    if (card !== cursor) { lane.insertBefore(card, cursor); moved = true; }
                    cursor = card.nextElementSibling;
                });
            });
            if (moved && focused && document.activeElement !== focused && typeof focused.focus === 'function') { focused.focus(); }
        } finally { state.targetFocusTransfer = wasTransferring; }
        if (!moved) { return; }
        nodes.scroll.scrollTop = scrollTop;
    }
    function hasExpandedBattle(page) {
        return (state.group === 'battles' || state.group === 'maps' || state.group === 'vehicles') &&
            ((page && page.cards) || state.groupCards || []).some(function (card) {
                var button = card.querySelector('.ss-more-button');
                return button && button.getAttribute('aria-expanded') === 'true';
            });
    }
    function queueCardFlow() {
        if (state.destroyed || state.cardFlowQueued || state.cardFlowAttempts >= 3 ||
                !state.cardLayoutWide || !hasExpandedBattle()) { return; }
        state.cardFlowQueued = true;
        var token = state.cardFlowToken;
        function settle() {
            if (state.destroyed || token !== state.cardFlowToken) { return; }
            state.cardFlowQueued = false;
            state.cardFlowAttempts += 1;
            var scale = state.nativeScale || 1, cardWidth = state.effectiveCardWidth;
            (state.cardPages || []).forEach(function (page) {
                if (!state.cardLayoutWide || !hasExpandedBattle(page) || !root.contains(page.columns)) { return; }
                var heights = [], valid = true;
                page.cards.forEach(function (card) {
                    var box = card.getBoundingClientRect(), height = box.height;
                    if (!(height > 1)) { height = card.offsetHeight; }
                    if (!hasNumber(height) || height <= 1 || !hasNumber(box.width) || Math.abs(box.width / scale - cardWidth) > 1) { valid = false; }
                    heights.push(height / scale);
                });
                if (valid) {
                    var next = [16, 68], desired = [[], []];
                    page.cards.forEach(function (card, index) {
                        var lane = next[0] <= next[1] ? 0 : 1;
                        desired[lane].push(card); next[lane] += heights[index] + 16;
                    });
                    arrangeCardLanes(desired, page);
                }
            });
            queueCardFlow(); finishFeedAnchor(); finishBattleJump(); finishPageJump(); updatePinnedFilters();
        }
        function deferSettle() {
            try { state.cardFlowTimer = window.setTimeout(function () {
                if (token !== state.cardFlowToken || state.destroyed) { return; }
                state.cardFlowTimer = null; settle();
            }, 16); } catch (error) { state.cardFlowQueued = false; }
        }
        if (typeof window.requestAnimationFrame === 'function') {
            window.requestAnimationFrame(function () {
                if (state.destroyed || token !== state.cardFlowToken) { return; }
                if (typeof window.requestAnimationFrame === 'function') { window.requestAnimationFrame(settle); }
                else { deferSettle(); }
            });
        } else { deferSettle(); }
    }
    function layoutAggregateCaptions(card) {
        if (card._ssCaptionsReady) { return; }
        var selectors = ['.ss-metric-name > .ss-cell-value', '.ss-credit-label-text',
            '.ss-credit-inline-label', '.ss-money-head > .ss-money-label',
            '.ss-money-head > .ss-money-value', '.ss-money-row > .ss-money-label',
            '.ss-group-kpi > .ss-kpi-label'];
        selectors.forEach(function (selector) {
            Array.prototype.forEach.call(card.querySelectorAll(selector), function (label) {
                var caption = label.textContent;
                if (!caption) { return; }
                label.classList.add('ss-caption-ellipsis'); label.classList.add('ss-hover-help');
                label.setAttribute('data-ss-help', caption); label.setAttribute('aria-label', caption);
                label.setAttribute('aria-controls', helpTooltip.id); label.setAttribute('aria-expanded', 'false');
                label.setAttribute('tabindex', '0'); label.removeAttribute('title');
                // The duplicate credit caption is visible only in compact mode.
                // Its CSS visibility, rather than aria-hidden, owns duplication.
                if (label.classList.contains('ss-credit-inline-label')) { label.removeAttribute('aria-hidden'); }
            });
        });
        card._ssCaptionsReady = true;
    }
    function layoutAggregateTables(card, available) {
        var holder = card.querySelector('.ss-details'), performance = holder && holder.querySelector('.ss-performance');
        var economy = holder && holder.querySelector('.ss-economy');
        if (!performance || !economy) { return; }
        var scale = state.nativeScale || 1;
        if (!(available > 0)) { available = holder.getBoundingClientRect().width / scale; }
        // Measure explicit text boxes, including the native font and actual
        // source actions. Average has no arrow and need not reserve its lane.
        var columns = [0, 0, 0], rows = performance.querySelectorAll('.ss-metric-head, .ss-metric-row');
        Array.prototype.forEach.call(rows, function (row) {
            for (var index = 0; index < 3; index += 1) {
                var cell = row.children[index + 1], text = cell.querySelector('.ss-table-text');
                if (!text) { continue; }
                var width = text.getBoundingClientRect().width / scale, style = window.getComputedStyle(cell);
                var action = cell.querySelector('.ss-metric-battle-link');
                if (action) {
                    var actionStyle = window.getComputedStyle(action);
                    width += (action.getBoundingClientRect().width + (parseFloat(actionStyle.marginLeft) || 0)) / scale;
                }
                width += ((parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0) +
                    (parseFloat(style.borderLeftWidth) || 0)) / scale;
                columns[index] = Math.max(columns[index], Math.ceil(width));
            }
        });
        var numberWidth = columns[0] + columns[1] + columns[2];
        // Keep a readable caption lane while lending finance the recovered
        // space. Exceptionally wide figures retain the stacked fallback.
        var minimumPerformance = Math.max(222, numberWidth + 79);
        var financeNumber = 54;
        Array.prototype.forEach.call(economy.querySelectorAll('.ss-table-text'), function (text) {
            financeNumber = Math.max(financeNumber, Math.ceil(text.getBoundingClientRect().width / scale) + 3);
        });
        Array.prototype.forEach.call(economy.querySelectorAll('.ss-credit-extreme-actions'), function (actions) {
            var width = 0;
            Array.prototype.forEach.call(actions.children, function (action) {
                var style = window.getComputedStyle(action);
                width += action.getBoundingClientRect().width + (parseFloat(style.marginLeft) || 0) +
                    (parseFloat(style.marginRight) || 0);
            });
            financeNumber = Math.max(financeNumber, Math.ceil(width / scale) + 6);
        });
        var financeMinimum = Math.max(244, financeNumber * 3 + 9);
        var paired = available >= minimumPerformance + financeMinimum;
        var performanceWidth = paired ? Math.max(minimumPerformance,
            Math.min(Math.round(available * 0.45), available - financeMinimum)) : available;
        var financeWidth = paired ? available - performanceWidth : available;
        if (holder.classList.contains('ss-paired-tables') !== paired) {
            holder.classList[paired ? 'add' : 'remove']('ss-paired-tables');
        }
        performance.style.flex = '0 0 ' + performanceWidth + 'rem';
        performance.style.width = performanceWidth + 'rem';
        economy.style.flex = '0 0 ' + financeWidth + 'rem';
        economy.style.width = financeWidth + 'rem';
        assignFinanceBudget(economy, financeWidth, financeNumber, paired);
        // Each table can use its full lane even when the two tables stack.
        // Move captions above figures only when their column would be too small.
        var contentWidth = performanceWidth - (paired ? 9 : 0);
        var captionBudget = contentWidth - numberWidth, compact = captionBudget < 70;
        performance.classList[compact ? 'add' : 'remove']('ss-metric-compact');
        var captionWidth = compact ? 0 : Math.min(captionBudget, Math.max(70, Math.min(110, contentWidth * 0.30)));
        var extraNumberWidth = Math.max(0, (contentWidth - captionWidth - numberWidth) / 3);
        Array.prototype.forEach.call(rows, function (row) {
            for (var index = 0; index < 3; index += 1) {
                var width = (columns[index] + extraNumberWidth) + 'rem';
                if (row.children[index + 1].style.width !== width) { row.children[index + 1].style.width = width; }
            }
        });
    }
    function layoutBattleTables(card, available) {
        var holder = card.querySelector('.ss-battle-details'), performance = holder && holder.querySelector('.ss-battle-performance');
        var economy = holder && holder.querySelector('.ss-economy');
        if (!performance || !economy) { return; }
        var scale = state.nativeScale || 1, financeNumber = 54, performanceNumber = 0;
        Array.prototype.forEach.call(economy.querySelectorAll('.ss-table-text'), function (text) {
            financeNumber = Math.max(financeNumber, Math.ceil(text.getBoundingClientRect().width / scale) + 3);
        });
        Array.prototype.forEach.call(performance.querySelectorAll('.ss-table-text'), function (text) {
            performanceNumber = Math.max(performanceNumber, Math.ceil(text.getBoundingClientRect().width / scale));
        });
        var wide = card.classList.contains('ss-battle-inline-captions');
        var valueWidth = Math.max(42, performanceNumber + 4);
        var performanceWidth = wide ? Math.max(190, Math.ceil(performanceNumber / 0.42) + 15) : Math.max(148, valueWidth + 84);
        var financeMinimum = Math.max(244, financeNumber * 3 + 9);
        var paired = available >= 416 && available >= performanceWidth + financeMinimum;
        var financeWidth = paired ? available - performanceWidth : available;
        if (wide && paired) { financeWidth = Math.min(financeWidth, Math.max(480, financeMinimum)); }
        holder.classList[paired ? 'remove' : 'add']('ss-battle-tables-stacked');
        holder.style.flexWrap = paired ? 'nowrap' : 'wrap';
        performance.style.flex = '0 0 ' + (paired ? performanceWidth : available) + 'rem';
        performance.style.width = (paired ? performanceWidth : available) + 'rem';
        Array.prototype.forEach.call(performance.querySelectorAll('.ss-battle-value'), function (value) {
            value.style.width = wide ? '' : valueWidth + 'rem';
        });
        economy.style.flex = '0 0 ' + financeWidth + 'rem';
        economy.style.width = financeWidth + 'rem';
        assignFinanceBudget(economy, financeWidth, financeNumber, paired);
    }
    function layoutCardBorderControls(card, logicalWidth, twoColumns) {
        var more = card.querySelector('.ss-more-button');
        if (!more) { return false; }
        var docked = !twoColumns && logicalWidth < 680;
        card.classList[docked ? 'add' : 'remove']('ss-card-border-more');
        var home = card.querySelector('.ss-group-stats') || card.querySelector('.ss-group-header');
        var holder = docked ? card : home;
        if (more.parentNode !== holder) {
            // In Gameface an absolute button nested in a flex item can use
            // that item's geometry. Dock it directly to the card, like Back.
            var focused = document.activeElement === more;
            if (docked) { holder.insertBefore(more, holder.firstChild); }
            else { holder.appendChild(more); }
            if (focused) { focusControl(more); }
        }
        return docked;
    }
    function cardCaptionHelp(node, label) {
        if (node.classList.contains('ss-hover-help')) { return; }
        var accessible = node.getAttribute('aria-label');
        node.classList.add('ss-hover-help');
        node.setAttribute('data-ss-help', accessible ? label + '\n' + accessible : label);
        if (!accessible) { node.setAttribute('aria-label', label); }
        node.setAttribute('aria-controls', helpTooltip.id); node.setAttribute('aria-expanded', 'false');
        node.setAttribute('tabindex', '0');
    }
    function layoutCardIdentity(identity, oneLineTitle, compactMeta) {
        var title = identity.querySelector('.ss-group-title'), free = identity.querySelector('.ss-free-xp');
        title.classList[oneLineTitle ? 'add' : 'remove']('ss-caption-ellipsis');
        if (oneLineTitle) { cardCaptionHelp(title, title.textContent); }
        var freeWidth = compactMeta ? free._ssAmountWidth : '';
        if (free.style.flexBasis !== freeWidth) { free.style.flexBasis = freeWidth; }
        if (compactMeta && !free.classList.contains('ss-hover-help')) {
            cardCaptionHelp(free, t('xp.free') + ' ' + free.querySelector('strong').textContent);
        }
    }
    function layoutAggregateHeadline(card, headline, width, docked, twoColumns) {
        var ultraWide = width + 14 >= 700, wide = twoColumns && !ultraWide;
        var count = headline.querySelector('.ss-group-count');
        var smallCount = wide && count.querySelector('.ss-kpi-value').textContent.length <= 4;
        var countWidth = smallCount ? '48rem' : '';
        if (count.style.flexBasis !== countWidth) { count.style.flexBasis = countWidth; }
        if (count.style.width !== countWidth) { count.style.width = countWidth; }
        var statsWidth = 194 - (smallCount ? 12 : 0);
        var actionWidth = !docked && headline.querySelector('.ss-map-more-button') ? (wide ? 72 : 76) : 0;
        var sortWidth = card._ssSortWidth || 0;
        var wn8Extra = 32;
        var wideWN8 = ultraWide || width - statsWidth - sortWidth - actionWidth - wn8Extra >= 240;
        if (wideWN8) { statsWidth += wn8Extra; }
        if (sortWidth) {
            // Spend the extra width on the localized caption after reserving
            // room for the thumbnail, name and vehicle metadata.
            if (ultraWide) { sortWidth = Math.max(sortWidth, Math.min(190, width - statsWidth - actionWidth - 220)); }
            var sortHost = headline.querySelector('.ss-group-sort-host');
            if (sortHost.style.width !== sortWidth + 'rem') { sortHost.style.width = sortWidth + 'rem'; }
            statsWidth += sortWidth;
        }
        var availableIdentity = width - statsWidth - actionWidth;
        // Use the logical slots while Gameface still reports the old geometry.
        // Keep room for the thumbnail and text before stacking the headline.
        var stacked = availableIdentity < (actionWidth ? 148 : 176);
        var inlineDocked = docked && !stacked;
        card.classList[stacked ? 'add' : 'remove']('ss-compact-headline');
        card.classList[inlineDocked ? 'add' : 'remove']('ss-inline-docked-headline');
        card.classList[wide ? 'add' : 'remove']('ss-wide-aggregate-headline');
        card.classList[ultraWide ? 'add' : 'remove']('ss-ultra-wide-headline');
        card.classList[wideWN8 ? 'add' : 'remove']('ss-wn8-caption-wide');
        var identity = card.querySelector('.ss-group-identity');
        var compactMeta = !stacked && availableIdentity < (wide || ultraWide ? 240 : 176);
        card.classList[compactMeta ? 'add' : 'remove']('ss-compact-aggregate-meta');
        layoutCardIdentity(identity, wide || ultraWide, compactMeta);
        var identityWidth = stacked ? '100%' : inlineDocked ? (width - statsWidth) + 'rem' : '';
        var headlineWidth = stacked ? '100%' : inlineDocked ? statsWidth + 'rem' : '';
        if (identity.style.width !== identityWidth) { identity.style.width = identityWidth; }
        if (headline.style.width !== headlineWidth) { headline.style.width = headlineWidth; }
    }
    function layoutBattleCards(duringResize) {
        if (workspace && workspace.tab() !== 'statistics') { workspace.redraw(); return; }
        if (!state.cardPages || !state.cardPages.length) { return; }
        var scale = state.nativeScale || 1, width = nodes.groups.getBoundingClientRect().width / scale;
        if (state.logicalSize || (state.payload && state.payload.window_size) || !(width > 0)) {
            var payload = state.payload || {}, viewport = payload.viewport || {};
            var preferred = state.logicalSize && state.logicalSize.width;
            if (!hasNumber(preferred) && payload.window_size) { preferred = payload.window_size[0]; }
            if (!hasNumber(preferred)) { preferred = 700; }
            var available = hasNumber(viewport.width) ? viewport.width : window.innerWidth;
            width = Math.max(0, resizePanelDimensions().width - scrollContentInset());
        }
        var cardWidth = (state.cardWidths || {battles:500, vehicles:560, maps:560, tiers:520})[state.group];
        var wider = Math.max(cardWidth, (state.wideCardWidths || {battles:720, vehicles:720, maps:720, tiers:720})[state.group]);
        if (width >= wider * 2 + 64) { cardWidth = wider; }
        var columnWidth = cardWidth * 2 + 64, wide = width >= columnWidth;
        // A default aggregate card may use its wider preset on a single lane.
        // Otherwise a medium window wastes space while both tables stack.
        // Explicit ordinary widths and all battle card presets remain fixed.
        var ordinary = {vehicles:560, maps:560, tiers:520};
        if (!wide && ordinary[state.group] === cardWidth) { cardWidth = Math.min(width, wider); }
        state.effectiveCardWidth = cardWidth;
        var layoutKey = [wide, cardWidth, scale, Math.round(Math.min(width, cardWidth) * 1000)].join(':');
        var changed = state.cardLayoutKey !== layoutKey;
        if (duringResize && !changed) { return; }
        if (changed) { invalidateCardFlow(); }
        nodes.groups.className = 'ss-card-layout' + (state.renderedFeed ? ' ss-feed-layout' : '') +
            (state.feedStaging ? ' ss-feed-staging' : '') +
            (wide ? ' ss-two-columns ss-card-stream' : '') + (wide && state.group === 'battles' ? ' ss-battle-stream' : '') +
            (Math.min(width, cardWidth) < 500 ? ' ss-stacked-more' : '') +
            (Math.min(width, cardWidth) < (state.group === 'battles' ? 430 : 500) ? ' ss-narrow-cards' : '');
        (state.cardPages || []).forEach(function (page) {
            page.columns.style.width = (wide ? columnWidth : cardWidth) + 'rem';
            page.columns.style.flexBasis = (wide ? columnWidth : cardWidth) + 'rem';
            page.lanes.forEach(function (lane) {
                lane.style.width = cardWidth + 'rem'; lane.style.flex = wide ? '0 0 ' + cardWidth + 'rem' : '1 1 0rem';
            });
            var desired = [[], []], expanded = wide && hasExpandedBattle(page);
            page.cards.forEach(function (card, index) {
                var lane = page.lanes[wide ? index % 2 : 0];
                if (changed || !expanded || page.key !== layoutKey) { desired[wide ? index % 2 : 0].push(card); }
                else if (card.parentNode !== page.lanes[0] && card.parentNode !== page.lanes[1]) { lane.appendChild(card); }
            });
            if (changed || !expanded || page.key !== layoutKey) { arrangeCardLanes(desired, page); }
            page.key = layoutKey;
        });
        var owned = [], cards = state.groupCards || [], total = state.renderedFeed ? state.renderedFeed.total : state.list.length;
        var logicalWidth = Math.min(width, cardWidth), contentWidth = Math.max(1, logicalWidth - 14);
        cards.forEach(function (card, index) {
            var borderControls = layoutCardBorderControls(card, logicalWidth, wide);
            var headline = card.querySelector('.ss-group-stats');
            if (headline) { layoutAggregateHeadline(card, headline, contentWidth, borderControls, wide); }
            if (state.group === 'battles') {
                // The card's assigned logical width is independent of its
                // caption layout; changing the class cannot change this input.
                var inlineCaptions = logicalWidth >= 700;
                if (card.classList.contains('ss-battle-inline-captions') !== inlineCaptions) {
                    card.classList[inlineCaptions ? 'add' : 'remove']('ss-battle-inline-captions');
                }
                // When a map has its own caption, the short date and vehicle
                // metadata can share the second identity row with the XP.
                var compactIdentity = logicalWidth >= 430 && !!card.querySelector('.ss-battle-map-visual');
                card.classList[compactIdentity ? 'add' : 'remove']('ss-battle-compact-identity');
                layoutCardIdentity(card.querySelector('.ss-group-name'), compactIdentity, compactIdentity);
            }
            if (state.group !== 'battles') {
                layoutAggregateCaptions(card);
                layoutAggregateTables(card, contentWidth);
                card.classList[logicalWidth >= 700 ? 'add' : 'remove']('ss-history-two-columns');
            } else {
                layoutBattleTables(card, contentWidth);
            }
            layoutMoreColumns(card, contentWidth);
            card.setAttribute('aria-posinset', String(Number(card.getAttribute('data-list-index')) + 1));
            card.setAttribute('aria-setsize', String(total));
            if (index + 1 < cards.length) { card.setAttribute('aria-flowto', cards[index + 1].id); }
            else { card.removeAttribute('aria-flowto'); }
            owned.push(card.id);
        });
        nodes.groups.setAttribute('aria-owns', owned.join(' '));
        state.cardLayoutWide = wide; state.cardLayoutKey = layoutKey;
        layoutCreditPairs(nodes.groups);
        queueCardFlow();
    }
    function feedCollectionIdentity(scope) {
        var order = getOrder(scope);
        return JSON.stringify([state.payload.account_key, scopeName(), scope.period_id, scope.order_epoch, state.group,
            order.metric, order.statistic, order.direction, order.chronology]);
    }
    function feedIdentity(scope) { return feedCollectionIdentity(scope) + '/' + state.language; }
    function feedContextIdentity() {
        var scope = currentScope();
        return JSON.stringify([state.payload.account_key, scopeName(), scope.period_id, scope.order_epoch, state.group]);
    }
    function earlierDataRevision(candidate, current) {
        // Projection generations change on rebuild. Only their own counters
        // can establish which snapshot is older.
        var parsed = /^(.+):(\d+)$/.exec(candidate), known = /^(.+):(\d+)$/.exec(current);
        return parsed && known && parsed[1] === known[1] && Number(parsed[2]) < Number(known[2]);
    }
    function hasOlderPageReply(snapshot) {
        if (!state.payload || snapshot.account_key !== state.payload.account_key || state.orderIntent) { return false; }
        var incoming = snapshot.scopes[scopeName()], current = currentScope(), returning = state.battleReturn;
        var meta = incoming && incoming.pagination && incoming.pagination[state.group];
        var focus = incoming && incoming.battle_focus, pending = state.pendingBattle;
        if (focus && pending && focus.request_id === pending.request_id) { return false; }
        return meta && meta.request_id && current && incoming.period_id === current.period_id &&
            !(returning && returning.phase === 'page' && meta.request_id === returning.request) &&
            earlierDataRevision(incoming.data_revision, current.data_revision);
    }
    function hasOlderHistoryReply(snapshot) {
        if (!state.payload || snapshot.account_key !== state.payload.account_key) { return false; }
        return Object.keys(snapshot.scopes).some(function (name) {
            var incoming = snapshot.scopes[name], current = state.payload.scopes[name];
            // A nested page changes view state even when the battle data and
            // sort order are unchanged. The native counter survives card remounts.
            return incoming && current && incoming.period_id === current.period_id && incoming.order_epoch === current.order_epoch &&
                hasNumber(incoming.history_navigation_revision) && hasNumber(current.history_navigation_revision) &&
                incoming.history_navigation_revision < current.history_navigation_revision;
        });
    }
    function cancelUITimer(timer) {
        if (timer !== null && timer !== undefined) { try { window.clearTimeout(timer); } catch (error) { /* Ownership guards retire retained callbacks. */ } }
    }
    function retireFeed() {
        var feed = state.feed;
        state.feed = null; cancelPageJump();
        if (feed) { feed.prependAnchor = null; }
        if (feed && feed.pending) { cancelUITimer(feed.pending.timer); }
    }
    function captureFeedAnchor(feed, retainedIndex) {
        if (state.feed !== feed || state.renderedFeed !== feed || feed.topRequested ||
                state.pageJump || state.battleJump || !state.cardPages || !state.cardPages.length) { return; }
        var page = retainedIndex === undefined ? state.cardPages[0] :
            state.cardPages.filter(function (item) { return item.index === retainedIndex; })[0];
        if (!page) { return; }
        var anchor = feed.prependAnchor, section = page.section;
        if (anchor && (Date.now() >= anchor.deadline || anchor.attempts >= 40 ||
                (retainedIndex !== undefined && anchor.section !== section))) { feed.prependAnchor = null; }
        if (feed.prependAnchor) { return; }
        var box = section.getBoundingClientRect();
        var viewport = nodes.scroll.getBoundingClientRect(), rawTop = nodes.scroll.scrollTop;
        if (!(box.height > 1) || !(box.width > 1)) { return; }
        feed.prependAnchor = {section:section, position:box.top - viewport.top + rawTop,
            scroll:state.scrollTarget === null ? rawTop : state.scrollTarget, remaining:3, attempts:0, deadline:Date.now() + 2000};
    }
    function finishFeedAnchor(measured) {
        var feed = state.feed, anchor = feed && feed.prependAnchor;
        if (!anchor) { return; }
        if (state.destroyed || state.renderedFeed !== feed || feed.topRequested || state.pageJump || state.battleJump ||
                !nodes.groups.contains(anchor.section)) { feed.prependAnchor = null; return; }
        if (Date.now() >= anchor.deadline || anchor.attempts >= 40) { feed.prependAnchor = null; return; }
        var box = anchor.section.getBoundingClientRect(), viewport = nodes.scroll.getBoundingClientRect();
        var valid = box.height > 1 && box.width > 1, beforeAnchor = true;
        (state.cardPages || []).forEach(function (page) {
            if (page.section === anchor.section) { beforeAnchor = false; }
            if (!beforeAnchor) { return; }
            page.cards.forEach(function (card) {
                var rect = card.getBoundingClientRect();
                if (!(rect.height > 1) || !(rect.width > 1)) { valid = false; }
            });
        });
        if (valid) {
            state.scrollTarget = Math.max(0, anchor.scroll + box.top - viewport.top + nodes.scroll.scrollTop - anchor.position);
            nodes.scroll.scrollTop = state.scrollTarget;
        }
        // Native page/column heights can settle after the insertion frame.
        // A newer user intent clears this anchor before moving the viewport.
        if (measured) {
            anchor.attempts += 1;
            if ((valid && --anchor.remaining <= 0) || anchor.attempts >= 40) { feed.prependAnchor = null; }
            else { queueResize(); }
        }
    }
    function revealFeedTop(feed) {
        feed.prependAnchor = null; feed.topRequested = false; feed.navigationPage = null;
        if (feed.start !== 0 || (state.renderedFeed !== feed && feed.last !== 0)) {
            // A direct jump need not download every intervening page. Keep
            // their cache entries, but render a contiguous window at page one.
            feed.start = 0; feed.last = 0; feed.current = 0; feed.version += 1;
        }
        cancelPageJump(); resetViewScroll();
    }
    function pageBoundary(feed, index, loading) {
        var section = element('div', 'ss-continuous-page');
        section.setAttribute('data-page-index', String(index));
        section.setAttribute('aria-label', t('page.status', [index + 1, feed.pages]));
        var divider = append(section, element('div', 'ss-page-divider'));
        append(divider, element('span', 'ss-page-divider-label', t('page.status', [index + 1, feed.pages])));
        var first = feed.group === 'battles' && feed.cache[index] && feed.cache[index][0];
        if (!loading && first && hasNumber(first.started_at)) {
            var firstDate = append(section, element('div', 'ss-page-first-battle', date(first.started_at, false)));
            firstDate.setAttribute('data-started-at', String(first.started_at));
        }
        if (loading) {
            var spinner = append(section, element('div', 'ss-page-spinner'));
            spinner.setAttribute('role', 'status'); spinner.setAttribute('aria-label', t('page.loading'));
            section.setAttribute('aria-busy', 'true');
        }
        return section;
    }
    function showFeedPending(feed) {
        if (state.feed !== feed) { return; }
        var prior = nodes.groups.querySelector('.ss-page-pending');
        var index = feed.pending ? feed.pending.page : feed.error;
        if ((index !== null && index < feed.start) || (prior && Number(prior.getAttribute('data-page-index')) < feed.start)) { captureFeedAnchor(feed); }
        var old = nodes.groups.querySelector('.ss-page-pending');
        if (old && old.parentNode) { old.parentNode.removeChild(old); }
        if (state.renderedFeed !== feed && feed.refreshing && feed.pending) { return; }
        if (!feed.pending && feed.error === null) { finishFeedAnchor(); return; }
        var section = pageBoundary(feed, index, !!feed.pending);
        section.className += ' ss-page-pending';
        if (feed.error !== null && !feed.pending) {
            var status = append(section, element('div', 'ss-page-status', t('page.error')));
            var retry = append(status, element('button', 'ss-control ss-button'));
            append(retry, element('span', 'ss-control-label', t('page.retry')));
            retry.type = 'button'; retry.onclick = function () { if (state.feed === feed) { requestFeedPage(feed, index, feed.errorNavigate); } };
        }
        if (index < feed.start) { nodes.groups.insertBefore(section, nodes.groups.firstChild); }
        else { append(nodes.groups, section); }
        finishFeedAnchor();
        if (feed.prependAnchor) { queueResize(); }
    }
    function includeFeedPage(feed, index, navigate) {
        // Keep three neighbouring pages mounted. When scrolling forward,
        // preserve a retained page's position as its predecessor leaves.
        var start = Math.min(feed.start, index), last = Math.max(feed.last, index);
        if (index < feed.start) {
            if (!navigate) { captureFeedAnchor(feed); }
            last = Math.min(last, start + 2);
        } else if (index > feed.last) {
            start = Math.max(start, last - 2);
            if (!navigate && start > feed.start) { captureFeedAnchor(feed, start); }
        }
        feed.start = start; feed.last = last;
    }
    function requestFeedPage(feed, index, navigate) {
        if (state.destroyed || state.pendingBattle || state.feed !== feed || feed.pending || index < 0 || index >= feed.pages) { return; }
        if (navigate) { cancelPageJump(); feed.refreshAnchor = null; }
        var anchor = feed.refreshing && feed.refreshAnchor && feed.refreshAnchor.id;
        if (!anchor && Object.prototype.hasOwnProperty.call(feed.cache, index) && index >= feed.start - 1 && index <= feed.last + 1) {
            includeFeedPage(feed, index, navigate);
            feed.error = null;
            if (navigate) { beginPageJump(feed, index); }
            render(); return;
        }
        var request = 'page-' + Date.now().toString(36) + '-' + (++state.feedSequence);
        var pending = {page:index, id:request, navigate:!!navigate, anchor:anchor || null, timer:null};
        var returning = state.battleReturn;
        var optional = returning && returning.phase === 'restore' && index === returning.neighbor;
        // Leave time to mount and focus the exact source if its neighboring page never arrives.
        var timeout = optional ? Math.max(0, returning.deadline - Date.now() - 1000) : 10000;
        function fail() {
            if (state.destroyed || state.feed !== feed || feed.pending !== pending) { return; }
            if (optional && state.battleReturn === returning && discardBattleReturnNeighbor(returning, feed)) {
                // The exact source page already arrived. Finish the return
                // if its optional surrounding page could not be loaded.
                render(); return;
            }
            feed.pending = null; feed.error = index; feed.errorNavigate = pending.navigate;
            if (state.renderedFeed !== feed) { nodes.groups.setAttribute('aria-busy', 'false'); }
            showFeedPending(feed); updateFeedControls(); setStatus(t('page.error'));
        }
        function send() {
            if (state.destroyed || state.feed !== feed || feed.pending !== pending || !sameContext(feed.context)) { return; }
            if (state.pendingBattle) {
                cancelUITimer(pending.timer); feed.pending = null;
                showFeedPending(feed); updateFeedControls(); return;
            }
            var args = {scope:feed.context.scope, group:feed.group, page:index, period_id:feed.context.period_id,
                account_key:feed.context.account_key, request_id:request};
            if (feed.context.order_epoch) { args.order_epoch = feed.context.order_epoch; }
            if (pending.anchor) { args.anchor_id = pending.anchor; }
            if (!invoke('page', args)) {
                cancelUITimer(pending.timer); fail();
            }
        }
        feed.pending = pending; feed.error = null;
        if (state.renderedFeed !== feed) { nodes.groups.setAttribute('aria-busy', 'true'); }
        pending.timer = window.setTimeout(fail, timeout);
        showFeedPending(feed); updateFeedControls();
        // Never invoke a synchronous native model callback from inside render.
        if (typeof window.requestAnimationFrame === 'function') { window.requestAnimationFrame(send); }
        else { window.setTimeout(send, 0); }
    }
    function captureRefreshAnchor(index) {
        var page = (state.cardPages || []).filter(function (item) { return item.index === index; })[0];
        if (!page) { return null; }
        var viewport = nodes.scroll.getBoundingClientRect(), top = viewport.top + pinnedFilterHeight();
        var section = page.section.getBoundingClientRect(), node = null, offset = null;
        page.cards.some(function (card) {
            var box = card.getBoundingClientRect();
            if (!(box.height > 1 && box.bottom > top && box.top < viewport.bottom)) { return false; }
            node = card; offset = box.top - viewport.top; return true;
        });
        return {index:index, id:node && node.getAttribute('data-group-id'),
            offset:offset,
            sectionOffset:section.top - viewport.top, remaining:3, attempts:0, deadline:null};
    }
    function visibleRefreshPage(feed) {
        var viewport = nodes.scroll.getBoundingClientRect(), scale = state.nativeScale || 1;
        var edge = viewport.top + pinnedFilterHeight() + 24 * scale, current = null, last = null;
        (state.cardPages || []).forEach(function (page) {
            var box = page.section.getBoundingClientRect();
            if (!(box.height > 1)) { return; }
            if (current === null || box.top <= edge) { current = page.index; }
            last = {index:page.index, bottom:box.bottom};
        });
        // The short last page may fit below the filter bar at the bottom.
        if (last && last.bottom <= viewport.bottom + 2 * scale) { return last.index; }
        return current === null ? feed.current : current;
    }
    function retargetFeedRefresh(feed, page) {
        if (feed.start === page) { return; }
        if (feed.pending) { cancelUITimer(feed.pending.timer); feed.pending = null; }
        feed.start = feed.last = feed.current = page;
        feed.error = null;
        suspendResizePrefetch();
    }
    function deferFeedRefresh(feed) {
        var work = feed.refreshInput;
        if (work) {
            work.frames = 0;
            if (work.waiting && !state.scrollbarDrag) { work.waiting = false; work.schedule(); }
            return;
        }
        work = {frames:0, attempts:0, offset:null, waiting:false, schedule:schedule}; feed.refreshInput = work;
        function schedule() {
            if (typeof window.requestAnimationFrame === 'function') { window.requestAnimationFrame(settle); }
            else { window.setTimeout(settle, 16); }
        }
        function settle() {
            if (state.destroyed || state.feed !== feed || feed.refreshInput !== work || state.renderedFeed === feed) { return; }
            work.frames += 1; work.attempts += 1;
            // Wheel and rail setters can be acknowledged on a later paint.
            // Default keyboard scrolling can start after the input callback.
            if (state.scrollbarDrag) { work.waiting = true; return; }
            if (work.attempts < 60 && (work.frames < 8 ||
                    battleScrollPending({requestedOffset:work.offset === null ? nodes.scroll.scrollTop : work.offset}))) {
                schedule(); return;
            }
            feed.refreshInput = null;
            render();
        }
        schedule();
    }
    function finishRefreshAnchor() {
        var feed = state.feed, anchor = feed && feed.refreshAnchor;
        if (!anchor || state.renderedFeed !== feed) { return; }
        if (anchor.deadline === null) { anchor.deadline = Date.now() + 2000; }
        if (Date.now() >= anchor.deadline || state.battleJump || state.pageJump || state.battleReturn) { feed.refreshAnchor = null; return; }
        anchor.attempts += 1;
        var page = (state.cardPages || []).filter(function (item) { return item.index === anchor.index; })[0];
        var card = anchor.id && page && page.cards.filter(function (item) { return item.getAttribute('data-group-id') === anchor.id; })[0];
        var node = card || (page && page.section), scroll = nodes.scroll;
        var box = node && node.getBoundingClientRect(), viewport = scroll.getBoundingClientRect();
        if (box && box.height > 1 && viewport.height > 1 && !state.cardFlowQueued) {
            var offset = card ? anchor.offset : anchor.sectionOffset;
            var origin = battleLayoutOffset(node, scroll);
            var position = origin === null ? scroll.scrollTop + box.top - viewport.top : origin;
            var destination = Math.max(0, Math.min(scrollbarMetrics().maximum, position - offset));
            if (Math.abs(scroll.scrollTop - destination) > (state.nativeScale || 1)) {
                scroll.scrollTop = destination;
            }
            if (Math.abs(scroll.scrollTop - destination) <= (state.nativeScale || 1)) { anchor.remaining -= 1; }
        }
        if (anchor.remaining <= 0 || anchor.attempts >= 40) { feed.refreshAnchor = null; }
        else if (typeof window.requestAnimationFrame === 'function') { queueResize(); }
        else { window.setTimeout(function () { if (state.feed === feed && feed.refreshAnchor === anchor) { queueResize(); } }, 16); }
    }
    function prepareFeed(scope) {
        var intent = state.orderIntent;
        if (intent && intent.timer !== undefined && intent.group === state.group && state.feed && sameContext(intent.context)) {
            return state.feed;
        }
        var meta = scope.pagination && scope.pagination[state.group];
        if (!state.nativeSession || !meta || !hasNumber(meta.page) || !hasNumber(meta.pages) || !hasNumber(meta.total) ||
                meta.pages < 1 || meta.page < 0 || meta.page >= meta.pages || meta.total < 0) { retireFeed(); return null; }
        var key = feedIdentity(scope), collectionKey = feedCollectionIdentity(scope), revision = String(scope.data_revision || JSON.stringify(scope.summary));
        var feed = state.feed, old = state.renderedFeed;
        var focus = scope.battle_focus, target = state.highlightedBattle, following = battleOwnsViewport();
        var focusedPage = following && focus && focus.request_id === target.request_id &&
            String(focus.id) === target.id ? meta.page : null;
        // A superseded navigation response can arrive after the focus response.
        // Keep the mounted selection even if that reply has a different revision.
        if (following && feed && feed.key === key && (meta.request_id || focus) && focusedPage === null) { return feed; }
        if (feed && feed.key === key && feed.refreshing && feed !== old && (feed.pending || feed.refreshInput) &&
                meta.total > 0 && feed.start < meta.pages && focusedPage === null) {
            // The in-flight request is still for the visible page. Later
            // revisions must not keep retiring and reissuing that request.
            if (feed.revision !== revision) { feed.cache = {}; feed.signatures = {}; }
            feed.revision = revision;
        }
        if (!feed || feed.key !== key || feed.revision !== revision || (focusedPage !== null && focusedPage !== feed.start)) {
            var ownedJump = state.pageJump && state.pageJump.feed === feed ? state.pageJump : null;
            var navigation = feed && feed.collectionKey === collectionKey && feed.pending && feed.pending.navigate ? feed.pending.page :
                feed && feed.collectionKey === collectionKey ? ownedJump ? ownedJump.page : feed.navigationPage : null;
            var navigationDeadline = ownedJump ? ownedJump.deadline : feed && feed.navigationDeadline;
            var topRequested = feed && feed.collectionKey === collectionKey && feed.topRequested;
            var returning = state.battleReturn;
            var refreshing = meta.total > 0 && state.feedForceStart === null && focusedPage === null && !hasNumber(navigation) &&
                !topRequested && !state.battleJump && !returning && old && old.collectionKey === collectionKey;
            retireFeed();
            var start = state.feedForceStart !== null ? state.feedForceStart : focusedPage !== null ? focusedPage :
                hasNumber(navigation) ? navigation : topRequested ? 0 : refreshing ? visibleRefreshPage(old) : meta.page;
            start = Math.max(0, Math.min(start, meta.pages - 1));
            var neighbor = returning && returning.mounted && state.feedForceStart !== null && hasNumber(returning.neighbor) ? returning.neighbor : start;
            // Rebuild around one visible page. Previously visited pages can
            // be loaded from the new revision as the user reaches either edge.
            feed = {key:key, collectionKey:collectionKey, contextKey:feedContextIdentity(), revision:revision, context:viewContext(), group:state.group, cache:{}, signatures:{}, pending:null,
                error:null, start:Math.min(start, neighbor), last:Math.max(start, neighbor), current:start,
                pages:meta.pages, total:meta.total, size:meta.page_size || 40, version:0, navigationPage:null, navigationDeadline:null,
                topRequested:!!topRequested, prependAnchor:null, refreshing:!!refreshing, refreshAnchor:null};
            if (hasNumber(navigation)) {
                feed.navigationPage = Math.max(0, Math.min(navigation, meta.pages - 1));
                feed.navigationDeadline = navigationDeadline;
            }
            state.feed = feed; state.feedForceStart = null;
            if (refreshing) { suspendResizePrefetch(); }
        }
        feed.pages = meta.pages; feed.total = meta.total;
        feed.last = Math.min(feed.last, meta.pages - 1);
        var anchor = null;
        if (feed.refreshing && old && feed !== old && !feed.refreshInput && !feed.topRequested && focusedPage === null) {
            if (state.scrollbarDrag) { deferFeedRefresh(feed); }
            else {
                if (!feed.refreshAnchor) {
                    var visiblePage = visibleRefreshPage(old);
                    feed.refreshAnchor = captureRefreshAnchor(visiblePage);
                    retargetFeedRefresh(feed, Math.max(0, Math.min(visiblePage, meta.pages - 1)));
                    if (feed.pending && feed.pending.anchor !== (feed.refreshAnchor && feed.refreshAnchor.id)) {
                        cancelUITimer(feed.pending.timer); feed.pending = null;
                    }
                }
                anchor = feed.refreshAnchor;
            }
        }
        var pending = feed.pending;
        var anchoredReply = pending && pending.anchor && meta.request_id === pending.id;
        var matching = !pending || anchoredReply || (!pending.anchor && meta.page === pending.page &&
            (!meta.request_id || meta.request_id === pending.id));
        if (matching) {
            var rows = scope[state.group] || [], signature = JSON.stringify(rows);
            if (Object.prototype.hasOwnProperty.call(feed.signatures, meta.page) && feed.signatures[meta.page] !== signature) { feed.version += 1; }
            feed.signatures[meta.page] = signature; feed.cache[meta.page] = rows.slice(0);
            if (pending) {
                if (meta.page < feed.start - 1 && !pending.navigate) { captureFeedAnchor(feed); }
                cancelUITimer(pending.timer);
                feed.pending = null; feed.error = null;
                if (anchoredReply) {
                    if (anchor) {
                        retargetFeedRefresh(feed, meta.page);
                        anchor.index = meta.page;
                        // The server falls back to the requested page if the row left the period.
                        if (!rows.some(function (row) { return String(row.id) === anchor.id; })) { anchor.id = null; }
                    }
                } else {
                    // A cancelled direct Top request may still fill its cache;
                    // it must not splice a gap into the user's current window.
                    if (meta.page >= feed.start - 1 && meta.page <= feed.last + 1) {
                        includeFeedPage(feed, meta.page, pending.navigate);
                    }
                }
                if (pending.navigate) { feed.navigationPage = meta.page; }
            }
        }
        var patch = scope.battle_history;
        if (patch && patch.kind === state.group && patch.battle_list) {
            Object.keys(feed.cache).forEach(function (page) {
                var changed = false;
                feed.cache[page] = feed.cache[page].map(function (row) {
                    if (String(row.id) !== String(patch.id) || JSON.stringify(row.battle_list) === JSON.stringify(patch.battle_list)) { return row; }
                    var copy = {}; Object.keys(row).forEach(function (key) { copy[key] = row[key]; });
                    copy.battle_list = patch.battle_list; changed = true; return copy;
                });
                if (changed) { feed.signatures[page] = JSON.stringify(feed.cache[page]); feed.version += 1; }
            });
        }
        if (feed.topRequested && Object.prototype.hasOwnProperty.call(feed.cache, 0)) { revealFeedTop(feed); }
        if (!feed.pending && feed.error === null && feed.topRequested) { requestFeedPage(feed, 0, false); }
        if (!feed.pending && feed.error === null && !feed.topRequested && !feed.refreshInput) {
            if (anchor && anchor.id) {
                var located = Object.keys(feed.cache).some(function (page) {
                    if (!feed.cache[page].some(function (row) { return String(row.id) === anchor.id; })) { return false; }
                    retargetFeedRefresh(feed, Number(page)); anchor.index = Number(page); return true;
                });
                if (!located) { requestFeedPage(feed, feed.start, false); }
            }
            for (var index = feed.start; index <= feed.last; index += 1) {
                if (!Object.prototype.hasOwnProperty.call(feed.cache, index)) { requestFeedPage(feed, index, false); break; }
            }
            if (!feed.pending && hasNumber(feed.navigationPage)) {
                beginPageJump(feed, feed.navigationPage, feed.navigationDeadline);
            }
        }
        return feed;
    }
    function createCardPage(index, items, feed) {
        var section = feed ? pageBoundary(feed, index, false) : nodes.groups;
        if (feed) { append(nodes.groups, section); }
        var holder = feed ? append(section, element('div', 'ss-page-cards')) : section;
        var columns = append(holder, element('div', 'ss-card-columns'));
        columns.setAttribute('role', 'presentation');
        var page = {index:index, section:section, columns:columns, items:items, cards:[], renderedCount:0,
            offset:feed ? index * feed.size : 0, lanes:[append(columns, element('div', 'ss-card-column ss-card-column-left')),
                append(columns, element('div', 'ss-card-column ss-card-column-right'))]};
        page.lanes.forEach(function (lane) { lane.setAttribute('role', 'presentation'); });
        return page;
    }
    function updateFeedControls() {
        if (state.payload && state.payload.scopes) { renderFilterActivity(currentScope()); }
        var feed = state.renderedFeed;
        if (!feed) { return; }
        document.getElementById('ss-page-previous').disabled = !!(state.feed && state.feed.pending) || feed.current <= 0;
        document.getElementById('ss-page-next').disabled = !!(state.feed && state.feed.pending) || feed.current + 1 >= feed.pages;
        document.getElementById('ss-page-label').textContent = t('page.status', [feed.current + 1, feed.pages]);
    }
    function renderGroups(scope) {
        var feed = prepareFeed(scope), complete = true;
        renderSelects(scope);
        document.getElementById('ss-sorting').style.display = 'flex';
        document.getElementById('ss-pagination').style.display = 'flex';
        var meta = scope.pagination && scope.pagination[state.group];
        nodes['list-meta'].textContent = t('groups.' + state.group + '.total', [number(meta ? meta.total : (scope[state.group] || []).length)]);
        if (feed) {
            if (feed.refreshing && state.renderedFeed !== feed && (feed.refreshInput || feed.error !== null ||
                    (feed.pending && feed.pending.anchor))) { complete = false; }
            for (var index = feed.start; index <= feed.last; index += 1) {
                if (!Object.prototype.hasOwnProperty.call(feed.cache, index)) { complete = false; break; }
            }
            if (!complete && state.renderedFeed && state.groupCards && state.groupCards.length) {
                stageFeedContext(feed.contextKey !== state.renderedFeed.contextKey);
                nodes.groups.setAttribute('aria-busy', String(feed.error === null)); updateFeedControls(); return;
            }
        }
        var renderKey = [state.language, state.appearanceCSS, feed && feed.version].join('|');
        var reuse = feed && state.renderedFeed === feed && state.cardRenderKey === renderKey;
        if (!reuse) {
            if (feed && feed.refreshing) {
                feed.refreshing = false;
                suspendResizePrefetch();
            }
            var previousHeight = nodes.groups.getBoundingClientRect().height;
            if (previousHeight > 0) { nodes.groups.style.minHeight = previousHeight + 'px'; state.groupMinHeight = true; }
            invalidateCardFlow(); retireHistoryCards(); clear(nodes.groups);
            nodes.groups.className = 'ss-card-layout' + (feed ? ' ss-feed-layout' : '');
            nodes.groups.setAttribute('role', 'list'); nodes.groups.removeAttribute('aria-owns');
            state.groupCards = []; state.cardPages = []; state.cardLayoutWide = null; state.cardLayoutKey = null;
            state.renderedFeed = feed; state.cardRenderKey = renderKey; state.renderedCount = 0;
        }
        nodes.groups.setAttribute('aria-busy', String(!complete));
        stageFeedContext(false);
        state.cardContextKey = feedContextIdentity();
        nodes.groups.setAttribute('aria-label', t('groups.' + state.group + '.aria'));
        if (feed) {
            var pending = nodes.groups.querySelector('.ss-page-pending');
            for (var pageIndex = feed.start; pageIndex <= feed.last; pageIndex += 1) {
                if (!feed.cache[pageIndex] || state.cardPages.some(function (page) { return page.index === pageIndex; })) { continue; }
                var cardPage = createCardPage(pageIndex, feed.cache[pageIndex], feed);
                state.cardPages.push(cardPage); appendGroupBatch(cardPage.items.length, cardPage);
            }
            // Replace a loading boundary only after the new page has its full
            // height, so a viewport at the old bottom never clamps upward.
            if (pending && pending.parentNode) { pending.parentNode.removeChild(pending); }
            state.cardPages = state.cardPages.filter(function (page) {
                if (page.index >= feed.start && page.index <= feed.last) { return true; }
                page.cards.forEach(function (card) { if (card._ssHistoryDispose) { card._ssHistoryDispose(); } });
                page.section.parentNode.removeChild(page.section);
                return false;
            });
            // Retain nearby results for a quick reversal, and page one for
            // Top. Older pages can be requested again with the current order.
            Object.keys(feed.cache).forEach(function (index) {
                var page = Number(index);
                if (page && (page < feed.start - 1 || page > feed.last + 1)) {
                    delete feed.cache[index]; delete feed.signatures[index];
                }
            });
            state.cardPages.sort(function (a, b) { return a.index - b.index; });
            var cursor = nodes.groups.firstElementChild;
            state.cardPages.forEach(function (page) {
                if (page.section !== cursor) { nodes.groups.insertBefore(page.section, cursor); }
                cursor = page.section.nextElementSibling;
            });
            state.groupCards = []; state.list = [];
            state.cardPages.forEach(function (page) { state.groupCards = state.groupCards.concat(page.cards); state.list = state.list.concat(page.items); });
            state.renderedCount = state.groupCards.length;
            state.loadedCount = Math.max(40, state.renderedCount);
            showFeedPending(feed); updateFeedControls();
        } else {
            state.list = ordered(scope[state.group] || [], getOrder(scope));
            var legacy = createCardPage(0, state.list, null); state.cardPages = [legacy];
            document.getElementById('ss-page-previous').disabled = true;
            document.getElementById('ss-page-next').disabled = true;
            document.getElementById('ss-page-label').textContent = '';
            appendGroupBatch(state.loadedCount, legacy);
        }
        state.cardColumns = state.cardPages[0] && state.cardPages[0].columns;
        state.cardLanes = state.cardPages[0] && state.cardPages[0].lanes;
        var emptyMarkers = nodes.groups.querySelectorAll('.ss-groups-empty');
        for (var emptyIndex = 0; emptyIndex < emptyMarkers.length; emptyIndex += 1) {
            if (emptyMarkers[emptyIndex].parentNode) { emptyMarkers[emptyIndex].parentNode.removeChild(emptyMarkers[emptyIndex]); }
        }
        if (!state.groupCards.length && complete) {
            append(state.cardPages[0] ? state.cardPages[0].lanes[0] : nodes.groups, element('p', 'ss-empty ss-groups-empty', t('groups.empty')));
        }
        layoutBattleCards(); finishFeedAnchor(); queueResize();
    }
    function pinnedFilterHeight() {
        return nodes['filter-panel'] ? nodes['filter-panel'].getBoundingClientRect().height : 0;
    }
    function stageFeedContext(hidden) {
        state.feedStaging = hidden;
        nodes.groups.classList[hidden ? 'add' : 'remove']('ss-feed-staging');
        if (hidden) { nodes.groups.setAttribute('aria-hidden', 'true'); }
        else { nodes.groups.removeAttribute('aria-hidden'); }
    }
    function normalFlowScrollMaximum() {
        var scroll = nodes.scroll, content = nodes.groups;
        var origin = battleLayoutOffset(content, scroll), height = content.offsetHeight;
        if (origin === null || !hasNumber(height) || height < 0 ||
                (height <= 1 && state.groupCards && state.groupCards.length)) { return null; }
        var padding = 10 * (state.nativeScale || 1);
        try {
            var measured = parseFloat(window.getComputedStyle(scroll).paddingBottom);
            if (hasNumber(measured)) { padding = measured; }
        } catch (ignored) { /* Keep the shipped padding while native styles mount. */ }
        return Math.max(0, origin + height + padding - scroll.clientHeight);
    }
    function queuePinnedFilters() {
        if (state.destroyed || typeof window.requestAnimationFrame !== 'function') { return; }
        if (state.pinnedFilterWork) { state.pinnedFilterWork.frames = 0; return; }
        var work = {frames:0, attempts:0}; state.pinnedFilterWork = work;
        function settle() {
            if (state.destroyed || state.pinnedFilterWork !== work) { return; }
            // Native scroll getters can follow the event/paint by several
            // frames. Follow that acknowledgement without resizing the view,
            // rebuilding cards or loading another page inside this work.
            updatePinnedFilters(false, true);
            work.frames += 1; work.attempts += 1;
            // Eight frames cover ordinary native settlement. A mismatched
            // getter/paint may need longer, with one bounded frame budget.
            var pending = battleScrollPending({requestedOffset:nodes.scroll.scrollTop});
            if ((work.frames < 8 || (pending && work.attempts < 60)) &&
                    typeof window.requestAnimationFrame === 'function') { window.requestAnimationFrame(settle); }
            else { state.pinnedFilterWork = null; }
        }
        window.requestAnimationFrame(settle);
    }
    function updatePinnedFilters(recalculate, settling) {
        var panel = nodes['filter-panel'];
        if (!panel || state.destroyed) { return; }
        // A native target scroll can update rectangles before its getter, or
        // the reverse. Mixed samples would shrink the true content range and
        // clamp the owned destination back to its page divider.
        if (battleScrollPending(state.battleJump) || battleScrollPending(state.pageJump)) { return; }
        var viewport = nodes.scroll.getBoundingClientRect(), box = panel.getBoundingClientRect();
        if (!(box.height > 0) || !(viewport.height > 0)) { return; }
        var rawTop = nodes.scroll.scrollTop;
        var logicalTop = state.scrollTarget === null ? rawTop : state.scrollTarget;
        // offsetTop is normal-flow geometry: it excludes this panel's own
        // translation and cannot combine a previous scroll paint with a newer
        // getter. Never learn a new origin from a translated/scrolled rect.
        var origin = battleLayoutOffset(panel, nodes.scroll);
        if (origin !== null) { state.filterBase = Math.max(0, origin); }
        else if (!hasNumber(state.filterBase) && rawTop === 0 && !state.filterShift) {
            state.filterBase = Math.max(0, box.top - viewport.top);
        }
        if (!hasNumber(state.filterBase)) { if (!settling) { queuePinnedFilters(); } return; }
        var maximum = normalFlowScrollMaximum();
        // Translated filters add overflow but not results. Bounds come from
        // the same normal-flow coordinate system as the filter origin.
        if (maximum !== null) {
            logicalTop = Math.max(0, Math.min(logicalTop, maximum));
            if (state.scrollTarget !== null) { state.scrollTarget = logicalTop; }
            if (rawTop !== logicalTop) { nodes.scroll.scrollTop = logicalTop; }
        }
        var base = state.filterBase;
        var height = hasNumber(panel.offsetHeight) && panel.offsetHeight > 0 ? panel.offsetHeight : box.height;
        var shift = height < nodes.scroll.clientHeight - 30 * state.nativeScale ? Math.max(0, logicalTop - base) : 0;
        if (state.filterShift !== shift) { state.filterShift = shift; panel.style.transform = shift ? 'translateY(' + shift + 'px)' : ''; }
        if (panel.classList.contains('is-pinned') !== (shift > 0)) { panel.classList[shift > 0 ? 'add' : 'remove']('is-pinned'); }
        if (state.openSelect && nodes.scroll.contains(state.openSelect.holder)) { positionSelect(); }
        if (nodes['scroll-top']) {
            nodes['scroll-top'].style.display = logicalTop > 60 * state.nativeScale ? 'flex' : 'none';
            nodes['scroll-top'].style.bottom = Math.max(48 * state.nativeScale,
                root.getBoundingClientRect().bottom - viewport.bottom + 12 * state.nativeScale) + 'px';
        }
        var feed = state.renderedFeed;
        if (feed && state.cardPages && state.cardPages.length) {
            var current = state.cardPages[0].index;
            state.cardPages.forEach(function (page) {
                var pageOrigin = battleLayoutOffset(page.section, nodes.scroll);
                if (pageOrigin !== null ? pageOrigin <= logicalTop + height + 24 * state.nativeScale :
                        page.section.getBoundingClientRect().top <= viewport.top + height + 24 * state.nativeScale) { current = page.index; }
            });
            // A short final page cannot align its divider with the pinned
            // bar: the scroll range ends first. It is still the current page.
            if (maximum !== null && logicalTop >= maximum - 2 * state.nativeScale) {
                current = state.cardPages[state.cardPages.length - 1].index;
            }
            if (!state.pageJump || state.pageJump.feed !== feed) { feed.current = current; }
            updateFeedControls();
        }
        syncScrollbar();
        if (!settling) { queuePinnedFilters(); }
    }
    function beginPageJump(feed, page, deadline) {
        cancelPageJump();
        feed.prependAnchor = null; feed.refreshAnchor = null; feed.navigationPage = null; feed.navigationDeadline = null;
        feed.current = page;
        state.pageJump = {feed:feed, page:page, attempts:0,
            deadline:hasNumber(deadline) ? deadline : Date.now() + 10000,
            lastOffset:null, settledSince:null, stable:0, target:null, requestedOffset:null};
        updateFeedControls();
    }
    function retryPageJump(jump) {
        if (state.pageJump !== jump || state.pageJumpTimer !== null) { return; }
        if (Date.now() >= jump.deadline || jump.attempts >= 100) { cancelPageJump(); return; }
        jump.attempts += 1;
        var timer = window.setTimeout(function () {
            if (state.pageJumpTimer === timer) { state.pageJumpTimer = null; }
            if (state.pageJump === jump && !state.destroyed) { finishPageJump(); }
        }, 100);
        state.pageJumpTimer = timer;
    }
    function finishPageJump() {
        var jump = state.pageJump;
        // A battle destination is more specific than its containing page.
        // Retire an older page jump so it cannot replace card alignment later.
        if (state.battleJump) {
            cancelPageJump();
            if (state.feed) { state.feed.navigationPage = null; }
            return;
        }
        if (!jump) { return; }
        if (state.destroyed || jump.feed !== state.feed || !sameContext(jump.feed.context) ||
                Date.now() >= jump.deadline || jump.attempts >= 100) { cancelPageJump(); return; }
        if (jump.feed !== state.renderedFeed || state.cardFlowQueued || state.groupMinHeight || state.feedStaging ||
                nodes.groups.getAttribute('aria-busy') === 'true') { retryPageJump(jump); return; }
        // A native setter and its rectangles can acknowledge different frames.
        // Keep the destination until both describe the same scroll position.
        if (battleScrollPending(jump, true)) { retryPageJump(jump); return; }
        jump.requestedOffset = null;
        var target = null;
        (state.cardPages || []).some(function (page) { if (page.index === jump.page) { target = page.section; return true; } return false; });
        var scroll = nodes.scroll, box = target && target.getBoundingClientRect(), viewport = scroll.getBoundingClientRect();
        function validRect(rect) {
            return rect && hasNumber(rect.top) && hasNumber(rect.width) && hasNumber(rect.height) && rect.width > 1 && rect.height > 1;
        }
        if (!validRect(box) || !validRect(viewport)) { retryPageJump(jump); return; }
        var scale = state.nativeScale || 1, inset = pinnedFilterHeight() + 8 * scale;
        var layoutOffset = battleLayoutOffset(target, scroll), maximum = scrollbarMetrics().maximum;
        var offset = Math.max(0, Math.min(maximum,
            (layoutOffset === null ? scroll.scrollTop + box.top - viewport.top : layoutOffset) - inset));
        var now = Date.now();
        if (jump.target !== target || jump.lastOffset === null || Math.abs(jump.lastOffset - offset) > scale) {
            jump.target = target; jump.lastOffset = offset; jump.settledSince = now; jump.stable = 0;
        }
        jump.requestedOffset = offset;
        state.scrollTarget = offset; scroll.scrollTop = offset;
        var aligned = target.getBoundingClientRect(), acknowledged = !battleScrollPending(jump);
        var markerTop = viewport.top + inset;
        var alignedMarker = validRect(aligned) && (Math.abs(aligned.top - markerTop) <= scale ||
            ((offset <= scale || offset >= maximum - scale) && aligned.top >= markerTop - scale && aligned.top < viewport.bottom - scale));
        if (alignedMarker && acknowledged && Math.abs(scroll.scrollTop - offset) <= scale) { jump.stable += 1; }
        else { jump.stable = 0; jump.settledSince = now; }
        if (acknowledged) { updatePinnedFilters(true); syncScrollbar(); }
        if (jump.stable >= 3 && now - jump.settledSince >= 500) { cancelPageJump(); return; }
        retryPageJump(jump);
    }
    function suspendResizePrefetch() {
        // Reflow can clamp scrollTop or reposition a selected battle, and the
        // resulting native scroll event can arrive well after mouse release.
        // Keep passive pagination off this view until real scrolling resumes.
        state.resizeFeedGuard = state.feed ? {view:state.viewKey, feed:state.feed} : null;
        state.scrollbarWork = null;
    }
    function loadNearEdges() {
        if (state.destroyed) { return; }
        updatePinnedFilters();
        var guard = state.resizeFeedGuard;
        if (state.pendingBattle || state.battleReturn || state.orderIntent || battleOwnsViewport() || state.resize ||
                (guard && guard.view === state.viewKey && guard.feed === state.feed)) { return; }
        if (state.renderedFeed && state.feed === state.renderedFeed) {
            var feed = state.feed;
            if (feed.pending || feed.error !== null || feed.topRequested || state.pageJump || state.battleJump) { return; }
            var first = state.cardPages && state.cardPages[0], viewport = nodes.scroll.getBoundingClientRect();
            var firstTop = first && first.section.getBoundingClientRect().top;
            var threshold = 200 * state.nativeScale;
            if (feed.start > 0 && first && firstTop >= viewport.top + pinnedFilterHeight() - threshold && firstTop <= viewport.bottom + threshold) {
                requestFeedPage(feed, feed.start - 1, false); return;
            }
            var remaining = nodes.scroll.scrollHeight - nodes.scroll.scrollTop - nodes.scroll.clientHeight;
            if (remaining <= threshold && feed.last + 1 < feed.pages) { requestFeedPage(feed, feed.last + 1, false); }
        } else if (!state.feed && state.renderedCount < state.list.length &&
                nodes.scroll.scrollHeight - nodes.scroll.scrollTop - nodes.scroll.clientHeight <= 200 * state.nativeScale) {
            appendGroupBatch(state.renderedCount + 40, state.cardPages[0]);
        }
    }

    function onNativeWheel(event) {
        /* WoT's vertical-scroll adapter treats positive deltaY as up (Next=-1).
           A browser's default overflow scroll uses the opposite sign. Only the
           bound Gameface document needs this adapter; the HTML preview keeps
           the browser's own wheel/trackpad handling. See WHEEL_0.2.4_SOURCE_EVIDENCE. */
        /* Do not add manual movement to a default action we cannot cancel. */
        if (!state.bound || !event || event.defaultPrevented || event.cancelable === false) { return; }
        if (state.dialog) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        var scroller = workspace && nodes[workspace.tab()] || nodes.scroll;
        var target = event.target, points = nodes['maintenance-points'];
        if (scroller === nodes.maintenance && points.parentNode.contains(target) && points.scrollHeight > points.clientHeight) {
            scroller = points;
        }
        var targetRegion = scroller === points ? points.parentNode : scroller;
        while (target && target !== targetRegion && target !== root) { target = target.parentNode; }
        if (target !== targetRegion) { return; }
        var vertical = event.deltaY;
        var horizontal = hasNumber(event.deltaX) ? event.deltaX : 0;
        if (!hasNumber(vertical)) { return; }
        /* Do not turn a horizontal gesture
           into vertical movement or let its smaller Y component scroll it. */
        if (event.shiftKey || (horizontal !== 0 && Math.abs(horizontal) >= Math.abs(vertical))) {
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        if (vertical === 0) { return; }
        /* Gameface may report a normalized wheel delta such as +/-1, not a
           browser pixel distance. WoT's own vertical list uses its visible
           height / 4 per wheel event. Use that same proportional step so the
           list remains usable regardless of the device's delta magnitude or
           the client's UI scale. Explicit page-mode input keeps page units. */
        var step = (vertical < 0 ? 1 : -1) * scroller.clientHeight / 4;
        if (event.deltaMode === 2) { step = -vertical * scroller.clientHeight; }
        step *= state.scrollSpeed;
        event.preventDefault(); event.stopPropagation();
        if (scroller !== nodes.scroll) { scroller.scrollTop += step; return; }
        var last = Math.max(0, nodes.scroll.scrollHeight - nodes.scroll.clientHeight);
        var current = state.scrollTarget === null ? nodes.scroll.scrollTop : state.scrollTarget;
        var work = state.feed && state.feed.refreshInput;
        if (work && work.offset !== null) { current = work.offset; }
        var destination = Math.max(0, Math.min(last, current + step));
        if (work) { work.offset = destination; }
        state.scrollTarget = null;
        nodes.scroll.scrollTop = destination;
        /* Some client revisions deliver programmatic scroll events later.
           Appending near the end must not depend on another wheel notch. */
        loadNearEdges();
    }
    function setStatus(message) { nodes.status.textContent = message; }
    function setActionError(message) {
        state.actionError = message;
        // Refresh paint from the same pending owners; a failed command must
        // reveal its error without cancelling an unrelated projection or page.
        renderFilterActivity(state.payload && state.payload.scopes ? currentScope() : null);
        setStatus(message);
    }
    function resetViewScroll() {
        // Native scroll setters can be applied after the next layout. Keep the
        // navigation intent instead of reading the old offset straight back.
        state.scrollTarget = 0;
        nodes.scroll.scrollTop = 0;
    }
    function restoreViewScroll() {
        if (state.scrollTarget === null) { return; }
        var target = state.scrollTarget;
        state.scrollTarget = null;
        nodes.scroll.scrollTop = target;
    }
    function onScrollIntent(event) {
        if (state.openSelect && state.openSelect.menu.contains(event.target)) { return; }
        var wheel = event.type === 'wheel';
        if (wheel) {
            if (event.defaultPrevented || event.shiftKey || (state.bound && event.cancelable === false) ||
                    !hasNumber(event.deltaY) || Math.abs(event.deltaY) <= Math.abs(event.deltaX || 0)) { return; }
        } else if (event.type === 'keydown') {
            var key = event.key || event.keyCode, target = event.target;
            if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
                    ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 38, 40, 33, 34, 36, 35, 32].indexOf(key) < 0) { return; }
            while (target && target !== nodes.scroll) {
                if (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA' ||
                        target.onkeydown || (target.tagName === 'BUTTON' && (key === ' ' || key === 32))) { return; }
                target = target.parentNode;
            }
        } else if (event.type !== 'scrollbar' &&
                (event.type !== 'mousedown' || event.button !== 0 || event.target !== nodes.scroll)) { return; }
        var feed = state.feed, visible = state.renderedFeed;
        var staged = feed && visible && feed !== visible && feed.collectionKey === visible.collectionKey;
        var stagedJump = staged && (hasNumber(feed.navigationPage) || feed.topRequested ||
            (feed.pending && feed.pending.navigate) || (state.pageJump && state.pageJump.feed === feed));
        cancelBattleNavigation();
        cancelPageJump();
        if (feed) {
            feed.navigationPage = null; feed.topRequested = false;
            feed.prependAnchor = null; feed.refreshAnchor = null;
            if (feed.pending) { feed.pending.navigate = false; }
        }
        if (state.highlightedBattle) { state.highlightedBattle.followViewport = false; }
        state.resizeFeedGuard = null;
        if (stagedJump) {
            // The explicit destination has yielded to the user's scroll.
            if (feed.pending) { cancelUITimer(feed.pending.timer); feed.pending = null; }
            feed.error = null; feed.refreshing = true;
        }
        if (staged && feed.refreshing) { deferFeedRefresh(feed); }
        // Native wheel input consumes the pending logical offset itself before
        // cancelling restoration; its DOM getter can still expose an old frame.
        if (wheel && state.bound) { return; }
        // A wheel, scrollbar drag or scrolling key after rendering belongs to
        // the user; a queued layout must not undo that newer movement.
        state.scrollTarget = null;
    }
    nodes.scroll.addEventListener('wheel', onScrollIntent, true);
    nodes.scroll.addEventListener('mousedown', onScrollIntent, true);
    nodes.scroll.addEventListener('keydown', onScrollIntent, true);
    function render() {
        hideMapPreview();
        state.rendering = true;
        try {
            if (state.payload) {
                renderTimePointControls();
                if (workspace) { workspace.observe(state.payload); }
            }
            if (!workspace || workspace.tab() === 'statistics') { renderView(); }
            else { renderLanguage(); setStatus(state.actionError || ''); }
        } finally { state.rendering = false; }
    }
    function renderTimePointControls() {
        var payload = state.payload, timeline = payload.scopes.timeline, button = nodes['time-point'];
        var dateButton = nodes['time-point-date'], name = nodes['time-point-name'];
        nodes['time-point-create'].style.display = timeline ? 'flex' : 'none';
        var result = timeline && timeline.time_point_result;
        if (state.timePointAccount !== payload.account_key) {
            state.timePointAccount = payload.account_key;
            state.timePointRequest = null;
            state.timePointEdited = false;
            state.timePointDate = null;
            if (datePicker && datePicker.field === 'point') { closeDatePicker(false); }
        } else if (state.timePointRequest && result && result.request_id === state.timePointRequest) {
            state.timePointRequest = null;
            if (result.saved === true && name.value === state.timePointSubmittedName) {
                state.timePointEdited = false; state.timePointDate = null;
            }
        }
        var unavailable = !timeline || !!payload.loading || !!payload.load_error || !!payload.scopes.launch.loading;
        button.disabled = unavailable || !!state.timePointRequest || !!(workspace && workspace.pointBusy());
        button.classList.add('ss-hover-help');
        button.setAttribute('data-ss-help', t('timeline.create'));
        button.setAttribute('aria-label', t('timeline.create'));
        button.setAttribute('aria-controls', helpTooltip.id);
        var formatted = date(state.timePointDate === null ? Date.now() / 1000 : state.timePointDate, false);
        dateButton.disabled = button.disabled;
        dateButton.querySelector('.ss-control-label').textContent = formatted;
        dateButton.setAttribute('aria-label', t('maintenance.section.date_time') + ' · ' + formatted);
        dateButton.title = t('timeline.calendar');
        name.disabled = unavailable;
        if (!state.timePointEdited) { name.value = formatted; }
    }
    function renderView() {
        var payload = state.payload;
        if (!payload || !payload.scopes) { return; }
        var version = typeof payload.version === 'string' && payload.version.length <= 64 &&
            /^[0-9]+\.[0-9]+\.[0-9]+(?:[-+][A-Za-z0-9.-]+)?$/.test(payload.version) ? payload.version : '';
        nodes.version.textContent = version ? 'v' + version : '';
        nodes.version.style.display = version ? 'block' : 'none';
        nodes.version.setAttribute('title', version ? 'Session Stats ' + version : '');
        hideHelp();
        clearHelp(nodes.summary);
        clearHelp(nodes.status);
        // Also accept older/pretranslated payloads without duplicating notices
        // or inflating the status count. Do not mutate the model's snapshot.
        var warnings = uniqueNotices(payload.warnings);
        var hasInstance = !!payload.scopes.instance;
        if (state.scope === 'instance' && !hasInstance) { state.scope = 'manual'; showReset(false); }
        var scopeNames = ['launch', 'manual', 'instance'], scopeIndex;
        for (scopeIndex = 0; scopeIndex < scopeNames.length; scopeIndex += 1) {
            var scopeButton = document.getElementById('ss-scope-' + scopeNames[scopeIndex]);
            scopeButton.style.width = '';
            if (scopeNames[scopeIndex] === 'instance') { scopeButton.style.display = hasInstance ? 'flex' : 'none'; }
        }
        document.getElementById('ss-scope-launch').querySelector('.ss-control-label').textContent =
            hasInstance ? t('scope.launch.short') : t('scope.launch');
        var scope = currentScope();
        if (!scope || !scope.summary) { return; }
        var mapContext = JSON.stringify([payload.account_key, scopeName(), scope.period_id, scope.order_epoch]);
        if (mapContext !== state.mapContext) { state.openMaps = {}; state.mapContext = mapContext; }
        if (state.highlightedBattle && !sameContext(state.highlightedBattle.context)) { clearBattleTarget(); }
        consumeBattleFocus(scope);
        var page = scope.pagination && scope.pagination[state.group];
        var viewKey = JSON.stringify([payload.account_key, scopeName(), state.group,
            scope.period_id, scope.order_epoch, scope.from_point, scope.to_point, scope.from_date, scope.to_date, page && page.page]);
        var oldTop = state.scrollTarget === null ? nodes.scroll.scrollTop : state.scrollTarget;
        var scrollingRefresh = state.feed && state.feed.refreshInput;
        state.viewKey = viewKey;
        if (!scrollingRefresh) { state.scrollTarget = oldTop; }
        selected('ss-scope-launch', state.scope === 'launch');
        selected('ss-scope-manual', state.scope === 'manual');
        selected('ss-scope-instance', state.scope === 'instance');
        renderGroupTabs(state.group);
        nodes.started.textContent = t(state.scope === 'instance' ? 'period.installation' : 'period.since', [date(scope.started_at, false)]);
        var timeline = payload.scopes.timeline;
        var timelineTab = document.getElementById('ss-scope-manual');
        timelineTab.querySelector('.ss-control-label').textContent = t(timeline ? 'scope.timeline' : 'scope.manual');
        timelineTab.setAttribute('title', t(timeline ? 'scope.timeline.title' : 'scope.manual.title'));
        nodes.reset.style.display = state.scope === 'instance' || (state.scope === 'manual' && !timeline) ? 'flex' : 'none';
        var loading = !!scope.loading || (state.scope !== 'instance' && !!payload.loading);
        var loadError = scope.load_error || (state.scope !== 'instance' && payload.load_error);
        renderFilterActivity(scope);
        renderSortDataWarning(scope);
        nodes.reset.disabled = state.scope === 'launch' || loading || !!loadError;
        // A selected projection can be replaced while it is loading or has
        // failed; only unavailable durable account history locks the filters.
        renderTimeline(timeline, !!payload.loading || !!payload.load_error);
        if (scopeName() === 'timeline') { nodes.started.textContent = ''; }
        if (state.battleReturn && state.battleReturn.phase !== 'restore') {
            nodes.groups.setAttribute('aria-busy', 'true'); renderSelects(scope);
            setStatus(t('page.loading')); queueResize(); return;
        }
        if (loading || loadError) {
            showReset(false);
            if (state.groupCards && state.groupCards.length && !payload.loading && !payload.load_error) {
                stageFeedContext(state.cardContextKey !== feedContextIdentity());
                nodes.groups.setAttribute('aria-busy', 'true');
                renderSelects(scope); setStatus(state.actionError || loadError || t('core.loading'));
                nodes.scroll.scrollTop = oldTop; queueResize(); return;
            }
            clear(nodes.summary);
            retireHistoryCards(); clear(nodes.groups);
            state.list = [];
            state.renderedCount = 0;
            state.cardPages = []; state.groupCards = []; state.renderedFeed = null;
            nodes['list-meta'].textContent = '';
            document.getElementById('ss-page-label').textContent = '';
            document.getElementById('ss-pagination').style.display = 'none';
            document.getElementById('ss-sorting').style.display = 'none';
            closeSelect(false);
            nodes.started.textContent = '';
            var loadingText = loadError || t('core.loading');
            append(nodes.summary, element('p', 'ss-data-notice', loadingText));
            var loadingWarnings = warnings, loadingWarningIndex;
            for (loadingWarningIndex = 0; loadingWarningIndex < loadingWarnings.length; loadingWarningIndex += 1) {
                if (loadingWarnings[loadingWarningIndex] !== loadingText) {
                    if (informationalNotice(loadingWarnings[loadingWarningIndex])) {
                        help(nodes.summary, loadingWarnings[loadingWarningIndex]);
                    } else { append(nodes.summary, element('p', 'ss-data-notice', loadingWarnings[loadingWarningIndex])); }
                }
            }
            setStatus(state.actionError || loadingText);
            nodes.scroll.scrollTop = oldTop;
            queueResize();
            return;
        }
        renderSummary(scope.summary, scope);
        var visibleWarnings = warnings.filter(function (warning) {
            if (informationalNotice(warning)) {
                if (warning !== t('normalize.reserve') && warning !== english['normalize.reserve']) { help(nodes.summary, warning); }
                return false;
            }
            return true;
        });
        if (visibleWarnings.length) {
            var notices = append(nodes.summary, element('div', 'ss-data-notices'));
            var warningIndex;
            for (warningIndex = 0; warningIndex < visibleWarnings.length; warningIndex += 1) {
                append(notices, element('p', 'ss-data-notice', visibleWarnings[warningIndex]));
            }
        }
        var watched = battleOwnsViewport() && state.highlightedBattle;
        var previousTarget = watched && renderedBattleTarget(watched.id);
        renderGroups(scope);
        if (watched && !state.battleJump) {
            var renderedTarget = renderedBattleTarget(watched.id);
            if (renderedTarget && renderedTarget !== previousTarget) { startBattleJump(watched, true); }
        }
        var status = [];
        if (scope.pending > 0) { status.push(t('status.pending', [number(scope.pending)])); }
        if (visibleWarnings.length) { status.push(t('status.notes', [visibleWarnings.length])); }
        setStatus(state.actionError || status.join(' · '));
        if (!scrollingRefresh && !(state.feed && state.feed.prependAnchor)) { nodes.scroll.scrollTop = oldTop; }
        queueResize();
    }
    function update(payload) {
        if (state.destroyed) { return false; }
        try {
            var value = unwrap(payload);
            if (typeof value === 'string') { value = JSON.parse(value); }
            var panelUpdate = value && unwrap(value.panel_update);
            if (panelUpdate && !value.scopes) {
                if (workspace) { workspace.receive(panelUpdate); }
                return true;
            }
            if (value && value.window_settings_update) {
                var settings = unwrap(value.window_settings_update), pending = state.windowPending;
                var result = settings && unwrap(settings.window_settings_result);
                if (!state.payload || !settings || settings.account_key !== state.payload.account_key ||
                        !pending || !result || result.request_id !== pending.id) { return true; }
                var windowPrefs = copyWindowSettings(unwrap(settings.window_settings));
                if (!state.payload.appearance) { state.payload.appearance = {}; }
                state.payload.appearance.window_settings = windowPrefs;
                state.payload.appearance.window_settings_result = result;
                state.payload.window_size = [windowPrefs.restored_width, windowPrefs.restored_height];
                applyWindowSettings(windowPrefs, result);
                return true;
            }
            if (value && value.resize_gesture) {
                var gesture = value.resize_gesture, drag = state.resize;
                var numbered = hasNumber(gesture.sequence);
                if (drag && gesture.token === drag.token && (!gesture.active || !drag.ending) &&
                        (!numbered || gesture.sequence > drag.sample)) {
                    closeSelect(false);
                    drag.native = true;
                    if (numbered) { drag.sample = gesture.sequence; }
                    setLogicalSize(gesture.width, gesture.height);
                    if (gesture.active) {
                        watchResizeRelease(drag, 1500);
                        queueResize();
                    } else { finishResize(drag, false); }
                }
                return true;
            }
            if (!value || typeof value !== 'object' || !value.scopes ||
                    !value.scopes.launch || !value.scopes.manual) { throw new Error('Invalid snapshot'); }
            if (panelUpdate) { delete value.panel_update; }
            if (hasOlderOrderReply(value) || hasOlderPageReply(value) || hasOlderHistoryReply(value)) { return true; }
            var intent = state.orderIntent;
            if (intent) {
                var intended = value.scopes[intent.context.scope];
                var sameOwner = value.account_key === intent.context.account_key && intended &&
                    intended.period_id === intent.context.period_id && (!intended.order_epoch || intended.order_epoch === intent.epoch);
                if (!sameOwner || orderingUnavailable(intended, value)) { clearOrderIntent(); }
                else {
                    var actual = intended.ordering && intended.ordering[intent.group];
                    var meta = intended.pagination && intended.pagination[intent.group];
                    // A refresh can contain the same options as a newer
                    // request (for example when switching A → B → A).
                    if (!meta || meta.order_request_id !== intent.id || !sameBattleOriginOrder(actual, intent.options)) {
                        var latest = intent.deferred || state.payload;
                        var latestRevision = latest.scopes[intent.context.scope].data_revision;
                        var olderTimestamp = intended.data_revision === latestRevision && hasNumber(latest.generated_at) &&
                            hasNumber(value.generated_at) && value.generated_at < latest.generated_at;
                        if (!olderTimestamp && !earlierDataRevision(intended.data_revision, latestRevision)) {
                            intent.deferred = value;
                        }
                        return true;
                    }
                    if (intent.timer !== undefined) {
                        retireFeed(); state.feedForceStart = 0;
                    }
                    clearOrderIntent();
                }
            }
            if (state.openSelect && !state.openSelect.owner) { closeSelect(false); }
            if (!panelUpdate && (recoveryOnlyUpdate(value) || historyOnlyUpdate(value))) { return true; }
            if (state.payload && state.payload.account_key !== value.account_key) {
                closeSelect(false);
                showReset(false);
                if (state.resize) { finishResize(state.resize, true, false); }
                if (state.dragging) { endNativeDrag(); }
                if (state.scrollbarDrag) { endScrollbar(); }
                resetWindowSettings();
                state.openBattles = {};
                state.openMaps = {};
                state.customDates = {}; state.customRangeKey = null;
                clearBattleTarget(); retireFeed(); state.renderedFeed = null;
                state.cardPages = []; state.groupCards = []; state.feedForceStart = null;
                state.filterBase = null;
                resetViewScroll();
                cancelBattleNavigation();
                state.timelineSignature = null;
                // Cleanup can request layout using the old snapshot. Hydrate
                // the new account's size only after those callbacks finish.
                state.logicalSize = null;
            }
            state.payload = value;
            var menuOwner = state.openSelect && state.openSelect.owner;
            if (menuOwner && (!sameContext(menuOwner.context) || state.group !== menuOwner.group)) { closeSelect(false); }
            state.actionError = null;
            applyLanguage(value.localization);
            applyAppearance(value.appearance);
            consumeBattleReturn(currentScope());
            render();
            if (panelUpdate && workspace) { workspace.receive(panelUpdate); }
            if (state.bound) { queueResize(); }
            return true;
        } catch (error) {
            closeSelect(false);
            clearOrderIntent();
            setActionError(t('error.snapshot'));
            return false;
        }
    }
    function recoveryOnlyUpdate(value) {
        if (!state.payload || !value.recovery || state.actionError || !state.groupCards ||
                !state.groupCards.length || !canReuseAppearance(value)) { return false; }
        function signature(snapshot) {
            var recovery = [];
            var data = JSON.stringify(snapshot, function (key, item) {
                if (key === 'recovery') { recovery.push(item); return undefined; }
                return this === snapshot && key === 'generated_at' ? undefined : item;
            });
            return {data:data, recovery:JSON.stringify(recovery)};
        }
        var before = signature(state.payload), after = signature(value);
        if (before.data !== after.data || before.recovery === after.recovery) { return false; }
        state.payload = value;
        var scope = currentScope(), lookup = {};
        (scope.battles || []).forEach(function (item) { lookup['$' + item.id] = item; });
        var selected = value.recovery && value.recovery.selected;
        function selectedRecovery(item) {
            if (!selected || String(selected.id) !== String(item.id)) { return item; }
            var copy = {}, recovery = {};
            Object.keys(item).forEach(function (key) { copy[key] = item[key]; });
            Object.keys(selected).forEach(function (key) { if (key !== 'id') { recovery[key] = selected[key]; } });
            copy.recovery = recovery; return copy;
        }
        function replace(item) { return selectedRecovery(lookup['$' + item.id] || item); }
        if (state.group === 'battles') {
            if (state.feed) {
                Object.keys(state.feed.cache).forEach(function (page) {
                    state.feed.cache[page] = state.feed.cache[page].map(replace);
                    state.feed.signatures[page] = JSON.stringify(state.feed.cache[page]);
                });
            } else { state.list = state.list.map(replace); }
            (state.cardPages || []).forEach(function (page) { page.items = page.items.map(replace); });
            state.groupCards.forEach(function (card) {
                var id = card.getAttribute('data-group-id');
                var item = lookup['$' + id] || (selected && String(selected.id) === id ? card._ssRecoveryBattle : null);
                if (item) { item = selectedRecovery(item); }
                if (item) { updateBattleRecovery(card, item); }
            });
        }
        var summary = nodes.summary.querySelector('.ss-recovery-summary');
        if (summary) { summary.textContent = recoverySummary(scope.summary); }
        if (helpTarget && /(^|\s)ss-recovery-status(\s|$)/.test(helpTarget.className)) {
            helpTooltip.textContent = helpTarget.getAttribute('data-ss-help');
        }
        return true;
    }
    function canReuseAppearance(value) {
        try {
            var appearance = unwrap(value.appearance), css = appearance && unwrap(appearance.panel_css);
            if (typeof css === 'string' && css && (css !== state.appearanceCSS || !state.appearanceNode || !state.appearanceNode.parentNode)) {
                // The ordinary update retries a failed or removed stylesheet.
                return false;
            }
        } catch (error) {
            // Keep native wrapper failures inside applyAppearance's fallback.
            return false;
        }
        return true;
    }
    function historyOnlyUpdate(value) {
        if (!state.payload || !state.groupCards || !state.groupCards.length || state.actionError ||
                (state.group !== 'maps' && state.group !== 'vehicles') || state.feed !== state.renderedFeed ||
                !canReuseAppearance(value)) { return false; }
        function signature(snapshot) {
            return JSON.stringify(snapshot, function (key, item) {
                return key === 'battle_list' || key === 'battle_history' || key === 'history_navigation_revision' ||
                    (this === snapshot && key === 'generated_at') ? undefined : item;
            });
        }
        if (signature(state.payload) !== signature(value)) { return false; }
        state.payload = value;
        var scope = currentScope(), items = {}, patch = scope.battle_history;
        function accepts(list) { return list && (!list.chronology || list.chronology === getOrder(scope).chronology); }
        (scope[state.group] || []).forEach(function (item) { if (accepts(item.battle_list)) { items['$' + item.id] = item.battle_list; } });
        if (patch && patch.kind === state.group && accepts(patch.battle_list)) { items['$' + patch.id] = patch.battle_list; }
        var lookup = {};
        function replace(item) {
            var list = items['$' + item.id], copy = item;
            if (list) { copy = {}; Object.keys(item).forEach(function (key) { copy[key] = item[key]; }); copy.battle_list = list; }
            lookup['$' + copy.id] = copy; return copy;
        }
        if (state.feed) {
            Object.keys(state.feed.cache).forEach(function (page) {
                state.feed.cache[page] = state.feed.cache[page].map(replace);
                state.feed.signatures[page] = JSON.stringify(state.feed.cache[page]);
            });
        } else { state.list = state.list.map(replace); }
        (state.cardPages || []).forEach(function (page) { page.items = page.items.map(replace); });
        state.groupCards.forEach(function (card) {
            var item = lookup['$' + card.getAttribute('data-group-id')];
            if (item && typeof card._ssHistoryUpdate === 'function') { card._ssHistoryUpdate(item); }
        });
        return true;
    }
    function invoke(action, extra) {
        if (state.destroyed) { return false; }
        var args = { action: action }, key;
        if (extra) { for (key in extra) { if (Object.prototype.hasOwnProperty.call(extra, key)) { args[key] = String(extra[key]); } } }
        try {
            var model = window.model;
            var command = model && model.onAction;
            if (typeof command === 'function') { command.call(model, args); return true; }
            if (command && typeof command.value === 'function') { command.value.call(command, args); return true; }
            if (typeof window.GRZSessionStats.onAction === 'function') {
                window.GRZSessionStats.onAction(args); return true;
            }
        } catch (error) {
            if (action !== 'resize' && action !== 'diagnostic' && action !== 'viewport') {
                setActionError(t('error.action'));
            }
            return false;
        }
        if (action !== 'resize' && action !== 'diagnostic' && action !== 'viewport') {
            setActionError(t('error.connection'));
        }
        return false;
    }
    function focusControl(node) {
        /* Focus support differs between Gameface releases. It must never stop a tab change. */
        if (node && typeof node.focus === 'function') {
            var top = nodes.scroll.scrollTop;
            try { node.focus(); } catch (error) { /* Mouse interaction remains available. */ }
            if (nodes.scroll.scrollTop !== top) { nodes.scroll.scrollTop = top; }
        }
    }
    function nativeMove(on) {
        if (!state.bound || !window.viewEnv || typeof window.viewEnv.handleViewEvent !== 'function') { return false; }
        try {
            /* The client's sendEvent.move helper (tutorial.js / MembersWindow).
               Wulf moves the native window; the DOM always stays at its own origin. */
            window.viewEnv.handleViewEvent({__Type:'GFViewEventProxy', type:16, isMouseEvent:true, on:on});
            return true;
        } catch (error) { return false; }
    }
    function recoverNativeDrag(event) {
        if (state.dragging && primaryButtonMissing(event)) { endNativeDrag(); }
    }
    function endNativeDrag(event) {
        if (!state.dragging || otherButtonReleased(event)) { return; }
        state.dragging = false;
        nativeMove(false);
        invoke('drag', {active:false});
    }
    function beginNativeDrag(event) {
        if (!event || event.button !== 0 || state.dialog || state.dragging || state.resize || state.scrollbarDrag ||
                state.backgroundDrag || (state.windowPrefs && state.windowPrefs.maximized)) { return; }
        var target = event.target;
        while (target && target !== nodes.titlebar) {
            if (target === nodes.close || target.tagName === 'BUTTON') { return; }
            target = target.parentNode;
        }
        if (target !== nodes.titlebar) { return; }
        if (nativeMove(true)) {
            state.dragging = true;
            /* Only a placement hint: this command does not implement dragging. */
            invoke('drag', {active:true});
            event.preventDefault();
        }
    }
    function showReset(show) {
        var wasOpen = state.dialog;
        if (show) { endNativeDrag(); }
        state.dialog = !!show;
        resetText();
        nodes['reset-overlay'].style.display = show ? 'flex' : 'none';
        if (show) { focusControl(nodes['reset-cancel']); }
        else if (wasOpen && state.scope !== 'launch') { focusControl(nodes.reset); }
    }
    function resetText() {
        document.getElementById('ss-confirm-title').textContent = state.scope === 'instance' ?
            t('reset.instance.title') : t('reset.manual.title');
        document.getElementById('ss-confirm-message').textContent = state.scope === 'instance' ?
            t('reset.instance.body') :
            t('reset.manual.body');
    }
    function switchScope(scope) {
        closeSelect(false);
        if (!state.payload || !state.payload.scopes[scope]) { return; }
        cancelBattleNavigation();
        clearOrderIntent(); if (state.scope !== scope) { clearBattleTarget(); state.feedForceStart = 0; }
        state.scope = scope; state.loadedCount = 40;
        showReset(false); render();
    }
    function switchGroup(group) {
        closeSelect(false);
        if (workspace && workspace.tab() === 'graphs') { workspace.changeGraphGroup(group); return; }
        cancelBattleNavigation();
        clearOrderIntent(); if (state.group !== group) { clearBattleTarget(); state.feedForceStart = 0; }
        if (state.group !== group) { state.loadedCount = 40; }
        state.group = group; render();
    }
    function renderGroupTabs(group) {
        ['vehicles', 'maps', 'tiers', 'battles'].forEach(function (name) { selected('ss-group-' + name, group === name); });
    }
    function mountSharedFilters(tab) {
        var groups = document.getElementById('ss-group-tabs'), sorting = document.getElementById('ss-sorting');
        var graphGroups = document.getElementById('ss-graph-groups');
        var graphOrder = document.getElementById('ss-graph-order'), graphSwitches = document.getElementById('ss-graph-switches');
        if (tab === 'graphs') {
            graphGroups.appendChild(groups);
            graphOrder.appendChild(sorting);
            sorting.insertBefore(graphSwitches, sorting.firstChild);
            sorting.setAttribute('aria-labelledby', 'ss-tab-graphs');
        } else if (groups.parentNode === graphGroups) {
            var statsFilters = document.getElementById('ss-filter-panel');
            statsFilters.insertBefore(groups, statsFilters.firstChild);
            graphOrder.parentNode.insertBefore(graphSwitches, graphOrder);
            document.getElementById('ss-list-controls').appendChild(sorting);
            sorting.removeAttribute('aria-labelledby');
            sorting.querySelector('.ss-sort-direction').style.display = '';
        }
        document.getElementById('ss-group-battles').style.display = tab === 'graphs' ? 'none' : '';
    }
    function renderGraphOrder(group, metric, statistic, direction, mode, ready) {
        var sorting = document.getElementById('ss-sorting');
        var surface = mode === 'surface';
        var applicable = orderStatisticApplicable(group, metric);
        var owner = {group:group, mode:mode};
        renderGroupTabs(group);
        sorting.style.display = 'flex';
        sorting.querySelector('.ss-sort-direction').style.display = surface ? '' : 'none';
        document.getElementById('ss-sort-off').style.display = 'none';
        showOrderStatistic(applicable);
        renderOrderSelect('metric', metric, !ready, owner, group, function (candidate) {
            return candidate !== 'off' && orderMetricAvailable(group, candidate);
        });
        renderOrderSelect('statistic', statistic, !ready || !applicable, owner, group, function (candidate) {
            return orderStatisticAvailable(group, metric, candidate);
        });
        renderOrderSelect('direction', direction, !ready || !surface, owner, group, function () { return true; });
    }
    function changePage(direction) {
        if (state.destroyed || state.orderIntent || !state.payload || !state.payload.scopes) { return; }
        var feed = state.renderedFeed;
        if (!feed || state.feed !== feed || feed.pending) { return; }
        var page = feed.current + direction;
        if (page < 0 || page >= feed.pages) { return; }
        cancelBattleNavigation(); cancelPageJump(); clearBattleTarget(); feed.prependAnchor = null; feed.topRequested = false;
        if (Object.prototype.hasOwnProperty.call(feed.cache, page)) {
            beginPageJump(feed, page);
            if (page < feed.start || page > feed.last) {
                includeFeedPage(feed, page, true); render();
            } else { finishPageJump(); }
        } else { requestFeedPage(feed, page, true); }
    }
    document.getElementById('ss-page-previous').onclick = function () { changePage(-1); };
    document.getElementById('ss-page-next').onclick = function () { changePage(1); };
    if (nodes['scroll-top']) { nodes['scroll-top'].onclick = function () {
        var returning = !!state.battleReturn;
        cancelBattleNavigation(); clearBattleTarget(); cancelPageJump();
        if (state.feed) {
            var feed = state.feed; feed.prependAnchor = null; feed.refreshAnchor = null;
            feed.refreshInput = null; feed.refreshing = false;
            // Keep the requested data, but let Top supersede its old destination.
            feed.navigationPage = null; feed.errorNavigate = false;
            if (feed.pending) { feed.pending.navigate = false; }
            if (feed.start > 0 || state.renderedFeed !== feed) {
                feed.topRequested = true; feed.error = null;
                if (feed.pending && (feed.pending.page !== 0 || feed.pending.anchor)) { cancelUITimer(feed.pending.timer); feed.pending = null; }
                if (Object.prototype.hasOwnProperty.call(feed.cache, 0)) { revealFeedTop(feed); render(); }
                else if (!feed.pending) { requestFeedPage(feed, 0, false); }
            }
        } else if (returning) { state.feedForceStart = 0; render(); }
        resetViewScroll(); updatePinnedFilters();
        queueResize();
    }; }
    document.getElementById('ss-scope-launch').onclick = function () { switchScope('launch'); };
    document.getElementById('ss-scope-manual').onclick = function () { switchScope('manual'); };
    document.getElementById('ss-scope-instance').onclick = function () { switchScope('instance'); };
    document.getElementById('ss-group-vehicles').onclick = function () { switchGroup('vehicles'); };
    document.getElementById('ss-group-tiers').onclick = function () { switchGroup('tiers'); };
    document.getElementById('ss-group-maps').onclick = function () { switchGroup('maps'); };
    document.getElementById('ss-group-battles').onclick = function () { switchGroup('battles'); };
    nodes.close.onclick = function () { if (state.dialog) { showReset(false); } else { invoke('close'); } };
    nodes.refresh.onclick = function () {
        if (workspace && workspace.tab() !== 'statistics') { invoke('refresh'); workspace.reload(); return; }
        if (state.orderIntent) {
            cancelBattleNavigation(); clearOrderIntent(); renderSelects(currentScope());
        }
        if (state.feed && state.feed.error !== null) { requestFeedPage(state.feed, state.feed.error, false); }
        else { invoke('refresh'); }
    };
    nodes['time-point-date'].onclick = function () {
        var button = nodes['time-point-date'];
        if (!state.payload || button.disabled) { return; }
        openDatePicker('point', button.parentNode, button, {account:state.payload.account_key,
            label:t('maintenance.section.date_time'), timestamp:state.timePointDate, bounds:customDateBounds,
            apply:function (timestamp) {
                state.timePointDate = timestamp;
                if (!nodes['time-point-name'].value.trim()) { state.timePointEdited = false; }
                renderTimePointControls();
                return true;
            }});
    };
    nodes['time-point'].onclick = function () {
        if (state.payload && !nodes['time-point'].disabled) {
            var name = nodes['time-point-name'], timestamp = state.timePointDate;
            if (!state.timePointEdited || !name.value.trim()) {
                name.value = date(timestamp === null ? Date.now() / 1000 : timestamp, false);
            }
            var request = 'point-' + Date.now().toString(36) + '-' + (++state.timePointSequence);
            state.timePointRequest = request;
            state.timePointSubmittedName = name.value;
            var args = {account_key:state.payload.account_key, name:name.value, request_id:request};
            if (timestamp !== null) { args.timestamp = timestamp; }
            if (workspace) { workspace.trackPoint(request, 'create'); }
            renderTimePointControls();
            if (!invoke('time_point', args)) {
                state.timePointRequest = null;
                if (workspace) { workspace.failPoint(); }
                renderTimePointControls();
            }
        }
    };
    nodes['time-point-name'].oninput = function () { state.timePointEdited = true; };
    nodes['time-point-name'].onkeydown = function (event) {
        if ((event.key === 'Enter' || event.keyCode === 13) && !event.isComposing) {
            event.preventDefault();
            nodes['time-point'].onclick();
        }
    };
    nodes.reset.onclick = function () { if (!nodes.reset.disabled && state.scope !== 'launch') { showReset(true); } };
    nodes['reset-cancel'].onclick = function () { showReset(false); };
    nodes['reset-confirm'].onclick = function () {
        if (state.scope !== 'launch' && state.dialog && invoke('reset', {
                scope:state.scope, account_key:state.payload.account_key
            })) { showReset(false); }
    };
    nodes.scroll.addEventListener('scroll', queueScrollEdges);
    root.addEventListener('wheel', onNativeWheel, false);
    nodes.titlebar.addEventListener('mousedown', beginNativeDrag);
    document.addEventListener('mousemove', recoverNativeDrag, true);
    document.addEventListener('mouseup', endNativeDrag);
    window.addEventListener('blur', endNativeDrag);
    function onKeyDown(event) {
        var key = event.key || event.keyCode;
        if (key === 'Escape' || key === 27) {
            event.preventDefault();
            endNativeDrag();
            if (state.openSelect) { closeSelect(true); return; }
            if (helpTarget || helpPending) { hideHelp(); return; }
            if (workspace && workspace.escape()) { return; }
            if (state.dialog) { showReset(false); } else { invoke('close'); }
        }
        if (state.dialog && (key === 'Tab' || key === 9)) {
            if (event.shiftKey && document.activeElement === nodes['reset-cancel']) {
                event.preventDefault(); focusControl(nodes['reset-confirm']);
            } else if (!event.shiftKey && document.activeElement === nodes['reset-confirm']) {
                event.preventDefault(); focusControl(nodes['reset-cancel']);
            }
        }
    }
    document.addEventListener('keydown', onKeyDown);

    function isCurrent(attempt) {
        return attempt && attempt.active && !state.destroyed && state.binding === attempt &&
            window.engine === attempt.engine && window.viewEnv === attempt.viewEnv;
    }
    function removeModelCallback(attempt, callbackId) {
        if (callbackId === null || callbackId === undefined) { return; }
        try {
            if (typeof attempt.viewEnv.removeDataChangedCallback === 'function') {
                attempt.viewEnv.removeDataChangedCallback(callbackId, 0);
            }
        } catch (error) { /* Ownership was invalidated before native removal. */ }
    }
    function registerModelCallback(attempt) {
        if (!isCurrent(attempt) || !state.bound || attempt.callbackRegistering || attempt.callbackId !== null) { return; }
        attempt.callbackRegistering = true;
        try {
            if (typeof attempt.viewEnv.addDataChangedCallback === 'function') {
                var callbackId = attempt.viewEnv.addDataChangedCallback('model', 0, true);
                if (callbackId !== undefined && callbackId !== null) {
                    if (isCurrent(attempt) && state.bound) { attempt.callbackId = callbackId; }
                    else { removeModelCallback(attempt, callbackId); }
                }
            }
        } catch (error) { /* The connection timer retries this optional registration. */ }
        finally { attempt.callbackRegistering = false; }
    }
    function readModel(attempt) {
        if (!isCurrent(attempt) || !state.bound) { return; }
        registerModelCallback(attempt);
        if (!isCurrent(attempt) || !state.bound) { return; }
        var model = window.model;
        if (model && model.payload !== undefined) { update(model.payload); }
    }
    function nativeDiagnostic(stage, width, height) {
        if (!state.bound || state.diagnostics[stage]) { return; }
        state.diagnostics[stage] = true;
        invoke('diagnostic', {stage:stage, width:width || 0, height:height || 0, scale:state.nativeScale});
    }
    function resizeNative(requested) {
        if (!state.bound) { return; }
        var scale = state.nativeScale, width, height;
        if (requested) {
            // The previous Gameface rectangle can still be within bounds.
            // An owned gesture already supplies the clamped logical size.
            width = Math.max(1, Math.ceil(requested.width * scale));
            height = Math.max(1, Math.ceil(requested.height * scale));
        } else {
            var rect = root.getBoundingClientRect(), bounds = windowSizeBounds();
            var validWidth = hasNumber(rect.width) && rect.width >= bounds.minWidth * scale - 0.5 && rect.width <= bounds.maxWidth * scale + 0.5;
            var validHeight = hasNumber(rect.height) && rect.height >= bounds.minHeight * scale - 0.5 && rect.height <= bounds.maxHeight * scale + 0.5;
            var fallback = validWidth && validHeight ? null : resizePanelDimensions(rect);
            width = Math.max(1, Math.ceil(validWidth ? rect.width : fallback.width * scale));
            height = Math.max(1, Math.ceil(validHeight ? rect.height : fallback.height * scale));
        }
        if (state.nativeWidth === width && state.nativeHeight === height) { return; }
        state.nativeWidth = width;
        state.nativeHeight = height;
        /* Surface sizing is optional here: Python must still receive the dimensions
           and centre the window if a client helper is absent or throws. */
        if (window.viewEnv && typeof window.viewEnv.resizeViewPx === 'function') {
            try { window.viewEnv.resizeViewPx(width, height); } catch (error) { /* Keep the centring measurement available to Python. */ }
        }
        invoke('resize', { width: width, height: height });
        nativeDiagnostic('layout_ready', width, height);
    }
    function windowSizeBounds() {
        var viewport = state.payload && state.payload.viewport, scale = state.nativeScale || 1;
        var knownWidth = viewport && hasNumber(viewport.width) && viewport.width > 1;
        var knownHeight = viewport && hasNumber(viewport.height) && viewport.height > 1;
        var width = knownWidth ? viewport.width : window.innerWidth;
        var height = knownHeight ? viewport.height : window.innerHeight;
        if (!hasNumber(width) || width <= 1) { width = 700 * scale; }
        if (!hasNumber(height) || height <= 1) { height = 730 * scale; }
        var maximumWidth = Math.max(1, width - (state.bound && knownWidth ? 20 : 0)) / scale;
        var maximumHeight = Math.max(1, height - (state.bound && knownHeight ? 20 : 0)) / scale;
        return {maxWidth:maximumWidth, maxHeight:maximumHeight,
            minWidth:Math.min(625, maximumWidth), minHeight:Math.min(730, maximumHeight)};
    }
    function scrollContentInset() {
        var scale = state.nativeScale || 1, inset = 38;
        try {
            var style = window.getComputedStyle(nodes.scroll), left = parseFloat(style.paddingLeft), right = parseFloat(style.paddingRight);
            var box = nodes.scroll.getBoundingClientRect(), gutter = hasNumber(nodes.scroll.clientWidth) ? Math.max(0, box.width - nodes.scroll.clientWidth) : 0;
            if (hasNumber(left) && hasNumber(right) && hasNumber(gutter)) { inset = 2 + (left + right + gutter) / scale; }
        } catch (ignored) { /* The owned rail's shipped padding is the first-layout fallback. */ }
        return inset;
    }
    function setLogicalSize(width, height) {
        var bounds = windowSizeBounds();
        state.logicalSize = {
            width: Math.min(bounds.maxWidth, Math.max(bounds.minWidth, width)),
            height: Math.min(bounds.maxHeight, Math.max(bounds.minHeight, height))
        };
    }
    function consumeResizeInput(event) {
        if (event && typeof event.preventDefault === 'function') { event.preventDefault(); }
        if (event && typeof event.stopPropagation === 'function') { event.stopPropagation(); }
        // DOM cancellation does not tell Wulf that the garage camera must not
        // receive this mouse event. This is the client's native handled flag.
        if (state.bound && window.viewEnv && typeof window.viewEnv.setEventHandled === 'function') {
            try { window.viewEnv.setEventHandled(); } catch (error) { /* DOM cancellation still applies. */ }
        }
    }
    function resizePanelDimensions(rect) {
        var scale = state.nativeScale || 1;
        var viewport = state.payload && state.payload.viewport;
        if (!state.logicalSize && !rect) { rect = root.getBoundingClientRect(); }
        var width = state.logicalSize ? state.logicalSize.width : rect.width / scale;
        var height = state.logicalSize ? state.logicalSize.height : rect.height / scale;
        // Empty first-layout measurements must not collapse the native surface
        // or its grips. Ignore a 1px placeholder; use a real cached dimension
        // or the native/CSS default (LOGICAL_SIZE), without persisting a guess.
        if (!hasNumber(width) || width <= 1) {
            width = hasNumber(state.nativeWidth) && state.nativeWidth > 2 * scale ? state.nativeWidth / scale : 700;
        }
        if (!hasNumber(height) || height <= 1) {
            height = hasNumber(state.nativeHeight) && state.nativeHeight > 2 * scale ? state.nativeHeight / scale : 620;
        }
        // Use the requested size and the same viewport bounds as the panel;
        // Gameface can report old element offsets immediately after resizing.
        var bounds = windowSizeBounds();
        width = Math.min(bounds.maxWidth, Math.max(bounds.minWidth, width));
        height = Math.min(bounds.maxHeight, Math.max(bounds.minHeight, height));
        return {width:width, height:height};
    }
    function layoutResizeGrips() {
        var dimensions = resizePanelDimensions();
        // Absolute coordinates start inside the panel's 1rem border. Mirror
        // every hit box there, using explicit sizes rather than button auto layout.
        var width = Math.max(0, dimensions.width - 2);
        var height = Math.max(0, dimensions.height - 2);
        var corner = Math.min(16, width / 2, height / 2), depth = Math.min(6, corner);
        var boxes = {
            nw:[0, 0, corner, corner], ne:[width - corner, 0, corner, corner],
            sw:[0, height - corner, corner, corner], se:[width - corner, height - corner, corner, corner],
            n:[corner, 0, width - 2 * corner, depth], s:[corner, height - depth, width - 2 * corner, depth],
            w:[0, corner, depth, height - 2 * corner], e:[width - depth, corner, depth, height - 2 * corner]
        };
        var grips = root.querySelectorAll('.ss-resize-grip');
        for (var index = 0; index < grips.length; index += 1) {
            var grip = grips[index], box = boxes[grip.getAttribute('data-corner') || 'se'];
            if (!box) { continue; }
            grip.style.left = box[0] + 'rem';
            grip.style.top = box[1] + 'rem';
            grip.style.width = box[2] + 'rem';
            grip.style.height = box[3] + 'rem';
            grip.style.right = 'auto';
            grip.style.bottom = 'auto';
        }
    }
    var resizeCursorGrip = null, resizeCursorAt = null, resizeCursorTimer = null, resizeCursorToken = 0;
    function cancelResizeCursorRetry() {
        resizeCursorToken += 1;
        var timer = resizeCursorTimer;
        resizeCursorTimer = null;
        if (timer !== null) {
            try { window.clearTimeout(timer); } catch (error) { /* Ownership also makes a retained callback inert. */ }
        }
    }
    function requestResizeCursor(grip, active) {
        if (!active) {
            cancelResizeCursorRetry();
            resizeCursorGrip = null;
            resizeCursorAt = null;
            if (state.bound) { invoke('resize_cursor', {active:false, corner:grip.getAttribute('data-corner') || 'se'}); }
            return;
        }
        if (!state.bound || state.destroyed) { return; }
        var now = Date.now();
        if (resizeCursorGrip === grip && resizeCursorAt !== null && now >= resizeCursorAt && now - resizeCursorAt < 100) { return; }
        resizeCursorGrip = grip;
        resizeCursorAt = now;
        var corner = grip.getAttribute('data-corner') || 'se';
        invoke('resize_cursor', {active:true, corner:corner});
        // The host can update its cursor after dispatching the hover event.
        // Reapply once after that event, with movement requests capped at 10 Hz.
        cancelResizeCursorRetry();
        var token = resizeCursorToken;
        if (state.destroyed || !state.bound || resizeCursorGrip !== grip) { return; }
        try {
            resizeCursorTimer = window.setTimeout(function () {
                if (token !== resizeCursorToken) { return; }
                resizeCursorTimer = null;
                if (!state.destroyed && state.bound && resizeCursorGrip === grip) {
                    invoke('resize_cursor', {active:true, corner:corner});
                }
            }, 0);
        } catch (error) { resizeCursorTimer = null; }
    }
    function resizeHover(event) {
        if (state.destroyed || state.dialog || state.resize) { return; }
        var grip = event.currentTarget;
        var leaving = event.type === 'mouseleave' || event.type === 'mouseout';
        var related = event.relatedTarget;
        if (related && typeof grip.contains === 'function' && grip.contains(related)) { return; }
        if (!leaving) { consumeResizeInput(event); }
        if (!leaving || resizeCursorGrip === grip) { requestResizeCursor(grip, !leaving); }
    }
    function trackResizeOnStage(drag, on) {
        if (!on) {
            if (drag.stage) {
                for (var index = 0; index < drag.stage.listeners.length; index += 1) {
                    var listener = drag.stage.listeners[index];
                    unsubscribe(drag.stage.attempt, listener);
                    var owned = drag.stage.attempt.listeners.indexOf(listener);
                    if (owned >= 0) { drag.stage.attempt.listeners.splice(owned, 1); }
                }
                drag.stage = null;
                try { window.viewEnv.setTrackMouseOnStage(false); } catch (error) { /* Optional adapter may have gone away. */ }
            }
            return;
        }
        var attempt = state.binding;
        if (!state.bound || !isCurrent(attempt) || !window.viewEnv ||
                typeof window.viewEnv.setTrackMouseOnStage !== 'function') { return; }
        drag.stage = {attempt:attempt, listeners:[]};
        try {
            window.viewEnv.setTrackMouseOnStage(true);
            drag.stage.listeners.push(subscribe(attempt, 'mousemove', function (event) {
                if (state.resize !== drag) { return; }
                consumeResizeInput(event);
                requestResizeCursor(drag.grip, true);
            }));
            drag.stage.listeners.push(subscribe(attempt, 'mouseup', function (event) {
                if (state.resize !== drag) { return; }
                consumeResizeInput(event);
                // Outside-stage button encoding is not the DOM contract.
                // The native LEFTMOUSE poll owns release, including right-up
                // events while the left button is still held.
                if (!drag.native) { endResize(); }
            }));
        } catch (error) {
            trackResizeOnStage(drag, false);
        }
    }
    function beginResize(event) {
        if (event.button !== 0) { return; }
        consumeResizeInput(event);
        if (state.resize || state.dragging || state.backgroundDrag || state.scrollbarDrag || state.dialog) { return; }
        if (state.windowPrefs && state.windowPrefs.maximized) { return; }
        suspendResizePrefetch();
        var rect = root.getBoundingClientRect();
        var grip = event.currentTarget, corner = grip.getAttribute('data-corner') || 'se';
        focusControl(grip);
        var drag = state.resize = {x:event.clientX, y:event.clientY, width:rect.width, height:rect.height,
            pointer:event.pointerId, grip:grip, corner:corner, native:false, token:String(++state.resizeSequence), sample:0,
            releaseTimer:null, surfaceTimer:null, layoutTimer:null, layoutWidth:resizePanelDimensions(rect).width};
        state.resizeMeasureToken += 1;
        state.resizeQueued = false;
        state.resizeLast = Date.now() - 100;
        requestResizeCursor(grip, true);
        trackResizeOnStage(drag, true);
        if (event.pointerId !== undefined && typeof grip.setPointerCapture === 'function') {
            try { grip.setPointerCapture(event.pointerId); } catch (error) { /* The game-level gesture also tracks outside the document. */ }
        }
        if (state.bound) {
            invoke('drag', {active:true});
            if (state.resize === drag) {
                watchResizeRelease(drag, 1500);
                invoke('resize_begin', {corner:corner, token:drag.token});
            }
        }
        event.preventDefault();
    }
    function moveResize(event) {
        var drag = state.resize;
        if (!drag || !matchesDragPointer(drag, event)) { return; }
        if (primaryButtonMissing(event)) { endResize(event); return; }
        consumeResizeInput(event);
        requestResizeCursor(drag.grip, true);
        if (drag.native) { return; }
        if (state.bound && !pointerUp(event)) { watchResizeRelease(drag, 1500); }
        var west = drag.corner.indexOf('w') >= 0, north = drag.corner.indexOf('n') >= 0;
        var horizontal = west || drag.corner.indexOf('e') >= 0;
        var vertical = north || drag.corner.indexOf('s') >= 0;
        setLogicalSize((drag.width + (horizontal ? (event.clientX - drag.x) * (west ? -1 : 1) : 0)) / state.nativeScale,
            (drag.height + (vertical ? (event.clientY - drag.y) * (north ? -1 : 1) : 0)) / state.nativeScale);
        if (!pointerUp(event)) { queueResize(); }
    }
    function watchResizeRelease(drag, delay) {
        cancelUITimer(drag.releaseTimer);
        var timer = window.setTimeout(function () {
            if (state.resize !== drag || drag.releaseTimer !== timer) { return; }
            drag.releaseTimer = null;
            finishResize(drag, true);
        }, delay);
        drag.releaseTimer = timer;
    }
    function endResize(notify) {
        var drag = state.resize;
        if (!drag || !matchesDragPointer(drag, notify) || otherButtonReleased(notify)) { return; }
        if (notify) { consumeResizeInput(notify); }
        if (drag.native && !state.destroyed) {
            // The game samples the release once more. If its terminal update
            // is lost, finish at the last visible size and release input.
            if (drag.ending) { return; }
            drag.ending = true;
            watchResizeRelease(drag, 400);
            if (invoke('resize_end', {token:drag.token})) { return; }
        }
        if (!drag.native && pointerUp(notify)) { moveResize(notify); }
        finishResize(drag, !drag.ending);
    }
    function finishResize(drag, notifyNative, saveSize) {
        if (state.resize !== drag) { return; }
        state.resize = null;
        cancelUITimer(drag.releaseTimer);
        cancelUITimer(drag.surfaceTimer);
        cancelUITimer(drag.layoutTimer);
        trackResizeOnStage(drag, false);
        requestResizeCursor(drag.grip, false);
        suspendResizePrefetch();
        retainBattleTargetAfterResize();
        queueResize(true);
        if (drag.pointer !== undefined && typeof drag.grip.releasePointerCapture === 'function') {
            try { drag.grip.releasePointerCapture(drag.pointer); } catch (error) { /* Capture may already be released by the engine. */ }
        }
        if (state.bound) {
            if (notifyNative) { invoke('resize_end', {token:drag.token}); }
            invoke('drag', {active:false});
            if (saveSize !== false && state.logicalSize) { invoke('size_preference', state.logicalSize); }
        }
        if (saveSize !== false && !state.destroyed && state.logicalSize) {
            previewWindowSettings({maximized:false, restored_width:Math.round(state.logicalSize.width),
                restored_height:Math.round(state.logicalSize.height)}, false, true);
            // A native release can be delivered inside its model transaction.
            // Let the surface settle and publish the save outside that callback.
            scheduleWindowCommit(0);
        }
    }
    function keyboardResize(event) {
        var keys = {ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1]};
        var direction = keys[event.key || ({37:'ArrowLeft', 38:'ArrowUp', 39:'ArrowRight', 40:'ArrowDown'})[event.keyCode]];
        if (!direction) { return; }
        consumeResizeInput(event);
        if (state.destroyed || (state.windowPrefs && state.windowPrefs.maximized)) { return; }
        var rect = root.getBoundingClientRect(), scale = state.nativeScale;
        var corner = event.currentTarget.getAttribute('data-corner') || 'se';
        var horizontal = corner.indexOf('w') >= 0 || corner.indexOf('e') >= 0;
        var vertical = corner.indexOf('n') >= 0 || corner.indexOf('s') >= 0;
        if (state.bound) {
            invoke('drag', {active:true});
            invoke('drag', {active:false});
        }
        setLogicalSize(rect.width / scale + (horizontal ? direction[0] * 24 : 0),
            rect.height / scale + (vertical ? direction[1] * 24 : 0));
        suspendResizePrefetch();
        retainBattleTargetAfterResize();
        queueResize();
        if (state.bound) { invoke('size_preference', state.logicalSize); }
        previewWindowSettings({maximized:false, restored_width:Math.round(state.logicalSize.width),
            restored_height:Math.round(state.logicalSize.height)}, true, true);
    }
    function bindResize(on) {
        var method = on ? 'addEventListener' : 'removeEventListener';
        var grips = root.querySelectorAll('.ss-resize-grip');
        for (var index = 0; index < grips.length; index += 1) {
            grips[index][method]('mousedown', beginResize);
            grips[index][method]('pointerdown', beginResize);
            grips[index][method]('lostpointercapture', endResize);
            grips[index][method]('keydown', keyboardResize);
            grips[index][method]('mouseenter', resizeHover);
            grips[index][method]('mouseover', resizeHover);
            grips[index][method]('mousemove', resizeHover);
            grips[index][method]('mouseleave', resizeHover);
            grips[index][method]('mouseout', resizeHover);
        }
        if (!on && resizeCursorGrip) { requestResizeCursor(resizeCursorGrip, false); }
        document[method]('mousemove', moveResize);
        document[method]('pointermove', moveResize);
        document[method]('mouseup', endResize);
        document[method]('pointerup', endResize);
        document[method]('pointercancel', endResize);
        window[method]('blur', endResize);
    }

    function scrollbarMetrics() {
        var scroll = nodes.scroll, viewport = scroll.getBoundingClientRect(), scale = state.nativeScale || 1;
        var maximum = normalFlowScrollMaximum();
        if (maximum === null) {
            maximum = Math.max(0, scroll.scrollHeight - scroll.clientHeight);
            var content = nodes.groups.getBoundingClientRect(), padding = 10 * scale;
            try {
                var measuredPadding = parseFloat(window.getComputedStyle(scroll).paddingBottom);
                if (hasNumber(measuredPadding)) { padding = measuredPadding; }
            } catch (ignored) { /* Native styles can mount after the first scroll measurement. */ }
            // Older surfaces without offset-parent geometry retain their
            // measured range; translated filters still are not more results.
            if (content.width > 0 && hasNumber(content.bottom) &&
                    (content.height > 1 || !state.groupCards || !state.groupCards.length)) {
                maximum = Math.max(0, content.bottom - viewport.top + scroll.scrollTop + padding - scroll.clientHeight);
            }
        }
        var logical = state.scrollTarget === null ? scroll.scrollTop : state.scrollTarget;
        var top = Math.max(0, Math.min(maximum, logical));
        var height = Math.max(0, viewport.height - 6 * scale);
        var thumb = Math.min(height, Math.max(24 * scale, height * scroll.clientHeight / Math.max(1, scroll.clientHeight + maximum)));
        return {viewport:viewport, maximum:maximum, top:top, height:height, thumb:thumb,
            travel:Math.max(0, height - thumb), scale:scale};
    }
    function syncScrollbar() {
        var rail = nodes.scrollbar, thumb = nodes['scrollbar-thumb'];
        if (state.destroyed || !rail || !thumb) { return; }
        var metrics = scrollbarMetrics(), rootBox = root.getBoundingClientRect();
        if (!(metrics.viewport.height > 1) || !(metrics.viewport.width > 1)) { rail.style.display = 'none'; return; }
        rail.style.display = 'block';
        rail.style.top = (metrics.viewport.top - rootBox.top + 2 * metrics.scale) + 'px';
        rail.style.height = Math.max(1, metrics.height + 2 * metrics.scale) + 'px';
        thumb.style.height = metrics.thumb + 'px';
        thumb.style.top = (metrics.maximum ? metrics.top / metrics.maximum * metrics.travel : 0) + 'px';
        var percent = metrics.maximum ? Math.round(metrics.top / metrics.maximum * 100) : 0;
        rail.setAttribute('aria-valuenow', String(percent));
        rail.setAttribute('aria-valuetext', String(percent) + '%');
        rail.setAttribute('aria-disabled', String(metrics.maximum <= 0));
        rail.setAttribute('tabindex', metrics.maximum > 0 ? '0' : '-1');
    }
    function queueScrollEdges() {
        if (state.destroyed) { return; }
        var pending = state.scrollbarWork;
        if (pending && pending.view === state.viewKey && pending.feed === state.feed) { return; }
        var work = {view:state.viewKey, feed:state.feed};
        state.scrollbarWork = work;
        function finish() {
            if (state.scrollbarWork !== work) { return; }
            state.scrollbarWork = null;
            if (state.destroyed || state.scrollbarDrag || work.view !== state.viewKey || work.feed !== state.feed) { return; }
            // Loading a page may replace native content. Never perform that
            // work inside a rail press/move callback or while its drag is held.
            loadNearEdges(); syncScrollbar();
        }
        if (typeof window.requestAnimationFrame === 'function') { window.requestAnimationFrame(finish); }
        else { window.setTimeout(finish, 0); }
    }
    function scrollFromScrollbar(value) {
        if (state.destroyed || state.dialog || !hasNumber(value)) { return; }
        onScrollIntent({type:'scrollbar', target:nodes.scroll});
        var metrics = scrollbarMetrics();
        if (!hasNumber(metrics.maximum)) { return; }
        state.scrollTarget = Math.max(0, Math.min(metrics.maximum, value));
        var work = state.feed && state.feed.refreshInput;
        if (work) { work.offset = state.scrollTarget; }
        nodes.scroll.scrollTop = state.scrollTarget;
        // Scrolling does not resize the native view. Only content changes need
        // a full layout, and their normal render path already schedules it.
        syncScrollbar(); queueScrollEdges();
    }
    function beginScrollbar(event) {
        if (event.button !== 0 || !hasNumber(event.clientY) || state.destroyed || state.dialog || state.scrollbarDrag || state.resize || state.backgroundDrag || state.dragging) { return; }
        var rail = nodes.scrollbar, thumb = nodes['scrollbar-thumb'], metrics = scrollbarMetrics();
        if (!rail || !thumb || !(metrics.maximum > 0)) { return; }
        onScrollIntent({type:'scrollbar', target:nodes.scroll});
        consumeResizeInput(event);
        if (!state.bound) { focusControl(rail); }
        var box = thumb.getBoundingClientRect(), inThumb = event.target === thumb || thumb.contains(event.target);
        state.scrollbarDrag = {pointer:event.pointerId, offset:event.clientY - box.top, track:!inThumb};
        rail.classList.add('is-dragging');
        // Native capture methods can enter the host engine and are unnecessary
        // here. Owned document listeners and the missed-release guard retain
        // the gesture without a native capture/release round trip.
        if (!inThumb) { scrollFromScrollbar(metrics.top + (event.clientY < box.top ? -1 : 1) * nodes.scroll.clientHeight * 0.9); }
    }
    function moveScrollbar(event) {
        var drag = state.scrollbarDrag;
        if (!drag || state.destroyed || !matchesDragPointer(drag, event)) { return; }
        // A native surface may miss the outside release when pointer capture
        // is unavailable. The returning DOM move must not revive that drag.
        if (primaryButtonMissing(event)) { endScrollbar(); return; }
        consumeResizeInput(event);
        if (drag.track || !hasNumber(event.clientY)) { return; }
        var metrics = scrollbarMetrics(), box = nodes.scrollbar.getBoundingClientRect();
        if (metrics.travel > 0) {
            scrollFromScrollbar((event.clientY - box.top - metrics.scale - drag.offset) / metrics.travel * metrics.maximum);
        }
    }
    function endScrollbar(event) {
        var drag = state.scrollbarDrag, rail = nodes.scrollbar;
        if (!drag || !matchesDragPointer(drag, event) || otherButtonReleased(event)) { return; }
        if (pointerUp(event)) { moveScrollbar(event); }
        state.scrollbarDrag = null;
        if (state.feed && state.feed.refreshInput) { deferFeedRefresh(state.feed); }
        if (rail) {
            rail.classList.remove('is-dragging');
        }
        queueScrollEdges();
    }
    function scrollbarKey(event) {
        if (state.destroyed || state.dialog) { return; }
        var key = event.key || ({38:'ArrowUp',40:'ArrowDown',33:'PageUp',34:'PageDown',36:'Home',35:'End',32:' '})[event.keyCode];
        var metrics = scrollbarMetrics(), value = metrics.top, step = 40 * metrics.scale;
        if (key === 'Home') { value = 0; }
        else if (key === 'End') { value = metrics.maximum; }
        else if (key === 'ArrowUp') { value -= step; }
        else if (key === 'ArrowDown') { value += step; }
        else if (key === 'PageUp' || (key === ' ' && event.shiftKey)) { value -= nodes.scroll.clientHeight * 0.9; }
        else if (key === 'PageDown' || key === ' ') { value += nodes.scroll.clientHeight * 0.9; }
        else { return; }
        consumeResizeInput(event); scrollFromScrollbar(value);
    }
    function scrollbarWheel(event) {
        if (state.destroyed || state.dialog || !event || event.defaultPrevented || event.cancelable === false ||
                !hasNumber(event.deltaY) || !event.deltaY || event.shiftKey ||
                (hasNumber(event.deltaX) && Math.abs(event.deltaX) >= Math.abs(event.deltaY))) { return; }
        var metrics = scrollbarMetrics(), movement = event.deltaY;
        if (state.bound) { movement = (movement < 0 ? 1 : -1) * nodes.scroll.clientHeight / 4; }
        else if (event.deltaMode === 1) { movement *= 20 * metrics.scale; }
        if (event.deltaMode === 2) { movement = (state.bound ? -1 : 1) * event.deltaY * nodes.scroll.clientHeight; }
        consumeResizeInput(event); scrollFromScrollbar(metrics.top + movement * state.scrollSpeed);
    }
    function bindScrollbar(on) {
        var rail = nodes.scrollbar, method = on ? 'addEventListener' : 'removeEventListener';
        if (rail) {
            rail[method]('mousedown', beginScrollbar); rail[method]('pointerdown', beginScrollbar);
            rail[method]('keydown', scrollbarKey); rail[method]('wheel', scrollbarWheel);
        }
        document[method]('mousemove', moveScrollbar); document[method]('pointermove', moveScrollbar);
        document[method]('mouseup', endScrollbar); document[method]('pointerup', endScrollbar); document[method]('pointercancel', endScrollbar);
        nodes.scroll[method]('scroll', syncScrollbar);
        window[method]('blur', endScrollbar);
        if (!on) { endScrollbar(); state.scrollbarWork = null; }
    }

    function queueResize(flush) {
        if (state.destroyed) { return; }
        var now = Date.now(), force = flush === true;
        // Native gesture samples already arrive at 10 Hz. Apply them directly;
        // throttle only the document fallback to avoid adding a second delay.
        var remaining = state.resize && !state.resize.native ? 100 - (now - state.resizeLast) : 0;
        if (!force && remaining > 0 && remaining <= 100) {
            if (state.resizeTimer === null) {
                state.resizeTimer = window.setTimeout(function () {
                    state.resizeTimer = null;
                    queueResize();
                }, remaining);
            }
            return;
        }
        if (state.resizeTimer !== null) {
            window.clearTimeout(state.resizeTimer);
            state.resizeTimer = null;
        }
        if (force) {
            state.resizeMeasureToken += 1;
            state.resizeQueued = false;
        }
        state.resizeLast = now;
        var viewport = state.payload && state.payload.viewport;
        /* IGuiLoader.scale is supplied by the Python adapter. Never use browser DPR. */
        var scale = viewport && viewport.scale;
        if (!hasNumber(scale) || scale <= 0) {
            scale = 1;
            if (window.viewEnv && typeof window.viewEnv.remToPx === 'function') {
                try {
                    var fallback = window.viewEnv.remToPx(1);
                    if (hasNumber(fallback) && fallback > 0) { scale = fallback; }
                } catch (error) { /* Unsupported helper must not prevent centring. */ }
            }
        }
        if (state.nativeScale !== scale) { endResize(); endScrollbar(); }
        state.nativeScale = scale;
        document.documentElement.style.fontSize = scale + 'px';
        if (state.windowPrefs && state.windowPrefs.maximized) {
            state.logicalSize = {width:Math.max(1, ((viewport && viewport.width) || window.innerWidth) - 20) / scale,
                height:Math.max(1, ((viewport && viewport.height) || window.innerHeight) - 20) / scale};
        }
        var preferred = state.payload && state.payload.window_size;
        if (!state.logicalSize && preferred && hasNumber(preferred[0]) && hasNumber(preferred[1])) {
            state.logicalSize = {width:preferred[0], height:preferred[1]};
        }
        var bounds = windowSizeBounds(), displaySize = resizePanelDimensions();
        root.style.width = displaySize.width + 'rem'; root.style.height = displaySize.height + 'rem';
        root.style.maxWidth = bounds.maxWidth * scale + 'px'; root.style.maxHeight = bounds.maxHeight * scale + 'px';
        root.style.minWidth = bounds.minWidth * scale + 'px'; root.style.minHeight = bounds.minHeight * scale + 'px';
        var drag = state.resize;
        if (drag && !force) {
            if (drag.previewSize && drag.previewSize.width === displaySize.width &&
                    drag.previewSize.height === displaySize.height) { return; }
            drag.previewSize = displaySize;
            // Leave the native model callback before changing the surface. One
            // task applies the latest dimensions even if more input arrives.
            if (drag.surfaceTimer === null) {
                drag.surfaceTimer = window.setTimeout(function () {
                    if (state.destroyed || state.resize !== drag) { return; }
                    drag.surfaceTimer = null;
                    resizeNative(drag.previewSize);
                    layoutResizeGrips();
                    if (drag.layoutWidth === drag.previewSize.width) { syncScrollbar(); }
                }, 0);
            }
            // Keep width-dependent layout responsive during continuous input
            // without measuring all cards on every sample or on height changes.
            if (drag.layoutTimer === null && drag.layoutWidth !== displaySize.width) {
                drag.layoutTimer = window.setTimeout(function () {
                    if (state.destroyed || state.resize !== drag) { return; }
                    drag.layoutTimer = null;
                    if (drag.layoutWidth !== drag.previewSize.width) { queueResize(true); }
                }, 120);
            }
            return;
        }
        if (state.resizeQueued) { return; }
        state.resizeQueued = true;
        var ticket = ++state.resizeMeasureToken;
        if (force && state.logicalSize) {
            window.setTimeout(function () {
                if (state.destroyed || ticket !== state.resizeMeasureToken || !state.resizeQueued) { return; }
                resizeNative(resizePanelDimensions());
            }, 0);
            // A changing native surface can defer animation frames. The same
            // owned measurement can run via the timer when paint is delayed.
            window.setTimeout(measure, 40);
        }
        function measure() {
            if (state.destroyed || ticket !== state.resizeMeasureToken || !state.resizeQueued) { return; }
            state.resizeQueued = false;
            if (force && state.logicalSize) { resizeNative(resizePanelDimensions()); }
            layoutResizeGrips();
            layoutSummary();
            layoutFilterControls(force && !drag);
            layoutBattleCards(force || !!drag);
            if (drag) { drag.layoutWidth = resizePanelDimensions().width; }
            if (!force || !state.logicalSize) { resizeNative(state.logicalSize ? resizePanelDimensions() : null); }
            positionDatePicker();
            if (state.openSelect && !nodes.scroll.contains(state.openSelect.holder)) { positionSelect(); }
            if (state.groupMinHeight) {
                nodes.groups.style.minHeight = ''; state.groupMinHeight = false;
                // Native flow/clamping may settle after this measurement.
                queueResize();
            }
            finishFeedAnchor(true);
            restoreViewScroll();
            finishRefreshAnchor();
            keepSelectedBattleVisible();
            finishBattleJump();
            finishPageJump();
            updatePinnedFilters(true);
            syncScrollbar();
        }
        if (typeof window.requestAnimationFrame === 'function') {
            window.requestAnimationFrame(function () {
                if (state.destroyed || ticket !== state.resizeMeasureToken || !state.resizeQueued) { return; }
                if (typeof window.requestAnimationFrame === 'function') { window.requestAnimationFrame(measure); }
                else { measure(); }
            });
        } else { measure(); }
    }
    bindResize(true);
    bindScrollbar(true);
    window.addEventListener('resize', queueResize);
    function onScaleUpdated() {
        if (state.destroyed) { return; }
        /* Fetch the current IGuiLoader scale before trusting the previous snapshot again. */
        invoke('viewport');
        queueResize();
    }
    function unsubscribe(attempt, listener) {
        if (!listener || !listener.active) { return; }
        listener.active = false;
        try {
            if (typeof attempt.engine.off === 'function') {
                attempt.engine.off(listener.name, listener.callback);
            }
        } catch (error) { /* Retained callbacks are inert before native removal. */ }
    }
    function subscribe(attempt, name, callback) {
        var listener = {name:name, active:true, registered:false, signalled:false};
        listener.callback = function () {
            if (!listener.active || !isCurrent(attempt)) { return; }
            // An API can deliver synchronously and then throw. Do not commit
            // readiness/binding until the registration itself has succeeded.
            if (!listener.registered) { listener.signalled = true; return; }
            callback.apply(null, arguments);
        };
        attempt.listeners.push(listener);
        attempt.engine.on(name, listener.callback);
        listener.registered = true;
        return listener;
    }
    function releaseBinding(attempt) {
        if (!attempt) { return; }
        attempt.active = false;
        var callbackId = attempt.callbackId, index;
        attempt.callbackId = null;
        for (index = 0; index < attempt.listeners.length; index += 1) {
            unsubscribe(attempt, attempt.listeners[index]);
        }
        removeModelCallback(attempt, callbackId);
    }
    function cancelRetry() {
        var retry = state.retry;
        state.retry = null;
        if (!retry) { return; }
        retry.active = false;
        try { window.clearTimeout(retry.id); }
        catch (error) { /* A queued timer must still pass its ownership check. */ }
    }
    function scheduleRetry() {
        if (state.destroyed || state.retry) { return; }
        var retry = {active:true, id:null};
        state.retry = retry;
        var delay = state.retryDelay;
        state.retryDelay = Math.min(2000, delay * 2);
        try {
            retry.id = window.setTimeout(function () {
                if (!retry.active || state.retry !== retry || state.destroyed) { return; }
                retry.active = false;
                state.retry = null;
                connectNative();
            }, delay);
        } catch (error) { retry.active = false; state.retry = null; }
    }
    function failBinding(attempt) {
        if (state.binding !== attempt) { return; }
        state.binding = null;
        state.bound = false;
        releaseBinding(attempt);
        scheduleRetry();
    }
    function bindModel(attempt) {
        if (!isCurrent(attempt) || !attempt.ready || state.bound || attempt.subscribing) { return; }
        if (!attempt.domBuilt && !window.isDomBuilt) { scheduleRetry(); return; }
        attempt.subscribing = true;
        try {
            unsubscribe(attempt, attempt.dom);
            subscribe(attempt, 'viewEnv.onDataChanged', function () { readModel(attempt); });
            if (!isCurrent(attempt)) { return; }
            subscribe(attempt, 'self.onScaleUpdated', function () {
                if (state.bound) { onScaleUpdated(); }
            });
            if (!isCurrent(attempt)) { return; }
            state.bound = true;
            state.nativeSession = true;
            if (document.documentElement.className.indexOf('ss-native-document') === -1) {
                document.documentElement.className += ' ss-native-document';
            }
            if (root.className.indexOf('is-native') === -1) { root.className += ' is-native'; }
            nativeDiagnostic('dom_ready');
            readModel(attempt);
            if (!isCurrent(attempt)) { return; }
            nativeDiagnostic('model_bound');
            queueResize();
            // Once connected, a cheap check notices a replaced bridge without
            // re-reading/rendering the model or adding duplicate subscriptions.
            state.retryDelay = 2000;
            scheduleRetry();
        } catch (error) { failBinding(attempt); }
        finally { attempt.subscribing = false; }
    }
    function afterEngineReady(attempt) {
        if (!isCurrent(attempt)) { return; }
        try {
            attempt.ready = true;
            if (window.isDomBuilt) { bindModel(attempt); }
            else {
                attempt.dom = subscribe(attempt, 'self.onDomBuilt', function () {
                    attempt.domBuilt = true;
                    bindModel(attempt);
                });
                if (attempt.dom.signalled || window.isDomBuilt) {
                    attempt.domBuilt = true;
                    bindModel(attempt);
                }
            }
        } catch (error) { failBinding(attempt); }
    }
    function cleanup() {
        if (state.destroyed) { return; }
        state.destroyed = true;
        clearReturnedSource();
        clearOrderIntent();
        renderFilterActivity(null);
        state.pinnedFilterWork = null;
        cancelFilterLayout();
        cancelBattleNavigation();
        clearBattleTarget(); retireFeed(); state.renderedFeed = null;
        retireHistoryCards();
        nodes.groups.style.minHeight = ''; state.groupMinHeight = false;
        document.removeEventListener('pointerdown', targetPointerDown, true);
        document.removeEventListener('mousedown', targetPointerDown, true);
        document.removeEventListener('click', targetClick, true);
        document.removeEventListener('keydown', targetTab, true);
        document.removeEventListener('focusin', targetFocusIn);
        if (nodes['scroll-top']) { nodes['scroll-top'].onclick = null; }
        resetWindowSettings();
        if (nodes.maximize) { nodes.maximize.onclick = null; }
        if (nodes['background-transparency']) {
            nodes['background-transparency'].removeEventListener(sliderEvents ? 'pointerdown' : 'mousedown', beginBackgroundDrag);
            document.removeEventListener(sliderEvents ? 'pointermove' : 'mousemove', moveBackgroundDrag);
            document.removeEventListener(sliderEvents ? 'pointerup' : 'mouseup', finishBackgroundDrag);
            document.removeEventListener('pointercancel', finishBackgroundDrag);
            nodes['background-transparency'].removeEventListener('lostpointercapture', finishBackgroundDrag);
            nodes['background-transparency'].removeEventListener('keydown', backgroundKey);
            window.removeEventListener('blur', finishBackgroundDrag);
        }
        invalidateCardFlow();
        hideHelp();
        root.removeEventListener('mouseover', waitForHelp);
        hideMapPreview();
        root.removeEventListener('mouseover', hoverMapPreview);
        root.removeEventListener('mouseout', leaveMapPreview);
        root.removeEventListener('focusin', hoverMapPreview);
        root.removeEventListener('focusout', leaveMapPreview);
        root.removeEventListener('keydown', mapPreviewKey);
        nodes.scroll.removeEventListener('scroll', hideScrolledMapPreview);
        window.removeEventListener('blur', hideMapPreview);
        window.removeEventListener('resize', hideMapPreview);
        root.removeEventListener('mousemove', waitForHelp);
        root.removeEventListener('mouseout', leaveHelp);
        root.removeEventListener('focusin', focusHelp);
        root.removeEventListener('focusout', leaveHelp);
        root.removeEventListener('mousedown', pressHelp);
        root.removeEventListener('click', clickHelp);
        nodes.scroll.removeEventListener('scroll', hideHelp);
        nodes.scroll.removeEventListener('scroll', queueScrollEdges);
        nodes.scroll.removeEventListener('wheel', onScrollIntent, true);
        nodes.scroll.removeEventListener('mousedown', onScrollIntent, true);
        nodes.scroll.removeEventListener('keydown', onScrollIntent, true);
        window.removeEventListener('blur', hideHelp);
        window.removeEventListener('resize', hideHelp);
        closeSelect(false);
        closeDatePicker(false);
        document.removeEventListener('mousedown', outsideDatePicker, true);
        document.removeEventListener('keydown', datePickerKey, true);
        window.removeEventListener('resize', positionDatePicker);
        document.removeEventListener('mousedown',outsideSelect);
        clearAppearance();
        state.scrollSpeed = 1;
        endNativeDrag();
        endResize();
        if (state.resizeTimer !== null) { window.clearTimeout(state.resizeTimer); state.resizeTimer = null; }
        state.resizeMeasureToken += 1;
        state.resizeQueued = false;
        bindResize(false);
        bindScrollbar(false);
        window.removeEventListener('resize', queueResize);
        root.removeEventListener('wheel', onNativeWheel, false);
        document.removeEventListener('keydown', onKeyDown);
        nodes.titlebar.removeEventListener('mousedown', beginNativeDrag);
        document.removeEventListener('mousemove', recoverNativeDrag, true);
        document.removeEventListener('mouseup', endNativeDrag);
        window.removeEventListener('blur', endNativeDrag);
        cancelRetry();
        document.removeEventListener('DOMContentLoaded', connectNative);
        window.removeEventListener('load', connectNative);
        window.removeEventListener('beforeunload', cleanup);
        if (workspace) { workspace.cleanup(); }
        var attempt = state.binding;
        state.binding = null;
        state.bound = false;
        releaseBinding(attempt);
    }
    if (window.GRZSessionStatsWorkspace && window.GRZSessionStatsCharts) {
        workspace = window.GRZSessionStatsWorkspace.create({root:root, invoke:invoke, makeSelect:makeSelect,
            t:t, date:date, dateInput:customDateText, dateLocale:dateLocale,
            datePlaceholder:customDatePlaceholder, parseDate:customDateValue, number:number, rate:rate,
            renderGraphOrder:renderGraphOrder, orderCaption:orderCaption, orderMetricAvailable:orderMetricAvailable,
            orderStatisticAvailable:orderStatisticAvailable, orderStatisticApplicable:orderStatisticApplicable,
            scale:function () { return state.nativeScale || 1; },
            usesNativeWheel:function () { return state.bound; },
            closeMenus:function () { closeDatePicker(false); closeSelect(false); },
            finishCreation:function (id) {
                if (state.timePointRequest === id) { state.timePointRequest = null; renderTimePointControls(); }
            },
            updatePointControls:renderTimePointControls,
            beforeSwitch:function (tab) {
                if (tab === 'statistics') {
                    statisticsScrollTop = state.scrollTarget === null ? nodes.scroll.scrollTop : state.scrollTarget;
                    clearOrderIntent(); cancelFilterLayout();
                }
                closeDatePicker(false); closeSelect(false); hideHelp(); hideMapPreview();
            },
            afterSwitch:function (tab) {
                mountSharedFilters(tab);
                if (tab === 'statistics') { state.scrollTarget = statisticsScrollTop; render(); }
                else { renderLanguage(); setStatus(state.actionError || ''); }
                queueResize();
            }});
    }
    window.GRZSessionStats = {
        update: update,
        onAction: null,
        getState: function () { return { scope:state.scope, group:state.group, nativeBound:state.bound, dragging:state.dragging }; },
        destroy: cleanup
    };
    window.addEventListener('beforeunload', cleanup);
    function connectNative(event) {
        if (state.destroyed) { return; }
        var attempt = state.binding;
        try {
            if (attempt && !isCurrent(attempt)) {
                state.binding = null;
                state.bound = false;
                releaseBinding(attempt);
                attempt = null;
            }
            if (attempt) {
                if (state.bound && !event) {
                    var previousId = attempt.callbackId;
                    registerModelCallback(attempt);
                    if (previousId === null && attempt.callbackId !== null) {
                        readModel(attempt);
                        queueResize();
                    }
                } else if (!state.bound && attempt.ready && (attempt.domBuilt || window.isDomBuilt)) { bindModel(attempt); }
                scheduleRetry();
                return;
            }
            var engine = window.engine, viewEnv = window.viewEnv;
            if (!engine || !viewEnv || typeof engine.on !== 'function') { scheduleRetry(); return; }
            var ready = engine.whenReady;
            if (!ready || typeof ready.then !== 'function') { scheduleRetry(); return; }
            attempt = {engine:engine, viewEnv:viewEnv, active:true, ready:false,
                domBuilt:false, dom:null, listeners:[], subscribing:false,
                callbackId:null, callbackRegistering:false};
            state.binding = attempt;
            state.nativeWidth = 0;
            state.nativeHeight = 0;
            // The timer also watches unresolved readiness/DOM phases. It never
            // reattaches to the same promise, and catches bridge replacement.
            scheduleRetry();
            ready.then(function () { afterEngineReady(attempt); }, function () { failBinding(attempt); });
        } catch (error) {
            if (attempt && state.binding === attempt) { failBinding(attempt); }
            else { scheduleRetry(); }
        }
    }
    document.addEventListener('DOMContentLoaded', connectNative);
    window.addEventListener('load', connectNative);
    connectNative();
}());
