(() => {
'use strict';
const {STAPLES,PICKS,FOOD_GROUPS,RECIPE_GROUPS,FEATURED,FORMULAS,dough,uniq,fold,key}=Muse;
const {cat,store,engine,$,$$,e,u,fmt,pad,dateKey,routes,labels,state,icon,act,ib,ext,art,fig,brand,jump,choose,pressed,opt,when,ribbon,head,empty,search,nav,footer,foodTile,foodGrid,checkedChip,groupTabs,badge,illustrativeItems,imageOf,card,cards,itemLink,sourceAnchor,lunchNote,ownedNames,stickyTray,queryString}=V;
const modal=$('#overlay');
const dismiss=()=>{if(modal.open)modal.close();clean()};
function clean(){
  state.photo?.close();state.photo=null;
  state.parsed=null;state.modal='';state.photoNames=null;state.suggestions=null;
  document.documentElement.classList.remove('dialog-open');
  modal.className='';
  modal.innerHTML='';
}
modal.addEventListener('cancel',event=>{event.preventDefault();dismiss()});
modal.addEventListener('click',event=>{
  if(event.target!==modal)return;
  const rect=modal.getBoundingClientRect();
  if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dismiss();
});
function show(mode,title,body,cls=''){
  if(modal.open)dismiss();
  state.modal=mode;
  modal.className=cls;
  modal.innerHTML=`<div class="modal-heading"><h2 id="modalTitle">${title}</h2>${ib('dismiss','x','關閉','','close',20)}</div><div class="modal-body">${body}</div>`;
  document.documentElement.classList.add('dialog-open');
  modal.showModal();
  modal.scrollTop=0;
  const field=$('[data-initial]',modal);
  if(field)field.focus({preventScroll:true});
}
function menu(){
  show('menu','Menu',`<nav class="menu-options">${['home','fridge','recipes','ingredients','videos','pizza','plan','saved','basket','recent','sources'].map(k=>jump(k==='home'?'':k,e(routes[k])+icon('arrow',18))).join('')}</nav>`,'menu-modal');
}
function confirm(title,text,action,btn='確定'){
  show('confirm',title,`<p>${e(text)}</p><div class="modal-actions">${act('dismiss','取消','btn subtle','','data-initial')}${act(action,e(btn),'btn green')}</div>`);
}
function paste(){
  show('paste','整句輸入',`<p>中英文都可以，辨識後再確認食材。</p>
  <label class="writing"><textarea id="phrase" data-initial rows="3" maxlength="1200" placeholder="冰箱有兩顆蛋、三顆番茄和一碗剩飯"></textarea></label>
  ${act('example','試用範例 '+icon('arrow',16),'link')}
  <div id="phraseGuess" class="guess" aria-live="polite"></div>
  <div class="modal-actions">${act('pasteIn','加入冰箱','btn green wide','','disabled')}</div>`);
  state.parsed=new Set();state.words=[];
}
function readText(){
  const v=$('#phrase').value;
  const info=cat.parse(v);
  state.parsed=new Set(info.found);
  state.words=info.found;
  state.avoid=info.avoid;
  state.unknown=info.unknown;
  textResult();
}
function textResult(){
  const s=state.parsed;
  $('#phraseGuess').innerHTML=`${state.words.length?`<p>點一下取消勾選</p><div class="chips">${state.words.map(n=>checkedChip('word',n,s.has(n))).join('')}</div>`:$('#phrase').value?'<p>這次沒有認出食材，可以換個名稱。</p>':''}
    ${state.avoid?.length?`<p class="mini-hint">略過　${e(state.avoid.join('、'))}</p>`:''}
    ${state.unknown?.length?`<p class="mini-hint">未辨識　${e(state.unknown.join('、'))}</p>`:''}`;
  const b=$('[data-act="pasteIn"]');b.disabled=!s.size;b.textContent=s.size?'加入冰箱 · '+s.size:'加入冰箱';
}
function photo(){
  show('photo','拍照選食材',`<div id="cameraArea" class="camera-area">
    <div id="photoView" class="photo-view">
      <label class="upload-zone" for="file"><div>${icon('camera',36)}<b>選照片或拍一張</b><small>JPG、PNG、WebP · 22 MB 內</small></div></label>
    </div>
    <input id="file" type="file" accept="image/*" tabindex="-1" hidden>
    <div class="camera-opts">
      ${act('getFile',icon('upload',17)+'選擇照片','btn subtle small')}
      ${act('sample',icon('play',15)+'試用示範照片','btn green small')}
    </div>
    <div id="photoNote" class="photo-note" role="status">照片留在這個分頁。請盡量拍清楚、避免遮擋。</div>
    <div id="photoNames" class="chips guess"></div>
    <div id="photoCorrection" hidden>
      ${search('photoInput','漏了什麼？手動補上')}
      <div class="chips corrections" id="photoMore"></div>
    </div>
    <div class="modal-actions">${act('photoIn','確認後加入冰箱','btn green wide','','disabled')}</div>
    <p class="muted">AI 只比對常見品項，請確認勾選結果。無法判斷新鮮度。</p></div>`,'photo-dialog');
  state.photoNames=new Set();state.suggestions=[];
  const view=$('#photoView');
  view.addEventListener('dragover',ev=>{ev.preventDefault();view.classList.add('drag')});
  view.addEventListener('dragleave',()=>view.classList.remove('drag'));
  view.addEventListener('drop',ev=>{ev.preventDefault();view.classList.remove('drag');const f=ev.dataTransfer.files[0];if(f)openPhoto(f)});
}
function showCandidates(){
  const picked=state.photoNames;
  $('#photoNames').innerHTML=state.suggestions.map(n=>checkedChip('guess',n,picked.has(n))).join('');
  const b=$('[data-act="photoIn"]');
  b.disabled=!picked.size||!!state.photo?.busy;
  b.textContent=picked.size?'加入冰箱 · '+picked.size:'請選擇食材';
}
function manual(){
  const v=$('#photoInput').value.trim();
  $('#photoMore').innerHTML=v?cat.foodQuery(v).filter(f=>!state.photoNames.has(f.n)).slice(0,6).map(f=>checkedChip('correct',f.n,false)).join('')||'<small>沒有其他符合的食材</small>':'';
}
async function openPhoto(file){
  if(state.modal!=='photo'||!file)return;
  state.photo?.close();
  const photo=state.photo=new PhotoScanner();
  state.photoNames.clear();state.suggestions=[];showCandidates();
  $('#photoNote').textContent='正在開啟照片…';
  try{
    await photo.open(file);
    if(state.photo!==photo)return;
    const c=photo.canvas;
    $('#photoView').replaceChildren(c);
    c.setAttribute('aria-label','選取的照片，點選局部可重新辨識');
    c.addEventListener('click',ev=>{
      if(photo.busy||state.photo!==photo)return;
      const rect=c.getBoundingClientRect();
      const point=[(ev.clientX-rect.left)/rect.width,(ev.clientY-rect.top)/rect.height];
      scanPhoto(photo,point);
    });
    $('#photoCorrection').hidden=false;
    $('#photoInput').value='';manual();
    await scanPhoto(photo);
  }catch{
    if(state.photo!==photo)return;
    $('#photoView').innerHTML=`<div class="upload-zone">${icon('camera',30)}</div>`;
    $('#photoNote').textContent='無法讀取照片。請改用 22 MB 內的 JPG 或 PNG。';
    $('#photoCorrection').hidden=false;
  }
}
async function scanPhoto(photo,point=null){
  const note=$('#photoNote'),submit=$('[data-act="photoIn"]');
  submit.disabled=true;
  note.innerHTML=`<span class="spinner"></span>${point?'重看選取範圍…':'準備本機辨識…'}`;
  try{
    const candidates=await photo.scan((done,total)=>{
      if(state.photo===photo)note.innerHTML=`<span class="spinner"></span> 比對中　${done} / ${total}`;
    },point);
    if(state.photo!==photo)return;
    const names=uniq(candidates.map(x=>cat.resolve(x.label)).filter(Boolean));
    state.suggestions=uniq([...(point?names:[]),...state.suggestions,...names]);
    if(!point)for(const n of names)state.photoNames.add(n);
    note.textContent=point?(names.length?'局部候選　'+names.join('、')+'。點選下方食材加入。':'這一區看不清楚，請換個位置或手動補上。'):names.length?'點標籤修正，或點照片局部再看一次。':'看不清楚。點照片局部重試，或手動補上。';
    showCandidates();
  }catch{
    if(state.photo!==photo)return;
    note.textContent='這個瀏覽器無法執行辨識。可手動加入，或用新版 Chrome、Edge 再試。';
    showCandidates();
  }
}
function math(){
  const [kind,count,weight,yeast]=state.dough;
  const f=FORMULAS[kind];
  show('dough','麵糰換算',`<div id="doughTabs">${groupTabs(FORMULAS.map(o=>o.label),f.label,'doughKind',null)}</div>
    <div class="math-args">
      <label>顆數<input id="balls" type="number" min="1" max="100" step="1" value="${count}" inputmode="numeric"></label>
      <label>每顆（g）<input id="weight" type="number" min="60" max="1500" step="any" value="${weight}" inputmode="decimal"></label>
      <label>酵母<select id="yeast">${f.yeast.map((_,i)=>opt(i,['活性乾酵母','速發酵母','新鮮酵母'][i],i===yeast)).join('')}</select></label>
    </div>
    <div id="math" aria-live="polite"></div>
    <p class="mini-hint">只換算麵糰，百分比以麵粉重量為基準。發酵與烘烤看原譜。</p>
    <div class="modal-actions">${ext(cat.byId.get(f.origin).url,'Ooni 原配方')}${jump('recipe/'+f.origin,'看完整材料 '+icon('arrow',16),'btn subtle small')}</div>`,'math-modal');
  calc();
}
function calc(){
  const x=state.dough;
  const numbers=[$('#balls').valueAsNumber,$('#weight').valueAsNumber,Number($('#yeast').value)];
  const table=dough(x[0],...numbers);
  if(!table){$('#math').innerHTML='<p class="math-error">請填 1–100 顆，每顆 60–1,500 g。</p>';return}
  state.dough=[x[0],...numbers];
  const precision=n=>Number(n.toFixed(n<10?2:1));
  $('#math').innerHTML=`<div class="math-totals"><div><small>總麵糰</small><b>${fmt(precision(table.total))} g</b></div><div><small>含水率</small><b>${precision(table.hydration)}%</b></div></div>
    <table><thead><tr><th>材料</th><th>烘焙百分比</th><th>重量</th></tr></thead><tbody>${table.rows.map(row=>`<tr><td>${row.n}</td><td>${precision(row.percent)}%</td><td>${fmt(precision(row.amount))} g</td></tr>`).join('')}</tbody></table>`;
}
function schedule(id){
  const r=cat.byId.get(id);
  if(!r)return;
  const from=dateKey(),last=new Date();last.setDate(last.getDate()+365);
  show('schedule','排入菜單',`<p>${e(r.n)}</p>
    <form id="scheduleForm" data-id="${e(id)}"><label>日期<input id="planDate" type="date" value="${from}" min="${from}" max="${dateKey(last)}" required></label><div class="modal-actions">${jump('plan','查看一週菜單','link')}<button type="submit" class="btn green">加入</button></div></form>`);
}
function dayPick(date){
  show('dayPick',`${e(date.slice(5).replace('-',' / '))} 選一道`,`${search('dayQ','搜尋食譜')}<div class="modal-results" id="dayList"></div>`);
  state.picking=date;
  $('#dayQ').focus();dayResults();
}
function dayResults(){
  const q=$('#dayQ').value;
  const own=q?engine.results({q}):uniq([...engine.base('saved'),...(store.selected.size?engine.results({match:true}):[]),...cat.menu]);
  const r=own.filter(r=>!store.timeline.some(v=>v[0]===state.picking&&v[1]===r.id)).slice(0,16);
  $('#dayList').innerHTML=(q?'':'<p>收藏與推薦</p>')+r.map(r=>act('dayAdd',`<div class="thumb">${imageOf(r)}</div><span>${e(r.n)}<small>${e(cat.names[r.source])}</small></span>${icon('plus',18)}`,'result-row',r.id)).join('')+(r.length?'':'<p>沒有符合的食譜。</p>');
}
function find(){
  show('find','搜尋',`${search('quickQ','食材、料理、頻道或來源')}<div class="modal-results" id="quickResults"></div>`);
  $('#quickQ').focus();findResults();
}
function findResults(){
  const q=$('#quickQ').value.trim(),fs=q?cat.foodQuery(q).slice(0,6):cat.top.slice(0,6);
  const rows=(q?engine.results({q}):cat.menu).slice(0,6);
  $('#quickResults').innerHTML=`${fs.length?`<p>食材圖鑑</p><div class="chips">${fs.map(f=>jump('ingredient/'+u(f.n),e(f.n),'chip')).join('')}</div>`:''}
  ${Cinema.quick(q)}<p>${q?'相關食譜':'熱門食譜'}</p>${rows.map(r=>jump('recipe/'+u(r.id),`<div class="thumb">${imageOf(r)}</div><span>${e(r.n)}<small>${e(cat.names[r.source])}</small></span>${icon('arrow',17)}`,'result-row')).join('')}
  ${!rows.length?'<p>沒有符合的食譜，試試其他名稱。</p>':jump('recipes'+(q?'?q='+u(q):''),'展開所有結果 '+icon('arrow',16),'text-btn')}`;
}
function noteItem(n){
  show('note','採買備註',`<form id="noteForm" data-name="${e(n)}"><label>${e(n)}<input id="itemNote" value="${e(store.basket.get(n).note)}" placeholder="數量或備註" maxlength="70" data-initial></label><div class="modal-actions"><button class="btn green" type="submit">儲存</button></div></form>`);
}
function manualCopy(text){
  show('copy','複製清單',`<p>已選取文字，可按 Ctrl + C 或長按複製。</p><textarea class="manual-copy" readonly rows="8" data-initial>${e(text)}</textarea>`);
  $('.manual-copy').select();
}
function timer(){
  show('timer','廚房計時器',`<form id="timerForm"><div class="clock-inputs">
      <label>分鐘<input id="setMin" type="number" min="0" max="600" step="1" value="5" inputmode="numeric" required></label>
      <label>秒<input id="setSec" type="number" min="0" max="59" step="1" value="0" inputmode="numeric" required></label></div>
    <div class="chips">${[1,3,5,10,15].map(t=>act('minutes',t+' 分','chip',t)).join('')}</div>
    <p class="mini-hint">保留分頁，時間到會在頁面上提醒。${state.clock?'開始後會取代進行中的計時。':''}</p>
    <div class="modal-actions"><button class="btn green wide" type="submit">開始計時</button></div></form>`);
}
window.Dialogs={modal,show,dismiss,menu,confirm,paste,readText,textResult,photo,showCandidates,manual,openPhoto,math,calc,schedule,dayPick,dayResults,find,findResults,noteItem,manualCopy,timer};
})();
