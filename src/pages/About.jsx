import {Link} from 'react-router-dom';
import {ArrowUpRight,ArrowRight} from '@phosphor-icons/react';
import {useSeo} from '../hooks/useSeo';
import {portfolio,founder,title,description,story,bio,approach,products,aboutGraph} from './aboutContent';
import '../styles/aboutStory.css';

export default function About(){
  useSeo({title,description,canonical:aboutGraph.url,jsonLd:aboutGraph});
  return <article className="pf-edition">
    <header>
      <div>
        <small>About PikFinder</small>
        <h1>One image.<br/>A whole <em>campaign.</em></h1>
        <p>{story}</p>
        <div className="pf-ed-actions">
          <Link className="lt-btn lt-btn-primary lt-btn-lg" to="/studio">Open Studio <ArrowRight/></Link>
          <Link to="/pricing">Compare plans <ArrowUpRight/></Link>
        </div>
      </div>
      <figure>
        <img src="/demos/poppy.jpg" fetchPriority="high" alt="Orange poppies against blue sky, cropped for a campaign cover" width="621" height="621"/>
        <figcaption><span>Field notes</span><b>In bloom</b><span>Campaign study &nbsp; / &nbsp; 01</span></figcaption>
      </figure>
    </header>
    <section className="pf-ed-founder" id="founder">
      <div className="pf-ed-photo"><span aria-hidden="true">SS</span>
        <img src={portfolio+'images/about-portrait.jpg'} loading="lazy" referrerPolicy="no-referrer" alt={founder} onError={e=>{e.currentTarget.hidden=true}}/>
      </div>
      <div><small>Founder &amp; developer</small><h2>{founder}</h2>
        <p>{bio}</p><p>{approach}</p>
        <a href={portfolio} target="_blank" rel="noopener noreferrer">View Sunny&apos;s portfolio <ArrowUpRight/></a>
      </div>
    </section>
    <section className="pf-ed-suite">
      <small>Inside PikFinder</small><h2>From the first search to delivery.</h2>
      {products.map(([href,name,text],i)=><Link key={href} to={href}><span>0{i+1}</span><h3>{name}</h3><p>{text}</p><ArrowUpRight size={23}/></Link>)}
    </section>
    <footer><div><small>For agencies and in-house teams</small><h2>Still rebuilding every quote by hand?</h2><p>Show us one document you send often and the Zoho fields it needs.</p></div>
      <Link className="lt-btn lt-btn-primary lt-btn-lg" to="/contact?topic=zoho-pilot">Discuss a Zoho workflow <ArrowUpRight/></Link>
    </footer>
  </article>
}
