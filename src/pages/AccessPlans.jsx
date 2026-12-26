import {useContext,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight, Check, Buildings, User, Sparkle} from '@phosphor-icons/react';
import {AppContext} from '../context/AppContext';
import {useSeo} from '../hooks/useSeo';
import {SITE_URL} from '../tools/registry';
import '../styles/accessPlans.css';

const options=[
  {id:'account',icon:User,title:'Free',price:'\u20B90',note:'With a PikFinder account',items:['Save favorites for later','Organize assets into collections','Use image tools and Studio'],label:'Create free account'},
  {id:'pro',icon:Sparkle,title:'Creator Pro',items:['Everything in Free','Premium templates and fonts','Priority support and ad-free editing'],label:'Ask about Pro',to:'/contact?topic=general'},
  {id:'pilot',icon:Buildings,title:'Zoho integration',price:'Custom',note:'Quote based on your workflow',items:['Discuss your CRM or Creator setup','Map record fields to a branded document','Agree on scope and cost before starting'],label:'Request a quote',to:'/contact?topic=zoho-pilot'}
];

export default function AccessPlans(){
  const {isLoggedIn,toggleAuthModal,authReady}=useContext(AppContext);
  const [annual,setAnnual]=useState(false);
  useSeo({title:'PikFinder pricing | Free, Creator Pro and Zoho',description:'Compare free tools, upcoming Creator Pro pricing and custom Zoho integrations.',canonical:SITE_URL+'/pricing'});
  function select(id){
    try{window.gtag?.('event','plan_select',{plan_id:id});}catch{ /* Navigation works without analytics. */ }
    if(id==='account'&&!isLoggedIn)toggleAuthModal('signup','pricing');
  }
  return <main className="access-plans">
    <header><small>PIKFINDER / PRICING</small>
      <h1>Choose your workspace.</h1>
      <p>Start with free tools, preview Creator Pro or get a quote for your Zoho workflow.</p>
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
        {id==='pro'?<><strong aria-live="polite">{annual?'\u20B91,990':'\u20B9199'}<small>/{annual?'year':'month'}</small></strong><p>Coming soon {annual?' / Save \u20B9398 per year':' / Checkout opens at launch'}</p></>:<><strong>{price}</strong><p>{workspace?'Your current workspace':note}</p></>}
        <ul>{items.map(item=><li key={item}><Check size={17} weight="bold"/>{item}</li>)}</ul>
        {path?<Link to={path} onClick={()=>select(id)}>{workspace?'Open dashboard':label}<ArrowRight/></Link>:
          <button type="button" disabled={!authReady} onClick={()=>select(id)}>{label}<ArrowRight/></button>}
      </section>;
    })}</div>
    <section className="access-faq"><h2>Before you start</h2>
      <details><summary>Can I buy Creator Pro today?</summary><p>Creator Pro is coming soon. You can <Link to="/tools">use free tools</Link> without a subscription. Contacting us does not start a paid plan.</p></details>
      <details><summary>Will I be charged for creating an account?</summary><p>No. Creating a personal account does not start a subscription or require a payment card.</p></details>
      <details><summary>Can I use stock images for client projects?</summary><p>Check the source license for each asset before publishing. Visit the <Link to="/licenses">License Center</Link> for guidance.</p></details>
      <details><summary>What happens after I request a Zoho quote?</summary><p>The form sends an inquiry. Include your Zoho app, document type and expected volume. No payment is taken when you submit it.</p></details>
    </section>
  </main>;
}
