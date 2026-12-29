import {purchase} from '../lib/measurement';
import {useContext,useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight, Check, Buildings, User, Sparkle} from '@phosphor-icons/react';
import {AppContext} from '../context/AppContext';
import {useSeo} from '../hooks/useSeo';
import {SITE_URL} from '../tools/registry';
import RazorpayButton from '../components/RazorpayButton';
import {auth,isFirebaseConfigured} from '../firebase';
import '../styles/accessPlans.css';

const options=[
  {id:'account',icon:User,title:'Free',price:'\u20B90',note:'With a PikFinder account',items:['Save favorites for later','Organize assets into collections','Use image tools and Studio'],label:'Create free account'},
  {id:'pro',icon:Sparkle,title:'Creator Pro',items:['Everything in Free','Ad-free workspace','PikFinder and Pik.ai for Figma','One payment, no automatic renewal'],label:'Sign in to upgrade'},
  {id:'pilot',icon:Buildings,title:'Zoho integration',price:'Custom',note:'Quote based on your workflow',items:['Discuss your CRM or Creator setup','Map record fields to a branded document','Agree on scope and cost before starting'],label:'Request a quote',to:'/contact?topic=zoho-pilot'}
];

function PluginAccess(){
  const [key,setKey]=useState('');
  const [status,setStatus]=useState('');
  async function reveal(){
    try{
      setStatus('Checking your plan...');
      const token=await auth.currentUser.getIdToken();
      const response=await fetch('/api/razorpay/plugin-key',{method:'POST',headers:{Authorization:'Bearer '+token}});
      const result=await response.json();
      if(!response.ok||!result.key)throw Error();
      setKey(result.key);
      setStatus('');
    }catch{setStatus('Could not confirm your Pro plan. Refresh and try again.');}
  }
  return <section className="access-faq" id="figma">
    <h2>Figma plugins</h2>
    <p>Paste your private key in PikFinder or Pik.ai to activate Creator Pro. Keep it private.</p>
    {key?<><input aria-label="Plugin key" readOnly value={key} onFocus={e=>e.target.select()}/>
    <button onClick={async()=>{try{await navigator.clipboard.writeText(key);setStatus('Copied')}catch{setStatus('Select the key and copy it manually.')}}}>Copy key</button>
    <button onClick={()=>{setKey('');setStatus('')}}>Hide</button></>:<button onClick={reveal}>Show plugin key</button>}
    <p role="status">{status}</p>
  </section>;
}

export default function AccessPlans(){
  const {user,isLoggedIn,toggleAuthModal,authReady}=useContext(AppContext);
  const [annual,setAnnual]=useState(false);
  const [ready,setReady]=useState(null);
  useEffect(()=>{
    const controller=new AbortController();
    fetch('/api/health',{cache:'no-store',signal:controller.signal})
      .then(r=>r.json()).then(({checkout})=>setReady(Boolean(checkout?.liveKeys && checkout?.firebaseAdmin)))
      .catch(()=>{if(!controller.signal.aborted)setReady(false)});
    return ()=>controller.abort();
  },[]);
  useSeo({title:'PikFinder pricing | Free, Creator Pro and Zoho',description:'Compare free tools, Creator Pro pricing and custom Zoho integrations.',canonical:SITE_URL+'/pricing'});
  function select(id){
    try{window.gtag?.('event','plan_select',{plan_id:id});}catch{ /* Navigation works without analytics. */ }
    if(id==='pro'&&!isLoggedIn)toggleAuthModal('login','pricing');
    if(id==='account'&&!isLoggedIn)toggleAuthModal('signup','pricing');
  }
  return <main className="access-plans">
    <header><small>PIKFINDER / PRICING</small>
      <h1>Choose your workspace.</h1>
      <p>Start with free tools, choose Creator Pro or get a quote for your Zoho workflow.</p>
    </header>
    <div className="plan-period" role="group" aria-label="Creator Pro billing period">
      <button aria-pressed={!annual} onClick={()=>setAnnual(false)}>Monthly</button>
      <button aria-pressed={annual} onClick={()=>setAnnual(true)}>Yearly <span>Save 2 months</span></button>
    </div>
    <div className="access-grid">{options.map(({id,icon:Icon,title,price,note,items,label,to})=>{
      const workspace=id==='account'&&isLoggedIn;
      const path=workspace?'/dashboard':to;
      return <section key={id} className={'access-option access-'+id}>
        <h2><Icon size={22}/>{title}</h2>
        {id==='pro'?<><strong aria-live="polite">{annual?'\u20B91,990':'\u20B9199'}<small>/{annual?'year':'month'}</small></strong><p>{annual?'365 days / Save \u20B9398':'31 days of access'}</p></>:<><strong>{price}</strong><p>{workspace?'Your current workspace':note}</p></>}
        {id==='pro' && <p><Link to="/terms#billing">Payment and refund information</Link></p>}
        <ul>{items.map(item=><li key={item}><Check size={17} weight="bold"/>{item}</li>)}</ul>
        {id==='pro' && !user?.isPremium && ready===null ? <p>Checking checkout availability...</p> :
        id==='pro' && !user?.isPremium && (!ready || !isFirebaseConfigured) ? <p>Checkout unavailable. <Link to="/contact">Contact support</Link></p> :
        id==='pro' && user?.isPremium ? <Link to="/dashboard">Current plan <ArrowRight/></Link> :
        id==='pro' && isLoggedIn ? <RazorpayButton
          amount={annual?199000:19900} plan={annual?'creator-pro-yearly':'creator-pro-monthly'}
          description={'Creator Pro / '+(annual?'365 days':'31 days')}
          label={annual?'Pay \u20B91,990 once':'Pay \u20B9199 once'}
          onPaid={result=>purchase(result.orderId,annual?1990:199,()=>window.location.assign('/pricing'))}/> :
        path?<Link to={path} onClick={()=>select(id)}>{workspace?'Open dashboard':label}<ArrowRight/></Link>:
          <button type="button" disabled={!authReady} onClick={()=>select(id)}>{label}<ArrowRight/></button>}
      </section>;
    })}</div>
    {isLoggedIn && user?.isPremium && <PluginAccess key={user.uid}/>}
    <section className="access-faq"><h2>Before you start</h2>
      <p>Creator Pro is a one-time purchase. Review the <Link to="/terms#billing">payment and refund information</Link> and <Link to="/privacy">privacy policy</Link>. For billing help, <Link to="/contact">contact PikFinder</Link>.</p>
      <details><summary>Does Creator Pro renew automatically?</summary><p>No. Pay once through Razorpay for 31 or 365 days. Review our <Link to="/terms">terms</Link> before paying.</p></details>
      <details><summary>Will I be charged for creating an account?</summary><p>No. Creating a personal account does not start a subscription or require a payment card.</p></details>
      <details><summary>Can I use stock images for client projects?</summary><p>Check the source license for each asset before publishing. Visit the <Link to="/licenses">License Center</Link> for guidance.</p></details>
      <details><summary>What happens after I request a Zoho quote?</summary><p>The form sends an inquiry. Include your Zoho app, document type and expected volume. No payment is taken when you submit it.</p></details>
    </section>
  </main>;
}
