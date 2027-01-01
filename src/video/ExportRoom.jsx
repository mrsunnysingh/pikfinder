import {useEffect,useRef,useState} from 'react';
import {DownloadSimple,ArrowLeft,FilmStrip,X} from '@phosphor-icons/react';
import {Link} from 'react-router-dom';
import {duration,dimensions,play} from './engine';
import '../styles/exportRoom.css';

const clock=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
export default function ExportRoom({clips,ratio,brand,music,volume,hasPro,proOnly,engine,close}){
  const dialog=useRef(null),screen=useRef(null),job=useRef(null);
  const [phase,stage]=useState('settings'),[quality,resolution]=useState(720),[small,compress]=useState(false);
  const [message,say]=useState(''),[elapsed,progress]=useState(0),[result,ready]=useState(null);
  const [name,rename]=useState('PikVideo');
  const total=clips.reduce((n,c)=>n+duration(c),0);
  const [width,height]=dimensions(ratio,quality);
  const active=phase==='processing';
  const percent=Math.min(99,Math.floor(100*elapsed/total));
  useEffect(()=>{
    const node=dialog.current;
    node.showModal();
    return ()=>{job.current?.abort();job.current=null;node.close()};
  },[]);
  useEffect(()=>()=>{if(result)URL.revokeObjectURL(result.url)},[result]);
  useEffect(()=>{
    if(!active)return;
    const hide=()=>{if(document.hidden)job.current?.abort('hidden')};
    const warn=e=>{e.preventDefault();e.returnValue=''};
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('beforeunload',warn);
    return ()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('beforeunload',warn)};
  },[active]);
  async function render(){
    if(job.current||proOnly||total>600||(!hasPro&&quality>720))return;
    const controller=new AbortController();
    job.current=controller;
    progress(0);say('');stage('processing');
    const canvas=screen.current;canvas.width=width;canvas.height=height;
    let last=-1,offset=0;
    const starts=clips.map(c=>{const s=offset;offset+=duration(c);return s});
    try{
      const blob=await play({clips,canvas,brand,music,volume,index:0,start:0,engine:engine.current,
        signal:controller.signal,output:{res:quality,small},progress:(i,t)=>{
          const time=starts[i]+t;
          if(time-last>.15){last=time;progress(time)}
        }});
      if(job.current!==controller)return;
      if(controller.signal.aborted)throw Error('Cancelled');
      const ext=blob.type.includes('mp4')?'mp4':'webm';
      ready({url:URL.createObjectURL(blob),ext,mb:(blob.size/1048576).toFixed(1)});
      stage('ready');
    }catch(e){
      if(job.current!==controller)return;
      say(controller.signal.reason==='hidden'?'Processing stopped because the tab was hidden. Keep it visible and try again.':controller.signal.aborted?'Export cancelled. Your edit is unchanged.':e.message||'Export failed. Try a lower resolution.');
      stage('settings');
    }finally{if(job.current===controller)job.current=null}
  }
  return <dialog ref={dialog} className="ve-room" aria-labelledby="ve-heading" onCancel={e=>{e.preventDefault();if(!active)close()}}>
    <div className="ve-top"><span><FilmStrip weight="fill" size={20}/> PikVideo / Export</span>
      {!active&&<button aria-label="Close" onClick={close}><X/></button>}</div>
    <div className="ve-body">
      <h2 id="ve-heading">{active?'Creating your video':result?'Your video is ready':'Export video'}</h2>
      <p>{clips.length} clips · {clock(Math.ceil(total))} · {width} × {height}</p>
      <canvas ref={screen} hidden={!active} aria-label="Export preview"/>
      {active&&<>
        <div className="ve-top"><strong>{percent}%</strong><span>{clock(elapsed)} / {clock(Math.ceil(total))}</span></div>
        <progress aria-label="Video processing" max="100" value={percent}/>
        <p>Keep this tab visible. Processing runs on this device in real time with preview sound muted.</p>
        <button onClick={()=>job.current?.abort('cancel')}>Cancel export</button>
      </>}
      {phase==='settings'&&<>
        <label>File name<input value={name} maxLength={80} onChange={e=>rename(e.target.value)}/></label>
        <label>Resolution<select value={quality} onChange={e=>resolution(+e.target.value)}>
          <option value={720}>720p · Free</option><option disabled={!hasPro} value={1080}>1080p · Pro</option><option disabled={!hasPro} value={2160}>2160p · Pro</option>
        </select></label>
        <label><input type="checkbox" checked={small} onChange={e=>compress(e.target.checked)}/> Lower bitrate for sharing</label>
        <p>MP4 or WebM depending on your browser. High resolutions depend on device support.</p>
        {total>600&&<p>Trim the timeline to 10 minutes or less.</p>}
        {proOnly&&<p>This project has Pro features. Remove them or <Link to="/pricing">view plans</Link>.</p>}
        <div role="status">{message}</div>
        <button className="ve-primary" disabled={!!proOnly||total>600||!hasPro&&quality>720} onClick={render}>Start export</button>
      </>}
      {result&&<>
        <video controls playsInline src={result.url}/>
        <a className="ve-primary" download={(name.trim().replace(/[^a-z0-9_ .-]/gi,'_')||'PikVideo')+'.'+result.ext} href={result.url}><DownloadSimple size={18}/>Download {result.ext.toUpperCase()} · {result.mb} MB</a>
        <p>Download before closing. Your project stays in the editor.</p>
      </>}
      {!active&&<button onClick={close}><ArrowLeft/> Back to editor</button>}
    </div>
  </dialog>
}
