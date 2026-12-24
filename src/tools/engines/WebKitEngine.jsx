import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import JSZip from 'jszip';
import {
  UploadSimple,
  Sparkle,
  DownloadSimple,
  Copy,
  Check,
  Crosshair,
  FloppyDisk,
  FolderSimple,
  X,
} from '@phosphor-icons/react';
import { AppContext } from '../../context/AppContext';
import { saveBlob } from '../ToolShell';
import {
  formatBytes,
  decodeImageSafe,
  encodeCanvas,
  scaleImageHQ,
  renderFocalCrop,
  loadToolPresets,
  saveToolPreset,
  fetchUrlAsFile,
  baseName,
} from './batch-pipeline';

const WEBKIT_PRESETS = {
  'landing-page': { label: 'Landing page', widths: '480, 960, 1440, 1920', formats: ['avif', 'webp', 'jpeg'], retina: true, includeOg: true, includeFavicons: true, desktopCrop: '16:9', mobileCrop: '4:5' },
  wordpress: { label: 'WordPress', widths: '300, 768, 1024, 1536', formats: ['webp', 'jpeg'], retina: false, includeOg: true, includeFavicons: true, desktopCrop: '16:9', mobileCrop: '4:5' },
  shopify: { label: 'Shopify', widths: '400, 800, 1200, 2048', formats: ['webp', 'jpeg'], retina: true, includeOg: true, includeFavicons: true, desktopCrop: '1:1', mobileCrop: '4:5' },
  react: { label: 'React', widths: '480, 800, 1280', formats: ['avif', 'webp', 'jpeg'], retina: true, includeOg: true, includeFavicons: true, desktopCrop: '16:9', mobileCrop: '9:16' },
  nextjs: { label: 'Next.js', widths: '640, 828, 1200, 1920', formats: ['avif', 'webp', 'jpeg'], retina: false, includeOg: true, includeFavicons: true, desktopCrop: '16:9', mobileCrop: '4:5' },
  portfolio: { label: 'Portfolio', widths: '640, 1080, 1600, 2400', formats: ['avif', 'webp', 'jpeg'], retina: true, includeOg: true, includeFavicons: false, desktopCrop: '16:10', mobileCrop: '3:4' },
  ecommerce: { label: 'E-commerce', widths: '360, 720, 1080, 1600', formats: ['webp', 'jpeg'], retina: true, includeOg: true, includeFavicons: false, desktopCrop: '1:1', mobileCrop: '4:5' },
  blog: { label: 'Blog', widths: '480, 800, 1200', formats: ['webp', 'jpeg'], retina: false, includeOg: true, includeFavicons: false, desktopCrop: '16:9', mobileCrop: '4:3' },
};

const RATIO_MAP = {
  '16:9': [16, 9],
  '16:10': [16, 10],
  '4:5': [4, 5],
  '9:16': [9, 16],
  '4:3': [4, 3],
  '3:4': [3, 4],
  '1:1': [1, 1],
};

function parseWidths(str, maxNaturalWidth, allowUpscale) {
  const nums = String(str || '')
    .split(',')
    .map((s) => parseInt(s.trim(), 10))
    .filter((n) => Number.isFinite(n) && n >= 64 && n <= 6000);
  const unique = [...new Set(nums)].sort((a, b) => a - b);
  return allowUpscale ? unique : unique.filter((w) => w <= maxNaturalWidth);
}

