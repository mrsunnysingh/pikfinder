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

export default {
  fetch(request,env) {
    return routes.test(new URL(request.url).pathname)
      ? proxy(request)
      : env.ASSETS.fetch(request);
  },
};
