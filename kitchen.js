/* Fridge Muse • catalogue, pantry, matching & baker's math. No network or user tracking. */
(() => {
'use strict';
const uniq=a=>Array.from(new Set(a));
const fold=v=>String(v??'').normalize('NFKC').toLowerCase().trim()
  .replaceAll('蕃茄','番茄').replaceAll('西红柿','番茄').replaceAll('西紅柿','番茄')
  .replaceAll('土司','吐司').replaceAll('起士','起司').replaceAll('比薩','披薩')
  .replaceAll('匹薩','披薩').replaceAll('葱','蔥').replaceAll('雞蛋仔餅','雞蛋仔')
  .replaceAll('麵團','麵糰').replaceAll('姜','薑').replaceAll('台灣','臺灣')
  .replaceAll('胡蘿蔔','紅蘿蔔').replaceAll('粟米','玉米').replaceAll('鷄','雞')
  .replaceAll('雞蛋液','蛋液').replaceAll('–','-');
const keyCache=new Map();
const key=v=>{
  if(v==null||v==='')return '';
  const known=keyCache.get(v);if(known!==undefined)return known;
  const token=fold(v).replace(/[\s'’.\-()、，,]+/g,'');
  if(typeof v==='string'&&v.length<85&&keyCache.size<76000)keyCache.set(v,token);
  return token;
};
const split=v=>uniq(fold(v).split(/[,，、+&;；\n]+/).map(s=>s.trim()).filter(Boolean));
const STAPLES=['水','鹽','糖','食用油'];
const PICKS=['番茄','雞蛋','白米','白飯','高麗菜','豆腐','鮭魚','洋蔥'];
const FOOD_GROUPS=['熟食與剩菜','蔬菜','蛋奶豆製品','肉類','海鮮','穀物與麵包','菇菌與海藻','冷凍與加工','辛香料','調味料','瓶罐與醬料','水果與堅果','烘焙與乾貨'];
const RECIPE_GROUPS=['家常菜','飯與粥','麵食','早午餐','湯與鍋','涼拌沙拉','小吃','甜點飲品','披薩','醬料基底'];
const FEATURED=['h2130948c0f','yB01-1079','k1413','omargherita-pizza','lcorn-and-egg-drop-soup','yG01-536','h20f6144a04','othe-classic-pepperoni-pizza','yA02-1085','ohawaiian-pizza','oclassic-pizza-dough','yB03-0792'];
const PIZZA_FIRST=['omargherita-pizza','othe-classic-pepperoni-pizza','ohawaiian-pizza','oclassic-pizza-dough','acrispy-cheesy-pan-pizza-recipe','oclassic-pizza-sauce','vtoast','ffrittata'];
class Catalogue {
  constructor(db) {
    this.db=db;
    this.names=db.names;
    this.food=new Map(db.foods.map(f=>[f.n,f]));
    this.byId=new Map(db.recipes.map(r=>[r.id,r]));
    this.alias=new Map();
    this.tags=new Map();
    this.starts=new Map();
    this.index=new Map();
    this.expanded=new Map();
    this.terms=new Map();
    for (const f of db.foods) this.alias.set(key(f.n),f.n);
    for (const f of db.foods){
      const names=uniq([f.n,f.en,...f.aliases].map(key).filter(Boolean));
      this.terms.set(f.n,names);
      for(const a of names) if(!this.alias.has(a))this.alias.set(a,f.n);
      this.expanded.set(f.n,this.ancestors(f.n));
      this.index.set(f.n,[]);
    }
    for(const [a,n] of Object.entries({'剩飯':'白飯','隔夜飯':'冷藏白飯','熟飯':'白飯','白米飯':'白飯','冷飯':'冷藏白飯','剩米飯':'白飯','飯':'白飯','隔夜白飯':'冷藏白飯','剩下的飯':'白飯','剩下的白飯':'白飯','leftoverrice':'白飯','cookedrice':'白飯','roastchicken':'烤雞','蛋':'雞蛋','雞胸':'雞胸肉','tomatoes':'番茄','蔥花':'青蔥','西蘭花':'青花菜','蒜':'蒜頭','egg':'雞蛋','eggs':'雞蛋','油':'食用油','生米':'白米','生大米':'白米','生的白米':'白米','未煮的白米':'白米','黑胡椒粉':'黑胡椒','白胡椒粉':'白胡椒','白胡椒末':'白胡椒','生鮭魚':'鮭魚','帶皮鮭魚':'鮭魚','剩下的白米飯':'白飯','冰的白飯':'冷藏白飯','沒煮的飯':'白米','還沒煮的飯':'白米','未煮的飯':'白米','沒煮的白米':'白米','白米還沒煮':'白米','白米沒煮':'白米','生的飯':'白米','剛煮的飯':'白飯','熟的飯':'白飯','胡椒黑的':'黑胡椒','胡椒白的':'白胡椒','pepper powder':'胡椒粉'}))if(this.food.has(n))this.alias.set(key(a),n);
    for (const [a,n] of this.alias) {
      if(/^[a-z0-9]{1,2}$/.test(a)||['有','和','個','熱','汁','片','菜','天','根','粒','水份','無','其他','餡','料','種','心'].includes(a))continue;
      if(!this.starts.has(a[0]))this.starts.set(a[0],[]);
      this.starts.get(a[0]).push([a,n]);
    }
    for(const list of this.starts.values())list.sort((a,b)=>b[0].length-a[0].length);
    for (const [i,r] of db.recipes.entries()){
      const need=uniq(r.items.filter(x=>!x[3]).map(x=>x[0]));
      const optional=uniq(r.items.filter(x=>x[3]).map(x=>x[0])).filter(n=>!need.includes(n));
      const names=uniq([...need,...optional]);
      for(const n of names)this.index.get(n)?.push(r);
      const all=new Set(names.flatMap(n=>[...(this.expanded.get(n)||[n])]));
      const title=[r.n,r.en,r.sourceName].filter(Boolean).map(key);
      const feat=FEATURED.indexOf(r.id);
      const sort=(feat>=0?1500-feat*30:0)+(r.pic?160:0)+(r.steps?130:0)+(r.time&&Math.abs(r.time)<=30?8:0)-.21*need.length-i*.00015;
      this.tags.set(r.id,{need,optional,names,all,title,sort,i});
    }
    this.menu=[...db.recipes].sort((a,b)=>this.tags.get(b.id).sort-this.tags.get(a.id).sort);
    this.pizzas=this.menu.filter(r=>r.group==='披薩').sort((a,b)=>(PIZZA_FIRST.includes(a.id)?PIZZA_FIRST.indexOf(a.id):99)-(PIZZA_FIRST.includes(b.id)?PIZZA_FIRST.indexOf(b.id):99));
    this.cookCount=this.menu.reduce((v,r)=>v+!!r.steps,0);
    this.uses=new Map();
    for (const f of db.foods) this.uses.set(f.n,this.forFood(f.n).length);
    this.foods=[...db.foods].sort((a,b)=>Number(!this.uses.get(a.n))-Number(!this.uses.get(b.n)));
    this.top=uniq([...PICKS,'黑胡椒','白胡椒','雞胸肉','香菇','豆皮','魷魚','青蔥','紅蘿蔔','馬鈴薯','豬絞肉','蒜頭','鮭魚','蝦仁','吐司','起司','青花菜','牛奶','茄子','火腿','麵條','烤雞','泡菜','醬油','奶油','玉米','小黃瓜','雞腿','鮪魚罐頭','豆干','洋菇','香油','薑','黑胡椒','義大利麵']).map(n=>this.food.get(n)).filter(Boolean);
  }
  ancestors(n,visited=new Set()){
    if(visited.has(n))return visited;
    visited.add(n);
    for(const z of this.food.get(n)?.parents||[])this.ancestors(z,visited);
    return visited;
  }
  resolve(s){return this.alias.get(key(s))}
  forFood(n){
    const out=new Set();
    for (const a of this.expanded.get(n)||[n])for(const r of this.index.get(a)||[])out.add(r);
    return [...out];
  }
  pairs(n,limit=8){
    const hits=new Map();
    for(const r of this.forFood(n))for(const m of this.tags.get(r.id).need){
      if(!this.food.has(m)||this.expanded.get(n)?.has(m)||STAPLES.includes(m))continue;
      hits.set(m,(hits.get(m)||0)+1);
    }
    return [...hits].sort((a,b)=>b[1]-a[1]).slice(0,limit);
  }
  foodQuery(q,group='',list=null){
    const norm=key(q),exact=this.alias.get(norm);
    const aliases={
      '米':['白米','白飯','冷藏白飯','糙米','糯米','蓬萊米','長米','茉莉香米','義大利米','紫米','胚芽米'],
      '生米':['白米','蓬萊米','在來米','茉莉香米','長米','印度香米','糙米','糯米','紫米','五穀米','義大利米'],
      '白米':['白米','蓬萊米','長米','茉莉香米','珍珠米','在來米','印度香米'],
      '飯':['白飯','冷藏白飯','冷凍白飯','糙米飯','糯米飯','炒飯','白粥'],
      '胡椒':['黑胡椒','白胡椒','胡椒粉','黑胡椒粒','白胡椒粒','粗黑胡椒','胡椒鹽','黑胡椒鹽','白胡椒鹽','胡椒粒','綠胡椒粒','彩色胡椒粒','紅胡椒','黑胡椒醬'],
      '白胡椒':['白胡椒','白胡椒粒','白胡椒鹽'],'黑胡椒':['黑胡椒','黑胡椒粒','粗黑胡椒','黑胡椒鹽','黑胡椒醬'],
      '豆腐':['豆腐','板豆腐','嫩豆腐','雞蛋豆腐','傳統豆腐','油豆腐','凍豆腐','豆皮'],
    };
    const special={'米飯':'飯','rice':'米','pepper':'胡椒','熟飯':'飯','白飯':'飯','剩飯':'飯','peppercorn':'胡椒','米粒':'生米','rawrice':'生米','uncookedrice':'生米','cookedrice':'飯','黑白胡椒':'胡椒','胡椒粉':'胡椒'}[norm];
    const preferred=aliases[special||norm];
    const base=list||(!norm&&group==='常用'?this.top:!group&&!norm?[...this.top,...this.foods.filter(f=>!this.top.includes(f))]:this.foods);
    const options=base.filter(f=>!group||group==='常用'||f.group===group);
    if(!norm)return options;
    return options.map(f=>{
      const terms=this.terms.get(f.n);
      if(Array.isArray(preferred)&&preferred.includes(f.n))return [f,-100+preferred.indexOf(f.n)];
      if((norm==='生米'||norm==='白米')&&f.n==='花生')return [f,6];
      const score=exact===f.n?0:terms[0].startsWith(norm)?1:terms[1]?.startsWith(norm)?2:
        terms[0].includes(norm)?3:terms.some(t=>t.startsWith(norm))?4:terms.some(t=>t.includes(norm))?5:6;
      return [f,score];
    }).filter(v=>v[1]<6).sort((a,b)=>a[1]-b[1]).map(v=>v[0]);
  }
  /* Scan one list at a time, prefer longest food names. No new foods without confirmation. */
  parse(v){
    const found=[],avoid=[],unknown=[];
    const pieces=fold(v).slice(0,1200).replace(/\b(and|plus)\b/g,',').replace(/(?:還沒|尚未|未|沒)煮(?:過|熟)?的(?:白米飯|白飯|白米|米飯|米|飯)/g,'生米').replace(/黑白胡椒(粒|粉)?/g,(_,part)=>'黑胡椒'+(part||'')+'和白胡椒'+(part||'')).replace(/(?:還有|我有)?(黑|白)(?:跟|和|及)(白|黑)胡椒(粒|粉)?/g,(_,a,b,p)=>a+'胡椒'+(p||'')+'和'+b+'胡椒'+(p||'')).split(/[，,、。.\n;；!！?？+&/]+/);
    for(let part of pieces){
      let raw=part.trim();
      if(!raw)continue;
      let s=raw.replace(/[-'’\s]/g,'');
      let negative=false,tokens=0;
      for(let pos=0;pos<s.length;){
        let left=s.slice(pos);
        const minus=left.match(/^(?:不要放|不想要|不想吃|不喜歡|沒有|沒剩|沒了|沒買|不吃|避免|不要|不放|不加|排除|不含|不能吃|缺少|缺|沒有了|没|無|沒|without|no(?=[a-z]))/);
        if(minus){pos+=minus[0].length;negative=true;continue}
        const plus=left.match(/^(?:冰箱裡面|冰箱裏|冰箱裡|冰箱|手邊|只剩下|剩下了|還有|只有|剩下|我有|我想用|我家有|但有|以及|還剩|剩了|放了|有|另外有|另外|再加上|還放了|還有些|再來|大約|一些|些許|一點點|一點|少許|一把|半顆)/);
        if(plus){if(/有|剩|加上/.test(plus[0]))negative=false;pos+=plus[0].length;continue}
        let match=(this.starts.get(s[pos])||[]).find(([a])=>{
          if(!left.startsWith(a))return false;
          if (/[a-z]/.test(a[0])&&/[a-z]/.test(s[pos-1]||'')&&!/\s/.test(raw))return false;
          if (/[a-z]$/.test(a)&&/[a-z]/.test(s[pos+a.length]||'')&&!/\s/.test(raw))return false;
          return true;
        });
        if(match){
          let [a,n]=match;
          const suffix=left.slice(a.length);
          const notHere=/^(?:吃完了?|沒有了?|沒了|用完了?|不要|不夠|過期|壞了)/.test(suffix);
          (negative||notHere?avoid:found).push(n);tokens++;pos+=a.length;
          if(notHere)pos+=suffix.match(/^(?:吃完了?|沒有了?|沒了|用完了?|不要|不夠|過期|壞了)/)[0].length;
        } else pos++;
      }
      if(!tokens&&raw.length<55)unknown.push(raw);
    }
    return{found:uniq(found).filter(n=>!avoid.includes(n)),avoid:uniq(avoid),unknown:uniq(unknown)};
  }
  searchFields(r,data){
    if(!data.fields){
      const namesIndex=[];
      for(const n of data.all){
        namesIndex.push(key(n));
        const en=this.food.get(n)?.en;
        if(en)namesIndex.push(key(en));
      }
      data.fields=[...namesIndex,...r.items.map(x=>key(x[1])),key(r.group),key(r.sub),key(this.names[r.source]),...(r.methods||[]).map(key)];
    }
    return data.fields;
  }
  recipeQuery(q) {
    const tokens=split(q).flatMap(t=>{
      if(this.resolve(t)||t.includes(' ' )&&this.menu.some(r=>this.tags.get(r.id).title.some(z=>z.includes(key(t)))))return [t];
      return t.split(/\s+/);
    }).map(t=>[key(t),this.resolve(t)]).filter(z=>z[0]);
    return r=>{
      const data=this.tags.get(r.id);
      let score=0;
      for(const [t,n] of tokens){
        if(data.title.includes(t))score+=50;
        else if(data.title.some(z=>z.startsWith(t)))score+=25;
        else if(data.title.some(z=>z.includes(t)))score+=17;
        else if(n&&data.all.has(n))score+=12;
        else if(this.searchFields(r,data).some(z=>z.includes(t)))score+=5;
        else return -1;
      }
      return score;
    }
  }
}
class KitchenStore{
  static KEY='fridgemuse.kitchen.v1';
  constructor(c){
    this.c=c;
    this.memory=false;
    let state={};
    try{state=JSON.parse(localStorage.getItem(KitchenStore.KEY)||'{}')||{}}catch{this.memory=true}
    const arr=k=>Array.isArray(state[k])?state[k]:[];
    this.rice=['pot','cooker'].includes(state.rice)?state.rice:'';
    this.films=new Set(arr('films').filter(k=>/^[a-zA-Z0-9_-]{11}$/.test(k)));
    this.selected=new Set(arr('selected').filter(n=>c.food.has(n)));
    this.first=new Set(arr('first').filter(n=>this.selected.has(n)));
    this.staples=new Set(Array.isArray(state.staples)?state.staples.filter(n=>STAPLES.includes(n)):STAPLES);
    this.saved=new Set(arr('saved').filter(id=>c.byId.has(id)));
    this.basket=new Map();
    for(const row of arr('basket')){
      if(!row||typeof row.n!=='string'||!row.n.trim())continue;
      this.basket.set(row.n,{n:row.n,done:!!row.done,note:typeof row.note==='string'?row.note.slice(0,70):'',recipes:uniq((Array.isArray(row.recipes)?row.recipes:[]).filter(id=>c.byId.has(id)))});
    }
    this.recent=arr('recent').filter(id=>c.byId.has(id)).slice(0,12);
    this.timeline=Array.isArray(state.timeline)?state.timeline.filter(x=>Array.isArray(x)&&c.byId.has(x[1])&&/^\d{4}-\d{2}-\d{2}$/.test(x[0])).slice(-200):[];
    if(!this.selected.has('白米'))this.rice='';
    this.rev=0;
  }
  snapshot(){
    return {rice:this.rice,films:[...this.films],selected:[...this.selected],first:[...this.first],staples:[...this.staples],saved:[...this.saved],basket:[...this.basket.values()].map(v=>({...v,recipes:[...v.recipes]})),recent:[...this.recent],timeline:this.timeline.map(x=>[...x])};
  }
  save(){
    if(!this.selected.has('白米'))this.rice='';
    this.rev++;
    try{localStorage.setItem(KitchenStore.KEY,JSON.stringify(this.snapshot()));this.memory=false}catch{this.memory=true}
    if(typeof document!=='undefined'&&document.getElementById('localWarn'))document.getElementById('localWarn').hidden=!this.memory;
  }
  restore(v){
    for(const k of ['selected','first','staples','saved','films'])if(v[k])this[k]=new Set(v[k]);
    if(v.basket)this.basket=new Map(v.basket.map(row=>[row.n,row]));
    if(v.timeline)this.timeline=v.timeline;
    if('rice' in v)this.rice=v.rice;
    this.save();
  }
  add(names){for(const n of names)if(this.c.food.has(n))this.selected.add(n);this.save()}
  toggle(n){
    if(!this.c.food.has(n))return;
    if(this.selected.has(n)){this.selected.delete(n);this.first.delete(n)}
    else this.selected.add(n);
    this.save();
  }
  toggleIn(k,n){
    if((k==='saved'&&this.c.byId.has(n))||(k==='first'&&this.selected.has(n))||(k==='staples'&&STAPLES.includes(n))){
      if(!this[k].delete(n))this[k].add(n);
      this.save();
    }
  }
  remember(id){
    if(this.recent[0]===id||!this.c.byId.has(id))return;
    this.recent=[id,...this.recent.filter(k=>k!==id)].slice(0,12);
    this.save();
  }
  put(n,id=null,note=''){
    n=n.trim().slice(0,64);if(!n)return false;
    const row=this.basket.get(n)||{n,done:false,note:'',recipes:[]};
    let changed=!this.basket.has(n)||row.done||!!note||!!id&&!row.recipes.includes(id);
    if(id&&this.c.byId.has(id)&&!row.recipes.includes(id))row.recipes.push(id);
    if(note)row.note=note.trim().slice(0,70);
    row.done=false;
    this.basket.set(n,row);
    return changed;
  }
  shop(r,missing){
    let changed=0;
    for(const n of missing)changed+=Number(this.put(n,r.id));
    this.save();return changed;
  }
  purchase(){
    let count=0,added=0;
    for(const {n,done} of this.basket.values())if(done){
      const food=this.c.resolve(n);
      if(food&&!this.selected.has(food)){this.selected.add(food);added++}
      this.basket.delete(n);count++;
    }
    this.save();return {count,added};
  }
  get pending(){return [...this.basket.values()].filter(x=>!x.done).length}
}
const RICE_MODES={
  cooker:{id:'hcf3dabc066',name:'電子鍋',extra:45,range:'40–45'},
  pot:{id:'h65d4c06a5b',name:'厚底鍋',extra:25,range:'25'}
};
const BASIC=/^(?:軟粥|濃粥|稀飯|小米粥|清粥|五穀米飯|白米粥|原味稀飯|薏仁飯|糙米飯|白米飯|原味白飯|茶香飯|荷包蛋|茶葉蛋|水煮蛋|白煮蛋|燙青菜|煎蛋|炒雞蛋|白飯|米飯|乾煎雞蛋|蒸蛋|簡單煎蛋|蛋花|白粥|冷飯煮成粥|電子鍋煮白飯|厚底鍋煮白飯|煮白飯|水煮雞蛋|清炒蛋|煎荷包蛋|蛋皮|白吐司|烤吐司|糖心蛋|太陽蛋|煎雞蛋|水波蛋|滷蛋|溏心蛋|糖漿|蔥油|辣油|蒜油|炸蒜片|蒸白飯|炒蛋|清蒸白飯|白飯煮粥|白飯煮稀飯)$/;
const MAIN_GROUPS=new Set(['蛋奶豆製品','肉類','海鮮','蔬菜','熟食與剩菜','穀物與麵包','菇菌與海藻','冷凍與加工']);
const TASTES=new Set(['調味料','辛香料','瓶罐與醬料']);
const ESSENTIALS=new Set(['食用油','鹽','糖','水']);
const FOCUS_FOODS=/[魚蝦蟹雞豬牛羊鴨肉]|魷|蛤蜊|花枝|透抽|豆腐|豆包|豆皮|豆干|干貝|海鮮/;
const PROTEIN_EXCEPT=/魚露|魚粉|魚醬|魚油|牛奶|奶油|雞粉|雞汁|豬油|高湯|肉桂|雞蛋$|鰹魚粉|雞湯|魚鬆|肉鬆|肉汁/;
const CARB=/麵$|麵條|烏龍|泡麵|義大利麵|米粉|粥|米飯|白飯|冷藏白飯|白米|蓬萊米|糙米|饅頭|吐司|餅皮|麵包|飯糰|年糕|餃子|地瓜|馬鈴薯/;
function dinnerProfile(cat,r){
  const info=cat.tags.get(r.id);
  const basics=BASIC.test(r.n)||r.sub==='麵糰與醬'||/^(?:炸油|油蔥酥|基礎|萬用.*醬)/.test(r.n);
  const small=basics||/^[冰黑]糖|冰糖.*粥|桂圓.*粥|銀耳.*粥|甜.*米糕|養生粥|(?:清|軟|爛|大米|白米)粥$|提神飲|米粥底|飯糰用飯|[一二三四五六七八九十]穀飯$|[茶粥]底$|粥底|粥水|米湯$/.test(r.n)||/(?:餡|餡料|肉餡|湯底|抹醬|沾醬|醬汁|派皮|油蔥酥|菜乾|菜酸|高麗菜乾|高麗菜酸|濃粥|稀粥|白粥|清粥|煮成粥|糊底|滷包|炸粉|乾燥粉|沙拉醬|甜粥|紅豆粥|醬料|醬|拌醬|漬物|佐料|輔食|甜湯|酵素|調味油|鹽水|風味油|脆皮粉|飯糰餡|糰子餡|麵粉糊|麵糊|麵皮|餅皮|麵糰|米漿|蜜汁|香料粉)$/.test(r.n)||['甜點飲品','醬料基底'].includes(r.group)||r.sub==='甜披薩'||/泡菜$|醃漬|冷泡|醃黃瓜|蜜餞|辣醬|調味粉|淋醬|芝麻糊|拌醬|涼茶|[茶汁]飲|高湯$/.test(r.n);
  const filling=['飯與粥','麵食'].includes(r.group)||r.group==='披薩'&&!small||/羹|火鍋|湯鍋|湯麵|煲|餅|便當|燉菜|燴|丼|燜飯/.test(r.n);
  const flavor=n=>TASTES.has(cat.food.get(n)?.group)&&!(/罐頭|韓式泡菜|泡菜|咖哩塊|滷肉|豆豉魚|鮪魚|玉米醬|肉醬/.test(n));
  const keys=info.need.filter(n=>!ESSENTIALS.has(n));
  const main=keys.filter(n=>!flavor(n)&&!['雞高湯','高湯','蔬菜高湯','柴魚高湯','麵粉','中筋麵粉','太白粉','玉米粉','澱粉'].includes(n));
  const protein=main.filter(n=>FOCUS_FOODS.test(n)&&!PROTEIN_EXCEPT.test(n));
  const primary=main.filter(n=>r.n.includes(n)||r.n.includes(n.replace('雞蛋','蛋').replace('豬肉','肉').replace('豆皮','豆包').replace('白飯','飯').replace('青蔥','蔥')));
  const distinct=(a,b)=>Number(protein.includes(b))-Number(protein.includes(a));
  const family=primary.sort(distinct)[0]||protein[0]||main[0]||keys[0]||r.group;
  const round=small?'extra':filling?'meal':r.group==='湯與鍋'?'soup':(main.some(n=>FOCUS_FOODS.test(n))||/煎|炒|燒|蒸|燉|煮/.test(r.n))&&r.group==='家常菜'?'main':'side';
  const technique=['炒飯','燉飯','飯糰','蓋飯','丼','蛋包飯','湯麵','炒麵','油飯','比薩','披薩','蔥油餅','蛋餅','吐司','三明治','炒蛋','蒸蛋','烘蛋','煎蛋','炊飯','焗飯','粥','餃','涼拌','沙拉','味噌湯','煮湯'].find(t=>r.n.includes(t))||'';
  return {info,basics,small,filling,technique,flavorKeys:new Set(keys.filter(flavor)),main,protein,primary,family,round,keys};
}
class Matcher{
  constructor(c,s){
    this.c=c;this.s=s;this.last=-1;this.table=new Map();
    this.profiles=new Map();
    this.preparedChild=new Map();
    for(const [n,ancestors] of c.expanded){
      if(['冷藏白飯','冷凍白飯','熟雞肉','水煮雞胸','熟豬肉','熟鮭魚','烤雞','白斬雞'].includes(n))continue;
      if(ancestors.size>1)this.preparedChild.set(n,[...ancestors].filter(t=>t!==n));
    }
  }
  refresh(){
    const s=this.s;
    if(this.last===s.rev)return;
    const from=group=>new Set([...group].flatMap(n=>[...(this.c.expanded.get(n)||[n])]));
    this.owned=from(s.selected);
    this.origins=new Map();
    for(const n of s.selected)for(const label of this.c.expanded.get(n)||[n])if(!this.origins.has(label)||n===label)this.origins.set(label,n);
    this.priority=from(s.first);
    this.merged=new Set([...this.owned,...s.staples]);
    this.canCook=this.owned.has('白米')&&!this.owned.has('白飯')&&this.merged.has('水');
    this.rice=this.canCook&&RICE_MODES[s.rice]||null;
    this.hasFood=[...s.selected].some(n=>MAIN_GROUPS.has(this.c.food.get(n)?.group)||/罐頭|咖哩|泡菜|蘋果|香蕉|巧克力|水果/.test(n));
    this.table.clear();this.last=s.rev;
  }
  match(r){
    this.refresh();
    if(this.table.has(r.id))return this.table.get(r.id);
    let profile=this.profiles.get(r.id);
    if(!profile){profile=dinnerProfile(this.c,r);this.profiles.set(r.id,profile)}
    const {info:{need,optional},flavorKeys,main,protein,primary,small,basics,filling}=profile;
    const prep=this.rice&&need.includes('白飯')&&!r.chilled?this.rice:null;
    const covers=n=>this.owned.has(n)||!!(prep&&n==='白飯');
    const missing=need.filter(n=>!covers(n)&&!this.merged.has(n));
    const have=need.filter(n=>covers(n));
    const target=have.filter(n=>this.priority.has(n)||(n==='白飯'&&prep&&this.priority.has('白米')));
    const any=optional.filter(n=>this.owned.has(n));
    const lacking=missing.length;
    const time=r.time?Math.sign(r.time)*(Math.abs(r.time)+(prep?.extra||0)):null;
    const check=missing.filter(n=>this.preparedChild.get(n)?.some(k=>this.owned.has(k)));
    const checkSet=new Set(check);
    const primaryMatches=primary.filter(covers);
    const distinctOrigins=arr=>uniq(arr.map(n=>n==='白飯'&&prep?(this.origins.get('白米')||'白米'):this.origins.get(n)||n));
    const core=distinctOrigins(main.filter(covers));
    const anchor=distinctOrigins(protein.filter(covers));
    const ingredientHits=have.filter(n=>!ESSENTIALS.has(n));
    const flavor=ingredientHits.filter(n=>flavorKeys.has(n));
    const onHand=distinctOrigins(ingredientHits).length;
    const cost=missing.reduce((z,n)=>z+(checkSet.has(n)?.48:flavorKeys.has(n)?.83:1.35),0);
    const ready=lacking===0;
    const close=cost<=2.5;
    const share=onHand/Math.max(1,onHand+cost);
    const uses=uniq([...core,...primaryMatches]);
    // Dinner should use the fridge. A condiment-only match or a plain egg must not beat a meal.
    let score=share*162 - cost*74 + (ready?132:lacking===1?100:lacking===2?46:0)
      +Math.min(core.length,5)*115+Math.min(4,flavor.length)*18+Math.min(anchor.length,3)*98
      +Math.min(3,primaryMatches.length)*42+Math.min(any.length,2)*6
      +(filling?94:profile.round==='main'?47:0)+(r.steps?34:0)+(r.pic?5:0)
      +(time&&Math.abs(time)<=30?9:0)-(prep?25:0)
      +(main.some(n=>CARB.test(n)&&covers(n))?48:0)
      +check.length*22;
    if(target.length)score+=Math.min(target.length,3)*330+(close?45:0);
    if(!core.length&&this.hasFood)score-=560;
    if(core.length>=2)score+=130;
    if(core.length>=3)score+=92;
    if(core.length>=4)score+=38;
    if(r.wait)score-=r.wait.includes('隔夜')?175:r.sourceTime?58:/小時|天/.test(r.wait)?86:20;
    if(/^(?:Kitty|卡通|造型)|便當造型|兒童餐/i.test(r.n))score-=136;
    if(/^[五十]穀|^薏仁|^茶香|^清粥|^糙米/.test(r.n)&&core.length<=1)score-=138;
    if(/瑪格麗特|夏威夷披薩|紅燒豆腐|家常豆腐/.test(r.n)&&core.length>1)score+=55;
    if(core.length===1&&main.length===1&&profile.keys.length<2&&!filling)score-=85;
    if(core.length===1&&uses.length===1&&!onHand)score-=55;
    if(core.length===1&&core[0]==='白米'&&r.group==='飯與粥'&&main.length===1)score-=40;
    if(!ingredientHits.length)score-=550;
    if(!have.length)score-=600;
    if(protein.length&&!anchor.length&&protein.every(n=>!checkSet.has(n)))score-=96;
    if(core.length===1&&core[0]==='雞蛋'&&!filling)score-=90;
    if(small)score-=505;
    if(basics)score-=1200;
    if(lacking>4)score-=(lacking-4)*30;
    const result={need,optional,missing,have,target,any,lacking,score,profile,uses,core,check,prep,time,ready,anchor,ingredientHits};
    this.table.set(r.id,result);
    return result;
  }
  countForPantry(){
    this.refresh();
    const candidates=new Set();
    for(const n of this.owned){
      for(const r of this.c.index.get(n)||[]){
        if(!this.hasFood||!ESSENTIALS.has(n)||this.c.tags.get(r.id).optional.includes(n))candidates.add(r);
      }
    }
    if(this.rice)for(const r of this.c.index.get('白飯')||[]){
      if(!r.chilled&&this.c.tags.get(r.id).need.includes('白飯'))candidates.add(r);
    }
    return candidates.size;
  }
  base(mode){
    if(mode==='pizza')return this.c.pizzas;
    if(mode==='saved')return [...this.s.saved].reverse().map(x=>this.c.byId.get(x)).filter(Boolean);
    if(mode==='recent')return this.s.recent.map(x=>this.c.byId.get(x)).filter(Boolean);
    return this.c.menu;
  }
  diversify(rows){
    // Re-rank only a short window; keep filtering and pagination stable.
    const pool=rows.slice(0,72),out=[],families=new Map(),techniques=new Map(),titles=new Set(),illustrations=new Set();
    while(out.length<12&&pool.length){
      let best=-Infinity,id=0;
      for(const [i,v] of pool.entries()){
        const {r,m}=v;
        const family=m.profile.family;
        const same=(families.get(family)||0);
        const value=m.score-(same*(out.length<4?168:95))-(m.profile.technique?(techniques.get(m.profile.technique)||0)*(out.length<5?270:125):0)-(titles.has(key(r.n))?700:0)-(r.pic&&illustrations.has(r.pic)?130:0);
        if(value>best){best=value;id=i}
      }
      const chosen=pool.splice(id,1)[0],fam=chosen.m.profile.family;
      families.set(fam,(families.get(fam)||0)+1);
      const kind=chosen.m.profile.technique;if(kind)techniques.set(kind,(techniques.get(kind)||0)+1);
      titles.add(key(chosen.r.n));illustrations.add(chosen.r.pic);out.push(chosen);
    }
    return [...out,...pool,...rows.slice(72)];
  }
  results({mode,group,ingredient='',q='',match=false,max='',minutes='',steps=false,method='',exclude='',source='',sort='',dinner='',must='',watch=''}={}){
    const base=this.base(mode);
    const within=ingredient?new Set(this.c.forFood(ingredient)):null;
    const test=q.trim()?this.c.recipeQuery(q):null;
    const skip=split(exclude).flatMap(s=>this.c.resolve(s)?[s]:s.split(/\s+/)).filter(Boolean).map(s=>[key(s),this.c.resolve(s)]);
    const rows=[];
    this.refresh();
    for(const r of base){
      if(within&&!within.has(r))continue;
      if(group&&(mode==='pizza'?r.sub:r.group)!==group)continue;
      if(steps&&!r.steps||source&&r.source!==source)continue;
      if(method&&!r.methods?.includes(method))continue;
      if(watch&&!r.video?.length)continue;
      const data=this.c.tags.get(r.id);
      if(match&&!data.names.some(n=>this.owned.has(n))&&!(this.rice&&!r.chilled&&data.need.includes('白飯')))continue;
      if(skip.some(([t,n])=>(n&&data.all.has(n))||data.names.some(z=>key(z).includes(t))||r.items.some(z=>key(z[1]).includes(t))))continue;
      const qScore=test?test(r):0;
      if(qScore<0)continue;
      let m;
      if(match){
        m=this.match(r);
        if(!m.have.length&&!m.any.length)continue;
        if(this.hasFood&&m.have.every(n=>ESSENTIALS.has(n))&&!m.any.length&&!test&&!group)continue;
        if(max!==''&&m.lacking>Number(max))continue;
        if(must&&![...m.have,...m.any].some(n=>this.c.expanded.get(must)?.has(n)||n==='白飯'&&m.prep&&this.c.expanded.get(must)?.has('白米')))continue;
        if(dinner==='meal'&&(m.profile.small||(!m.profile.filling&&m.profile.round!=='main'&&m.profile.round!=='soup')))continue;
      }
      const time=match?m.time:this.rice&&data.need.includes('白飯')?this.match(r).time:r.time;
      if(minutes&&(!time||Math.abs(time)>Number(minutes)))continue;
      rows.push({r,qScore,m,time});
    }
    if(match||test||sort){
      rows.sort((a,b)=>{
        if(sort==='time'){
          const d=(Math.abs(a.time)||Infinity)-(Math.abs(b.time)||Infinity);
          if(d)return d;
        }
        if(sort==='few'){
          const d=this.c.tags.get(a.r.id).need.length-this.c.tags.get(b.r.id).need.length;
          if(d)return d;
        }
        if(match&&sort==='lack'&&a.m.lacking!==b.m.lacking)return a.m.lacking-b.m.lacking;
        if(match&&sort==='use'){
          const aUse=a.m.core.length*135+a.m.score,bUse=b.m.core.length*135+b.m.score;
          if(bUse!==aUse)return bUse-aUse;
        }
        if(test&&(a.qScore>=50)!==(b.qScore>=50))return b.qScore-a.qScore;
        if(match&&a.m.score!==b.m.score)return b.m.score-a.m.score;
        return b.qScore-a.qScore;
      });
    }
    return (match&&!sort&&!test&&!group&&mode!=='saved'&&mode!=='recent'?this.diversify(rows):rows).map(z=>z.r);
  }
  missingOpportunity(rows){
    const counts=new Map();
    for(const r of rows){
      const m=this.match(r);
      if(m.lacking!==1||!m.core.length||m.profile.small||m.check.length)continue;
      const n=m.missing[0];
      if(!this.c.food.has(n))continue;
      counts.set(n,(counts.get(n)||0)+1);
    }
    return [...counts].sort((a,b)=>b[1]-a[1]).slice(0,4);
  }
}
const FORMULAS=[
  {label:'經典薄皮',origin:'oclassic-pizza-dough',flour:'00 麵粉',f:613,w:368,s:18,yeast:[3.5,2.7,8.5]},
  {label:'紐約風味',origin:'onew-york-style-pizza-dough',flour:'高筋麵粉',f:872,w:567,s:26,yeast:[2,1.25],sugar:9,oil:44}
];
function dough(kind,count,weight,yeast){
  const f=FORMULAS[kind];
  if(!f||!Number.isInteger(count)||count<1||count>100||weight<60||weight>1500||!Number.isFinite(weight)||!f.yeast[yeast])return null;
  const ingredients=[[f.flour,f.f],['水',f.w],[kind===0?'海鹽':'粗鹽',f.s],[['活性乾酵母','速發酵母','新鮮酵母'][yeast],f.yeast[yeast]]];
  if(f.sugar)ingredients.push(['糖',f.sugar]);
  if(f.oil)ingredients.push(['橄欖油',f.oil]);
  const total=ingredients.reduce((a,b)=>a+b[1],0);
  return{total:weight*count,rows:ingredients.map(([n,g])=>({n,amount:g*weight*count/total,percent:g*100/f.f})),hydration:100*f.w/f.f};
}
window.Muse={Catalogue,KitchenStore,Matcher,RICE_MODES,STAPLES,PICKS,FOOD_GROUPS,RECIPE_GROUPS,FEATURED,FORMULAS,dough,uniq,fold,key};
})();
