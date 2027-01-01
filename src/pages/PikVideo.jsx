
import {plans,cover,looks} from '../video/reelCatalog';
import Logo from '../components/Logo';
import MotionGallery from '../video/MotionGallery';
import {downloadProject} from '../video/hyperframes';
import {useState,useRef,useEffect,useContext} from 'react';
import {Link} from 'react-router-dom';
import {Play,Pause,Scissors,ArrowLeft,ArrowRight,Trash,DownloadSimple,UploadSimple,Copy} from '@phosphor-icons/react';
import {AppContext} from '../context/AppContext';
import {auth} from '../firebase';
import {useSeo} from '../hooks/useSeo';
import {Finder} from '../video/Reels';
import {asset,fromAsset,title,formats,styles,uid,duration,paint,play,dimensions,seek,stopAll} from '../video/engine';
import {draft,pack,unpack,speech} from '../video/project';
import '../styles/pikVideo.css';
import '../styles/motionGallery.css';
import '../styles/videoDesk.css';
import {paintMotion} from '../video/motion';
import ExportRoom from '../video/ExportRoom';
import {Images,MagnifyingGlass,TextT,Palette,SlidersHorizontal,ArrowCounterClockwise,ArrowClockwise,FloppyDisk,SkipBack,SquaresFour,Plus,Minus} from '@phosphor-icons/react';

