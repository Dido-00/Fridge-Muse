(() => {
'use strict';
const {STAPLES,PICKS,FOOD_GROUPS,RECIPE_GROUPS,FEATURED,FORMULAS,dough,uniq,fold,key}=Muse;
const {cat,store,engine,$,$$,e,u,fmt,pad,dateKey,routes,labels,state,icon,act,ib,ext,art,fig,brand,jump,choose,pressed,opt,when,ribbon,head,empty,search,nav,footer,foodTile,foodGrid,checkedChip,groupTabs,badge,illustrativeItems,imageOf,card,cards,itemLink,sourceAnchor,lunchNote,ownedNames,stickyTray,queryString}=V;

function hot(n,cls){
  const has=store.selected.has(n);
  return act('food',icon(has?'check':'plus',18)+`<span>${has?'移出':'加入'}${n}</span>`,`hot ${cls}${choose(has)}`,n,`aria-label="${has?'移出':'加入'}${n}" ${pressed(has)}`);
}
function homeSelection(){
  const pool=cat.menu.filter(r=>r.pic);
  let rows;
  if(!state.front)rows=FEATURED.slice(0,4).map(id=>cat.byId.get(id)).filter(Boolean);
  else rows=[...pool.slice(state.front),...pool.slice(0,state.front)];
  const seen=new Set();
  const group=[...rows,...pool,...cat.menu].filter(r=>{
    const k=r.pic||r.id;
    if(seen.has(k)||seen.size>=4)return false;
    seen.add(k);return true;
  });
  return cards(group);
}
function home(){
  const open=jump('fridge',icon('fridge',21)+'打開冰箱 '+icon('arrow',20),'btn butter big');
  return `<section class="cover" aria-label="Fridge Muse 冰箱料理助手">
    <img class="hero-art" src="art/table.webp" alt="畫布上的番茄、羅勒、茄子和檸檬" fetchpriority="high">
    <div class="hero-text">
      <div class="kicker"><span class="sun" aria-hidden="true">✳</span> Fridge to table</div>
      <h1 lang="en">What’s in<br>your <i>fridge?</i></h1>
      <p>選幾樣食材，看看今天能煮什麼。</p>
      <div class="actions">${open}${act('photo',icon('camera',22)+'拍照選食材','btn glass big')}</div>
    </div>
    <div id="hotspots">${hot('番茄','hot1')}${hot('蒜頭','hot2')}${hot('羅勒','hot3')}</div>
  </section>
  <section class="pick-section">
    ${head('Quick picks','常用食材',jump('fridge','全部食材 '+icon('arrow',19),'text-btn'),'h2')}
    <div id="picks">${foodGrid(PICKS.map(n=>cat.food.get(n)).filter(Boolean),false,'picks')}</div>
  </section>
  <section class="home-menu shelf">
    ${head('On the menu','今天吃什麼',act('shuffle',icon('shuffle',19)+'換一桌','text-btn')+jump('recipes','所有食譜 '+icon('arrow',19),'text-btn'),'h2')}
    <div id="menuGrid">${homeSelection()}</div>
  </section>
  <section class="pizza-banner">
    <div><div class="kicker">A slice, please!</div>
    <h2 lang="en">Pizza Club</h2>
    <p>從一顆麵糰，到今晚的最後一片。</p>
    ${jump('pizza','逛披薩專區 '+icon('arrow'),'btn light')}</div>
  </section>
  ${Cinema.homepage()}
  <section class="shelf home-index">
    ${head('Good together','食材搭配',jump('ingredients','食材圖鑑 '+icon('arrow',18),'text-btn'),'h2')}
    <div class="duos">${['白飯','吐司','烤雞'].map((n,i)=>{
      const set=cat.pairs(n,12).filter(([t])=>!['辛香料','調味料'].includes(cat.food.get(t)?.group));
      const other=set.find(([t])=>cat.food.get(t).pic!==cat.food.get(n).pic)?.[0];
      return jump('ingredient/'+u(n),`<span class="duo-art">${fig(n)}${other?fig(other):''}</span><span><b>${n}</b><small>${fmt(cat.uses.get(n))} 份食譜</small></span>${icon('arrow')}`,`duo tone-${[0,1,3][i]}`)
    }).join('')}</div>
  </section>`;
}
function safetyFor(names){
  return names.some(n=>['白飯','冷藏白飯','冷凍白飯','烤雞','熟雞肉','熟豬肉','剩麵','熟義大利麵','熟鮭魚','炒飯','白粥','糙米飯','糯米飯','粽子','剩披薩','披薩'].includes(n));
}
function shelfRows(){
  const sel=ownedNames();
  const total=sel.length?engine.countForPantry():0;
  const has=sel.length>0;
  return `<div class="fridge-label"><h2>我的冰箱 <span>${sel.length}</span></h2>${has?act('clearShelf','清空','link quiet'):''}</div>
    ${has?`<p class="mini-hint">${icon('star',15)} 點星號，優先用掉這項。</p>
    <div class="shelf-list">${sel.map(n=>{
      const fav=store.first.has(n);
      return `<div class="shelf-item ${fav?'fav':''}">${act('priority',icon('star',18,fav),'star-btn',n,`aria-label="先用掉 ${e(n)}" ${pressed(fav)} title="${fav?'取消優先':'先用掉'}"`)}${jump('ingredient/'+u(n),fig(n)+e(Ideas.foodLabel(n)))}${ib('food','x','移出 '+n,n,'remove',17)}</div>`;
    }).join('')}</div>`:`<div class="fridge-blank">${art('lemon')}<p>還沒放進食材。</p>${act('demoFridge','試試番茄、蛋和剩飯 '+icon('arrow',16),'link')}</div>`}
    ${Ideas.riceWidget()}<details class="basics" ${state.showBasic?'open':''}><summary><span>常備調味</span><strong>${e([...store.staples].join('、')||'未勾選')}</strong>${icon('down',16)}</summary>
    <p>勾選的項目會算作已有。</p><div class="chips">${STAPLES.map(n=>checkedChip('staple',n,store.staples.has(n))).join('')}</div></details>
    ${has&&total?jump('recipes?match=1',`看推薦 <span>${fmt(total)}</span> ${icon('arrow',18)}`,'btn green wide'):jump('recipes','先逛食譜 '+icon('arrow',18),'btn green wide')}
    ${has&&!total?'<p class="subtle-text">暫時找不到用到這些食材的食譜。</p>':''}
    ${safetyFor(sel)?lunchNote():''}`;
}
function foodResults(browse=false){
  const query=state[browse?'browseQuery':'foodQuery'],g=state[browse?'browseGroup':'foodGroup'];
  const foods=cat.foodQuery(query,g);
  const shown=foods.slice(0,state.foodLimit),next=foods.length-shown.length;
  const title=g||'全部食材';
  return `<div class="number-row"><span>${query?'搜尋結果':e(title)} <span>${fmt(foods.length)}</span></span>
    ${!browse&&query&&foods.length?`<small>按 Enter 加入第一項</small>`:!query&&g?`<small>${e(cat.db.categories[g]||'Everyday ingredients')}</small>`:''}</div>
    ${shown.length?foodGrid(shown,browse,browse?'dict-grid':'pantry-grid'):
    empty('找不到這項食材',g&&g!=='常用'?'試試搜尋所有分類。':'可以用別名或英文搜尋。',act('allFoods',g?'搜尋全部分類':'清除搜尋','btn subtle',browse?'dict':'pantry'))}
    ${next>0?`<div class="more">${act('moreFoods','更多食材 '+icon('down',17),'btn subtle')}</div>`:''}`;
}
function foodCatalog(browse=false){
  const entry=browse?'findFood':'pantrySearch';
  return `<div class="pantry-catalog">
    <div class="food-toolbar">${search(entry,'搜尋食材 · 番茄 / tomato',state[browse?'browseQuery':'foodQuery'])}
    ${browse?'':act('paste',icon('note',18)+'整句輸入','btn subtle')+act('photo',icon('camera',19)+'拍照選食材','btn green')}</div>
    ${browse?'':`<div class="quick-pantry"><b>米飯</b>${['白米','白飯','冷藏白飯'].map(n=>checkedChip('food',n,store.selected.has(n))).join('')}<b>胡椒</b>${['黑胡椒','白胡椒','胡椒粒'].map(n=>checkedChip('food',n,store.selected.has(n))).join('')}</div>`}
    <div id="foodTabs">${groupTabs(browse?FOOD_GROUPS:['常用',...FOOD_GROUPS],state[browse?'browseGroup':'foodGroup'],'foodGroup')}</div>
    <div id="foodResults">${foodResults(browse)}</div>
  </div>`;
}
function fridge(){
  return `<section class="inner">${head('My fridge','冰箱裡有什麼？',jump('ingredients','食材圖鑑 '+icon('arrow',17),'text-btn'))}
    <div class="fridge-layout">${foodCatalog()}<aside class="shelf-panel" id="shelfPanel">${shelfRows()}</aside></div>
  </section>`;
}
function dictionary(){
  return `<section class="inner">${head('Ingredients','食材圖鑑',jump('fridge',icon('fridge',18)+'我的冰箱','btn subtle'))}
    <p class="lede">點食材看搭配，點 ＋ 放進冰箱。</p>
    ${foodCatalog(true)}
  </section>`;
}
function ingredient(){
  const n=state.item,f=cat.food.get(n);
  if(!f)return notFound();
  const sel=store.selected.has(n),pairs=cat.pairs(n,12);
  return `<section class="inner subpage">
    ${jump('ingredients',icon('back',18)+'食材圖鑑','back')}
    <div class="ingredient-hero">
      <div class="food-portrait">${fig(n,'',false)}</div>
      <div><p class="eyebrow">${e(f.group)}　/　${e(cat.db.categories[f.group])}</p>
      <h1>${e(Ideas.foodLabel(n))} <i lang="en">${e(f.en)}</i></h1>${Ideas.pantryHint(n)}
      <div class="actions">${act('food',icon(sel?'check':'plus',17)+(sel?'已在冰箱':'加入冰箱'),`btn ${sel?'subtle':'green'}`,n,pressed(sel))}
      ${sel?act('priority',icon('star',18,store.first.has(n))+(store.first.has(n)?'取消優先':'先用掉'),'btn butter',n):''}</div></div>
      <div class="friends"><h2>常一起用</h2><p>${pairs.length?'數字代表同時用到兩者的食譜數。':'目前沒有配對紀錄。'}</p>
      <div class="chips">${pairs.slice(0,8).map(([m,k])=>act('pair',e(m)+' <small>'+fmt(k)+'</small>',`chip${choose(state.params.q===m)}`,m,pressed(state.params.q===m))).join('')}</div></div>
    </div>
    ${safetyFor([n])?lunchNote():''}
    ${catalogue('ingredient')}
  </section>`;
}
function browseControls(mode){
  const p=state.params,active=!!p.match&&store.selected.size>0;
  const special=mode==='pizza',tabs=special?['經典','剩料變身','台式創意','各地風味','甜披薩','麵糰與醬']:RECIPE_GROUPS;
  const combo=(name,title,options,off)=>`<label class="pick-select"><span>${e(title)}</span><select data-filter="${name}" aria-label="${e(title)}">${opt('',off,!p[name])}${options.map(([v,text])=>opt(v,text,p[name]===v)).join('')}</select></label>`;
  const filters=['method','minutes','source','exclude','sort'].filter(k=>p[k]);
  const stock=ownedNames();
  return `<div class="catalogue-controls">
    ${active&&mode==='recipes'?Ideas.focusBar():''}
    <div class="search-row">${search('recipeQ',special?'找口味、麵糰或配料':'搜尋菜名、食材或來源',p.q||'')}
    ${act('filters',icon('filter',18)+'篩選'+(filters.length?' · '+filters.length:''),`btn subtle${choose(!!state.filters||filters.length)}`,'',`aria-expanded="${!!state.filters}"`)}
    ${act('roulette',icon('shuffle',18)+'隨機一道','btn '+(special?'red':'green'))}</div>
    <div class="filter-options" id="detailed" ${state.filters?'':'hidden'}>
      ${combo('minutes','時間上限',[['15','15 分鐘'],['30','30 分鐘'],['60','1 小時']],'不限時間')}
      ${combo('method','器具或做法',['電鍋','氣炸鍋','烤箱','平底鍋','微波爐','蒸','涼拌'].map(t=>[t,t]),'全部')}
      ${combo('source','食譜出處',Object.entries(cat.names).filter(([k])=>!special||cat.pizzas.some(r=>r.source===k)),'全部來源')}
      ${combo('sort','排序',[...(active?[['lack','缺料最少'],['use','多用幾樣']]:[]),['time','時間較短'],['few','材料較少']],'推薦順序')}
      <label class="avoid"><span>不想吃的食材</span><input id="avoid" type="search" value="${e(p.exclude)}" maxlength="125" placeholder="例　牛肉、香菜"></label>
      <p>時間取自原站。排除依材料名稱比對，過敏原請另行核對。</p>
    </div>
    ${groupTabs(tabs,p.group||'','recipeGroup')}
    <div class="match-controls">
      ${act('match',icon('fridge',18)+'用我的冰箱'+(stock.length?' · '+stock.length:''),`chip${choose(active)}`,'',pressed(active))}
      ${act('steps',icon('book',17)+'站內做法',`chip${choose(!!p.steps)}`,'',pressed(!!p.steps))}
      ${active?`<div class="shortfall">${groupTabs(['0','1','2'],p.max??'','shortfall').replace('>全部</button>','>不限缺料</button>').replace('>0</button>','>食材齊了</button>').replace('>1</button>','>缺 1 項內</button>').replace('>2</button>','>缺 2 項內</button>')}</div>`:''}
      ${Object.keys(p).some(k=>!['match','max'].includes(k)&&p[k])||p.max!==undefined?act('resetFilter','重設篩選','link reset'):''}
    </div>
    ${active?`<div class="inventory-line"><div><span>${store.first.size?'先用掉':'已選'}</span> ${e((store.first.size?[...store.first]:stock).slice(0,6).join('、'))}${(store.first.size||stock.length)>6?'等':''}　<span>常備</span> ${e([...store.staples].join('、')||'無')}</div>${jump('fridge','調整 '+icon('chevron',15),'link')}</div>${Ideas.riceWidget(true)}`:''}
  </div>`;
}
function recipeResults(mode=state.page){
  const p=state.params,compare=!!p.match&&store.selected.size>0;
  const rows=engine.results({...p,mode,ingredient:mode==='ingredient'?state.item:'',match:compare});
  state.matches=rows;
  const shown=rows.slice(0,state.recipesLimit);
  const remaining=rows.length-shown.length;
  let none='';
  if(mode==='ingredient'&&!cat.uses.get(state.item)){
    none=empty('還沒有這項食材的食譜','先試試同分類的其他食材。',jump('ingredients','回食材圖鑑','btn green'));
  }else if(!rows.length){
    const keep=compare?act('showAll','查看所有食譜','btn green'):jump('fridge','挑選食材','btn green');
    none=empty('沒找到符合的食譜',compare?'多選幾樣食材，或調整缺料上限。':'試試其他名稱，或放寬篩選。',act('resetFilter','重設篩選','btn subtle')+keep,'onion');
  }
  return `${Ideas.suggestions(rows)}<div class="number-row" aria-live="polite"><span>${fmt(rows.length)} 份食譜</span><small>${compare?'只比對種類，份量請看食譜。':mode==='pizza'?'含餅皮、配料和醬料。':p.steps?'可離線閱讀步驟。':''}</small></div>
    ${rows.length?cards(shown.slice(0,8),compare)+Ideas.opportunities(rows)+Cinema.discovery(mode,compare,p)+(shown.length>8?cards(shown.slice(8),compare,'continue-grid'):''):none+Cinema.discovery(mode,compare,p)}
    ${remaining>0?`<div class="more">${act('moreRecipes',`看更多　${fmt(shown.length)} / ${fmt(rows.length)} ${icon('down',16)}`,'btn subtle')}</div>`:''}`;
}
function catalogue(mode){
  return `<div class="catalogue"><div id="browseControls">${browseControls(mode)}</div><div id="recipeResults">${recipeResults(mode)}</div></div>`;
}
function browse(mode){
  const recent=mode==='recent',saved=mode==='saved';
  const label=recent?['Recently viewed','最近看過']:saved?['Saved','我的收藏']:['Recipes','找食譜'];
  if(saved&&!store.saved.size||recent&&!store.recent.length){
    return `<section class="inner">${head(...label)}${saved?Cinema.savedLink():''}${empty(recent?'還沒看過食譜':'還沒有收藏',recent?'看過的 12 份食譜會留在這裡。':'點食譜右上角的書籤，把喜歡的菜留下來。',jump('recipes','逛食譜 '+icon('arrow',18),'btn green'),recent?'bread':'strawberry')}</section>`;
  }
  return `<section class="inner">${head(...label,recent?act('clearRecent','清除紀錄','text-btn'):saved?jump('recent','最近看過 '+icon('arrow',17),'text-btn'):jump('plan',icon('calendar',17)+'排一週菜單','text-btn'))}${saved?Cinema.savedLink():''}${catalogue(mode)}</section>`;
}
function pizza(){
  return `<section class="pizza-page">
    <div class="cover pizza-hero">
      <img class="hero-art" src="art/slice.webp" alt="出爐的瑪格麗特披薩" fetchpriority="high">
      <div class="hero-text">
        <div class="kicker"><span class="sun" aria-hidden="true">✳</span> By the slice</div>
        <h1 lang="en">Pizza <i>Club</i></h1>
        <p>今天想揉麵，還是烤片吐司？</p>
        <div class="actions">${act('dough',icon('calc',20)+'麵糰換算','btn butter big')}${act('leftPizza','剩料變披薩 '+icon('arrow',19),'btn glass big')}</div>
      </div>
    </div>
    ${Cinema.pizzaStrip()}
    ${catalogue('pizza')}
  </section>`;
}

function back(label='回食譜',dest='recipes'){
  return act('back',icon('back',18)+e(label),'back',dest);
}
function shopButton(r){
  const {missing}=engine.match(r);
  if(!missing.length)return `<span class="stock-ok">${icon('check',18)} 食材齊了，請再核對份量。</span>`;
  const pending=missing.some(n=>!store.basket.get(n)?.recipes.includes(r.id)||store.basket.get(n)?.done);
  return pending?act('shop',icon('basket',19)+`缺的 ${missing.length} 項加到清單`,'btn green',r.id):jump('basket',icon('check',18)+'已加入清單 '+icon('arrow',17),'btn subtle');
}
function ingredientList(r,inCook=false){
  const {need,missing}=engine.match(r);
  const checks=state.checks.get(r.id)||new Set();
  let previous='';
  const items=r.items.map(([n,label,qty,optional,section],idx)=>{
    const group=section&&previous!==section?`<li class="part-label">${e(section)}</li>`:'';
    previous=section;
    const prep=n==='白飯'&&engine.match(r).prep;
    const owned=engine.merged.has(n)||!!prep;
    const basics=!engine.owned.has(n)&&store.staples.has(n);
    const known=cat.food.has(n);
    const render=known?jump('ingredient/'+u(n),e(label),'item-link'):e(label);
    const chosen=store.basket.get(n);
    const provided=owned||chosen&&!chosen.done;
    const raw=known&&n!==label&&!fold(label).includes(fold(n))?`<small>${e(n)}</small>`:'';
    const badge=optional?'<em>可選</em>':'';
    return group+`<li class="material ${owned?'owned':''}">
      ${inCook?`<label><input type="checkbox" data-check="${idx}" ${checks.has(idx)?'checked':''}><span>${e(label)}${badge}</span></label>`:
        `<div class="mat-name">${known?fig(n):''}<span>${render}${badge}${raw}</span></div>`}
      <span class="quantity">${e(qty||'')}</span>
      ${inCook?'':`<div class="mat-state">
        ${prep?act('prepGuide','先煮','owned-toggle has',prep.id):known?act('food',icon(owned?'check':'plus',14)+`<span>${owned?(basics?'常備':'已有'):'缺'}</span>`,`owned-toggle ${owned?'has':''}`,n,`aria-label="${e(n)} · ${basics?'調整常備':owned?'從冰箱移除':'加入冰箱'}" title="${basics?'已勾選常備':owned?'查看冰箱':'加進冰箱'}"`):'<span class="unknown-name" title="請核對原文規格">核對</span>'}
        ${ib('shopOne',chosen&&!chosen.done?'check':'basket',(chosen&&!chosen.done?'已在清單 · ':'加入清單 · ')+n,n,'one-shop'+choose(!!chosen&&!chosen.done),16)}
      </div>`}
    </li>`;
  }).join('');
  return `<div class="ingredients-card">
    <div class="part-header"><h2>材料</h2><span>${inCook?'備好就打勾':`已有 ${need.length-missing.length} / ${need.length} 項`}</span></div>
    <ul>${items}</ul>
    ${r.equipment?.length?`<p class="mini-hint">另備　${e(r.equipment.join('、'))}</p>`:''}
    ${inCook?'':`<div class="shopbar">${shopButton(r)}</div><p class="muted">按 ＋ 放進冰箱，按 ${icon('basket',15)} 加到清單。類別相符仍請確認品種與用量。</p>`}
  </div>`;
}
function methodList(r){
  return `<div class="method-list">
    <div class="part-header"><h2>做法</h2>${r.steps?jump('cook/'+u(r.id),icon('play',15)+'下廚模式','btn subtle small'):''}</div>
    ${r.steps?`<ol>${r.steps.map((s,i)=>`<li><b>${pad(i+1)}</b><div>${e(s)}</div></li>`).join('')}</ol>
      <p class="mini-hint">依原食譜整理，完整細節見原文。</p>`:
    `<div class="source-note">${icon('book',25)}<p>本站整理材料與用量，做法請看${e(cat.names[r.source])}的完整食譜。</p>${sourceAnchor(r,'green','開啟原站做法')}</div>`}
    ${safetyFor(cat.tags.get(r.id).names)?lunchNote():''}
    <div class="credit"><p>${e(cat.names[r.source])}${r.by?' · '+e(r.by):''}</p>
      <h4>${e(r.sourceName||r.en||r.n)}</h4>
      <p>連結檢查　${e(cat.db.day.replaceAll('-',' / '))}</p>${ext(r.url,'直接看原食譜')}</div>
  </div>`;
}
function related(r){
  const tag=cat.tags.get(r.id);
  const keys=tag.need.filter(n=>!STAPLES.includes(n)&&cat.food.has(n)).slice(0,4);
  const kind=r.group==='披薩';
  const scored=(kind?cat.pizzas:cat.menu).filter(x=>x.n!==r.n&&(!r.pic||x.pic!==r.pic)).map(x=>{
    const s=cat.tags.get(x.id);
    const matches=keys.filter(n=>s.all.has(n)).length;
    return {r:x,score:(x.group===r.group?3:0)+(x.pic?4:0)+(x.steps?2:0)+matches*4+(kind&&x.sub===r.sub?3:0)};
  }).sort((a,b)=>b.score-a.score);
  const used=new Set();
  return scored.map(row=>row.r).filter(x=>{const n=x.pic||x.n;if(used.has(n))return false;used.add(n);return true}).slice(0,4);
}
function detail(r){
  if(!r)return notFound();
  const m=engine.match(r);
  const display=store.selected.size?`<span>${icon('fridge',17)} ${m.lacking?'缺 '+m.lacking+' 項':'食材齊了'}</span>`:'';
  return `<section class="inner subpage detail">
    <div class="crumbs">${back(state.backName||'回食譜',r.group==='披薩'?'pizza':'recipes')}${jump('basket',icon('basket',17)+'採買清單 '+store.pending,'text-btn')}</div>
    <div class="recipe-hero">
      <div class="big-plate">${imageOf(r,true)}</div>
      <div class="recipe-name"><p class="eyebrow">${jump(r.group==='披薩'?'pizza':'recipes?group='+u(r.group),e(r.group))}　/　${e(cat.names[r.source])}</p>
        <h1>${e(r.n)}</h1>
        ${r.en?`<p class="alt-name" lang="en">${e(r.en)}</p>`:''}
        ${r.intro?`<p class="intro">${e(r.intro)}</p>`:''}
        <div class="specs">${m.time?`<span>${icon('clock',17)} ${e(when(m.time))}${m.prep?'（含煮飯）':''}</span>`:''}${r.yield?`<span>${icon('people',17)} ${e(r.yield)}</span>`:''}${display}</div>
        <div class="actions">${r.steps?jump('cook/'+u(r.id),icon('play',16)+'開始下廚','btn green'):sourceAnchor(r,'green','看原站做法')}
          ${badge(r,true)}${act('schedule',icon('calendar',18)+'排入菜單','btn subtle',r.id)}</div>
        <div class="small-actions">${r.steps?ext(r.url,'看原食譜'):''}${r.group==='披薩'?act('dough',icon('calc',16)+'麵糰換算','link'):''}</div>
      </div>
    </div>
    ${Ideas.extraTime(r)}${Ideas.prepNote(r)}<div class="recipe-body">${ingredientList(r)}${methodList(r)}</div>
    ${Cinema.recipe(r)}
    <section class="shelf">${head('You might like','試試這幾道','','h2')}${cards(related(r),!!store.selected.size)}</section>
  </section>`;
}
function cook(r){
  if(!r)return notFound();
  if(!r.steps)return detail(r);
  const i=state.cookStep,total=r.steps.length,done=i===total;
  return `<section class="inner cook-mode">
    <div class="crumbs">${jump('recipe/'+u(r.id),icon('back',17)+'回食譜','back')}${ext(r.url,'原食譜')}</div>
    ${Ideas.prepNote(r)}<div class="cook-layout">
      <div class="cook-card">
        <div class="cook-status"><h1>${e(r.n)}</h1>${act('timer',icon('timer',19)+'計時器','btn subtle small')}</div>
        <div class="dots">${r.steps.map((step,k)=>act('cookAt',`<span></span>`,'dot'+(k<=i?' past':''),k,`aria-label="步驟 ${k+1}"${k===i?' aria-current="step"':''}`)).join('')}</div>
        <div class="cook-instruction" aria-live="polite">
          ${done?`<div class="completed">${art('lemon')}<h2 lang="en">Bon appétit!</h2><p>上桌，趁熱吃。</p></div>`:
          `<b>Step ${pad(i+1)} <span>/ ${pad(total)}</span></b><p>${e(r.steps[i])}</p>`}
        </div>
        <div class="actions cook-actions">${act('cookPrev',icon('back',17)+'上一步','btn subtle','',i===0?'disabled':'')}
          ${done?jump('fridge','整理冰箱 '+icon('arrow',18),'btn green'):act('cookNext',(i===total-1?'完成':'下一步')+icon(i===total-1?'check':'arrow',18),'btn green')}</div>
      </div>
      ${ingredientList(r,true)}
    </div>
  </section>`;
}
function shoppingText(v){
  return v.recipes.map(id=>{
    const r=cat.byId.get(id);
    if(!r)return '';
    const items=r.items.filter(t=>t[0]===v.n);
    const text=items.map(([n,label,q])=>(label!==n&&label.length<24?label+' ':'')+q).filter(Boolean).join(' ＋ ');
    return r.n+(text?' · '+text:'');
  }).filter(Boolean).join(' ／ ');
}
function basket(){
  const entries=[...store.basket.values()],done=entries.filter(z=>z.done),active=entries.filter(z=>!z.done);
  const purchase=()=>act('purchase','已買的放進冰箱 '+icon('arrow',18),'btn green');
  const line=v=>{
    const text=shoppingText(v);
    return `<li class="grocery${choose(v.done)}">
      <label><input type="checkbox" data-bought="${e(v.n)}" ${v.done?'checked':''}>${fig(v.n)}<span><b>${e(v.n)}</b>${v.note?`<em>${e(v.note)}</em>`:''}
      ${text?`<small>${e(text)}</small>`:''}</span></label>
      ${ib('noteItem','note','編輯備註 · '+v.n,v.n,'',17)}${ib('removeItem','x','刪除 · '+v.n,v.n,'',18)}</li>`;
  };
  const groups=[...FOOD_GROUPS,'其他'].map(g=>{
    const rows=active.filter(v=>(cat.food.get(v.n)?.group||'其他')===g);
    return !rows.length?'':`<section><h3>${g}<small>${rows.length}</small></h3><ul>${rows.map(line).join('')}</ul></section>`;
  }).join('');
  const custom=done.filter(v=>!cat.resolve(v.n)).length;
  return `<section class="inner grocery-page">
    ${head('Shopping list','採買清單',entries.length?act('copyList',icon('copy',17)+'複製清單','text-btn')+act('clearList','清空','text-btn'):'')}
    <div class="groceries">
      <form id="addItem" autocomplete="off"><input id="buy" aria-label="新增採買品項" placeholder="還缺什麼？" required maxlength="55" list="itemNames"><datalist id="itemNames">${cat.foods.map(f=>opt(f.n,'',false)).join('')}</datalist><input id="qty" aria-label="採買數量或備註" maxlength="70" placeholder="數量或備註"><button class="btn green" type="submit">${icon('plus',17)} 加入</button></form>
      ${entries.length?`<div class="summary"><span>待買 ${active.length} 項　／　已買 ${done.length} 項</span>${done.length?purchase():''}</div>
        ${custom?`<p class="mini-hint">${custom} 個自訂品項不在圖鑑內，結帳後只從清單移除。</p>`:''}
        <div class="grocery-groups">${groups}${done.length?`<section class="checked-off"><h3>已買<small>${done.length}</small></h3><ul>${done.map(line).join('')}</ul></section>`:''}</div>
        ${done.length?`<div class="more">${purchase()}</div>`:''}`:
        empty('清單還是空的','打開食譜，可以一次加入缺的食材。',jump('recipes','看看食譜 '+icon('arrow',18),'btn green'),'carrot')}
    </div></section>`;
}
function planDays(){
  const local=new Date();local.setHours(12,0,0,0);
  const today=dateKey(local);
  local.setDate(local.getDate()+state.week*7);
  return Array.from({length:7},(_,i)=>{
    const d=new Date(local);d.setDate(d.getDate()+i);
    const date=dateKey(d);
    const rows=store.timeline.filter(x=>x[0]===date).map(x=>cat.byId.get(x[1])).filter(Boolean);
    return {date,d,rows,today:date===today};
  });
}
function plan(){
  const week=planDays();
  const rows=week.flatMap(d=>d.rows);
  const lack=uniq(rows.flatMap(r=>engine.match(r).missing)).length;
  return `<section class="inner plan-page">
    ${head('Meal plan','一週菜單',jump('basket',icon('basket',18)+'採買清單','text-btn'))}
    <div class="planner-toolbar"><div class="actions">${ib('week','back','前一週','-1','ring',18)}${act('week','今天','btn subtle small','0')}${ib('week','arrow','下一週','1','ring',18)}</div>
      <div class="actions">${act('weekShuffle',icon('shuffle',18)+'填滿空白日','btn subtle')}${act('weekBasket',icon('basket',18)+'缺料加入清單'+(lack?' · '+lack:''),'btn green','',lack?'':'disabled')}</div></div>
    <div class="week">${week.map(({date,d,rows,today})=>`<section class="plan-day ${today?'today':''}">
      <div class="plan-date"><small>${today?'今天':'週'+'日一二三四五六'[d.getDay()]}</small><b>${d.getMonth()+1}/${d.getDate()}</b></div>
      <div class="plan-food">${rows.map(r=>`<div class="plan-entry">${jump('recipe/'+u(r.id),`<div class="thumb">${imageOf(r)}</div><b>${e(r.n)}</b>`)}
        ${ib('unplan','x','從菜單移除 '+r.n,date+'|'+r.id,'',16)}</div>`).join('')}
        ${act('dayPick',icon('plus',18)+'選一道','day-add',date)}</div></section>`).join('')}
    </div>
    <p class="muted">填空會優先挑選可用到冰箱食材的料理。相同食材合併列出，清單會保留每道菜的原份量。</p>
  </section>`;
}
function sources(){
  const hero=cat.menu;
  return `<section class="inner sources">
    ${head('Colophon','資料與來源')}
    <div class="source-split">
      <div><h2>食譜怎麼來？</h2><p>本站收錄 ${fmt(hero.length)} 份食譜，依原站的材料表比對。${fmt(cat.cookCount)} 份附有繁中步驟摘要，其餘直接連回原站看做法。插畫僅供示意。</p>
      <div class="pubs">${Object.entries(cat.names).map(([code,n])=>{
        const list=hero.filter(r=>r.source===code);
        return jump('recipes?source='+code,`<span>${e(n)}</span> <small>${fmt(list.length)} 份</small> ${icon('arrow',17)}`);
      }).join('')}</div>
      <p>${e(cat.db.day)} 檢查連結與頁面內容。原站可能改版、限區或移除食譜。部分原文為英文或簡體中文。</p>
      <a class="btn subtle" download="FridgeMuse-sources.csv" href="sources/links.csv">食譜來源表 · CSV ${icon('down',16)}</a>${Cinema.about()}</div>
      <div class="editorial-notes">
        <h2>怎麼配對？</h2><p>晚餐靈感會參考已選主食材、標星、缺料數與料理類型。簡單配菜往後排。「少買優先」改以缺料數排序。可選配料不列為必需品。預設家裡有水、鹽、糖和食用油，可在「我的冰箱」調整。生米和熟飯分開比對。選擇先煮飯後，才會把額外時間算進去。</p>
        <p>材料名稱會合併常見別名。原食譜指定的部位、品牌、數量及步驟中額外用到的材料，請以原文為準。食譜上的時間依原站標示，可能未包含前置作業。</p>${lunchNote()}
        <h2>照片與隱私</h2><p>拍照選材用 TinyCLIP 在瀏覽器裡比對常見食材。相似蔬菜、遮擋或包裝可能造成誤判。照片不會上傳或存檔，也不能用於判斷食物能否食用。</p>
        <p>冰箱、清單、收藏、菜單和最近看過的食譜只存於目前瀏覽器。開啟外部原文才需要網路。</p>
        <div class="credits"><a href="credits/Art.txt" target="_blank" rel="noopener">插畫說明</a><a href="credits/HowToCook.txt" target="_blank" rel="noopener">HowToCook</a><a href="vision/LICENSE.txt" target="_blank" rel="noopener">模型授權</a><a href="fonts/Fraunces-LICENSE.txt" target="_blank" rel="noopener">Fraunces</a><a href="fonts/DMSans-LICENSE.txt" target="_blank" rel="noopener">DM Sans</a><a href="fonts/NotoSansTC-LICENSE.txt" target="_blank" rel="noopener">Noto Sans TC</a></div>
      </div>
    </div>
  </section>`;
}
function notFound(){return empty('找不到這一頁','可以從首頁重新挑食材。',jump('','回首頁','btn green'))}
function render(){
  const f={home,fridge,videos:Cinema.page,ingredients:dictionary,ingredient,recipes:()=>browse('recipes'),saved:()=>browse('saved'),recent:()=>browse('recent'),pizza,basket,plan,sources,recipe:()=>detail(cat.byId.get(state.item)),cook:()=>cook(cat.byId.get(state.item))};
  return (f[state.page]||notFound)();
}
window.Pages={hot,homeSelection,shelfRows,foodResults,browseControls,recipeResults,shoppingText,planDays,render};
})();
