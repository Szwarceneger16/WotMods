/* Notice counts and coverage explanations must reflect the visible data. */
const fs=require('fs'), path=require('path');
module.exports=async({browser,nativeHost,check:reportCheck})=>{
  require('./ui-recovery-source.cjs')();
  const catalog=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/languages.json'),'utf8')).languages,
    results=(stats,messages=catalog.en)=>messages['help.stats.compact'].replace('{0}',String(stats.battles)).replace('{1}',String(stats.observed_battles)),
    brief=text=>text.length<=400&&text.split('\n').filter(line=>line.trim()).length<=3;
  const failures=[];
  const check=(name,pass)=>{
    if(pass) reportCheck(name,true);
    else failures.push(name);
  };
  // This suite checks elapsed hover time. The default native host freezes
  // window.setTimeout for connection-retry tests, so use its real clock here.
  const page=await nativeHost(browser,{realTimers:true});
  const original=await page.evaluate(()=>JSON.parse(model.payload));
  const render=async payload=>page.evaluate(value=>{model.payload=JSON.stringify(value);GRZSessionStats.update(model.payload);},payload);
  const copy=()=>JSON.parse(JSON.stringify(original));
  let payload=copy();
  payload.warnings=['Deferred credits do not increase this balance.','Deferred credits do not increase this balance.',
    'Synthetic additional notice','Synthetic additional notice'];
  await render(payload);
  check('Repeated errors render once while reserve information uses the brief finance info icon',
    await page.locator('.ss-data-notices .ss-data-notice').count()===1 &&
    await page.locator('#ss-summary .ss-economy .ss-info-button').getAttribute('data-ss-help').then(t=>
      brief(t)&&t.split('\n').filter(line=>line==='Deferred credits do not increase this balance.').length===1));
  check('Notice count matches visible unique errors',await page.locator('#ss-status').textContent().then(t=>t.includes('Data notices: 1')));
  check('Notice presentation does not rewrite the incoming model',await page.evaluate(()=>JSON.parse(model.payload).warnings.length===4));
  payload.warnings=['__proto__','__proto__','<img src=x onerror=alert(1)>'];
  await render(payload);
  check('Unrecognized notice text remains literal and cannot create markup',
    await page.locator('.ss-data-notices .ss-data-notice').count()===2 && await page.locator('.ss-data-notices img').count()===0);
  payload=copy();payload.loading=true;
  payload.warnings=['Loading history. New battle results are being saved.',
    'Loading history. New battle results are being saved.','Synthetic startup error','Synthetic startup error'];
  await render(payload);
  check('Loading displays its primary notice and each additional error once',await page.locator('#ss-summary .ss-data-notice').count()===2);
  payload.loading=false;payload.load_error='Synthetic startup error';
  payload.warnings=['Synthetic startup error','Synthetic startup error'];
  await render(payload);
  check('Failed loading does not repeat the primary error',await page.locator('#ss-summary .ss-data-notice').count()===1);
  payload=copy();payload.warnings=[];
  const stats=payload.scopes.launch.summary;
  stats.observed_battles=stats.battles+1;stats.missing_results=1;
  stats.xp_base.count=0;stats.xp_base.min=stats.xp_base.avg=stats.xp_base.max=null;
  await render(payload);
  check('Incomplete totals keep their explanation on an explicit overview icon',
    await page.locator('#ss-summary .ss-coverage-legend,.ss-explainer').count()===0 &&
    await page.locator('#ss-summary .ss-summary-main .ss-info-button').getAttribute('data-ss-help').then(t=>
      brief(t)&&t.includes(results(stats))&&t.includes(catalog.en['help.credits.incomplete_brief'])));
  check('Zero available metric values keep their honest count and explanation',
    await page.locator('#ss-summary [data-ss-metric="xp_base"]').first().getAttribute('aria-label')===
      'Base XP Data available for 0 of '+stats.observed_battles+' recorded battles.' &&
    await page.locator('#ss-summary .ss-cell-coverage,#ss-summary .ss-count-coverage,#ss-summary .ss-wn8-coverage').count()===0);
  check('Coverage numbers do not create immediate browser hover tooltips',
    await page.locator('#ss-summary .ss-cell-coverage[title],#ss-summary .ss-cell-coverage[data-ss-help],#ss-summary .ss-count-coverage[data-ss-help]').count()===0);
  check('Unavailable XP stays unknown instead of becoming zero',
    (await page.locator('#ss-summary [data-ss-metric="xp_base"]').first().locator('.ss-metric-number').allTextContents()).every(v=>v==='—'));
  check('Finance coverage explains its own independent available count',
    await page.locator('#ss-summary .ss-money-head .ss-cell-coverage').count()===0&&
    await page.locator('#ss-summary .ss-economy .ss-money-value[aria-label]').evaluateAll((nodes,expected)=>
      expected.every(text=>nodes.some(node=>(node.getAttribute('aria-label') || '').endsWith(text))),[
        'Data available for '+stats.currencies.credits.income_count+' of '+stats.observed_battles+' recorded battles.',
        'Data available for '+stats.currencies.credits.income_base_count+' of '+stats.observed_battles+' recorded battles.'])&&
    await page.locator('#ss-summary .ss-economy .ss-info-button').getAttribute('data-ss-help').then(text=>
      brief(text)&&text.includes(results(stats))&&text.includes(catalog.en['help.credits.incomplete_brief'])));
  const performance=page.locator('#ss-summary .ss-performance');
  const info=performance.locator('.ss-info-button');
  await performance.hover({position:{x:5,y:5}});
  await page.waitForTimeout(650);
  check('Ordinary section hover has no help target or tooltip',
    await performance.evaluate(section=>!section.hasAttribute('data-ss-help') && !section.hasAttribute('tabindex') &&
      !section.hasAttribute('aria-describedby') && getComputedStyle(section).cursor!=='help') &&
    await page.locator('#ss-help-tooltip').isHidden());
  await info.hover({position:{x:3,y:5}});
  await page.waitForTimeout(200);
  check('Info icon hover waits instead of opening immediately',await page.locator('#ss-help-tooltip').isHidden());
  const infoBox=await info.boundingBox();
  await page.mouse.move(infoBox.x+7,infoBox.y+5);
  await page.waitForTimeout(100);
  check('Pointer movement keeps the original entry delay pending before 500 ms',await page.locator('#ss-help-tooltip').isHidden());
  await page.locator('#ss-help-tooltip').evaluate(tooltip => {
    // A new Gameface tooltip can have no measured size until its next frame.
    // Count production reads, then restore the real method before Playwright
    // checks actual visibility (which also requires a nonempty measured box).
    tooltip.__grzOriginalBounds=tooltip.getBoundingClientRect;
    tooltip.__grzBoundsReads=0;
    tooltip.getBoundingClientRect=function () {
      this.__grzBoundsReads++;
      return {left:0,right:0,top:0,bottom:0,width:0,height:0};
    };
  });
  await page.waitForTimeout(250);
  const tooltipAudit=await page.locator('#ss-help-tooltip').evaluate(tooltip=>{
    const audit={reads:tooltip.__grzBoundsReads,display:getComputedStyle(tooltip).display};
    tooltip.getBoundingClientRect=tooltip.__grzOriginalBounds;
    delete tooltip.__grzOriginalBounds;delete tooltip.__grzBoundsReads;
    return audit;
  });
  check('An info icon opens its own explanation 500 ms after entry despite pointer movement',
    tooltipAudit.reads===0 && tooltipAudit.display==='block' &&
    await info.getAttribute('aria-describedby')==='ss-help-tooltip' && await info.getAttribute('aria-expanded')==='true' &&
    await page.locator('#ss-help-tooltip').isVisible() &&
    await page.locator('#ss-help-tooltip').textContent().then(t=>
      brief(t)&&t.includes(results(stats)) &&
      t.includes('Average battle WN8 may differ from period WN8.')));
  const tooltipPosition=await page.locator('#ss-help-tooltip').getAttribute('style');
  await page.mouse.move(infoBox.x+9,infoBox.y+6);
  check('An open tooltip stays anchored when the cursor moves inside its icon',
    await page.locator('#ss-help-tooltip').getAttribute('style')===tooltipPosition);
  const closeCommands=await page.evaluate(()=>__grzCommands.filter(command=>command.action==='close').length);
  await page.keyboard.press('Escape');
  check('Escape dismisses info help without closing the statistics window',
    await page.locator('#ss-help-tooltip').isHidden() &&
    await page.evaluate(()=>__grzCommands.filter(command=>command.action==='close').length)===closeCommands);
  await page.locator('#ss-close').hover();
  check('Leaving the info icon hides its tooltip',await page.locator('#ss-help-tooltip').isHidden());
  await info.focus();
  check('Intentional keyboard focus provides the accessible explanation directly',
    await page.locator('#ss-help-tooltip').isVisible() &&
    await page.locator('#ss-help-tooltip').getAttribute('role')==='tooltip' &&
    await info.getAttribute('aria-label').then(t=>t.startsWith('Information:')));
  await page.locator('#ss-scroll').evaluate(node=>node.scrollTop+=30);
  await page.waitForTimeout(50);
  check('Scrolling dismisses an open info tooltip',await page.locator('#ss-help-tooltip').isHidden());
  await info.click();
  check('An intentional click opens help without an immediate native title tooltip',
    await page.locator('#ss-help-tooltip').isVisible() && await info.getAttribute('title')===null &&
    await info.locator('.ss-info-symbol').getAttribute('aria-hidden')==='true');
  await page.locator('#ss-close').focus();
  await info.hover({position:{x:3,y:5}});
  await page.waitForTimeout(200);
  await page.locator('#ss-close').hover();
  await page.waitForTimeout(600);
  check('Leaving before 500 ms cancels the pending help',await page.locator('#ss-help-tooltip').isHidden());
  await info.hover({position:{x:3,y:5}});
  await page.waitForTimeout(200);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(600);
  check('Escape also cancels pending help without closing the panel',
    await page.locator('#ss-help-tooltip').isHidden() &&
    await page.evaluate(()=>__grzCommands.filter(command=>command.action==='close').length)===closeCommands);
  await info.evaluate(button=>button.setAttribute('data-ss-help','<img src=x onerror=alert(1)>'));
  await info.focus();
  check('Tooltip content stays literal text even when it contains markup',
    await page.locator('#ss-help-tooltip').textContent()==='<img src=x onerror=alert(1)>' &&
    await page.locator('#ss-help-tooltip img').count()===0);
  await page.locator('#ss-close').focus();
  await page.evaluate(()=>{
    const audit=window.__grzHoverTimerAudit={scheduled:[],cleared:[],fired:[],
      originalSet:window.setTimeout,originalClear:window.clearTimeout};
    window.setTimeout=function(callback,delay,...args) {
      let id;
      id=audit.originalSet.call(window,function () {
        if(delay===500) audit.fired.push(id);
        callback.apply(window,args);
      },delay);
      if(delay===500) audit.scheduled.push(id);
      return id;
    };
    window.clearTimeout=function(id) {
      audit.cleared.push(id);
      return audit.originalClear.call(window,id);
    };
  });
  await info.hover({position:{x:3,y:5}});
  await page.waitForTimeout(100);
  const pendingTimer=await page.evaluate(()=>{
    const audit=window.__grzHoverTimerAudit;
    return [...audit.scheduled].reverse().find(id=>!audit.cleared.includes(id) && !audit.fired.includes(id));
  });
  check('The update scenario starts with a pending 500 ms info hover',typeof pendingTimer==='number');
  await render(payload);
  // Replacing an icon beneath a stationary pointer can legitimately generate
  // a new mouseover. Leave the replacement while checking the previous timer.
  await page.locator('#ss-close').hover();
  await page.waitForTimeout(600);
  const timerAudit=await page.evaluate(()=>{
    const audit=window.__grzHoverTimerAudit;
    window.setTimeout=audit.originalSet;window.clearTimeout=audit.originalClear;
    delete window.__grzHoverTimerAudit;
    return {scheduled:audit.scheduled,cleared:audit.cleared,fired:audit.fired};
  });
  check('Updating data clears the previous hover timer without a ghost popup '+JSON.stringify({pendingTimer,...timerAudit}),
    timerAudit.cleared.includes(pendingTimer) && !timerAudit.fired.includes(pendingTimer) &&
    await page.locator('#ss-help-tooltip').isHidden());
  for(const [language,messages] of Object.entries(catalog)) {
    payload.localization={language,messages};await render(payload);
    check('Coverage help follows the selected language '+language,
      await page.locator('#ss-summary .ss-summary-main .ss-info-button').getAttribute('data-ss-help').then(t=>brief(t)&&t.includes(results(stats,messages))&&t.includes(messages['help.credits.incomplete_brief'])) &&
      await page.locator('#ss-summary .ss-performance .ss-info-button').getAttribute('aria-label').then(t=>t.startsWith(messages['help.info']+':')));
  }
  const complete=copy(),completeStats=complete.scopes.launch.summary;
  completeStats.currencies.credits.income_base_count=completeStats.observed_battles;
  completeStats.currencies.credits.net_base_count=completeStats.observed_battles;
  completeStats.credits_income_base.count=completeStats.observed_battles;
  completeStats.credits_net_base.count=completeStats.observed_battles;
  await render(complete);
  check('Complete data removes the temporary coverage explanation',
    await page.locator('#ss-summary .ss-summary-main .ss-info-button').count()===0);
  check('Cleared notices remove the notice count from the footer',await page.locator('#ss-status').textContent().then(t=>!t.includes('Data notices:')));
  payload=copy();
  const vehicle=payload.scopes.launch.vehicles[0], partial=vehicle.stats;
  vehicle.name='Leox';
  partial.observed_battles=4;partial.battles=3;partial.wn8_count=3;
  partial.xp_base.count=3;partial.xp_received.count=3;partial.battle_wn8.count=3;partial.free_xp.count=3;
  for(const currency of ['credits','bonds']) for(const field of ['income','costs','net']) partial.currencies[currency][field+'_count']=3;
  partial.currencies.credits.income_base_count=partial.currencies.credits.net_base_count=3;
  // Non-rendered zero gold must not prevent the visible rows sharing coverage.
  partial.currencies.gold={income:0,costs:0,net:0,income_count:1,costs_count:1,net_count:1};
  await render(payload);
  check('A pending result keeps the generic coverage badge and complete base-credit explanation',await page.locator('#ss-groups .ss-group').first().evaluate((group,expectedHelp)=>{
    const heading=group.querySelector('.ss-group-heading'), note=heading.querySelector('.ss-group-coverage');
    const title=heading.querySelector('.ss-group-title').getBoundingClientRect();
    const free=group.querySelector('.ss-free-xp'),freeBox=free.getBoundingClientRect();
    return note && note.textContent==='3/4' && group.querySelectorAll('.ss-group-coverage').length===1 &&
      group.querySelectorAll('.ss-cell-coverage,.ss-count-coverage,.ss-wn8-coverage').length===0 &&
      group.querySelector('.ss-group-count .ss-kpi-value').textContent==='4' &&
      group.querySelector('.ss-group-count .ss-kpi-value').children.length===0 &&
      group.querySelectorAll('.ss-info-button').length===1 &&
      heading.querySelector('.ss-info-button').getAttribute('data-ss-help')===expectedHelp &&
      free.getAttribute('aria-label')==='Free XP: Data available for 3 of 4 recorded battles.' && !free.textContent.includes('/') &&
      note.getBoundingClientRect().left>=title.left && freeBox.bottom<=group.querySelector('.ss-details').getBoundingClientRect().top+1;
  },[results(partial),catalog.en['explain.wn8'],catalog.en['help.credits.base_received']].join('\n')));
  // The extrema row includes a 2px inset on each edge. Its controls and the
  // credit amount still fit in a compact cell including the divider.
  check('Shared financial availability stays accessible without header or row ratios',await page.locator('#ss-groups .ss-group').first().locator('.ss-economy').evaluate(table=>
    table.querySelectorAll('.ss-cell-coverage').length===0 && table.querySelectorAll('.ss-money-row').length===2 &&
    table.querySelectorAll('.ss-credit-label-column [data-ss-credit-row]').length===2 &&
    Array.from(table.querySelectorAll('.ss-money-row .ss-money-value')).every(cell=>(cell.getAttribute('aria-label') || '').endsWith('Data available for 3 of 4 recorded battles.')) &&
    table.querySelector('.ss-info-button')===null &&
    Array.from(table.querySelectorAll('.ss-money-row')).every(row=>row.classList.contains('ss-credit-pair') ?
      Array.from(row.querySelectorAll('.ss-credit-income-column > .ss-money-value')).every(cell=>
        cell.getBoundingClientRect().height-(cell.querySelector('.ss-credit-inline-label')?.getBoundingClientRect().height||0)<=
          (cell.querySelector('.ss-credit-extreme-actions') ? 50 : 48)) : row.getBoundingClientRect().height<=30)));
  for(const field of ['income','costs','net']) partial.currencies.bonds[field+'_count']=2;
  await render(payload);
  check('Currencies with different availability keep independent semantic counts without visible ratios',
    await page.locator('#ss-groups .ss-group').first().locator('.ss-economy').evaluate(table=>
      table.querySelectorAll('.ss-cell-coverage').length===0 &&
      Array.from(table.querySelectorAll('.ss-money-row')).flatMap(row=>row.classList.contains('ss-credit-pair') ?
        ['base','received'].map(basis=>['credits_income_'+basis,'credits_costs','credits_net_'+basis].map(metric=>row.querySelector('[data-ss-metric="'+metric+'"]'))) :
        [Array.from(row.querySelectorAll('.ss-money-value'))]).every((cells,index)=>cells.every(cell=>
        (cell.getAttribute('aria-label') || '').endsWith('Data available for '+[3,3,2][index]+' of 4 recorded battles.')))));
  for(const field of ['income','costs','net']) partial.currencies.bonds[field+'_count']=3;
  partial.currencies.gold={income:1,costs:0,net:1,income_count:2,costs_count:2,net_count:2};
  await render(payload);
  check('Visible gold preserves its independent semantic availability without another badge',
    await page.locator('#ss-groups .ss-group').first().locator('.ss-economy').evaluate(table=>
      table.querySelectorAll('.ss-cell-coverage').length===0 && table.querySelectorAll('.ss-money-row').length===3 &&
      Array.from(table.querySelectorAll('.ss-money-row')).flatMap(row=>row.classList.contains('ss-credit-pair') ?
        ['base','received'].map(basis=>['credits_income_'+basis,'credits_costs','credits_net_'+basis].map(metric=>row.querySelector('[data-ss-metric="'+metric+'"]'))) :
        [Array.from(row.querySelectorAll('.ss-money-value'))]).every((cells,index)=>cells.every(cell=>
        (cell.getAttribute('aria-label') || '').endsWith('Data available for '+[3,3,3,2][index]+' of 4 recorded battles.')))));
  partial.currencies.gold={income:0,costs:0,net:0,income_count:1,costs_count:1,net_count:1};
  await render(payload);
  check('Shared XP and battle WN8 availability uses row ARIA while all rows stay compact',await page.locator('#ss-groups .ss-group').first().locator('.ss-performance').evaluate(table=>
    table.querySelectorAll('.ss-cell-coverage').length===0 &&
    Array.from(table.querySelectorAll('.ss-metric-row')).every(row=>
      row.getAttribute('aria-label')===row.querySelector('.ss-metric-name').textContent+' Data available for 3 of 4 recorded battles.' && row.getBoundingClientRect().height<=30)));
  for(const width of [320,744]) {
    await page.setViewportSize({width,height:820});payload.viewport.width=width;await render(payload);
    check('The single generic card badge stays visible at width '+width,await page.locator('#ss-groups .ss-group').first().locator('.ss-group-coverage').evaluate(node=>
      node.textContent==='3/4' && node.getBoundingClientRect().height>0 && node.getBoundingClientRect().width>0));
    check('Tables and Free XP never repeat the card badge at width '+width,await page.locator('#ss-groups .ss-group').first().evaluate(group=>
      group.querySelectorAll('.ss-group-coverage').length===1 && group.querySelectorAll('.ss-cell-coverage,.ss-count-coverage,.ss-wn8-coverage').length===0 &&
      !group.querySelector('.ss-details').textContent.includes('/') && !group.querySelector('.ss-free-xp').textContent.includes('/')));
  }
  partial.xp_received.count=1;partial.battle_wn8.count=2;await render(payload);
  check('Base XP, Received XP and WN8 retain independent availability only in ARIA',await page.locator('#ss-groups .ss-group').first().locator('.ss-metric-row').evaluateAll(rows=>rows.every((row,index)=>
    row.getAttribute('aria-label')===row.querySelector('.ss-metric-name').textContent+' Data available for '+[3,1,2][index]+' of 4 recorded battles.' && !row.textContent.includes('/'))));
  partial.currencies.credits.net_count=2;await render(payload);
  check('Different financial availability retains the independent count for each semantic value',await page.locator('#ss-groups .ss-group').first().locator('.ss-credit-pair').evaluate(pair=>['credits_income_received','credits_costs','credits_net_received'].map(metric=>pair.querySelector('[data-ss-metric="'+metric+'"]')).every((cell,index)=>
    (cell.getAttribute('aria-label') || '').endsWith('Data available for '+[3,3,2][index]+' of 4 recorded battles.') && !cell.textContent.includes('/'))));
  // Recovery metadata remains separate from the outcome and numeric report.
  payload=copy();payload.warnings=[];payload.account_key='recovery-fixture';
  payload.recovery={pending:3,in_flight:1,states:{unavailable:1,rejected:1,partial_report:1}};
  payload.viewport={width:1440,height:900,scale:1};payload.window_size=[860,800];
  const recoveryScope=payload.scopes.launch;
  recoveryScope.pending=3;
  Object.assign(recoveryScope.summary,{battles:2,observed_battles:4,missing_results:2,partial_results:1});
  const recoverySample=JSON.parse(JSON.stringify(recoveryScope.battles[0]));
  recoveryScope.battles=['unavailable','rejected','partial_report','complete'].map((status,index)=>{
    const item=JSON.parse(JSON.stringify(recoverySample));item.id='recovery-'+index;
    item.outcome=index<2?null:index===2?'win':'loss';
    item.recovery={report_state:['never_received','outcome_missing','partial_report','complete'][index],status,
      reason:['never_received','winner_missing','missing_xp','complete'][index],attempts:index+1,
      code:index===0?-10:null,source:'cache',last_attempt:1700000000,next_attempt:1700000300,retry_allowed:index<3};
    return item;
  });
  recoveryScope.pagination.battles={page:0,pages:1,total:4,page_size:40};
  await page.setViewportSize({width:1440,height:900});await render(payload);
  await page.locator('#ss-group-battles').click();
  check('Only incomplete reports display a compact recovery state and individual retry',
    await page.locator('.ss-recovery').count()===3&&
    await page.locator('[data-group-id="recovery-0"] .ss-recovery-status').textContent()==='Report unavailable'&&
    await page.locator('[data-group-id="recovery-1"] .ss-recovery-status').textContent()==='Report not recognized'&&
    await page.locator('[data-group-id="recovery-2"] .ss-recovery-status').textContent()==='Partial report');
  check('A known victory and an unknown outcome remain independent from report completeness',
    await page.locator('[data-group-id="recovery-2"] .ss-outcome-label').textContent()==='VICTORY'&&
    await page.locator('[data-group-id="recovery-1"] .ss-outcome-label').textContent()==='UNKNOWN RESULT');
  check('Recovery summary separates complete, known partial and unknown reports without another coverage fraction',
    await page.locator('.ss-recovery-summary').textContent()==='Complete 1 · Partial 1 · Unknown 2 · Fetching (account) 1');
  const recovering=page.locator('[data-group-id="recovery-0"]'),reason=page.locator('[data-group-id="recovery-1"] .ss-recovery-status');
  await reason.focus();
  check('Recovery help exposes the exact report reason and attempt timestamps accessibly',
    await page.locator('#ss-help-tooltip').isVisible()&&
    await page.locator('#ss-help-tooltip').textContent().then(text=>text.includes('The winning team is missing.')&&text.includes('Attempts: 2')&&text.includes('Next attempt:')&&text.includes('Server availability and retention are not guaranteed.')));
  await recovering.locator('.ss-recovery-retry').click();
  check('Individual retry dispatches exactly the visible battle and active account',await page.evaluate(()=>{
    const requests=__grzCommands.filter(command=>command.action==='retry_result');
    return requests.length===1&&requests[0].arena_id==='recovery-0'&&requests[0].account_key==='recovery-fixture';
  }));
  await page.evaluate(()=>{
    const card=document.querySelector('[data-group-id="recovery-0"]');
    window.__recoveryCard=card;window.__recoveryRetry=card.querySelector('.ss-recovery-retry');
    window.__recoveryStatus=card.querySelector('.ss-recovery-status');
    card.querySelector('.ss-more-button').click();
    window.__recoveryMore=card.querySelector('.ss-more-panel');
  });
  payload.recovery.in_flight=1;payload.generated_at+=5;
  Object.assign(recoveryScope.battles[0].recovery,{status:'in_flight',retry_allowed:false});
  await render(payload);
  check('Metadata-only polling preserves the card, focused state owner and expanded details',await page.evaluate(()=>
    __recoveryCard===document.querySelector('[data-group-id="recovery-0"]')&&
    __recoveryStatus===__recoveryCard.querySelector('.ss-recovery-status')&&
    __recoveryMore===__recoveryCard.querySelector('.ss-more-panel')&&__recoveryMore.style.display==='flex'&&
    __recoveryRetry.disabled&&__recoveryStatus.textContent==='Fetching report'));
  await page.evaluate(()=>__recoveryRetry.onclick());
  check('A queued click cannot dispatch another request while fetching',await page.evaluate(()=>__grzCommands.filter(command=>command.action==='retry_result').length===1));
  const catalogs=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/languages.json'),'utf8')).languages;
  for(const [language,messages]of Object.entries(catalogs)){
    payload.localization={language,selected:language,messages};await render(payload);
    check('Recovery states, reasons and retry labels follow the selected catalog '+language,
      await page.locator('[data-group-id="recovery-1"] .ss-recovery-status').textContent()===messages['recovery.status.rejected']&&
      await page.locator('[data-group-id="recovery-1"] .ss-recovery-status').getAttribute('data-ss-help').then(text=>text.includes(messages['recovery.reason.winner_missing']))&&
      await page.locator('[data-group-id="recovery-1"] .ss-recovery-retry').textContent()===messages['recovery.retry']);
    for(const width of [550,860]){
      payload.viewport.width=width+20;payload.window_size=[width,800];await render(payload);
      check('Recovery text and retry control fit their card '+language+'/'+width,await page.locator('.ss-recovery').evaluateAll(rows=>rows.every(row=>{
        const box=row.getBoundingClientRect();return [...row.children].every(node=>{const rect=node.getBoundingClientRect();
          return rect.width>0&&rect.height>0&&rect.left>=box.left-1&&rect.right<=box.right+1;});
      })));
    }
  }
  payload.account_key='another-account';payload.localization={language:'en',messages:{}};await render(payload);
  await page.evaluate(()=>__recoveryRetry.onclick());
  check('Retained retry handlers cannot write after account/context replacement',await page.evaluate(()=>__grzCommands.filter(command=>command.action==='retry_result').length===1));
  // Restore the regular fixture before the existing lifetime cleanup check.
  payload=copy();await render(payload);await page.locator('#ss-group-vehicles').click();
  await page.locator('#ss-close').focus();
  const cleanupIcon=page.locator('#ss-summary .ss-performance .ss-info-button');
  await cleanupIcon.hover({position:{x:3,y:5}});
  await page.waitForTimeout(100);
  await page.evaluate(()=>GRZSessionStats.destroy());
  await page.waitForTimeout(600);
  await cleanupIcon.focus();
  check('Destroy cancels pending help and removes focus listeners',
    await page.locator('#ss-help-tooltip').isHidden() && await cleanupIcon.getAttribute('aria-expanded')==='false');
  await page.close();
  reportCheck('Notice and information-icon contracts'+(failures.length ? ': '+failures.join(' | ') : ''),failures.length===0);
};
