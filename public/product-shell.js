// Keep Firebase, IndexedDB and local drafts on the visitor's original site.
const products = {
  'studio.pikfinder.com': '/studio',
  'pdf.pikfinder.com': '/pdf-editor',
  'pikcircle.pikfinder.com': '/community'
};
const root = products[location.hostname];
const params = new URLSearchParams(location.search);
const apex = params.get('pfHost') === 'apex';
const site = apex ? 'https://pikfinder.com' : 'https://www.pikfinder.com';
params.delete('pfHost');
const initial = new URL(site);
initial.pathname = location.pathname === '/' ? root : location.pathname;
initial.search = params.toString();
initial.hash = location.hash;
const frame = document.querySelector('iframe');
const fallback = document.querySelector('body > a[hidden]');
fallback.href = initial.href;
const timeout = setTimeout(() => { fallback.hidden = false; }, 12000);
window.addEventListener('message', event => {
  if(event.origin !== site || event.source !== frame.contentWindow || event.data?.type !== 'pf-navigation') return;
  const url = new URL(event.data.url);
  if(url.origin !== site) return;
  clearTimeout(timeout);
  fallback.hidden = true;
  if(url.pathname !== root && !(root === '/community' && (url.pathname.startsWith('/community/') || url.pathname === '/marketplace'))){
    location.replace(url.href);
    return;
  }
  const display = new URL(location.origin);
  display.pathname = url.pathname === root ? '/' : url.pathname;
  display.search = url.search;
  if(apex) display.searchParams.set('pfHost','apex');
  display.hash = url.hash;
  if(display.href !== location.href) history.replaceState(null,'',display.href);
});
frame.src = initial.href;
