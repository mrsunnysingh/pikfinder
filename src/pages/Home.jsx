import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, DownloadSimple, Scissors, ArrowsIn, PaintBrush, QrCode, Buildings } from '@phosphor-icons/react';
import Hero from '../components/Hero';
import { renderTemplate } from '../lib/render/renderTemplate';
import { sceneToSvg } from '../lib/render/sceneToSvg.node';
import { useToast } from '../components/Toast';

// Measured from the actual files checked into public/demos/ (1152 x 864 px)
const COMPRESS_ORIGINAL_BYTES = 519605;
const COMPRESS_VARIANTS = {
  webp: {
    id: 'webp',
    label: 'WebP (q=78)',
    src: '/demos/compress-after.webp',
    bytes: 41982,
    note: '91.9% smaller — 1152 × 864 px',
  },
  jpg: {
    id: 'jpg',
    label: 'JPEG (q=70)',
    src: '/demos/compress-after.jpg',
    bytes: 62713,
    note: '87.9% smaller — 1152 × 864 px',
  },
  original: {
    id: 'original',
    label: 'Original JPEG',
    src: '/demos/compress-before.jpg',
    bytes: COMPRESS_ORIGINAL_BYTES,
    note: 'Baseline file — 1152 × 864 px',
  },
};

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function buildCertPreset(id, name, o) {
  const title = o.title || 'CERTIFICATE OF ACHIEVEMENT';
  const L = [];
  if (o.style === 'frame') {
    L.push({ type: 'rect', x: 40, y: 40, w: 1120, h: 770, color: 'none', strokeW: 3, strokeColor: o.accent, radius: 10 });
    L.push({ type: 'rect', x: 60, y: 60, w: 1080, h: 730, color: 'none', strokeW: 1, strokeColor: o.frame || o.accent, radius: 6 });
  } else {
    L.push({ type: 'rect', x: 0, y: 0, w: 1200, h: 22, color: o.accent });
    L.push({ type: 'rect', x: 0, y: 828, w: 1200, h: 22, color: o.accent });
  }
  L.push({ type: 'text', text: title, x: 600, y: 150, size: 38, weight: 800, align: 'center', color: o.accent, font: 'Outfit', textCase: 'upper', spacing: 2 });
  L.push({ type: 'text', text: 'This certificate is proudly presented to', x: 600, y: 275, size: 22, weight: 400, align: 'center', color: o.sub, font: 'Inter' });
  L.push({ type: 'text', text: '{{recipient_name}}', x: 600, y: 325, size: 64, weight: 700, align: 'center', color: o.name, font: o.nameFont || 'Playfair Display' });
  L.push({ type: 'text', text: 'for successfully completing {{course_name}}', x: 600, y: 455, size: 26, weight: 400, align: 'center', color: o.sub, font: 'Inter' });
  L.push({ type: 'text', text: 'Date: {{date}}', x: 600, y: 565, size: 20, weight: 500, align: 'center', color: o.sub, font: 'Inter' });
  L.push({ type: 'rect', x: 450, y: 668, w: 300, h: 2, color: o.accent });
  L.push({ type: 'text', text: '{{signatory}}', x: 600, y: 680, size: 18, weight: 500, align: 'center', color: o.name, font: 'Inter' });
  L.push({ type: 'text', text: 'Authorized Signature', x: 600, y: 708, size: 13, weight: 400, align: 'center', color: o.sub, font: 'Inter' });
  return { id, name, dims: { w: 1200, h: 850 }, bg: o.bg, layers: L };
}

const DEMO_TEMPLATES = [
  buildCertPreset('cert-light', 'Minimal Light', { style: 'frame', bg: { type: 'solid', color: '#ffffff' }, accent: '#b45309', frame: '#e5e7eb', name: '#111827', sub: '#6b7280', nameFont: 'Playfair Display' }),
  buildCertPreset('cert-completion', 'Completion Violet', { style: 'bar', title: 'CERTIFICATE OF COMPLETION', bg: { type: 'solid', color: '#ffffff' }, accent: '#5847D6', name: '#111118', sub: '#5C5C68', nameFont: 'Inter' }),
  buildCertPreset('cert-navy', 'Classic Navy', { style: 'frame', bg: { type: 'solid', color: '#0f172a' }, accent: '#60a5fa', frame: '#1e293b', name: '#ffffff', sub: '#cbd5e1', nameFont: 'Playfair Display' }),
];

