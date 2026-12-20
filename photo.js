/* Fridge Muse — image recognition. A worker sees resized pixels only. */
(() => {
'use strict';
let loading;
function loadModel(){
  if (window.localVision) return Promise.resolve(window.localVision);
  if (!loading) loading = new Promise((resolve,reject)=>{
    const js=document.createElement('script');
    js.src='vision/local.js';
    js.onload=()=>{window.localVision ? resolve(window.localVision) : reject(new Error('model'))};
    js.onerror=()=>{loading=null;reject(new Error('model'))};
    document.head.append(js);
  });
  return loading;
}
function classifyInWorker(){
  const decode = encoded => {
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(encoded);
    const pieces=new Uint8Array(Math.floor(encoded.length/4)*3);
    let offset=0;
    for (let i=0;i<encoded.length;i+=32768){
      const raw=atob(encoded.slice(i,i+32768));
      for(let j=0;j<raw.length;j++)pieces[offset++]=raw.charCodeAt(j);
    }
    return pieces.subarray(0,offset);
  };
  let session,labels,vectors;
  const norm=[0.48145466,0.4578275,0.40821073], sd=[0.26862954,0.26130258,0.27577711];
  async function rank({rgba,box}){
    const d=new Float32Array(3*50176);
    for(let i=0;i<50176;i++) for(let k=0;k<3;k++)d[k*50176+i]=(rgba[4*i+k]/255-norm[k])/sd[k];
    const result=await session.run({pixel_values:new ort.Tensor('float32',d,[1,3,224,224])});
    const v=result.image_embeds.data;
    const scores=labels.map((label,index)=>{
      let score=0;
      for(let i=0;i<v.length;i++)score+=v[i]*vectors[index*v.length+i];
      return {label,score};
    }).sort((a,b)=>b.score-a.score);
    const other=scores.find(it=>it.label==='*').score;
    return {box,other,candidates:scores.filter(it=>it.label!=='*').slice(0,5)};
  }
  self.onmessage=async ({data})=>{
    try {
      if(data.init){
        ort.env.wasm.numThreads=1;
        ort.env.wasm.simd=true;
        ort.env.wasm.proxy=false;
        ort.env.logLevel='error';
        ort.env.wasm.initTimeout=30000;
        const wasm=URL.createObjectURL(new Blob([decode(data.wasm)],{type:'application/wasm'}));
        const dep=URL.createObjectURL(new Blob([data.glue],{type:'text/javascript'}));
        ort.env.wasm.wasmPaths={mjs:dep,wasm};
        labels=data.labels;vectors=new Float32Array(decode(data.vectors).buffer,0,labels.length*512);
        session=await ort.InferenceSession.create(decode(data.model),{executionProviders:['wasm'],logSeverityLevel:3});
        URL.revokeObjectURL(dep);URL.revokeObjectURL(wasm);
        postMessage({ready:true});
        return;
      }
      const result=[];
      for (const crop of data.crops) {
        result.push(await rank(crop));
        postMessage({done:result.length,total:data.crops.length});
      }
      postMessage({result});
    }catch(e){postMessage({error:String(e).slice(0,360)})}
  };
}
class PhotoScanner {
  async init(){
    if(this.ready)return this.ready;
    this.ready=(async()=>{
      const b=await loadModel();
      if(this.closed)throw new Error('closed');
      const src=URL.createObjectURL(new Blob([b.engine,'\n;(',classifyInWorker.toString(),')();\n'],{type:'text/javascript'}));
      this.worker=new Worker(src);
      this.url=src;
      const {engine,...assets}=b;
      await this.send({...assets,init:true});
    })();
    return this.ready;
  }
  send(msg,onprogress){
    return new Promise((resolve,reject)=>{
      if(this.closed)return reject(new Error('closed'));
      const timer=setTimeout(()=>reject(new Error('timeout')),75000);
      this.reject=e=>{clearTimeout(timer);reject(e)};
      this.worker.onmessage=({data})=>{
        if(data.error)return this.reject(new Error(data.error));
        if(data.ready||data.result){clearTimeout(timer);return resolve(data.result)}
        if(data.done)onprogress?.(data.done,data.total);
      };
      this.worker.onerror=e=>this.reject(new Error(e.message||'worker'));
      this.worker.postMessage(msg,msg.crops?.map(c=>c.rgba.buffer)||[]);
    });
  }
  async open(file){
    if (!file) throw new Error('empty');
    if (typeof file!=='string'&&(!/^image\/(jpeg|png|webp|avif|bmp|gif|heic|heif)$/i.test(file.type)||file.size>22*1024*1024))throw new Error('format');
    let preview=typeof file==='string'?file:URL.createObjectURL(file);
    const im=new Image();
    try{
      im.src=preview; await im.decode();
      if(this.closed)return;
      const ratio=Math.min(1,1536/Math.max(im.naturalWidth,im.naturalHeight));
      if(Math.min(im.naturalWidth,im.naturalHeight)<48)throw new Error('too small');
      const canvas=document.createElement('canvas');
      canvas.width=Math.round(im.naturalWidth*ratio);canvas.height=Math.round(im.naturalHeight*ratio);
      const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
      ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(im,0,0,canvas.width,canvas.height);
      this.canvas=canvas;
    } finally {if(typeof file!=='string')URL.revokeObjectURL(preview)}
  }
  getBoxes(point){
    const {width:w,height:h}=this.canvas;
    const sq=(x,y,size)=>{
      const a=Math.min(1,Math.min(w,h)*size/w),b=Math.min(1,Math.min(w,h)*size/h);
      return [Math.max(0,Math.min(1-a,x-a/2)),Math.max(0,Math.min(1-b,y-b/2)),a,b];
    };
    if(point)return [sq(...point,.36),sq(...point,.58)];
    const boxes=[[0,0,1,1]];
    for(let [nx,ny] of [[w/h>1.4?3:2,h/w>1.4?3:2],[w/h>1.5?4:3,h/w>1.5?4:3]]){
      for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) {
        boxes.push(sq((i+.5)/nx,(j+.5)/ny, Math.min(w/nx,h/ny)/Math.min(w,h)*1.10));
      }
    }
    return boxes;
  }
  tile(box){
    const img=this.canvas,can=document.createElement('canvas');
    can.width=can.height=224;
    const context=can.getContext('2d',{willReadFrequently:true});
    context.imageSmoothingQuality='high';
    context.drawImage(img,...box.map((p,i)=>p*(i%2?img.height:img.width)),0,0,224,224);
    return {rgba:context.getImageData(0,0,224,224).data,box};
  }
  async scan(onprogress,point=null){
    if(this.busy) throw new Error('busy');
    this.busy=true;
    try{
      await this.init();
      const crops=this.getBoxes(point).map(box=>this.tile(box));
      const raw=await this.send({crops},onprogress);
      const pool=new Map();
      raw.forEach(({box,other,candidates},index)=>{
        candidates.forEach(({label,score},rank)=>{
          const gap=score-Math.max(other,candidates[rank===0?1:0].score);
          if(!point && (rank>0 || gap<.0015 || score<.242 || score-other<.006))return;
          if(point && (rank>2 || score-other<-.006 || score<.22))return;
          const z=score+.35*gap+(!point&&index===0?.011:0);
          const rec=pool.get(label)??{label,value:-Infinity,box,count:0};
          if(z>rec.value){rec.box=box;rec.value=z;rec.gap=gap;rec.score=score}
          rec.count++;pool.set(label,rec);
        });
      });
      return [...pool.values()].map(it=>({...it,value:it.value+Math.min(4,it.count-1)*.01}))
        .filter(it=>point||it.count>1||it.gap>.012||it.score>.308)
        .sort((a,b)=>b.value-a.value).slice(0,point?4:8);
    } finally {this.busy=false}
  }
  close(){
    this.closed=true;this.worker?.terminate();this.reject?.(new Error('closed'));
    if(this.url)URL.revokeObjectURL(this.url);
    this.canvas=null;this.worker=null;this.reject=null;this.ready=null;
  }
}
window.PhotoScanner=PhotoScanner;
})();
