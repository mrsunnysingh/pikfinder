import {useContext,useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {AppContext} from '../context/AppContext';
import {drawFrame,framesFor,makeOutput,sizes} from '../lib/socialFrames';
import '../styles/socialExports.css';

function Preview({image,frame,index}){
  const ref=useRef(null);
  useEffect(()=>drawFrame(ref.current,image,frame,true),[image,frame]);
  return <figure><canvas ref={ref} aria-label={frame.name+' preview '+(index+1)}/>
    <figcaption>{index+1} · {frame.w} × {frame.h}</figcaption></figure>;
}

function Editor(){
  const [image,setImage]=useState(null);
  const [mode,setMode]=useState('carousel');
  const [format,setFormat]=useState(1);
  const [count,setCount]=useState(3);
  const [selected,setSelected]=useState(sizes.slice(0,3).map(s=>s.name));
  const [crop,setCrop]=useState({x:0.5,y:0.5,zoom:1});
  const [busy,setBusy]=useState('');
  const [error,setError]=useState('');
  const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false}},[]);
  const reset=()=>setCrop({x:0.5,y:0.5,zoom:1});
  const strip=mode==='carousel';
  const frames=image?framesFor(image.naturalWidth,image.naturalHeight,{mode,count,format,selected,...crop}):[];
  async function load(file){
    if(!file)return;
    setError('');
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>25*1024*1024){
      setError('Choose a JPG, PNG or WebP file up to 25 MB.');return;
    }
    setBusy('Opening image...');
    const url=URL.createObjectURL(file);
    try{
      const picture=new Image();
      picture.src=url;
      await picture.decode();
      if(picture.naturalWidth*picture.naturalHeight>50000000)throw Error();
      setImage(picture);reset();
    }catch{setError('Could not open this image. Try a smaller file under 50 megapixels.')}
    finally{URL.revokeObjectURL(url);setBusy('')}
  }
  async function save(pdf){
    if(busy||!frames.length)return;
    setBusy('Preparing '+(pdf?'PDF':'ZIP')+'...');setError('');
    try{
      const blob=await makeOutput(image,frames,pdf);
      if(!mounted.current)return;
      const a=document.createElement('a');
      a.href=URL.createObjectURL(blob);
      a.download='PikFinder-'+mode+(pdf?'.pdf':'.zip');
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    }catch{setError('Export failed. Try fewer slides or a smaller image.')}
    finally{setBusy('')}
  }
  return <>
    <fieldset disabled={!!busy}>
      <div className="sx-row">{[['carousel','Carousel splitter'],['social','Social sizes']].map(([id,label])=>
        <button key={id} aria-pressed={mode===id} onClick={()=>setMode(id)}>{label}</button>)}</div>
      <p>{strip?'Split one wide design into ordered slides. For an exact fit, use '+count*sizes[format].w+' × '+sizes[format].h+' px.':'Pick the formats you need. Adjust the shared focus point and check each crop before exporting.'}</p>
      <label className="sx-upload">{image?'Replace image':'Choose an image'}
        <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{load(e.target.files[0]);e.target.value=''}}/>
        <small>JPG, PNG or WebP · 25 MB max · Processed on this device</small>
      </label>
      <div className="sx-row">{strip?<><label>Slides <select value={count} onChange={e=>setCount(+e.target.value)}>
        {Array.from({length:9},(_,i)=><option key={i}>{i+2}</option>)}</select></label>
        <label>Format <select value={format} onChange={e=>setFormat(+e.target.value)}>
          {sizes.slice(0,2).map((s,i)=><option key={s.name} value={i}>{s.name} · {s.w} × {s.h}</option>)}</select></label></>:
        sizes.map(s=><label key={s.name}><input type="checkbox" checked={selected.includes(s.name)} onChange={e=>setSelected(e.target.checked?[...selected,s.name]:selected.filter(v=>v!==s.name))}/> {s.name} · {s.w} × {s.h}</label>)}</div>
      {image&&<>
        <div className="sx-row">{[['x','Horizontal'],['y','Vertical'],['zoom','Zoom']].map(([key,label])=>
          <label key={key}>{label} <input type="range" min={key==='zoom'?1:0} max={key==='zoom'?3:1} step=".01" value={crop[key]} onChange={e=>setCrop({...crop,[key]:+e.target.value})}/></label>)}
          <button onClick={reset}>Reset crop</button></div>
        <div className={'sx-preview '+(strip?'sx-strip':'')}>{frames.map((frame,i)=><Preview key={i} index={i} frame={frame} image={image}/>)}</div>
        {!frames.length?<p>Select at least one size.</p>:frames.some(f=>f.sw+0.01<f.w)?<p>Some crops need enlarging and may look softer. Use a larger original for sharper results.</p>:null}
        <div className="sx-row"><button className="sx-download" disabled={!frames.length} onClick={()=>save(false)}>Download PNGs as ZIP</button>
        <button disabled={!frames.length} onClick={()=>save(true)}>Download PDF</button>
        <button onClick={()=>{setImage(null);setError('')}}>Clear image</button></div>
      </>}
    </fieldset>
    <div role="status">{busy||error}</div>
  </>;
}

export default function SocialExports(){
  const {user,isLoggedIn,authReady}=useContext(AppContext);
  const [now,tick]=useState(Date.now);
  useEffect(()=>{const id=setInterval(()=>tick(Date.now()),30000);return ()=>clearInterval(id)},[]);
  const end=user?.subscription?.currentPeriodEnd;
  const active=isLoggedIn && user?.isPremium && (user.isAdmin||!end||Date.parse(end)>now);
  return <section className="social-exports">
    <small>CREATOR PRO</small><h1>Social exports</h1>
    {!authReady?<p>Checking your plan...</p>:active?<Editor key={user.uid}/>:<>
      <p>Split a panorama into up to 10 slides or turn one image into five social formats. Download numbered PNGs or a multipage PDF.</p>
      <Link to="/pricing">View Creator Pro plans</Link></>}
  </section>;
}
