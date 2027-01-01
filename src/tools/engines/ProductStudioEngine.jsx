import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import JSZip from 'jszip';
import {
  UploadSimple,
  DownloadSimple,
  Trash,
  Sparkle,
  FolderSimple,
  X,
  CheckCircle,
  WarningCircle,
  ArrowClockwise,
  FloppyDisk,
} from '@phosphor-icons/react';
import { AppContext } from '../../context/AppContext';
import { saveBlob } from '../ToolShell';
import {
  formatBytes,
  decodeImageSafe,
  encodeCanvas,
  drawToCanvas,
  formatOutputName,
  runWithConcurrency,
  loadToolPresets,
  saveToolPreset,
  fetchUrlAsFile,
  baseName,
} from './batch-pipeline';

const MODEL_URL = 'https://huggingface.co/tomjackson2023/rembg/resolve/main/u2netp.onnx';
const MODEL_SIZE = 320;
let sessionPromise = null;

async function getOrtSession() {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const ort = await import('onnxruntime-web/wasm');
      ort.env.wasm.numThreads = 1;
      return ort.InferenceSession.create(MODEL_URL, { executionProviders: ['wasm'] });
    })();
  }
  return sessionPromise;
}

async function segmentForegroundCanvas(img) {
  const ort = await import('onnxruntime-web/wasm');
  const session = await getOrtSession();

  const small = drawToCanvas(img, MODEL_SIZE, MODEL_SIZE);
  const { data } = small.getContext('2d').getImageData(0, 0, MODEL_SIZE, MODEL_SIZE);
  const mean = [0.485, 0.456, 0.406];
  const std = [0.229, 0.224, 0.225];
  const floats = new Float32Array(3 * MODEL_SIZE * MODEL_SIZE);
  for (let i = 0; i < MODEL_SIZE * MODEL_SIZE; i++) {
    floats[i] = (data[i * 4] / 255 - mean[0]) / std[0];
    floats[MODEL_SIZE * MODEL_SIZE + i] = (data[i * 4 + 1] / 255 - mean[1]) / std[1];
    floats[2 * MODEL_SIZE * MODEL_SIZE + i] = (data[i * 4 + 2] / 255 - mean[2]) / std[2];
  }
  const input = new ort.Tensor('float32', floats, [1, 3, MODEL_SIZE, MODEL_SIZE]);
  const results = await session.run({ [session.inputNames[0]]: input });
  const mask = results[session.outputNames[0]].data;

  const maskSmall = document.createElement('canvas');
  maskSmall.width = MODEL_SIZE;
  maskSmall.height = MODEL_SIZE;
  const maskImg = maskSmall.getContext('2d').createImageData(MODEL_SIZE, MODEL_SIZE);
  let min = 1;
  let max = 0;
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] < min) min = mask[i];
    if (mask[i] > max) max = mask[i];
  }
  const range = max - min || 1;
  for (let i = 0; i < MODEL_SIZE * MODEL_SIZE; i++) {
    const alpha = Math.round(((mask[i] - min) / range) * 255);
    maskImg.data[i * 4] = 255;
    maskImg.data[i * 4 + 1] = 255;
    maskImg.data[i * 4 + 2] = 255;
    maskImg.data[i * 4 + 3] = alpha > 24 ? alpha : 0;
  }
  maskSmall.getContext('2d').putImageData(maskImg, 0, 0);

  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const cutout = document.createElement('canvas');
  cutout.width = w;
  cutout.height = h;
  const ctx = cutout.getContext('2d');
  ctx.drawImage(maskSmall, 0, 0, MODEL_SIZE, MODEL_SIZE, 0, 0, w, h);
  ctx.globalCompositeOperation = 'source-in';
  ctx.drawImage(img, 0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
  return cutout;
}

