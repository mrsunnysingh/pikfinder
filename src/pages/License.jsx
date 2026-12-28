import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, Copy, Plus, SealCheck } from '@phosphor-icons/react';
import { useSeo } from '../hooks/useSeo';
import { SITE_URL } from '../tools/registry';
import '../styles/licenseGuide.css';

const rules = [
  ['Public domain / CC0', 'Optional credit', 'Check the original source for the public domain status and any separate rights.'],
  ['CC BY', 'Credit required', 'Commercial use is allowed. Credit the creator, link the license and note your changes.'],
  ['CC BY-SA', 'Share alike', 'Follow CC BY credit rules. When sharing an adaptation, use the same or a compatible license.'],
  ['CC BY-NC', 'Noncommercial only', 'Credit is required. Get separate permission before using the work commercially.'],
  ['Provider licenses', 'Check the source', 'Unsplash, Pexels and Pixabay have their own terms. Check the item page for restrictions on resale and redistribution.']
];
const questions = [
  ['Can I use an image in an ad or client project?', 'Check commercial use on the original item first. Recognizable people, logos and properties may need separate permissions or releases. Never suggest that a person or brand endorses your work without permission.'],
  ['What uses does PikFinder prohibit?', 'Do not resell unaltered images as standalone stock products or use media in unlawful, defamatory or infringing ways.'],
  ['What happens to files I edit or share?', 'You keep your rights to your own work. Editing a third-party image does not remove its license conditions. Browser tools like resizing can run locally. Image to Link uploads a copy that anyone with the link can view. Avoid sharing sensitive files.'],
  ['Who verifies the license?', 'PikFinder brings together results from Unsplash, Pexels, Pixabay and Openverse. Check the license version and creator details on the original page before publishing. Media is provided as is, without warranty of licensing, fitness or suitability. You are responsible for your use.']
];
const credit = '[Title] by [Creator] ([Original URL]), licensed under [License and URL]. Changes: [Describe edits or write none].';

export default function License() {
  const [status, setStatus] = useState('');
  useSeo({
    title: 'Content License Agreement | PikFinder',
    description: 'Compare image licenses, check commercial use and copy an attribution template for your next project.',
    canonical: SITE_URL + '/license',
  });
  async function copyCredit() {
    try {
      await navigator.clipboard.writeText(credit);
      setStatus('Copied. Replace the brackets with your details.');
    } catch {
      setStatus('Select the template above and copy it manually.');
    }
  }
  return <article className="pf-license">
    <header>
      <div>
        <small>PikFinder / Licensing</small>
        <h1>Image usage rights</h1>
        <p>Found an image you love? Match its license to the guide below to see how you can use it and when to give credit.</p>
        <Link to="/licenses">Open License Center <ArrowRight size={18}/></Link>
      </div>
      <svg aria-hidden="true" viewBox="0 0 300 218">
        <rect x="56" y="34" width="194" height="154" rx="14" fill="#a59aff" transform="rotate(11 153 111)"/>
        <g transform="rotate(-8 144 107)">
          <rect x="41" y="28" width="199" height="161" rx="12" fill="white"/>
          <path fill="#dedaff" d="M52 39H229V155H52Z"/>
          <circle cx="176" cy="73" r="21" fill="#ffaf79"/>
          <path d="M52 125L113 68L196 155H52Z" fill="#7764e9"/>
          <path d="M52 145Q99 154 151 119T229 96V155H52Z" fill="#34296e"/>
          <path d="M58 172H126M142 172H165" stroke="#aca1de" strokeWidth="6" strokeLinecap="round"/>
        </g>
        <circle cx="234" cy="152" r="38" fill="#c1f6ce" stroke="#241d4b" strokeWidth="5"/>
        <path d="M218 152L230 164L251 140" stroke="#174934" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      </svg>
    </header>
    <div className="pf-license-grid">
      <section>
        <h2>Find your license</h2>
        <p>Use the label on the original image page. The specific terms there take priority over this summary.</p>
        {rules.map(([name,label,description]) => <div className="pf-license-rule" key={name}>
          <h3>{name}</h3><span>{label}</span><p>{description}</p>
        </div>)}
      </section>
      <aside>
        <SealCheck size={36} color="var(--primary)" weight="duotone"/>
        <h2>Credit the creator</h2>
        <p>Fill in the details and place the credit near the image or in your project credits. Keep any required notices.</p>
        <blockquote>{credit}</blockquote>
        <button onClick={copyCredit} type="button"><Copy size={18}/> Copy template</button>
        <p role="status">{status}</p>
        <a href="https://creativecommons.org/cc-licenses/" target="_blank" rel="noopener noreferrer">Creative Commons guide <ArrowUpRight/></a>
      </aside>
    </div>
    <section className="pf-license-faq">
      <h2>Before you publish</h2>
      {questions.map(([q,a]) => <details key={q}><summary>{q}<Plus size={20}/></summary><p>{a}</p></details>)}
    </section>
    <nav aria-label="Related policies"><Link to="/terms">Terms of Service</Link><Link to="/privacy">Privacy Policy</Link><Link to="/contact">Contact us</Link></nav>
  </article>;
}
