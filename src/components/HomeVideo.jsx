import {plans,cover} from '../video/reelCatalog';
import {Link} from 'react-router-dom';
import {ArrowRight,Play,VideoCamera} from '@phosphor-icons/react';
import '../styles/homeVideo.css';
function Reel({item}){
 return <Link to={'/video-editor?reel='+item.id} aria-label={'Edit '+item.name}>
 <canvas width="360" height="640" aria-hidden="true" style={{background:'center / cover url('+cover(item)+')'}}/><span><Play weight="fill" size={11}/> {item.times.reduce((a,b)=>a+b)}s</span></Link>
}
export default function HomeVideo(){
  return <section className="lt-container hv-section" aria-labelledby="hv-heading">
    <div className="hv-band">
      <div className="hv-copy">
        <div><VideoCamera size={22} weight="fill"/> PikVideo</div>
        <h2 id="hv-heading">Make a reel in minutes.</h2>
        <p>Start with a photo template or your own clips. Add text and music, then export in 720p for free.</p>
        <div className="hv-actions">
          <Link to="/video-editor?start=blank">Create a video <ArrowRight size={18}/></Link>
          <Link to="/video-editor">Browse templates</Link>
        </div>
      </div>
      <div className="hv-reels">{[0,2,1].map(i=><Reel key={i} item={plans[i]}/>)}</div>
    </div>
  </section>
}
