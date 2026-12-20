/* Tonight's dinner, using two existing recipe records. Nothing here generates a recipe. */
(() => {
'use strict';
const {STAPLES,PICKS,FOOD_GROUPS,RECIPE_GROUPS,FEATURED,FORMULAS,dough,uniq,fold,key}=Muse;
const {cat,store,engine,$,$$,e,u,fmt,pad,dateKey,routes,labels,state,icon,act,ib,ext,art,fig,brand,jump,choose,pressed,opt,when,ribbon,head,empty,search,nav,footer,foodTile,foodGrid,checkedChip,groupTabs,badge,illustrativeItems,imageOf,card,cards,itemLink,sourceAnchor,lunchNote,ownedNames,stickyTray,queryString}=V;
const modes=Muse.RICE_MODES;
const foodNames={白米:'白米（生米）',白飯:'白飯（熟飯）',黑胡椒:'黑胡椒粉',白胡椒:'白胡椒粉',胡椒粉:'胡椒粉（通用）'};
const foodLabel=n=>foodNames[n]||n;
function pantryHint(n){
  const text={白米:'未煮的米。可以直接找炊飯、粥，或選擇先煮成熟飯。',白飯:'已經煮好的飯。需要冷飯的食譜會另外標出。',冷藏白飯:'可用於指定冷飯或一般白飯的料理。',冷凍白飯:'仍需解凍復熱，請依包裝及實際狀況處理。',黑胡椒:'可對應黑胡椒粉或沒指定顏色的胡椒粉。',白胡椒:'可對應白胡椒粉或沒指定顏色的胡椒粉。',胡椒粉:'沒指定種類。若知道是哪一種，改選黑胡椒粉或白胡椒粉。',白胡椒粒:'整粒白胡椒也可研磨成白胡椒粉。',黑胡椒粒:'整粒黑胡椒也可研磨成黑胡椒粉。'}[n];
  return text?`<p class="food-explain">${text}</p>`:'';
}
function riceWidget(compact=false){
  engine.refresh();
  if(!engine.owned.has('白米'))return '';
  const selected=engine.owned.has('白飯');
  const detail=selected?'已有熟飯，不另加煮飯時間。':engine.canCook?(engine.rice?
    `${engine.rice.name}另計約 ${engine.rice.range} 分鐘。冷飯料理另列。`:
    '生米不抵熟飯。炊飯、粥照常配對。'):'要先煮飯，請加選水。';
  const block=!selected&&engine.canCook?`<div class="rice-options">${[['','不先煮'],['pot','厚底鍋 +25 分'],['cooker','電子鍋 +40–45 分']].map(([k,label])=>act('riceMode',e(label),'rice-choice'+choose(store.rice===k),k,pressed(store.rice===k))).join('')}</div>`:'';
  return `<div class="rice-widget ${compact?'compact':''}">
    <div class="rice-summary">${fig('白米')}<div><b>${selected?'生米和熟飯都在':'可以先煮飯嗎？'}</b><p>${detail}</p></div>
    ${ib('aboutRice','info','查看煮飯時間的依據','','',18)}</div>${block}</div>`;
}
function riceInfo(){
  const body=`<p>要熟飯的食譜，才會多算煮飯這段時間。用生米一起煮的炊飯不重複計時。</p>
    ${Object.values(modes).map(d=>{
      const r=cat.byId.get(d.id);
      return r?`<div class="rice-guide"><h3>${d.name} · 約 ${d.range} 分鐘</h3><p>${e(r.intro)}</p>
      <div class="actions">${jump('recipe/'+d.id,'煮飯步驟 '+icon('arrow',15),'link')}${ext(r.url,'HowToCook')}</div></div>`:'';
    }).join('')}
    <p class="muted">依序煮完再做菜估算。時間篩選採區間上限，實際時間依設備與米種而異。原譜沒標時間，不會算進限時結果。</p>`;
  Dialogs.show('rice','煮飯時間怎麼算？',body);
}
function timingText(r){
  if(!r.wait)return '';
  return r.wait.replace(/^步驟 /,'其中一步 ').replace(/(\d)(小時|分鐘|天)/g,'$1 $2');
}
function extraTime(r){
  if(!r.wait)return '';
  const reason=r.sourceTime?'原站標示 '+when(r.sourceTime)+'，步驟另有等候或處理時間。未納入限時結果。':r.time?'原站的時間可能未含前置作業。':'原站未列完整時間。';
  return `<div class="duration-alert">${icon('clock',19)}<div><b>${e(timingText(r))}</b><p>${e(reason)}</p></div></div>`;
}
function prepNote(r,m=engine.match(r)){
  if(m.prep){
    const desc=r.time?'加上本菜'+(r.time<0?'原列 '+when(r.time):'約 '+when(r.time))+'，依序做'+(r.time<0?'最長估計 ':'約 ')+when(Math.abs(m.time))+'。':'原站未標這道菜的時間。';
    return `<aside class="prep-note">${fig('白米')}<div><b>先用${m.prep.name}煮飯 · 約 ${m.prep.range} 分</b><p>${desc}</p>${act('prepGuide','先看煮飯步驟 '+icon('arrow',15),'link',m.prep.id)}</div></aside>`;
  }
  if(engine.owned.has('白米')&&!engine.owned.has('白飯')&&m.need.includes('白飯'))return riceWidget();
  if(m.need.includes('冷藏白飯')&&!engine.owned.has('冷藏白飯')){
    return `<div class="prep-note">${fig('冷藏白飯')}<div><b>原譜指定冷飯</b><p>新煮的白飯不直接算入。有冷藏白飯可到冰箱加選。</p>${jump('fridge','調整食材 '+icon('arrow',14),'link')}</div></div>`;
  }
  return '';
}
function prepGuide(id){
  const r=cat.byId.get(id);
  if(!r?.steps)return;
  Dialogs.show('prep',e(r.n),`<div class="method-list prep-guide">
  <p>${e(r.items.map(it=>it[1]+' '+it[2]).join('、'))}</p>
  <ol>${r.steps.map((t,i)=>`<li><b>${pad(i+1)}</b><div>${e(t)}</div></li>`).join('')}</ol></div>
  <div class="modal-actions">${ext(r.url,'原食譜')}${act('dismiss','回到這道菜','btn green small')}</div>`);
}
function focusBar(){
  return `<div class="supper-sorts" role="group" aria-label="推薦順序">
    ${[['','晚餐靈感'],['use','多用幾樣'],['lack','少買優先'],['time','時間較短']].map(([k,n])=>act('supperSort',n,'sort-btn'+choose((state.params.sort||'')===k),k,pressed((state.params.sort||'')===k))).join('')}
  </div>`;
}
function cleanNames(list){
  return uniq(list.map(n=>store.selected.has(n)?n:[...store.selected].find(x=>cat.expanded.get(x)?.has(n))||n));
}
function getDinner(rows){
  const scored=rows.slice(0,220).map(r=>({r,m:engine.match(r)})).filter(({r,m})=>
    m.core.length>0&&!m.profile.small&&m.lacking<=5&&m.score>20&&!['甜點飲品','醬料基底','披薩'].includes(r.group)&&!(/沙拉醬|脆漿|內餡|辣椒粉|醬汁|香料包|米糕甜/.test(r.n)));
  if(scored.length<2)return [];
  const chosen=[];
  const midday=state.params.sort;
  const joined=(m,k)=>m[k];
  for(let i=0;i<Math.min(45,scored.length);i++){
    const a=scored[i];
    for(const b of scored.slice(i+1,70)){
      if(a.r.n===b.r.n||a.r.pic&&a.r.pic===b.r.pic)continue;
      const kinds=[a.m.profile.round,b.m.profile.round];
      if(new Set(kinds).size===1&&kinds[0]!=='main'||kinds.includes('extra'))continue;
      if(a.m.profile.family===b.m.profile.family)continue;
      const one=cleanNames(joined(a.m,'core')),two=cleanNames(joined(b.m,'core'));
      if(one.some(n=>two.includes(n)))continue;
      const uses=uniq([...one,...two]),missing=uniq([...a.m.missing,...b.m.missing]);
      if(missing.length>5)continue;
      if(state.params.max!==undefined&&missing.length>Number(state.params.max))continue;
      const target=uses.filter(n=>store.first.has(n));
      const time=a.r.time&&b.r.time?Math.abs(a.r.time)+Math.abs(b.r.time)+Math.max(a.m.prep?.extra||0,b.m.prep?.extra||0):0;
      if(state.params.minutes&&(!time||time>Number(state.params.minutes)))continue;
      let value=a.m.score+b.m.score+uses.length*135+target.length*190
        -missing.length*(midday==='lack'?450:135)-((one.length+two.length-uses.length)*120)
        +(kinds.includes('meal')?105:0)+(kinds.includes('main')?100:0)+(kinds.includes('soup')?110:0)
        +(a.r.steps&&b.r.steps?100:0)+(a.r.pic&&b.r.pic?24:0);
      if(midday==='time')value-=time?time*3:500;
      if(midday==='use')value+=uses.length*190;
      chosen.push({a:a.r,b:b.r,uses,missing,time,value,target});
    }
  }
  const combinations=chosen.sort((a,b)=>b.value-a.value);
  const out=[],used=new Set();
  for(const trial of combinations){
    if(used.has(trial.a.n)||used.has(trial.b.n))continue;
    out.push(trial);used.add(trial.a.n);used.add(trial.b.n);
    if(out.length>=12)break;
  }
  if(out.length===1&&combinations.length>1)out.push(...combinations.slice(1,6));
  return out;
}
function dinnerHTML(){
  const list=state.dinners||[];
  const dinner=list[(state.dinnerPos||0)%list.length];
  if(!dinner)return '';
  const {a,b,uses,missing,time}=dinner;
  const link=r=>jump('recipe/'+u(r.id),e(r.n));
  const joined=`${link(a)}<i>＋</i>${link(b)}`;
  const subtitle=`<span class="eyebrow">Tonight’s table</span>${time?`<span class="dinner-time">${icon('clock',15)} 依序做約 ${time} 分內</span>`:''}`;
  return `<section class="dinner">
    <div class="dinner-art">${[a,b].map(r=>jump('recipe/'+u(r.id),imageOf(r),'mini-plate',`aria-label="${e(r.n)}"`)).join('')}</div>
    <div class="dinner-copy"><div class="dinner-kicker">${subtitle}</div><h2>${joined}</h2>
    <p>用上 ${e(uses.slice(0,5).map(foodLabel).join('、'))}${uses.length>5?'等 '+uses.length+' 項':''}。${missing.length?`再備 ${e(missing.slice(0,3).join('、'))}${missing.length>3?'等 '+missing.length+' 項':''}。`:'食材都在冰箱裡。'}</p>
    <div class="actions">${act('dinnerOpen','看這一桌 '+icon('arrow',16),'btn green small')}${list.length>1?act('dinnerNext',icon('shuffle',17)+'換一桌','text-btn'):''}</div></div>
  </section>`;
}
function suggestions(rows){
  state.dinners=[];state.dinnerPos=0;
  if(state.page!=='recipes'||!state.params.match||state.params.q||state.params.group||state.params.must||store.selected.size<2)return '';
  state.dinners=getDinner(rows);
  return `<div id="tonight">${dinnerHTML()}</div>`;
}
function currentDinner(){return state.dinners?.[state.dinnerPos%state.dinners.length]}
function dinnerOpen(){
  const d=currentDinner();if(!d)return;
  const rows=[d.a,d.b];
  const missing=d.missing;
  const content=`<div class="dinner-preview">${rows.map(r=>{
    const m=engine.match(r);
    return jump('recipe/'+u(r.id),`<div class="thumb">${imageOf(r)}</div><div><b>${e(r.n)}</b><p>${e(cat.names[r.source])} · ${when(m.time)||'時間未標'}</p><small>${m.lacking?'缺 '+e(m.missing.join('、')):'食材齊了'}</small></div>${icon('chevron',18)}`,'dinner-row');
  }).join('')}</div>
  <div class="dinner-summary"><b>一起用上 ${d.uses.length} 種食材</b><p>${e(d.uses.join('、'))}</p>
    <b>${missing.length?`採買 ${missing.length} 項`:'不用另外補食材'}</b>
    <p>${missing.length?e(missing.join('、')):'請再核對兩份食譜的用量。'}</p>${missing.length?'<p>已合併相同品項，請核對兩份用量。</p>':''}
  </div>
  <div class="dinner-buttons">${act('dinnerPlan',icon('calendar',17)+'排到今天','btn green')}${missing.length?act('dinnerShop',icon('basket',17)+'缺料放清單','btn subtle'):''}</div>`;
  Dialogs.show('dinner','今晚這樣配',content);
}
function opportunities(rows){
  if(state.page!=='recipes'||!state.params.match||state.params.q||state.params.group||state.params.max==='0')return '';
  const ideas=engine.missingOpportunity(rows);
  if(!ideas.length)return '';
  return `<div class="opportunity"><b>多買一樣</b><div class="chips">${ideas.map(([n,k])=>act('opportunity',`${fig(n)}${e(foodLabel(n))}<small>＋${k} 道</small>`,'chip',n)).join('')}</div></div>`;
}
function opportunity(n){
  const options=state.matches.filter(r=>{
    const m=engine.match(r);
    return m.lacking===1&&m.missing[0]===n&&m.core.length&&!m.profile.small&&!m.check.length;
  });
  Dialogs.show('opportunity','只差'+e(foodLabel(n)),`<p>再備這一樣，以下 ${options.length} 份食譜的材料種類就齊了。</p>
    <div class="modal-results">${options.map(r=>jump('recipe/'+u(r.id),`<div class="thumb">${imageOf(r)}</div><span>${e(r.n)}<small>${e(cat.names[r.source])}</small></span>${icon('arrow',17)}`,'result-row')).join('')}</div>
    <div class="modal-actions">${act('putOpportunity',icon('basket',17)+'加入採買清單','btn green',n)}</div>`);
}
window.Ideas={timingText,extraTime,foodLabel,pantryHint,riceWidget,riceInfo,prepNote,prepGuide,focusBar,cleanNames,getDinner,dinnerHTML,suggestions,currentDinner,dinnerOpen,opportunities,opportunity};
})();
