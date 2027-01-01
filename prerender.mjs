import {kits} from './src/lib/indiaTools.js';
import * as bio from './src/lib/bioSeo.js';
import { buildCards } from './scripts/shareCards.mjs';
import { shareTags } from './shareTags.js';
import { brands } from './src/productBrands.js';
import { Resvg } from '@resvg/resvg-js';
import * as about from './src/pages/aboutContent.js';
// Post-build prerender: generates static, SEO-ready HTML for the homepage (/),
// every tool page, template category, generator, blog index/post, and core
// company/legal/feature pages plus sitemap.xml. Run automatically after `vite build`.
//
// Why this matters: when browsers ("View Page Source" / Ctrl+U) or search
// crawlers fetch any route, #root already contains real semantic HTML (header
// navigation, headings, 300+ word guides, articles, and footer links) before
// React hydrates over it.

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;
const DIST = join(ROOT, 'dist');
buildCards(DIST, Resvg, readFileSync, writeFileSync);
for (const logo of ['pikfinder','pikcircle','pik-pdf','pik-studio']) {
  const base = join(DIST, 'logos', 'pik', logo);
  const svg = readFileSync(base+'.svg');
  for (const width of [512,2048]) {
    writeFileSync(base+'-'+width+'.png', new Resvg(svg,{fitTo:{mode:'width',value:width}}).render().asPng());
  }
}

// Import plain-JS data modules (no JSX — safe in Node)
const { TOOLS, CATEGORIES, SITE_URL, getRelatedTools } = await import(
  pathToFileURL(join(ROOT, 'src/tools/registry.js')).href
);
const { getToolGuide } = await import(
  pathToFileURL(join(ROOT, 'src/tools/toolGuides.js')).href
);
const { BUSINESS_TEMPLATES } = await import(
  pathToFileURL(join(ROOT, 'src/business/templates.js')).href
);
const { TEMPLATE_SEO } = await import(
  pathToFileURL(join(ROOT, 'src/pages/templates/seoData.js')).href
);
const { TEMPLATE_CATEGORY_GUIDES } = await import(
  pathToFileURL(join(ROOT, 'src/pages/templates/templateGuides.js')).href
);
const { GENERATORS } = await import(
  pathToFileURL(join(ROOT, 'src/pages/generators/generators.js')).href
);
const { GENERATOR_GUIDES } = await import(
  pathToFileURL(join(ROOT, 'src/pages/generators/generatorGuides.js')).href
);
const { renderTemplate } = await import(
  pathToFileURL(join(ROOT, 'src/lib/render/renderTemplate.js')).href
);
const { sceneToSvg } = await import(
  pathToFileURL(join(ROOT, 'src/lib/render/sceneToSvg.node.js')).href
);
const { isAdAllowedRoute } = await import(
  pathToFileURL(join(ROOT, 'src/config/adPolicy.js')).href
);

function tplPreview(t) {
  const data = {};
  (t.fields || []).forEach((f) => { data[f.key] = f.sample; });
  try { return sceneToSvg({ dims: t.dims, bg: t.bg, layers: renderTemplate(t.layers, data) }); } catch { return ''; }
}

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('[prerender] dist/index.html not found — run `vite build` first.');
  process.exit(1);
}

// Capture the clean Vite-built shell BEFORE overwriting dist/index.html.
const baseTemplate = readFileSync(join(DIST, 'index.html'), 'utf8');

function stripAdSenseScript(html) {
  return html.replace(/\s*<script[^>]*pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[^>]*><\/script>/gi, '');
}

// Un-prerendered fallback SPA shell strictly for dynamic-parameter routes (e.g. /community/post/:postId).
{
  const spaShell = stripAdSenseScript(baseTemplate).replace(
    '</head>',
    '  <meta name="robots" content="noindex, nofollow" />\n  </head>'
  );
  writeFileSync(join(DIST, '_spa.html'), spaShell);
}

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Shared semantic header & footer so every View Source page includes clear navigation and legal links.
function shellHeader() {
  return `
    <header class="navbar" role="banner">
      <div class="navbar-inner">
        <a href="/" class="navbar-brand" aria-label="PikFinder Homepage"><strong>PikFinder</strong></a>
        <nav class="navbar-nav" aria-label="Main Navigation">
          <a href="/search" class="nav-link-item">Discover / Search</a>
          <a href="/tools" class="nav-link-item">Free Tools</a>
          <a href="/community" class="nav-link-item">Community</a>
          <a href="/blog" class="nav-link-item">Blog</a>
        </nav>
        <div class="navbar-actions">
          <a href="/about" class="nav-link-item">About</a>
          <a href="/contact" class="nav-link-item">Contact</a>
        </div>
      </div>
    </header>`;
}

function shellFooter() {
  return `
    <footer class="footer">
      <div class="footer-content">
        <div class="footer-brand">
          <div class="logo"><strong>PikFinder</strong></div>
          <p>A creator platform for discovering, editing, and organizing free media. Built for web designers, marketers, and content creators.</p>
        </div>
        <div class="footer-links">
          <div class="link-group">
            <h4>Platform</h4>
            <a href="/search">Discover</a>
            <a href="/pricing">Plans and pricing</a>
            <a href="/community">PikCircle Community</a>
            <a href="/collections">Collections</a>
            <a href="https://studio.pikfinder.com/">Pik Studio</a>
            <a href="/business-automation">Document Generator</a>
            <a href="https://pdf.pikfinder.com/">Pik PDF Editor</a>
            <a href="/tools">Free Tools</a>
          </div>
          <div class="link-group">
            <h4>Popular Tools</h4>
            <a href="/tools/compress-image">Compress Image</a>
            <a href="/tools/compress-image-to-1mb">Compress to 1MB</a>
            <a href="/tools/image-upscaler">Image Upscaler</a>
            <a href="/tools/background-remover">Remove Background</a>
            <a href="/tools/crop-image">Crop Image</a>
            <a href="/tools/png-to-jpg">PNG to JPG</a>
          </div>
          <div class="link-group">
            <h4>Generators</h4>
            <a href="/certificate-generator">Certificate Generator</a>
            <a href="/invoice-generator">Invoice Generator</a>
            <a href="/quotation-generator">Quotation Generator</a>
            <a href="/business-card-maker">Business Card Maker</a>
            <a href="/flyer-maker">Flyer Maker</a>
            <a href="/coupon-maker">Coupon Maker</a>
            <a href="/templates">All Templates</a>
          </div>
          <div class="link-group">
            <h4>Company &amp; Legal</h4>
            <a href="/about">About Us</a>
            <a href="/blog">Blog</a>
            <a href="/contact">Contact Us</a>
            <a href="/help">Help Center</a>
            <a href="/legal">Legal &amp; Licensing</a>
            <a href="/terms">Terms of Service</a>
            <a href="/privacy">Privacy Policy</a>
            <a href="/licenses">License Center</a>
            <a href="/dmca">DMCA Policy</a>
          </div>
        </div>
      </div>
      <div class="footer-bottom">
        <p class="footer-disclaimer">PikFinder aggregates media from third-party providers including Unsplash, Pexels, Pixabay, Openverse, and Wikimedia Commons. Users are responsible for reviewing license terms before use.</p>
        <p>&copy; 2026 PikFinder. All rights reserved.</p>
      </div>
    </footer>`;
}

function wrapLayout(mainHtml) {
  return `${shellHeader()}\n<main data-prerender>${mainHtml}</main>\n${shellFooter()}`;
}

function renderGuideHtml(guide, cssClass = 'tool-seo-section tool-guide-copy') {
  if (!guide) return '';
  const paragraphs = (guide.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join('\n');
  const tips = (guide.tips || []).length
    ? `<h3>${esc(guide.tipsHeading || 'Best practices')}</h3><ul class="tool-guide-tips">${guide.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`
    : '';
  return `<section class="${cssClass}"><h2>${esc(guide.heading)}</h2>${paragraphs}${tips}</section>`;
}

function headTags({ title, description, path }) {
  const url = brands[path]?.url || `${SITE_URL}${path === '/' ? '/' : path}`;
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:type" content="website">`,
    shareTags(path),
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
  ].join('\n    ');
}

