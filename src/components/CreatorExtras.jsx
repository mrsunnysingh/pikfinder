import {useContext,useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {AppContext} from '../context/AppContext';
import {auth} from '../firebase';
import '../styles/creatorExtras.css';

const formats=[['Square',1080,1080],['Portrait',1080,1350],['Story',1080,1920],['Landscape',1200,630]];
const tasks={alt:'Image alt text',listing:'Product listing',caption:'Social caption',review:'Design feedback',headline:'Headline ideas',clean:'Correct OCR text',summary:'Summarize',translate:'Translate'};
function save(blob,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function canvas(w,h){
  const node=document.createElement('canvas');node.width=w;node.height=h;return node;
}
function png(node){
  return new Promise((resolve,reject)=>node.toBlob(b=>b?resolve(b):reject(Error('Could not encode image.')),'image/png'));
}
async function zip(){
  const {default:Zip}=await import('jszip');return new Zip();
}
function Access({children}){
  const {hasPro}=useContext(AppContext);
  return hasPro?children:<Link to="/pricing">Explore Creator Pro</Link>;
}
function Writer({source,ocr,insert}){
  const [enabled,enable]=useState(null),[task,choose]=useState(ocr?'clean':insert?'review':'alt');
  const [language,lang]=useState('English'),[brief,write]=useState(''),[output,show]=useState('');
  const [busy,lock]=useState(false),[status,say]=useState('');
  useEffect(()=>{
    const controller=new AbortController();
    fetch('/api/ai/creator',{cache:'no-store',signal:controller.signal}).then(r=>r.json()).then(d=>enable(d.enabled===true)).catch(()=>{if(!controller.signal.aborted)enable(false)});
    return ()=>controller.abort();
  },[]);
  async function run(){
    lock(true);say('Working...');show('');
    try{
      const token=await auth.currentUser?.getIdToken();
      if(!token)throw Error('Sign in again to continue.');
      let image='';
      if(!ocr){
        const img=await source(768);
        const scale=Math.min(1,768/Math.max(img.width,img.height));
        const c=canvas(Math.max(1,Math.round(img.width*scale)),Math.max(1,Math.round(img.height*scale)));
        const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
        image=c.toDataURL('image/jpeg',.8);
      }
      const response=await fetch('/api/ai/creator',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:JSON.stringify({task,language,input:ocr||brief,image})});
      const data=await response.json();
      if(!response.ok)throw Error(data.error||'AI unavailable');
      show(data.text);say(data.remaining+' personal requests left today. Review before use.');
    }catch(e){say(e.message)}finally{lock(false)}
  }
  if(enabled!==true)return <p>{enabled===null?'Checking AI availability...':'Creator AI is not enabled yet.'}</p>;
  return <>
    <div className="cx-line">
      <select aria-label="AI task" value={task} disabled={busy} onChange={e=>{choose(e.target.value);show('');say('')}}>
        {(ocr?['clean','summary','translate']:['review','headline','alt','caption','listing']).map(k=><option key={k} value={k}>{tasks[k]}</option>)}
      </select>
      {task!=='clean'&&<select aria-label="Language" disabled={busy} value={language} onChange={e=>lang(e.target.value)}>{['English','Hindi','Punjabi'].map(l=><option key={l}>{l}</option>)}</select>}
    </div>
    {!ocr&&<input value={brief} maxLength={350} placeholder="Optional audience or product details" aria-label="Creative brief" onChange={e=>write(e.target.value)}/>}
    <p>{ocr?'Extracted text':'A reduced image and your brief'} will be sent to OpenAI only when you click Generate. Avoid sensitive data. 10 requests per day, including failed attempts.</p>
    {ocr?.length>4500?<p>Shorten the text to 4,500 characters first.</p>:<button type="button" onClick={run} disabled={busy}>Generate</button>}
    <div role="status">{status}</div>
    {output&&<><textarea rows={5} value={output} aria-label="AI draft" onChange={e=>show(e.target.value)}/>
      <div className="cx-line"><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(output);say('Copied')}catch{say('Select and copy the draft manually.')}}}>Copy</button>
      {insert&&<button type="button" onClick={()=>insert(output)}>Add text layer</button>}</div></>}
  </>
}
function Pack({source}){
  const [mode,set]=useState('fit'),[color,tint]=useState('#ffffff'),[mark,sign]=useState('');
  const [busy,lock]=useState(false),[status,say]=useState('');
  async function download(){
    lock(true);say('Rendering...');
    try{
      const archive=await zip(),img=await source(2400);
      for(const [name,w,h] of formats){
        const c=canvas(w,h),ctx=c.getContext('2d');
        const r=(mode==='fit'?Math.min:Math.max)(w/img.width,h/img.height);
        ctx.imageSmoothingQuality='high';ctx.fillStyle=color;ctx.fillRect(0,0,w,h);
        ctx.drawImage(img,(w-img.width*r)/2,(h-img.height*r)/2,img.width*r,img.height*r);
        if(mark.trim()){
          ctx.font='600 24px Arial';ctx.textAlign='right';ctx.fillStyle='#0009';
          const width=Math.min(ctx.measureText(mark).width,w*.75);
          ctx.fillRect(w-width-68,h-76,width+36,48);ctx.fillStyle='white';ctx.fillText(mark,w-50,h-44,w*.75);
        }
        archive.file(name+'-'+w+'x'+h+'.png',await png(c));
      }
      save(await archive.generateAsync({type:'blob'}),'social-sizes.zip');say('Four PNGs ready.');
    }catch{say('Could not render this image. Try a local file.')}finally{lock(false)}
  }
  return <>
    <p>Square, 4:5, story and link preview. Choose fit to keep all text visible.</p>
    <div className="cx-line">
      <select aria-label="Image fit" value={mode} onChange={e=>set(e.target.value)}><option value="fit">Fit entire design</option><option value="fill">Centre crop</option></select>
      <input type="color" value={color} aria-label="Background colour" onChange={e=>tint(e.target.value)}/>
    </div>
    <input value={mark} placeholder="Optional watermark" aria-label="Watermark" maxLength={45} onChange={e=>sign(e.target.value)}/>
    <button type="button" onClick={download} disabled={busy}>Download four sizes · ZIP</button>
    <div role="status">{status}</div>
  </>
}
function Versions({layers,source}){
  const choices=layers.filter(l=>l.type==='text'&&!l.hidden&&!l.locked);
  const [id,pick]=useState(''),[lines,write]=useState(''),[busy,lock]=useState(false),[status,say]=useState('');
  const [proof,preview]=useState('');
  const target=choices.find(l=>String(l.id)===id)||choices[0];
  async function download(){
    const variants=lines.split('\n').map(s=>s.trim()).filter(Boolean);
    if(!variants.length||variants.length>20||variants.some(s=>s.length>90))return say('Use 1 to 20 lines of up to 90 characters.');
    lock(true);
    try{
      const archive=await zip();
      for(const [i,text] of variants.entries()){
        say('Rendering '+(i+1)+' of '+variants.length);
        const c=await source(2048,{id:target.id,text});
        archive.file('version-'+String(i+1).padStart(2,'0')+'.png',await png(c));
      }
      save(await archive.generateAsync({type:'blob'}),'studio-versions.zip');say('Versions exported. Your canvas is unchanged.');
    }catch{say('Unable to export. Check your images and try fewer versions.')}finally{lock(false)}
  }
  async function sample(){
    const text=lines.split('\n').map(v=>v.trim()).filter(Boolean).sort((a,b)=>b.length-a.length)[0];
    if(!text||text.length>90)return say('Enter one or more lines, up to 90 characters each.');
    try{
      const c=await source(640,{id:target.id,text});
      preview(c.toDataURL('image/png'));say('Longest line preview. Check the edges before exporting.');
    }catch{say('Finish text editing and check linked images.')}
  }
  if(!target)return <p>Add an unlocked text layer to generate design variations.</p>;
  return <>
    <p>Choose one text layer. Enter one name, price or headline per line. Keep it short to fit the original layout. Up to 20 PNGs, longest edge up to 2048 px.</p>
    <select aria-label="Text layer" value={target.id} onChange={e=>{pick(e.target.value);preview('')}}>{choices.map((l,i)=><option key={l.id} value={l.id}>{i+1}. {String(l.text).slice(0,30)}</option>)}</select>
    <textarea rows={4} value={lines} aria-label="Text variants" placeholder="One version per line" onChange={e=>{write(e.target.value);preview('')}}/>
    {proof&&<img style={{width:'100%',height:'auto',display:'block'}} src={proof} alt="Longest text variation"/>}
    <button type="button" disabled={busy} onClick={sample}>Preview longest line</button>
    <button type="button" disabled={busy} onClick={download}>Export versions · ZIP</button><div role="status">{status}</div>
  </>
}
export function CreatorExtras({url,render,layers,insert,ocr}){
  const source=render||async function(){const img=new Image();img.src=url;await img.decode();return img};
  return <div className="cx-extras">
    {!ocr&&<details><summary>Pro · Branded social sizes</summary><Access><Pack source={source}/></Access></details>}
    {layers&&<details><summary>Pro · Batch text versions</summary><Access><Versions layers={layers} source={source}/></Access></details>}
    <details><summary>Pro · {ocr?'AI cleanup, summary & translation':'AI feedback, captions & copy'}</summary>
      <Access><Writer key={url||'draft'} source={source} ocr={ocr} insert={insert}/></Access>
    </details>
  </div>
}
function contrast(hex){
  const [r,g,b]=hex.slice(1).match(/../g).map(n=>parseInt(n,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  const y=.2126*r+.7152*g+.0722*b;
  return y>.179?'#000000':'#ffffff';
}
export function PaletteKit({colors}){
  if(!colors?.length)return null;
  const tokens=colors.map((value,i)=>({name:'swatch-'+(i+1),value,text:contrast(value)}));
  return <div className="cx-extras"><details><summary>Pro · CSS & JSON colour tokens</summary><Access>
    <p>Includes contrasting black or white text for each swatch.</p>
    <div className="cx-line">{tokens.map(t=><span style={{background:t.value,color:t.text,padding:6}} key={t.name}>{t.value}</span>)}</div>
    <div className="cx-line">
    <button type="button" onClick={()=>save(new Blob([':root {\n'+tokens.map(t=>'  --'+t.name+': '+t.value+';\n  --on-'+t.name+': '+t.text+';').join('\n')+'\n}'],{type:'text/css'}),'palette.css')}>CSS</button>
    <button type="button" onClick={()=>save(new Blob([JSON.stringify(tokens,null,2)],{type:'application/json'}),'palette.json')}>JSON</button></div>
  </Access></details></div>
}
