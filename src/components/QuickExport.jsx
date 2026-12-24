import { useEffect, useRef, useState } from 'react';
import { DownloadSimple, UploadSimple, ArrowRight, Crop } from '@phosphor-icons/react';

const samples = ['/demos/compress-before.jpg','/demos/studio-after.png'];
const ratios = {Original:0, '1:1':1, '4:5':0.8, '16:9':16/9};
const kb = blob => (blob.size / 1024).toFixed(1) + ' KB';

async function render(photo, ratio, width, type, position, quality=85) {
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

function BatchEditor(){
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
    setArchive(null); setMessage('');
    setRows(old=>old.map(({file,name})=>({file,name})));
  }
  function select(files){
    if(!files.length || running)return;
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
          const output=await render(img,settings.ratio,settings.width,settings.format,.5,settings.quality);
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
  return <>
    <button className="pf-batch-link" onClick={()=>dialog.current.showModal()}>Batch export <ArrowRight/></button>
    <dialog className="pf-batch" ref={dialog} aria-labelledby="batch-heading" onCancel={()=>{stop.current=true;}}>
      <div className="pf-toolbar"><h2 id="batch-heading">Batch export</h2>
        <button className="pf-upload" onClick={()=>{stop.current=true;dialog.current.close();}}>Close</button></div>
      <p>Resize and convert up to 20 photos on this device. Each crop is centered. Smaller photos keep their size.</p>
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
      <div className="pf-toolbar">{running?<button onClick={()=>{stop.current=true;}}>Cancel</button>:<button className={archive?'':'pf-primary'} disabled={!rows.length||!valid} onClick={()=>processFiles()}>Process images</button>}
        {!running&&rows.some(r=>r.status&&!r.outputFile)&&<button onClick={()=>processFiles(true)}>Retry skipped</button>}
        {archive&&<a className="pf-primary" href={archive} download="pikfinder-images.zip">Download {settings.format.toUpperCase()} files</a>}</div>
    </dialog>
  </>;
}
