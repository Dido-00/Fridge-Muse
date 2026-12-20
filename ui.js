/* Shared HTML. All free text, including titles from the source index, is escaped. */
(() => {
'use strict';
const {Catalogue,KitchenStore,Matcher,STAPLES,PICKS,FOOD_GROUPS,RECIPE_GROUPS,FEATURED,FORMULAS,dough,uniq,fold,key}=window.Muse;
const cat=new Catalogue(window.MuseDB),store=new KitchenStore(cat),engine=new Matcher(cat,store);
const $=(s,el=document)=>el.querySelector(s), $$=(s,el=document)=>[...el.querySelectorAll(s)];
const e=(s)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const u=s=>encodeURIComponent(s);
const fmt=n=>Number(n).toLocaleString('en-US');
const pad=n=>String(n).padStart(2,'0');
const dateKey=(date=new Date())=>[date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join('-');
const routes={home:'首頁',fridge:'我的冰箱',recipes:'找食譜',ingredients:'食材圖鑑',ingredient:'食材搭配',pizza:'Pizza Club',videos:'影片廚房',saved:'我的收藏',basket:'採買清單',recipe:'食譜',cook:'下廚模式',recent:'最近看過',plan:'一週菜單',sources:'關於本站'};
const labels={'飯與粥':'Rice','家常菜':'Home cooking','麵食':'Noodles','披薩':'Pizza','早午餐':'Brunch','小吃':'Snacks','甜點飲品':'Treats','湯與鍋':'Soups','醬料基底':'Sauces','涼拌沙拉':'Salads'};
const state={page:'home',item:'',params:{},matches:[],recipesLimit:24,foodLimit:48,front:0,sourceRoute:'',foodQuery:'',foodGroup:'常用',browseQuery:'',browseGroup:'',week:0,cookStep:0,checks:new Map(),photo:null,parsed:null,modal:'',dough:[0,4,250,0]};
const paths={
 arrow:'M4 12h16m-7-7 7 7-7 7',
 back:'M20 12H4m7-7-7 7 7 7',
 open:'M5 19 19 5M6 5h13v13',
 chevron:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',up:'m6 15 6-6 6 6',
 check:'m4.5 12 5 5L20 6',plus:'M12 4v16M4 12h16',minus:'M4 12h16',x:'M6 6l12 12M18 6 6 18',
 menu:'M3 6h18M3 12h18M3 18h18',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
 bookmark:'M6.7 3h10.6C18.24 3 19 3.8 19 4.7V21l-7-4.5L5 21V4.7C5 3.8 5.76 3 6.7 3Z',
 basket:'M4.4 7h15.2L21 19.1a1.75 1.75 0 0 1-1.8 1.9H4.8A1.75 1.75 0 0 1 3 19.1ZM8 9V6A4 4 0 0 1 16 6V9',
 camera:'M3.8 7H7l1.7-3h6.6L17 7h3.2c1 0 1.8.8 1.8 1.8v9.4c0 1-.8 1.8-1.8 1.8H3.8C2.8 20 2 19.2 2 18.2V8.8C2 7.8 2.8 7 3.8 7Zm12.4 6a4.2 4.2 0 1 1-8.4 0 4.2 4.2 0 1 1 8.4 0Z',
 fridge:'M7 3h10c1.2 0 2 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5c0-1 .8-2 2-2ZM5 10h14M8 6v1.5m0 5.5v3M7 21v1m10-1v1',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-9-5v5l3 2',
 timer:'M20.5 14a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0ZM9 2h6m-3 0v3m6 3 2-2m-8 8 3-4',
 people:'M15 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM3 21c0-4.7 3.6-7 8-7s8 2.3 8 7M18 4c3 1.5 3 5 0 6.6m2 4.4c1.6 1.1 2 2.6 2 4',
 book:'M12 6C9 4 6 3.5 2 4.8v14C6 17.4 9 18 12 20c3-2 6-2.6 10-1.2v-14C18 3.5 15 4 12 6Zm0 0v14',
 shuffle:'M3 6h2c6 0 8 12 14 12h2m-4-4 4 4-4 4M3 18h2c2 0 3.2-1.8 4.4-3.4m5.2-6.1C16.1 6.6 17.3 6 19 6h2m-4-4 4 4-4 4',
 spark:'M12 2c.4 7.2 2.8 9.5 10 10-7.2.5-9.6 2.8-10 10-.4-7.2-2.8-9.5-10-10C9.2 11.5 11.6 9.2 12 2Z',
 star:'m12 2.5 2.8 6 6.8.9-4.9 4.6 1.2 6.7-5.9-3.3-5.9 3.3L7.3 14 2.4 9.4l6.8-.9Z',
 fork:'M3 3v5c0 5 8 5 8 0V3m-4 0v18M20 3v18m-.3-18c-3 1-4.7 6-4.7 10h5',
 list:'M9 5h12M9 12h12M9 19h12M3 4h1v2H3zM3 11h1v2H3zM3 18h1v2H3z',
 note:'m4 16 13-13 4 4L8 20l-5 1 1-5ZM14 6l4 4m-6 11h9',
 trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
 copy:'M9 8h11v13H9zM15 5V3H4v13h2',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10v.5',
 filter:'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm5 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 pizza:'M3 21 7 3c7.7.5 12.5 5.2 14 13L3 21ZM6 6c5.7 0 11 5 12 11M10 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Zm4 3v.3M8 17v.1',
 calendar:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4m-8 7h1m3 0h1m3 0h1M8 17h1m3 0h1',
 calc:'M5 3h14v18H5ZM8.5 7h7M9 12h.2m5.6 0h.2M9 16h.2m5.6 0h.2',
 play:'M6 4v16l13-8Z',pause:'M8 5v14M16 5v14',
 upload:'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',
 retry:'M3 5v6h6M3 11c1-5 5-8 10-8a9 9 0 1 1-8.4 14',
 home:'M3 11 12 3l9 8M5 10v11h5v-6h4v6h5V10',
 leaf:'M4 20c7 1 16-2 16-17C16 6 8 4 5 9a10 10 0 0 0-1 11ZM3 21l11-11',
};
function icon(n,size=20,solid=false){
  return `<svg viewBox="0 0 24 24" class="i i-${n}" width="${size}" height="${size}" fill="${solid?'currentColor':'none'}" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[n]}"/></svg>`;
}
const act=(action,label,cls='',v='',extra='')=>`<button type="button" class="${cls}" data-act="${action}" data-v="${e(v)}" ${extra}>${label}</button>`;
const ib=(action,name,title,v='',cls='',size=20,extra='')=>act(action,icon(name,size),`icon-btn ${cls}`,v,`aria-label="${e(title)}" title="${e(title)}" ${extra}`);
const ext=(href,label,cls='source')=>`<a class="${cls}" href="${e(href)}" target="_blank" rel="noopener noreferrer">${e(label)} ${icon('open',16)}</a>`;
const art=(pic,cls='',alt='',lazy=true)=>pic?`<img src="art/food/${e(pic)}.webp" class="${cls}" alt="${e(alt)}" draggable="false" ${lazy?'loading="lazy"':''}>`:'';
const fig=(n,cls='',lazy=true)=>art(cat.food.get(n)?.pic,cls,'',lazy);
const brand=()=>`<a class="brand" href="#/" aria-label="Fridge Muse 首頁">${art('tomato','','',false)}<span>Fridge Muse</span></a>`;
const jump=(url,label,cls='',extra='')=>`<a class="${cls}" href="#/${url}" ${extra}>${label}</a>`;
const choose=(active)=>active?' is-on':'';
const pressed=(active)=>`aria-pressed="${!!active}"`;
const opt=(v,name,on)=>`<option value="${e(v)}"${on?' selected':''}>${e(name)}</option>`;
const when=t=>!t?'':t<0?`${-t} 分內`:t<60?`${t} 分鐘`:`${Math.floor(t/60)} 小時${t%60?' '+t%60+' 分':''}`;
const ribbon=(en,tw,level='h1')=>`<div class="ribbon"><${level} lang="en">${en}</${level}>${tw?`<span>${tw}</span>`:''}</div>`;
function head(en,tw,side='',level='h1',cls=''){
  return `<div class="section-heading ${cls}">${ribbon(en,tw,level)}${side?`<div class="heading-side">${side}</div>`:''}</div>`;
}
function empty(title,copy,buttons='',pic='lemon'){
  return `<div class="empty">${art(pic)}<h3>${title}</h3><p>${copy}</p>${buttons?`<div class="actions">${buttons}</div>`:''}</div>`;
}
function search(id,placeholder,value='',more=''){
  return `<div class="search">${icon('search',21)}<input type="search" id="${id}" value="${e(value)}" placeholder="${e(placeholder)}" aria-label="${e(placeholder)}" spellcheck="false" maxlength="180" enterkeyhint="search" autocomplete="off">${ib('wipe','x','清除搜尋',id,'clear-input',18,value?'':'hidden')}${more}</div>`;
}
function nav(){
  const q=state.page;
  const link=(name,label,classes='')=>jump(name,label,classes,([name].includes(q)||name==='recipes'&&['recipe','cook','recent'].includes(q)||name==='ingredients'&&q==='ingredient')?'aria-current="page"':'');
  const count=(n,cls='')=>n?`<b class="count ${cls}">${n>99?'99+':n}</b>`:'';
  return `${brand()}
    <nav class="primary-nav" aria-label="主要導覽">
      ${link('fridge','我的冰箱'+count(store.selected.size))}
      ${link('recipes','找食譜')}
      ${link('ingredients','食材圖鑑')}
      ${link('videos','影片廚房')}
      ${link('pizza','Pizza Club','pizza-nav')}
    </nav>
    <div class="top-tools">
      ${ib('quickSearch','search','全站搜尋','','top-search',22)}
      ${link('plan',icon('calendar',22)+'<span>菜單</span>','tool plan-tool')}
      ${link('saved',icon('bookmark',21)+'<span>收藏</span>'+count(store.saved.size,'tiny'),'tool saved-tool')}
      ${link('basket',icon('basket',22)+'<span>清單</span>'+count(store.pending,'tiny'),'tool bag-tool')}
      ${ib('menu','menu','開啟選單','','hamburger',24)}
    </div>`;
}
function footer(){
  return `<div class="footer-row">${brand()}<div class="footlinks">${jump('ingredients','食材圖鑑')}${jump('videos','影片廚房')}${jump('plan','一週菜單')}${jump('recent','最近看過')}${jump('sources','資料與來源')}${act('top','回頂端 '+icon('up',14),'link')}</div></div>
  <p class="footnote">${fmt(cat.menu.length)} 份食譜　·　${fmt(cat.foods.length)} 種食材　·　${fmt(FilmDB.films.length)} 支料理影片</p>`;
}
function foodTile(f,browse=false){
  const on=store.selected.has(f.n),used=cat.uses.get(f.n);
  const name=`<span class="food-pic">${art(f.pic)}<span class="tick">${icon(on?'check':'plus',17)}</span></span>
    <strong>${e(state.page==='home'&&f.n==='白米'?'生米':state.page==='home'&&f.n==='白飯'?'熟飯':Ideas.foodLabel(f.n))}</strong><small lang="en">${e(f.en)}</small>`;
  if(browse){
    return `<article class="food-cell dictionary${choose(on)}">${jump('ingredient/'+u(f.n),`<span class="food-pic">${art(f.pic)}</span><strong>${e(Ideas.foodLabel(f.n))}</strong><small lang="en">${e(f.en)}</small><span class="used">${used?fmt(used)+' 份食譜':'尚無收錄'} ${icon('chevron',14)}</span>`,'food-tile')}${ib('food',on?'check':'plus',(on?'移出冰箱 · ':'加入冰箱 · ')+f.n,f.n,'tick',17,pressed(on))}</article>`;
  }
  return act('food',name,`food-tile${choose(on)}`,f.n,`aria-label="${e(Ideas.foodLabel(f.n))}" ${pressed(on)}`);
}
function foodGrid(foods,browse=false,extra=''){
  return `<div class="food-grid ${extra}">${foods.map(f=>foodTile(f,browse)).join('')}</div>`;
}
function checkedChip(action,n,active,kind=''){
  return act(action,`${icon(active?'check':'plus',15)} ${e(action==='food'?Ideas.foodLabel(n):n)}`,`chip ${kind}${choose(active)}`,n,pressed(active));
}
function groupTabs(groups,chosen,action,first='全部'){
  return `<div class="pills" role="group" aria-label="分類">${[...(first!==null?['']:[]),...groups].map(t=>act(action,e(t||first),`pill${choose(t===chosen)}`,t,pressed(t===chosen))).join('')}</div>`;
}
function badge(r,hero=false){
  const on=store.saved.has(r.id);
  return act('save',icon('bookmark',hero?20:19,on)+(hero?(on?'已收藏':'收藏'):''),`save${hero?' btn subtle':' icon-btn'}${choose(on)}`,r.id,`aria-label="${on?'取消收藏':'收藏'} ${e(r.n)}" ${pressed(on)}`);
}
function illustrativeItems(r){
  const keys=cat.tags.get(r.id).names;
  const first=keys.filter(n=>!STAPLES.includes(n)&&!['調味料','辛香料'].includes(cat.food.get(n)?.group));
  const other=keys.filter(n=>!STAPLES.includes(n));
  return uniq([...first,...other,...keys].map(n=>cat.food.get(n)?.pic).filter(Boolean)).slice(0,3);
}
function imageOf(r,more=false){
  if(r.pic)return `<img class="plate" src="art/plates/${e(r.pic)}.webp" alt="${e(r.n)}插畫" ${more?'':'loading="lazy"'}>`;
  const pics=illustrativeItems(r);
  const hue=Array.from(r.id).reduce((s,t)=>s+t.charCodeAt(0),0)%9;
  return `<div class="still-life tone-${hue} size-${pics.length}" aria-label="食材插畫">${pics.map((p,i)=>art(p,'object obj-'+i,'',!more)).join('')}</div>`;
}
function card(r,compare=false){
  const displayTime=(compare||store.rice)?engine.match(r).time:r.time;
  const meta=[r.group,displayTime?when(displayTime):null].filter(Boolean);
  let note='',stamp='';
  if(compare){
    const m=engine.match(r);
    stamp=`<span class="stamp ${m.lacking?'':'all'}">${m.lacking?`缺 ${m.lacking} 項`:icon('check',15)+' 食材齊了'}</span>`;
    const names=m.lacking?m.missing:Ideas.cleanNames(m.have.map(n=>n==='白飯'&&m.prep?'白米':n));
    note=`<p class="match-text">${m.lacking?'還缺':'可用'} ${e(names.slice(0,3).map(Ideas.foodLabel).join('、'))}${names.length>3?'等':''}</p>`;
    if(m.prep)note+=`<small class="rice-hit">${icon('clock',14)} ${m.time?'含':'另加'}煮飯約 ${m.prep.range} 分</small>`;
    if(!m.prep&&m.lacking&&m.core.length>1)note+=`<small class="core-hit">用上 ${e(Ideas.cleanNames(m.core).slice(0,3).join('、'))}</small>`;
    if(m.check.length)note+=`<small class="check-subtype">請確認 ${e(m.check.slice(0,2).map(Ideas.foodLabel).join('、'))}</small>`;
    if(m.target.length)note+=`<small class="target-hit">${icon('star',13,true)} 先用 ${e(Ideas.cleanNames(m.target.map(n=>n==='白飯'&&m.prep?'白米':n)).slice(0,3).join('、'))}</small>`;
  }
  if(r.wait)note+=`<small class="rice-hit">${icon('clock',14)} ${e(Ideas.timingText(r))}</small>`;
  if(r.chilled&&!compare)note+=`<small class="rice-hit">${icon('fridge',14)} 原譜用冷飯</small>`;
  if(!compare&&store.rice&&engine.match(r).prep)note+=`<small class="rice-hit">${icon('clock',14)} ${displayTime?'含':'另加'}煮飯約 ${engine.match(r).prep.range} 分</small>`;
  return `<article class="recipe-card">
    ${jump('recipe/'+u(r.id),`<div class="card-pic">${imageOf(r)}${stamp}</div>
    <div class="card-data"><div class="card-flags">${e(meta.join(' · '))}${r.steps?' · 站內做法':''}</div>
    <h3>${e(r.n)}</h3>${note}
    <p class="byline">${e(cat.names[r.source])}${r.by?' · '+e(r.by):''}</p></div>`,'card-link')}
    ${badge(r)}
  </article>`;
}
function cards(rows,compare=false,cls=''){
  return `<div class="recipe-grid ${cls}">${rows.map(r=>card(r,compare)).join('')}</div>`;
}
const itemLink=n=>cat.food.has(n)?jump('ingredient/'+u(n),e(n),'link'):e(n);
function sourceAnchor(r,cls='',text='看原食譜'){
  return ext(r.url,text,'btn '+cls);
}
function lunchNote(){
  return `<details class="safety"><summary>${icon('info',17)} 剩菜怎麼留？ ${icon('down',17)}</summary>
    <p>熟食在 2 小時內冷藏。室溫超過 32°C 時，縮短至 1 小時。再加熱時，中心至少達 70°C。${ext('https://www.fda.gov.tw/tc/newsContent.aspx?cid=4&id=31422','食藥署')} · ${ext('https://www.fda.gov.tw/TC/faqContent.aspx?id=121&scid=129','高溫提醒')}</p>
    <p>剩飯盡量在 1 小時內冷卻、冷藏，24 小時內吃完，最多復熱一次。保存狀況不明就丟棄。${ext('https://www.gov.uk/government/publications/home-food-fact-checker/home-food-fact-checker','英國食品標準局')}</p>
  </details>`;
}
function ownedNames(){
  return [...store.selected].sort((a,b)=>Number(store.first.has(b))-Number(store.first.has(a)));
}
function stickyTray(){
  const sel=ownedNames(),n=sel.length;
  if(!n||!['home','fridge','ingredient','ingredients','pizza'].includes(state.page)||state.params.match)return '';
  return `<aside class="tray"><a href="#/fridge" class="tray-food" aria-label="查看已選食材">${sel.slice(0,3).map(n=>fig(n,'',false)).join('')}<span>已選 ${n} 項</span></a>${jump('recipes?match=1','看推薦 '+icon('arrow',18),'btn butter')}</aside>`;
}
function queryString(params){
  return new URLSearchParams(Object.entries(params).filter(([k,v])=>v!==''&&v!==false&&v!=null).map(([k,v])=>[k,v===true?'1':String(v)])).toString();
}
window.V={cat,store,engine,$,$$,e,u,fmt,pad,dateKey,routes,labels,state,icon,act,ib,ext,art,fig,brand,jump,choose,pressed,opt,when,ribbon,head,empty,search,nav,footer,foodTile,foodGrid,checkedChip,groupTabs,badge,illustrativeItems,imageOf,card,cards,itemLink,sourceAnchor,lunchNote,ownedNames,stickyTray,queryString};
})();
