import { brands } from './src/productBrands.js';
import { discovery, productHead } from './productHead.js';
const backend = 'https://pikfinder.vercel.app';
const routes = /^\/(api|q)\//;

export async function proxy(request, target) {
  const url = target || new URL(request.url);
  if (!routes.test(url.pathname)) return new Response(null, {status:404});
  // Never forward site cookies, Cloudflare credentials or client routing headers.
  const headers = new Headers();
  for (const name of ['accept','content-type','authorization','origin','user-agent',
    'access-control-request-method','access-control-request-headers',
    'x-api-key','x-razorpay-signature','stripe-signature','range','if-none-match']) {
    if (request.headers.has(name)) headers.set(name,request.headers.get(name));
  }
  try {
    return await fetch(backend + url.pathname + url.search, {
      method:request.method, headers, body:request.body, redirect:'manual',
    });
  } catch {
    return Response.json({error:'PikFinder API unavailable'}, {
      status:502, headers:{'Cache-Control':'no-store'},
    });
  }
}

const products = new Map([
  ['studio.pikfinder.com', [brands['/studio'].title,'/studio']],
  ['pdf.pikfinder.com', [brands['/pdf-editor'].title,'/pdf-editor']],
  ['pikcircle.pikfinder.com', ['PikCircle','/community']]
]);

function productPage(url, product) {
  const [title, path] = product;
  const brand = brands[path];
  if (brand && ['/robots.txt','/sitemap.xml'].includes(url.pathname)) return discovery(path,url.pathname);
  if (brand && url.pathname === path) {
    url.pathname = '/';
    return Response.redirect(url.href,301);
  }
  const community = path === '/community' && (url.pathname.startsWith('/community/') || url.pathname === '/marketplace');
  if (url.pathname !== '/' && url.pathname !== path && !community) {
    url.hostname='www.pikfinder.com';
    return Response.redirect(url.href,302);
  }
  const publicPath=community?url.pathname:path;
  const publicPage=!community||publicPath==='/community/explore';
  const canonical='https://www.pikfinder.com'+publicPath;
  const description={
    '/studio':'Create social posts, banners and thumbnails online with PikFinder Studio.',
    '/pdf-editor':'Edit PDF text, fill forms, annotate documents and sign PDFs online.',
    '/community':'Share design projects, get feedback and find creators on PikCircle.',
    '/community/explore':'Explore creative work, topics and designers on PikCircle.'
  }[publicPath];
  const productInfo = brand && productHead(path);
  const metadata=brand?productInfo.head:publicPage?'<link rel="canonical" href="'+canonical+'"><meta name="description" content="'+description+'"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+description+'"><meta property="og:url" content="'+canonical+'"><meta property="og:image" content="https://www.pikfinder.com/og-image.png"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">':'';
  return new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>'+title.replaceAll('&','&amp;')+'</title>'+metadata+(brand?'':'<link rel="icon" href="/logos/pik/pikcircle.svg">')+'<style>body{margin:0}iframe{border:0;width:100%;height:100dvh;display:block}body>a{position:fixed;bottom:12px;left:12px;padding:12px;background:white;color:#503acc;font:15px system-ui;border-radius:10px}</style></head><body><iframe title="'+(brand?.name || title)+'" allow="fullscreen; clipboard-read; clipboard-write; web-share" referrerpolicy="origin"></iframe>'+(productInfo?.body || '')+'<a hidden>Open directly on PikFinder</a><script data-cfasync="false" src="/product-shell.js"></script></body></html>', {
    headers:{
      'Content-Type':'text/html; charset=utf-8',
      'X-Robots-Tag':publicPage?'index, follow, max-image-preview:large':'noindex, follow',
      'Cache-Control':'no-store, no-transform',
      'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self'; frame-src https://www.pikfinder.com https://pikfinder.com; frame-ancestors 'none'; base-uri 'none'"
    }
  });
}

export default {
  fetch(request,env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/i/')) {
      const id = /^\/i\/([a-f0-9]{32})\.webp$/.exec(url.pathname)?.[1];
      if(!id || !['GET','HEAD'].includes(request.method))return new Response('Image unavailable',{status:404});
      return proxy(request,new URL('/api/qr?image='+id,backend));
    }
    // No ad delivery outside the initial India rollout. Never cache across regions.
    if (url.pathname === '/api/publisher-settings') {
      const allowed = request.cf?.country === 'IN' &&
        ['pikfinder.com','www.pikfinder.com'].includes(url.hostname);
      const slot = id => allowed && /^\d{6,12}$/.test(id || '') ? String(id) : null;
      return Response.json({
        article: slot(env.ADSENSE_ARTICLE_SLOT),
        tools: slot(env.ADSENSE_TOOLS_SLOT)
      }, {headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}});
    }
    const product = products.get(url.hostname);
    if(product && !routes.test(url.pathname) && !url.pathname.startsWith('/logos/') && (brands[product[1]] || !['/robots.txt','/sitemap.xml'].includes(url.pathname)) && !url.pathname.endsWith('.js') && !url.pathname.endsWith('.svg')) {
      return productPage(url,product);
    }
    return routes.test(url.pathname)
      ? proxy(request)
      : env.ASSETS.fetch(request);
  },
};
