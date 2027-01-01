import {useState,useEffect,useRef} from 'react';
import {searchMedia} from '../lib/mediaApi';
import './reels.css';

const plans=[
 ['Autumn postcard','16:9','Wind','autumn leaves|walking boots|friends city walk|street cafe|tram window|city sunset',[2,1,1.5,1,1.5,3],'October in Prague','Until next time'],
 ['Weekend in Manali','9:16','Waves','mountain highway|car window mountains|pine forest|hot tea|mountain hiking|snow peaks|bonfire',[1.6,.8,.8,.8,1.6,2.4,2],'48 hours in Manali','Save this getaway'],
 ['Save the date','9:16','Wind','marigold flowers|wedding rings|indian wedding couple|wedding palace|wedding lights',[2,1.5,3,2,3.5],'Aanya & Kabir','14 February · Jaipur'],
 ['Birthday rewind','9:16','Camera','birthday balloons|friends laughing|polaroid friends|birthday cake|birthday candles|group hug',[1.5,1,1,1,1.5,3],'Happy birthday, Riya','Here’s to 25'],
 ['Café launch','9:16','Rain','coffee shop entrance|espresso pouring|croissant|latte art|cafe interior',[2,1,1,1.5,3],'Now brewing','Sector 17 · Open daily'],
 ['Sneaker drop','9:16','Whoosh','white sneaker|shoe details|tying sneakers|street fashion shoes|sneaker collection',[1.5,.75,.75,1.5,2.5],'The daily pair','Shop the drop'],
 ['Apartment tour','16:9','Wind','modern building|living room|modern kitchen|master bedroom|apartment balcony',[2,2,1.5,1.5,3],'2 BHK · Mohali','Message for a tour'],
 ['Fitness progress','9:16','Impact','gym shoes|gym warmup|barbell|weight lifting|gym athlete',[1,.75,.75,1.5,2],'Day one','Day 30 · Keep going']
].map(([name,ratio,sound,list,times,first,last])=>({name,ratio,sound,shots:list.split('|'),times,first,last}));

// Local, non-musical Foley and ambient noise. Keep the generated WAV in the draft.
const sounds=['Wind','Rain','Waves','Whoosh','Camera','Impact','Vinyl crackle','White noise'];
function effect(name){
 const rate=22050,n=rate*4,buf=new ArrayBuffer(44+n*2),v=new DataView(buf);
 for(const [offset,str] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])
   [...str].forEach((ch,i)=>v.setUint8(offset+i,ch.charCodeAt(0)));
 for(const [offset,num] of [[4,36+2*n],[16,16],[24,rate],[28,rate*2],[40,n*2]])v.setUint32(offset,num,true);
 for(const [offset,num] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(offset,num,true);
 let low=0,click=0;
 for(let i=0;i<n;i++){
   const t=i/rate,x=Math.random()*2-1,p=Math.sin(Math.PI*t/4)**2;
   low+=.075*(x-low);click=Math.random()<.001?1:click*.88;
   const y=({
    Wind:low*(.45+p),Rain:x*.16+click*x*.45,Waves:(low+.09*x)*p,
    Whoosh:low*2*Math.exp(-35*(t-.6)**2),
    Camera:x*(Math.exp(-90*t)+(t>.17?Math.exp(-80*(t-.17)):0)),
    Impact:(low*3+Math.cos(330*t)*.55)*Math.exp(-8*t),
    'Vinyl crackle':x*(.025+click),'White noise':x*.25
   })[name];
   v.setInt16(44+i*2,Math.max(-1,Math.min(1,y))*30000*Math.min(1,i/40,(n-i)/100),true);
 }
 return new File([buf],name+'.wav',{type:'audio/wav'});
}
async function download(r,type){
 for(const url of new Set([r.preview,r.downloadUrl,r.thumbnail])){
   if(typeof url!=='string'||!url.startsWith('https://')||type==='video'&&url===r.thumbnail)continue;
   try{
    const res=await fetch(url,{signal:AbortSignal.timeout(20000)});
    if(!res.ok)continue;
    const b=await res.blob();
    if(b.type.startsWith(type==='photo'?'image/':'video/'))return new File([b],r.title||type,{type:b.type});
   }catch{continue}
 }
 throw Error('Import blocked by the provider. Try another result or upload a file.');
}
export function Finder({pick,audio,initial='',start='photo',replace=false}){
 const [kind,set]=useState(start),[q,query]=useState(initial),[rows,found]=useState([]),[msg,note]=useState('');
 const player=useRef(null),seq=useRef(0);
 function stop(){if(player.current){player.current.pause();URL.revokeObjectURL(player.current.src);player.current=null}}
 useEffect(()=>()=>{stop();seq.current++},[]);
 async function find(){
   if(!q.trim()||kind==='sound')return;
   const k=++seq.current;note('Searching…');found([]);
   try{const data=await searchMedia(q.trim(),{type:kind,perPage:12});
    if(k===seq.current){found(data.results||[]);note(data.results?.length?'Check each source for licence and credits.':'No matches. Try another keyword.')}
   }catch{if(k===seq.current)note('Search unavailable. Try again or upload a file.')}
 }
 const matches=sounds.filter(s=>(s+' '+(s==='Camera'?'shutter click':s==='Waves'?'sea ocean beach':s==='Whoosh'?'transition swoosh':s==='Impact'?'hit boom bass':'ambient nature')).toLowerCase().includes(q.trim().toLowerCase()));
 return <div className="rr-find">
  <div className="vd-segments">{['photo','video','sound'].map(k=><button key={k} aria-pressed={kind===k} onClick={()=>{seq.current++;stop();set(k);found([]);note('');if(k==='sound'||kind==='sound')query('')}}>{k}s</button>)}</div>
  <form onSubmit={e=>{e.preventDefault();find()}}><input aria-label="Search assets" placeholder={kind==='sound'?'Rain, camera, impact…':'Search '+kind+'s'} value={q} onChange={e=>{seq.current++;found([]);note("");query(e.target.value)}}/>{kind!=='sound'&&<button>Search</button>}</form>
  <p role="status">{msg}</p>
  {kind==='sound'?<>
   <p>Built-in effects · 4s loops · Replaces the soundtrack</p>
   {!matches.length&&<p>No matching effect. Try wind or rain.</p>}
   {matches.map(s=><div className="pv-row" key={s}><button onClick={()=>{stop();player.current=new Audio(URL.createObjectURL(effect(s)));player.current.play().catch(()=>note('Preview unavailable'))}}>▶ {s}</button><button onClick={()=>{stop();audio(effect(s))}}>Use</button></div>)}
   <button onClick={stop}>Stop preview</button>
  </>:<div className="rr-grid">{rows.map((r,i)=><div key={i}>
   <button onClick={()=>pick(()=>download(r,kind),r)}><img loading="lazy" src={r.thumbnail} alt={r.title||kind}/>{replace?'Use in shot':'+ Add'}</button>
   <a href={r.originalUrl} target="_blank" rel="noreferrer">{r.creator||r.source} ↗</a>
  </div>)}</div>}
 </div>
}