function buildWebkitSnippets({ assetName, variants, blurDataUrl, includeOg }) {
  const byMime = {
    avif: variants.filter((v) => v.format === 'avif'),
    webp: variants.filter((v) => v.format === 'webp'),
    jpeg: variants.filter((v) => v.format === 'jpeg'),
  };
  const mkSrcSet = (list) => list.map((v) => `/assets/${v.filename} ${v.width}w`).join(', ');
  const fallback = byMime.jpeg[byMime.jpeg.length - 1] || variants[variants.length - 1];
  const fallbackSrc = fallback ? `/assets/${fallback.filename}` : `/assets/${assetName}.jpg`;

  const pictureHtml = [
    `<picture>`,
    byMime.avif.length ? `  <source type="image/avif" srcset="${mkSrcSet(byMime.avif)}" sizes="(max-width: 768px) 100vw, 1280px" />` : '',
    byMime.webp.length ? `  <source type="image/webp" srcset="${mkSrcSet(byMime.webp)}" sizes="(max-width: 768px) 100vw, 1280px" />` : '',
    `  <img`,
    `    src="${fallbackSrc}"`,
    byMime.jpeg.length ? `    srcset="${mkSrcSet(byMime.jpeg)}"` : '',
    `    sizes="(max-width: 768px) 100vw, 1280px"`,
    `    alt="${assetName}"`,
    `    width="${fallback?.width || 1280}"`,
    `    height="${fallback?.height || 720}"`,
    `    loading="lazy"`,
    `    decoding="async"`,
    blurDataUrl ? `    style="background-image:url('${blurDataUrl}');background-size:cover;"` : '',
    `  />`,
    `</picture>`,
  ].filter(Boolean).join('\n');

  const srcsetHtml = `<img\n  src="${fallbackSrc}"\n  srcset="${mkSrcSet(byMime.webp.length ? byMime.webp : variants)}"\n  sizes="(max-width: 768px) 100vw, 1280px"\n  alt="${assetName}"\n  loading="lazy"\n/>`;

  const reactJsx = [
    `export function ResponsiveHeroImage() {`,
    `  return (`,
    `    <picture>`,
    byMime.avif.length ? `      <source type="image/avif" srcSet="${mkSrcSet(byMime.avif)}" sizes="(max-width: 768px) 100vw, 1280px" />` : '',
    byMime.webp.length ? `      <source type="image/webp" srcSet="${mkSrcSet(byMime.webp)}" sizes="(max-width: 768px) 100vw, 1280px" />` : '',
    `      <img`,
    `        src="${fallbackSrc}"`,
    byMime.jpeg.length ? `        srcSet="${mkSrcSet(byMime.jpeg)}"` : '',
    `        sizes="(max-width: 768px) 100vw, 1280px"`,
    `        alt="${assetName}"`,
    `        width={${fallback?.width || 1280}}`,
    `        height={${fallback?.height || 720}}`,
    `        loading="lazy"`,
    `        decoding="async"`,
    `      />`,
    `    </picture>`,
    `  );`,
    `}`,
  ].filter(Boolean).join('\n');

  const manifest = JSON.stringify({
    asset: assetName,
    generatedAt: new Date().toISOString(),
    blurPlaceholder: blurDataUrl || null,
    openGraph: includeOg ? `/og/${assetName}-og-1200x630.jpg` : null,
    variants: variants.map((v) => ({
      file: v.path,
      format: v.format,
      width: v.width,
      height: v.height,
      bytes: v.bytes,
    })),
  }, null, 2);

  return { pictureHtml, srcsetHtml, reactJsx, manifest };
}

