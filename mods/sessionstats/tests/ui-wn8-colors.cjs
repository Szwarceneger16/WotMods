/* WN8 keeps its palette; black figures get a readable backing inside the cell. */
const assert=require('assert'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,'ui',name),'utf8').replace(/\r\n/g,'\n');
const bands=[[0,'#000000'],[300,'#cd3333'],[600,'#d77900'],[900,'#d7b600'],[1250,'#6d9521'],
  [1600,'#4c762e'],[1900,'#4a92b7'],[2350,'#83579d'],[2900,'#5a3175']];
function isUnoutlinedBlackInk(shadow){return String(shadow)==='none';}

function sourceFunction(source,name){const start=source.indexOf('    function '+name+'('),line=source.indexOf('\n',start);
  const end=source.slice(start,line).endsWith('}')?line:source.indexOf('\n    }\n',start)+7;
  assert(start>=0&&end>start,'Exercise actual shipped '+name);return source.slice(start,end);}
function assertWN8Source(){
  class Node{constructor(tag,cls,text){this.tagName=tag;this.className=cls||'';this.textContent=text;this.children=[];this.style={};this.attributes={};this.ownerDocument={createElement:tag=>new Node(tag)};}
    appendChild(child){child.parentNode=this;this.children.push(child);return child;}
    removeChild(child){this.children.splice(this.children.indexOf(child),1);child.parentNode=null;return child;}
    querySelector(selector){return this.children.find(child=>child.className.split(/\s+/).includes(selector.slice(1)))||null;}
    setAttribute(key,value){this.attributes[key]=String(value);}removeAttribute(key){delete this.attributes[key];}}
  let panel;
  for(const file of ['wn8.js','postbattle.js']){
    const context={window:{}};vm.createContext(context);
    if(file==='wn8.js'){
      vm.runInContext(read(file),context);
      const shared=context.window.GRZSessionStatsWN8;
      Object.assign(context,{wn8Color:shared.color,paintWN8:shared.paintValue,paintWN8Caption:shared.paintCaption});
    }else{
      vm.runInContext(['wn8Color','paintWN8Ink','paintWN8','paintWN8Caption']
        .map(name=>sourceFunction(read(file),name)).join('\n'),context);
    }
    for(let index=0;index<bands.length;index++){
      const [minimum,color]=bands[index];assert.strictEqual(context.wn8Color(minimum),color,file+' lower boundary '+minimum);
      if(index)assert.strictEqual(context.wn8Color(minimum-1),bands[index-1][1],file+' previous band '+minimum);
      const node=new Node('span');context.paintWN8(node,minimum);assert.strictEqual(node.style.color,color);
      if(color==='#000000')assert(isUnoutlinedBlackInk(node.style.textShadow),file+' leaves black ink unoutlined on its muted backing');
      else assert.strictEqual(node.style.textShadow,'0 0 0.7rem rgba(212,204,176,0.35)',file+' keeps colored rating halos unchanged');
      assert.strictEqual(node.attributes['data-wn8-value'],String(minimum));
      assert(!Object.keys(node.style).some(key=>/background|border|padding|width|height/i.test(key)),'Rating paint cannot change fill or geometry');
      const ink=node.querySelector('.ss-wn8-low-ink');
      assert.strictEqual(Boolean(ink),color==='#000000',file+' only black figures have a backing');
      if(ink){assert.strictEqual(ink.style.backgroundColor,'rgba(180,192,166,0.65)');assert.strictEqual(ink.style.fontWeight,'bold');assert.strictEqual(ink.style.boxShadow,'none');}
      const caption=new Node('span');context.paintWN8(caption,0);context.paintWN8Caption(caption,minimum);
      assert.strictEqual(caption.style.color,color==='#000000'?'':color,file+' black captions use their configured label color');
      assert.strictEqual(caption.style.textShadow,'none',file+' captions never inherit a numeric halo');
      assert.strictEqual(caption.attributes['data-wn8-caption-value'],String(minimum));
      assert.strictEqual(caption.attributes['data-wn8-value'],undefined,'A caption is not a rating figure');
      assert.strictEqual(caption.querySelector('.ss-wn8-low-ink'),null,'Captions never retain figure backing');
      context.paintWN8Caption(caption,null);assert.strictEqual(caption.style.color,'');assert.strictEqual(caption.style.textShadow,'none');
      assert.strictEqual(caption.attributes['data-wn8-caption-value'],undefined,'Unknown captions retire an earlier rating color');
      context.paintWN8(node,null);assert.strictEqual(node.style.color,'');assert.strictEqual(node.style.textShadow,'');
      assert.strictEqual(node.attributes['data-wn8-value'],undefined,'Unavailable results retire a previous rating color');
      assert.strictEqual(node.querySelector('.ss-wn8-low-ink'),null,'Unavailable results retire a previous backing');
    }
    for(const value of [null,undefined,NaN,Infinity,-1,true,'1600'])assert.strictEqual(context.wn8Color(value),null,file+' rejects nonratings');
    assert.strictEqual(context.wn8Color(299.49),'#000000');assert.strictEqual(context.wn8Color(299.5),'#cd3333','Color follows the rounded displayed WN8');
    const correction=new Node('span');
    for(const value of [0,245,299.49]){context.paintWN8(correction,value);assert(isUnoutlinedBlackInk(correction.style.textShadow),file+' keeps small black values unoutlined including '+value);}
    assert.strictEqual(correction.children.length,1,file+' repeated black paint reuses one ink backing');
    context.paintWN8(correction,299.5);assert.strictEqual(correction.style.textShadow,'0 0 0.7rem rgba(212,204,176,0.35)',file+' restores the colored halo at the displayed red boundary');
    assert.strictEqual(correction.children.length,0,file+' the red band retires black-only backing');
    context.paintWN8(correction,0);context.paintWN8(correction,null);assert.strictEqual(correction.style.textShadow,'',file+' clears black-only paint for unknown results');
    assert.strictEqual(context.wn8Color(2899.5),'#5a3175');
    if(file==='wn8.js')panel=context;
  }
  const wrapped=new Node('div','','0');panel.paintWN8(wrapped,0);
  const originalInk=wrapped.querySelector('.ss-wn8-low-ink'),paint=new Node('span','ss-extreme-number','0'),action=new Node('button','ss-metric-battle-link','');
  wrapped.removeChild(originalInk);paint.appendChild(originalInk);wrapped.appendChild(paint);wrapped.appendChild(action);
  for(const value of [299.5,null,0,245,1600]){
    panel.paintWN8(wrapped,value);
    assert.strictEqual(wrapped.children.length,2,'Rating corrections retain the separate paint block and source action');
    assert.strictEqual(wrapped.children[0],paint);assert.strictEqual(wrapped.children[1],action);
    assert.strictEqual(action.parentNode,wrapped);assert.strictEqual(action.textContent,'');
    assert.strictEqual(Boolean(paint.querySelector('.ss-wn8-low-ink')),typeof value==='number'&&Math.round(value)<300,
      'Corrections update only the nested native paint block at '+value);
  }
  Object.assign(panel,{append:(parent,child)=>parent.appendChild(child),element:(tag,cls,text)=>new Node(tag,cls,text),
    integer:value=>String(Math.round(value)),number:String,coverage:()=>null,explainCoverage(){}});
  vm.runInContext(['headlineStat','measureRow','battleMeasure','paintWN8Card'].map(name=>sourceFunction(read('session_stats.js'),name)).join('\n'),panel);
  const parent=new Node('div'),headline=panel.headlineStat(parent,'WN8','1 550',true,true,1550);
  assert(headline.children.every(node=>node.style.color==='#6d9521'),'The WN8 headline label and value share the rating color');
  panel.measureRow(parent,'WN8',{count:3,min:250,avg:1600,max:3000},true,3,false);
  const row=parent.children[1],label=row.children[0].children[0];
  assert.strictEqual(label.style.color,undefined,'A shared Min/Avg/Max WN8 label retains its neutral configured color');
  assert.strictEqual(label.attributes['data-wn8-value'],undefined,'A distribution label cannot imply one of its several rating values');
  assert.deepStrictEqual(row.children.slice(1).map(node=>node.style.color),['#000000','#4c762e','#5a3175'],'Min/Avg/Max retain their individual rating colors');
  panel.battleMeasure(parent,'WN8',2380,true);assert(parent.children[2].children.every(node=>node.style.color==='#83579d'));
  panel.battleMeasure(parent,'Base XP',2380,false);assert(parent.children[3].children.every(node=>node.style.color===undefined),'Other statistics retain their configured text colors');
  const card=new Node('div','ss-group'),frame=panel.paintWN8Card(card,1600);
  assert.strictEqual(card.children.length,1);assert.strictEqual(frame,'rgba(76,118,46,0.62)');
  assert.strictEqual(card.children[0].style.borderColor,frame);
  assert.strictEqual(card.children[0].attributes['aria-hidden'],'true');assert.deepStrictEqual(card.style,{},'Rating border cannot mutate card dimensions or padding');
  panel.paintWN8Card(card,0);assert.strictEqual(card.children.length,1,'Rating corrections reuse one owned border');
  assert.strictEqual(card.children[0].style.borderColor,'rgba(0,0,0,0.62)','Zero retains its own rating tint');
  assert.strictEqual(panel.paintWN8Card(card,null),null);
  assert.strictEqual(card.children.length,0);assert.strictEqual(card.attributes['data-wn8-border-value'],undefined,'Unknown ratings retire a stale card border');
}
async function sourceArrowAppearance(page){
  return page.locator('#ss-groups [data-ss-metric="battle_wn8"] .ss-extreme-cell').evaluateAll(cells=>cells.length>0&&cells.every(cell=>{
    const button=cell.querySelector('.ss-metric-battle-link'),cue=cell.querySelector('.ss-extreme-link-cue');
    if(!button||!cue)return false;
    const frameless=node=>{const style=getComputedStyle(node);return parseFloat(style.borderWidth)===0&&style.outlineStyle==='none'&&style.boxShadow==='none';};
    const cellStyle=getComputedStyle(cell),buttonStyle=getComputedStyle(button),arrow=getComputedStyle(cue),
      glyph=cue.querySelector('.ss-extreme-link-arrow'),shaft=getComputedStyle(glyph,':before'),head=getComputedStyle(glyph,':after');
    return frameless(cell)&&frameless(button)&&frameless(cue)&&parseFloat(arrow.borderRadius)>0&&
      cellStyle.backgroundColor==='rgba(0, 0, 0, 0)'&&buttonStyle.backgroundColor==='rgba(0, 0, 0, 0)'&&buttonStyle.backgroundImage==='none'&&
      ['rgb(48, 55, 38)','rgb(80, 88, 59)'].includes(arrow.backgroundColor)&&
      shaft.backgroundColor==='rgb(196, 199, 172)'&&head.borderTopColor==='rgb(196, 199, 172)'&&
      head.borderRightColor==='rgb(196, 199, 172)';
  }));
}
async function blackFigureAppearance(page){
  return page.locator('[data-wn8-value]').evaluateAll(nodes=>{
    const black=nodes.filter(node=>Number(node.dataset.wn8Value)<300);
    return black.length>0&&black.every(node=>{
      const ink=node.querySelector('.ss-wn8-low-ink');
      if(!ink)return false;
      const figure=getComputedStyle(node),paint=getComputedStyle(ink);
      return figure.color==='rgb(0, 0, 0)'&&figure.textShadow==='none'&&paint.textShadow==='none'&&
        paint.boxShadow==='none'&&Number(paint.fontWeight)>=700&&
        paint.backgroundColor==='rgba(180, 192, 166, 0.65)';
    });
  });
}
const frames=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
module.exports=async({browser,nativeHost,check})=>{
  assertWN8Source();check('Actual-source WN8 palette boundaries, rounding, unknown states and label/value rendering pass',true);
  const page=await nativeHost(browser,{initialViewport:{width:2200,height:1300},viewport:{width:2200,height:1300,scale:1}});
  try{
    await page.evaluate(bands=>{const payload=JSON.parse(model.payload),scope=payload.scopes.launch;
      payload.window_size=[1800,1100];scope.summary.wn8=2450;
      scope.summary.battle_wn8={count:3,min:299.4,avg:899.5,max:2899.5,sum:4098.4};
      for(const group of ['vehicles','maps','tiers','battles'])for(const item of scope[group]){
        item.stats.wn8=1599.5;item.stats.wn8_count=1;
        item.stats.battle_wn8={count:3,min:299.4,avg:899.5,max:2899.5,sum:4098.4};
        if(group!=='battles'){
          // The selected figure comes from this series. The stale scalar is
          // deliberately yellow so it cannot supply the expected purple ink.
          item.stats.battles=item.stats.observed_battles=item.stats.wn8_count=6;
          item.stats.battle_wn8={count:6,min:299.4,avg:2450,max:2899.5,sum:14700};
          item.extrema_battles=item.extrema_battles||{};item.extrema_battles.battle_wn8={};
          for(const statistic of ['min','max'])item.extrema_battles.battle_wn8[statistic]={
            id:'synthetic-wn8-source-'+group+'-'+item.id+'-'+statistic,
            name:'Synthetic rating source',map:'Synthetic map',started_at:1700000000,
            metric:'battle_wn8',statistic,value:item.stats.battle_wn8[statistic]};
        }
        item.sort_value=899.5;
        if(group==='maps'||group==='vehicles')item.battle_list={page:0,pages:1,total:bands.length,page_size:10,
          items:bands.map(([value],index)=>({id:'synthetic-color-history-'+index,name:'Synthetic tank '+index,map:'Synthetic map',
            started_at:1700000000-index,wn8:value===0?261:value,outcome:'win'}))};
      }
      scope.ordering=scope.ordering||{};
      for(const group of ['vehicles','maps','tiers'])scope.ordering[group]={metric:'battle_wn8',statistic:'avg',direction:'desc',chronology:'newest'};
      model.payload=JSON.stringify(payload);__grzEvents['viewEnv.onDataChanged']();
    },bands);
    for(const group of ['vehicles','maps','tiers','battles']){
      await page.locator('#ss-group-'+group).click();await frames(page);
      if(group==='vehicles'||group==='maps'){await page.locator('.ss-map-more-button').first().click();await frames(page);}
      const audit=await page.evaluate(()=>[...document.querySelectorAll('[data-wn8-value]')].map(node=>{
        const css=getComputedStyle(node);return {value:Number(node.dataset.wn8Value),color:css.color,background:css.backgroundColor,halo:css.textShadow,
          tag:node.className,styleBackground:node.style.background};}));
      const rgb={0:'rgb(0, 0, 0)',261:'rgb(0, 0, 0)',300:'rgb(205, 51, 51)',600:'rgb(215, 121, 0)',900:'rgb(215, 182, 0)',
        1250:'rgb(109, 149, 33)',1600:'rgb(76, 118, 46)',1900:'rgb(74, 146, 183)',2350:'rgb(131, 87, 157)',
        2450:'rgb(131, 87, 157)',299:'rgb(0, 0, 0)',2900:'rgb(90, 49, 117)'};
      check('Single-value WN8 labels, headlines and distribution values use exact text-only colors in '+group+': '+JSON.stringify(audit),
        audit.length>3&&audit.every(item=>rgb[item.value]===item.color&&item.styleBackground===''&&
          (item.value<300?isUnoutlinedBlackInk(item.halo):item.halo.includes('0.35'))));
      check('All WN8 captions, including coverage and nested histories, remain free of numeric halos in '+group,
        await page.locator('[data-wn8-caption-value]').evaluateAll(nodes=>nodes.length>0&&nodes.every(node=>{
          const css=getComputedStyle(node),black=Number(node.getAttribute('data-wn8-caption-value'))<300;
          return css.textShadow==='none'&&!node.hasAttribute('data-wn8-value')&&
            (!black||(node.style.color===''&&css.color!=='rgb(0, 0, 0)'));
        })));
      check('Shared distribution WN8 labels retain neutral configured paint in '+group,await page.locator('.ss-performance .ss-metric-row:last-child .ss-metric-name .ss-cell-value').evaluateAll(nodes=>
        nodes.length>0 && nodes.every(node=>!node.hasAttribute('data-wn8-value') && node.style.color==='' && node.style.textShadow==='')));
      check('Black WN8 has no text halo and keeps its original text bounds in '+group,await page.locator('[data-wn8-value="299"]').first().evaluate(node=>{
        const before=node.getBoundingClientRect(),shadow=node.style.textShadow;node.style.textShadow='none';
        const after=node.getBoundingClientRect();node.style.textShadow=shadow;
        return shadow==='none'&&before.width===after.width&&before.height===after.height;
      }));
      check('The visible WN8 label carries the same color as its headline value in '+group,
        await page.locator('.ss-headline .ss-kpi').last().evaluate(node=>getComputedStyle(node.children[0]).color===getComputedStyle(node.children[1]).color));
      check('Black WN8 digits have a high-contrast backing without changing their cell bounds in '+group,
        await page.locator('[data-wn8-value]').evaluateAll(nodes=>nodes.filter(node=>Number(node.dataset.wn8Value)<300).every(node=>{
          const ink=node.querySelector('.ss-wn8-low-ink');if(!ink)return false;
          const css=getComputedStyle(ink),before=node.getBoundingClientRect();
          const background=ink.style.backgroundColor,shadow=ink.style.boxShadow;
          ink.style.backgroundColor='transparent';ink.style.boxShadow='none';const after=node.getBoundingClientRect();
          ink.style.backgroundColor=background;ink.style.boxShadow=shadow;
          return css.color==='rgb(0, 0, 0)'&&css.textShadow==='none'&&shadow==='none'&&background==='rgba(180, 192, 166, 0.65)'&&Number(css.fontWeight)>=700&&
            ink.textContent===node.textContent&&before.width===after.width&&before.height===after.height;
        })));
      check('Black WN8 uses a muted translucent gray-green with readable contrast even over black in '+group,
        await page.locator('.ss-wn8-low-ink').evaluateAll(nodes=>nodes.length>0&&nodes.every(node=>{
          const values=getComputedStyle(node).backgroundColor.match(/[\d.]+/g).map(Number),alpha=values.length===4?values[3]:1;
          const linear=values.slice(0,3).map(channel=>{const value=channel*alpha/255;return value<=0.04045?value/12.92:Math.pow((value+0.055)/1.055,2.4);});
          const contrast=(0.2126*linear[0]+0.7152*linear[1]+0.0722*linear[2]+0.05)/0.05;
          return alpha<=0.7&&values[1]>values[0]&&values[0]>values[2]&&values[1]-values[2]<=32&&contrast>=4.5;
        })));
      check('Black WN8 uses only bold ink and its flat muted backing in '+group,await blackFigureAppearance(page));
      if(group==='vehicles'){
        const obsolete=await page.addStyleTag({content:'.ss-wn8-low-ink { text-shadow:0.4px 0 #e0d8bf !important; }'});
        check('The black WN8 appearance guard rejects a reintroduced light text outline',!await blackFigureAppearance(page));
        await obsolete.evaluate(node=>node.remove());
        check('Removing the old text outline restores plain bold black WN8',await blackFigureAppearance(page));
      }
      if(group==='vehicles'||group==='maps')check('Every nested history rating retains its own palette in '+group,
        await page.locator('.ss-map-battles').first().locator('.ss-map-battle-wn8-value[data-wn8-value]').count()===bands.length);
      if(group!=='battles')check('Purple WN8 keeps the olive sorting fill and uses the card border color in '+group,
        await page.locator('.ss-group-wn8-kpi.ss-sort-active-value').first().evaluate(node=>{
          const css=getComputedStyle(node),figure=node.querySelector('.ss-kpi-value');
          return css.backgroundColor==='rgb(37, 42, 35)'&&css.boxShadow.includes('rgba(131, 87, 157, 0.62)')&&
            getComputedStyle(figure).color==='rgb(131, 87, 157)';
        }));
      if(group!=='battles'){
        check('Clickable WN8 extrema keep neutral rounded arrow cues without cell frames in '+group,await sourceArrowAppearance(page));
        check('The selected WN8 average retains its neutral sorting fill without becoming a source action in '+group,
          await page.locator('#ss-groups [data-ss-metric="battle_wn8"] > .ss-sort-active-value').first().evaluate(cell=>{
            const style=getComputedStyle(cell);return !cell.querySelector('.ss-metric-battle-link')&&
              style.color==='rgb(131, 87, 157)'&&style.backgroundColor==='rgb(37, 42, 35)'&&style.boxShadow.includes('rgba(131, 87, 157, 0.62)');
          }));
        if(group==='vehicles'){
          const obsolete=await page.addStyleTag({content:'.ss-extreme-cell { outline:1px solid #e7a23b !important; }'});
          check('The WN8 source appearance guard rejects a reintroduced whole-cell outline',!await sourceArrowAppearance(page));
          await obsolete.evaluate(node=>node.remove());
          check('Removing the obsolete outline restores WN8 source appearance',await sourceArrowAppearance(page));
        }
      }
      if(group==='vehicles')console.log('GRZ_BLACK_WN8_QA_V1 '+(await page.locator('.ss-map-battles').first().screenshot({type:'png'})).toString('base64'));
      const borders=await page.locator('.ss-group').first().evaluate(card=>{
        const border=card.querySelector('.ss-wn8-card-border'),rect=card.getBoundingClientRect();
        const original={width:rect.width,height:rect.height,color:getComputedStyle(border).borderColor,
          position:getComputedStyle(border).position,pointer:getComputedStyle(border).pointerEvents};
        card.classList.add('ss-battle-target');const selected={rect:card.getBoundingClientRect().toJSON(),visibility:getComputedStyle(border).visibility,color:getComputedStyle(card).borderColor};
        card.classList.remove('ss-battle-target');const restored={rect:card.getBoundingClientRect().toJSON(),visibility:getComputedStyle(border).visibility,color:getComputedStyle(border).borderColor};
        return {original,selected,restored};
      });
      const borderColor=group==='battles'?'rgba(76, 118, 46, 0.62)':'rgba(131, 87, 157, 0.62)';
      check('The stronger WN8 border follows the displayed headline and yields to selection without moving '+group+': '+JSON.stringify(borders),
        borders.original.position==='absolute'&&borders.original.pointer==='none'&&borders.original.color===borderColor&&
        borders.selected.visibility==='hidden'&&borders.restored.visibility==='visible'&&borders.restored.color===borders.original.color&&
        borders.selected.color!==borders.original.color&&[borders.selected.rect,borders.restored.rect].every(rect=>rect.width===borders.original.width&&rect.height===borders.original.height));
    }
    await page.evaluate(()=>{
      const payload=JSON.parse(model.payload),scope=payload.scopes.launch;
      scope.summary.wn8=0;scope.summary.wn8_count=1;scope.summary.observed_battles=scope.summary.battles+1;
      for(const group of ['vehicles','maps','tiers','battles']){
        scope.ordering[group]={metric:'off',statistic:'avg',direction:'desc',chronology:'newest'};
        for(const item of scope[group]){item.stats.wn8=0;item.stats.wn8_count=1;item.stats.observed_battles=item.stats.battles+1;}
      }
      model.payload=JSON.stringify(payload);__grzEvents['viewEnv.onDataChanged']();
    });
    await page.addStyleTag({content:'.ss-kpi-label,.ss-battle-label,.ss-map-battle-wn8-label { color:#aabbcc; }'});
    for(const group of ['vehicles','maps','tiers','battles']){
      await page.locator('#ss-group-'+group).click();await frames(page);
      check('Black WN8 keeps readable unoutlined captions in the summary and '+group,await page.evaluate(()=>{
        const captions=[...document.querySelectorAll('[data-wn8-caption-value="0"]')];
        return captions.length>1&&captions.every(node=>node.style.color===''&&getComputedStyle(node).color!=='rgb(0, 0, 0)'&&
          getComputedStyle(node).textShadow==='none');
      }));
      check('Black WN8 numeric figures stay bold black without a text outline in '+group,
        await page.locator('[data-wn8-value="0"]').evaluateAll(nodes=>nodes.length>1&&nodes.every(node=>
          node.style.color==='rgb(0, 0, 0)'&&node.style.textShadow==='none'&&getComputedStyle(node.querySelector('.ss-wn8-low-ink')).fontWeight==='700')));
      check('Black WN8 captions honor the interface label color in '+group,
        await page.locator('.ss-kpi-label[data-wn8-caption-value="0"],.ss-battle-label[data-wn8-caption-value="0"],.ss-map-battle-wn8-label[data-wn8-caption-value="0"]').evaluateAll(nodes=>
          nodes.length>0&&nodes.every(node=>getComputedStyle(node).color==='rgb(170, 187, 204)')));
    }
    const ratings=[1229,1507,null,0];
    const expected=['rgba(215, 182, 0, 0.62)','rgba(109, 149, 33, 0.62)',
      'rgb(48, 55, 34)','rgba(0, 0, 0, 0.62)'];
    for(const width of [625,1350]){
      await page.evaluate(({width,ratings})=>{
        const payload=JSON.parse(model.payload),scope=payload.scopes.launch;
        const source=scope.vehicles[0];
        payload.account_key='synthetic-sort-border-'+width;
        payload.window_size=[width,900];
        scope.vehicles=ratings.map((rating,index)=>{
          const vehicle=JSON.parse(JSON.stringify(source));
          vehicle.id='sort-border-'+index;
          vehicle.stats.wn8=rating;
          vehicle.stats.wn8_count=rating===null?0:1;
          return vehicle;
        });
        scope.ordering.vehicles={metric:'win_rate',statistic:'avg',direction:'desc',chronology:'newest'};
        model.payload=JSON.stringify(payload);__grzEvents['viewEnv.onDataChanged']();
      },{width,ratings});
      await page.locator('#ss-group-vehicles').click();await frames(page);
      const framesMatch=await page.locator('#ss-groups .ss-group-rate.ss-sort-active-value').evaluateAll((nodes,expected)=>
        nodes.length===expected.length&&nodes.every(node=>{
          const card=node.closest('.ss-group'),border=card.querySelector('.ss-wn8-card-border')||card;
          const index=Number(card.getAttribute('data-group-id').split('-').pop());
          const color=getComputedStyle(border).borderTopColor;
          return color===expected[index]&&getComputedStyle(node).boxShadow.includes(color);
        }),expected);
      check('Each win rate highlight follows its own card border at '+width+' px, including missing and low WN8',framesMatch);
    }
  }finally{await page.close();}
};
module.exports.assertWN8Source=assertWN8Source;
module.exports.isUnoutlinedBlackInk=isUnoutlinedBlackInk;
if(require.main===module){assertWN8Source();console.log('Actual-source text-only WN8 palette and semantic rendering regressions passed.');}
