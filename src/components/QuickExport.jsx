import {db,isFirebaseConfigured} from '../firebase';
import {doc,onSnapshot,runTransaction} from 'firebase/firestore';
import { AppContext } from "../context/AppContext";
import { useContext, useEffect, useRef, useState } from 'react';
import { DownloadSimple, UploadSimple, ArrowRight, Crop } from '@phosphor-icons/react';

const samples = ['/demos/compress-before.jpg','/demos/studio-after.png'];
const ratios = {Original:0, '1:1':1, '4:5':0.8, '16:9':16/9};
const kb = blob => (blob.size / 1024).toFixed(1) + ' KB';

async function render(photo, ratio, width, type, position, quality=85, brand=null) {
  const {naturalWidth:w,naturalHeight:h} = photo;
  const aspect = ratios[ratio] || w/h;
  const sw = Math.min(w,h*aspect), sh = sw/aspect;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1,Math.min(width,Math.round(sw)));
  canvas.height = Math.max(1,Math.round(canvas.width/aspect));
  const ctx = canvas.getContext('2d');
  if (type === 'jpeg') {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
  }
  ctx.drawImage(photo,(w-sw)*position,(h-sh)*position,sw,sh,0,0,canvas.width,canvas.height);
  if(brand?.logo){
    const logo=new Image();
    logo.src=brand.logo;
    await logo.decode();
    const scale=Math.min(canvas.width*.22/logo.naturalWidth,canvas.height*.13/logo.naturalHeight,1);
    const pad=Math.min(canvas.width,canvas.height)*.035;
    ctx.drawImage(logo,pad,pad,logo.naturalWidth*scale,logo.naturalHeight*scale);
  }
  if(brand?.mark){
    const size=Math.max(1,Math.round(Math.min(canvas.width,canvas.height)*.035));
    ctx.font='600 '+size+'px sans-serif';
    const w=Math.min(canvas.width*.75,ctx.measureText(brand.mark).width+size*1.4);
    const x=canvas.width-w-size, y=canvas.height-3*size;
    ctx.fillStyle=brand.color;
    ctx.fillRect(x,y,w,size*2);
    const [r,g,b]=brand.color.slice(1).match(/../g).map(v=>parseInt(v,16));
    ctx.fillStyle=r*.299+g*.587+b*.114>150?'#111':'#fff';
    ctx.textBaseline='middle';
    ctx.fillText(brand.mark,x+size*.7,y+size,Math.max(1,w-size*1.4));
  }
  const blob = await new Promise(resolve=>canvas.toBlob(resolve,'image/'+type,quality/100));
  if (!blob || blob.type !== 'image/'+type) throw Error('Unsupported format');
  return {blob,width:canvas.width,height:canvas.height};
}

