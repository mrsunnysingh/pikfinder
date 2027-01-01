import {useCreatorPricing,inr} from '../hooks/useCreatorPricing';
import {purchase} from '../lib/measurement';
import {useContext,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight, Check, Buildings, User, Sparkle} from '@phosphor-icons/react';
import {AppContext} from '../context/AppContext';
import {useSeo} from '../hooks/useSeo';
import {SITE_URL} from '../tools/registry';
import RazorpayButton from '../components/RazorpayButton';
import {isFirebaseConfigured} from '../firebase';
import '../styles/accessPlans.css';

const options=[
  {id:'account',icon:User,title:'Free',price:'\u20B90',note:'With a PikFinder account',items:['Save favorites for later','Organize assets into collections','Use image tools and Studio'],label:'Create free account'},
  {id:'pro',icon:Sparkle,title:'Creator Pro',items:['Everything in Free','Ad-free workspace','Eight extra motion templates in PikVideo','PikVideo brand overlays, silence trimming and HD export up to 4K on supported devices','Export up to 20 text variations per Studio design','Add watermarks and download four social sizes','Export colour tokens for CSS and JSON','Export white-background Amazon and Meesho photos together','Turn text and photos into branded slides, LinkedIn PDFs and vertical videos','Split a design into 2 to 10 carousel slides','Export five social sizes as PNGs or PDF','Save client layouts and customize each crop','One payment, no automatic renewal'],label:'Sign in to upgrade'},
  {id:'pilot',icon:Buildings,title:'Zoho integration',price:'Custom',note:'Quote based on your workflow',items:['Discuss your CRM or Creator setup','Map record fields to a branded document','Agree on scope and cost before starting'],label:'Request a quote',to:'/contact?topic=zoho-pilot'}
];

export default function AccessPlans(){
  const {user,isLoggedIn,toggleAuthModal,authReady}=useContext(AppContext);
  const [annual,setAnnual]=useState(()=>new URLSearchParams(window.location.search).get("period")==="yearly");
  const {ready,pricing}=useCreatorPricing();
  const amount=annual?pricing?.yearly:pricing?.monthly;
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
      <button aria-pressed={annual} onClick={()=>setAnnual(true)}>Yearly {!pricing?.sale && <span>Save 2 months</span>}</button>
    </div>
    <div className="access-grid">{options.map(({id,icon:Icon,title,price,note,items,label,to})=>{
      const workspace=id==='account'&&isLoggedIn;
      const path=workspace?'/dashboard':to;
      return <section key={id} className={'access-option access-'+id}>
        <h2><Icon size={22}/>{title}</h2>
        {id==='pro'?<>{pricing?.sale && <p><b>New Year Sale</b> · <s>{inr(annual?199000:19900)}</s></p>}<strong aria-live="polite">{amount?inr(amount):'...'}<small>/{annual?'year':'month'}</small></strong><p>{annual?'365 days':'31 days'} of access</p>{pricing?.sale && <p>Ends 7 January 2027 at 11:59 pm IST</p>}</>:<><strong>{price}</strong><p>{workspace?'Your current workspace':note}</p></>}
        {id==='pro' && <p><Link to="/terms#billing">Payment and refund information</Link></p>}
        <ul>{items.map(item=><li key={item}><Check size={17} weight="bold"/>{item}</li>)}</ul>
        {id==='pro' && !user?.isPremium && ready===null ? <p>Checking checkout availability...</p> :
        id==='pro' && !user?.isPremium && (!ready || !isFirebaseConfigured) ? <p>Checkout unavailable. <Link to="/contact">Contact support</Link></p> :
        id==='pro' && user?.isPremium ? <Link to="/dashboard/social-exports">Open social exports <ArrowRight/></Link> :
        id==='pro' && isLoggedIn ? <RazorpayButton
          amount={amount} plan={annual?'creator-pro-yearly':'creator-pro-monthly'}
          description={'Creator Pro / '+(annual?'365 days':'31 days')}
          label={'Pay '+inr(amount)+' once'}
          onPaid={result=>purchase(result.orderId,amount/100,()=>window.location.assign('/pricing'))}/> :
        path?<Link to={path} onClick={()=>select(id)}>{workspace?'Open dashboard':label}<ArrowRight/></Link>:
          <button type="button" disabled={!authReady} onClick={()=>select(id)}>{label}<ArrowRight/></button>}
      </section>;
    })}</div>
    <section className="access-faq"><h2>Before you start</h2>
      <p>Creator Pro is a one-time purchase. Review the <Link to="/terms#billing">payment and refund information</Link> and <Link to="/privacy">privacy policy</Link>. For billing help, <Link to="/contact">contact PikFinder</Link>.</p>
      <details><summary>Does Creator Pro renew automatically?</summary><p>No. Pay once through Razorpay for 31 or 365 days. Review our <Link to="/terms">terms</Link> before paying.</p></details>
      <details><summary>Will I be charged for creating an account?</summary><p>No. Creating a personal account does not start a subscription or require a payment card.</p></details>
      <details><summary>Can I use stock images for client projects?</summary><p>Check the source license for each asset before publishing. Visit the <Link to="/licenses">License Center</Link> for guidance.</p></details>
      <details><summary>What happens after I request a Zoho quote?</summary><p>The form sends an inquiry. Include your Zoho app, document type and expected volume. No payment is taken when you submit it.</p></details>
    </section>
  </main>;
}
