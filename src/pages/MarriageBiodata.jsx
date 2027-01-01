import {useState,useRef,useEffect} from 'react';
import {useSeo} from '../hooks/useSeo';
import {SITE_URL} from '../tools/registry';
import {title,description,path,schema,faq} from '../lib/bioSeo';
import {designs} from '../lib/bioDesign';
import {labels,groups,draw,readyFonts} from '../lib/bioRender';
import {prepare,redeem} from '../lib/bioCheckout';
import '../styles/biodata.css';

export default function MarriageBiodata(){
  useSeo({title,description,canonical:SITE_URL+path,jsonLd:schema});
  const [session,reset]=useState(0);
  useEffect(()=>{
    const end=Date.now()+86400000;
    const expire=()=>{if(Date.now()>=end)reset(n=>n+1)};
    const timer=setTimeout(()=>reset(n=>n+1),86400000);
    document.addEventListener('visibilitychange',expire);
    window.addEventListener('pageshow',expire);
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',expire);window.removeEventListener('pageshow',expire)};
  },[session]);
  return <main className="bio-maker">
    <header><small>PIKFINDER / FAMILY DOCUMENTS</small><h1>Marriage Biodata Maker</h1>
    <p>Hindi, Punjabi or English · No login · Three free designs without a watermark</p></header>
    <Maker key={session} clear={()=>reset(n=>n+1)}/>
    <section className="bio-faq"><h2>Frequently asked questions</h2>
      {faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}
    </section>
  </main>
}

function Maker({clear}){
  const [lang,language]=useState('en'),[values,edit]=useState({}),[design,choose]=useState(0);
  const [photo,setPhoto]=useState(null),[status,say]=useState(''),[busy,lock]=useState(false);
  const [pending,save]=useState(null),[fonts,loaded]=useState(false);
  const canvas=useRef(null),alive=useRef(true);
  const l=labels[lang],paid=design>=3;
  useEffect(()=>{
    alive.current=true;
    readyFonts().then(()=>loaded(true)).catch(()=>say('Could not load script fonts. Reconnect before exporting.'));
    return ()=>{alive.current=false};
  },[]);
  useEffect(()=>{draw(canvas.current,{lang,values,design,photo},true)},[lang,values,design,photo,fonts]);
  async function upload(e){
    const file=e.target.files[0];e.target.value='';
    if(!file)return;
    const url=URL.createObjectURL(file);
    lock(true);say('');
    try{
      if(file.size>12000000||!/^image\/(jpeg|png|webp)$/.test(file.type))throw Error();
      const img=new Image();img.src=url;await img.decode();
      const tmp=document.createElement('canvas'),ratio=Math.min(1,1400/Math.max(img.width,img.height));
      tmp.width=Math.max(1,Math.round(img.width*ratio));tmp.height=Math.max(1,Math.round(img.height*ratio));
      tmp.getContext('2d').drawImage(img,0,0,tmp.width,tmp.height);
      setPhoto(tmp);
    }catch{say('Choose a JPG, PNG or WebP photo under 12 MB.')}
    finally{URL.revokeObjectURL(url);lock(false)}
  }
  async function download(hosted=false){
    if(busy)return;
    if(!values[1]?.trim()){document.getElementById('bio-1').focus();say(l[1]+' required');return}
    lock(true);say('Preparing PDF...');
    let order=pending;
    try{
      if(!fonts){await readyFonts();loaded(true)}
      const result=order||await prepare({lang,values,design,photo},hosted);
      if(!alive.current)return;
      let file=result;
      if(!(result instanceof Blob)){
        order=result;save(result);
        if(!pending&&result.hosted){say('Link ready for one hour. Open Razorpay, pay once, then return here to verify.');return}
        say('Verifying payment...');
        file=await redeem(result);
      }
      if(!alive.current)return;
      const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='Marriage-biodata.pdf';
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      save(null);say('Download requested. Check your downloads.');
    }catch(e){say(order?'Keep this tab open. Retry without paying again. Reference '+(order.payment||order.order)+' · '+e.message:e.message)}
    finally{lock(false)}
  }
  return <div className="bio-work" lang={lang}>
    <fieldset className="bio-form" disabled={busy||!!pending}>
      <div className="bio-row">{['English','हिन्दी','ਪੰਜਾਬੀ'].map((name,i)=><button key={name} aria-pressed={lang===['en','hi','pa'][i]} onClick={()=>language(['en','hi','pa'][i])}>{name}</button>)}</div>
      <a href="#bio-preview">View preview ↓</a>
      <h2>{l[22]}</h2><div className="bio-designs">
        {designs.map(([name,paper,ink,gold],i)=><button key={name} aria-pressed={design===i} style={{background:paper,color:ink}} onClick={()=>choose(i)}>
          <span style={{borderColor:gold}}>{name}</span><small>{i<3?'Free':'₹49'}</small></button>)}
      </div>
      <div className="bio-row"><label>{l[17]}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload}/></label>
      {photo&&<button onClick={()=>setPhoto(null)}>{l[18]}</button>}</div>
      {groups.map(([heading,...keys])=><section key={heading}><h2>{l[heading]}</h2><div className="bio-fields">
        {keys.map(k=><label key={k}>{l[k]}{k===1?' *':''}<input id={'bio-'+k} autoComplete="off" required={k===1} maxLength={k===1?42:60} value={values[k]||''} onChange={e=>edit({...values,[k]:e.target.value})}/></label>)}
      </div></section>)}
      <button onClick={()=>{if(window.confirm('Clear this draft and photo?'))clear()}}>{l[21]}</button>
    </fieldset>
    <section id="bio-preview" className="bio-preview">
      <div className="bio-row"><strong>{l[23]}</strong><span>A4 · {designs[design][0]}</span></div>
      <canvas ref={canvas} aria-label={l[0]+' '+(values[1]||'')}/>
      {pending?.hosted&&<a style={{display:'block',paddingBlock:14,fontWeight:700}} href={pending.url} target="_blank" rel="noopener noreferrer">Open Razorpay in new tab ↗</a>}
      <button className="bio-download" disabled={busy} onClick={()=>download()}>{pending?'Verify payment & download':paid?l[20]:l[19]}</button>
      {paid&&!pending&&<button style={{marginTop:10}} disabled={busy} onClick={()=>download(true)}>Popup not opening? Create payment link</button>}
      <div role="status">{status}</div>
      {pending&&!busy&&<button onClick={()=>{if(window.confirm('Only leave if you have not paid. This tab is needed to download after payment.')){save(null);say("")}}}>Discard retry</button>}
      <p>{paid?'₹49 per PDF via Razorpay UPI. The rendered page is processed temporarily on our server. Keep this tab open until download.':'Free PDF created on your device.'} Draft clears when you leave or after 24 hours.</p>
    </section>
  </div>
}
