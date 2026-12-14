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

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Shared semantic header & footer so every View Source page includes clear navigation and legal links.
function shellHeader() {
  return `
    <header class="navbar" role="banner">
      <div class="navbar-inner">
        <a href="/" class="navbar-brand" aria-label="PikFinder Homepage"><strong>PikFinder</strong></a>
        <nav class="navbar-nav" aria-label="Main Navigation">
          <a href="/" class="nav-link-item">Discover</a>
          <a href="/tools" class="nav-link-item">Free Tools</a>
          <a href="/templates" class="nav-link-item">Templates</a>
          <a href="/studio" class="nav-link-item">Studio</a>
          <a href="/business-automation" class="nav-link-item">Documents</a>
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
            <a href="/">Discover</a>
            <a href="/community">PikCircle Community</a>
            <a href="/collections">Collections</a>
            <a href="/studio">Creator Studio</a>
            <a href="/business-automation">Document Generator</a>
            <a href="/pdf-editor">PDF Editor</a>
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
  const url = `${SITE_URL}${path === '/' ? '/' : path}`;
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:type" content="website">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
  ].join('\n    ');
}

function renderPage({ title, description, path, ld = '', body = '', replaceHead = true }) {
  let html = baseTemplate;
  if (replaceHead) {
    html = html.replace(/<title>[\s\S]*?<\/title>/, '');
    html = html.replace(/<meta\s+name="description"[^>]*>/g, '');
    html = html.replace(/<link\s+rel="canonical"[^>]*>/g, '');
    html = html.replace(/<meta\s+property="og:(title|description|url|type)"[^>]*>/g, '');
    html = html.replace(/<meta\s+name="twitter:(card|title|description)"[^>]*>/g, '');
    html = html.replace(
      '</head>',
      `    ${headTags({ title, description, path })}\n    ${ld}\n  </head>`
    );
  } else if (ld) {
    html = html.replace('</head>', `    ${ld}\n  </head>`);
  }
  if (body) {
    html = html.replace(
      /(<div id="root">)([\s\S]*?)(<\/div>)/,
      (_m, open, _inner, close) => `${open}${wrapLayout(body)}${close}`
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

// ---- Tools hub ----
{
  const path = '/tools';
  const title = `${TOOLS.length}+ Free Image & PDF Tools — No Signup | PikFinder`;
  const description =
    'Free browser-based tools: compress images to exact KB targets, resize, crop, convert formats (JPG, PNG, WebP, AVIF, HEIC), remove backgrounds, edit PDFs, extract text, and more. Your files never leave your device.';
  const body = `
    <div class="tool-page">
      <header class="tool-page-header"><h1>Free Creator Tools</h1><p>${esc(description)}</p></header>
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
        <h2>Why Creators Trust PikFinder’s Browser-Based Toolkit</h2>
        <p>Most online image utilities ask you to upload personal photos, ID documents, or confidential client artwork onto remote servers just to compress a JPEG, convert an iPhone HEIC shot, or strip GPS metadata. PikFinder takes a privacy-first approach: every compressor, resizer, format converter, OCR text scanner, QR generator, PDF utility, and AI background remover runs 100% locally inside your web browser using HTML5 Canvas and WebAssembly.</p>
        <p>Because files never leave your device, processing starts immediately with zero upload queues, zero bandwidth limits, and complete peace of mind for passports, signatures, invoices, and unreleased brand graphics. You never hit surprise export paywalls, forced account registrations, or corner watermarks.</p>
        <p>Need to meet strict upload requirements on exam portals, banking KYC systems, or CMS dashboards? Use our exact-target tools like Compress Image to 20KB, Compress Image to 50KB, Compress Image to 1MB, or Increase Image Size when forms enforce minimum byte rules. Preparing assets for faster websites and better Core Web Vitals? Convert heavy PNGs and JPGs into lightweight WebP or AVIF, extract brand colors with Palette Extractor, or design complete graphics inside Creator Studio.</p>
      </section>
    </div>`;
  writePage(path, renderPage({ title, description, path, body }));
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
    slug: 'about',
    title: 'About PikFinder: Free Media & In-Browser Design Toolkit',
    description: 'PikFinder is a creator platform for discovering, editing and organizing free media, built for web designers, marketers and content creators.',
    body: `
      <header class="page-header">
        <h1>Built for people who make things.</h1>
        <p>PikFinder started as a project to solve everyday creative friction: having a single place to find free licensed imagery, convert stubborn file formats, and generate quick design assets without sign-up walls or watermarks.</p>
      </header>
      <div class="legal-container">
        <h2>Our Mission</h2>
        <p>We believe design tooling should be accessible to everyone. Creators should not have to pay a monthly subscription just to resize an image, convert a HEIC file, or upload personal photos to a third-party server. We built ${TOOLS.length}+ fast tools that run client-side in your browser, paired with copyright-safe stock media search across Unsplash, Pexels, Pixabay, Openverse, Wikimedia Commons, and open-source Iconify icons.</p>
        <h2>What We Care About</h2>
        <ul>
          <li><strong>Creator-first:</strong> Built around the daily reality of web designers, marketers, educators, and small businesses.</li>
          <li><strong>Private by design:</strong> Our free image and PDF tools run 100% locally inside your browser so personal files never leave your device.</li>
          <li><strong>Fast and free:</strong> No mandatory accounts, no watermarks, and no rate traps on tools or template exports.</li>
          <li><strong>Copyright-safe discovery:</strong> Every search result displays its original provider license, creator attribution, and direct source link.</li>
        </ul>
        <p>Explore our <a href="/tools">Free Tools</a>, browse <a href="/templates">Templates</a>, read <a href="/blog">Creator Guides</a>, or <a href="/contact">Contact Us</a>.</p>
      </div>`,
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
        <p>How PikFinder handles your data. In short: we collect the minimum, process tool files locally in your browser, and never sell your personal data.</p>
      </header>
      <div class="legal-container">
        <p class="legal-updated">Last updated: July 2026</p>
        <h2>1. Information we collect</h2>
        <ul>
          <li><strong>Account information:</strong> Your name, email address, and optional avatar when you sign up or edit your profile.</li>
          <li><strong>Activity you create:</strong> Saved favorites, collections, and search/download history stored in your account.</li>
          <li><strong>Contact messages:</strong> Information submitted through the contact form (name, email, category, message).</li>
          <li><strong>Local browser preferences:</strong> Your theme choice (light/dark/system) stored in browser localStorage. Files processed in our free image and PDF tools remain 100% on your device.</li>
        </ul>
        <h2>2. How we use it</h2>
        <p>We use your information to authenticate your account, sync saved content, respond to support messages, measure aggregate site performance (Google Analytics), and display advertising via Google AdSense for non-Premium visitors. We never sell or rent your personal data.</p>
        <h2>3. Where it is stored</h2>
        <p>Optional user account profiles and saved collections are stored using Google Firebase (Authentication and Cloud Firestore). Contact messages may be stored in Firestore or forwarded via our configured contact delivery workflow.</p>
        <h2>4. Third Parties &amp; Google AdSense Advertising</h2>
        <p>We integrate trusted services to operate PikFinder: Google Firebase (authentication and database), <strong>Google Analytics</strong> (aggregated traffic analytics), <strong>Google AdSense</strong> (advertising), media provider APIs (Unsplash, Pexels, Pixabay, Openverse, Wikimedia Commons, Iconify), and Razorpay if you choose an optional paid plan.</p>
        <p><strong>Google AdSense &amp; DoubleClick Cookies:</strong> Third-party vendors, including Google, use cookies to serve ads based on a user's prior visits to PikFinder or other websites. Google's use of advertising cookies enables it and its partners to serve ads to users based on their visit to PikFinder and/or other sites on the Internet. You may opt out of personalized advertising by visiting <a href="https://adssettings.google.com/" target="_blank" rel="noopener noreferrer">Google Ads Settings</a> or <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">aboutads.info</a>.</p>
        <h2>5. Cookies and Local Storage</h2>
        <p>We use browser local storage for essential site preferences such as keeping you signed in and remembering your theme selection. We also use analytics and advertising cookies via Google Analytics and Google AdSense. Where required by GDPR, CCPA, and regional privacy regulations, we honor user consent and opt-out choices.</p>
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
        <p class="legal-updated">Last updated: July 2026</p>
        <h2>1. Acceptance of Terms</h2>
        <p>By accessing or using PikFinder ("the Service"), you agree to be bound by these Terms of Service. If you do not agree, please discontinue use of the Service.</p>
        <h2>2. What PikFinder Provides</h2>
        <p>PikFinder aggregates free stock media discovery from third-party providers (including Unsplash, Pexels, Pixabay, Openverse, Wikimedia Commons, and Iconify) and provides browser-based image/PDF tools and Creator Studio. We do not own third-party stock media; each item carries its own license supplied by the original provider. Review the applicable terms in our <a href="/licenses">License Center</a> before publishing assets.</p>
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
  { slug: 'pdf-editor', title: 'Free Online PDF Editor: Edit, Annotate & Export | PikFinder', description: 'Edit PDFs free in your browser: add text and images, annotate, fill forms, rotate pages, and export a clean PDF or PNG. No signup, files stay on your device.', body: `<header class="page-header"><h1>Free online PDF editor</h1><p>Add text, images, signatures, and annotations to any PDF, fill forms, and export directly in your browser with zero watermarks and complete file privacy.</p></header><div class="legal-container"><p>Need to compress or convert PDFs too? Try <a href="/tools/compress-pdf">Compress PDF</a>, <a href="/tools/pdf-to-jpg">PDF to JPG</a>, and <a href="/tools/image-to-pdf">Image to PDF</a>.</p></div>` },
  { slug: 'business', title: 'Document Generator: Create Documents from Your Data | PikFinder', description: 'Pick a template, add your details, and export a finished certificate, invoice or card in seconds, or connect Zoho to auto-fill from your records.', body: `<header class="page-header"><h1>Document Generator</h1><p>Pick a template, map your columns or CRM fields, and generate finished certificates, invoices, or ID cards in seconds.</p></header>` },
  { slug: 'collections', title: 'Curated Collections: Free Media Sets for Every Project | PikFinder', description: 'Hand-picked, ready-to-use collections of free stock photos and assets for websites, presentations, social media and marketing.', body: `<header class="page-header"><h1>Curated collections</h1><p>Hand-picked, ready-to-use stock media sets organized for websites, pitch decks, and marketing campaigns.</p></header>` },
  { slug: 'backgrounds', title: 'Free Background Generator: Gradients, Patterns & Mesh | PikFinder', description: 'Create beautiful backgrounds free: gradients, mesh, patterns and solid colors. Export in HD for websites, slides and social posts.', body: `<header class="page-header"><h1>Free background generator</h1><p>Generate smooth gradients, mesh textures, and geometric patterns in HD for websites, slides, and thumbnails with no signup needed.</p></header>` },
  { slug: 'gradient', title: 'Free Gradient Generator: CSS & Image Export | PikFinder', description: 'Build smooth CSS gradients and export them as CSS code or high-resolution images for free.', body: `<header class="page-header"><h1>Free gradient generator</h1><p>Design smooth CSS and SVG gradients and export high-resolution PNG or production CSS code for free.</p></header>` },
  { slug: 'products', title: 'Products: Studio, Document Generator, PDF Editor & Tools | PikFinder', description: 'Everything PikFinder offers: free multi-source media search, Creator Studio, Document Generator, PDF editor and dozens of free image tools in one place.', body: `<header class="page-header"><h1>Everything in one creator platform</h1><p>Free media search, Creator Studio, Document Generator, PDF editor, and 50+ browser-based image tools—all free for creators.</p></header>` },
  { slug: 'help', title: 'Help Center | PikFinder', description: 'Guides and answers for using PikFinder: search, Studio, Document Generator, PDF editor and free tools.', body: `<header class="page-header"><h1>Help Center</h1><p>Answers and practical guides for getting the most out of PikFinder media search, Creator Studio, templates, and browser tools.</p></header><div class="legal-container"><p>Check our <a href="/blog">Blog Tutorials</a>, <a href="/licenses">License Center</a>, or <a href="/contact">Contact Support</a>.</p></div>` },
  { slug: 'mcp', title: 'Model Context Protocol (MCP) Server | PikFinder', description: 'Connect Claude Desktop, Cursor, Antigravity and AI agents to 100M+ royalty-free stock assets via official Model Context Protocol.', body: `<header class="page-header"><h1>PikFinder Model Context Protocol (MCP)</h1><p>Connect 100M+ royalty-free creative assets directly to AI coding assistants and agents.</p></header>` },
  { slug: 'plugins', title: 'Plugins & Integrations Directory | PikFinder', description: 'Download and install PikFinder plugins for Figma, Google Docs, Chrome, Zoho CRM and AI desktop tools.', body: `<header class="page-header"><h1>Plugins &amp; Integrations Directory</h1><p>Access millions of stock assets directly inside Figma, Google Docs, Chrome, and Zoho CRM.</p></header>` },
  { slug: 'developers', title: 'Developer REST API & Interactive Explorer | PikFinder', description: 'Search royalty-free stock imagery, retrieve image metadata and citations, and generate creative QR assets with PikFinder REST API.', body: `<header class="page-header"><h1>PikFinder Developer REST API</h1><p>Production-ready REST API endpoints for multi-provider media discovery, attribution, and creative automation.</p></header>` },
];

for (const p of RICH_PAGES) {
  const path = `/${p.slug}`;
  writePage(path, renderPage({ title: p.title, description: p.description, path, body: p.body }));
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
    { name: 'Background Remover', desc: 'Instant AI background removal directly in your browser. 100% private with zero file uploads.', href: '/tools/background-remover' },
    { name: 'Image Compressor', desc: 'Compress JPG, PNG, and WebP images to exact target KB sizes without noticeable loss.', href: '/tools/compress-image' },
    { name: 'Image Upscaler', desc: 'Super-resolve low-resolution photos and illustrations up to 4x sharpness locally.', href: '/tools/image-upscaler' },
    { name: 'PDF Editor & Signer', desc: 'Edit text, replace images, fill forms, and annotate PDF documents directly in your browser.', href: '/pdf-editor' },
  ];
  const recentPosts = blogPosts.slice(0, 12);

  const homeBody = `
    <header class="hero premium-hero">
      <div class="hero-content hero-copy-centered">
        <div class="hero-pill-badge">Visual Discovery &amp; Creative Workspace</div>
        <h1 class="hero-title-big">Find the visuals behind <span class="text-gradient">your next great idea.</span></h1>
        <p class="hero-subtitle">Search 100M+ royalty-free stock photos, 4K videos, and open-source SVG icons across Unsplash, Pexels, Pixabay, Openverse, Wikimedia Commons, and Iconify—then edit, convert, and design right in your browser with zero watermarks.</p>
        <div class="hero-cta-links">
          <a href="/search" class="btn-primary">Search Free Stock Media</a>
          <a href="/tools" class="btn-outline">Explore ${TOOLS.length}+ Free Tools</a>
          <a href="/studio" class="btn-outline">Open Creator Studio</a>
        </div>
      </div>
    </header>

    <section class="home-tools-spotlight" aria-label="Featured Creative Tools">
      <div class="home-tools-header">
        <div>
          <span class="section-eyebrow">Zero Installs · 100% Client-Side</span>
          <h2>Essential Creative Tools</h2>
          <p>Process, convert, compress, and refine visuals right in your browser with complete privacy—files never leave your device.</p>
        </div>
        <a href="/tools" class="btn-outline">Explore all ${TOOLS.length}+ tools →</a>
      </div>
      <div class="tools-spotlight-grid">
        ${featuredTools.map((t) => `
          <a href="${t.href}" class="tool-spotlight-card">
            <h3>${esc(t.name)}</h3>
            <p>${esc(t.desc)}</p>
            <span class="tool-spotlight-action">Launch tool →</span>
          </a>`).join('')}
      </div>
    </section>

    <section class="home-onboarding-steps" aria-label="How PikFinder Works">
      <div class="section-header" style="text-align:center;max-width:700px;margin:0 auto">
        <span class="section-eyebrow">Creative Workflow</span>
        <h2>Built for the speed of modern creative work</h2>
        <p>Everything you need from initial inspiration to finished client delivery, unified in one free platform.</p>
      </div>
      <div class="onboarding-steps-grid">
        <div class="onboarding-step-card">
          <span class="step-num">01</span>
          <h3>Discover Inspiration</h3>
          <p>Search copyright-safe images, videos, and vector icons across trusted providers with clear commercial licenses and instant attribution links.</p>
        </div>
        <div class="onboarding-step-card">
          <span class="step-num">02</span>
          <h3>Process &amp; Refine</h3>
          <p>Remove backgrounds with local AI, compress photos to exact KB limits, convert HEIC/AVIF/WebP/PNG/JPG, strip EXIF GPS data, or design in Creator Studio.</p>
        </div>
        <div class="onboarding-step-card">
          <span class="step-num">03</span>
          <h3>Generate Documents &amp; Share</h3>
          <p>Customize print-ready certificates, invoices, resumes, flyers, and business cards—or bulk-generate personalized PDFs from spreadsheets and Zoho CRM.</p>
        </div>
      </div>
    </section>

    <section class="home-generators" aria-label="Free generators and makers">
      <div class="section-header">
        <h2>Free Generators &amp; Makers</h2>
        <p>Create certificates, invoices, flyers, resumes, and ID cards in minutes—100% free with no signup needed.</p>
      </div>
      <div class="home-gen-grid">
        ${GENERATORS.map((g) => `<a href="/${g.slug}" class="home-gen-chip">${esc(g.name)}</a>`).join('')}
        <a href="/templates" class="home-gen-chip home-gen-all">Browse all templates →</a>
      </div>
    </section>

    <section class="home-features-section" aria-label="Creator Guides & Licensing Resources">
      <div class="section-header">
        <h2>Creator Guides, Licensing &amp; Design Tutorials</h2>
        <p>Learn how to use free stock photos commercially, choose accessible color palettes, optimize Core Web Vitals images, and prepare print-ready PDFs.</p>
      </div>
      <div class="home-gen-grid">
        ${recentPosts.map((p) => `<a href="/blog/${p.slug}" class="home-gen-chip">${esc(p.title)}</a>`).join('')}
        <a href="/blog" class="home-gen-chip home-gen-all">Read all ${blogPosts.length} articles →</a>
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
    { loc: '/pdf-editor', priority: '0.9', changefreq: 'weekly' },
    { loc: '/business', priority: '0.8', changefreq: 'weekly' },
    { loc: '/business/help', priority: '0.6', changefreq: 'monthly' },
    { loc: '/help', priority: '0.7', changefreq: 'monthly' },
    { loc: '/blog', priority: '0.8', changefreq: 'weekly' },
    { loc: '/collections', priority: '0.8', changefreq: 'weekly' },
    { loc: '/about', priority: '0.7', changefreq: 'monthly' },
    { loc: '/backgrounds', priority: '0.7', changefreq: 'weekly' },
    { loc: '/gradient', priority: '0.7', changefreq: 'monthly' },
    { loc: '/products', priority: '0.6', changefreq: 'monthly' },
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
  .map(
    (u) =>
      `  <url><loc>${SITE_URL}${u.loc}</loc><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`
  )
  .join('\n')}
</urlset>
`;
  writeFileSync(join(DIST, 'sitemap.xml'), xml);
  writeFileSync(join(ROOT, 'public', 'sitemap.xml'), xml);
}

console.log(`[prerender] Wrote ${count} prerendered pages (including /) + sitemap.xml (${TOOLS.length} tools, ${blogPosts.length} blog posts).`);
