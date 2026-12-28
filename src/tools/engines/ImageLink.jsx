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
      if(!id)clear();
      setMessage(id?'Link deleted.':'Your link is ready. Copy it below.');
    }catch(e){setMessage(e.message)}finally{setBusy(false)}
  }
  return <>
    {preview && <button className="btn-primary" disabled={busy||links.length>=10} onClick={()=>update()}>Upload &amp; create public link</button>}
    <p role="status">{busy?'Please wait...':message}</p>
    <h3>My image links ({links.length}/10)</h3>
    {links.length===10 && <p>Delete an existing image to create a new link.</p>}
    {links.map(item=>{
      const url='https://www.pikfinder.com/i/'+item.id+'.webp';
      return <div className="il-row" key={item.id}>
        <a href={url} target="_blank" rel="noopener noreferrer"><img src={url} loading="lazy" alt="Open shared image"/></a>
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
  return <div className="image-link">
    {preview?<div className="il-preview"><img src={preview.src} alt="Image to share"/><span>{preview.width} x {preview.height} WebP</span><button className="btn-outline" onClick={()=>setPreview(null)}>Choose another</button></div>:
      <Dropzone onFiles={pick} accept="image/jpeg,image/png,image/webp" label="Choose an image or drop it here" hint="JPG, PNG or WebP up to 10 MB"/>}
    {status&&<p role="status">{status}</p>}
    <p>Preview stays on your device. Creating a link uploads a compressed WebP copy. Anyone with the URL can view, save or forward it. Only share images you have permission to publish.</p>
    {authReady && (user?.uid?<MyLinks key={user.uid} uid={user.uid} preview={preview} clear={()=>setPreview(null)}/>:<button className="btn-primary" onClick={()=>toggleAuthModal('login','image_link')}>Sign in to create or manage links</button>)}
  </div>
}
