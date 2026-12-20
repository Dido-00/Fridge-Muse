/* Browser controller. Hash navigation keeps this edition usable from a folder. */
(() => {
'use strict';
const {STAPLES,PICKS,FOOD_GROUPS,RECIPE_GROUPS,FEATURED,FORMULAS,dough,uniq,fold,key}=Muse;
const {cat,store,engine,$,$$,e,u,fmt,pad,dateKey,routes,labels,state,icon,act,ib,ext,art,fig,brand,jump,choose,pressed,opt,when,ribbon,head,empty,search,nav,footer,foodTile,foodGrid,checkedChip,groupTabs,badge,illustrativeItems,imageOf,card,cards,itemLink,sourceAnchor,lunchNote,ownedNames,stickyTray,queryString}=V;
const P=Pages,D=Dialogs;
const frame=$('#main'), flash=$('#flash');
const savePos=()=>{
  const current=history.state||{};
  try{
    history.replaceState({...current,scroll:window.scrollY,front:state.front,week:state.week,
      recipesLimit:state.recipesLimit,foodLimit:state.foodLimit,foodGroup:state.foodGroup,
      foodQuery:state.foodQuery,browseGroup:state.browseGroup,browseQuery:state.browseQuery,
      cookStep:state.cookStep,filters:state.filters},'');
  }catch{}
};
function decode(s){try{return decodeURIComponent(s||'')}catch{return ''}}
function readRoute(){
  const hash=location.hash.replace(/^#\/?/,'');
  const pos=hash.indexOf('?'),path=pos<0?hash:hash.slice(0,pos);
  const parts=path.split('/');
  state.page=parts[0]||'home';state.item=decode(parts[1]);
  const qs=new URLSearchParams(pos<0?'':hash.slice(pos+1));
  const choices={
    group:state.page==='pizza'?['經典','台式創意','甜披薩','各地風味','剩料變身','麵糰與醬']:RECIPE_GROUPS,
    method:['電鍋','氣炸鍋','微波爐','蒸','涼拌','烤箱','平底鍋'],minutes:['15','30','60'],source:Object.keys(cat.names),
    max:['0','1','2'],sort:['time','few','lack','use'],steps:['1'],match:['1']
  };
  if(state.page==='videos')Object.assign(choices,{station:Object.keys(Cinema.channels),genre:Cinema.groups,duration:['5','10'],saved:['1'],deck:Object.keys(Cinema.decks)});
  const p={};
  for(const [k,options] of Object.entries(choices))if(options.includes(qs.get(k)))p[k]=qs.get(k);
  for(const k of ['q','exclude'])if(qs.get(k))p[k]=qs.get(k).slice(0,180);
  if(!p.match||!store.selected.size){delete p.max;delete p.match;if(p.sort==='lack')delete p.sort}
  state.params=p;
}
function route(restore=false){
  if(D.modal.open)D.dismiss();
  hideToast();
  readRoute();
  const h=history.state||{};
  const v=restore?h:{};
  state.backName=h.from&&routes[h.from]?'回'+routes[h.from]:'';
  state.recipesLimit=v.recipesLimit||24;state.foodLimit=v.foodLimit||48;
  state.front=v.front||0;state.week=v.week||0;
  state.foodGroup=v.foodGroup??'常用';state.foodQuery=v.foodQuery||'';
  state.browseGroup=v.browseGroup||'';state.browseQuery=v.browseQuery||'';
  state.showBasic=false;
  state.filters=v.filters??!!(state.params.exclude||state.params.method||state.params.minutes||state.params.source||state.params.sort);
  const recipe=cat.byId.get(state.item);
  state.cookStep=Math.max(0,Math.min(v.cookStep||0,recipe?.steps?.length||0));
  if(state.page==='recipe'&&recipe)store.remember(recipe.id);
  state.matches=[];
  const title=recipe?.n||(state.page==='ingredient'&&cat.food.get(state.item)?.n)||routes[state.page];
  document.title=state.page==='home'?'Fridge Muse · 冰箱料理助手':(title||'食譜')+' · Fridge Muse';
  draw();
  frame.focus({preventScroll:true});
  window.scrollTo({top:v.scroll||0,behavior:'instant'});
  frame.classList.remove('arrive');void frame.offsetWidth;frame.classList.add('arrive');
}
function go(path){
  if(D.modal.open)D.dismiss();
  path=String(path).replace(/^#\/?/,'');
  const hash='#/'+path;
  savePos();
  if(location.hash===hash||(hash==='#/'&&!location.hash)){
    window.scrollTo({top:0,behavior:'smooth'});return;
  }
  const from=state.page;
  try{
    history.pushState({inside:true,from},'',hash);
    route(false);
  }catch(err){
    if(err.name!=='SecurityError')throw err;
    location.hash=hash;
  }
}
function params(next){
  const updated={...state.params,...next};
  const q=queryString(updated);
  state.params=Object.fromEntries(new URLSearchParams(q));
  state.recipesLimit=24;
  const path=location.hash.split('?')[0]+(q?'?'+q:'');
  try{history.replaceState({...history.state,recipesLimit:24},'',path)}catch{}
}
function back(path){
  if(history.state?.inside)history.back();
  else go(path);
}
function top(){
  document.body.classList.toggle('is-fridge',state.page==='fridge');
  $('#top').innerHTML=nav();$('#footer').innerHTML=footer();
  $('#localWarn').hidden=!store.memory;
  const bar=stickyTray();
  $('#quickBar').innerHTML=bar;
  document.body.classList.toggle('has-tray',!!bar);
}
function draw(){
  const focus=document.activeElement;
  const which=focus?.dataset?.act,val=focus?.dataset?.v;
  const sections=$$('.shelf-list,.pills').map(el=>[el.scrollLeft,el.scrollTop]);
  top();
  frame.innerHTML=P.render();
  if(which)$$('[data-act]',frame).find(b=>b.dataset.act===which&&b.dataset.v===val)?.focus({preventScroll:true});
  $$('.shelf-list,.pills').forEach((el,i)=>{if(sections[i])el.scrollTo(...sections[i])});
}
function refreshFoods(){
  const from=state.page==='ingredients';
  const active=from?state.browseGroup:state.foodGroup;
  $('#foodTabs').innerHTML=groupTabs(from?FOOD_GROUPS:['常用',...FOOD_GROUPS],active,'foodGroup');
  $('#foodResults').innerHTML=P.foodResults(from);
}
function refreshBrowse(full=true){
  if(full){
    const positions=$$('#browseControls .pills').map(el=>el.scrollLeft);
    $('#browseControls').innerHTML=P.browseControls(state.page);
    $$('#browseControls .pills').forEach((el,i)=>{el.scrollLeft=positions[i]||0});
  }
  $('#recipeResults').innerHTML=P.recipeResults();top();
}
function filmUpdate(next,refresh=true){
  params(next);
  if(refresh){
    const areas=$$('#filmControls .pills,.film-stations,.film-decks');
    const scrolls=areas.map(el=>el.scrollLeft);
    const active=document.activeElement?.dataset?.v;
    $('#filmControls').innerHTML=Cinema.controls();
    $$('#filmControls .pills,.film-stations,.film-decks').forEach((el,i)=>el.scrollLeft=scrolls[i]||0);
    $$('#filmControls button').find(el=>el.dataset.v===active)?.focus({preventScroll:true});
  }
  $('#filmResults').innerHTML=Cinema.results();
}
function changeFilter(next,full=true){params(next);refreshBrowse(full)}
let flashHandle,undo;
function say(message,rollback=null){
  clearTimeout(flashHandle);
  undo=rollback;
  flash.innerHTML=`<span>${e(message)}</span>`+(rollback?act('undo','復原','undo'):'');
  flash.classList.add('show');
  flashHandle=setTimeout(hideToast,rollback?6500:2800);
}
function hideToast(){clearTimeout(flashHandle);flash.classList.remove('show');flash.innerHTML='';undo=null}
function snapshot(...keys){
  const snap=store.snapshot();
  if(keys.includes('selected'))keys.push('rice');
  return ()=>{
    store.restore(Object.fromEntries(keys.map(k=>[k,snap[k]])));
    draw();
  };
}
function addGroup(names){
  if(!names.length)return;
  const old=snapshot('selected','first'),count=names.filter(n=>!store.selected.has(n)).length;
  store.add(names);
  D.dismiss();
  if(state.page!=='fridge')go('fridge');
  else draw();
  say(count?'冰箱多了 '+count+' 項食材':'這些食材已在冰箱',count?old:null);
}
function flipFood(n){
  if(!cat.food.has(n))return;
  const context=state.page;
  if(context==='recipe'){
    if(!store.selected.has(n)&&store.staples.has(n)){go('fridge');state.showBasic=true;draw();$('.basics')?.scrollIntoView({block:'center'});return}
    if(!store.selected.has(n)&&engine.owned.has(n)){go('fridge');return}
  }
  const removing=store.selected.has(n),before=snapshot('selected','first');
  store.toggle(n);
  draw();
  if(removing)say('已移出'+n,before);
  else if(!['home','fridge','ingredients','ingredient'].includes(context))say('已放入'+n,before);
  else hideToast();
}
function clearSection(which){
  const config={
    shelf:[['selected','first'],'已清空冰箱'],
    list:[['basket'],'已清空清單'],
    recent:[['recent'],'已清除最近看過']
  }[which];
  let undoFn;
  if(which==='recent'){
    const old=[...store.recent];
    undoFn=()=>{store.recent=old;store.save();draw()};
    store.recent=[];
  }else{
    undoFn=snapshot(...config[0]);
    config[0].forEach(k=>store[k].clear());
  }
  store.save();D.dismiss();draw();say(config[1],undoFn);
}
function pickOne(){
  const current=state.matches;
  if(!current.length){say('這組條件沒有食譜');return}
  const shown=state.params.match?current.slice(0,12):current;
  const options=shown.filter(r=>!store.recent.includes(r.id));
  const pool=options.length?options:shown;
  const r=pool[Math.floor(Math.random()*pool.length)];
  go('recipe/'+u(r.id));
}
function oneShop(n){
  const r=cat.byId.get(state.item);
  if(!r)return;
  const old=snapshot('basket');
  if(store.basket.get(n)?.recipes.includes(r.id)&&!store.basket.get(n).done){go('basket');return}
  store.put(n,r.id);store.save();draw();say('已加入清單 · '+n,old);
}
function shop(r){
  const before=snapshot('basket');
  const added=store.shop(r,engine.match(r).missing);
  draw();say(added?'已更新清單 · '+added+' 項':'已在清單中',added?before:null);
}
async function copyList(){
  const list=[...store.basket.values()].sort((a,b)=>Number(a.done)-Number(b.done));
  const text=list.map(v=>(v.done?'[✓] ':'[ ] ')+v.n+(v.note?'　'+v.note:'')+(v.recipes.length?'\n    '+P.shoppingText(v):'')).join('\n');
  try{await navigator.clipboard.writeText(text);say('清單已複製')}catch{D.manualCopy(text)}
}
function planEntry(date,id,redirect=false){
  if(!cat.byId.has(id)||!/^\d{4}-\d\d-\d\d$/.test(date))return;
  const already=store.timeline.some(([d,z])=>z===id&&d===date);
  const before=snapshot('timeline');
  if(!already){store.timeline.push([date,id]);store.save()}
  D.dismiss();
  if(!redirect)draw();
  say(already?'這道菜已經排在當天':'已排入 '+date.slice(5).replace('-',' / '),already?null:before);
}
function weekFill(){
  const days=P.planDays();
  const unused=days.filter(x=>!x.rows.length);
  if(!unused.length){say('這週已排滿');return}
  const before=snapshot('timeline');
  const dishes=new Set(days.flatMap(x=>x.rows.map(r=>r.n)));
  const suggestions=store.selected.size?engine.results({match:true}):cat.menu;
  const usable=suggestions.filter(r=>!['醬料基底','甜點飲品'].includes(r.group)&&r.sub!=='麵糰與醬'&&(!store.selected.size||engine.match(r).have.length));
  if(!usable.length){say('沒有符合的主菜，試試多加幾樣食材');return}
  let count=0;
  for(const day of unused){
    const pool=usable.filter(r=>!dishes.has(r.n)).slice(0,store.selected.size?8:28);
    if(!pool.length)break;
    const r=pool[Math.floor(Math.random()*pool.length)];
    dishes.add(r.n);store.timeline.push([day.date,r.id]);count++;
  }
  if(!count){say('找不到更多不重複的料理');return}
  store.save();draw();say('已排入 '+count+' 道料理',before);
}
function weekShop(){
  const before=snapshot('basket');
  let amount=0;
  for(const r of P.planDays().flatMap(d=>d.rows))for(const n of engine.match(r).missing)amount+=Number(store.put(n,r.id));
  store.save();top();say(amount?'已把這週缺料加入清單':'這些食材已在清單中',amount?before:null);
}
function cookMove(step){
  const r=cat.byId.get(state.item);
  if(!r?.steps)return;
  state.cookStep=Math.max(0,Math.min(step,r.steps.length));
  draw();
  if(innerWidth<850)window.scrollTo({top:0,behavior:'instant'});
}
let clockHandle;
function tick(){
  const box=$('#clockFace'),t=state.clock;
  if(!t){box.innerHTML='';clearInterval(clockHandle);return}
  const remaining=t.paused?t.rem:Math.max(0,Math.ceil((t.until-Date.now())/1000));
  if(remaining===t.last&&t.paused===t.was)return;
  t.last=remaining;t.was=t.paused;
  if(!remaining){
    box.innerHTML=`<div role="alert" class="clock done">${icon('timer',20)} 時間到 ${act('clockEnd','知道了','btn butter small')}</div>`;
    clearInterval(clockHandle);return;
  }
  box.innerHTML=`<div class="clock">${icon('timer',18)}<b>${pad(Math.floor(remaining/60))}:${pad(remaining%60)}</b>
    ${ib('clockToggle',t.paused?'play':'pause',t.paused?'繼續':'暫停','','',17)}${ib('clockEnd','x','結束計時','','',17)}</div>`;
}
function startClock(seconds){
  state.clock={paused:false,until:Date.now()+seconds*1000};
  D.dismiss();
  clearInterval(clockHandle);tick();clockHandle=setInterval(tick,300);
}
function toggleClock(){
  const t=state.clock;
  if(!t)return;
  if(t.paused)t.until=Date.now()+t.rem*1000;
  else t.rem=Math.max(0,Math.ceil((t.until-Date.now())/1000));
  t.paused=!t.paused;tick();
}
const actMap={
  dismiss:D.dismiss,menu:D.menu,quickSearch:D.find,photo:D.photo,paste:D.paste,
  aboutRice:Ideas.riceInfo,prepGuide:Ideas.prepGuide,
  riceMode:mode=>{
    store.rice=Object.keys(Muse.RICE_MODES).includes(mode)?mode:'';
    store.save();draw();
    say(store.rice?'已計入煮飯時間':'生米和熟飯分開配對');
  },
  filmFilter:val=>{
    const [k,v]=val.split('|');
    const next=state.params[k]===v?'':v;
    const patch={[k]:next};
    if(k==='deck'&&next)Object.assign(patch,{station:'',genre:'',saved:'',q:'',duration:'',match:''});
    if(['station','genre'].includes(k))patch.deck='';
    filmUpdate(patch);
  },
  filmReset:()=>filmUpdate(Object.fromEntries(Object.keys(state.params).map(k=>[k,'']))),
  filmMore:()=>{state.recipesLimit+=36;$('#filmResults').innerHTML=Cinema.results()},
  filmSurprise:Cinema.openPick,
  filmThemes:()=>{$('.film-decks')?.scrollIntoView({behavior:'smooth',block:'center'});$('.film-decks button')?.focus({preventScroll:true})},
  filmSave:id=>{
    const v=Cinema.list.get(id);if(!v)return;
    const before=snapshot('films');
    const removed=store.films.delete(id);
    if(!removed)store.films.add(id);
    store.save();
    for(const btn of $$('[data-act="filmSave"]'))if(btn.dataset.v===id)btn.outerHTML=Cinema.saveBtn(v);
    if(state.page==='videos'){
      if(state.params.saved)$('#filmResults').innerHTML=Cinema.results();
      const counter=$('[data-act="filmFilter"][data-v="saved|1"]');
      if(counter)counter.innerHTML=icon('bookmark',16,!!state.params.saved)+'已收藏 '+store.films.size;
    }
    if(!D.modal.open)say(removed?'已移除影片收藏':'影片已收藏',removed?before:null);
  },
  supperSort:v=>changeFilter({sort:v}),
  dinnerOpen:Ideas.dinnerOpen,
  dinnerNext:()=>{state.dinnerPos=(state.dinnerPos+1)%state.dinners.length;$('#tonight').innerHTML=Ideas.dinnerHTML()},
  dinnerShop:()=>{
    const d=Ideas.currentDinner();if(!d)return;
    const before=snapshot('basket');
    for(const r of [d.a,d.b])for(const n of engine.match(r).missing)store.put(n,r.id);
    store.save();D.dismiss();top();say('這一桌的缺料已加入清單',before);
  },
  dinnerPlan:()=>{
    const d=Ideas.currentDinner();if(!d)return;
    const before=snapshot('timeline'),today=dateKey();
    for(const r of [d.a,d.b])if(!store.timeline.some(t=>t[0]===today&&t[1]===r.id))store.timeline.push([today,r.id]);
    store.save();D.dismiss();say('這兩道已排入今天的菜單',before);
  },
  opportunity:Ideas.opportunity,
  putOpportunity:n=>{const before=snapshot('basket');store.put(n);store.save();D.dismiss();top();say('已加入清單 · '+n,before)},
  back,top:()=>window.scrollTo({top:0,behavior:'smooth'}),
  undo:()=>{const work=undo;hideToast();if(work){work();say('已復原')}},
  shuffle:()=>{const k=cat.menu.filter(r=>r.pic).length;state.front=(state.front+4)%Math.max(1,k);$('#menuGrid').innerHTML=P.homeSelection()},
  food:flipFood,
  priority:n=>{store.toggleIn('first',n);draw();say(store.first.has(n)?'先用掉 '+n:'已取消優先')},
  staple:n=>{state.showBasic=true;store.toggleIn('staples',n);draw()},
  demoFridge:()=>addGroup(['番茄','雞蛋','白飯']),
  clearShelf:()=>D.confirm('清空冰箱？','只會移除已選食材，常備調味和收藏會保留。','doShelf','清空'),
  clearList:()=>D.confirm('清空採買清單？','會移除待買和已買品項。','doList','清空'),
  clearRecent:()=>D.confirm('清除最近看過？','收藏的食譜會保留。','doRecent','清除'),
  doShelf:()=>clearSection('shelf'),doList:()=>clearSection('list'),doRecent:()=>clearSection('recent'),
  foodGroup:n=>{
    const dict=state.page==='ingredients';
    state[dict?'browseGroup':'foodGroup']=n;
    if(n==='常用'){$('#pantrySearch').value='';state.foodQuery='';$('.clear-input').hidden=true}
    state.foodLimit=48;refreshFoods();
  },
  allFoods:t=>{
    const dict=t==='dict',k=dict?'browseGroup':'foodGroup';
    if(!state[k]||state[k]==='常用'){const el=$(dict?'#findFood':'#pantrySearch');el.value='';input(el)}
    state[k]='';refreshFoods();
  },
  moreFoods:()=>{state.foodLimit+=48;refreshFoods()},
  wipe:k=>{const el=document.getElementById(k);if(el){el.value='';input(el);el.focus()}},
  example:()=>{$('#phrase').value='冰箱有兩顆蛋、三顆番茄和一碗剩飯';D.readText()},
  word:n=>{if(!state.parsed.delete(n))state.parsed.add(n);D.textResult()},
  pasteIn:()=>addGroup([...state.parsed]),
  getFile:()=>$('#file').click(),sample:()=>D.openPhoto(window.shelfSample),
  guess:n=>{if(!state.photoNames.delete(n))state.photoNames.add(n);D.showCandidates();D.manual()},
  correct:n=>{
    state.suggestions=uniq([...state.suggestions,n]);state.photoNames.add(n);
    $('#photoInput').value='';D.manual();D.showCandidates();
  },
  photoIn:()=>addGroup([...state.photoNames]),
  recipeGroup:g=>changeFilter({group:g}),
  pair:n=>{changeFilter({q:state.params.q===n?'':n});$$('[data-act="pair"]').forEach(btn=>{const on=btn.dataset.v===state.params.q;btn.classList.toggle('is-on',on);btn.setAttribute('aria-pressed',String(on))})},
  resetFilter:()=>{
    state.filters=false;const match=state.params.match;state.params={};
    changeFilter({match});$$('[data-act="pair"]').forEach(b=>{b.classList.remove('is-on');b.setAttribute('aria-pressed','false')});
  },
  showAll:()=>go('recipes'),
  steps:()=>changeFilter({steps:!state.params.steps}),
  filters:()=>{state.filters=!state.filters;$('#browseControls').innerHTML=P.browseControls(state.page)},
  match:()=>{
    if(!store.selected.size){go('fridge');return}
    changeFilter({match:!state.params.match,max:'',sort:state.params.sort==='lack'?'':state.params.sort});
  },
  shortfall:n=>changeFilter({max:n}),
  moreRecipes:()=>{state.recipesLimit+=24;$('#recipeResults').innerHTML=P.recipeResults()},
  roulette:pickOne,
  save:id=>{
    store.toggleIn('saved',id);const on=store.saved.has(id);
    if(state.page==='saved'&&!on){
      const old=[...store.saved,id];draw();say('已取消收藏',()=>{store.saved=new Set(old);store.save();draw()});return;
    }
    for(const btn of $$('[data-act="save"]'))if(btn.dataset.v===id)btn.outerHTML=badge(cat.byId.get(id),btn.classList.contains('btn'));
    top();say(on?'已收藏 '+cat.byId.get(id).n:'已取消收藏');
  },
  leftPizza:()=>{state.params={};state.filters=false;changeFilter({group:'剩料變身'});$('.catalogue').scrollIntoView({block:'start',behavior:'smooth'})},
  dough:D.math,
  doughKind:name=>{
    const k=FORMULAS.findIndex(o=>o.label===name);state.dough[0]=k;
    if(state.dough[3]>=FORMULAS[k].yeast.length)state.dough[3]=0;
    D.math();
  },
  shop:id=>shop(cat.byId.get(id)),shopOne:oneShop,
  noteItem:D.noteItem,
  removeItem:n=>{const before=snapshot('basket');store.basket.delete(n);store.save();draw();say('已移除 '+n,before)},
  purchase:()=>{
    const before=snapshot('basket','selected','first'),{count,added}=store.purchase();
    draw();say(`買齊 ${count} 項，冰箱新增 ${added} 項`,before);
  },
  copyList,schedule:D.schedule,
  week:n=>{state.week=n==='0'?0:Math.max(-52,Math.min(52,state.week+Number(n)));draw()},
  weekShuffle:weekFill,weekBasket:weekShop,dayPick:D.dayPick,dayAdd:id=>planEntry(state.picking,id),
  unplan:v=>{const before=snapshot('timeline');store.timeline=store.timeline.filter(x=>x.join('|')!==v);store.save();draw();say('已從菜單移除',before)},
  cookAt:k=>cookMove(Number(k)),cookPrev:()=>cookMove(state.cookStep-1),cookNext:()=>cookMove(state.cookStep+1),
  timer:D.timer,
  minutes:n=>{$('#setMin').value=n;$('#setSec').value='0';$('#setSec').setCustomValidity('')},
  clockEnd:()=>{state.clock=null;tick()},clockToggle:toggleClock
};

function input(el){
  const id=el.id;
  const clear=el.closest('.search')?.querySelector('.clear-input');
  if(clear)clear.hidden=!el.value;
  if(id==='pantrySearch'||id==='findFood'){
    const dict=id==='findFood';
    state[dict?'browseQuery':'foodQuery']=el.value;
    if(el.value.trim())state[dict?'browseGroup':'foodGroup']='';
    else if(!dict&&state.foodGroup==='')state.foodGroup='常用';
    state.foodLimit=48;refreshFoods();
  }else if(id==='recipeQ'||id==='avoid')changeFilter({[id==='recipeQ'?'q':'exclude']:el.value},false);
  else if(id==='phrase')D.readText();
  else if(id==='photoInput')D.manual();
  else if(id==='filmQ')filmUpdate({q:el.value},false);
  else if(id==='quickQ')D.findResults();
  else if(id==='dayQ')D.dayResults();
  else if(['balls','weight','yeast'].includes(id))D.calc();
  else if(['setSec','setMin'].includes(id))$('#setSec').setCustomValidity('');
}
document.addEventListener('input',ev=>{if(!ev.isComposing)input(ev.target)});
document.addEventListener('compositionend',ev=>input(ev.target));
document.addEventListener('change',ev=>{
  const el=ev.target;
  if(el.dataset.filter)changeFilter({[el.dataset.filter]:el.value});
  else if(el.id==='file'){
    const file=el.files[0];el.value='';if(file)D.openPhoto(file);
  }else if(el.dataset.bought){
    const row=store.basket.get(el.dataset.bought);
    if(row){row.done=el.checked;store.save();draw()}
  }else if(el.dataset.check!==undefined){
    const id=state.item,k=Number(el.dataset.check);
    if(!state.checks.has(id))state.checks.set(id,new Set());
    if(el.checked)state.checks.get(id).add(k);
    else state.checks.get(id).delete(k);
  }
});
document.addEventListener('submit',ev=>{
  ev.preventDefault();
  const form=ev.target;
  if(form.id==='addItem'){
    const raw=$('#buy').value.trim();
    if(!raw){$('#buy').focus();return}
    const n=cat.resolve(raw)||raw;
    const before=snapshot('basket');
    const changed=store.put(n,null,$('#qty').value);
    store.save();draw();$('#buy').focus({preventScroll:true});say(changed?'已加入 '+n:'已在清單中',changed?before:null);
  }else if(form.id==='noteForm'){
    const n=form.dataset.name;
    store.basket.get(n).note=$('#itemNote').value.trim();store.save();D.dismiss();draw();say('已儲存備註');
  }else if(form.id==='timerForm'){
    const seconds=Number($('#setMin').value)*60+Number($('#setSec').value);
    if(seconds<=0){$('#setSec').setCustomValidity('請設定至少 1 秒');$('#setSec').reportValidity();return}
    startClock(seconds);
  }else if(form.id==='scheduleForm')planEntry($('#planDate').value,form.dataset.id,true);
});
document.addEventListener('click',ev=>{
  if(ev.defaultPrevented)return;
  const button=ev.target.closest('button[data-act]');
  if(button&&!button.disabled){
    const fn=actMap[button.dataset.act];
    if(fn)fn(button.dataset.v,button,ev);
    return;
  }
  const anchor=ev.target.closest('a[href]');
  if(anchor&&ev.button===0&&!ev.metaKey&&!ev.ctrlKey&&!ev.shiftKey&&!ev.altKey){
    const href=anchor.getAttribute('href');
    if(href.startsWith('#/')){ev.preventDefault();go(href)}
    if(href==='#main'){ev.preventDefault();frame.focus()}
  }
});
document.addEventListener('keydown',ev=>{
  if(ev.defaultPrevented||ev.isComposing||ev.keyCode===229)return;
  const el=ev.target;
  if(el.matches('input,textarea,select,[contenteditable]')){
    if(ev.key==='Enter'&&el.type==='search'){
      if(el.id==='pantrySearch'){
        const first=$('#foodResults [data-act="food"]');
        if(first){ev.preventDefault();const n=first.dataset.v;if(!store.selected.has(n))store.toggle(n);state.foodQuery='';state.foodGroup='常用';draw();$('#pantrySearch').focus({preventScroll:true});say('已放入'+n)}
      }else if(el.id==='findFood')$('#foodResults .food-tile')?.click();
      else if(el.id==='photoInput')$('#photoMore button')?.click();
      else if(el.id==='filmQ'){ev.preventDefault();el.blur();$('#filmResults')?.scrollIntoView({behavior:'smooth',block:'start'})}
      else if(el.id==='quickQ')go((Cinema.browse({q:el.value}).length&&!engine.results({q:el.value}).length?'videos':'recipes')+'?q='+u(el.value.trim()));
      else if(el.id==='dayQ')$('#dayList button')?.click();
      else if(el.id==='recipeQ'){ev.preventDefault();el.blur();$('#recipeResults')?.scrollIntoView({behavior:'smooth',block:'nearest'})}
    }
    return;
  }
  if(D.modal.open)return;
  if(ev.key==='/'||(ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='k'){
    ev.preventDefault();D.find();
  }else if(state.page==='cook'&&['ArrowLeft','ArrowRight'].includes(ev.key)){
    ev.preventDefault();cookMove(state.cookStep+(ev.key==='ArrowLeft'?-1:1));
  }
});
if('scrollRestoration' in history)history.scrollRestoration='manual';
window.addEventListener('popstate',()=>route(true));
window.addEventListener('pagehide',savePos);
window.addEventListener('storage',ev=>{
  if(ev.key!==Muse.KitchenStore.KEY||D.modal.open)return;
  const latest=new Muse.KitchenStore(cat);
  const rev=store.rev;
  Object.assign(store,latest,{rev:rev+1});
  if(!document.activeElement.matches('input,textarea,select'))draw();
});
route(false);
})();
