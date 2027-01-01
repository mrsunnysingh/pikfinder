import React, { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { Bug, Star, Lightbulb, Sparkle, ChatCircle, Buildings, CreditCard, ArrowUpRight, ArrowRight, EnvelopeSimple } from '@phosphor-icons/react';
import { useToast } from '../components/Toast';
import { SOCIAL_LINKS } from '../components/Footer';
import { SUPPORT_EMAIL } from '../config/socialLinks';
import { submitLeadToCrm } from '../lib/crmLead';
import { useSeo } from '../hooks/useSeo';
import { SITE_URL } from '../tools/registry';

import '../styles/contactPage.css';

const CATEGORIES = [
  { value: 'General', label: 'General', icon: ChatCircle },
  { value: 'Payment', label: 'Payments', icon: CreditCard },
  { value: 'Bug', label: 'Bug report', icon: Bug },
  { value: 'Review', label: 'Review', icon: Star },
  { value: 'Suggestion', label: 'Suggestion', icon: Lightbulb },
  { value: 'Feature Request', label: 'Feature request', icon: Sparkle },
  { value: 'Zoho Pilot', label: 'Zoho pilot', icon: Buildings },
];

const prompts = {
  General: 'What can we help you with?',
  Payment: 'Which tool were you using? Include the error and payment ID if available.',
  Bug: 'What did you try, what happened, and which browser were you using?',
  Review: 'Which tool did you use? What worked well for you?',
  Suggestion: 'What could we change to make your work easier?',
  'Feature Request': 'What would you like to do in PikFinder?',
  'Zoho Pilot': 'Tell us about your team and the workflow you want to automate.',
};

// Optional Google Apps Script endpoint (emails you + appends to a Google Sheet).
const CONTACT_ENDPOINT = import.meta.env.VITE_CONTACT_ENDPOINT;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Contact() {
  useSeo({
    title: 'Contact PikFinder | Support, Feedback & Partnerships',
    description: 'Contact the PikFinder team for support, bug reports, feature requests, copyright questions, or partnerships.',
    canonical: `${SITE_URL}/contact`,
  });

  const [searchParams] = useSearchParams();
  const isPilotTopic = searchParams.get('topic') === 'zoho-pilot';
  const initialCategory = isPilotTopic ? 'Zoho Pilot' : searchParams.get('topic') === 'payment' ? 'Payment' : 'General';
  const toast = useToast();
  const [status, setStatus] = useState(null); // null | 'ok' | 'error'
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(() => ({
    name: '',
    email: '',
    category: initialCategory,
    message: isPilotTopic
      ? 'Requesting a paid pilot for PikFinder for Zoho (Deal to Branded Quote PDF via Zoho Writer).\n\nTeam size:\nCurrent Zoho plan:'
      : '',
  }));
  const [errors, setErrors] = useState({});
  const honeypot = useRef('');    // bots fill hidden fields; humans don't
  const mountedAt = useRef(0);    // near-instant submits are usually bots
  const submitting = useRef(false); // guard against duplicate submissions

  useEffect(() => { mountedAt.current = Date.now(); }, []);

  const update = (k, v) => {
    setStatus(null);
    setForm((prev) => ({ ...prev, [k]: v }));
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: undefined }));
  };

  const validate = () => {
    const e = {};
    const name = form.name.trim();
    const email = form.email.trim();
    const message = form.message.trim();
    if (name.length < 2) e.name = 'Please enter your name.';
    if (!EMAIL_RE.test(email)) e.email = 'Enter a valid email address.';
    if (message.length < 10) e.message = 'Message must be at least 10 characters.';
    if (message.length > 4999) e.message = 'Message is too long (4999 characters max).';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting.current) return; // prevent duplicate submissions

    if (honeypot.current) return;
    if (Date.now() - mountedAt.current < 2500) {
      setStatus('wait');
      return;
    }
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      document.getElementById('pf-contact-'+Object.keys(validationErrors)[0])?.focus();
      setStatus(null);
      toast('Please fix the highlighted fields', 'error');
      return;
    }

    setErrors({});
    submitting.current = true;
    setLoading(true);
    setStatus(null);

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      category: form.category,
      message: form.message.trim(),
    };

    // Also push this submission into the connected Zoho CRM (fire-and-forget).
    submitLeadToCrm({ name: payload.name, email: payload.email, subject: `Contact: ${payload.category}`, message: payload.message, source: 'Contact Form' });

    // Firebase must be configured for the primary store. If not, try the
    // secondary endpoint below instead of dead-ending.
    let saved = false;
    let failureReason = '';

    if (db) {
      try {
        await addDoc(collection(db, 'contact_messages'), { ...payload, timestamp: serverTimestamp() });
        saved = true;
      } catch (err) {
        failureReason = err?.code || err?.message || 'firestore_error';
        console.error('[Contact] Firestore write failed:', failureReason, err);
      }
    } else {
      failureReason = 'firebase_not_configured';
      console.error('[Contact] Firestore is not configured (db is null).');
    }

    // Fallback / secondary delivery via Google Apps Script (best-effort). If the
    // primary store failed but an endpoint is configured, this becomes the delivery
    // path. no-cors can't confirm, so keep the draft available.
    let endpointAttempted = false;
    if (CONTACT_ENDPOINT) {
      try {
        await fetch(CONTACT_ENDPOINT, {
          method: 'POST',
          mode: 'no-cors',
          signal: AbortSignal.timeout(10000),
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload),
        });
        endpointAttempted = true;
      } catch (err) {
        console.warn('[Contact] secondary endpoint failed:', err?.message || err);
      }
    }



    submitting.current = false;
    setLoading(false);
    if (saved) {
      setStatus('ok');
      toast("Message sent - we'll reply soon");
      setForm({ name: '', email: '', category: initialCategory, message: '' });
      mountedAt.current = Date.now();
    } else if (endpointAttempted) {
      setStatus('unconfirmed');
    } else {
      setStatus('error');
      console.error('[Contact] All delivery paths failed. Reason:', failureReason);
      toast('Could not send message. Please email us directly.', 'error');
    }
  };

  // Prefilled mailto fallback so users are never stuck if delivery fails.
  const mailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`[${form.category}] PikFinder contact`)}&body=${encodeURIComponent(`${form.message}\n\nFrom: ${form.name} <${form.email}>`)}`;

  return (
    <div className="pf-contact">
      <section className="pc-intro">
        <div className="pc-kicker">PikFinder support</div>
        <h1>Get in touch<span>.</span></h1>
        <p>Need help with a tool, a payment or a project? Send the team a message here.</p>
        <svg className="pc-post" viewBox="0 0 390 203" aria-hidden="true" fill="none">
          <g transform="rotate(-9 166 106)">
            <rect x="47" y="32" width="230" height="143" rx="12" fill="#c3b5ff" stroke="#43348d" strokeWidth="2"/>
            <path d="M48 43L153 118Q161 124 170 118L276 43" fill="#e6deff" stroke="#43348d" strokeWidth="2"/>
            <path d="M51 172L132 103M273 172L190 103" stroke="#43348d" strokeWidth="2"/>
            <circle cx="162" cy="113" r="23" fill="#5939d7"/>
            <path d="M162 96Q163 112 179 113Q163 114 162 130Q161 114 145 113Q161 112 162 96" fill="white"/>
          </g>
          <g transform="rotate(12 268 64)">
            <rect x="230" y="17" width="76" height="92" fill="#fff8e5" stroke="#fff8e5" strokeWidth="7" strokeDasharray="5 4"/>
            <path fill="#ffc7ae" d="M236 23H300V103H236z"/>
            <circle cx="267" cy="48" r="16" fill="#ff7548"/>
            <path d="M236 77L253 58L294 103H236" fill="#45348c"/>
            <path d="M245 103L283 55L300 78V103" fill="#8062ee"/>
          </g>
          <g stroke="currentColor" strokeWidth="2" opacity=".65">
            {[0,8,16].map(y=><path key={y} transform={'translate(0 '+y+')'} d="M277 78Q294 68 311 78T345 78T379 78"/>)}
          </g>
        </svg>
        <div className="pc-direct">
          <a href={mailtoHref}><EnvelopeSimple size={20}/>{SUPPORT_EMAIL}<ArrowUpRight size={16}/></a>
          <div>{SOCIAL_LINKS.map(({label,href,Icon})=><a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}><Icon size={19}/></a>)}</div>
        </div>
      </section>
      <form noValidate onSubmit={handleSubmit} aria-label="Contact PikFinder" aria-busy={loading}>
        <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" onChange={e=>{honeypot.current=e.target.value}} style={{position:'absolute',left:-9999,width:1,height:1,opacity:0}}/>
        <fieldset disabled={loading}>
          <legend>How can we help?</legend>
          <div className="pc-topics">
            {CATEGORIES.map(({value,label,icon:Icon})=><button type="button" key={value} aria-pressed={form.category===value} onClick={()=>update('category',value)}>
              <Icon size={17} weight={form.category===value?'fill':'regular'} aria-hidden="true"/>{label}
            </button>)}
          </div>
          <div className="pc-pair">
            {['name','email'].map(key=><label key={key}>{key==='name'?'Your name':'Email address'}
              <input id={'pf-contact-'+key} name={key} type={key==='email'?'email':'text'} autoComplete={key} required placeholder={key==='name'?'Full name':'you@example.com'} value={form[key]} onChange={e=>update(key,e.target.value)} aria-invalid={!!errors[key]} aria-describedby={errors[key]?'pc-error-'+key:undefined}/>
              {errors[key]&&<small id={'pc-error-'+key}>{errors[key]}</small>}
            </label>)}
          </div>
          <label htmlFor="pf-contact-message">Message <span>{form.message.length.toLocaleString('en-IN')} / 4,999</span></label>
          <textarea required id="pf-contact-message" name="message" rows={5} maxLength={4999} value={form.message} placeholder={prompts[form.category]} onChange={e=>update('message',e.target.value)} aria-invalid={!!errors.message} aria-describedby="pc-note"/>
          <div id="pc-note">{errors.message&&<small>{errors.message}</small>}{form.category==='Payment'&&<p>Never share a PIN, OTP or full card number.</p>}</div>
          <button className="pc-send" type="submit">{loading?'Sending…':'Send message'}<ArrowRight size={19}/></button>
        </fieldset>
        <div role="status" className="pc-status">
          {status==='ok'&&'Thanks, we received your message.'}
          {status==='wait'&&'Please wait a moment and send again. Your draft is still here.'}
          {(status==='error'||status==='unconfirmed')&&<>{status==='error'?'Could not send your message.':'We could not confirm delivery.'} <a href={mailtoHref}>Open your draft in email</a></>}
        </div>
      </form>
    </div>
  );
}