export default function QuickExport(){
  const input = useRef(null);
  const [photo,setPhoto] = useState(null);
  const [ratio,setRatio] = useState('Original');
  const [position,setPosition] = useState(50);
  const [type,setType] = useState('webp');
  const [step,setStep] = useState(0);
  const [error,setError] = useState('');
  const [result,setResult] = useState(null);
  const [busy,setBusy] = useState(false);
  const serial = useRef(0);
  async function load(source){
    const id = ++serial.current;
    const file = typeof source !== 'string';
    setError('');
    if(file && (!['image/jpeg','image/png','image/webp'].includes(source.type) || source.size>20971520)){
      setError('Choose a JPG, PNG or WebP up to 20 MB.'); return;
    }
    const img = new Image();
    img.src = file ? URL.createObjectURL(source) : source;
    try{
      await img.decode();
      if(id!==serial.current){if(file) URL.revokeObjectURL(img.src); return;}
      if(Math.max(img.naturalWidth,img.naturalHeight)>16384 || img.naturalWidth*img.naturalHeight>32000000) throw Error();
      setResult(null); setPhoto(img); setRatio('Original'); setPosition(50); setStep(file?1:0);
    }catch{
      if(file) URL.revokeObjectURL(img.src);
      if(id===serial.current) setError('Could not open this image. Try a smaller file under 32 MP.');
    }
  }
  useEffect(()=>{const timer=setTimeout(()=>load(samples[0]),0); return ()=>{clearTimeout(timer);};},[]);
  useEffect(()=>()=>{if(photo?.src.startsWith('blob:')) URL.revokeObjectURL(photo.src);},[photo]);
  useEffect(()=>{
    let active=true, url;

    if(step!==2 || !photo) return;
    render(photo,ratio,1920,type,position/100).then(data=>{
      if(!active)return;
      url=URL.createObjectURL(data.blob);
      setResult({...data,url});
    }).catch(()=>{if(active)setError('Export unavailable. Try JPEG or a smaller photo.');});
    return ()=>{active=false;if(url) URL.revokeObjectURL(url);};
  },[step,photo,ratio,type,position]);

  async function pack(){
    setBusy(true);setError('');
    try{
      const {default:Zip}=await import('jszip');
      const zip=new Zip(), sources=[];
      for (const width of [...new Set([480,960,1440,result.width].filter(w=>w<=result.width))].sort((a,b)=>a-b)){
        const data=width===result.width?result:await render(photo,ratio,width,type,position/100);
        const name='image-'+width+'.'+type;
        zip.file(name,data.blob);
        sources.push(name+' '+width+'w');
      }
      zip.file('index.html','<img src="image-'+result.width+'.'+type+'" srcset="'+sources.join(', ')+'" sizes="100vw" width="'+result.width+'" height="'+result.height+'" style="max-width:100%;height:auto" alt="">');
      const a=document.createElement('a');
      a.href=URL.createObjectURL(await zip.generateAsync({type:'blob'}));
      a.download='pikfinder-web.zip';a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }catch{setError('Could not create ZIP. Try downloading one image.');}
    finally{setBusy(false);}
  }
  const shift=position+'% '+position+'%';
  return <div className="pf-editor" id="quick-export">
    <input hidden ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{if(e.target.files[0])load(e.target.files[0]);e.target.value='';}}/>
    <div className="pf-toolbar">
      {['Preview','Crop','Export'].map((name,i)=><button type="button" disabled={!photo||busy} aria-pressed={step===i} key={name} onClick={()=>{if(step!==i)setResult(null);setStep(i);setError('');}}>{name}</button>)}
      <button className="pf-upload" disabled={busy} onClick={()=>input.current.click()}><UploadSimple size={18}/>Upload</button>
    </div>
    <div className="pf-stage" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy&&e.dataTransfer.files[0])load(e.dataTransfer.files[0]);}}>
      {photo && <div className="pf-print" style={{aspectRatio:ratios[ratio]||photo.naturalWidth/photo.naturalHeight,height:`min(88cqh, ${92/(ratios[ratio]||photo.naturalWidth/photo.naturalHeight)}cqw)`}}>
        <img src={result?.url||photo.src} style={{objectPosition:shift}} alt="Image export preview"/>
        {step===1&&<div className="pf-grid"/>}
      </div>}
    </div>
    {error&&<div role="alert">{error}</div>}
    <div className="pf-toolbar pf-bottom">
      {step===0&&<>{samples.map((src,i)=><button disabled={busy} key={src} aria-label={'Preview sample '+(i+1)} className="pf-thumb" onClick={()=>load(src)}><img src={src} alt=""/></button>)}
        <button className="pf-primary" onClick={()=>setStep(1)}><Crop size={17}/>Crop image</button></>}
      {step===1&&<><select aria-label="Crop ratio" value={ratio} onChange={e=>setRatio(e.target.value)}>{Object.keys(ratios).map(r=><option key={r}>{r}</option>)}</select>
        {ratio!=='Original'&&<input aria-label="Crop position" type="range" value={position} onChange={e=>setPosition(+e.target.value)}/>}
        <button className="pf-primary" onClick={()=>setStep(2)}>Export <ArrowRight/></button></>}
      {step===2&&<><select aria-label="File format" disabled={busy} value={type} onChange={e=>{setError('');setResult(null);setType(e.target.value);}}>{['webp','jpeg','png'].map(f=><option key={f} value={f}>{f.toUpperCase()}</option>)}</select>
      {result&&<><button disabled={busy} onClick={pack}>{busy?'Packing...':'Web ZIP'}</button><a className="pf-primary" href={result.url} download={'pikfinder.'+type}><DownloadSimple size={17}/>{kb(result.blob)}</a></>}</>}
    </div>
    <div className="pf-foot"><small aria-live="polite">{result?result.width+' × '+result.height+' px · Web ZIP includes responsive sizes and HTML':step===1?'Choose a frame, then adjust the crop.':'Try a sample or drop a photo here. Files stay on your device.'}</small><BatchEditor/></div>
  </div>;
}



