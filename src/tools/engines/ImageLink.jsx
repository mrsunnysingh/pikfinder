import React,{useContext,useEffect,useState} from 'react';
import {AppContext} from '../../context/AppContext';
import {auth} from '../../firebase';
import {Dropzone,formatBytes} from '../ToolShell';
import './imageLink.css';

async function encode(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10485760)throw Error('Choose a JPG, PNG or WebP up to 10 MB.');
  const bitmap=await createImageBitmap(file).catch(()=>{throw Error('Unable to read this image.')});
  try{
    const canvas=document.createElement('canvas');
    let scale=Math.min(1,2048/Math.max(bitmap.width,bitmap.height));
    for(let i=0;i<8;i++){
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
      const src=canvas.toDataURL('image/webp',.88);
      if(!src.startsWith('data:image/webp;'))throw Error('This browser cannot export WebP. Try Chrome or Edge.');
      if(src.length<=800020)return {src,width:canvas.width,height:canvas.height};
      scale*=.78;
    }
    throw Error('Please choose a smaller image.');
  } finally {bitmap.close()}
}

async function request(uid,method='GET',id='manage',data){
  const account=auth?.currentUser;
  if(!account || account.uid!==uid)throw Error('Please sign in again.');
  const response=await fetch('/api/qr?image='+id,{method,cache:'no-store',
    headers:{Authorization:'Bearer '+await account.getIdToken(),'Content-Type':'application/json'},
    body:data?JSON.stringify({data}):undefined});
  const result=await response.json().catch(()=>({}));
  if(!response.ok || !Array.isArray(result.links))throw Error(result.error||'Image sharing is unavailable. Please retry.');
  return result.links;
}

function MyLinks({uid,preview,clear}){
  const [links,setLinks]=useState([]);
  const [busy,setBusy]=useState(true);
  const [message,setMessage]=useState('');
  const [copied,setCopied]=useState('');
  const [selected,setSelected]=useState('');
  useEffect(()=>{
    let active=true;
    request(uid).then(rows=>{if(active)setLinks(rows)}).catch(e=>{if(active)setMessage(e.message)}).finally(()=>{if(active)setBusy(false)});
    return ()=>{active=false};
  },[uid]);
  async function update(id){
    if(id && !confirm('Delete this image? Everyone with the link will lose access.'))return;
    setBusy(true);setMessage('');setCopied('');
    try{
      const rows=id?await request(uid,'DELETE',id):await request(uid,'POST','manage',preview.src.split(',')[1]);
      setLinks(rows);
      if(!id){setSelected(rows[0]?.id);clear();requestAnimationFrame(()=>document.querySelector('.pf-url-maker .il-published')?.scrollIntoView({block:'center'}))}
      setMessage(id?'Link deleted.':'Your link is ready. Copy it below.');
    }catch(e){setMessage(e.message)}finally{setBusy(false)}
  }
  const active=links.find(row=>row.id===selected)||links[0];
  const direct=active?'https://www.pikfinder.com/i/'+active.id+'.webp':'';
  const formats=[
    ['Direct URL',direct],
    ['Markdown','![Image]('+direct+')'],
    ['BBCode','[img]'+direct+'[/img]'],
    ['HTML','<img src="'+direct+'" alt="Image">']
  ];
  return <>
    {preview && <button className="btn-primary" disabled={busy||links.length>=10} onClick={()=>update()}>Upload &amp; create public link</button>}
    <p role="status">{busy?'Please wait...':message}</p>
    {active && !preview && <section className="il-published">
      <div className="il-image">
        <a href={direct} target="_blank" rel="noopener noreferrer"><img src={direct} alt="Open full image"/></a>
        <small>WebP · {formatBytes(active.size)} · Public</small>
      </div>
      <div className="il-formats">
        <h3>Copy Image Links</h3>
        {formats.map(([label,value])=><div key={label}>
          <label>{label}<input aria-label={label} readOnly value={value} onFocus={e=>e.target.select()}/></label>
          <button type="button" aria-label={'Copy '+label} onClick={async()=>{
            try{await navigator.clipboard.writeText(value);setCopied(value)}
            catch{setMessage('Select the field and copy it manually.')}
          }}>{copied===value?'Copied':'Copy'}</button>
        </div>)}
      </div>
    </section>}
    <h3>My image links ({links.length}/10)</h3>
    {!!links.length && !preview && <p>Select a thumbnail to see all four link formats.</p>}
    {links.length===10 && <p>Delete an existing image to create a new link.</p>}
    {links.map(item=>{
      const url='https://www.pikfinder.com/i/'+item.id+'.webp';
      return <div className="il-row" key={item.id}>
        <button type="button" className="il-thumb" aria-pressed={item.id===active?.id} onClick={()=>{setSelected(item.id);setCopied('');document.querySelector('.pf-url-maker .il-published')?.scrollIntoView({block:'center'})}} disabled={!!preview}><img src={url} loading="lazy" alt="Preview and copy image links"/></button>
        <div><small>{new Date(item.created).toLocaleDateString()} / {formatBytes(item.size)}</small>
          <input readOnly aria-label="Direct image URL" value={url} onFocus={e=>e.target.select()}/>
        </div>
        <button className="btn-primary" onClick={async()=>{try{await navigator.clipboard.writeText(url);setCopied(item.id)}catch{setMessage('Select the URL and copy it manually.')}}}>{copied===item.id?'Copied':'Copy link'}</button>
        {navigator.share && <button className="btn-outline" onClick={()=>navigator.share({url}).catch(()=>{})}>Share</button>}
        <button className="btn-outline" disabled={busy} onClick={()=>update(item.id)}>Delete</button>
      </div>
    })}
  </>;
}

