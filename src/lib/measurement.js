const key = 'pf-privacy-v1';
const ga = 'G-SLXNRZ8DV6';
const destination = import.meta.env.VITE_GOOGLE_ADS_PURCHASE || '';
export const adsId = /^AW-\d+\/[a-zA-Z0-9_-]+$/.test(destination) ? destination.split('/')[0] : '';
export function preferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.expires > Date.now()) return saved;
  } catch {}
  return null;
}
const tag = function(){ (window.dataLayer ||= []).push(arguments); };
const denied = {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'};
tag('consent','default',denied);
let analytics = false, ads = false, loaded = false;
function configure(choice) {
  analytics = choice?.analytics === true;
  ads = !!adsId && choice?.ads === true && !navigator.globalPrivacyControl;
  tag('consent','update',{...denied,analytics_storage:analytics?'granted':'denied',
    ad_storage:ads?'granted':'denied',ad_user_data:ads?'granted':'denied'});
  if (!analytics && !ads) return;
  if (!loaded) {
    loaded = true;
    window.gtag = tag;
    tag('js',new Date());
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id='+(analytics?ga:adsId);
    document.head.appendChild(script);
  }
  const options = {send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false};
  if (analytics) tag('config',ga,options);
  if (ads) tag('config',adsId,options);
}
configure(preferences());
window.addEventListener('storage',event=>{
  if (event.key === key || event.key === null) {
    const choice=preferences();
    configure(choice);
    window.dispatchEvent(new Event('pf-preferences-changed'));
  }
});
export function savePreferences(next) {
  const previous = preferences();
  const choice = {...next,expires:Date.now()+180*86400000};
  let stored = false;
  try { localStorage.setItem(key,JSON.stringify(choice)); stored = true; } catch {}
  const revoke = (analytics && !choice.analytics) || (ads && !choice.ads) || (previous?.publisher && !choice.publisher);
  configure(choice);
  if (revoke && stored) location.reload();
  window.dispatchEvent(new Event('pf-preferences-changed'));
}
export function pageView(path) {
  if (!analytics || !/^\/(?:|tools(?:\/[a-z0-9-]+)?|blog(?:\/[a-z0-9-]+)?|pricing|about|help|business-automation|pdf-editor|studio)$/.test(path)) return;
  tag('event','page_view',{send_to:ga,page_location:location.origin+path,page_referrer:'',page_title:path});
}
export function purchase(orderId,value,finish) {
  if (!orderId || (!analytics && !ads)) return finish();
  let completed = false;
  const done = () => {if (!completed) {completed=true; finish();}};
  setTimeout(done,1200);
  const data = {transaction_id:orderId,value,currency:'INR',event_timeout:1000};
  if (analytics) tag('event','purchase',{...data,send_to:ga,items:[{item_name:'Creator Pro',price:value,quantity:1}],event_callback:ads?undefined:done});
  if (ads) tag('event','conversion',{...data,send_to:destination,event_callback:done});
}
