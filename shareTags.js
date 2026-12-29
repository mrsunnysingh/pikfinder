export function shareTags(path) {
  const [key, alt] = path === '/pdf-editor' ? ['pik-pdf','Pik PDF'] :
    path === '/studio' ? ['pik-studio','Pik Studio'] :
    /^\/community(?:\/|$)/.test(path) ? ['pikcircle','PikCircle'] : ['pikfinder','PikFinder'];
  const image = 'https://www.pikfinder.com/share-'+key+'-v2.png';
  return `<meta property="og:image" content="${image}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:type" content="image/png">
    <meta property="og:image:alt" content="${alt}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:image" content="${image}">
    <meta name="twitter:image:alt" content="${alt}">`;
}