function renderPage({ title, description, path, ld = '', body = '', replaceHead = true, noindex = false }) {
  let html = baseTemplate.replace(/<meta\s+(?:property="og:image[^"]*"|name="twitter:(?:image[^"]*|card)")[^>]*>/g, '');
  if (!isAdAllowedRoute(path)) {
    html = stripAdSenseScript(html);
  }
  const robotsMeta = noindex ? '<meta name="robots" content="noindex, nofollow" />\n    ' : '';
  if (replaceHead) {
    html = html.replace(/<title>[\s\S]*?<\/title>/, '');
    html = html.replace(/<meta\s+name="description"[^>]*>/g, '');
    html = html.replace(/<link\s+rel="canonical"[^>]*>/g, '');
    html = html.replace(/<meta\s+property="og:(title|description|url|type)"[^>]*>/g, '');
    html = html.replace(/<meta\s+name="twitter:(card|title|description)"[^>]*>/g, '');
    html = html.replace(
      '</head>',
      `    ${robotsMeta}${headTags({ title, description, path })}\n    ${ld}\n  </head>`
    );
  } else {
    html = html.replace('</head>', shareTags(path) + '</head>');
    html = html.replace('</head>', `    ${robotsMeta}${ld}\n  </head>`);
  }
  if (body) {
    html = html.replace(
      /(<div id="root">)([\s\S]*?)(<\/div>)/,
      (_m, open, _inner, close) => `${open}<div data-static-page>${wrapLayout(body)}</div>${close}`
    );
  }
  return html;
}

function writePage(path, html) {
  if (path === '/') {
    writeFileSync(join(DIST, 'index.html'), html);
    return;
  }
  const clean = path.replace(/^\//, '');
  const dir = join(DIST, clean);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
  // Also write flat .html so Vercel cleanUrls:true + trailingSlash:false serves 200 OK with zero redirect.
  writeFileSync(join(DIST, `${clean}.html`), html);
}

// ---- Parse Blog Posts upfront so Homepage, /blog, /blog/:slug, and Sitemap share them ----
function parseFrontmatter(raw) {
  const m = /^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/.exec(raw);
  if (!m) return { meta: {}, body: raw };
  const meta = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':'); if (i === -1) continue;
    let v = line.slice(i + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    meta[line.slice(0, i).trim()] = v;
  }
  return { meta, body: m[2] };
}

function mdToHtml(md) {
  const inline = (s) => esc(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, t, h) => `<a href="${h}">${t}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
  const lines = md.split('\n');
  const out = [];
  let para = [], list = [];
  const flushP = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const flushL = () => { if (list.length) { out.push(`<ul>${list.map((li) => `<li>${inline(li)}</li>`).join('')}</ul>`); list = []; } };
  for (const ln of lines) {
    if (/^#{2,3}\s/.test(ln)) {
      flushP(); flushL();
      const lvl = ln.startsWith('###') ? 3 : 2;
      out.push(`<h${lvl}>${inline(ln.replace(/^#{2,3}\s/, ''))}</h${lvl}>`);
    } else if (/^>\s?/.test(ln)) {
      flushP(); flushL();
      out.push(`<blockquote><p>${inline(ln.replace(/^>\s?/, ''))}</p></blockquote>`);
    } else if (/^[-*]\s+/.test(ln)) {
      flushP(); list.push(ln.replace(/^[-*]\s+/, ''));
    } else if (/^\d+\.\s+/.test(ln)) {
      flushP(); list.push(ln.replace(/^\d+\.\s+/, ''));
    } else if (ln.trim() === '') {
      flushP(); flushL();
    } else {
      flushL(); para.push(ln.trim());
    }
  }
  flushP(); flushL();
  return out.join('\n');
}

const blogDir = join(ROOT, 'src/content/blog');
const blogPosts = [];
if (existsSync(blogDir)) {
  for (const file of readdirSync(blogDir).filter((f) => f.endsWith('.md'))) {
    const slug = file.replace(/\.md$/, '');
    const { meta, body } = parseFrontmatter(readFileSync(join(blogDir, file), 'utf8'));
    const words = body.trim().split(/\s+/).filter(Boolean).length;
    const readingMinutes = Math.max(1, Math.round(words / 200));
    const tags = String(meta.tags || '').split(',').map((t) => t.trim()).filter(Boolean);
    blogPosts.push({
      slug,
      title: meta.title || slug,
      description: meta.description || '',
      coverImage: meta.coverImage || '',
      author: meta.author || 'PikFinder Team',
      publishedAt: meta.publishedAt || '',
      updatedAt: meta.updatedAt || meta.publishedAt || '',
      tags,
      readingMinutes,
      body,
    });
  }
  blogPosts.sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)));
}

let count = 0;

// ---- Tool pages ----
function toolJsonLd(tool, path) {
  const blocks = [{
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: tool.name,
    url: `${SITE_URL}${path}`,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Web',
    description: tool.description,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  }];
  if (tool.faq?.length) {
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: tool.faq.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    });
  }
  if (tool.howTo?.length) {
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: `How to use ${tool.name}`,
      step: tool.howTo.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, text: s })),
    });
  }
  return blocks
    .map((b) => `<script type="application/ld+json">${JSON.stringify(b)}</script>`)
    .join('\n    ');
}