export default function ImageLink(){
  const {user,authReady,toggleAuthModal}=useContext(AppContext);
  const [preview,setPreview]=useState(null);
  const [status,setStatus]=useState('');
  async function pick([file]){
    setStatus('Preparing preview...');
    try{setPreview(await encode(file));setStatus('')}catch(e){setStatus(e.message)}
  }
  return <div className="pf-url-maker">
    <div className="il-heading">
      <h2>{preview?'Review your image':'Select an image'}</h2>
      <span>{preview?'Local preview':'10 MB max'}</span>
    </div>
    <div className="il-stage">
    {!preview && <svg className="il-art" aria-hidden="true" viewBox="0 0 160 110">
      <g transform="rotate(11 84 54)"><rect x="38" y="13" width="100" height="80" rx="11" fill="#b4a6fa"/></g>
      <g transform="rotate(-9 70 56)">
        <rect x="18" y="15" width="102" height="80" rx="11" fill="white" stroke="#d1c8f9"/>
        <rect x="25" y="22" width="88" height="66" rx="6" fill="#e1dcff"/>
        <circle cx="88" cy="41" r="11" fill="#ff9769"/>
        <path d="M25 75L54 44L96 88H31Q25 88 25 82Z" fill="#8975ec"/>
        <path d="M25 81Q47 84 75 65T113 58V82Q113 88 107 88H31Q25 88 25 81Z" fill="#4537a4"/>
      </g>
      <circle cx="119" cy="78" r="23" fill="#282055" stroke="white" strokeWidth="3"/>
      <path d="M114 76L110 80A6 6 0 0 0 118 89L123 84M124 80L128 76A6 6 0 0 0 120 67L115 72M114 83L124 73" stroke="white" strokeWidth="3" strokeLinecap="round" fill="none"/>
    </svg>}
    {preview?<div className="il-preview"><img src={preview.src} alt="Image to share"/><span>{preview.width} x {preview.height} WebP</span><button className="btn-outline" onClick={()=>setPreview(null)}>Choose another</button></div>:
      <Dropzone onFiles={pick} accept="image/jpeg,image/png,image/webp" label="Browse images" hint="Drop or paste a JPG, PNG or WebP here"/>}
    </div>
    {status&&<p role="status">{status}</p>}
    <div className="il-notice">
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>
      <div><strong>Anyone with the link can view it</strong>
      <p>Preview stays on this device. Creating a link uploads a compressed WebP copy that others can save or forward. Only share images you have permission to publish.</p></div>
    </div>
    {authReady && (user?.uid?<MyLinks key={user.uid} uid={user.uid} preview={preview} clear={()=>setPreview(null)}/>:<button className="btn-primary" onClick={()=>toggleAuthModal('login','image_link')}>Sign in to create or manage links &#8594;</button>)}
  </div>
}
