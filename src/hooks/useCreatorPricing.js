import {useEffect,useState} from 'react';

export const inr = paise => '₹' + (paise / 100).toLocaleString('en-IN');

export function useCreatorPricing(){
  const [state,setState]=useState({ready:null,pricing:null});
  useEffect(()=>{
    let timer,controller;
    async function refresh(){
      clearTimeout(timer);
      controller?.abort();
      controller=new AbortController();
      const {signal}=controller;
      try {
        const response=await fetch('/api/health',{cache:'no-store',signal});
        const {checkout,pricing}=await response.json();
        if(signal.aborted)return;
        if(!response.ok || !pricing?.monthly || !pricing.yearly)throw Error();
        setState({pricing,ready:Boolean(checkout?.liveKeys && checkout?.firebaseAdmin)});
        if(pricing.refreshIn!=null)timer=setTimeout(refresh,Math.min(86400000,pricing.refreshIn+100));
      } catch {
        if(!signal.aborted){
          setState({ready:false,pricing:null});
          timer=setTimeout(refresh,30000);
        }
      }
    }
    refresh();
    window.addEventListener('focus',refresh);
    return ()=>{window.removeEventListener('focus',refresh);clearTimeout(timer);controller?.abort()};
  },[]);
  return state;
}