const HOME_GENERATOR_LINKS = [
  { slug: 'certificate-generator', name: 'Certificate Generator' },
  { slug: 'invoice-generator', name: 'Invoice Generator' },
  { slug: 'business-card-maker', name: 'Business Card Maker' },
  { slug: 'youtube-thumbnail-maker', name: 'YouTube Thumbnail Maker' },
  { slug: 'instagram-post-maker', name: 'Instagram Post Maker' },
  { slug: 'poster-maker', name: 'Poster Maker' },
  { slug: 'flyer-maker', name: 'Flyer Maker' },
  { slug: 'id-card-generator', name: 'ID Card Generator' },
];

export default function Home() {
  const { showToast } = useToast();

  // Demo 1: Background Remover interactive compare state
  const [cutoutSplit, setCutoutSplit] = useState(56);
  const [cutoutMode, setCutoutMode] = useState('split'); // 'split' | 'before' | 'after'

  // Demo 2: Compressor preview variant
  const [compressFormat, setCompressFormat] = useState('webp');
  const activeVariant = COMPRESS_VARIANTS[compressFormat] || COMPRESS_VARIANTS.webp;
  const effectiveSplit = cutoutMode === 'before' ? 100 : cutoutMode === 'after' ? 0 : cutoutSplit;
  const pctSaved = Math.max(0, Math.round((1 - activeVariant.bytes / COMPRESS_ORIGINAL_BYTES) * 1000) / 10);

  // Demo 3: Live Editable Template Preview (renders via Studio's renderTemplate + sceneToSvg)
  const templateChoices = DEMO_TEMPLATES;

  const [selectedTplId, setSelectedTplId] = useState(() => templateChoices[0]?.id || 'cert-light');
  const activeTemplate = useMemo(
    () => templateChoices.find((t) => t.id === selectedTplId) || templateChoices[0],
    [templateChoices, selectedTplId]
  );

  const [tplValues, setTplValues] = useState({
    recipient_name: 'Maya Lin',
    course_name: 'Editorial Product Design',
    date: '19 Dec 2026',
    signatory: 'R. Patel',
  });

  const renderedSvg = useMemo(() => {
    if (!activeTemplate) return '';
    return sceneToSvg({
      dims: activeTemplate.dims,
      bg: activeTemplate.bg,
      layers: renderTemplate(activeTemplate.layers, tplValues),
    });
  }, [activeTemplate, tplValues]);

  const handleDownloadPreviewSvg = () => {
    if (!renderedSvg) return;
    const blob = new Blob([renderedSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(tplValues.recipient_name || 'pikfinder-certificate').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Downloaded SVG certificate preview');
  };

  // Demo 4: Working QR Code live preview
  const [qrDemoUrl, setQrDemoUrl] = useState('https://www.pikfinder.com/tools');
  const [qrDemoDataUrl, setQrDemoDataUrl] = useState('');

  useEffect(() => {
    let cancelled = false;
    const val = (qrDemoUrl || '').trim() || 'https://www.pikfinder.com';
    import('qrcode')
      .then(({ default: QRCode }) =>
        QRCode.toDataURL(val, {
          width: 480,
          margin: 2,
          color: { dark: '#111118', light: '#ffffff' },
          errorCorrectionLevel: 'M',
        })
      )
      .then((url) => {
        if (!cancelled) setQrDemoDataUrl(url);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [qrDemoUrl]);

  const primaryGenerators = HOME_GENERATOR_LINKS;

  return (
    <div className="home-editorial">
      <Hero />

      {/* Product Demo 1: Background Remover (Cinematic Dark Gallery Stage) */}
      <section className="home-demo-section home-cinematic-band" aria-labelledby="demo-bg-title">
        <div className="home-demo-inner">
          <div className="home-demo-copy">
            <div className="demo-kicker">
              <Scissors size={16} weight="regular" aria-hidden="true" />
              <span>Background Remover</span>
            </div>
            <h2 id="demo-bg-title">Clean cutouts without uploading files.</h2>
            <p>
              Drag the divider across our studio test photo. PikFinder runs segmentation locally in your browser so full-resolution images never leave your device, returning a transparent PNG ready for mockups and product listings.
            </p>
            <div className="demo-control-row" role="group" aria-label="Cutout view mode">
              <button
                type="button"
                className={`demo-pill ${cutoutMode === 'before' ? 'is-active' : ''}`}
                onClick={() => setCutoutMode('before')}
                aria-pressed={cutoutMode === 'before'}
              >
                Original JPG
              </button>
              <button
                type="button"
                className={`demo-pill ${cutoutMode === 'split' ? 'is-active' : ''}`}
                onClick={() => setCutoutMode('split')}
                aria-pressed={cutoutMode === 'split'}
              >
                Compare
              </button>
              <button
                type="button"
                className={`demo-pill ${cutoutMode === 'after' ? 'is-active' : ''}`}
                onClick={() => setCutoutMode('after')}
                aria-pressed={cutoutMode === 'after'}
              >
                Transparent PNG
              </button>
            </div>
            <div className="demo-actions">
              <Link to="/tools/background-remover" className="btn-primary">
                Remove a background <ArrowRight size={16} weight="regular" aria-hidden="true" />
              </Link>
              <Link to="/tools/image-upscaler" className="demo-text-link">
                Or upscale images
              </Link>
            </div>
          </div>

          <div className="home-demo-stage">
            <div className="demo-compare-frame">
              {/* Transparent result on checkerboard base */}
              <img
                src="/demos/studio-after.png"
                alt="Rangefinder camera after background removal in PikFinder"
                width={1152}
                height={864}
                loading="eager"
                className="demo-compare-after"
              />
              {/* Clipped original before layer */}
              <img
                src="/demos/studio-before.jpg"
                alt="Rangefinder camera before background removal"
                width={1152}
                height={864}
                loading="eager"
                className="demo-compare-before"
                style={{ clipPath: `inset(0 ${100 - effectiveSplit}% 0 0)` }}
              />
              {cutoutMode === 'split' && (
                <div
                  className="demo-compare-divider"
                  style={{ left: `${effectiveSplit}%` }}
                  aria-hidden="true"
                >
                  <span className="demo-compare-handle" />
                </div>
              )}
              <input
                type="range"
                min={0}
                max={100}
                value={effectiveSplit}
                aria-label="Comparison slider between original JPG and transparent PNG cutout"
                className="demo-compare-slider"
                onChange={(e) => {
                  setCutoutMode('split');
                  setCutoutSplit(Number(e.target.value));
                }}
              />
            </div>
            <div className="demo-stage-caption">
              <span>Left: Original JPG (507.4 KB)</span>
              <span>Right: U2-Netp PNG Cutout (0 server uploads)</span>
            </div>
          </div>
        </div>
      </section>

      {/* Product Demo 2: Image Compressor */}
      <section className="home-demo-section home-demo-alt" aria-labelledby="demo-compress-title">
        <div className="home-demo-inner home-demo-inner-reverse">
          <div className="home-demo-copy">
            <div className="demo-kicker">
              <ArrowsIn size={16} weight="regular" aria-hidden="true" />
              <span>Image Compressor</span>
            </div>
            <h2 id="demo-compress-title">Measured file savings you can inspect.</h2>
            <p>
              Switch between formats on the exact same 1152 × 864 photograph. Client-side encoding strips unnecessary overhead while preserving crisp metal grain and leather detail.
            </p>

            <div className="compress-metrics" aria-live="polite">
              <div className="compress-metric-row">
                <span className="compress-metric-label">Original JPEG</span>
                <div className="compress-bar-track" aria-hidden="true">
                  <div className="compress-bar-fill is-baseline" style={{ width: '100%' }} />
                </div>
                <strong className="compress-metric-val">{formatKb(COMPRESS_ORIGINAL_BYTES)}</strong>
              </div>
              <div className="compress-metric-row">
                <span className="compress-metric-label">{activeVariant.label}</span>
                <div className="compress-bar-track" aria-hidden="true">
                  <div
                    className="compress-bar-fill is-accent"
                    style={{ width: `${Math.max(4, (activeVariant.bytes / COMPRESS_ORIGINAL_BYTES) * 100)}%` }}
                  />
                </div>
                <strong className="compress-metric-val">
                  {formatKb(activeVariant.bytes)}
                  {pctSaved > 0 ? ` (−${pctSaved}%)` : ''}
                </strong>
              </div>
            </div>

            <div className="demo-control-row" role="group" aria-label="Compressed output format">
              {['webp', 'jpg', 'original'].map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  className={`demo-pill ${compressFormat === fmt ? 'is-active' : ''}`}
                  onClick={() => setCompressFormat(fmt)}
                  aria-pressed={compressFormat === fmt}
                >
                  {COMPRESS_VARIANTS[fmt].label}
                </button>
              ))}
            </div>

            <div className="demo-actions">
              <Link to="/tools/compress-image" className="btn-primary">
                Compress your images <ArrowRight size={16} weight="regular" aria-hidden="true" />
              </Link>
              <Link to="/tools/image-converter" className="demo-text-link">
                Convert PNG / WebP / AVIF
              </Link>
            </div>
          </div>

          <div className="home-demo-stage">
            <div className="demo-media-card">
              <img
                src={activeVariant.src}
                alt={`Camera photograph encoded as ${activeVariant.label}`}
                width={1152}
                height={864}
                loading="lazy"
              />
            </div>
            <div className="demo-stage-caption">
              <span>Active file: {activeVariant.label}</span>
              <span>{activeVariant.note}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Product Demo 3: Editable Template Preview */}
      <section className="home-demo-section" aria-labelledby="demo-template-title">
        <div className="home-demo-inner">
          <div className="home-demo-copy">
            <div className="demo-kicker">
              <PaintBrush size={16} weight="regular" aria-hidden="true" />
              <span>Studio &amp; Templates</span>
            </div>
            <h2 id="demo-template-title">Edit templates directly, export without watermarks.</h2>
            <p>
              Customize layer text right here or open PikFinder Studio for full typography, shapes, filters, and print-ready PDF, SVG, or PNG exports.
            </p>

            <div className="demo-template-form">
              <div className="demo-control-row" role="group" aria-label="Template preset">
                {templateChoices.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className={`demo-pill ${selectedTplId === tpl.id ? 'is-active' : ''}`}
                    onClick={() => setSelectedTplId(tpl.id)}
                    aria-pressed={selectedTplId === tpl.id}
                  >
                    {tpl.name}
                  </button>
                ))}
              </div>

              <div className="demo-fields-grid">
                <label className="demo-field">
                  <span>Recipient name</span>
                  <input
                    type="text"
                    value={tplValues.recipient_name}
                    onChange={(e) => setTplValues((prev) => ({ ...prev, recipient_name: e.target.value }))}
                    maxLength={48}
                  />
                </label>
                <label className="demo-field">
                  <span>Achievement</span>
                  <input
                    type="text"
                    value={tplValues.course_name}
                    onChange={(e) => setTplValues((prev) => ({ ...prev, course_name: e.target.value }))}
                    maxLength={54}
                  />
                </label>
                <label className="demo-field">
                  <span>Date</span>
                  <input
                    type="text"
                    value={tplValues.date}
                    onChange={(e) => setTplValues((prev) => ({ ...prev, date: e.target.value }))}
                    maxLength={24}
                  />
                </label>
                <label className="demo-field">
                  <span>Signatory</span>
                  <input
                    type="text"
                    value={tplValues.signatory}
                    onChange={(e) => setTplValues((prev) => ({ ...prev, signatory: e.target.value }))}
                    maxLength={32}
                  />
                </label>
              </div>
            </div>

            <div className="demo-actions">
              <Link to="/studio" className="btn-primary">
                Open in Studio <ArrowRight size={16} weight="regular" aria-hidden="true" />
              </Link>
              <button type="button" className="btn-outline" onClick={handleDownloadPreviewSvg}>
                <DownloadSimple size={16} weight="regular" aria-hidden="true" />
                Download SVG
              </button>
            </div>
          </div>

          <div className="home-demo-stage">
            <div
              className="template-svg-frame"
              dangerouslySetInnerHTML={{ __html: renderedSvg }}
            />
            <div className="demo-stage-caption">
              <span>Live vector render ({activeTemplate?.dims?.w} × {activeTemplate?.dims?.h})</span>
              <Link to="/templates">Browse all templates</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Product Demo 4: Static & Dynamic QR Codes */}
      <section className="home-demo-section home-demo-alt" aria-labelledby="demo-qr-title">
        <div className="home-demo-inner home-demo-inner-reverse">
          <div className="home-demo-copy">
            <div className="demo-kicker">
              <QrCode size={16} weight="regular" aria-hidden="true" />
              <span>QR Codes</span>
            </div>
            <h2 id="demo-qr-title">Print-ready QR codes with editable destinations.</h2>
            <p>
              A static code is fixed; a dynamic code can point somewhere new without reprinting it.
            </p>
            <div className="demo-qr-input-wrap">
              <label className="demo-field">
                <span>Try a live URL example</span>
                <input
                  type="url"
                  value={qrDemoUrl}
                  onChange={(e) => setQrDemoUrl(e.target.value)}
                  placeholder="https://www.pikfinder.com/tools"
                  maxLength={240}
                />
              </label>
            </div>
            <div className="demo-actions">
              <Link to="/tools/qr-code-generator" className="btn-primary">
                Create a QR code <ArrowRight size={16} weight="regular" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="home-demo-stage">
            <div className="demo-qr-stage">
              {qrDemoDataUrl ? (
                <img
                  src={qrDemoDataUrl}
                  alt={`Live scannable QR code encoding ${qrDemoUrl || 'https://www.pikfinder.com'}`}
                  width={240}
                  height={240}
                  className="demo-qr-img"
                />
              ) : (
                <div className="demo-qr-img" aria-hidden="true" />
              )}
              <div className="demo-qr-readout">
                <code>{qrDemoUrl || 'https://www.pikfinder.com'}</code>
              </div>
            </div>
            <div className="demo-stage-caption">
              <span>Live scannable matrix</span>
              <span>PNG, SVG &amp; PDF exports included</span>
            </div>
          </div>
        </div>
      </section>

      {/* For Zoho Teams Pilot Callout (subtle lavender-tinted editorial block) */}
      <section className="home-zoho-band" aria-labelledby="for-zoho-title">
        <div className="home-zoho-card">
          <div className="home-zoho-copy">
            <div className="demo-kicker">
              <Buildings size={16} weight="regular" aria-hidden="true" />
              <span>For Zoho teams</span>
            </div>
            <h2 id="for-zoho-title">Turn a Zoho deal into a branded quote.</h2>
            <p>
              Preview how sales and operations teams go from a CRM deal to line items, totals, and a branded quote PDF. Try the interactive demo or request a paid pilot.
            </p>
          </div>
          <div className="home-zoho-actions">
            <Link to="/pikfinder-for-zoho" className="btn-primary">
              Explore PikFinder for Zoho <ArrowRight size={16} weight="regular" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Free Generators & Creator Guides */}
      <section className="home-directory" aria-label="Generators and guides">
        <div className="home-directory-inner">
          <div className="home-directory-head">
            <div>
              <h2>Every format and tool in one workspace.</h2>
              <p>Zero watermarks. Zero account walls for browser tools.</p>
            </div>
            <Link to="/tools" className="demo-text-link">
              View all 58 Free Tools <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <div className="home-gen-grid">
            {primaryGenerators.map((g) => (
              <Link key={g.slug} to={`/${g.slug}`} className="home-gen-chip">
                {g.name}
              </Link>
            ))}
            <Link to="/pdf-editor" className="home-gen-chip">PDF Editor</Link>
            <Link to="/blog" className="home-gen-chip">Licensing &amp; Design Guides</Link>
            <Link to="/templates" className="home-gen-chip home-gen-all">All Templates →</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
