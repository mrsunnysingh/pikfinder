import {Reels} from './Reels';
export default function MotionGallery({build,locked,onUpload,initialId}){
 return <section className="mv-gallery">
  <div className="mv-title"><div><small>PIKVIDEO / TEMPLATES</small><h1>Choose your story</h1></div>
  <button disabled={locked} onClick={onUpload}>Import my clips</button></div>
  <Reels build={build} locked={locked} initialId={initialId}/>
 </section>
}