const presetKey = 'pikfinder.batch.v1';
const defaults = {width:1440,format:'webp',ratio:'Original',quality:85};
const builtins = [
  {name:'Website hero',width:1920,format:'webp',ratio:'16:9',quality:82},
  {name:'Portrait post',width:1080,format:'jpeg',ratio:'4:5',quality:90},
  {name:'Product square',width:1200,format:'webp',ratio:'1:1',quality:88},
];
const libraryKey = presetKey+'.presets';
function validSettings(s){
  return Number.isInteger(s?.width) && s.width>=64 && s.width<=3840 &&
    ['jpeg','png','webp'].includes(s.format) && Object.hasOwn(ratios,s.ratio) &&
    Number.isInteger(s.quality) && s.quality>=10 && s.quality<=100;
}
function savedSettings(){
  try {
    const s={...defaults,...JSON.parse(localStorage.getItem(presetKey))};
    if(validSettings(s))return s;
  }catch { /* Private browsing can disable storage. */ }
  return defaults;
}
function readPresets(){
  try{
    const list=JSON.parse(localStorage.getItem(libraryKey));
    if(Array.isArray(list))return list.filter(p=>validSettings(p)&&typeof p.name==='string'&&p.name.trim()).slice(0,30);
  }catch { /* Ignore invalid or unavailable local data. */ }
  return [];
}

function BatchEditor({workspace=false}){
  const {user}=useContext(AppContext);
  const scope='pikfinder.projects.v1.'+(user?.uid||'guest');
  return <ProjectEditor key={scope} uid={user?.uid} scope={scope} workspace={workspace}/>;
}

export function ClientProjects(){
  return <BatchEditor workspace/>;
}

