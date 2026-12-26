const backend = 'https://pikfinder.vercel.app';
const routes = /^\/(api|q)\//;

export async function proxy(request) {
  const url = new URL(request.url);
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
  ['studio.pikfinder.com', ['PikFinder Studio','/studio']],
  ['pdf.pikfinder.com', ['PikFinder PDF Editor','/pdf-editor']],
  ['pikcircle.pikfinder.com', ['PikCircle','/community']]
]);

function productPage(url, product) {
  const [title, path] = product;
  const community = path === '/community' && (url.pathname.startsWith('/community/') || url.pathname === '/marketplace');
  if (url.pathname !== '/' && url.pathname !== path && !community) {
    url.hostname='www.pikfinder.com';
    return Response.redirect(url.href,302);
  }
  return new Response('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>'+title+'</title><link rel="icon" href="/favicon.svg"><style>body{margin:0}iframe{border:0;width:100%;height:100dvh;display:block}a{position:fixed;bottom:12px;left:12px;padding:12px;background:white;color:#503acc;font:15px system-ui;border-radius:10px}</style></head><body><iframe title="'+title+'" allow="fullscreen; clipboard-read; clipboard-write; web-share" allowfullscreen></iframe><a hidden>Open directly on PikFinder</a><script src="/product-shell.js"></script></body></html>', {
    headers:{
      'Content-Type':'text/html; charset=utf-8',
      'X-Robots-Tag':'noindex, follow',
      'Cache-Control':'no-store',
      'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self'; frame-src https://www.pikfinder.com https://pikfinder.com; frame-ancestors 'none'; base-uri 'none'"
    }
  });
}

export default {
  fetch(request,env) {
    const url = new URL(request.url);
    const product = products.get(url.hostname);
    if(product && !routes.test(url.pathname) && !url.pathname.endsWith('.js') && !url.pathname.endsWith('.svg')) {
      return productPage(url,product);
    }
    return routes.test(url.pathname)
      ? proxy(request)
      : env.ASSETS.fetch(request);
  },
};
