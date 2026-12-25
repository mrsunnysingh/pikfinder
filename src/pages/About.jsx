import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ArrowLeft } from '@phosphor-icons/react';
import { useSeo } from '../hooks/useSeo';
import { SITE_URL, TOOLS } from '../tools/registry';
import { SOCIAL_LINKS } from '../components/Footer';
import '../styles/aboutStory.css';

const frames = [
  ['poppy', 'Orange poppies against a blue sky', 'Botanical studies', 'Editorial'],
  ['tide', 'Waves breaking on black sand', 'Water in motion', 'Landscape'],
  ['terrace', 'Sunlight through a terracotta arch', 'Mediterranean light', 'Architecture'],
];
const paths = [
  ['Find the right image', 'Search photos, videos and icons together. Open the source and check the license before you publish.', '/search'],
  ['Make it fit', 'Crop a cover, compress a product photo or convert a file. Look for “Runs in your browser” when you want local processing.', '/tools'],
  ['Build a collection', 'Keep a shortlist for each brief so you can come back to your picks when a client asks for a revision.', '/collections'],
];

export default function About() {
  const [index,setIndex] = useState(0);
  const [asset,alt,title,category] = frames[index];
  useSeo({title:'About PikFinder | Our story and creative tools', description:'Why we built PikFinder and how designers and teams use it to find media, prepare images and organize client work.',canonical:SITE_URL+'/about'});
  return <article className="pf-story">
    <header>
      <div>
        <span className="story-tag">About PikFinder</span>
        <h1>From a blank page to the <em>right image.</em></h1>
        <p>We built PikFinder for the work between finding a photo and getting it ready for a client, a website or a campaign.</p>
        <Link className="lt-btn lt-btn-primary lt-btn-lg" to="/search">Explore the library <ArrowRight/></Link>
      </div>
      <figure>
        <img src={'/demos/'+asset+'.jpg'} alt={alt} width="621" height="621"/>
        <figcaption>
          <div aria-live="polite"><small>0{index+1} / 03 · {category}</small><strong>{title}</strong></div>
          <button aria-label="Previous image" onClick={()=>setIndex((index+frames.length-1)%frames.length)}><ArrowLeft/></button>
          <button aria-label="Next image" onClick={()=>setIndex((index+1)%frames.length)}><ArrowRight/></button>
        </figcaption>
      </figure>
    </header>
    <section className="story-origin">
      <div><span className="story-tag">Our story</span><h2>It started with too many tabs.</h2></div>
      <div><p>One tab for stock photos. Another for resizing. A third to convert the file. Then someone asks where the original came from.</p>
      <p>We wanted to keep the image, its source and the tools for the next edit close together. Today PikFinder brings media search and {TOOLS.length} tools into one workspace.</p></div>
    </section>
    <section className="story-paths" aria-label="Explore PikFinder">
      {paths.map(([name,copy,url],i)=><Link key={url} to={url}><small>0{i+1}</small><div><h3>{name}</h3><p>{copy}</p></div><ArrowUpRight size={24}/></Link>)}
    </section>
    <footer><div><h2>What slows you down?</h2><p>Tell us which part of your workflow you’d like to simplify.</p></div>
      <Link className="lt-btn lt-btn-secondary lt-btn-lg" to="/contact">Talk to the team <ArrowUpRight/></Link>
    </footer>
    <nav aria-label="Social profiles">{SOCIAL_LINKS.map(({label,href,Icon})=><a key={label} href={href} aria-label={label} title={label} target="_blank" rel="noopener noreferrer"><Icon size={22} weight="fill"/></a>)}</nav>
  </article>;
}
