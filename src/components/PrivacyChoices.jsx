import React,{useState,useEffect,useRef} from 'react';
import {useLocation} from 'react-router-dom';
import {preferences,savePreferences,pageView,adsId} from '../lib/measurement';
import './privacyChoices.css';

export default function PrivacyChoices(){
  const {pathname}=useLocation();
  const [saved,setSaved]=useState(preferences);
  const [draft,setDraft]=useState(saved || {});
  const [custom,setCustom]=useState(false);
  const panel=useRef(null);
  const showAds=!!adsId && !navigator.globalPrivacyControl;
  const publisher=!navigator.globalPrivacyControl && window.top===window &&
    ['www.pikfinder.com','pikfinder.com'].includes(location.hostname);
  useEffect(()=>{
    const open=()=>{setDraft(saved||{});setCustom(true)};
    const sync=e=>{if(e.key===null||e.key==='pf-privacy-v1')setSaved(preferences())};
    window.addEventListener('storage',sync);
    window.addEventListener('pf-cookie-settings',open);
    return ()=>{window.removeEventListener('pf-cookie-settings',open);window.removeEventListener('storage',sync)};
  },[saved]);
  useEffect(()=>{if(custom) panel.current?.focus()},[custom]);
  useEffect(()=>{pageView(pathname)},[pathname,saved]);
  if(!custom && (saved || /^\/(studio|pdf-editor|dashboard|admin|community|business|search)(\/|$)/.test(pathname)))return null;
  function choose(values){
    const next={analytics:!!values.analytics,ads:showAds&&!!values.ads,publisher:publisher&&!!values.publisher};
    savePreferences(next);
    setSaved(next);
    setCustom(false);
  }
  return <aside ref={panel} className="pf-cookie" tabIndex={-1} aria-label="Cookie preferences">
    <strong>Cookie preferences</strong>
    <p>Essential storage keeps the site working. With your permission, Google Analytics measures visits{showAds?' and Google Ads measures purchases from ads':''}{publisher?'. Google AdSense can use cookies and device identifiers to show and measure ads on eligible pages':''}. You can change your choice in the footer. <a href="/privacy" target="_blank" rel="noopener">Privacy policy</a></p>
    {custom && <fieldset><legend>Optional services</legend>
      {[['analytics','Google Analytics'],...(showAds?[['ads','Google Ads conversion measurement']]:[]),...(publisher?[['publisher','Google AdSense']]:[])].map(([id,name])=>
      <label key={id}><input type="checkbox" checked={!!draft[id]} onChange={e=>setDraft({...draft,[id]:e.target.checked})}/>{name}</label>)}
      {saved && <small>Turning a service off reloads this page. Save any work first.</small>}
    </fieldset>}
    <div><button onClick={()=>choose({})}>Reject optional</button>
      <button onClick={()=>choose({analytics:true,ads:true,publisher:true})}>Accept all</button>
      <button onClick={()=>custom?choose(draft):setCustom(true)}>{custom?'Save choices':'Customise'}</button>
      {custom&&saved&&<button onClick={()=>setCustom(false)}>Cancel</button>}
    </div>
  </aside>
}
