/* Film links are deliberately passive until you click a YouTube link. Topic tags are separate from recipe ingredients. */
(() => {
'use strict';
const {STAPLES,PICKS,FOOD_GROUPS,RECIPE_GROUPS,FEATURED,FORMULAS,dough,uniq,fold,key}=Muse;
const {cat,store,engine,$,$$,e,u,fmt,pad,dateKey,routes,labels,state,icon,act,ib,ext,art,fig,brand,jump,choose,pressed,opt,when,ribbon,head,empty,search,nav,footer,foodTile,foodGrid,checkedChip,groupTabs,badge,illustrativeItems,imageOf,card,cards,itemLink,sourceAnchor,lunchNote,ownedNames,stickyTray,queryString}=V;
const {films,channels,day}=FilmDB;
const list=new Map(films.map(v=>[v.id,v])),groups=['飯與粥','海鮮','肉料理','蔬菜','蛋與豆腐','麵食','湯與鍋','披薩','基本功','點心與其他'];
const channel=v=>channels[v.src][0],watch=v=>'https://www.youtube.com/watch?v='+v.id;
const length=sec=>Math.floor(sec/60)+':'+pad(sec%60);
const short=raw=>key(raw).replace(/老饭骨/g,'老飯骨').replace(/鸡/g,'雞').replace(/鱼/g,'魚').replace(/饭/g,'飯').replace(/(youtube|の料理abc|料理影片|詹姆士的厨房)/g,'');
const variants={lao:'laofangu 國宴大師 老饭骨 老飯骨',masa:'masa masacooking masaの料理abc 日式',james:'詹姆士 james 鄭堅克',ooni:'ooni pizza 披薩'};
const hintTerms=new Map(films.map(v=>[v.id,[v.n,v.group,...v.topics,channel(v),...variants[v.src].split(' '),...v.topics.map(n=>cat.food.get(n)?.en)].map(short)]));
const focus=['鮭魚高麗菜奶油炊飯','紅燒魷魚片','手撕高麗菜','四種手法拉開麵糰'];
const decks={
  pan:{n:'清冰箱',desc:'炒飯、炒麵和剩麵糰',tests:['清冰箱','炒飯','剩麵糰','拌飯','烤飯糰','吐司披薩','泡飯','蛋包飯','燴飯']},
  skills:{n:'刀工與基本功',desc:'從切絲到片魚',tests:['刀工','切肉絲與','去魚骨','吊高湯','用法','含水率','烘焙百分比','補救','分割滾圓','四種手法','整形與','冷凍麵糰','拋轉']},
  pizza:{n:'披薩練習室',desc:'揉麵、拉餅、進爐',tests:['烘焙百分比','含水率','經典麵糰','分割滾圓','拉開','補救','整形與','用法','冷凍','底特律式烤','剩麵糰','瑪格麗特','臘腸披薩','披薩實作','隔夜佛卡夏','拿坡里']},
  rice:{n:'從生米開始',desc:'一鍋炊飯',tests:['炊飯','燜飯','抓飯']},
};
const isPizza=v=>v.group==='披薩';
function overlap(v,ingredient){
  return v.topics.some(t=>t===ingredient||cat.expanded.get(ingredient)?.has(t));
}
function browse(p={}){
  const topics=Array.from(store.selected);
  const tokens=(p.q||'').trim().split(/[、，,+＆&;\s]+/).filter(Boolean).map(t=>[short(t),cat.resolve(t)]);
  const deck=decks[p.deck];
  const rows=[];
  for(const [i,v] of films.entries()){
    if(p.station&&v.src!==p.station||p.genre&&v.group!==p.genre||p.saved&&!store.films.has(v.id)||p.duration&&v.sec>Number(p.duration)*60)continue;
    if(deck&&(p.deck==='pizza'&&v.src!=='ooni'||!deck.tests.some(t=>v.n.includes(t))))continue;
    let score=0;
    let fail=false;
    for(const [t,food] of tokens){
      const text=hintTerms.get(v.id);
      if(t===text[0])score+=70;
      else if(text[0].includes(t))score+=19;
      else if(food&&overlap(v,food))score+=15;
      else if(text.some(r=>r.includes(t)))score+=9;
      else {fail=true;break}
    }
    if(fail)continue;
    if(p.match){
      const shared=topics.filter(n=>overlap(v,n));
      if(!shared.length)continue;
      score+=shared.length*33+shared.filter(n=>store.first.has(n)).length*28+Math.min(shared.length/v.topics.length,1)*6;
    }
    if(p.deck==='pizza')score+=50-deck.tests.findIndex(t=>v.n.includes(t));
    if(!p.station&&!p.deck&&focus.includes(v.n))score+=10-focus.indexOf(v.n);
    rows.push({v,score:score-i/10000});
  }
  return rows.sort((a,b)=>b.score-a.score).map(o=>o.v);
}
const groupPics={'飯與粥':'白飯','海鮮':'魚','肉料理':'豬肉','蔬菜':'高麗菜','蛋與豆腐':'雞蛋','麵食':'麵條','湯與鍋':'高湯','披薩':'披薩麵糰','基本功':'紅蘿蔔','點心與其他':'麵粉'};
const defaults={'刀工與切絲':'紅蘿蔔','切肉絲與炒肉絲':'豬肉絲','去魚骨與片魚肉':'魚','清冰箱小菜':'小黃瓜','清冰箱颱風麵':'麵條','烘焙百分比':'高筋麵粉','轉披薩鏟的用法':'披薩','吊高湯':'高湯'};
const plateByName={'番茄炒蛋':'tomatoegg','番茄炒雞蛋':'tomatoegg','蔥燒豆腐':'braisedtofu','鹽燒鮭魚':'searedsalmon','三杯雞':'threecup','經典麵糰':'dough','柴燒美式臘腸披薩':'pepperoni','美式臘腸披薩實作':'pepperoni','日式凍豆腐':'','拿坡里披薩':'margherita'};
function visual(v){
  const plate=plateByName[v.n];
  if(plate)return `<img class="film-plate" src="art/plates/${plate}.webp" alt="" loading="lazy">`;
  const pics=uniq((v.topics.length?v.topics:[defaults[v.n]||groupPics[v.group]]).map(n=>cat.food.get(n)?.pic).filter(Boolean)).slice(0,2);
  return `<div class="film-still items-${pics.length}">${pics.length?pics.map(p=>art(p)).join(''):art('tomato')}</div>`;
}
function saveBtn(v){
  const active=store.films.has(v.id);
  return act('filmSave',icon('bookmark',19,active),'film-save icon-btn'+choose(active),v.id,`aria-label="${active?'取消收藏':'收藏影片'} ${e(v.n)}" title="${active?'取消收藏':'收藏影片'}" ${pressed(active)}`);
}
function link(v,cls=''){
  return `<article class="film-card station-${v.src} ${cls}">
    <a href="${watch(v)}" target="_blank" rel="noopener noreferrer" aria-label="在 YouTube 看 ${e(channel(v))}的${e(v.n)}，片長 ${length(v.sec)}">
      <div class="film-pic">${visual(v)}<i>${icon('play',14,true)}</i></div>
      <div class="film-info"><div class="film-meta"><span>${e(channel(v))}</span><small>${length(v.sec)}</small></div><h3>${e(v.n)} ${icon('open',14)}</h3></div>
    </a>
    ${saveBtn(v)}
  </article>`;
}
function shelf(rows,heading='Watch & cook',sub='跟著做',to='videos',note='影片在 YouTube 開啟，時間為片長。'){
  if(!rows.length)return '';
  return `<section class="film-shelf shelf">
    ${head(heading,sub,jump(to,'看更多影片 '+icon('arrow',17),'text-btn'),'h2')}
    <div class="film-grid">${rows.slice(0,4).map(v=>link(v)).join('')}</div>
    <p class="watch-note">${e(note)}</p>
  </section>`;
}
function byFood(n){
  const rows=films.filter(v=>overlap(v,n));
  return shelf(rows,'On screen','食材短片','videos?q='+u(n),'依影片主題挑選。片長與實際烹調時間不同。');
}
function variations(r){
  const t=cat.tags.get(r.id);
  if(!t)return [];
  const raw=key(r.n),base=raw.replace(/[\d()（）]/g,'');
  const main=t.need.filter(n=>cat.food.has(n)&&!['辛香料','調味料','瓶罐與醬料','烘焙與乾貨'].includes(cat.food.get(n).group)&&!['白飯','白米','雞蛋','奶油','麵條','高湯','食用油','牛奶','起司','豬肉','魚','雞肉','海鮮','絞肉'].includes(n));
  const scored=[];
  for(const v of films){
    const target=key(v.n);
    let score=0;
    if(base===target)score=150;
    else if(base.length>=3&&target.length>=3&&(target.includes(base)||base.includes(target)))score=90;
    else if(r.group==='披薩'){
      if(!isPizza(v))continue;
      if(/麵糰|餅皮/.test(r.n)&&/麵糰|餅皮/.test(v.n))score+=26;
      if(/拿坡里|那不勒斯|瑪格麗特/.test(r.n)&&/拿坡里|瑪格麗特/.test(v.n))score+=29;
      for(const b of ['底特律','芝加哥','臘腸','紐約','羅馬','海鮮','白披薩','薄皮','吐司','烤餃','西西里','剩麵糰','鑄鐵鍋','佛卡夏'])if(r.n.includes(b)&&v.n.includes(b))score+=42;
      if(v.src==='ooni'&&/拉開|轉披薩鏟|拿坡里|經典麵糰/.test(v.n))score+=8;
    }else if(!isPizza(v)){
      const common=main.filter(n=>overlap(v,n));
      const other=v.topics.filter(n=>t.need.includes(n)).length;
      if(common.length)score+=common.length*15+other*5+common.filter(n=>base.includes(n)).length*13;
      else if(other>=2)score+=10;
      if(score&&v.group===r.group)score+=6;
      if(score&&v.n.includes('與')&&v.n.length>=10)score-=8;
      if(score&&v.topics.some(n=>base.includes(n)&&n.length>=2))score+=6;
      if(score&&v.topics.some(n=>base.startsWith(n)))score+=20;
      if(score&&['湯','炊飯','炒飯','丼','燒','烤','蒸','涼拌','紅燒','糖醋','味噌','奶油'].some(s=>base.includes(s)&&v.n.includes(s)))score+=10;
    }
    if(score>0)scored.push({v,score});
  }
  return scored.sort((a,b)=>b.score-a.score).map(o=>o.v);
}
function recipe(r){
  const rows=variations(r);
  if(!rows.length)return '';
  const where=r.group==='披薩'?'videos?genre='+u('披薩'):'videos?q='+u(rows[0].topics.find(n=>cat.tags.get(r.id).all.has(n))||rows[0].n);
  return shelf(rows,'Also on video','相關教學',where,'影片是其他做法，材料與用量請分開看。時間為片長。');
}
function homepage(){
  const fridge=store.selected.size?browse({match:'1'}):[];
  return shelf(fridge.length>=3?fridge:browse(),'Watch & cook',fridge.length>=3?'冰箱裡的食材':'影片廚房',fridge.length>=3?'videos?match=1':'videos');
}
function discovery(mode,compare,p){
  if(!['recipes','pizza','ingredient'].includes(mode))return '';
  const specific=p.q||mode==='ingredient'&&state.item;
  const q=mode==='pizza'?{genre:'披薩',q:p.q||''}:specific?{q:specific}:compare?{match:'1'}:null;
  if(!q)return '';
  const rows=browse(q);
  if(!rows.length)return '';
  const sub=mode==='pizza'?'披薩教學':specific?'相關教學':'用冰箱食材看影片';
  return shelf(rows,'Watch & cook',sub,'videos?'+queryString(q),'影片依主題挑選，不套用食譜的時間與缺料條件。');
}
function controls(){
  const p=state.params;
  const filter=(k,v,n,cls='pill')=>act('filmFilter',n,cls+choose((p[k]||'')===v),k+'|'+v,pressed((p[k]||'')===v));
  const deckList=Object.entries(decks).map(([k,d])=>filter('deck',k,d.n,'film-theme')).join('');
  return `<div class="film-filters">
    <div class="video-search">${search('filmQ','找影片、食材、頻道',p.q)}
    <div class="filter-pair">
      ${store.selected.size?filter('match','1',icon('fridge',17)+'看我的食材','chip'):jump('fridge',icon('fridge',17)+'選食材','chip')}
      ${filter('saved','1',icon('bookmark',16,!!p.saved)+'已收藏 '+store.films.size,'chip')}
    </div></div>
    <div class="film-stations" role="group" aria-label="頻道">
      ${filter('station','','全部頻道','station-btn')}
      ${Object.entries(channels).map(([k,[n]])=>filter('station',k,e(n),'station-btn')).join('')}
    </div>
    <div class="video-facets">
      <div class="pills" role="group" aria-label="影片分類">${filter('genre','','全部')+groups.map(n=>filter('genre',n,n)).join('')}</div>
      <div class="film-durations">${filter('duration','','不限片長','duration-btn')}${filter('duration','5','5 分內','duration-btn')}${filter('duration','10','10 分內','duration-btn')}</div>
    </div>
    <div class="film-decks">${deckList}</div>
  </div>`;
}
function results(){
  const p=state.params,rows=browse(p),limit=state.recipesLimit;
  state.filmMatches=rows;
  const banner=p.deck?`<strong>${e(decks[p.deck].desc)} · </strong>`:'';
  const hasFilters=Object.keys(p).length;
  return `<div class="number-row" aria-live="polite"><span>${banner}${fmt(rows.length)} 支影片</span>${hasFilters?act('filmReset','清除篩選 '+icon('x',15),'text-btn'):'<small>點影片前往 YouTube，時間為片長。</small>'}</div>
    ${rows.length?`<div class="film-grid">${rows.slice(0,limit).map(v=>link(v)).join('')}</div>
    ${rows.length>limit?`<div class="film-more">${act('filmMore','更多影片 '+icon('down',18),'btn subtle')}</div>`:''}`:empty(p.saved&&!store.films.size?'還沒收藏影片':'目前沒有符合的影片',p.saved&&!store.films.size?'按影片旁的書籤，留到有空再看。':'試試其他食材，或放寬片長。',act('filmReset','全部影片','btn green'),'tomato')}
    <div class="cinema-credits"><p>依片名與主題分類。時間為影片長度，食材請以影片說明為準。連到 YouTube 後需網路。</p>
      <div class="chips">${Object.values(channels).map(([n,id])=>ext('https://www.youtube.com/channel/'+id,n+' 頻道','chip')).join('')}</div>
    </div>`;
}
function page(){
  return `<section class="film-page">
    <div class="cover pizza-hero film-hero">
      <img class="hero-art" src="art/wok.webp" alt="大火翻炒的高麗菜、蝦仁與雞蛋" fetchpriority="high">
      <div class="hero-text">
        <div class="kicker"><span class="sun" aria-hidden="true">✳</span> The video kitchen</div>
        <h1 lang="en">Watch <i>& cook.</i></h1>
        <p>今晚，跟誰學一道菜？</p>
        <div class="actions">${act('filmSurprise',icon('shuffle',18)+'抽一支影片','btn butter big')}${act('filmThemes','看主題 '+icon('down',17),'btn glass big')}</div>
      </div>
    </div>
    <div id="filmControls">${controls()}</div><div id="filmResults">${results()}</div>
  </section>`;
}
function quick(q){
  if(!q)return '';
  const rows=browse({q});
  if(!rows.length)return '';
  return `<p>影片廚房</p>${jump('videos?q='+u(q),`<div class="thumb film-quick">${icon('play',18,true)}</div><span>${e(rows[0].n)}<small>${e(channel(rows[0]))} · 共 ${fmt(rows.length)} 支相關影片</small></span>${icon('arrow',17)}`,'result-row')}`;
}
function openPick(){
  const rows=state.filmMatches||films;
  if(!rows.length){$('#filmResults')?.scrollIntoView({block:'start'});return}
  const fresh=rows.filter(v=>v!==state.lastPick);
  const v=fresh[Math.floor(Math.random()*fresh.length)]||rows[0];
  state.lastPick=v;
  Dialogs.show('video','今晚看這支',`<div class="single-film">${link(v)}</div><p>${e(v.group)} · ${e(channel(v))} · 片長 ${length(v.sec)}</p><div class="modal-actions">${rows.length>1?act('filmSurprise','再抽一支','btn subtle'):''}${ext(watch(v),'到 YouTube 看','btn green')}</div>`);
}
function about(){
  return `<h2>影片廚房</h2><p>${fmt(films.length)} 支料理影片，連到原頻道的 YouTube 頁面。${e(day)} 核對網址、標題、頻道與片長。能否播放依地區與頻道設定而異。主題標記只協助找片。</p>
    <a class="btn subtle" download="FridgeMuse-videos.csv" href="sources/videos.csv">影片來源表 · CSV ${icon('down',16)}</a>`;
}
function pizzaStrip(){
  return `<div class="film-link-row">${jump('videos?deck=pizza',icon('play',15,true)+'披薩練習室 · 從開麵到出爐 '+icon('arrow',16),'text-btn')}</div>`;
}
function savedLink(){
  return `<div class="saved-films">${jump('videos?saved=1',icon('play',16)+'收藏的影片 '+store.films.size+' '+icon('arrow',17),'text-btn')}</div>`;
}
window.Cinema={list,channels,groups,decks,browse,byFood,recipe,homepage,page,controls,results,quick,openPick,about,pizzaStrip,savedLink,discovery,saveBtn};
})();
