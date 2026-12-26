import { brands } from './src/productBrands.js';

export function discovery(path, file) {
  const { url } = brands[path];
  const robots = file === '/robots.txt';
  return new Response(robots ? 'User-agent: *\nAllow: /\nSitemap: '+url+'sitemap.xml\n'
    : '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+url+'</loc></url></urlset>',
    {headers:{'Content-Type':(robots?'text/plain':'application/xml')+'; charset=utf-8'}});
}

export function productHead(path) {
  const {name,url,logo,title,description,heading,guide,links} = brands[path];
  const image = url+'logos/pik/'+logo+'-512.png';
  const graph = [
    {'@type':'WebSite','@id':url+'#site',name,url,description},
    {'@type':'WebApplication',name,url,description,image,operatingSystem:'Web',
      applicationCategory:path==='/studio'?'DesignApplication':'BusinessApplication',
      isPartOf:{'@id':url+'#site'},publisher:{'@type':'Organization',name:'PikFinder',url:'https://www.pikfinder.com/'},
      offers:{'@type':'Offer',price:'0',priceCurrency:'INR'}}
  ];
  const head = '<link rel="canonical" href="'+url+'"><link rel="icon" type="image/svg+xml" href="/logos/pik/'+logo+'.svg"><link rel="apple-touch-icon" href="'+image+'">'+
    '<meta name="description" content="'+description+'"><meta property="og:site_name" content="'+name+'"><meta property="og:title" content="'+title.replaceAll('&','&amp;')+'"><meta property="og:description" content="'+description+'"><meta property="og:url" content="'+url+'"><meta property="og:image" content="'+image+'"><meta property="og:type" content="website"><meta name="twitter:card" content="summary">'+
    '<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':graph})+'</script>';
  const body = '<article style="max-width:720px;margin:auto;padding:40px 24px 64px;font:17px/1.6 system-ui;color:#28273a"><img width="46" height="46" src="/logos/pik/'+logo+'.svg" alt=""> <strong>'+name+'</strong><h1>'+heading+'</h1><p>'+description+'</p><p>'+guide+'</p><nav>'+links.map(([href,label])=>'<a style="display:inline-block;margin-right:20px;color:#5136ba" href="https://www.pikfinder.com'+href+'">'+label+'</a>').join('')+'</nav></article>';
  return {head,body};
}