export default function WebKitEngine() {
  const { isLoggedIn, favorites, toggleAuthModal } = useContext(AppContext);
  const [searchParams] = useSearchParams();
  const [presetKey, setPresetKey] = useState('landing-page');
  const [widthsText, setWidthsText] = useState(WEBKIT_PRESETS['landing-page'].widths);
  const [formats, setFormats] = useState(WEBKIT_PRESETS['landing-page'].formats);
  const [retina, setRetina] = useState(true);
  const [allowUpscale, setAllowUpscale] = useState(false);
  const [includeOg, setIncludeOg] = useState(true);
  const [includeFavicons, setIncludeFavicons] = useState(true);
  const [desktopCrop, setDesktopCrop] = useState('16:9');
  const [mobileCrop, setMobileCrop] = useState('4:5');
  const [quality, setQuality] = useState(82);
  const [focal, setFocal] = useState({ x: 0.5, y: 0.5 });

  const [sourceFile, setSourceFile] = useState(null);
  const [sourceMeta, setSourceMeta] = useState(null);
  const [sourceUrl, setSourceUrl] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [warnings, setWarnings] = useState([]);
  const [output, setOutput] = useState(null);
  const [codeTab, setCodeTab] = useState('picture');
  const [copiedTab, setCopiedTab] = useState('');
  const [presets, setPresets] = useState(() => loadToolPresets('webkit'));
  const [presetName, setPresetName] = useState('');
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);

  const fileRef = useRef(null);

  useEffect(() => () => {
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
  }, [sourceUrl]);

  const applyPreset = (key) => {
    const p = WEBKIT_PRESETS[key];
    if (!p) return;
    setPresetKey(key);
    setWidthsText(p.widths);
    setFormats(p.formats);
    setRetina(p.retina);
    setIncludeOg(p.includeOg);
    setIncludeFavicons(p.includeFavicons);
    setDesktopCrop(p.desktopCrop);
    setMobileCrop(p.mobileCrop);
  };

  const loadSourceFile = useCallback(async (file) => {
    if (!file) return;
    setError('');
    setWarnings([]);
    setOutput(null);
    try {
      const decoded = await decodeImageSafe(file);
      const url = URL.createObjectURL(file);
      setSourceUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return url; });
      setSourceFile(file);
      setSourceMeta({ name: baseName(file.name), size: file.size, width: decoded.width, height: decoded.height });
    } catch (err) {
      setError(err?.message || 'Could not load image.');
    }
  }, []);

  useEffect(() => {
    const imgUrl = searchParams.get('img');
    if (!imgUrl) return;
    fetchUrlAsFile(imgUrl, searchParams.get('title') || 'webkit-hero')
      .then((file) => loadSourceFile(file))
      .catch(() => {});
  }, [searchParams, loadSourceFile]);

  const handleLoadSample = async () => {
    const file = await fetchUrlAsFile('/demos/compress-before.jpg', 'rangefinder-hero');
    await loadSourceFile(file);
  };

  const toggleFormat = (fmt) => {
    setFormats((prev) => (prev.includes(fmt) ? (prev.length > 1 ? prev.filter((x) => x !== fmt) : prev) : [...prev, fmt]));
  };

  const handleGenerate = async () => {
    if (!sourceFile || !sourceMeta) return;
    setGenerating(true);
    setError('');
    setWarnings([]);

    try {
      const decoded = await decodeImageSafe(sourceFile);
      const baseWidths = parseWidths(widthsText, decoded.width, allowUpscale);
      const allWidths = retina
        ? [...new Set([...baseWidths, ...baseWidths.map((w) => w * 2).filter((w) => allowUpscale || w <= decoded.width)])].sort((a, b) => a - b)
        : baseWidths;

      const widthsToRun = allWidths.length ? allWidths : [decoded.width];
      const variants = [];
      const warnList = [];
      const nameSlug = sourceMeta.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'asset';

      for (const w of widthsToRun) {
        const h = Math.max(1, Math.round((decoded.height / decoded.width) * w));
        const canvas = scaleImageHQ(decoded.img, w, h);
        for (const fmt of formats) {
          const mime = fmt === 'avif' ? 'image/avif' : fmt === 'webp' ? 'image/webp' : 'image/jpeg';
          const ext = fmt === 'jpeg' ? 'jpg' : fmt;
          try {
            const blob = await encodeCanvas(canvas, mime, quality / 100);
            const filename = `${nameSlug}-${w}w.${ext}`;
            variants.push({
              path: `images/${filename}`,
              filename,
              format: fmt,
              width: w,
              height: h,
              bytes: blob.size,
              blob,
            });
          } catch {
            if (fmt === 'avif' && !warnList.includes('AVIF encoding failed in this browser; WebP and JPEG fallbacks were generated.')) {
              warnList.push('AVIF encoding failed in this browser; WebP and JPEG fallbacks were generated.');
            }
          }
        }
      }

      // Desktop & Mobile focal crops
      const crops = [];
      for (const [label, ratioStr] of [['desktop', desktopCrop], ['mobile', mobileCrop]]) {
        const [rw, rh] = RATIO_MAP[ratioStr] || [16, 9];
        const targetW = Math.min(decoded.width, label === 'desktop' ? 1440 : 900);
        const targetH = Math.max(1, Math.round((targetW * rh) / rw));
        const cropCanvas = renderFocalCrop(decoded.img, targetW, targetH, focal.x, focal.y);
        const blob = await encodeCanvas(cropCanvas, 'image/webp', quality / 100);
        crops.push({
          path: `crops/${nameSlug}-${label}-${rw}x${rh}.webp`,
          label: `${label} (${ratioStr})`,
          width: cropCanvas.width,
          height: cropCanvas.height,
          bytes: blob.size,
          blob,
        });
      }

      // Open Graph 1200x630
      let ogAsset = null;
      if (includeOg) {
        const ogCanvas = renderFocalCrop(decoded.img, 1200, 630, focal.x, focal.y);
        const ogBlob = await encodeCanvas(ogCanvas, 'image/jpeg', 0.86);
        ogAsset = {
          path: `og/${nameSlug}-og-1200x630.jpg`,
          width: 1200,
          height: 630,
          bytes: ogBlob.size,
          blob: ogBlob,
        };
      }

      // Favicons
      const favicons = [];
      if (includeFavicons) {
        for (const size of [16, 32, 180, 192, 512]) {
          const favCanvas = renderFocalCrop(decoded.img, size, size, focal.x, focal.y);
          const favBlob = await encodeCanvas(favCanvas, 'image/png', 1);
          const fname = size === 180 ? 'apple-touch-icon.png' : `favicon-${size}x${size}.png`;
          favicons.push({ path: `favicons/${fname}`, size, bytes: favBlob.size, blob: favBlob });
        }
      }

      // Blur placeholder (20px wide)
      const blurCanvas = scaleImageHQ(decoded.img, 20, Math.max(1, Math.round((decoded.height / decoded.width) * 20)));
      const blurDataUrl = blurCanvas.toDataURL('image/webp', 0.5);

      const snippets = buildWebkitSnippets({ assetName: nameSlug, variants, blurDataUrl, includeOg });
      setWarnings(warnList);
      setOutput({ nameSlug, variants, crops, ogAsset, favicons, blurDataUrl, snippets });
      window.dispatchEvent(new CustomEvent('pikfinder:task-completed'));
    } catch (err) {
      setError(err?.message || 'Generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadZip = async () => {
    if (!output) return;
    const zip = new JSZip();
    output.variants.forEach((v) => zip.file(v.path, v.blob));
    output.crops.forEach((c) => zip.file(c.path, c.blob));
    if (output.ogAsset) zip.file(output.ogAsset.path, output.ogAsset.blob);
    output.favicons.forEach((f) => zip.file(f.path, f.blob));
    zip.file('manifest.json', output.snippets.manifest);
    zip.file('snippets.html', `${output.snippets.pictureHtml}\n\n<!-- srcset -->\n${output.snippets.srcsetHtml}`);
    zip.file('ResponsiveHeroImage.jsx', output.snippets.reactJsx);
    const blob = await zip.generateAsync({ type: 'blob' });
    saveBlob(blob, `${output.nameSlug}-webkit.zip`);
    window.dispatchEvent(new CustomEvent('pikfinder:downloaded'));
  };

  const handleCopy = (key, text) => {
    navigator.clipboard.writeText(text);
    setCopiedTab(key);
    setTimeout(() => setCopiedTab(''), 1800);
  };

  const handleSavePreset = () => {
    if (!isLoggedIn) {
      toggleAuthModal('signup');
      return;
    }
    const clean = presetName.trim();
    if (!clean) return;
    setPresets(saveToolPreset('webkit', clean, { presetKey, widthsText, formats, retina, includeOg, includeFavicons, desktopCrop, mobileCrop, quality }));
    setPresetName('');
  };

  const totalGeneratedBytes = useMemo(() => {
    if (!output) return 0;
    return [
      ...output.variants,
      ...output.crops,
      ...(output.ogAsset ? [output.ogAsset] : []),
      ...output.favicons,
    ].reduce((acc, x) => acc + x.bytes, 0);
  }, [output]);

  const savedList = Array.isArray(favorites) ? favorites.filter(Boolean).slice(0, 12) : [];

  return (
    <div className="pa-workspace">
      <div className="pa-dropzone">
        <input
          ref={fileRef}
          type="file"
          accept="image/*,.heic,.heif,.avif,.webp"
          className="sr-only"
          onChange={(e) => { loadSourceFile(e.target.files?.[0]); e.target.value = ''; }}
        />
        <div className="pa-dropzone-content">
          <UploadSimple size={28} className="pa-dropzone-icon" aria-hidden="true" />
          <div>
            <strong>{sourceMeta ? `${sourceMeta.name} (${sourceMeta.width}x${sourceMeta.height}, ${formatBytes(sourceMeta.size)})` : 'Upload a hero or brand image'}</strong>
            <p>Generate responsive WebP/AVIF/JPEG variants, focal crops, OG tags, favicons, blur placeholders, and React/HTML code.</p>
          </div>
        </div>
        <div className="pa-dropzone-actions">
          <button type="button" className="lt-btn lt-btn-primary lt-btn-md" onClick={() => fileRef.current?.click()}>
            Choose image
          </button>
          <button type="button" className="lt-btn lt-btn-secondary lt-btn-sm" onClick={() => setShowSavedDrawer((v) => !v)}>
            <FolderSimple size={15} /> From Saved ({savedList.length})
          </button>
          <button type="button" className="lt-btn lt-btn-tertiary lt-btn-sm" onClick={handleLoadSample}>
            <Sparkle size={15} /> Load sample project
          </button>
        </div>
      </div>

      {showSavedDrawer && (
        <div className="pa-saved-drawer">
          <div className="pa-saved-head">
            <span>Import from Saved &amp; Collections</span>
            <button type="button" className="pa-icon-btn" onClick={() => setShowSavedDrawer(false)} aria-label="Close"><X size={16} /></button>
          </div>
          <div className="pa-saved-grid">
            {savedList.map((fav) => (
              <button
                key={fav.id}
                type="button"
                className="pa-saved-tile"
                onClick={async () => {
                  const file = await fetchUrlAsFile(fav.largeImageURL || fav.previewURL, fav.tags || 'saved-asset');
                  await loadSourceFile(file);
                  setShowSavedDrawer(false);
                }}
              >
                <img src={fav.previewURL || fav.largeImageURL} alt={fav.tags || 'Saved asset'} />
                <span>Use</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {error && <p className="pa-err-banner">{error}</p>}
      {warnings.map((w, i) => <p key={i} className="pa-warn-banner">{w}</p>)}

      <div className="pa-grid">
        <aside className="pa-panel">
          <div className="pa-panel-head">
            <h3>Website preset</h3>
          </div>
          <div className="pa-preset-chips" style={{ marginBottom: 12 }}>
            {Object.entries(WEBKIT_PRESETS).map(([k, p]) => (
              <button
                key={k}
                type="button"
                className={`pa-preset-chip${presetKey === k ? ' is-active' : ''}`}
                onClick={() => applyPreset(k)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="pa-field">
            <label htmlFor="wk-widths">Breakpoint widths (px, comma-separated)</label>
            <input id="wk-widths" type="text" value={widthsText} onChange={(e) => setWidthsText(e.target.value)} />
          </div>

          <div className="pa-field">
            <label>Output formats</label>
            <div className="pa-preset-chips">
              {['webp', 'avif', 'jpeg'].map((f) => (
                <button key={f} type="button" className={`pa-preset-chip${formats.includes(f) ? ' is-active' : ''}`} onClick={() => toggleFormat(f)}>
                  {f.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="pa-row-2">
            <div className="pa-field">
              <label htmlFor="wk-dcrop">Desktop crop</label>
              <select id="wk-dcrop" value={desktopCrop} onChange={(e) => setDesktopCrop(e.target.value)}>
                <option value="16:9">16:9</option>
                <option value="16:10">16:10</option>
                <option value="1:1">1:1</option>
                <option value="4:3">4:3</option>
              </select>
            </div>
            <div className="pa-field">
              <label htmlFor="wk-mcrop">Mobile crop</label>
              <select id="wk-mcrop" value={mobileCrop} onChange={(e) => setMobileCrop(e.target.value)}>
                <option value="4:5">4:5</option>
                <option value="9:16">9:16</option>
                <option value="3:4">3:4</option>
                <option value="1:1">1:1</option>
              </select>
            </div>
          </div>

          <div className="pa-field">
            <label htmlFor="wk-qual">Compression quality ({quality}%)</label>
            <input id="wk-qual" type="range" min={35} max={95} value={quality} onChange={(e) => setQuality(Number(e.target.value))} />
          </div>

          <label className="pa-check"><input type="checkbox" checked={retina} onChange={(e) => setRetina(e.target.checked)} /><span>Include 2x Retina widths</span></label>
          <label className="pa-check"><input type="checkbox" checked={includeOg} onChange={(e) => setIncludeOg(e.target.checked)} /><span>Open Graph image (1200x630)</span></label>
          <label className="pa-check"><input type="checkbox" checked={includeFavicons} onChange={(e) => setIncludeFavicons(e.target.checked)} /><span>Favicon package (16px to 512px)</span></label>
          <label className="pa-check"><input type="checkbox" checked={allowUpscale} onChange={(e) => setAllowUpscale(e.target.checked)} /><span>Allow upscaling above source width</span></label>

          <div className="pa-presets-box">
            <div className="pa-panel-head" style={{ marginBottom: 8 }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>Save custom preset</span>
              {!isLoggedIn && <span className="pa-hint">Sign up to save</span>}
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input type="text" placeholder="Preset name" value={presetName} onChange={(e) => setPresetName(e.target.value)} style={{ flex: 1, minWidth: 0 }} />
              <button type="button" className="lt-btn lt-btn-secondary lt-btn-sm" onClick={handleSavePreset}><FloppyDisk size={14} /> Save</button>
            </div>
            {presets.length > 0 && (
              <div className="pa-preset-chips" style={{ marginTop: 8 }}>
                {presets.map((p) => (
                  <button key={p.id} type="button" className="pa-preset-chip" onClick={() => {
                    if (p.config.widthsText) setWidthsText(p.config.widthsText);
                    if (p.config.formats) setFormats(p.config.formats);
                    if (p.config.quality) setQuality(p.config.quality);
                  }}>{p.name}</button>
                ))}
              </div>
            )}
          </div>
        </aside>

        <div className="pa-main">
          <div className="pa-toolbar">
            <div className="pa-summary-pills">
              {sourceMeta && <span className="pa-stat">Source: <strong>{formatBytes(sourceMeta.size)}</strong></span>}
              {output && <span className="pa-stat is-good">{output.variants.length + output.crops.length + output.favicons.length + (output.ogAsset ? 1 : 0)} assets ({formatBytes(totalGeneratedBytes)})</span>}
            </div>
            <div className="pa-toolbar-actions">
              <button type="button" className="lt-btn lt-btn-primary lt-btn-md" disabled={!sourceFile || generating} onClick={handleGenerate}>
                {generating ? 'Generating assets...' : 'Generate WebKit'}
              </button>
              {output && (
                <button type="button" className="lt-btn lt-btn-secondary lt-btn-md" onClick={handleDownloadZip}>
                  <DownloadSimple size={16} /> Download ZIP
                </button>
              )}
            </div>
          </div>

          {!sourceUrl ? (
            <div className="pa-empty-state">
              <p>Upload an image or click <strong>Load sample project</strong> to select a focal point and generate responsive web assets.</p>
            </div>
          ) : (
            <div className="pa-webkit-stage">
              <div className="pa-focal-box">
                <div className="pa-focal-head">
                  <span><Crosshair size={15} /> Click image to set crop focal point ({Math.round(focal.x * 100)}%, {Math.round(focal.y * 100)}%)</span>
                </div>
                <div
                  className="pa-focal-img-wrap"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
                    setFocal({ x, y });
                  }}
                >
                  <img src={sourceUrl} alt="Focal point preview" />
                  <span className="pa-focal-dot" style={{ left: `${focal.x * 100}%`, top: `${focal.y * 100}%` }} />
                </div>
              </div>

              {output && (
                <>
                  <div className="pa-variants-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr><th>Asset</th><th>Format</th><th>Dimensions</th><th>Size</th></tr>
                      </thead>
                      <tbody>
                        {output.variants.map((v) => (
                          <tr key={v.path}>
                            <td>{v.filename}</td>
                            <td>{v.format.toUpperCase()}</td>
                            <td>{v.width}x{v.height}</td>
                            <td>{formatBytes(v.bytes)}</td>
                          </tr>
                        ))}
                        {output.crops.map((c) => (
                          <tr key={c.path}>
                            <td>{c.label}</td>
                            <td>WEBP</td>
                            <td>{c.width}x{c.height}</td>
                            <td>{formatBytes(c.bytes)}</td>
                          </tr>
                        ))}
                        {output.ogAsset && (
                          <tr>
                            <td>Open Graph</td>
                            <td>JPEG</td>
                            <td>1200x630</td>
                            <td>{formatBytes(output.ogAsset.bytes)}</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="pa-code-box">
                    <div className="pa-code-head">
                      <div className="pa-preset-chips">
                        {[
                          { id: 'picture', label: 'HTML <picture>' },
                          { id: 'srcset', label: 'srcset' },
                          { id: 'react', label: 'React JSX' },
                          { id: 'manifest', label: 'manifest.json' },
                        ].map((t) => (
                          <button key={t.id} type="button" className={`pa-preset-chip${codeTab === t.id ? ' is-active' : ''}`} onClick={() => setCodeTab(t.id)}>
                            {t.label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="lt-btn lt-btn-secondary lt-btn-sm"
                        onClick={() => handleCopy(codeTab, codeTab === 'picture' ? output.snippets.pictureHtml : codeTab === 'srcset' ? output.snippets.srcsetHtml : codeTab === 'react' ? output.snippets.reactJsx : output.snippets.manifest)}
                      >
                        {copiedTab === codeTab ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy</>}
                      </button>
                    </div>
                    <pre className="pa-code-pre">
                      {codeTab === 'picture' ? output.snippets.pictureHtml : codeTab === 'srcset' ? output.snippets.srcsetHtml : codeTab === 'react' ? output.snippets.reactJsx : output.snippets.manifest}
                    </pre>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