function findAlphaBounds(canvas) {
  const { width, height } = canvas;
  const data = canvas.getContext('2d').getImageData(0, 0, width, height).data;
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  let found = false;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }
  if (!found) return { x: 0, y: 0, w: width, h: height };
  return { x: minX, y: minY, w: Math.max(1, maxX - minX + 1), h: Math.max(1, maxY - minY + 1) };
}

export default function ProductStudioEngine() {
  const { hasPro, isLoggedIn, favorites, toggleAuthModal } = useContext(AppContext);
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [removeBg, setRemoveBg] = useState(true);
  const [bgMode, setBgMode] = useState('white'); // 'transparent' | 'white' | 'studio' | 'custom'
  const [customBg, setCustomBg] = useState('#F3F4F6');
  const [sizePx, setSizePx] = useState(1000);
  const [paddingPct, setPaddingPct] = useState(12);
  const [shadowMode, setShadowMode] = useState('soft'); // 'none' | 'soft' | 'ambient'
  const [format, setFormat] = useState('webp'); // 'webp' | 'png' | 'jpeg'
  const [skuPrefix, setSkuPrefix] = useState('SKU');
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [zipBusy, setZipBusy] = useState(false);
  const [presets, setPresets] = useState(() => loadToolPresets('product-studio'));
  const [presetName, setPresetName] = useState('');
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);

  const fileRef = useRef(null);
  const abortRef = useRef(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => () => {
    itemsRef.current.forEach((it) => {
      if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
      if (it.outputUrl) URL.revokeObjectURL(it.outputUrl);
    });
  }, []);

  const addFiles = useCallback((fileList) => {
    const arr = Array.from(fileList || []).filter(Boolean);
    if (!arr.length) return;
    setItems((prev) => [
      ...prev,
      ...arr.map((file, idx) => {
        const num = prev.length + idx + 1;
        return {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${idx}`,
          file,
          name: file.name || `product-${num}.jpg`,
          sku: `${skuPrefix}-${String(num).padStart(3, '0')}`,
          size: file.size || 0,
          previewUrl: file.type?.startsWith('image/') ? URL.createObjectURL(file) : null,
          status: 'pending',
          error: '',
          outputBlob: null,
          outputUrl: null,
          outputName: '',
          outputSize: 0,
        };
      }),
    ]);
  }, [skuPrefix]);

  useEffect(() => {
    const imgUrl = searchParams.get('img');
    if (!imgUrl) return;
    fetchUrlAsFile(imgUrl, searchParams.get('title') || 'product-item')
      .then((file) => addFiles([file]))
      .catch(() => {});
  }, [searchParams, addFiles]);

  const removeItem = (id) => {
    setItems((prev) => {
      const target = prev.find((x) => x.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      if (target?.outputUrl) URL.revokeObjectURL(target.outputUrl);
      return prev.filter((x) => x.id !== id);
    });
  };

  const processOne = async (entry) => {
    setItems((prev) => prev.map((it) => (it.id === entry.id ? { ...it, status: 'processing', error: '' } : it)));
    try {
      const decoded = await decodeImageSafe(entry.file);
      const subjectCanvas = removeBg
        ? await segmentForegroundCanvas(decoded.img)
        : drawToCanvas(decoded.img, decoded.width, decoded.height);

      const bounds = removeBg
        ? findAlphaBounds(subjectCanvas)
        : { x: 0, y: 0, w: subjectCanvas.width, h: subjectCanvas.height };

      const targetSize = Math.max(256, Math.min(3000, Number(sizePx) || 1000));
      const pad = Math.round((targetSize * Math.max(0, Math.min(35, paddingPct))) / 100);
      const innerSize = Math.max(64, targetSize - pad * 2);
      const scale = Math.min(innerSize / bounds.w, innerSize / bounds.h);
      const drawW = Math.round(bounds.w * scale);
      const drawH = Math.round(bounds.h * scale);
      const dx = Math.round((targetSize - drawW) / 2);
      const dy = Math.round((targetSize - drawH) / 2);

      const outCanvas = document.createElement('canvas');
      outCanvas.width = targetSize;
      outCanvas.height = targetSize;
      const ctx = outCanvas.getContext('2d');

      const effectiveFormat = bgMode === 'transparent' && format === 'jpeg' ? 'png' : format;
      if (bgMode !== 'transparent') {
        ctx.fillStyle = bgMode === 'white' ? '#FFFFFF' : bgMode === 'studio' ? '#F7F8FA' : customBg;
        ctx.fillRect(0, 0, targetSize, targetSize);
      }

      if (shadowMode === 'soft') {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
        ctx.filter = `blur(${Math.max(8, Math.round(targetSize * 0.018))}px)`;
        ctx.beginPath();
        ctx.ellipse(targetSize / 2, dy + drawH - Math.round(targetSize * 0.01), drawW * 0.36, Math.max(8, drawH * 0.05), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (shadowMode === 'ambient') {
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
        ctx.shadowBlur = Math.round(targetSize * 0.035);
        ctx.shadowOffsetY = Math.round(targetSize * 0.015);
        ctx.drawImage(subjectCanvas, bounds.x, bounds.y, bounds.w, bounds.h, dx, dy, drawW, drawH);
        ctx.restore();
      }

      if (shadowMode !== 'ambient') {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(subjectCanvas, bounds.x, bounds.y, bounds.w, bounds.h, dx, dy, drawW, drawH);
      }

      const mime = effectiveFormat === 'png' ? 'image/png' : effectiveFormat === 'jpeg' ? 'image/jpeg' : 'image/webp';
      const blob = await encodeCanvas(outCanvas, mime, 0.88);
      const outName = formatOutputName('{sku}-{width}x{height}', {
        name: baseName(entry.name),
        sku: entry.sku || baseName(entry.name),
        width: targetSize,
        height: targetSize,
        ext: effectiveFormat === 'jpeg' ? 'jpg' : effectiveFormat,
      });

      const outUrl = URL.createObjectURL(blob);
      setItems((prev) => prev.map((it) => {
        if (it.id !== entry.id) return it;
        if (it.outputUrl) URL.revokeObjectURL(it.outputUrl);
        return {
          ...it,
          status: 'done',
          error: '',
          outputBlob: blob,
          outputUrl: outUrl,
          sellerReady: removeBg && bgMode==='white' && shadowMode==='none' && targetSize===2000 && format==='jpeg' && Number(paddingPct)===7,
          outputName: outName,
          outputSize: blob.size,
        };
      }));
    } catch (err) {
      setItems((prev) => prev.map((it) => (
        it.id === entry.id ? { ...it, status: 'error', error: err?.message || 'Processing failed.' } : it
      )));
    } finally {
      setProgress((p) => ({ ...p, done: p.done + 1 }));
    }
  };

  const runStudio = async (onlyFailed = false) => {
    const queue = onlyFailed ? items.filter((it) => it.status === 'error') : items;
    if (!queue.length) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true);
    setProgress({ done: 0, total: queue.length });
    try {
      await runWithConcurrency(queue, 2, async (entry) => {
        await processOne(entry);
      }, controller.signal);
      window.dispatchEvent(new CustomEvent('pikfinder:task-completed'));
    } catch (err) {
      if (err?.name !== 'AbortError') console.error(err);
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  };

  const [sellerMessage,setSellerMessage]=useState('');
  async function sellerZip(){
    if(!hasPro||running||zipBusy)return;
    const ready=items.filter(it=>it.status==='done'&&it.outputBlob&&it.sellerReady);
    if(!ready.length||ready.length!==items.length){
      setSellerMessage('Apply the seller preset and process the full batch first.');return;
    }
    setZipBusy(true);setSellerMessage('');
    try{
      const zip=new JSZip();
      const canvas=document.createElement('canvas');
      canvas.width=1080;canvas.height=1080;
      const ctx=canvas.getContext('2d');
      for(const [i,it] of ready.entries()){
        const file=String(i+1).padStart(3,'0')+'-'+it.outputName.replace(/[^A-Za-z0-9_.-]/g,'_').replace(/\.[^.]+$/,'')+'.jpg';
        zip.file('Amazon-2000/'+file,it.outputBlob);
        const bitmap=await createImageBitmap(it.outputBlob);
        ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,0,0,1080,1080);bitmap.close();
        const jpg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94));
        if(!jpg)throw Error('JPEG encoding failed');
        zip.file('Meesho-1080/'+file,jpg);
      }
      saveBlob(await zip.generateAsync({type:'blob'}),'seller-photos.zip');
    }catch{setSellerMessage('Cannot create this ZIP. Try a smaller batch.')}
    finally{setZipBusy(false)}
  }

  const handleDownloadZip = async () => {
    const ready = items.filter((it) => it.status === 'done' && it.outputBlob);
    if (!ready.length) return;
    setZipBusy(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder('product-studio');
      ready.forEach((it) => folder.file(it.outputName, it.outputBlob));
      const blob = await zip.generateAsync({ type: 'blob' });
      saveBlob(blob, `pikfinder-products-${new Date().toISOString().slice(0, 10)}.zip`);
      window.dispatchEvent(new CustomEvent('pikfinder:downloaded'));
    } finally {
      setZipBusy(false);
    }
  };

  const handleLoadSample = async () => {
    const f = await fetchUrlAsFile('/demos/amber.jpg', 'amber-perfume');
    addFiles([f]);
  };

  const handleSavePreset = () => {
    if (!isLoggedIn) {
      toggleAuthModal('signup');
      return;
    }
    const clean = presetName.trim();
    if (!clean) return;
    setPresets(saveToolPreset('product-studio', clean, { removeBg, bgMode, customBg, sizePx, paddingPct, shadowMode, format, skuPrefix }));
    setPresetName('');
  };

  const stats = useMemo(() => ({
    doneCount: items.filter((x) => x.status === 'done').length,
    failedCount: items.filter((x) => x.status === 'error').length,
  }), [items]);

  const savedList = Array.isArray(favorites) ? favorites.filter(Boolean).slice(0, 12) : [];

  return (
    <div className="pa-workspace">
      <div className="pa-dropzone">
        <input
          ref={fileRef}
          type="file"
          multiple
          accept="image/*,.heic,.heif,.avif,.webp"
          className="sr-only"
          onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
        />
        <div className="pa-dropzone-content">
          <UploadSimple size={28} className="pa-dropzone-icon" aria-hidden="true" />
          <div>
            <strong>Upload product photos for batch studio prep</strong>
            <p>Remove backgrounds in-browser, center items with consistent padding, add studio shadows, and export SKU-named squares.</p>
          </div>
        </div>
        <div className="pa-dropzone-actions">
          <button type="button" className="lt-btn lt-btn-primary lt-btn-md" onClick={() => fileRef.current?.click()}>
            Add product photos
          </button>
          <button type="button" className="lt-btn lt-btn-secondary lt-btn-sm" onClick={() => setShowSavedDrawer((v) => !v)}>
            <FolderSimple size={15} /> From Saved ({savedList.length})
          </button>
          <button type="button" className="lt-btn lt-btn-tertiary lt-btn-sm" onClick={handleLoadSample}>
            <Sparkle size={15} /> Load sample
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
                  const file = await fetchUrlAsFile(fav.largeImageURL || fav.previewURL, fav.tags || 'product');
                  addFiles([file]);
                  setShowSavedDrawer(false);
                }}
              >
                <img src={fav.previewURL || fav.largeImageURL} alt={fav.tags || 'Saved asset'} />
                <span>Add</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="pa-grid">
        <aside className="pa-panel">
          <div className="pa-panel-head">
            <h3>Product studio settings</h3>
          </div>

          <label className="pa-check">
            <input type="checkbox" checked={removeBg} onChange={(e) => setRemoveBg(e.target.checked)} />
            <span>Remove background automatically (AI cutout)</span>
          </label>

          <div className="pa-field">
            <label htmlFor="ps-bg">Background</label>
            <select id="ps-bg" value={bgMode} onChange={(e) => setBgMode(e.target.value)}>
              <option value="white">Pure white (#FFFFFF)</option>
              <option value="transparent">Transparent (PNG / WebP)</option>
              <option value="studio">Studio light (#F7F8FA)</option>
              <option value="custom">Custom color</option>
            </select>
          </div>

          {bgMode === 'custom' && (
            <div className="pa-field">
              <label htmlFor="ps-color">Custom background color</label>
              <input id="ps-color" type="color" value={customBg} onChange={(e) => setCustomBg(e.target.value)} style={{ height: 40, padding: 4 }} />
            </div>
          )}

          <div className="pa-field">
            <strong>Seller pack · Creator Pro</strong>
            <p>White background, no shadow, 2000 px Amazon and 1080 px Meesho squares. Check listing requirements for your category.</p>
            {hasPro?<><button type="button" className="lt-btn lt-btn-secondary" disabled={running||zipBusy} onClick={()=>{
              setRemoveBg(true);setBgMode('white');setSizePx(2000);setFormat('jpeg');setPaddingPct(7);setShadowMode('none');
              setSellerMessage('Process all products, then download both sizes below.');
            }}>Apply seller preset</button>
            <button type="button" className="lt-btn lt-btn-secondary" disabled={running||zipBusy} onClick={sellerZip}>Download both sizes</button>
            <span role="status">{sellerMessage}</span></>:<Link to="/pricing">View Creator Pro pricing</Link>}
          </div>
          <div className="pa-row-2">
            <div className="pa-field">
              <label htmlFor="ps-size">Square size (px)</label>
              <select id="ps-size" value={sizePx} onChange={(e) => setSizePx(Number(e.target.value))}>
                <option value={800}>800 x 800</option>
                <option value={1000}>1000 x 1000</option>
                <option value={1500}>1500 x 1500</option>
                <option value={2000}>2000 x 2000</option>
              </select>
            </div>
            <div className="pa-field">
              <label htmlFor="ps-fmt">Format</label>
              <select id="ps-fmt" value={format} onChange={(e) => setFormat(e.target.value)}>
                <option value="webp">WebP</option>
                <option value="png">PNG</option>
                <option value="jpeg">JPEG</option>
              </select>
            </div>
          </div>

          <div className="pa-field">
            <label htmlFor="ps-pad">Consistent padding ({paddingPct}%)</label>
            <input id="ps-pad" type="range" min={4} max={28} value={paddingPct} onChange={(e) => setPaddingPct(Number(e.target.value))} />
          </div>

          <div className="pa-field">
            <label htmlFor="ps-shadow">Shadow</label>
            <select id="ps-shadow" value={shadowMode} onChange={(e) => setShadowMode(e.target.value)}>
              <option value="soft">Soft floor shadow</option>
              <option value="ambient">Studio ambient drop shadow</option>
              <option value="none">No shadow</option>
            </select>
          </div>

          <div className="pa-field">
            <label htmlFor="ps-sku">Default SKU prefix</label>
            <input id="ps-sku" type="text" value={skuPrefix} onChange={(e) => setSkuPrefix(e.target.value)} />
          </div>

          <div className="pa-presets-box">
            <div className="pa-panel-head" style={{ marginBottom: 8 }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>Reusable presets</span>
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
                    if (p.config.bgMode) setBgMode(p.config.bgMode);
                    if (p.config.sizePx) setSizePx(p.config.sizePx);
                    if (p.config.paddingPct !== undefined) setPaddingPct(p.config.paddingPct);
                    if (p.config.shadowMode) setShadowMode(p.config.shadowMode);
                    if (p.config.format) setFormat(p.config.format);
                  }}>{p.name}</button>
                ))}
              </div>
            )}
          </div>
        </aside>

        <div className="pa-main">
          <div className="pa-toolbar">
            <div className="pa-summary-pills">
              <span className="pa-stat"><strong>{items.length}</strong> products</span>
              {stats.doneCount > 0 && <span className="pa-stat is-good">{stats.doneCount} studio-ready</span>}
            </div>
            <div className="pa-toolbar-actions">
              {stats.failedCount > 0 && !running && (
                <button type="button" className="lt-btn lt-btn-secondary lt-btn-sm" onClick={() => runStudio(true)}>
                  <ArrowClockwise size={14} /> Retry failed
                </button>
              )}
              {running ? (
                <button type="button" className="lt-btn lt-btn-destructive lt-btn-md" onClick={() => abortRef.current?.abort()}>
                  Cancel ({progress.done}/{progress.total})
                </button>
              ) : (
                <button type="button" className="lt-btn lt-btn-primary lt-btn-md" disabled={!items.length} onClick={() => runStudio(false)}>
                  Process {items.length > 0 ? `${items.length} products` : 'studio batch'}
                </button>
              )}
              {stats.doneCount > 0 && (
                <button type="button" className="lt-btn lt-btn-secondary lt-btn-md" disabled={zipBusy} onClick={handleDownloadZip}>
                  <DownloadSimple size={16} /> {zipBusy ? 'Zipping...' : 'Download ZIP'}
                </button>
              )}
            </div>
          </div>

          {items.length === 0 ? (
            <div className="pa-empty-state">
              <p>Add product photos or click <strong>Load sample</strong> to test AI cutout, centering, shadows, and SKU batch export.</p>
            </div>
          ) : (
            <div className="pa-file-list">
              {items.map((it) => (
                <div key={it.id} className={`pa-file-row is-${it.status}`}>
                  <div className="pa-file-main">
                    <div className="pa-thumb pa-thumb-checker">
                      {it.outputUrl || it.previewUrl ? (
                        <img src={it.outputUrl || it.previewUrl} alt={it.name} />
                      ) : (
                        <span>SKU</span>
                      )}
                    </div>
                    <div className="pa-file-info">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <input
                          type="text"
                          value={it.sku}
                          aria-label={`SKU for ${it.name}`}
                          onChange={(e) => setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, sku: e.target.value } : x)))}
                          className="pa-sku-inline"
                        />
                        <span className="pa-file-meta">{it.outputName || it.name}</span>
                      </div>
                      <div className="pa-file-meta">
                        <span>{formatBytes(it.size)}</span>
                        {it.status === 'done' && <span>-&gt; {formatBytes(it.outputSize)} ({sizePx}x{sizePx})</span>}
                        {it.status === 'processing' && <span>Segmenting &amp; centering...</span>}
                        {it.status === 'error' && <span className="pa-err-text"><WarningCircle size={13} /> {it.error}</span>}
                      </div>
                    </div>
                    <div className="pa-file-actions">
                      {it.status === 'done' && it.outputBlob && (
                        <>
                          <button
                            type="button"
                            className="lt-btn lt-btn-secondary lt-btn-sm"
                            onClick={() => {
                              saveBlob(it.outputBlob, it.outputName);
                              window.dispatchEvent(new CustomEvent('pikfinder:downloaded'));
                            }}
                          >
                            <DownloadSimple size={14} /> Save
                          </button>
                          <Link to={`/studio?img=${encodeURIComponent(it.outputUrl)}`} className="lt-btn lt-btn-tertiary lt-btn-sm">
                            Studio
                          </Link>
                        </>
                      )}
                      {it.status === 'done' && <CheckCircle size={16} weight="fill" style={{ color: 'var(--success)' }} />}
                      <button type="button" className="pa-icon-btn" aria-label={`Remove ${it.name}`} onClick={() => removeItem(it.id)}>
                        <Trash size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
