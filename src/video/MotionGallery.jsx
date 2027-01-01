import {Reels} from './Reels';
import {useState,useRef,useEffect} from 'react';
import {ArrowLeft,ArrowRight,Play,X} from '@phosphor-icons/react';
import {Link} from 'react-router-dom';
import {collections} from './collections';
import {paintMotion} from './motion';
import {loadPlayer,composition} from './hyperframes';

export function Poster({item,active=false}){
  const node=useRef(null);
  useEffect(()=>{
    let frame,start=performance.now();
    const ctx=node.current.getContext('2d');
    const animate=active&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
    function draw(now){
      const s=animate?(now-start)/3000+.22:.32;
      paintMotion(ctx,360,640,item.scenes[Math.floor(s)%3],s%1);
      if(animate)frame=requestAnimationFrame(draw);
    }
    draw(start);return ()=>cancelAnimationFrame(frame);
  },[active,item]);
  return <canvas width="360" height="640" ref={node} aria-hidden="true"/>;
}

function Preview({item,close,use,allowed}){
  const dialog=useRef(null),host=useRef(null);
  const [ready,show]=useState(false);
  useEffect(()=>{
    const d=dialog.current;d.showModal();
    let live=true,player;

    loadPlayer().then(()=>{
      if(!live)return;
      player=document.createElement('hyperframes-player');
      for(const attr of ['autoplay','loop','muted','controls'])player.setAttribute(attr,'');
      player.setAttribute('sandbox-origin','opaque');
      player.setAttribute('srcdoc',composition(item.scenes,720,1280));
      player.addEventListener('ready',()=>{if(live){show(true)}});
      player.addEventListener('error',()=>{if(live)show(false)});
      host.current.append(player);
    }).catch(()=>{if(live)show(false)});
    return ()=>{live=false;player?.remove();d.close()};
  },[item]);
  return <dialog className="mv-modal" aria-label={item.name+' preview'} ref={dialog} onCancel={close}>
    <div className="pv-row"><strong>{item.name}</strong><button aria-label="Close preview" onClick={close}><X/></button></div>
    <div className="mv-player">
      {!ready&&<Poster item={item} active/>}
      <div ref={host} style={{opacity:ready?1:0,pointerEvents:ready?'auto':'none'}}/>
    </div>
    <p>{ready?'HyperFrames':'Motion preview'} · 3 scenes · 9s</p>
    {allowed?<button className="pv-accent" onClick={()=>{use(item);close()}}>Use template <ArrowRight/></button>:<Link to="/pricing">Unlock Creator Pro ↗</Link>}
  </dialog>
}
export default function MotionGallery({hasPro,use,onUpload,build,locked}){
  const [filter,change]=useState('All'),[current,set]=useState(0),[modal,open]=useState(null);
  const items=collections.filter(i=>filter==='All'||i.category===filter);
  const item=items[current]||items[0],allowed=hasPro||!item.pro;
  return <section className="mv-gallery">
    <div className="mv-title"><div><small>PIKFINDER / MOTION</small><h1>Start with a template</h1></div>
      <button onClick={onUpload}>Import my clips</button></div>
    <Reels build={build} locked={locked}/><h2>Animated title designs</h2><nav aria-label="Template categories">{['All','Business','Lifestyle','Fashion','Travel','Portfolio'].map(v=><button key={v} aria-pressed={filter===v} onClick={()=>{change(v);set(0)}}>{v}</button>)}</nav>
    <div className="mv-catalog">
      <div className="mv-reel">
        <button className="mv-cover" aria-label={'Preview '+item.name} onClick={()=>open(item)}><Poster item={item} active/><span><Play weight="fill"/> Preview</span></button>
        <div className="mv-info"><small>{item.category} / {item.pro?'PRO':'FREE'}</small>
        <h2>{item.name}</h2><p>9 seconds · 3 editable scenes</p>
        <div className="mv-swatches">{['paper','ink','accent'].map(k=><i key={k} style={{background:item.scenes[0][k]}}/>)}</div>
        {allowed?<button className="pv-accent" onClick={()=>use(item)}>Use template <ArrowRight/></button>:<Link to="/pricing">Unlock Creator Pro ↗</Link>}
        <div className="pv-row"><button aria-label="Previous design" onClick={()=>set((current+items.length-1)%items.length)}><ArrowLeft/></button>
        <small>{current+1} / {items.length}</small><button aria-label="Next design" onClick={()=>set((current+1)%items.length)}><ArrowRight/></button></div></div>
      </div>
      <div className="mv-grid">{items.map((it,i)=><button key={it.id} aria-pressed={it.id===item.id} onClick={()=>{set(i);if(i===current)open(it)}}>
        <Poster item={it}/><span>{it.name}</span><small>{it.pro?'PRO':'FREE'}</small></button>)}</div>
    </div>
    {modal&&<Preview item={modal} close={()=>open(null)} use={use} allowed={hasPro||!modal.pro}/>}
  </section>
}
