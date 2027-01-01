import {asset,uid} from './engine';
export function draft(value){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('pf-video-local',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('projects');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result,tx=db.transaction('projects',value===undefined?'readonly':'readwrite');
      const table=tx.objectStore('projects');
      const job=value===undefined?table.get('current'):value===null?table.delete('current'):table.put(value,'current');
      tx.oncomplete=()=>{resolve(job.result);db.close()};
      tx.onabort=()=>{reject(tx.error);db.close()};
    };
  });
}
export function pack(clips,music,brand,ratio,volume){
  const files=[];
  function id(a){
    if(!a)return null;
    if(!files.includes(a))files.push(a);
    return files.indexOf(a);
  }
  const rows=clips.map(({media,overlay,...rest})=>({...rest,media:id(media),overlay:id(overlay)}));
  return {rows,music:id(music),brand:{...brand,logo:id(brand.logo)},ratio,volume,files:files.map(({file,kind})=>({file,kind}))};
}
export async function unpack(data,register){
  if(!data)throw Error('No saved project in this browser.');
  const assets=[];
  for(const {file,kind} of data.files)assets.push(register(await asset(file,kind)));
  return {...data,clips:data.rows.map(c=>({...c,media:assets[c.media],overlay:assets[c.overlay]})),music:assets[data.music],brand:{...data.brand,logo:assets[data.brand.logo]}};
}
export async function speech(c,context,trim){
  const span=c.end-c.start;
  if(span>60||c.media.file.size>100e6)throw Error('Select up to 60 seconds from a file under 100 MB.');
  const decoded=await context.decodeAudioData(await c.media.file.arrayBuffer());
  const offline=new OfflineAudioContext(1,Math.ceil(span*16000),16000);
  const src=offline.createBufferSource();src.buffer=decoded;src.connect(offline.destination);src.start(0,c.start,span);
  const samples=(await offline.startRendering()).getChannelData(0);
  if(trim){
    const ranges=[];
    for(let i=0;i<samples.length;i+=800){
      let energy=0;
      for(let j=i;j<Math.min(i+800,samples.length);j++)energy+=samples[j]**2;
      if(energy/800<.0002)continue;
      const t=c.start+i/16000,last=ranges.at(-1);
      if(last&&t-last.end<.45)last.end=Math.min(c.end,t+.22);
      else ranges.push({...c,id:uid(),start:Math.max(c.start,t-.15),end:Math.min(c.end,t+.22)});
    }
    return ranges;
  }
  const bytes=new Uint8Array(44+samples.length*2),v=new DataView(bytes.buffer);
  bytes.set(new TextEncoder().encode('RIFF    WAVEfmt '));bytes.set([100,97,116,97],36);
  for(const [i,n] of [[4,bytes.length-8],[16,16],[24,16000],[28,32000],[40,bytes.length-44]])v.setUint32(i,n,true);
  for(const [i,n] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(i,n,true);
  samples.forEach((x,i)=>v.setInt16(44+i*2,Math.max(-1,Math.min(1,x))*32767,true));
  let raw='';
  for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(raw);
}