function Tile({file}){
 const [url,set]=useState('');
 useEffect(()=>{const src=URL.createObjectURL(file);set(src);return ()=>URL.revokeObjectURL(src)},[file]);
 return file.type.startsWith('video')?<video muted playsInline preload="metadata" src={url}/>:<img src={url} alt=""/>;
}
export function Reels({build,locked}){
 const [plan,choose]=useState(null),[slots,fill]=useState([]),[index,select]=useState(0),[sound,mix]=useState(null),[working,wait]=useState(false),[error,warn]=useState(''),[keyword,search]=useState('');
 const covers=['1470770841072-f978cf4d019e','1464822759023-fed622ff2c3b','1519741497674-611481863552','1464349095431-e9a21285b5f3','1442512595331-e89e73853f31','1542291026-7eec264c27ff','1600210492486-724fe5c67fb0','1534438327276-14e5300c3a48'];
 function start(p){choose(p);select(0);fill(Array(p.shots.length).fill(null));mix(null);warn('')}
 function upload(files){
   const next=slots.slice();
   files.slice(0,next.length-index).forEach((file,i)=>next[index+i]={file});
   fill(next);select(Math.max(0,next.indexOf(null)));warn('');
 }
 async function fetchShots(one){
   wait(true);warn('');const next=slots.slice();
   try{
    if(one)next[index]={file:await one.get(),source:one.r};
    else for(let i=0;i<next.length;i++){
     if(next[i])continue;
     try{
      const data=await searchMedia(plan.shots[i],{type:'photo',perPage:5});
      const source=data.results.find(r=>!r.attributionRequired);
      if(source)next[i]={file:await download(source,'photo'),source};
     }catch{continue}
    }
    fill(next);select(Math.max(0,next.indexOf(null)));
    if(!one&&next.includes(null))warn('Some photos were unavailable. Fill empty shots manually.');
   }catch(e){warn(e.message)}finally{wait(false)}
 }
 if(!plan)return <div className="rr-plans"><input type="search" placeholder="Find a reel by occasion or shot" value={keyword} onChange={e=>search(e.target.value)}/>
 <div>{plans.map((p,i)=>(p.name+' '+p.shots.join(' ')).toLowerCase().includes(keyword.trim().toLowerCase())&&<button key={p.name} disabled={locked} onClick={()=>start(p)} style={{backgroundImage:'linear-gradient(transparent,#08090def),url(https://images.unsplash.com/photo-'+covers[i]+'?w=480&fit=crop&q=75)'}}><b>{p.name}</b><small>{p.shots.length} shots · {p.times.reduce((a,b)=>a+b)}s · {p.ratio}</small></button>)}</div></div>;
 return <fieldset className="rr-build" disabled={locked||working}>
 <button onClick={()=>choose(null)}>← All reels</button>
 <h2>{plan.name} · {slots.filter(Boolean).length}/{slots.length}</h2>
 <p>Select a shot to replace it. Multiple uploads fill consecutive shots. Short videos shorten the cut.</p>
 <div className="rr-slots">{plan.shots.map((s,i)=><div key={s}><button aria-pressed={i===index} onClick={()=>select(i)}>
 {slots[i]?<Tile file={slots[i].file}/>:<strong>+ {i+1}</strong>}{s}<small>{plan.times[i]}s</small></button>
 {slots[i]?.source&&<a href={slots[i].source.originalUrl} target="_blank" rel="noreferrer">{slots[i].source.creator||'Source'} ↗</a>}</div>)}</div>
 <div className="pv-row"><label className="pv-upload">Upload files<input type="file" multiple accept="image/*,video/*" onChange={e=>{upload(Array.from(e.target.files));e.target.value=''}}/></label>
 <button onClick={()=>fetchShots()}>{working?'Loading…':'Fill empty shots with stock photos'}</button></div>
 <p role="status">{error||'Check source licences and include any required credits before publishing.'}</p>
 <div className="pv-row"><button className="pv-accent" disabled={slots.includes(null)} onClick={()=>build(plan,slots,sound)}>Add reel to timeline</button>
 <button onClick={()=>mix(sound?null:effect(plan.sound))}>{sound?'Remove '+sound.name:'Add '+plan.sound+' effect'}</button></div>
 <Finder key={index} initial={plan.shots[index]} replace pick={(get,r)=>fetchShots({get,r})} audio={mix}/>
 </fieldset>
}