const stamp=n=>Math.max(0,n).toFixed(1)+'s';
const emptyBrand={name:'',color:'#ffffff',logo:null};
const themes=Object.keys(styles);
function Range({label,value,min,max,step=1,set}){
  return <label>{label} <output>{Number(value.toFixed(2))}</output><input type="range" value={value} min={min} max={max} step={step} onChange={e=>set(+e.target.value)}/></label>
}
function Upload({accept,onFiles,label,multiple=false}){
  return <label className="pv-upload"><UploadSimple size={18}/>{label}<input type="file" accept={accept} multiple={multiple} onChange={e=>{const files=Array.from(e.target.files);e.target.value='';if(files.length)onFiles(files)}}/></label>
}
const tools={Media:Images,Stock:MagnifyingGlass,Script:TextT,Brand:Palette,Export:DownloadSimple,Edit:SlidersHorizontal};
function Thumbnail({clip}){
  const ref=useRef(null);
  useEffect(()=>{
    const c=ref.current,ctx=c.getContext('2d');
    if(clip.design){paintMotion(ctx,96,120,{...clip.design,text:clip.text},.35);return}
    const el=clip.media?.el;
    if(el){
      if(el.readyState!==undefined&&el.readyState<2)return;
      const w=el.videoWidth||el.naturalWidth,h=el.videoHeight||el.naturalHeight;
      if(!w||!h)return;
      const r=Math.max(96/w,120/h);
      ctx.drawImage(el,(96-w*r)/2,(120-h*r)/2,w*r,h*r);
    }else{
      const [paper,ink]=styles[clip.style];ctx.fillStyle=paper;ctx.fillRect(0,0,96,120);ctx.fillStyle=ink;ctx.font='bold 52px Georgia';ctx.fillText('T',30,78);
    }
  },[clip]);
  return <canvas ref={ref} width="96" height="120" aria-hidden="true"/>;
}
export default function PikVideo(){
  useSeo({title:'PikVideo | Online video editor for reels and slideshows',description:'Trim and combine clips, animate photos, add music and export videos in your browser with PikFinder.',canonical:'https://www.pikfinder.com/video-editor'});
  const {hasPro}=useContext(AppContext);
  const [entry]=useState(()=>{
    const params=new URLSearchParams(window.location.search);
    return {rows:[],edit:params.get('start')==='blank',reel:params.get('reel')};
  });
  const [exporting,showExport]=useState(false);
  const [clips,set]=useState(entry.rows),[index,pick]=useState(0),[position,at]=useState(0),[ratio,shape]=useState('9:16');
  const [brand,style]=useState(emptyBrand),[music,track]=useState(null),[volume,mix]=useState(.35);
  const [panel,tab]=useState(entry.edit?'Media':'Templates'),[script,write]=useState(''),[language,lang]=useState('English');
  const [busy,lock]=useState(''),[status,say]=useState(''),[ai,enabled]=useState(false);
  const [inspect,inspecting]=useState(!!entry.rows.length),[section,showSection]=useState(entry.rows.length?'Text':'Clip');
  const [compact,setCompact]=useState(()=>window.matchMedia('(max-width:900px)').matches);
  useEffect(()=>{
    const query=window.matchMedia('(max-width:900px)');
    const update=()=>setCompact(query.matches);
    query.addEventListener('change',update);
    return ()=>query.removeEventListener('change',update);
  },[]);
  const [detailsOpen,toggleDetails]=useState(true);
  const [reel,openReel]=useState(entry.reel);
  const [drag,dragging]=useState(false);
  const activeTool=compact&&inspect&&clips[index]?'Edit':panel;
  const [redo,future]=useState([]),[zoom,scaleTrack]=useState(1);
  const strip=useRef(null),settings=useRef(null),library=useRef(null),group=useRef(null);
  const [cursor,move]=useState(null),[undo,remember]=useState([]);
  const canvas=useRef(),engine=useRef({}),resources=useRef(new Set()),controller=useRef(),running=useRef(false);
  const selected=clips[index],total=clips.reduce((v,c)=>v+duration(c),0);
  const current=cursor?.i??index;
  const clock=clips.slice(0,current).reduce((v,c)=>v+duration(c),0)+(cursor?.t??position);
  const watching=busy==='Playing';
  const proOnly=!hasPro&&(brand.name||brand.logo||clips.some(c=>c.design?.pro||themes.indexOf(c.style)>1||c.motion==='type'||c.captions?.length||c.cutout));
  const px=64*zoom,step=zoom<1?2:1;
  function jump(seconds){
    let t=seconds;
    for(let i=0;i<clips.length;i++){
      const len=duration(clips[i]);
      if(t<len||i===clips.length-1){select(i,Math.max(0,Math.min(t,len-.001)));return}
      t-=len;
    }
  }
  useEffect(()=>{
    const row=strip.current;
    if(!row||panel==='Templates')return;
    const x=clock*px;
    if(x<row.scrollLeft||x>row.scrollLeft+row.clientWidth-4)row.scrollLeft=Math.max(0,x-row.clientWidth*.25);
  },[clock,panel,px]);
  useEffect(()=>{if(settings.current)settings.current.scrollTop=0},[index,inspect,section]);
  useEffect(()=>{if(library.current)library.current.scrollTop=0},[panel]);
  function editClip(i){
    toggleDetails(true);
    if(i!==index)select(i);
    inspecting(true);showSection(clips[i].kind==='title'?'Text':'Clip');
  }
  function register(a){resources.current.add(a);return a}
  useEffect(()=>{
    fetch('/api/ai/creator',{cache:'no-store'}).then(r=>r.json()).then(d=>enabled(d.enabled===true)).catch(()=>{});
    const hide=()=>{if(document.hidden){controller.current?.abort();stopAll(resources.current)}};
    document.addEventListener('visibilitychange',hide);
    return ()=>{document.removeEventListener('visibilitychange',hide);controller.current?.abort();stopAll(resources.current);for(const a of resources.current)URL.revokeObjectURL(a.url);engine.current.audio?.close()};
  },[]);
  useEffect(()=>{
    if(watching||exporting||!selected)return;
    let active=true;
    const c=canvas.current;[c.width,c.height]=dimensions(ratio,540);
    async function preview(){
      if(selected.kind==='video')await seek(selected.media.el,selected.start+position*selected.speed);
      if(active&&!running.current)paint(c,selected,position||Math.min(.4,duration(selected)/2),brand);
    }
    preview().catch(()=>{if(active)say('Unable to preview this file.')});
    return ()=>{active=false};
  },[selected,position,ratio,brand,watching,busy,exporting]);
  function select(i,t=0){pick(i);at(t)}
  function change(next,i=index,t=0,merge=false){
    if(next.length>40)throw Error('Use up to 40 clips per project.');
    if(!merge)remember(prev=>[...prev.slice(-39),{clips,index,position}]);
    if(!merge)group.current=null;
    future([]);set(next);select(i,t);
    if(!next.length){inspecting(false);tab('Media')}
  }
  function edit(patch){
    const next={...selected,...patch};
    const key=selected.id+Object.keys(patch).join(',');
    const now=Date.now(),merge=group.current?.key===key&&now-group.current.time<550&&['text','size','y','volume','speed','start','end','design','captions','overlayX','overlayY','overlayWidth'].includes(Object.keys(patch)[0]);
    change(clips.map((c,i)=>i===index?next:c),index,Math.min(position,duration(next)-.001),merge);
    group.current={key,time:now};
  }
  function add(rows){
    if(!rows.length||clips.length+rows.length>40){say('Add between 1 and '+(40-clips.length)+' clips.');return}
    toggleDetails(true);change([...clips,...rows],clips.length);inspecting(true);showSection(rows[0].kind==='title'?'Text':'Clip');say('');
  }
  async function task(label,fn){
    if(running.current)return;
    running.current=true;lock(label);say('');
    try{await fn()}catch(e){say(e.message||'Could not finish this action.')}
    finally{running.current=false;lock('');move(null)}
  }
  async function importFiles(files){
    if(files.length+clips.length>40)throw Error('Maximum 40 clips.');
    const rows=[];
    for(const file of files){
      if(!/^(video|image)\//.test(file.type))throw Error('Choose image or video files.');
      rows.push(fromAsset(register(await asset(file,file.type.startsWith('video')?'video':'photo'))));
    }
    add(rows);
  }
  function swap(delta){
    const rows=[...clips];rows.splice(index,1);rows.splice(index+delta,0,selected);change(rows,index+delta,position);
  }
  function split(){
    const point=selected.start+position*selected.speed;
    change([...clips.slice(0,index),{...selected,end:point},{...selected,start:point,id:uid()},...clips.slice(index+1)],index+1);
  }
  function start(){
    if(!selected)return;
    task('Playing',async()=>{
      const abort=new AbortController();controller.current=abort;
      const c=canvas.current;[c.width,c.height]=dimensions(ratio,540);
      await play({clips,canvas:c,brand,music,volume,index,start:position,engine:engine.current,
        signal:abort.signal,progress:(i,t)=>move({i,t})});
      select(0);
    });
  }
  function stop(){
    controller.current?.abort();stopAll(resources.current);
    if(cursor&&busy==='Playing')select(cursor.i,Math.max(0,cursor.t));
  }
  async function aiRequest(body){
    const token=await auth.currentUser?.getIdToken();
    if(!token)throw Error('Sign in with Creator Pro.');
    const r=await fetch('/api/ai/creator',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const data=await r.json();if(!r.ok)throw Error(data.error||'AI unavailable.');return data;
  }
  function analyze(trim){
    task(trim?'Finding pauses':'Transcribing',async()=>{
      const ctx=engine.current.audio??=new AudioContext();
      const result=await speech(selected,ctx,trim);
      if(trim){
        if(!result.length)throw Error('No speech above the volume threshold.');
        if(result.length+clips.length-1>40)throw Error('Too many cuts. Select a shorter range.');
        if(window.confirm('Keep '+result.length+' audible sections and remove quiet gaps?'))change([...clips.slice(0,index),...result,...clips.slice(index+1)]);
      }else{
        const {segments}=await aiRequest({task:'subtitles',audio:result});
        edit({captions:segments.map(s=>({...s,start:selected.start+s.start,end:selected.start+s.end}))});
      }
    });
  }
  function buildReel(plan,slots,sound){
    task('Preparing reel',async()=>{
      if(clips.length+slots.length>40)throw Error('This reel needs '+slots.length+' free clip slots.');
      const rows=[];
      for(const [i,{file,source}] of slots.entries()){
        const video=file.type.startsWith('video/');
        if(!video&&!file.type.startsWith('image/'))throw Error('Choose photos or videos only.');
        const media=register(await asset(file,video?'video':'photo'));
        rows.push({...fromAsset(media),end:Math.min(plan.times[i],media.length),
          look:looks[plan.id],volume:0,zoom:!video,pan:i%2?1:-1,fade:false,size:looks[plan.id]==='bold'?9:6,y:looks[plan.id]==='invitation'?50:74,
          text:i===0?plan.first:i===slots.length-1?plan.last:'',
          sourceLink:source?.originalUrl,credit:source?.creator||source?.source});
      }
      if(sound)track(register(await asset(sound,'audio')));
      if(!clips.length)shape(plan.ratio);
      openReel(null);add(rows);tab('Media');say('Edit the opening and closing titles under Text. Clip audio starts muted.');
    });
  }
  const motionClips=clips.filter(c=>c.design);
  function exportMotion(){
    task('Preparing HyperFrames project',()=>downloadProject(motionClips.map(c=>({
      ...c.design,text:c.text,size:c.size,y:c.y,seconds:duration(c)
    })),...dimensions(ratio,hasPro?1080:720)));
  }
  function addScript(){
    const rows=script.split('\n').map(s=>s.trim()).filter(Boolean);
    if(rows.some(t=>t.length>110)){say('Use up to 110 characters per line.');return}
    add(rows.map((text,i)=>title(text,themes[i%(hasPro?themes.length:2)])));
  }
  function historyStep(forward){
    const stack=forward?redo:undo,last=stack.at(-1);
    if(!last)return;
    (forward?remember:future)(prev=>[...prev,{clips,index,position}]);
    (forward?future:remember)(stack.slice(0,-1));
    set(last.clips);select(last.index,last.position);group.current=null;
    if(!last.clips.length){inspecting(false);tab('Media')}
    if(panel==='Templates')tab('Media');
  }
  useEffect(()=>{
    function shortcut(e){
      if(exporting||panel==='Templates'||e.target.closest?.('input,textarea,select,[contenteditable=true]'))return;
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!busy){e.preventDefault();historyStep(e.shiftKey);return}
      if(e.target.closest?.('button,a,summary')||e.altKey||e.ctrlKey||e.metaKey||!selected)return;
      if(e.code==='Space'&&(!busy||watching)){e.preventDefault();if(!e.repeat)watching?stop():start()}
      if(!busy&&['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();at(Math.max(0,Math.min(duration(selected)-.001,position+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?1:.1))));
      }
    }
    window.addEventListener('keydown',shortcut);
    return ()=>window.removeEventListener('keydown',shortcut);
  });
  const upgrade=<Link to="/pricing">Unlock with Creator Pro ↗</Link>;
  return <div className={'pv '+(panel==='Templates'?'pv-browse':'pv-work')+(inspect&&selected?' pv-editing':'')+(!selected?' cut-empty':'')+(!detailsOpen?' cut-wide':'')}>
    {exporting&&<ExportRoom clips={clips} engine={engine} music={music} volume={volume} ratio={ratio} brand={brand} hasPro={hasPro} proOnly={proOnly} close={()=>showExport(false)}/>} 
    <header><Link to="/" aria-label="Return to PikFinder"><Logo size={30} animated={false}/><span className="mv-product">Video</span></Link>
      <button disabled={!!busy} aria-pressed={panel==='Templates'} aria-label={panel==='Templates'?'Open editor':'Browse templates'} onClick={()=>tab(panel==='Templates'?'Media':'Templates')}><SquaresFour/><span>{panel==='Templates'?'Editor':'Templates'}</span></button>
      <select aria-label="Canvas ratio" disabled={!!busy} value={ratio} onChange={e=>shape(e.target.value)}>{Object.keys(formats).map(r=><option key={r}>{r}</option>)}</select>
      <button title="Undo clip edit" aria-label="Undo" onClick={()=>historyStep(false)} disabled={!!busy||!undo.length}><ArrowCounterClockwise/></button>
      <button title="Redo clip edit" aria-label="Redo" onClick={()=>historyStep(true)} disabled={!!busy||!redo.length}><ArrowClockwise/></button>
      {!compact&&selected&&panel!=='Templates'&&<button aria-label="Clip settings" title="Toggle clip settings" aria-pressed={detailsOpen} onClick={()=>toggleDetails(v=>!v)}><SlidersHorizontal/></button>}
      <button aria-label="Save project" title="Save to this browser" disabled={!!busy||!clips.length} onClick={()=>task('Saving',async()=>{
        if(await draft()&&!window.confirm('Replace the saved project on this device?'))return;
        await draft(pack(clips,music,brand,ratio,volume));say('Project saved in this browser.');
      })}><FloppyDisk/><span>Save</span></button>
      <button aria-label="Export video" className="pv-accent" disabled={!!busy||!clips.length} onClick={()=>{if(panel==='Templates')tab('Media');showExport(true)}}><DownloadSimple/><span>Export</span></button>
    </header>
    <div className="pv-status" role="status">{busy?busy+'…':status}</div>
    {panel==='Templates'&&<MotionGallery locked={!!busy} build={buildReel} initialId={reel} onUpload={()=>{inspecting(false);tab('Media')}}/>}
    <div className="pv-layout" style={panel==='Templates'?{display:'none'}:undefined}>
      <nav aria-label="Editor tools" className="vd-tools">
        {Object.entries(tools).map(([key,Icon])=><button key={key} disabled={!!busy||(key==='Edit'&&!selected)} data-tool={key}
          aria-pressed={activeTool===key}
          onClick={()=>{if(key==='Edit'){inspecting(true)}else{inspecting(false);tab(key)}}}>
          <Icon weight={activeTool===key?'fill':'regular'}/>{key==='Stock'?'Search':key==='Script'?'Text':key==='Export'?'Files':key}</button>)}
      </nav>
      <fieldset ref={library} className="pv-library" disabled={!!busy}>
        {panel==='Media'&&<>
          <h2>Project media</h2>
          {!!clips.length&&<div className="cut-bin">{clips.map((c,i)=><button key={c.id} aria-pressed={index===i} onClick={()=>editClip(i)}><Thumbnail clip={c}/><span>{i+1}. {c.kind==='title'?c.text:c.name}</span><small>{stamp(duration(c))}</small></button>)}</div>}
          <Upload label="Add clips or photos" multiple accept="video/*,image/*" onFiles={files=>task('Importing',()=>importFiles(files))}/>
          <button onClick={()=>add([title('Your story starts here',hasPro?'Indigo':'Sunset')])}>+ Animated title</button>
          <h2>Soundtrack</h2>
          <Upload label={music?'Replace audio':'Add your audio'} accept="audio/*" onFiles={([file])=>task('Loading audio',async()=>track(register(await asset(file,'audio'))))}/>
          {music&&<><p>{music.file.name} · loops across clips</p><Range label="Music" value={volume} min={0} max={1} step={.05} set={mix}/><button onClick={()=>track(null)}>Remove audio</button></>}
          <h2>Local draft</h2><p>One project including media, stored on this device. Avoid shared browsers.</p>
          <div className="pv-row"><button onClick={()=>task('Opening',async()=>{
            if(clips.length&&!window.confirm('Replace the current edit with your saved draft?'))return;
            const project=await unpack(await draft(),register);set(project.clips);shape(project.ratio);mix(project.volume);style(project.brand);track(project.music);remember([]);future([]);toggleDetails(true);group.current=null;select(0);inspecting(true);showSection('Clip');
          })}>Open saved</button>
          <button onClick={()=>task('Deleting',async()=>{if(window.confirm('Delete the saved draft from this browser?')){await draft(null);say('Saved draft deleted.')}})}>Delete saved</button></div>
        </>}
        {panel==='Stock'&&<>
          <h2>Find media</h2>
          <Finder pick={(get,r)=>task('Adding media',async()=>{
            const file=await get();
            const row=fromAsset(register(await asset(file,file.type.startsWith('video/')?'video':'photo')));
            add([{...row,sourceLink:r.originalUrl,credit:r.creator||r.source}]);
          })} audio={file=>task('Adding sound',async()=>{track(register(await asset(file,'audio')));say(file.name+' added to soundtrack')})}/>
        </>}
        {panel==='Script'&&<>
          <h2>Text to video</h2><p>One line per animated scene. Add your own photos and soundtrack from Media.</p>
          <textarea rows={6} aria-label="Script" value={script} maxLength={2400} onChange={e=>write(e.target.value)} placeholder="Type your first scene here"/>
          <button disabled={!script.trim()} onClick={addScript}>Add scenes</button>
          <h2>AI script · Pro</h2>
          {!hasPro?upgrade:!ai?<p>AI is not enabled yet.</p>:<>
            <select value={language} aria-label="Script language" onChange={e=>lang(e.target.value)}>{['English','Hindi','Punjabi'].map(l=><option key={l}>{l}</option>)}</select>
            <p>Send your brief to OpenAI to replace it with short scene ideas.</p>
            <button disabled={!script.trim()} onClick={()=>task('Writing script',async()=>write((await aiRequest({task:'scenes',input:script,language})).text))}>Generate script</button>
          </>}
        </>}
        {panel==='Brand'&&<><h2>Brand overlay · Pro</h2>{hasPro?<>
          <Upload label="Choose logo" accept="image/*" onFiles={([file])=>task('Adding logo',async()=>style({...brand,logo:register(await asset(file,'photo'))}))}/>
          <label>Brand name<input value={brand.name} maxLength={48} onChange={e=>style({...brand,name:e.target.value})}/></label>
          <label>Colour<input type="color" value={brand.color} onChange={e=>style({...brand,color:e.target.value})}/></label>
          </>:upgrade}<button onClick={()=>style(emptyBrand)}>Clear branding</button></>}
        {panel==='Export'&&<>
          {motionClips.length>0&&<>
            <h2>HyperFrames project</h2>
            <p>Download {motionClips.length} editable motion titles. Other clips, overlays, fades, branding and audio are only included in the video export.</p>
            <button disabled={!!proOnly} onClick={exportMotion}>Download project ZIP</button>
          </>}
          <h2>Video file</h2>
          <p>Choose the quality, preview the finished video and download it in the export window.</p>
          <button className="pv-accent" disabled={!selected} onClick={()=>showExport(true)}>Export video</button>
          {!hasPro&&upgrade}
        </>}
      </fieldset>
      <section className="pv-stage">
        <div className={'pv-screen'+(drag?' cut-drop':'')}
          onDragOver={e=>{e.preventDefault();if(!busy&&e.dataTransfer.types.includes('Files'))dragging(true)}}
          onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget))dragging(false)}}
          onDrop={e=>{e.preventDefault();dragging(false);const files=Array.from(e.dataTransfer.files);if(!busy&&files.length)task('Importing',()=>importFiles(files))}}>
          <canvas ref={canvas} hidden={!selected} aria-label="Video preview"/>
          {!selected&&<div className="pv-start">
            <div className="cut-import">
              <h1>Start a video</h1>
              <p>{compact?'Choose photos or video clips.':'Drop photos or videos here to start editing.'}</p>
              <Upload label="Import media" multiple accept="video/*,image/*" onFiles={files=>task('Importing',()=>importFiles(files))}/>
            </div>
            <div className="cut-picks">
              <div><strong>Quick starts</strong><button onClick={()=>tab('Templates')}>All templates <ArrowRight/></button></div>
              <div>{plans.slice(0,3).map(item=>
                <button key={item.id} onClick={()=>{openReel(item.id);tab('Templates')}}>
                  <img alt="" style={{width:'100%',height:'16cqh',objectFit:'cover',borderRadius:8}} src={cover(item)}/>{item.name}
                </button>)}</div>
            </div>
          </div>}
        </div>
        <div className="pv-player">
          <button aria-label="Go to start" disabled={!selected||!!busy} onClick={()=>select(0)}><SkipBack weight="fill"/></button>
          <button aria-label={watching?'Stop':'Play from selection'} disabled={!selected||!!busy&&!watching} onClick={()=>watching?stop():start()}>{watching?<Pause weight="fill"/>:<Play weight="fill"/>}</button>
          <input aria-label="Seek timeline" disabled={!selected||!!busy} type="range" min="0" max={total||1} step=".01" value={clock} onChange={e=>{
            let time=+e.target.value;
            for(let i=0;i<clips.length;i++){const len=duration(clips[i]);if(time<len||i===clips.length-1){select(i,Math.min(time,len-.001));break}time-=len}
          }}/>
          <span>{stamp(clock)} / {stamp(total)}</span>
        </div>
      </section>
      <fieldset className="pv-inspector" ref={settings} disabled={!!busy}>
        <h2>{selected?'Clip '+(index+1):'Clip settings'}</h2>
        {!selected?<p>Select a clip to adjust timing, sound and text.</p>:<>
          <div className="vd-name" title={selected.name}>{selected.name}</div>
          {selected.sourceLink&&<a href={selected.sourceLink} target="_blank" rel="noreferrer">{selected.credit||'Source'} ↗</a>}
          <div className="vd-segments">{['Clip','Text','Overlay'].map(k=><button key={k} aria-pressed={section===k} onClick={()=>showSection(k)}>{k}</button>)}</div>
          {section==='Clip'&&<>
          {selected.kind==='video'?<>
            <Range label="In (s)" value={selected.start} min={0} max={selected.end-.1} step={.01} set={start=>edit({start})}/>
            <Range label="Out (s)" value={selected.end} min={selected.start+.1} max={selected.limit} step={.01} set={end=>edit({end})}/>
            <Range label="Speed ×" value={selected.speed} min={.25} max={3} step={.25} set={speed=>edit({speed})}/>
            <Range label="Original sound" value={selected.volume} min={0} max={1} step={.05} set={volume=>edit({volume})}/>
          </>:<Range label="Duration (s)" min={.1} max={30} step={.1} value={duration(selected)} set={end=>edit({start:0,end})}/>}
          {selected.media&&<>
            <select aria-label="Frame placement" value={selected.fit} onChange={e=>edit({fit:e.target.value})}><option value="cover">Fill canvas</option><option value="contain">Fit entire frame</option></select>
            <label><input type="checkbox" checked={!!selected.zoom} onChange={e=>edit({zoom:e.target.checked})}/> Slow zoom</label>
          </>}
          <label><input type="checkbox" checked={selected.fade} onChange={e=>edit({fade:e.target.checked})}/> Fade in and out</label>
          </>}
          {section==='Overlay'&&<><h2>Image overlay</h2>
            <Upload label="Choose an image" accept="image/*" onFiles={([file])=>task('Adding overlay',async()=>edit({overlay:register(await asset(file,'photo'))}))}/>
            {selected.overlay&&<>
              <Range label="Width %" value={selected.overlayWidth??30} min={5} max={100} set={overlayWidth=>edit({overlayWidth})}/>
              <Range label="Left to right" value={selected.overlayX??50} min={0} max={100} set={overlayX=>edit({overlayX})}/>
              <Range label="Top to bottom" value={selected.overlayY??50} min={0} max={100} set={overlayY=>edit({overlayY})}/>
              <button onClick={()=>edit({overlay:null})}>Remove image</button>
            </>}
          </>}
          {section==='Text'&&<>
          <h2>{selected.design?'Scene title':'Text overlay'}</h2>
          <textarea aria-label="Overlay" rows={2} maxLength={160} value={selected.text} onChange={e=>edit({text:e.target.value})}/>
          {selected.design?<div className="mv-edit">
            <label>Series<input maxLength={42} value={selected.design.label} onChange={e=>edit({design:{...selected.design,label:e.target.value}})}/></label>
            <label>Footer / offer<input maxLength={45} value={selected.design.sub} onChange={e=>edit({design:{...selected.design,sub:e.target.value}})}/></label>
            <div className="pv-row">{['paper','ink','accent'].map(k=><label key={k}>{k}<input type="color" value={selected.design[k]} onChange={e=>edit({design:{...selected.design,[k]:e.target.value}})}/></label>)}</div>
            <button onClick={()=>change(clips.map(c=>c.design?{...c,design:{...c.design,...Object.fromEntries(['paper','ink','accent','label','sub'].map(k=>[k,selected.design[k]]))}}:c),index,position)}>Apply palette & labels to all titles</button>
          </div>:<>
          <div className="pv-row">{themes.map((theme,i)=><button key={theme} aria-pressed={selected.style===theme} disabled={!hasPro&&i>=2} style={{background:styles[theme][0],color:styles[theme][1]}} onClick={()=>edit({style:theme})}>{theme}{i>=2?' · Pro':''}</button>)}</div>
          <select aria-label="Text animation" value={selected.motion} onChange={e=>edit({motion:e.target.value})}><option value="none">Still</option><option value="rise">Rise</option><option value="type" disabled={!hasPro}>Typewriter · Pro</option></select></>}
          <Range label="Text size" min={2} max={14} value={selected.size} set={size=>edit({size})}/>
          <Range label="Position" min={8} max={92} value={selected.y} set={y=>edit({y})}/>
          </>}
          {section==='Clip'&&selected.kind==='photo'&&hasPro&&<button onClick={()=>task('Removing photo background',async()=>{
            const {removeBackground}=await import('../studio/segment');
            const blob=await (await fetch(await removeBackground(selected.media.el))).blob();
            edit({media:register(await asset(blob,'photo')),cutout:true});
          })}>Remove photo background</button>}
          {section==='Clip'&&selected.kind==='video'&&<>
            <h2>Speech · Pro</h2>
            {hasPro?<><p>Up to 60s per selection. Audio decoding depends on browser support.</p>
            <button onClick={()=>analyze(true)}>Cut quiet gaps locally</button>
            {ai?<><p>Generate captions sends selected audio to OpenAI. Use only audio you can share.</p><button onClick={()=>analyze(false)}>Generate captions</button></>:<p>AI captions are not enabled yet.</p>}</>:upgrade}
            {selected.captions?.map((s,i)=><label key={i}>{stamp(s.start)} to {stamp(s.end)}<input value={s.text} onChange={e=>edit({captions:selected.captions.map((seg,j)=>j===i?{...seg,text:e.target.value}:seg)})}/></label>)}
            {selected.captions&&<button onClick={()=>edit({captions:null})}>Remove captions</button>}
          </>}
        </>}
      </fieldset>
    </div>
    <fieldset className="pv-timeline" hidden={panel==='Templates'} disabled={!!busy}>
      <div className="pv-row"><strong>Timeline · {clips.length}</strong>
        <button aria-label="Move earlier" disabled={!index} onClick={()=>swap(-1)}><ArrowLeft/></button>
        <button aria-label="Move later" disabled={index>=clips.length-1} onClick={()=>swap(1)}><ArrowRight/></button>
        <button title="Seek inside a clip to split it" disabled={!selected||clips.length>=40||position<.1||duration(selected)-position<.1} onClick={split}><Scissors/>Split</button>
        <button aria-label="Duplicate" disabled={!selected||clips.length>=40} onClick={()=>change([...clips.slice(0,index+1),{...selected,id:uid()},...clips.slice(index+1)],index+1)}><Copy/></button>
        <button aria-label="Delete" disabled={!selected} onClick={()=>change(clips.filter((_,i)=>i!==index),Math.max(0,index-1))}><Trash/></button>
        <button className="vd-clear" disabled={!clips.length} onClick={()=>{if(window.confirm('Clear all clips from this edit?'))change([],0)}}>Clear clips</button>
        <div className="vd-zoom"><button aria-label="Zoom timeline out" disabled={zoom<=.5} onClick={()=>scaleTrack(zoom-.25)}><Minus/></button><span>{zoom*100}%</span><button aria-label="Zoom timeline in" disabled={zoom>=3} onClick={()=>scaleTrack(zoom+.25)}><Plus/></button></div>
      </div>
      <div className="cut-tracks">
        <div className="cut-labels"><small>SEC</small><b>V1</b><button title="Open soundtrack controls" onClick={()=>{inspecting(false);tab('Media');requestAnimationFrame(()=>library.current?.querySelector('input[accept="audio/*"]')?.closest('label')?.scrollIntoView({block:'nearest'}))}}>A1</button></div>
        <div className="cut-scroll" ref={strip}>
         <div className="cut-sequence" style={{width:total*px}}>
          <div className="cut-scale" style={{'--tick':px*step/4+'px'}}>
           {Array.from({length:Math.min(2000,Math.ceil(total/step))},(_,i)=><span key={i} style={{left:i*step*px}}>{Math.floor(i*step/60)}:{String(i*step%60).padStart(2,'0')}</span>)}
           <input type="range" aria-label="Scrub timeline" min={0} max={total||1} step=".01" value={clock} onChange={e=>jump(+e.target.value)}/>
          </div>
          <div className="cut-video">{clips.map((c,i)=><button key={c.id} title={(c.text||c.name)+' · '+stamp(duration(c))} aria-label={'Edit '+(i+1)+' '+c.name} style={{width:duration(c)*px}} aria-pressed={i===current} onClick={()=>editClip(i)}>
            <Thumbnail clip={c}/><span>{c.kind==='title'?c.text:c.name}<small>{stamp(duration(c))}</small></span>
          </button>)}</div>
          <div className={'cut-sound'+(music?' has-track':'')}>{music?music.file.name+' · '+stamp(total):'No soundtrack'}</div>
          <i className="cut-head" style={{left:clock*px}}/>
         </div>
        </div>
      </div>
    </fieldset>
  </div>
}
