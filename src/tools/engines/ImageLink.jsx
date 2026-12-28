import {ArrowRight,Copy,Globe,LinkSimple,ShareNetwork,Trash} from '@phosphor-icons/react';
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

function MyLinks({uid,preview,clear,stage,login,ready}){
  const [links,setLinks]=useState([]);
  const [busy,setBusy]=useState(uid?'Loading links...':'');
  const [message,setMessage]=useState('');
  const [copied,setCopied]=useState('');
  const [latest,setLatest]=useState('');
  useEffect(()=>{
    if(!uid)return;
    let active=true;
    request(uid).then(rows=>{if(active)setLinks(rows)}).catch(e=>{if(active)setMessage(e.message)}).finally(()=>{if(active)setBusy('')});
    return ()=>{active=false};
  },[uid]);
  async function update(id){
    if(id && !confirm('Delete this image? Everyone with the link will lose access.'))return;
    setBusy(id?'Deleting link...':'Creating your link...');setMessage('');setCopied('');
    try{
      const rows=id?await request(uid,'DELETE',id):await request(uid,'POST','manage',preview.src.split(',')[1]);
      setLinks(rows);
      if(!id){
        setLatest(rows.find(row=>!links.some(old=>old.id===row.id))?.id);
        clear();
      }
      setMessage(id?'Link deleted.':'Link ready. Copy or share it below.');
    }catch(e){setMessage(e.message)}finally{setBusy('')}
  }
  return <>
    <div className="il-work">
      {stage(busy==='Creating your link...')}
      <div className="il-info">
        <LinkSimple size={32} weight="bold"/>
        <h2>{preview?'Ready to share?':'One image, one link.'}</h2>
        <p>{preview?'Your preview is still on this device.':'Choose an image to preview it on this device. Sign in to publish or manage links.'}</p>
        <dl><div><dt>Output</dt><dd>WebP</dd></div><div><dt>Visibility</dt><dd><Globe size={16}/> Public</dd></div></dl>
        <p>Uploading creates a compressed copy anyone with the URL can view, save or forward. Only share images you have permission to publish.</p>
        {ready && (uid?<button disabled={!!busy||!preview||links.length>=10} onClick={()=>update()}><LinkSimple size={18}/>Upload &amp; create public link</button>:<button onClick={login}>Sign in to share <ArrowRight size={18}/></button>)}
      </div>
    </div>
    {uid && <section className="il-links">
      <h2>My image links <span>{links.length} / 10</span></h2>
      <p role="status">{busy||message||(!links.length?'Your published links will appear here.':'')}</p>
      {links.length>=10 && <p>Delete an existing image to create a new link.</p>}
      {[...links].sort((a,b)=>Number(b.id===latest)-Number(a.id===latest)).map(item=>{
        const url='https://www.pikfinder.com/i/'+item.id+'.webp';
        return <div className="il-row" key={item.id}>
          <a href={url} target="_blank" rel="noopener noreferrer"><img src={url} loading="lazy" alt="Open shared image"/></a>
          <div><small>{item.id===latest?'New  /  ':''}{new Date(item.created).toLocaleDateString()}  /  {formatBytes(item.size)}</small>
            <input readOnly aria-label="Direct image URL" value={url} onFocus={e=>e.target.select()}/>
          </div>
          <button className="il-copy" onClick={async()=>{try{await navigator.clipboard.writeText(url);setCopied(item.id)}catch{setMessage('Select the URL and copy it manually.')}}}><Copy size={17}/>{copied===item.id?'Copied':'Copy link'}</button>
          {navigator.share && <button onClick={()=>navigator.share({url}).catch(()=>setMessage('Sharing cancelled or unavailable. You can copy the link instead.'))}><ShareNetwork size={17}/>Share</button>}
          <button disabled={!!busy} onClick={()=>update(item.id)}><Trash size={17}/>Delete</button>
        </div>
      })}
    </section>}
  </>;
}

export default function ImageLink(){
  const {user,authReady,toggleAuthModal}=useContext(AppContext);
  const [preview,setPreview]=useState(null);
  const [status,setStatus]=useState('');
  const sequence=React.useRef(0);
  async function pick([file]){
    const token=++sequence.current;
    setStatus('Preparing preview...');
    try{
      const image=await encode(file);
      if(token===sequence.current){setPreview({...image,name:file.name});setStatus('')}
    }catch(e){if(token===sequence.current)setStatus(e.message)}
  }
  const clear=()=>setPreview(null);
  const stage=uploading=><div className="il-stage">
    {preview?<div className="il-preview">
      <img src={preview.src} alt="Image to share"/>
      <strong>{preview.name}</strong>
      <span>{preview.width} x {preview.height} px  /  WebP</span>
      <button disabled={uploading} onClick={clear}>Choose another</button>
    </div>:<Dropzone onFiles={pick} accept="image/jpeg,image/png,image/webp" label="Choose an image" hint="Drop or paste a JPG, PNG or WebP up to 10 MB"/>}
    {status&&<p role="status">{status}</p>}
  </div>;
  return <div className="image-link">
    <MyLinks key={user?.uid||'guest'} uid={user?.uid} ready={authReady} preview={preview} clear={clear} stage={stage} login={()=>toggleAuthModal('login','image_link')}/>
  </div>
}