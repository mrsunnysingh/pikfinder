import React,{useContext,useEffect,useRef,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {AppContext} from '../context/AppContext';
import {preferences} from '../lib/measurement';
import {ADSENSE_CLIENT,isAdAllowedRoute} from '../config/adPolicy';

export {ADSENSE_CLIENT};

function consented(){
  return preferences()?.publisher===true && !navigator.globalPrivacyControl && window.top===window;
}

export default function AdBanner({placement,isEmpty=false}){
  const {pathname}=useLocation();
  const {authReady,user,isLoggedIn,isAuthModalOpen,activeModal}=useContext(AppContext);
  const [consent,setConsent]=useState(consented);
  const [slot,setSlot]=useState(null);
  const unit=useRef(null);
  const route=placement==='article' ? /^\/blog\/[^/]+\/?$/.test(pathname) : placement==='tools' && /^\/tools\/?$/.test(pathname);
  const allowed=route && authReady && (!isLoggedIn || user?.isPremium===false) && !user?.isPremium &&
    consent && isAdAllowedRoute(pathname,{isEmpty,isAuthOpen:Boolean(isAuthModalOpen||activeModal)});

  useEffect(()=>{
    const update=()=>setConsent(consented());
    window.addEventListener('pf-preferences-changed',update);
    window.addEventListener('pageshow',update);
    return ()=>{
      window.removeEventListener('pf-preferences-changed',update);
      window.removeEventListener('pageshow',update);
    };
  },[]);

  useEffect(()=>{
    if(!allowed || !consented())return;
    const controller=new AbortController();
    fetch('/api/publisher-settings',{cache:'no-store',signal:controller.signal})
      .then(r=>r.ok?r.json():null)
      .then(settings=>{
        const id=settings?.[placement];
        if(!controller.signal.aborted && /^\d{6,12}$/.test(id))setSlot(id);
      }).catch(()=>{});
    return ()=>controller.abort();
  },[allowed,placement]);

  useEffect(()=>{
    const node=unit.current;
    if(!allowed || !slot || !node)return;
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting) || !node.offsetWidth || !consented())return;
      observer.disconnect();
      if(node.dataset.requested || node.dataset.adsbygoogleStatus)return;
      node.dataset.requested='true';
      if(!document.getElementById('pf-adsense')){
        const tag=document.createElement('script');
        tag.id='pf-adsense';
        tag.async=true;
        tag.crossOrigin='anonymous';
        tag.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+ADSENSE_CLIENT;
        document.head.appendChild(tag);
      }
      try{ (window.adsbygoogle ||= []).push({}); }
      catch{ node.parentElement.hidden=true; }
    },{rootMargin:'240px 0px'});
    observer.observe(node);
    return ()=>observer.disconnect();
  },[allowed,slot]);

  if(!allowed || !slot)return null;
  return <aside aria-label="Advertisement" className="pf-publisher">
    <span>Advertisement</span>
    <ins ref={unit} className="adsbygoogle" style={{display:'block',width:'100%'}}
      data-ad-client={ADSENSE_CLIENT} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" />
  </aside>;
}
