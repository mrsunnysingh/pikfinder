import {useContext} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight, Check, Buildings, User, Wrench} from '@phosphor-icons/react';
import {AppContext} from '../context/AppContext';
import {useSeo} from '../hooks/useSeo';
import {SITE_URL} from '../tools/registry';
import '../styles/accessPlans.css';

const options=[
  {id:'tools',icon:Wrench,title:'Quick tasks',price:'Free',note:'No account needed',items:['Search stock photos and icons','Resize, compress and convert images','Create and export Studio designs'],label:'Explore tools',to:'/tools'},
  {id:'account',icon:User,title:'Personal workspace',price:'Free',note:'With a PikFinder account',items:['Save favorites for later','Organize assets into collections','Return to your workspace from the dashboard'],label:'Create free account'},
  {id:'pilot',icon:Buildings,title:'Zoho integration',price:'Paid pilot',note:'Quote based on your workflow',items:['Discuss your CRM or Creator setup','Map record fields to a branded document','Agree on scope and cost before starting'],label:'Request a quote',to:'/contact?topic=zoho-pilot'}
];

export default function AccessPlans(){
  const {isLoggedIn,toggleAuthModal,authReady}=useContext(AppContext);
  useSeo({title:'PikFinder pricing | Free tools and Zoho pilots',description:'Compare free creative tools, a personal workspace and a paid Zoho integration pilot.',canonical:SITE_URL+'/pricing'});
  function select(id){
    try{window.gtag?.('event','plan_select',{plan_id:id});}catch{ /* Navigation works without analytics. */ }
    if(id==='account'&&!isLoggedIn)toggleAuthModal('signup','pricing');
  }
  return <main className="access-plans">
    <header><small>PIKFINDER / PRICING</small>
      <h1>Start free. Save your work when you need to.</h1>
      <p>Use the tools right away. Create an account to organize your library, or talk to us about a custom Zoho workflow.</p>
    </header>
    <div className="access-grid">{options.map(({id,icon:Icon,title,price,note,items,label,to})=>{
      const workspace=id==='account'&&isLoggedIn;
      const path=workspace?'/dashboard':to;
      return <section key={id} className={'access-option access-'+id}>
        <h2><Icon size={22}/>{title}</h2>
        <strong>{price}</strong><p>{workspace?'Your current workspace':note}</p>
        <ul>{items.map(item=><li key={item}><Check size={17} weight="bold"/>{item}</li>)}</ul>
        {path?<Link to={path} onClick={()=>select(id)}>{workspace?'Open dashboard':label}<ArrowRight/></Link>:
          <button type="button" disabled={!authReady} onClick={()=>select(id)}>{label}<ArrowRight/></button>}
      </section>;
    })}</div>
    <section className="access-faq"><h2>Before you start</h2>
      <details><summary>Will I be charged for creating an account?</summary><p>No. Creating a personal account does not start a subscription or require a payment card.</p></details>
      <details><summary>Can I use stock images for client projects?</summary><p>Check the source license for each asset before publishing. Visit the <Link to="/licenses">License Center</Link> for guidance.</p></details>
      <details><summary>What happens after I request a Zoho quote?</summary><p>The form sends an inquiry. Include your Zoho app, document type and expected volume. No payment is taken when you submit it.</p></details>
    </section>
  </main>;
}
