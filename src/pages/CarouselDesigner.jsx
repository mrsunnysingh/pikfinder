import {useContext,useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {AppContext} from '../context/AppContext';
import {paintSlide,palettes} from '../lib/carouselArt';
import {makeOutput} from '../lib/socialFrames';
import '../styles/carouselDesigner.css';

const slide=(title='',body='')=>({title,body,focus:.5,image:null});
function download(blob,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
export default function CarouselDesigner(){
  const {authReady,hasPro,isLoggedIn}=useContext(AppContext);
  if(!authReady)return <p>Loading workspace...</p>;
  if(!isLoggedIn||!hasPro)return <section className="cd"><h1>Carousel designer</h1>
    <p>Turn a post into branded slides, a LinkedIn PDF or a vertical video with Creator Pro.</p>
    <Link to="/pricing">View Creator Pro</Link></section>;
  return <Editor/>;
}
function Editor(){
  const [slides,set]=useState([slide('Better photos after dark','Three small changes for your next night walk.'),slide('Find a shop window','Use its light to frame a face. Stand just outside the pool of light.'),slide('Wait for rain','Look down. A puddle can double the lights in your frame.'),slide('Hold still','Brace your phone against a wall and use a two-second timer.')]);
  const [i,go]=useState(0), [design,update]=useState({brand:'FIELD NOTES',footer:'Photography   /   After hours',logo:null,height:1350,style:'Editorial',colors:palettes.Plum});
  const [paste,input]=useState(''),[status,say]=useState(''),[busy,lock]=useState(false),[fits,fit]=useState(true);
  const preview=useRef(null),s=slides[i],n=slides.length;
  const edit=patch=>set(slides.map((item,k)=>k===i?{...item,...patch}:item));
  const apply=patch=>update({...design,...patch});
  useEffect(()=>{fit(paintSlide(preview.current,s,design,i,n))},[s,design,i,n]);
  function change(action){
    const list=slides.slice();
    let next=i;
    if(action==='Delete'){list.splice(i,1);next=Math.min(i,n-2)}
    else if(typeof action==='number'){next+=action;list.splice(i,1);list.splice(next,0,s)}
    else {list.splice(++next,0,action==='Add'?slide():{...s})}
    set(list);go(next);say('');
  }
  function importText(){
    const parts=paste.trim().split(/\n\s*\n/).map(p=>{const [t,...b]=p.split('\n');return slide(t,b.join('\n'))});
    if(!paste.trim()||parts.length>10||parts.some(p=>p.title.length>120||p.body.length>500))return say('Use 1 to 10 paragraphs with titles up to 120 characters and bodies up to 500.');
    if(window.confirm('Replace all slides and their photos with this text?')){set(parts);go(0);say('');input('')}
  }
  async function upload(e,logo){
    const file=e.target.files[0];if(!file)return;
    e.target.value='';lock(true);say('');
    const url=URL.createObjectURL(file);
    try{
      if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>12000000)throw Error();
      const image=new Image();image.src=url;await image.decode();
      if(!image.width||!image.height)throw Error();
      if(logo)apply({logo:image});else edit({image,focus:.5});
    }catch{say('Choose a valid PNG, JPEG or WebP under 12 MB.')}
    finally{URL.revokeObjectURL(url);lock(false)}
  }
  async function save(kind){
    lock(true);say('Preparing download...');
    const pdf=kind==='pdf',video=kind==='video';
    const d=video?{...design,height:1920}:design;
    function render(canvas,opts,{k}){
      if(!paintSlide(canvas,slides[k],opts,k,n))throw Error('Shorten the copy on slide '+(k+1)+' to fit this format.');
    }
    let stream;
    try{
      const frames=slides.map((_,k)=>({k,w:1080,h:d.height,name:'Slide'}));
      if(!video){
        download(await makeOutput(d,frames,pdf,render),'Carousel.'+kind);
      }else{
        const canvas=document.createElement('canvas');
        frames.forEach(frame=>render(canvas,d,frame));
        const out=document.createElement('canvas');out.width=1080;out.height=1920;
        const ctx=out.getContext('2d');
        stream=out.captureStream(24);
        const mimeType=['video/mp4','video/webm'].find(t=>window.MediaRecorder?.isTypeSupported(t));
        if(!mimeType)throw Error('Video recording is unavailable in this browser.');
        const recorder=new MediaRecorder(stream,{mimeType}),chunks=[];
        recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
        const result=new Promise((resolve,reject)=>{
          recorder.onstop=()=>resolve(new Blob(chunks,{type:mimeType}));
          recorder.onerror=()=>reject(Error('Video recording failed.'));
        });
        say('Recording 4 seconds per slide. Keep this tab open.');
        recorder.start();
        const start=performance.now();
        let last=-1;
        while(recorder.state==='recording'){
          const time=performance.now()-start;
          if(time>=4000*n)break;
          const k=Math.floor(time/4000);
          if(last!==k){render(canvas,d,{k});last=k}
          const offset=12*(1-(time%4000)/4000);
          ctx.drawImage(canvas,-offset,-offset*16/9,1080+2*offset,1920+offset*32/9);
          await new Promise(resolve=>setTimeout(resolve,40));
        }
        if(recorder.state==='recording')recorder.stop();
        const blob=await result;
        if(!blob.size)throw Error('No video recorded.');
        download(blob,'Story.'+mimeType.split('/')[1]);
      }
      say('Download requested.');
    }catch(err){say(err.message||'Could not export. Try fewer slides.')}
    finally{stream?.getTracks().forEach(t=>t.stop());lock(false)}
  }
  const fileInput=logo=><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>upload(e,logo)}/>;
  return <section className="cd">
    <small>CREATOR PRO / SOCIAL STUDIO</small><h1>Carousel designer</h1>
    <p>Edits last until you leave. <Link to="/dashboard/social-exports">Split an existing design</Link></p>
    <fieldset disabled={busy}>
      <div className="cd-grid">
        <div className="cd-stage">
          <canvas ref={preview} aria-label={'Slide '+(i+1)+': '+s.title}/>
          {!fits&&<strong role="alert">Shorten this slide to fit.</strong>}
          <div className="cd-row">{slides.map((item,k)=><button key={k} title={item.title} aria-pressed={k===i} onClick={()=>go(k)}>{k+1}</button>)}</div>
        </div>
        <div className="cd-panel">
          <div className="cd-row"><strong>Slide {i+1} / {n}</strong>
          {['Add','Duplicate','Delete'].map(a=><button key={a} disabled={a==='Delete'?n===1:n>=10} onClick={()=>change(a)}>{a}</button>)}</div>
          <div className="cd-row"><button disabled={!i} onClick={()=>change(-1)}>← Earlier</button><button disabled={i===n-1} onClick={()=>change(1)}>Later →</button></div>
          <label>Headline<input value={s.title} maxLength={120} onChange={e=>edit({title:e.target.value})}/></label>
          <label>Body<textarea rows={3} maxLength={500} value={s.body} onChange={e=>edit({body:e.target.value})}/></label>
          <label>Slide photo{fileInput(false)}</label>
          {s.image&&<><label>Vertical focus<input type="range" min={0} max={1} step={.01} value={s.focus} onChange={e=>edit({focus:+e.target.value})}/></label><button onClick={()=>edit({image:null})}>Remove photo</button></>}
          <div className="cd-row">{['Editorial','Poster','Cover'].map(style=><button key={style} aria-pressed={style===design.style} onClick={()=>apply({style})}>{style}</button>)}
          <select aria-label="Size" value={design.height} onChange={e=>apply({height:+e.target.value})}><option value={1350}>4:5</option><option value={1080}>1:1</option><option value={1920}>9:16</option></select></div>
          <div className="cd-row">{Object.entries(palettes).map(([name,colors])=><button key={name} style={{background:colors[0],color:colors[1]}} aria-pressed={design.colors===colors} onClick={()=>apply({colors})}>{name}</button>)}</div>
          <details><summary>Brand all slides</summary>
            {['brand','footer'].map(key=><label key={key}>{key==='brand'?'Brand name':'Footer'}<input maxLength={48} value={design[key]} onChange={e=>apply({[key]:e.target.value})}/></label>)}
            <label>Logo{fileInput(true)}</label>{design.logo&&<button onClick={()=>apply({logo:null})}>Remove logo</button>}
          </details>
          <details><summary>Paste text to create slides</summary>
            <label>Separate slides with a blank line. First line becomes the headline.<textarea rows={5} value={paste} onChange={e=>input(e.target.value)}/></label>
            <button onClick={importText}>Replace slides</button>
          </details>
          <div className="cd-row"><button className="cd-main" onClick={()=>save('zip')}>PNG ZIP</button><button onClick={()=>save('pdf')}>LinkedIn PDF</button><button onClick={()=>save('video')}>9:16 video</button></div>
          <small>Silent video · 4s per slide · MP4 or WebM by browser</small>
          <strong role="status">{status}</strong>
        </div>
      </div>
    </fieldset>
  </section>
}