function toolStaticBody(tool) {
  const related = getRelatedTools(tool, 6);
  const guide = getToolGuide(tool.slug);
  return `
    <div class="tool-page">
      <nav class="tool-breadcrumb"><a href="/tools">Free Tools</a> / ${esc(tool.short || tool.name)}</nav>
      <header class="tool-page-header">
        <h1>${esc(tool.name)}</h1>
        <p>${esc(tool.description)}</p>
      </header>
      ${renderGuideHtml(guide)}
      <section class="tool-seo-section">
        <h2>How to use ${esc(tool.name)}</h2>
        <ol class="tool-howto">${(tool.howTo || []).map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      </section>
      <section class="tool-seo-section">
        <h2>Frequently asked questions</h2>
        <div class="tool-faq">${(tool.faq || [])
          .map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`)
          .join('')}</div>
      </section>
      <section class="tool-seo-section">
        <h2>Related tools</h2>
        <div class="tool-related">${related
          .map(
            (r) =>
              `<a class="tool-related-card" href="${r.route || `/tools/${r.slug}`}"><strong>${esc(r.name)}</strong><span>${esc(r.description)}</span></a>`
          )
          .join('')}</div>
      </section>
    </div>`;
}

for (const tool of TOOLS) {
  const path = `/tools/${tool.slug}`;
  const title = `${tool.name} — Free Online Tool | PikFinder`;
  const html = renderPage({
    title,
    description: tool.description,
    path,
    ld: toolJsonLd(tool, path),
    body: toolStaticBody(tool),
  });
  writePage(path, html);
  count++;
}

{
  const {title,description,path,faq,schema}=bio;
  const ld='<script type="application/ld+json" id="seo-jsonld">'+JSON.stringify(schema)+'</script>';
  const body='<section class="tool-page"><h1>Marriage Biodata Maker</h1><p>'+description+'</p><h2>Frequently asked questions</h2>'+faq.map(([q,a])=>'<details><summary>'+q+'</summary><p>'+a+'</p></details>').join('')+'</section>';
  writePage(path,renderPage({title,description,path,ld,body}));
  count++;
}
for(const {path,name,desc,price} of Object.values(kits)){
  const title=name+' | PikFinder';
  const body='<section class="tool-page"><h1>'+name+'</h1><p>'+desc+'</p><p>One-time export for ₹'+price+' through Razorpay. No login required.</p></section>';
  const ld='<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':'WebApplication',name,description:desc,applicationCategory:'UtilitiesApplication',operatingSystem:'Any',offers:{'@type':'Offer',priceCurrency:'INR',price}})+'</script>';
  writePage(path,renderPage({title,description:desc,path,body,ld}));
  count++;
}
{
  const path='/video-editor';
  const title='PikVideo | Online video editor for reels and slideshows';
  const description='Trim and combine clips, animate photos, add music and export videos in your browser with PikFinder.';
  const body='<section class="tool-page"><h1>PikVideo online video editor</h1><p>'+description+'</p><p>Start with a clip, a photo or a script. Save a project locally and export up to 720p for free.</p></section>';
  writePage(path,renderPage({path,title,description,body}));
  count++;
}
// ---- Tools hub ----
{
  const path='/pricing';
  const title='PikFinder pricing | Free, Creator Pro and Zoho';
  const description='Compare free tools, Creator Pro pricing and custom Zoho integrations.';
  const body='<section class="tool-page"><h1>PikFinder pricing</h1><h2>Quick tasks</h2><p>Use <a href="/tools">free image tools</a> without an account.</p><h2>Personal workspace</h2><p>Create a free account to save favorites and organize collections.</p><h2>Creator Pro</h2><p>Choose 31 or 365 days of access. Current prices appear at checkout. No automatic renewal.</p><h2>Zoho integration</h2><p>Paid pilots are quoted by scope. <a href="/contact?topic=zoho-pilot">Request a quote</a>.</p></section>';
  writePage(path,renderPage({title,description,path,body}));
  count++;
}
{
  const path = '/tools';
  const title = 'Free Image & PDF Tools | Compress, Resize & Convert | PikFinder';
  const description = 'Find tools to compress photos to a specific file size, resize images, convert JPG and WebP files, edit PDFs and prepare image batches for your website.';
  const listed = CATEGORIES.flatMap(cat=>TOOLS.filter(t=>t.category===cat.id));
  const schema = {
    '@context':'https://schema.org','@type':'ItemList',name:'Free image tools',
    numberOfItems:listed.length,
    itemListElement:listed.map((t,i)=>({'@type':'ListItem',position:i+1,name:t.name,url:new URL(t.route||'/tools/'+t.slug,SITE_URL).href}))
  };
  const ld = '<script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>';
  const body = `
    <div class="tool-page">
      <header class="tool-page-header"><h1>Free image tools</h1><p>${esc(description)}</p></header>
      ${CATEGORIES.map((cat) => {
        const tools = TOOLS.filter((t) => t.category === cat.id);
        if (!tools.length) return '';
        return `<section class="tools-hub-category"><h2>${esc(cat.name)}</h2><p>${esc(cat.blurb)}</p><div class="tools-hub-grid">${tools
          .map(
            (t) =>
              `<a class="tools-hub-card" href="${t.route || `/tools/${t.slug}`}"><strong>${esc(t.name)}</strong><span>${esc(t.description)}</span></a>`
          )
          .join('')}</div></section>`;
      }).join('')}
      <section class="tool-seo-section tool-guide-copy">
        <h2>Choose a tool for your file</h2>
          <p>For forms with an upload limit, start with Compress Image and choose a target size. For a website, resize to the display width before converting to WebP.</p>
          <p>For a folder of product photos, use Smart Batch Processor to apply the same settings and download a size report. Check the processing details on each tool before using sensitive files.</p></section>
    </div>`;
  writePage(path, renderPage({ title, description, path, ld, body }));
  count++;
}

// ---- Template SEO: index ----
{
  const path = '/templates';
  const title = 'Free Templates — Certificates, Invoices, Flyers & More | PikFinder';
  const description = 'Browse free, professionally designed templates for certificates, invoices, business cards, flyers, gift certificates, coupons, proposals and more. Customize online and download — no signup, no watermark.';
  const body = `
    <div class="tpl-seo">
      <header class="tpl-seo-head"><h1>Free Templates</h1><p>${esc(description)}</p></header>
      <div class="tpl-seo-cat-grid">${TEMPLATE_SEO.map((c) => {
        const t = BUSINESS_TEMPLATES.find((x) => x.category === c.businessCategory);
        return `<a class="tpl-seo-cat-card" href="/templates/${c.slug}"><span class="tpl-seo-preview">${t ? tplPreview(t) : ''}</span><span class="tpl-seo-cat-body"><strong>${esc(c.name)}</strong><em>Browse &amp; customize →</em></span></a>`;
      }).join('')}</div>
      <section class="tpl-seo-guide">
        <h2>Customizable, Watermark-Free Templates for Businesses and Creators</h2>
        <p>Whether you are a freelancer sending a client invoice, an educator preparing graduation certificates, a restaurant refreshing seasonal menus, or a startup building event flyers and employee ID badges, starting from a clean grid saves hours of layout guesswork. Every template category above opens directly inside PikFinder Creator Studio with editable text, typography, brand colors, logos, and stock imagery.</p>
        <p>Unlike subscription-locked design platforms that let you build a layout and then charge to download a clean PDF, PikFinder exports high-resolution PNG and print-ready vector PDF files free with no watermarks and no mandatory sign-up. You can tailor a single certificate or business card in under two minutes, or pair your design with our Document Generator to produce hundreds of personalized documents automatically from a CSV spreadsheet or Zoho CRM records.</p>
        <p>Browse any category above to preview layouts, read category-specific print and formatting tips, and launch straight into customization.</p>
      </section>
    </div>`;
  writePage(path, renderPage({ title, description, path, body }));
  count++;
}

// ---- Template SEO: one page per category ----
for (const c of TEMPLATE_SEO) {
  const path = `/templates/${c.slug}`;
  const url = `${SITE_URL}${path}`;
  const items = BUSINESS_TEMPLATES.filter((t) => t.category === c.businessCategory);
  const guide = TEMPLATE_CATEGORY_GUIDES[c.slug];
  const ld = `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', name: c.h1, description: c.description, url },
      { '@type': 'ItemList', itemListElement: items.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, url: `${SITE_URL}/studio?template=${t.id}` })) },
      { '@type': 'FAQPage', mainEntity: c.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
    ],
  })}</script>`;
  const body = `
    <div class="tpl-seo">
      <nav class="tpl-seo-crumbs"><a href="/templates">Templates</a> / <span>${esc(c.name)}</span></nav>
      <header class="tpl-seo-head"><h1>${esc(c.h1)}</h1><p>${esc(c.intro)}</p></header>
      <div class="tpl-seo-grid">${items.map((t) => `<a class="tpl-seo-card" href="/studio?template=${t.id}"><span class="tpl-seo-preview">${tplPreview(t)}</span><span class="tpl-seo-card-foot"><strong>${esc(t.name)}</strong><em>Customize free →</em></span></a>`).join('')}</div>
      <section class="tpl-seo-how"><h2>How to customize a ${esc(c.keyword)} template</h2><ol><li>Pick a design and open it in the free editor.</li><li>Edit the text, colours and fonts — add your logo and details.</li><li>Download a print-ready PDF or high-resolution PNG. No signup, no watermark.</li></ol></section>
      ${renderGuideHtml(guide, 'tpl-seo-guide')}
      <section class="tpl-seo-faq"><h2>Frequently asked questions</h2>${c.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</section>
      <section class="tpl-seo-more"><h2>More free template categories</h2><div class="tpl-seo-more-links">${TEMPLATE_SEO.filter((x) => x.slug !== c.slug).map((x) => `<a href="/templates/${x.slug}">${esc(x.name)}</a>`).join('')}</div></section>
    </div>`;
  writePage(path, renderPage({ title: c.title, description: c.description, path, ld, body }));
  count++;
}

// ---- Generators: one landing page per generator ----
for (const g of GENERATORS) {
  const path = `/${g.slug}`;
  const url = `${SITE_URL}${path}`;
  const items = BUSINESS_TEMPLATES.filter((t) => t.category === g.businessCategory);
  const featured = items.slice(0, 3);
  const startId = items[0] ? items[0].id : '';
  const startHref = startId ? `/studio?template=${startId}` : `/templates/${g.templatesSlug}`;
  const guide = GENERATOR_GUIDES[g.slug];
  const ld = `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'SoftwareApplication', name: g.name, description: g.description, url, applicationCategory: 'DesignApplication', operatingSystem: 'Web', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } },
      { '@type': 'HowTo', name: `How to use the ${g.name}`, step: g.howTo.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, text: s })) },
      { '@type': 'FAQPage', mainEntity: g.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
    ],
  })}</script>`;
  const body = `
    <div class="tpl-seo gen-page">
      <header class="gen-hero"><span class="gen-eyebrow">Free ${esc(g.keyword)} generator</span><h1>${esc(g.h1)}</h1><p class="gen-tagline">${esc(g.tagline)}</p>
        <div class="gen-cta-row"><a class="btn-primary gen-cta" href="${startHref}">Create your ${esc(g.keyword)} free →</a><a class="btn-outline" href="/templates/${g.templatesSlug}">Browse all ${items.length} templates</a></div></header>
      <section class="gen-props">${g.valueProps.map((v) => `<div class="gen-prop"><span class="gen-prop-dot"></span>${esc(v)}</div>`).join('')}</section>
      <section class="gen-featured"><h2>Popular ${esc(g.keyword)} designs</h2><div class="tpl-seo-grid">${featured.map((t) => `<a class="tpl-seo-card" href="/studio?template=${t.id}"><span class="tpl-seo-preview">${tplPreview(t)}</span><span class="tpl-seo-card-foot"><strong>${esc(t.name)}</strong><em>Customize free →</em></span></a>`).join('')}</div></section>
      <section class="tpl-seo-how"><h2>How the ${esc(g.name.toLowerCase())} works</h2><ol>${g.howTo.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></section>
      <section class="gen-usecases"><h2>Made for</h2><div class="gen-usecase-chips">${g.useCases.map((u) => `<span>${esc(u)}</span>`).join('')}</div></section>
      ${renderGuideHtml(guide, 'tpl-seo-guide')}
      <section class="tpl-seo-faq"><h2>Frequently asked questions</h2>${g.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</section>
      <section class="tpl-seo-more"><h2>More free generators</h2><div class="tpl-seo-more-links">${GENERATORS.filter((x) => x.slug !== g.slug).map((x) => `<a href="/${x.slug}">${esc(x.name)}</a>`).join('')}</div></section>
    </div>`;
  writePage(path, renderPage({ title: g.title, description: g.description, path, ld, body }));
  count++;
}

// ---- Rich static pages (About, Contact, Privacy, Terms, DMCA, Licenses, Blog index, etc.) ----
const RICH_PAGES = [
  {
    slug:'about', title:about.title,description:about.description,
    schema:about.aboutGraph,
    body:`<article><h1>About PikFinder</h1><p>${esc(about.story)}</p>
      <h2>Sunny Kumar Singh, founder and developer</h2><p>${esc(about.bio)}</p><p>${esc(about.approach)}</p>
      <a href="${about.portfolio}">View Sunny's portfolio</a>
      <h2>Inside PikFinder</h2>${about.products.map(([href,name,text])=>`<h3><a href="${href}">${esc(name)}</a></h3><p>${esc(text)}</p>`).join('')}
      <a href="/pricing">Compare plans</a> <a href="/contact?topic=zoho-pilot">Discuss a Zoho workflow</a></article>`,
  },
  {
    slug: 'contact',
    title: 'Contact PikFinder | Support, Feedback & Partnerships',
    description: 'Get in touch with the PikFinder team for support, bug reports, copyright questions, feedback, and partnerships.',
    body: `
      <header class="page-header">
        <h1>Contact Us</h1>
        <p>Report a bug, leave a review, ask a licensing question, or suggest a new tool—we read every message.</p>
      </header>
      <div class="legal-container">
        <h2>Direct Support</h2>
        <p>You can send messages directly using the interactive form on this page or email our team at <a href="mailto:support@pikfinder.com">support@pikfinder.com</a>. We typically respond within 24–48 hours on business days.</p>
        <h2>Common Topics</h2>
        <ul>
          <li><strong>Bug Reports &amp; Tool Requests:</strong> Let us know which browser you are using and which image or PDF tool you were working with.</li>
          <li><strong>Copyright &amp; DMCA Inquiries:</strong> Please review our <a href="/dmca">DMCA &amp; Copyright Policy</a> and include the exact page URL.</li>
          <li><strong>Licensing Questions:</strong> Visit our <a href="/licenses">License Center</a> or <a href="/privacy">Privacy Policy</a> for immediate answers.</li>
        </ul>
      </div>`,
  },
  {
    slug: 'privacy',
    title: 'Privacy Policy | PikFinder',
    description: 'How PikFinder handles your data, cookies, Google Analytics, and Google AdSense advertising compliance.',
    body: `
      <header class="page-header">
        <h1>Privacy Policy</h1>
        <p>How PikFinder handles your data. In short: we collect the minimum, process local edits in your browser, and never sell your personal data.</p>
      </header>
      <div class="legal-container">
        <p class="legal-updated">Last updated 1 January 2027</p>
        <h2>1. Information we collect</h2>
        <ul>
          <li><strong>Account information:</strong> Your name, email address, and optional avatar when you sign up or edit your profile.</li>
          <li><strong>Activity you create:</strong> Saved favorites, collections, and search/download history stored in your account.</li>
          <li><strong>Contact messages:</strong> Information submitted through the contact form (name, email, category, message).</li>
          <li><strong>Local browser preferences:</strong> Your theme choice (light/dark/system) stored in browser localStorage.</li>
        </ul>
        <h2>2. How PikFinder uses information</h2>
        <p>Sunny Kumar Singh operates PikFinder. We use account and activity data to provide your workspace, respond to support requests, process purchases and protect the service. We do not sell personal data. Optional measurement is explained below.</p>
        <h2>3. Storage and sharing</h2>
        <p>Firebase provides sign-in and data storage. Contact messages may be delivered by email or stored in a private spreadsheet. Public PikCircle posts, usernames and profile details can be seen and copied by others. Do not publish confidential records.</p>
        <p>Local editing and online services work differently. A file opened for local editing stays in the browser during that operation. Cloud features, AI requests, public links and integrations can send the content or identifiers needed to complete your request to service providers.</p>
        <p>Image to Link stores a compressed image in Firestore with your account ID and link details until you delete it or it is removed. Anyone with the URL can access the image. Deletion cannot remove copies others have saved.</p>
        <h2>4. Service providers</h2>
        <p>Cloudflare and Vercel handle hosting and API requests. Media searches can pass search terms to providers such as Unsplash, Pexels, Pixabay and Openverse. Google provides Firebase, fonts and optional measurement. AI features may send prompts to Google Gemini. Zoho integrations access authorised records and Razorpay processes checkout. External services may receive technical information such as your IP address and browser type.</p>
        <h3>Optional Creator AI</h3>
        <p>In PikVideo, generating a script sends your brief to OpenAI. Generating captions sends audio from the selected clip to OpenAI. Local edits and draft saves stay in your browser. When you choose Generate in Creator AI, PikFinder sends a reduced copy of the image and any brief you enter, or the extracted text in the editor, to OpenAI. The request asks OpenAI not to store the response. The provider may retain data under its own policies. Avoid sending sensitive information. We keep daily account usage counts to enforce limits. Local batch exports and colour downloads do not require this service.</p>
        <h3>PikCircle badge reviews</h3>
        <p>If you apply for a creator badge, we check email verification status, profile details, your portfolio link and approved posts. We record the request, review decision and any reviewer feedback. A paid plan is not required.</p>
        <h2>5. Cookies and advertising choices</h2>
        <p>Essential storage supports sign-in, preferences, saved work and your privacy choices. Optional Google measurement is off by default. You can reject optional services and still use free tools. We store your choice in this browser for up to 180 days when storage is available.</p>
        <ul>
          <li>Google Analytics can use cookies, device identifiers, page views and purchase events to measure usage after you opt in.</li>
          <li>When configured and allowed, Google Ads can use click identifiers, cookies, order references, values and currency to measure which campaigns led to purchases. Our measurement tags keep ad personalisation disabled.</li>
          <li>With permission, Google AdSense may use cookies, IP addresses and device identifiers to deliver and measure ads on selected articles and the tools directory. Google and its partners may use prior browsing activity to personalise ads. You can refuse this separately from Analytics or change your choice in Cookie settings.</li>
        </ul>
        <p>Use Cookie settings in the footer to change your choice for future visits. Clearing site data removes the saved preference. Learn <a href="https://policies.google.com/technologies/partner-sites">how Google uses partner site data</a> or open <a href="https://myadcenter.google.com/">My Ad Center</a>.</p>
        <h2>6. Your Rights &amp; Data Deletion</h2>
        <p>You may review or update your account profile anytime, opt out of personalized cookies, or request complete deletion of your account and associated data via our <a href="/contact">Contact page</a> or by emailing <a href="mailto:support@pikfinder.com">support@pikfinder.com</a>.</p>
        <h2>7. Children’s Privacy</h2>
        <p>PikFinder is not directed to children under 13, and we do not knowingly collect personal information from children.</p>
        <h2>8. Contact &amp; Related Policies</h2>
        <p>Read our <a href="/terms">Terms of Service</a>, <a href="/dmca">DMCA Policy</a>, and <a href="/licenses">License Center</a>, or reach out via <a href="/contact">Contact Us</a>.</p>
      </div>`,
  },
  {
    slug: 'terms',
    title: 'Terms of Service | PikFinder',
    description: 'Terms of Service and usage guidelines for using PikFinder media search, free browser tools, and Creator Studio.',
    body: `
      <header class="page-header">
        <h1>Terms of Service</h1>
        <p>The rules and guidelines for using PikFinder. Please read them carefully.</p>
      </header>
      <div class="legal-container">
        <p class="legal-updated">Last updated 27 December 2026</p>
        <h2>1. Acceptance of Terms</h2>
        <p>By accessing or using PikFinder ("the Service"), you agree to be bound by these Terms of Service. If you do not agree, please discontinue use of the Service.</p>
        <h2>2. What PikFinder Provides</h2>
        <p>PikFinder aggregates free stock media discovery from third-party providers (including Unsplash, Pexels, Pixabay, Openverse, Wikimedia Commons, and Iconify) and provides browser-based image/PDF tools and Creator Studio. We do not own third-party stock media; each item carries its own license supplied by the original provider. Review the applicable terms in our <a href="/licenses">License Center</a> before publishing assets.</p>
        <h2 id="billing">Paid access and billing support</h2>
        <p>PikFinder is operated by Sunny Kumar Singh. Basic media search and selected browser tools are free. Creator Pro is an optional one-time Razorpay payment for 31 or 365 days of ad-free access. It does not renew automatically. Check the amount, currency and access period on the <a href="/pricing">pricing page</a> and at checkout before paying. A Zoho quote request does not start a paid plan.</p>
        <p>For a duplicate payment, missing access or a refund request, <a href="/contact">contact support</a> with the order reference, payment date and issue. Do not send card details, passwords or one-time codes. Submitting a request does not guarantee a refund. Applicable consumer rights remain unaffected.</p>
        <h2>3. Accounts &amp; Acceptable Use</h2>
        <p>You must be at least 13 years old to create an account and are responsible for keeping login credentials secure. You agree not to disrupt the Service, scrape endpoints abusively, or use design tools to create unlawful or infringing material.</p>
        <h2>4. Intellectual Property &amp; Disclaimers</h2>
        <p>The PikFinder brand, interface, and original browser tools belong to PikFinder. Third-party media is provided "as is" without warranty; you are responsible for verifying commercial, trademark, model-release, and attribution compliance for your intended use.</p>
        <h2>5. Contact &amp; Related Policies</h2>
        <p>Questions about these Terms? Visit <a href="/contact">Contact Us</a>, or review our <a href="/privacy">Privacy Policy</a> and <a href="/dmca">DMCA Policy</a>.</p>
      </div>`,
  },
  {
    slug: 'dmca',
    title: 'DMCA & Copyright Policy | PikFinder',
    description: 'How to submit a DMCA copyright takedown notice or counter-notice for content on PikFinder.',
    body: `
      <header class="page-header">
        <h1>DMCA &amp; Copyright Policy</h1>
        <p>How to report copyright concerns and how PikFinder responds promptly to takedown requests.</p>
      </header>
      <div class="legal-container">
        <p class="legal-updated">Last updated: July 2026</p>
        <h2>Our Role</h2>
        <p>PikFinder surfaces media from third-party providers (Unsplash, Pexels, Pixabay, Openverse, Wikimedia Commons, and Iconify) and links back to original sources. For externally hosted stock media, please also contact the originating provider directly. For content hosted or controlled by PikFinder (such as community uploads), the DMCA procedure below applies.</p>
        <h2>Filing a Copyright Complaint</h2>
        <p>Send a written notice to our designated agent at <a href="mailto:support@pikfinder.com">support@pikfinder.com</a> containing: your signature, identification of the copyrighted work, the exact PikFinder URL, your contact details, a good-faith belief statement, and a statement under penalty of perjury that your notice is accurate and authorized.</p>
        <h2>Counter-Notice &amp; Repeat Infringers</h2>
        <p>If content was removed by mistake, submit a written counter-notice to <a href="mailto:support@pikfinder.com">support@pikfinder.com</a>. We respond expeditiously to valid notices and may suspend accounts of repeat infringers. See also our <a href="/terms">Terms of Service</a>, <a href="/privacy">Privacy Policy</a>, and <a href="/licenses">License Center</a>.</p>
      </div>`,
  },
  {
    slug: 'licenses',
    title: 'License Center — Understand Every Image & Video License | PikFinder',
    description: 'Plain-language guide to Public Domain, CC0, CC BY, CC BY-SA, CC BY-NC, Unsplash, Pexels, Pixabay, and Openverse licenses.',
    body: `
      <header class="page-header">
        <h1>License Center</h1>
        <p>Understand what you can and cannot do with free stock photos, videos, and icons from each provider before publishing.</p>
      </header>
      <div class="legal-container">
        <h2>Common Stock Media Licenses Compared</h2>
        <ul>
          <li><strong>Public Domain &amp; CC0 1.0:</strong> Commercial use permitted, modification permitted, no attribution required. Always double-check for identifiable faces or brand trademarks in paid ads.</li>
          <li><strong>CC BY 4.0:</strong> Commercial use and edits permitted as long as you credit the creator, link the source, and note the license.</li>
          <li><strong>CC BY-SA 4.0:</strong> Commercial use permitted with attribution, provided derivative works are shared under the same CC BY-SA license.</li>
          <li><strong>CC BY-NC 4.0:</strong> Strictly non-commercial use only with attribution—not permitted on monetized websites, ads, or client projects.</li>
          <li><strong>Unsplash, Pexels &amp; Pixabay Licenses:</strong> Free commercial and personal use with modification allowed and no mandatory credit, though selling unaltered photos or implying endorsement is prohibited.</li>
        </ul>
        <p>Read our in-depth guide on <a href="/blog/how-to-use-free-stock-photos-commercially">how to use free stock photos commercially</a> or review <a href="/terms">Terms of Service</a> and <a href="/dmca">DMCA Policy</a>.</p>
      </div>`,
  },
  {
    slug: 'license',
    title: 'Content License Agreement | PikFinder',
    description: 'PikFinder Content License Agreement covering permitted uses, attribution requirements, and browser tool output rights.',
    body: `
      <header class="page-header">
        <h1>License Details</h1>
        <p>What you can and cannot do with images discovered on PikFinder and files created in our browser tools.</p>
      </header>
      <div class="legal-container">
        <h2>Third-Party Media &amp; Browser Tools</h2>
        <p>Stock photos and videos surfaced via search carry their originating provider's license (Public Domain, CC0, CC BY, CC BY-SA, CC BY-NC, Unsplash, Pexels, or Pixabay). Always check the license badge on each item. Everything you process in PikFinder's free browser tools stays on your device and belongs entirely to you.</p>
        <p>See our full <a href="/licenses">License Center</a>, <a href="/terms">Terms of Service</a>, and <a href="/privacy">Privacy Policy</a>.</p>
      </div>`,
  },
  {
    slug: 'legal',
    title: 'Legal & Licensing Information | PikFinder',
    description: 'Transparency, stock licensing rules, Terms of Service, Privacy Policy, and DMCA information for PikFinder.',
    body: `
      <header class="page-header">
        <h1>Legal &amp; Licensing</h1>
        <p>Transparency and clarity around stock media licensing, user privacy, and copyright compliance.</p>
      </header>
      <div class="legal-container">
        <h2>Core Legal Documents</h2>
        <ul>
          <li><a href="/privacy">Privacy Policy</a> — data handling, cookies, Google Analytics, and Google AdSense disclosures.</li>
          <li><a href="/terms">Terms of Service</a> — rules for using PikFinder search, Studio, and tools.</li>
          <li><a href="/licenses">License Center</a> — commercial use, attribution, and Creative Commons guide.</li>
          <li><a href="/dmca">DMCA &amp; Copyright Policy</a> — copyright takedown and counter-notice procedures.</li>
        </ul>
      </div>`,
  },
  {
    slug: 'blog',
    title: 'Blog: Guides & Tutorials for Creators | PikFinder',
    description: 'Practical guides on free stock media, commercial licensing, image formats, color palettes, and graphic design from the PikFinder team.',
    body: `
      <header class="page-header">
        <span class="section-eyebrow">The PikFinder Blog</span>
        <h1>Guides for creators</h1>
        <p>Clear, practical tutorials on using free stock photos commercially, understanding Creative Commons licenses, choosing color palettes, optimizing web images, and designing graphics in your browser.</p>
      </header>
      <div class="blog-grid">
        ${blogPosts.map((p) => `
          <a href="/blog/${p.slug}" class="blog-card">
            <div class="blog-card-body">
              ${p.tags[0] ? `<span class="blog-card-tag">${esc(p.tags[0])}</span>` : ''}
              <h2>${esc(p.title)}</h2>
              <p>${esc(p.description)}</p>
              <div class="blog-card-meta"><span>${esc(p.publishedAt)}</span> · <span>${p.readingMinutes} min read</span></div>
            </div>
          </a>`).join('\n')}
      </div>`,
  },
  { slug: 'business-automation', title: 'Document Automation for Zoho: Certificates & Invoices | PikFinder', description: 'Design a certificate, invoice, letter or ID card once, then auto-generate a personalised copy for every customer from Zoho CRM & Creator or a spreadsheet in one click.', body: `<header class="page-header"><h1>Turn your data into finished documents</h1><p>Design once, then generate personalized certificates, invoices, letters, and ID cards for every record from Zoho CRM, Creator, or a spreadsheet. Export crisp PDF or PNG files in one click.</p></header><div class="legal-container"><p>Browse our <a href="/templates">Templates</a> or launch the <a href="/business">Document Generator</a> to connect data fields and export bulk PDFs.</p></div>` },
  { slug: 'pikfinder-for-zoho', title: 'PikFinder for Zoho — Turn a Zoho Deal Into a Branded Quote', description: 'Walk through the Deal to Branded Quote PDF demo for Zoho teams and request a paid pilot built with Zoho Writer.', body: `<header class="page-header"><h1>Turn a Zoho deal into a branded quote.</h1><p>Preview a sample Deal to Quote Preview to Save to CRM flow using dummy data, then request a paid pilot via our contact form.</p><p><a href="/contact?topic=zoho-pilot" class="btn-primary">Request a paid pilot</a></p></header>` },
  { slug: 'business/help', title: 'Document Generator Help & Guide | PikFinder', description: 'How to generate certificates, invoices, cards and banners in PikFinder - fill templates by hand or auto-fill and bulk-generate from Zoho CRM and Creator.', body: `<header class="page-header"><h1>Document Generator Help &amp; Guide</h1><p>Turn your business data into finished certificates, invoices, business cards, and banners in seconds—fill manually or bulk-generate from Zoho CRM and Creator.</p></header><div class="legal-container"><h2>Quick Start</h2><ol><li>Pick a certificate, invoice, business card, or flyer template inside the <a href="/business">Document Generator</a>.</li><li>Fill the template fields by hand or map columns from a Zoho module or CSV spreadsheet.</li><li>Export crisp PNG, SVG, or print-ready PDF files with zero watermarks.</li></ol><p>Need help? Visit <a href="/contact">Contact Support</a> or browse <a href="/templates">all templates</a>.</p></div>` },
  { slug: 'search', noindex: true, title: 'Search Free Images, Videos & Icons | PikFinder', description: 'Search millions of free, copyright-safe images, videos, and icons across Unsplash, Pexels, Pixabay, Openverse, Wikimedia Commons, and Iconify with clear licensing.', body: `<header class="page-header"><h1>Search free stock media</h1><p>Search photos, videos, and SVG icons across trusted open-license libraries with clear attribution and license details.</p><form action="/search" method="GET" style="margin-top:20px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><input type="search" name="q" placeholder="Search photos, videos, icons…" aria-label="Search media" style="padding:10px 14px;border:1px solid #d4d4d8;border-radius:8px;min-width:260px"/><button type="submit" class="btn-primary">Search</button></form></header>` },
  { slug: 'studio', title: 'Creator Studio: Free Online Graphic & Photo Editor | PikFinder', description: 'Design social graphics, edit photos, customize templates, and export PNG, SVG, or PDF right in your browser without watermarks.', body: `<header class="page-header"><h1>PikFinder Creator Studio</h1><p>Design graphics, customize templates, edit photos, and export crisp PNG, SVG, or PDF directly in your browser with zero watermarks.</p></header>` },
  { slug: 'community', title: 'PikCircle | Design Feedback and Creative Community', description: 'Explore creative work, design breakdowns, and shared resources from the PikFinder community.', body: `<header class="page-header"><h1>PikCircle Community</h1><p>Explore design breakdowns, templates, and photography shared by creators.</p></header>` },
  { slug: 'community/explore', title: 'Explore Community Posts | PikFinder', description: 'Discover trending community uploads, UI concepts, and shared creative resources.', body: `<header class="page-header"><h1>Explore PikCircle</h1><p>Discover creative posts, templates, and photography from contributors.</p></header>` },
  { slug: 'community/saved', noindex: true, title: 'Saved Community Posts | PikFinder', description: 'View posts you saved on PikCircle.', body: `<header class="page-header"><h1>Saved Posts</h1><p>Sign in to view your bookmarked PikCircle community posts.</p></header>` },
  { slug: 'community/create', noindex: true, title: 'Share a Post on PikCircle | PikFinder', description: 'Publish artwork, photography, or design resources on PikCircle.', body: `<header class="page-header"><h1>Create a Community Post</h1><p>Sign in to publish work, add tags, and share resources with PikCircle.</p></header>` },
  { slug: 'community/notifications', noindex: true, title: 'Community Notifications | PikFinder', description: 'Activity and comment notifications on PikCircle.', body: `<header class="page-header"><h1>Notifications</h1><p>Sign in to view likes, replies, and follower updates.</p></header>` },
  { slug: 'favorites', noindex: true, title: 'Your Favorites | PikFinder', description: 'Saved stock images, videos, and icons in your PikFinder account.', body: `<header class="page-header"><h1>Your Favorites</h1><p>Sign in to access your saved media across devices.</p></header>` },
  { slug: 'settings', noindex: true, title: 'Account Settings | PikFinder', description: 'Manage theme, language, and profile preferences.', body: `<header class="page-header"><h1>Account Settings</h1><p>Manage appearance, preferences, and account details.</p></header>` },
  { slug: 'profile', noindex: true, title: 'Your Profile | PikFinder', description: 'Update your PikFinder display name and avatar.', body: `<header class="page-header"><h1>Your Profile</h1><p>Sign in to manage your PikFinder profile.</p></header>` },
  { slug: 'dashboard', noindex: true, title: 'Workspace Dashboard | PikFinder', description: 'Your PikFinder workspace, saved searches, downloads, and Studio shortcuts.', body: `<header class="page-header"><h1>PikFinder Workspace</h1><p>Sign in to view saved searches, collections, and download history.</p></header>` },
  { slug: 'dashboard/search', noindex: true, title: 'Workspace Search | PikFinder', description: 'Search stock media inside your PikFinder workspace.', body: `<header class="page-header"><h1>Workspace Search</h1><p>Search stock photos, videos, and icons inside your workspace.</p></header>` },
  { slug: 'analytics', noindex: true, title: 'Analytics | PikFinder', description: 'Internal PikFinder analytics view.', body: `<header class="page-header"><h1>Analytics</h1><p>Internal summary available to signed-in workspace administrators.</p></header>` },
  { slug: 'qr-codes', noindex: true, title: 'My QR Codes | PikFinder', description: 'Create, edit destinations, pause, and download dynamic QR codes in PikFinder.', body: `<header class="page-header"><h1>My QR Codes</h1><p>Sign in to manage dynamic PikFinder QR codes and edit destinations without reprinting.</p></header>` },
  { slug: 'status', title: 'API & Provider Status | PikFinder', description: 'Live health status of the PikFinder search API and media providers.', body: `<header class="page-header"><h1>API Status</h1><p>Live status of PikFinder search endpoints and upstream media sources.</p></header>` },
  { slug: 'tools/gradient-generator', title: 'Gradient Generator — Free CSS Linear & Radial Gradients | PikFinder', description: 'Create smooth CSS and SVG gradients online free with angle and color-stop controls.', body: `<header class="page-header"><h1>Gradient Generator</h1><p>Create linear, radial, and conic CSS gradients and export clean CSS or SVG in one click.</p></header>` },
  { slug: 'pdf-editor', title: 'Free Online PDF Editor: Edit, Annotate & Export | PikFinder', description: 'Edit PDFs free in your browser: add text and images, annotate, fill forms, rotate pages, and export a clean PDF or PNG. No signup, files stay on your device.', body: `<header class="page-header"><h1>Free online PDF editor</h1><p>Add text, images, signatures, and annotations to any PDF, fill forms, and export directly in your browser with zero watermarks and complete file privacy.</p></header><div class="legal-container"><p>Need to compress or convert PDFs too? Try <a href="/tools/compress-pdf">Compress PDF</a>, <a href="/tools/pdf-to-jpg">PDF to JPG</a>, and <a href="/tools/image-to-pdf">Image to PDF</a>.</p></div>` },
  { slug: 'business', title: 'Document Generator: Create Documents from Your Data | PikFinder', description: 'Pick a template, add your details, and export a finished certificate, invoice or card in seconds, or connect Zoho to auto-fill from your records.', body: `<header class="page-header"><h1>Document Generator</h1><p>Pick a template, map your columns or CRM fields, and generate finished certificates, invoices, or ID cards in seconds.</p></header>` },
  { slug: 'collections', title: 'Curated Collections: Free Media Sets for Every Project | PikFinder', description: 'Hand-picked, ready-to-use collections of free stock photos and assets for websites, presentations, social media and marketing.', body: `<header class="page-header"><h1>Curated collections</h1><p>Hand-picked, ready-to-use stock media sets organized for websites, pitch decks, and marketing campaigns.</p></header>` },
  { slug: 'backgrounds', title: 'Free Background Generator: Gradients, Patterns & Mesh | PikFinder', description: 'Create beautiful backgrounds free: gradients, mesh, patterns and solid colors. Export in HD for websites, slides and social posts.', body: `<header class="page-header"><h1>Free background generator</h1><p>Generate smooth gradients, mesh textures, and geometric patterns in HD for websites, slides, and thumbnails with no signup needed.</p></header>` },
  { slug: 'gradient', title: 'Free Gradient Generator: CSS & Image Export | PikFinder', description: 'Build smooth CSS gradients and export them as CSS code or high-resolution images for free.', body: `<header class="page-header"><h1>Free gradient generator</h1><p>Design smooth CSS and SVG gradients and export high-resolution PNG or production CSS code for free.</p></header>` },
  { slug: 'products', noindex: true, title: 'Products: Studio, Document Generator, PDF Editor & Tools | PikFinder', description: 'Everything PikFinder offers: free multi-source media search, Creator Studio, Document Generator, PDF editor and dozens of free image tools in one place.', body: `<header class="page-header"><h1>Everything in one creator platform</h1><p>Free media search, Creator Studio, Document Generator, PDF editor, and 50+ browser-based image tools—all free for creators.</p></header>` },
  { slug: 'help', title: 'Help Center | PikFinder', description: 'Guides and answers for using PikFinder: search, Studio, Document Generator, PDF editor and free tools.', body: `<header class="page-header"><h1>Help Center</h1><p>Answers and practical guides for getting the most out of PikFinder media search, Creator Studio, templates, and browser tools.</p></header><div class="legal-container"><p>Check our <a href="/blog">Blog Tutorials</a>, <a href="/licenses">License Center</a>, or <a href="/contact">Contact Support</a>.</p></div>` },
  { slug: 'mcp', title: 'Model Context Protocol (MCP) Server | PikFinder', description: 'Connect Claude Desktop, Cursor, Antigravity and AI agents to 100M+ royalty-free stock assets via official Model Context Protocol.', body: `<header class="page-header"><h1>PikFinder Model Context Protocol (MCP)</h1><p>Connect royalty-free creative assets directly to AI coding assistants and agents.</p></header>` },
  { slug: 'plugins', title: 'Plugins & Integrations Directory | PikFinder', description: 'Download and install PikFinder plugins for Figma, Google Docs, Chrome, Zoho CRM and AI desktop tools.', body: `<header class="page-header"><h1>Plugins &amp; Integrations Directory</h1><p>Access stock assets directly inside Figma, Chrome, and Zoho CRM.</p></header><article id="pik-ai"><h2>Pik.ai</h2><p>In development. This Figma plugin is not available to install yet.</p></article>` },
  { slug: 'developers', title: 'Developer REST API & Interactive Explorer | PikFinder', description: 'Search royalty-free stock imagery, retrieve image metadata and citations, and generate creative QR assets with PikFinder REST API.', body: `<header class="page-header"><h1>PikFinder Developer REST API</h1><p>REST API endpoints for multi-provider media discovery, attribution, and creative automation.</p></header>` },
];

for (const p of RICH_PAGES) {
  const path = `/${p.slug}`;
  const info = {
    studio:['PikFinder Studio','DesignApplication','Start with a social post or a custom canvas. Add a photo, adjust the crop, and export a PNG, JPG or WebP file.','/templates','Browse design templates'],
    'pdf-editor':['PikFinder PDF Editor','BusinessApplication','Open a PDF to add text, highlight a passage, fill out fields or sign a page. Download a copy before closing the editor.','/tools','Explore image and PDF tools'],
    community:['PikCircle','SocialNetworkingApplication','Find a creator by name or @username. Share a project, ask for feedback and follow designers whose work you want to see.','/community/explore','Explore PikCircle'],
    'community/explore':['PikCircle Explore','','Discover recent projects, design topics and public creator profiles.','/community','Join the discussion']
  }[p.slug];
  let schema=p.schema;
  if(info){
    const brand = brands[path];
    if (brand) p.title = brand.title;
    const [name,category,description,href,label]=brand?[brand.name,info[1],brand.description,...info.slice(3)]:info;
    p.description=description;
    p.body='<article><h1>'+esc(name)+'</h1><p>'+esc(description)+'</p><a href="'+href+'">'+label+'</a></article>';
    schema={'@context':'https://schema.org','@type':category?'WebApplication':'CollectionPage',name,description,url:brand?.url || SITE_URL+path,
      publisher:{'@id':SITE_URL+'/#organization'},...(category?{applicationCategory:category,operatingSystem:'Web'}:{})};
  }
  const ld=schema?'<script id="seo-jsonld" type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>':'';
  writePage(path, renderPage({ title: p.title, description: p.description, path, body: p.body, ld, noindex: !!p.noindex }));
  count++;
}

// Genuine HTTP 404 static error document for Vercel / static hosts
{
  const body404 = `
    <section class="notfound">
      <div class="nf-code">404</div>
      <h1>This page took a wrong turn</h1>
      <p>The link may be broken, or the page may have moved. Search free stock media or jump back to the homepage.</p>
      <form class="nf-search" action="/search" method="GET">
        <input name="q" placeholder="Search free photos, videos, templates…" aria-label="Search PikFinder" />
        <button type="submit" class="btn-primary">Search</button>
      </form>
      <div class="nf-actions">
        <a href="/" class="btn-primary">Go to homepage</a>
        <a href="/tools" class="btn-outline">Free tools</a>
        <a href="/templates" class="btn-outline">Browse templates</a>
      </div>
    </section>`;
  const html404 = renderPage({
    title: 'Page not found (404) - PikFinder',
    description: 'That page does not exist or has moved.',
    path: '/404',
    body: body404,
    noindex: true,
  });
  writeFileSync(join(DIST, '404.html'), html404);
  count++;
}

// ---- Blog posts: prerender each Markdown post to real HTML for indexing ----
for (const post of blogPosts) {
  const path = `/blog/${post.slug}`;
  const url = `${SITE_URL}${path}`;
  const title = `${post.title} | PikFinder`;
  const description = post.description;
  const ld = `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description,
    image: post.coverImage || undefined,
    author: { '@type': 'Organization', name: post.author || 'PikFinder' },
    publisher: { '@type': 'Organization', name: 'PikFinder' },
    datePublished: post.publishedAt || undefined,
    dateModified: post.updatedAt || post.publishedAt || undefined,
    mainEntityOfPage: url,
  })}</script>`;
  const cover = post.coverImage ? `<div class="blog-article-cover"><img src="${esc(post.coverImage)}" alt="${esc(post.title)}"></div>` : '';
  const bodyHtml = `
    <article class="blog-article">
      <div class="blog-article-head">
        <a class="blog-back" href="/blog">All articles</a>
        <h1>${esc(post.title)}</h1>
        <p class="blog-article-lead">${esc(description)}</p>
      </div>
      ${cover}
      <div class="blog-body">${mdToHtml(post.body)}</div>
    </article>`;
  writePage(path, renderPage({ title, description, path, ld, body: bodyHtml }));
  count++;
}

// ---- Homepage (/): write full static SEO-rich HTML into dist/index.html ----
{
  const featuredTools = [
    { name: 'Image to Link', desc: 'Create a public image URL from JPG, PNG or WebP and share it on WhatsApp or by email.', href: '/tools/image-to-link' },
    { name: 'Background Remover', desc: 'Instant AI background removal directly in your browser. 100% private with zero file uploads.', href: '/tools/background-remover' },
    { name: 'Image Compressor', desc: 'Compress JPG, PNG, and WebP images to exact target KB sizes without noticeable loss.', href: '/tools/compress-image' },
    { name: 'Image Upscaler', desc: 'Super-resolve low-resolution photos and illustrations up to 4x sharpness locally.', href: '/tools/image-upscaler' },
    { name: 'PDF Editor & Signer', desc: 'Edit text, replace images, fill forms, and annotate PDF documents directly in your browser.', href: '/pdf-editor' },
  ];
  const recentPosts = blogPosts.slice(0, 12);

  const homeBody = `
    <header class="hero">
      <div class="hero-content">
        <h1>Find your shot. Make it fit.</h1>
        <p class="hero-subtitle">Search free stock photos, videos, and icons with clear licenses—then remove backgrounds, compress files, and customize templates in your browser.</p>
        <form class="hero-search-form" action="/search" method="GET">
          <input type="search" name="q" placeholder="Search photos, videos, or icons…" aria-label="Search stock media" />
          <button type="submit" class="btn-primary">Search</button>
        </form>
        <a href="/tools" class="hero-secondary-link">Browse ${TOOLS.length}+ Free Tools</a>
      </div>
    </header>

    <section class="home-demos" aria-label="Product demonstrations">
      <div class="demo-row">
        <h2>Background Remover</h2>
        <p>Isolate subjects directly in your browser using local WebAssembly—no server uploads or watermarks.</p>
        <a href="/tools/background-remover" class="btn-outline">Open Background Remover</a>
      </div>
      <div class="demo-row">
        <h2>Image Compressor</h2>
        <p>Compress JPG, PNG, and WebP photos cleanly to exact KB targets for web performance and upload forms.</p>
        <a href="/tools/compress-image" class="btn-outline">Open Image Compressor</a>
      </div>
      <div class="demo-row">
        <h2>Editable Templates &amp; Studio</h2>
        <p>Start from certificates, invoices, business cards, and social layouts and export clean PDF or PNG files.</p>
        <a href="/templates" class="btn-outline">Browse Templates</a>
      </div>
      <div class="demo-row">
        <h2>Static &amp; Dynamic QR Codes</h2>
        <p>A static code is fixed; a dynamic code can point somewhere new without reprinting it.</p>
        <a href="/tools/qr-code-generator" class="btn-primary">Create a QR code</a>
      </div>
      <div class="demo-row">
        <h2>For Zoho teams</h2>
        <p>Turn a Zoho deal into a branded quote. Explore the interactive deal-to-PDF pilot walkthrough.</p>
        <a href="/pikfinder-for-zoho" class="btn-outline">Explore PikFinder for Zoho</a>
      </div>
    </section>

    <section class="home-generators" aria-label="Free generators and makers">
      <div class="section-header">
        <h2>Free Generators &amp; Makers</h2>
        <p>Create certificates, invoices, flyers, resumes, and ID cards—free with no signup required.</p>
      </div>
      <div class="home-gen-grid">
        ${GENERATORS.map((g) => `<a href="/${g.slug}" class="home-gen-chip">${esc(g.name)}</a>`).join('')}
        <a href="/templates" class="home-gen-chip home-gen-all">Browse all templates</a>
      </div>
    </section>

    <section class="home-features-section" aria-label="Creator Guides & Licensing Resources">
      <div class="section-header">
        <h2>Creator Guides &amp; Licensing</h2>
        <p>Practical guides on commercial stock usage, Creative Commons licenses, color palettes, and image optimization.</p>
      </div>
      <div class="home-gen-grid">
        ${recentPosts.map((p) => `<a href="/blog/${p.slug}" class="home-gen-chip">${esc(p.title)}</a>`).join('')}
        <a href="/blog" class="home-gen-chip home-gen-all">Read all ${blogPosts.length} articles</a>
      </div>
    </section>`;

  writePage('/', renderPage({
    title: 'Pik Finder: Free Stock Photos, Creator Tools & Online Design Studio',
    description: 'Search millions of free stock photos, videos, and icons with clear licenses, edit images directly in your browser, create color palettes, and design graphics with Pik Finder Studio.',
    path: '/',
    replaceHead: false,
    body: homeBody,
  }));
  count++;
}

// ---- Sitemap ----
{
  const templateUrls = [
    { loc: '/templates', priority: '0.9', changefreq: 'weekly' },
    ...TEMPLATE_SEO.map((c) => ({ loc: `/templates/${c.slug}`, priority: '0.8', changefreq: 'weekly' })),
    ...GENERATORS.map((g) => ({ loc: `/${g.slug}`, priority: '0.9', changefreq: 'weekly' })),
  ];
  const staticUrls = [
    { loc: '/', priority: '1.0', changefreq: 'daily' },
    { loc: '/tools', priority: '0.9', changefreq: 'weekly' },
    { loc: '/business-automation', priority: '0.9', changefreq: 'weekly' },
    { loc: '/pikfinder-for-zoho', priority: '0.8', changefreq: 'weekly' },
    { loc: '/pdf-editor', priority: '0.9', changefreq: 'weekly' },
    { loc: '/business', priority: '0.8', changefreq: 'weekly' },
    { loc: '/business/help', priority: '0.6', changefreq: 'monthly' },
    { loc: '/help', priority: '0.7', changefreq: 'monthly' },
    { loc: '/blog', priority: '0.8', changefreq: 'weekly' },
    { loc: '/collections', priority: '0.8', changefreq: 'weekly' },
    ...Object.values(kits).map(k=>({loc:k.path,priority:'0.8',changefreq:'monthly'})),
    { loc:'/video-editor', priority:'0.9', changefreq:'monthly' },
    { loc: bio.path, priority:'0.9', changefreq:'monthly' },
    { loc: '/pricing', priority:'0.8', changefreq:'monthly' },
    { loc: '/community/explore', priority:'0.7', changefreq:'daily' },
    { loc: '/about', priority: '0.7', changefreq: 'monthly' },
    { loc: '/studio', priority: '0.8', changefreq: 'weekly' },
    { loc: '/community', priority: '0.7', changefreq: 'daily' },
    { loc: '/backgrounds', priority: '0.7', changefreq: 'weekly' },
    { loc: '/gradient', priority: '0.7', changefreq: 'monthly' },
    { loc: '/mcp', priority: '0.6', changefreq: 'monthly' },
    { loc: '/plugins', priority: '0.6', changefreq: 'monthly' },
    { loc: '/developers', priority: '0.6', changefreq: 'monthly' },
    { loc: '/contact', priority: '0.5', changefreq: 'monthly' },
    { loc: '/privacy', priority: '0.5', changefreq: 'monthly' },
    { loc: '/terms', priority: '0.5', changefreq: 'monthly' },
    { loc: '/dmca', priority: '0.4', changefreq: 'yearly' },
    { loc: '/licenses', priority: '0.5', changefreq: 'monthly' },
    { loc: '/license', priority: '0.4', changefreq: 'yearly' },
    { loc: '/legal', priority: '0.3', changefreq: 'yearly' },
  ];
  const toolUrls = TOOLS.filter((t) => t.engine !== 'external').map((t) => ({
    loc: `/tools/${t.slug}`,
    priority: '0.8',
    changefreq: 'monthly',
  }));
  const blogUrls = blogPosts.map((p) => ({ loc: `/blog/${p.slug}`, priority: '0.7', changefreq: 'monthly' }));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...staticUrls, ...templateUrls, ...toolUrls, ...blogUrls]
  .filter(u => !brands[u.loc])
  .map(
    (u) =>
      `  <url><loc>${SITE_URL}${u.loc}</loc><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`
  )
  .join('\n')}
</urlset>
`;
  writeFileSync(join(DIST, 'sitemap.xml'), xml);
  // The build output is authoritative. Keep tracked source files unchanged.
}

console.log(`[prerender] Wrote ${count} prerendered pages (including /) + sitemap.xml (${TOOLS.length} tools, ${blogPosts.length} blog posts).`);
