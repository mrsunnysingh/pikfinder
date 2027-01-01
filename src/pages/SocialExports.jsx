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

function Editor({uid}){
  const storageKey='pf-layouts-v1:'+uid;
  const [presets,setPresets]=useState(()=>{
    try{const data=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(data)?data:[]}catch{return []}
  });
  const [name,setName]=useState('');
  const [target,setTarget]=useState('');
  const [overrides,setOverrides]=useState({});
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
  const reset=()=>{setCrop({x:0.5,y:0.5,zoom:1});setOverrides({});setTarget('')};
  const strip=mode==='carousel';
  const focused=!strip && selected.includes(target)?target:'';
  const current=overrides[focused]||crop;
  function adjust(key,value){
    const next={...current,[key]:value};
    if(focused)setOverrides({...overrides,[focused]:next});
    else setCrop(next);
  }
  function store(next){
    try{localStorage.setItem(storageKey,JSON.stringify(next));setPresets(next);setName('');setError('')}
    catch{setError('This browser could not save layouts. Check device storage.')}
  }
  function saveLayout(){
    const title=name.trim();
    if(!title || !strip&&!selected.length)return;
    if(presets.some(p=>p.title.toLowerCase()===title.toLowerCase())){setError('Choose another name for this layout.');return}
    store([...presets,{title,mode,count,format,selected,crop,overrides}]);
  }
  function apply(p){
    setMode(p.mode);setCount(p.count);setFormat(p.format);setSelected(p.selected);
    setCrop(p.crop);setOverrides(p.overrides);setTarget('');setError('');
  }
  const frames=image?framesFor(image.naturalWidth,image.naturalHeight,{mode,count,format,selected,...crop,overrides}):[];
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
      setImage(picture);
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
      <p>{strip?'Split one wide design into ordered slides. For an exact fit, use '+count*sizes[format].w+' × '+sizes[format].h+' px.':'Pick the formats you need. Set a shared crop, then fine-tune individual sizes.'}</p>
      <label className="sx-upload">{image?'Replace image':'Choose an image'}
        <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{load(e.target.files[0]);e.target.value=''}}/>
        <small>JPG, PNG or WebP · 25 MB max · Processed on this device</small>
      </label>
      <div className="sx-row">{strip?<><label>Slides <select value={count} onChange={e=>setCount(+e.target.value)}>
        {Array.from({length:9},(_,i)=><option key={i}>{i+2}</option>)}</select></label>
        <label>Format <select value={format} onChange={e=>setFormat(+e.target.value)}>
          {sizes.slice(0,2).map((s,i)=><option key={s.name} value={i}>{s.name} · {s.w} × {s.h}</option>)}</select></label></>:
        sizes.map(s=><label key={s.name}><input type="checkbox" checked={selected.includes(s.name)} onChange={e=>setSelected(e.target.checked?[...selected,s.name]:selected.filter(v=>v!==s.name))}/> {s.name} · {s.w} × {s.h}</label>)}</div>
      <details className="sx-layouts" open={presets.length>0}>
        <summary>Reusable layouts ({presets.length})</summary>
        <p>Save sizes and crops in this browser for the next project. Images stay out of saved layouts.</p>
        <div className="sx-row"><input aria-label="Layout name" placeholder="Client or campaign name" maxLength={48} value={name} onChange={e=>setName(e.target.value)}/>
          <button disabled={!name.trim()||(!strip&&!selected.length)} onClick={saveLayout}>Save layout</button></div>
        {presets.map(p=><div className="sx-row" key={p.title}><button onClick={()=>apply(p)}>Apply {p.title}</button>
          <button aria-label={'Delete '+p.title} onClick={()=>{if(window.confirm('Delete this saved layout?'))store(presets.filter(v=>v.title!==p.title))}}>Delete</button></div>)}
      </details>
      {image&&<>
        {!strip&&<div className="sx-row"><label>Adjust crop <select value={focused} onChange={e=>setTarget(e.target.value)}>
          <option value="">Shared crop</option>{selected.map(s=><option key={s} value={s}>{s}{overrides[s]?' (custom)':''}</option>)}
        </select></label>
        {focused&&overrides[focused]&&<button onClick={()=>{const next={...overrides};delete next[focused];setOverrides(next)}}>Use shared crop</button>}</div>}
        <div className="sx-row">{[['x','Horizontal'],['y','Vertical'],['zoom','Zoom']].map(([key,label])=>
          <label key={key}>{label} <input type="range" min={key==='zoom'?1:0} max={key==='zoom'?3:1} step=".01" value={current[key]} onChange={e=>adjust(key,+e.target.value)}/></label>)}
          <button onClick={reset}>Reset all crops</button></div>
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
    <small>CREATOR PRO</small><h1>Social exports</h1><Link to="/dashboard/carousel">Create a carousel from text →</Link>
    {!authReady?<p>Checking your plan...</p>:active?<Editor key={user.uid} uid={user.uid}/>:<>
      <p>Split a panorama into up to 10 slides or turn one image into five social formats. Fine-tune each crop, save reusable client layouts and download numbered PNGs or a multipage PDF.</p>
      <Link to="/pricing">View Creator Pro plans</Link></>}
  </section>;
}