function safeLogo(value){
  return typeof value==='string' && value.length<=95000 && /^data:image\/(png|webp);base64,[a-zA-Z0-9+/]+=*$/.test(value);
}
function cleanProjects(list){
  return Array.isArray(list)?list.filter(p=>validSettings(p?.settings)&&
    ['name','client','mark','id','color'].every(k=>typeof p[k]==='string')&&
    /^#[0-9a-f]{6}$/i.test(p.color)&&(!p.logo||safeLogo(p.logo))):[];
}
function readProjects(scope){
  try{
    const data=JSON.parse(localStorage.getItem(scope));
    return cleanProjects(data);
  }catch{ /* Browser storage unavailable. */ }
  return [];
}
const blank={logo:'',name:'',client:'',mark:'',color:'#6544df',id:''};
function ProjectEditor({scope,workspace,uid}){
  const [cloud,setCloud]=useState(false);
  const [remote,setRemote]=useState(null);
  const [syncError,setSyncError]=useState(false);
  const [saving,setSaving]=useState(false);
  const [reading,setReading]=useState(false);
  const [search,setSearch]=useState('');
  const [local,setLocal]=useState(()=>readProjects(scope));
  const projects=cloud?(remote||[]):local;
  useEffect(()=>{
    if(!uid||!cloud||!isFirebaseConfigured)return;
    return onSnapshot(doc(db,'users',uid),snap=>{
      setRemote(cleanProjects(snap.data()?.pfClientProjects));
      setSyncError(false);
    },()=>setSyncError(true));
  },[uid,cloud]);
  async function uploadLogo(file){
    if(!file)return;
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5242880){
      setMessage('Choose a PNG, JPG or WebP logo under 5 MB.');return;
    }
    const url=URL.createObjectURL(file);
    setReading(true);
    try{
      const img=new Image();img.src=url;await img.decode();
      if(img.naturalWidth*img.naturalHeight>16000000)throw Error();
      const canvas=document.createElement('canvas');
      const scale=Math.min(1,360/Math.max(img.naturalWidth,img.naturalHeight));
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      const logo=canvas.toDataURL('image/webp',.9);
      if(!safeLogo(logo))throw Error();
      editBrand('logo',logo);
    }catch{setMessage('Cannot use this logo. Try a smaller PNG.');}
    finally{URL.revokeObjectURL(url);setReading(false);}
  }
  function switchStorage(){
    if((rows.length||brand.name||brand.logo||brand.mark||brand.client)&&!window.confirm("Switch project storage? This clears the open batch and unsaved changes."))return;
    setCloud(!cloud);setRemote(null);setSyncError(false);setSearch('');chooseProject(null);
  }
  const storageSwitch=()=>uid&&isFirebaseConfigured?<label className="pf-sync">
    <input type="checkbox" checked={cloud} disabled={running||reading||saving} onChange={switchStorage}/>
    {cloud?(syncError?'Sync unavailable':remote?'Account projects':'Loading account projects...'):'Use account projects'}
  </label>:<small>Local projects · This browser only</small>;


  const [brand,setBrand]=useState(blank);
  const [expanded,setExpanded]=useState(workspace);
  const [confirm,setConfirm]=useState(false);
  useEffect(()=>{
    const sync=()=>setLocal(readProjects(scope));
    window.addEventListener('storage',sync);
    window.addEventListener('pf-project-update',sync);
    return ()=>{window.removeEventListener('storage',sync);window.removeEventListener('pf-project-update',sync);};
  },[scope]);
  function resetResults(){
    setArchive(null);setMessage('');setConfirm(false);
    setRows(old=>old.map(({file,name})=>({file,name})));
  }
  function editBrand(key,value){
    setBrand({...brand,[key]:value});resetResults();
  }
  function chooseProject(p){
    setBrand(p?{...p}:blank);setSettings(p?.settings||defaults);
    setRows([]);setSelected('');setExpanded(true);resetResults();
  }
  async function saveProject(remove=false){
    const name=brand.name.trim();
    const latest=cloud?projects:readProjects(scope);
    if(!cloud&&brand.id&&latest.find(p=>p.id===brand.id)?.updated!==brand.updated){setMessage("This project changed in another tab. Reopen it before saving.");return;}
    if(!remove && (!name||!validSettings(settings)))return;
    if(!remove && latest.some(p=>p.id!==brand.id && p.name.toLowerCase()===name.toLowerCase())){
      setMessage('Choose a unique project name.');return;
    }
    const entry={...brand,name,mark:brand.mark.trim(),client:brand.client.trim(),
      id:brand.id||crypto.randomUUID(),settings};
    entry.updated=Date.now();
    if(cloud){
      setSaving(true);
      try{
        await runTransaction(db,async tx=>{
          const ref=doc(db,'users',uid);
          const snap=await tx.get(ref);
          const list=snap.data()?.pfClientProjects??[];
          if(!Array.isArray(list)||cleanProjects(list).length!==list.length)throw Error('invalid');
          const old=list.find(p=>p.id===entry.id);
          if(brand.id&&(!old||old.updated!==brand.updated))throw Error('conflict');
          const updated=list.filter(p=>p.id!==entry.id);
          if(!remove){
            if(updated.some(p=>p.name.toLowerCase()===name.toLowerCase()))throw Error('conflict');
            updated.unshift(entry);
          }
          if(!remove && new TextEncoder().encode(JSON.stringify(updated)).length>600000)throw Error('size');
          tx.set(ref,{pfClientProjects:updated},{merge:true});
        });
        if(remove)chooseProject(null);else setBrand(entry);
        setMessage(remove?'Account project removed.':'Project saved to your account.');
        setConfirm(false);
      }catch(err){
        setMessage(err.message==='conflict'?'Project changed elsewhere. Reopen it before saving.':err.message==='size'?'Account project storage full. Use smaller logos.':'Sync failed. Check your connection and try again.');
      }finally{setSaving(false);}
      return;
    }
    const next=latest.filter(p=>p.id!==entry.id);
    if(!remove)next.unshift(entry);
    try{
      localStorage.setItem(scope,JSON.stringify(next));setLocal(next);window.dispatchEvent(new Event('pf-project-update'));
      if(remove)chooseProject(null);else setBrand(entry);
      setMessage(remove?'Project removed.':'Project and export settings saved on this device.');
      setConfirm(false);
    }catch{setMessage('Cannot save projects. Check browser storage.');}
  }
  function openProject(p){
    chooseProject(p);dialog.current.showModal();
  }
  const dialog=useRef(null), picker=useRef(null), stop=useRef(false);
  const [settings,setSettings]=useState(savedSettings);
  const [presets,setPresets]=useState(readPresets);
  const [label,setLabel]=useState('');
  const [selected,setSelected]=useState('');
  function saveList(next){
    try{
      localStorage.setItem(libraryKey,JSON.stringify(next));
      setPresets(next);
      return true;
    }catch{setMessage('Could not save settings in this browser.');return false;}
  }
  function savePreset(){
    const name=label.trim();
    if(!name || !validSettings(settings))return;
    if([...builtins,...presets].some(p=>p.name.toLowerCase()===name.toLowerCase())){
      setMessage('That name is in use. Choose a different name.');return;
    }
    if(presets.length>=30){setMessage('Remove a preset before adding more.');return;}
    if(saveList([...presets,{...settings,name}])){
      setLabel('');setSelected(name);setMessage('Preset saved in this browser.');
    }
  }
  const [rows,setRows]=useState([]);
  const [message,setMessage]=useState('');
  const [running,setRunning]=useState(false);
  const [archive,setArchive]=useState(null);
  useEffect(()=>()=>{if(archive)URL.revokeObjectURL(archive);},[archive]);
  useEffect(()=>()=>{stop.current=true;},[]);
  function change(key,value){
    if(key==='preset'){
      const p=[...builtins,...presets].find(item=>item.name===value);
      setSelected(value);
      setSettings(p?{width:p.width,ratio:p.ratio,quality:p.quality,format:p.format}:defaults);
    }else{
      setSelected('');
      setSettings({...settings,[key]:value});
    }
    setConfirm(false);setArchive(null); setMessage('');
    setRows(old=>old.map(({file,name})=>({file,name})));
  }
  function select(files){
    if(!files.length || running||reading||saving)return;
    if(files.length>20){setMessage('Choose up to 20 images at once.');return;}
    setArchive(null);setMessage('');
    setRows(Array.from(files,file=>({file,name:typeof file==='string'?file.split('/').pop():file.name})));
  }
  async function processFiles(retry=false){
    setArchive(null);setRunning(true);stop.current=false;
    if(!retry)setRows(old=>old.map(({file,name})=>({file,name})));
    let count=0,bytes=0;
    try {
      const {default:Zip}=await import('jszip');
      const zip=new Zip();
      if(retry)for(const row of rows){
        if(row.outputFile){
          zip.file(row.outputFile.name,row.outputFile.blob);
          bytes+=row.outputFile.blob.size;
          count++;
        }
      }
      for(const [index,{file,name,outputFile:previous}] of rows.entries()){
        if(retry && previous)continue;
        if(stop.current)break;
        setMessage('Processing '+(index+1)+' of '+rows.length);
        let url,status,outputFile;
        const img=new Image();
        try{
          if(typeof file==='string')img.src=file;
          else{
            if(file.size>20971520 || !['image/jpeg','image/png','image/webp'].includes(file.type))throw Error();
            url=URL.createObjectURL(file);img.src=url;
          }
          await img.decode();
          if(img.naturalWidth*img.naturalHeight>32000000 || Math.max(img.naturalWidth,img.naturalHeight)>16384)throw Error();
          const output=await render(img,settings.ratio,settings.width,settings.format,.5,settings.quality,{...brand,mark:brand.mark.trim()});
          if(stop.current)break;
          if(bytes+output.blob.size>100*1024*1024){status='Skipped (100 MB limit)';}
          else{
            const stem=name.replace(/\.[^.]*$/,'').replace(/[^a-z0-9_-]+/gi,'-').slice(0,60)||'image';
            outputFile={name:String(index+1).padStart(2,'0')+'-'+stem+'.'+settings.format,blob:output.blob};
            zip.file(outputFile.name,outputFile.blob);
            bytes+=output.blob.size;count++;
            status=output.width+' × '+output.height+' · '+kb(output.blob);
          }
        }catch{status='Skipped (check size or format)';}
        finally{if(url)URL.revokeObjectURL(url);img.removeAttribute('src');}
        setRows(old=>old.map((row,i)=>i===index?{...row,status,outputFile}:row));
      }
      if(!stop.current && count){
        setMessage('Preparing download...');
        const blob=await zip.generateAsync({type:'blob'});
        if(!stop.current)setArchive(URL.createObjectURL(blob));
      }
      setMessage(stop.current?'Cancelled. Run again when ready.':count+' of '+rows.length+' ready · '+kb({size:bytes}));
    }catch{setMessage('Could not prepare download. Try fewer images.');}
    finally{setRunning(false);}
  }
  const valid=Number.isInteger(settings.width)&&settings.width>=64&&settings.width<=3840;
  const blocked=running||reading||saving;
  const visible=projects.filter(p=>(p.client+' '+p.name).toLowerCase().includes(search.trim().toLowerCase()));
  return <>
    {workspace?<section className="pf-projects" aria-label="Client projects">
      <div className="pf-toolbar"><h2>Client projects</h2>
        <button className="pf-primary" onClick={()=>openProject(null)}>New project +</button>
      </div>
      <p>Keep each client’s logo, colours and export settings together. Source photos stay on this device.</p>
      <div className="pf-project-filter">{storageSwitch()}
        <input type="search" aria-label="Find a project" placeholder="Find a project or client" value={search} onChange={e=>setSearch(e.target.value)}/>
      </div>
      {projects.length>0&&!visible.length&&<small>No matching projects.</small>}
      <div className="pf-project-list">{visible.map(p=><button key={p.id} onClick={()=>openProject(p)}>
        {p.logo?<img alt="" src={p.logo}/>:<span style={{background:p.color}}/>}<strong>{p.name}</strong>
        <small>{p.client||'Personal'} · {p.settings.width}px · {p.settings.format.toUpperCase()}</small>
      </button>)}</div>
    </section>:<button className="pf-batch-link" onClick={()=>dialog.current.showModal()}>Batch export <ArrowRight/></button>}
    <dialog className="pf-batch" ref={dialog} aria-labelledby="batch-heading" onCancel={e=>{if(saving||reading)e.preventDefault();else stop.current=true;}}>
      <div className="pf-toolbar"><h2 id="batch-heading">Batch export</h2>
        <button className="pf-upload" disabled={saving||reading} onClick={()=>{stop.current=true;dialog.current.close();}}>Close</button></div>
      <p>Resize and convert up to 20 photos on this device. Each crop is centered. Smaller photos keep their size.</p>
      <details open={expanded} onToggle={e=>setExpanded(e.currentTarget.open)} className="pf-kit">
        <summary>{brand.name||'Client project & branding'}</summary>
        {!workspace&&storageSwitch()}
        <small>{cloud?'Save shares settings and the logo across your signed-in devices. Photos stay local.':'Browser storage only. Switching storage opens a separate project list.'}</small>
        <fieldset disabled={blocked}>
          <label>Project<select value={brand.id} onChange={e=>chooseProject(projects.find(p=>p.id===e.target.value))}>
            <option value="">New project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
          </select></label>
          <label>Project name<input maxLength={50} value={brand.name} onChange={e=>editBrand('name',e.target.value)}/></label>
          <label>Client<input maxLength={50} value={brand.client} onChange={e=>editBrand('client',e.target.value)}/></label>
          <label>Watermark text<input placeholder="Optional" maxLength={35} value={brand.mark} onChange={e=>editBrand('mark',e.target.value)}/></label>
          <label className="pf-logo">Client logo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{uploadLogo(e.target.files[0]);e.target.value='';}}/></label>
          <label>Brand colour<input type="color" value={brand.color} onChange={e=>editBrand('color',e.target.value)}/></label>
        </fieldset>
        {brand.logo&&<div className="pf-toolbar pf-logo-row"><img src={brand.logo} alt="Client logo preview"/><small>Top left on every image</small><button disabled={blocked} onClick={()=>editBrand('logo','')}>Remove logo</button></div>}
        <small>{brand.mark.trim()?'The watermark appears at the bottom right of every export.':brand.logo?'Logo only. Add text for an additional watermark.':'Leave watermark text blank to export clean images.'}</small>
        <div className="pf-toolbar">
          {brand.id&&<button disabled={blocked} onClick={()=>confirm?saveProject(true):setConfirm(true)}>{confirm?'Confirm removal':'Remove project'}</button>}
          <button className="pf-primary" disabled={blocked||(cloud&&(!remote||syncError))||!valid||!brand.name.trim()} onClick={()=>saveProject()}>Save project</button>
        </div>
      </details>
      <input hidden ref={picker} type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={e=>{select(e.target.files);e.target.value='';}}/>
      <button disabled={running} className="pf-drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();select(e.dataTransfer.files);}} onClick={()=>picker.current.click()}>
        <UploadSimple size={24}/> {rows.length?'Replace photos':'Choose or drop photos'}<small>JPG, PNG, WebP · 20 MB per file · 32 MP max</small>
      </button>
      <div className="pf-toolbar"><button disabled={running} onClick={()=>select(samples)}>Try two samples</button>
        <button className="pf-upload" disabled={!valid||running} onClick={()=>{try{localStorage.setItem(presetKey,JSON.stringify(settings));setMessage('Default saved in this browser.');}catch{setMessage('Storage unavailable.');}}}>Save default</button></div>
      <div className="pf-toolbar pf-choices">
        <select aria-label="Export preset" disabled={running} value={selected} onChange={e=>change('preset',e.target.value)}>
          <option value="">Custom settings</option>
          <optgroup label="Quick presets">{builtins.map(p=><option key={p.name}>{p.name}</option>)}</optgroup>
          {presets.length>0&&<optgroup label="Saved on this device">{presets.map(p=><option key={p.name}>{p.name}</option>)}</optgroup>}
        </select>
        {presets.some(p=>p.name===selected)&&<button disabled={running} onClick={()=>{
          if(saveList(presets.filter(p=>p.name!==selected))){setSelected('');setMessage('Preset removed.');}
        }}>Remove preset</button>}
      </div>
      <fieldset disabled={running}>
        <label>Max width (px)<input type="number" min="64" max="3840" value={settings.width||''} onChange={e=>change('width',Number(e.target.value))}/></label>
        <label>Crop<select value={settings.ratio} onChange={e=>change('ratio',e.target.value)}>{Object.keys(ratios).map(r=><option key={r}>{r}</option>)}</select></label>
        <label>Format<select value={settings.format} onChange={e=>change('format',e.target.value)}>{['webp','jpeg','png'].map(f=><option key={f} value={f}>{f.toUpperCase()}</option>)}</select></label>
      </fieldset>
      {settings.format!=='png'?<label className="pf-quality">Quality {settings.quality}%
        <input disabled={running} type="range" min="10" max="100" value={settings.quality} onChange={e=>change('quality',Number(e.target.value))}/>
      </label>:<small>PNG uses lossless compression.</small>}
      <div className="pf-toolbar pf-choices">
        <input disabled={running} aria-label="Preset name" placeholder="Name these settings" maxLength={40} value={label} onChange={e=>setLabel(e.target.value)}/>
        <button disabled={running||!valid||!label.trim()} onClick={savePreset}>Save preset</button>
      </div>
      {!valid&&<small>Enter a whole number from 64 to 3840.</small>}
      <ul>{rows.map(({name,status},i)=><li key={i}><span>{name}</span><small>{status||'Queued'}</small></li>)}</ul>
      <p role="status">{message}</p>
      <div className="pf-toolbar">{running?<button onClick={()=>{stop.current=true;}}>Cancel</button>:<button className={archive?'':'pf-primary'} disabled={blocked||!rows.length||!valid} onClick={()=>processFiles()}>Process images</button>}
        {!running&&rows.some(r=>r.status&&!r.outputFile)&&<button disabled={blocked} onClick={()=>processFiles(true)}>Retry skipped</button>}
        {archive&&<a className="pf-primary" href={archive} download="pikfinder-images.zip">Download {settings.format.toUpperCase()} files</a>}</div>
    </dialog>
  </>;
}
