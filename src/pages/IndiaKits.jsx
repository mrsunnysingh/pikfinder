import {useState} from 'react';
import {Link} from 'react-router-dom';
import {kits,roles,validateKit} from '../lib/indiaTools';
import {startCheckout,redeem} from '../lib/bioCheckout';
import {roster,prepareImage} from '../lib/kitInputs';
import {useSeo} from '../hooks/useSeo';
import {SITE_URL} from '../tools/registry';
import '../styles/indiaKits.css';

function Exam({set,busy}){
  const [files,select]=useState({}),[preview,show]=useState(null),[msg,say]=useState('');
  const [dims,resize]=useState({photo:{width:200,height:230,kb:50},signature:{width:140,height:60,kb:20}});
  function invalidate(){set(null);show(null);say('')}
  async function prepare(){
    busy(true);invalidate();
    try{
      const photo=await prepareImage(files.photo,dims.photo,false);
      const sign=await prepareImage(files.signature,dims.signature,true);
      const result={photo:photo.data,signature:sign.data,print:photo.print};
      show(result);set(result);
    }catch(e){say(e.message)}finally{busy(false)}
  }
  return <>
    <p>Enter the dimensions from your own form. Defaults are examples. 1 KB = 1024 bytes. Photos are centre cropped and signatures fit on white.</p>
    {['photo','signature'].map(k=><section key={k}><h2>{k==='photo'?'Portrait':'Signature'}</h2>
      <input aria-label={k} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{invalidate();select({...files,[k]:e.target.files[0]})}}/>
      <div className="ik-row">{['width','height','kb'].map(field=><label key={field}>{field==='kb'?'Exact KB':field+' (px)'}<input type="number" min={field==='kb'?2:20} max={field==='kb'?500:2400} value={dims[k][field]||''} onChange={e=>{invalidate();resize({...dims,[k]:{...dims[k],[field]:Number(e.target.value)}})}}/></label>)}</div>
    </section>)}
    <button onClick={prepare}>Prepare and preview</button><p role="status">{msg}</p>
    {preview&&<div className="ik-row">{Object.keys(preview).map(k=><div key={k}><img alt={k} src={'data:image/jpeg;base64,'+preview[k]}/><p>{k==='print'?'Print crop':k}</p></div>)}</div>}
    <p>ZIP includes two JPEGs and an A4 PDF with 25 prints. Print at 100%. Check the preview and your portal’s file rules before paying.</p>
  </>
}
function Resume({data:d,set}){
  function field(k,label,max,multi=false){
    const Tag=multi?'textarea':'input';
    return <label key={k}>{label}<Tag maxLength={max} value={d[k]||''} onChange={e=>set({...d,[k]:e.target.value})}/></label>
  }
  return <>
    <label>Job template<select value={d.role} onChange={e=>set({...d,role:e.target.value})}>{Object.keys(roles).map(k=><option key={k}>{k}</option>)}</select></label>
    {field('name','Full name',64)}{field('contact','Email, phone, city and portfolio',95)}
    {field('summary','Professional summary',350,true)}
    {roles[d.role].map(k=>field(k,k,850,true))}
    <article className="ik-paper"><h2>{d.name||'Your name'}</h2><strong>{d.role}</strong><p>{d.contact}</p>
      {['summary',...roles[d.role]].map(k=>d[k]&&<section key={k}><b>{k}</b><p>{d[k]}</p></section>)}
    </article>
    <p>Content preview. Empty sections are omitted. Use English and standard keyboard punctuation. Screening results depend on the employer.</p>
  </>
}
function Batch({data:d,set,busy}){
  const [msg,say]=useState('');
  async function read(e){
    const file=e.target.files[0];if(!file)return;
    e.target.value='';busy(true);say('');set({...d,rows:[]});
    try{set({...d,rows:await roster(file)})}catch(err){say(err.message)}finally{busy(false)}
  }
  return <>
    <label>Document<select value={d.type} onChange={e=>set({...d,type:e.target.value})}><option>Certificate</option><option>ID card</option></select></label>
    <label>Organisation<input maxLength={65} value={d.org} onChange={e=>set({...d,org:e.target.value})}/></label>
    <label>Course or event<input maxLength={70} value={d.event} onChange={e=>set({...d,event:e.target.value})}/></label>
    <label>Excel roster (.xlsx)<input type="file" accept=".xlsx" onChange={read}/></label>
    <p>Use one sheet with columns Name, ID, Detail in that order. Keep IDs as text to preserve zeros. English only, 100 rows maximum. ID required for cards.</p>
    <a download="roster.csv" href="data:text/csv;charset=utf-8,Name%2CID%2CDetail%0AAsha%20Singh%2CST101%2CClass%2012">Sample CSV (save as .xlsx in Excel)</a>
    <p role="status">{msg}</p>
    {d.rows.length>0&&<>
      <article className="ik-paper"><b>{d.org}</b><p>{d.type==='Certificate'?'Certificate of Participation':'ID card'}</p><h2>{d.rows[0].name}</h2><p>{d.event}</p><p>{d.rows[0].detail} {d.rows[0].id}</p></article>
      <details><summary>Review {d.rows.length} entries</summary>{d.rows.map((r,i)=><p key={i}>{i+1}. {r.name} / {r.id} / {r.detail}</p>)}</details>
      <p>{d.type==='Certificate'?'One landscape certificate per page':'Eight text ID cards per A4 page'}</p>
    </>}
  </>
}
const initial={resume:{name:'',contact:'',summary:'',role:'Software developer'},batch:{org:'',event:'',type:'Certificate',rows:[]},exam:null};
export default function IndiaKits({kind}){
  const kit=kits[kind],Tool={exam:Exam,resume:Resume,batch:Batch}[kind];
  const [data,set]=useState(initial[kind]),[busy,lock]=useState(false),[pending,save]=useState(null),[status,say]=useState('');
  useSeo({title:kit.name+' | PikFinder',description:kit.desc,canonical:SITE_URL+kit.path});
  async function pay(hosted=false){
    if(busy)return;
    lock(true);say('Preparing...');
    let ticket=pending;
    try{
      if(!ticket){
        if(!data)throw Error('Prepare your files first.');
        const d=kind==='resume'?Object.fromEntries(['name','contact','role','summary',...roles[data.role]].map(k=>[k,data[k]||''])):data;
        validateKit(kind,d);
        const image=JSON.stringify(d);
        ticket=await startCheckout(kind,image,new TextEncoder().encode(image),kit.price*100,kit.name,true,hosted);
        save(ticket);
        if(ticket.hosted){say('Your link is ready for one hour. Open Razorpay, pay once, then return here to verify.');return}
      }
      say('Checking payment and creating your download...');
      const blob=await redeem(ticket);
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=kind+(kind==='exam'?'.zip':'.pdf');
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      save(null);say('Download requested. Check your downloads.');
    }catch(e){say(ticket?'Reference '+(ticket.payment||ticket.order)+'. Retry in this tab without paying again. '+e.message:e.message)}
    finally{lock(false)}
  }
  return <main className="ik">
    <Link to="/tools">PikFinder / Tools</Link><h1>{kit.name}</h1><p>{kit.desc}</p>
    <div className="ik-layout">
      <fieldset disabled={busy||!!pending}><Tool data={data} set={set} busy={lock}/></fieldset>
      <aside><small>ONE-TIME EXPORT</small><h2>₹{kit.price} / {kind==='exam'?'bundle':kind==='batch'?'batch':'PDF'}</h2>
        <p>No login or subscription. After payment your prepared data is sent for temporary server processing. Only use details you have permission to share.</p>
        {pending?.hosted&&<a href={pending.url} target="_blank" rel="noopener noreferrer" style={{display:'block',fontWeight:700,paddingBlock:14}}>Open Razorpay in new tab ↗</a>}
        <button type="button" disabled={busy} onClick={()=>pay()}>{busy?'Please wait...':pending?'Verify payment & download':'Pay ₹'+kit.price+' with Razorpay'}</button>
        {!pending&&<button type="button" style={{marginTop:10,background:'transparent',color:'inherit'}} disabled={busy} onClick={()=>pay(true)}>Popup not opening? Create payment link</button>}
        {pending?.hosted&&!busy&&<button type="button" style={{marginTop:10,background:'transparent',color:'inherit'}} onClick={()=>{if(window.confirm('Only leave if you have not paid. This tab is needed to download after payment.')){save(null);say('')}}}>Return to editing</button>}
        <p role="status">{status}</p><p>Keep this tab open through download. <Link to="/contact">Support</Link></p>
      </aside>
    </div>
  </main>
}
