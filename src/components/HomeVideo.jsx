import {useEffect,useRef} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight,Play,VideoCamera} from '@phosphor-icons/react';
import {collections} from '../video/collections';
import {paintMotion} from '../video/motion';
import '../styles/homeVideo.css';

function Reel({item}){
  const ref=useRef(null);
  useEffect(()=>{
    const canvas=ref.current,ctx=canvas.getContext('2d');
    const link=canvas.parentElement;
    let frame;
    const draw=(time)=>paintMotion(ctx,360,640,item.scenes[Math.floor(time)%3],time%1);
    const reset=()=>{cancelAnimationFrame(frame);draw(.35)};
    const animate=()=>{
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      cancelAnimationFrame(frame);
      const start=performance.now();
      function tick(now){draw(.35+(now-start)/2800);frame=requestAnimationFrame(tick)}
      frame=requestAnimationFrame(tick);
    };
    reset();
    link.addEventListener('mouseenter',animate);link.addEventListener('mouseleave',reset);
    link.addEventListener('focus',animate);link.addEventListener('blur',reset);
    return ()=>{cancelAnimationFrame(frame);link.removeEventListener('mouseenter',animate);link.removeEventListener('mouseleave',reset);link.removeEventListener('focus',animate);link.removeEventListener('blur',reset)};
  },[item]);
  return <Link to={'/video-editor?template='+item.id} aria-label={'Edit '+item.name+' in PikVideo'}>
    <canvas width="360" height="640" ref={ref}/><span><Play weight="fill" size={11}/> 0:09</span>
  </Link>
}
export default function HomeVideo(){
  return <section className="lt-container hv-section" aria-labelledby="hv-heading">
    <div className="hv-band">
      <div className="hv-copy">
        <div><VideoCamera size={22} weight="fill"/> PikVideo</div>
        <h2 id="hv-heading">Make a reel in minutes.</h2>
        <p>Start with a motion template or your own clips. Add text and music, then export in 720p for free.</p>
        <div className="hv-actions">
          <Link to="/video-editor?start=blank">Create a video <ArrowRight size={18}/></Link>
          <Link to="/video-editor">Browse templates</Link>
        </div>
      </div>
      <div className="hv-reels">{[0,2,1].map(i=><Reel key={i} item={collections[i]}/>)}</div>
    </div>
  </section>
}
