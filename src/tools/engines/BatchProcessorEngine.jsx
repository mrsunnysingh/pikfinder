import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import JSZip from 'jszip';
import {
  UploadSimple,
  DownloadSimple,
  Trash,
  ArrowClockwise,
  X,
  FolderSimple,
  Sparkle,
  SlidersHorizontal,
  CheckCircle,
  WarningCircle,
  FloppyDisk,
} from '@phosphor-icons/react';
import { AppContext } from '../../context/AppContext';
import { saveBlob } from '../ToolShell';
import {
  SUPPORTED_FORMATS,
  formatBytes,
  mimeFromFormat,
  extFromMime,
  decodeImageSafe,
  encodeCanvas,
  computeTargetDimensions,
  scaleImageHQ,
  compressToTarget,
  applyTextWatermark,
  formatOutputName,
  runWithConcurrency,
  loadToolPresets,
  saveToolPreset,
  fetchUrlAsFile,
} from './batch-pipeline';

const DEFAULT_SETTINGS = {
  format: 'webp',
  quality: 82,
  targetKB: '',
  resizeMode: 'max-width', // 'original' | 'max-width' | 'exact'
  maxWidth: 1920,
  exactWidth: 1200,
  exactHeight: 800,
  allowUpscale: false,
  stripMetadata: true,
  namingPattern: '{name}-{width}x{height}',
  watermarkText: '',
  watermarkPosition: 'bottom-right',
  watermarkOpacity: 0.35,
};

const DELIVERY_PRESETS = [
  {label:'Website',maxWidth:1920,quality:82,format:'webp'},
  {label:'Product catalog',maxWidth:1600,quality:90,format:'webp'},
  {label:'Email',maxWidth:800,quality:78,format:'jpeg'}
];

export default function BatchProcessorEngine() {
  const { isLoggedIn, favorites, toggleAuthModal } = useContext(AppContext);
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [presets, setPresets] = useState(() => loadToolPresets('batch-processor'));
  const [presetName, setPresetName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [zipBusy, setZipBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);

  const fileInputRef = useRef(null);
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
    const mapped = arr.map((file, idx) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${idx}`,
      file,
      name: file.name || `pasted-image-${idx + 1}.png`,
      size: file.size || 0,
      previewUrl: file.type?.startsWith('image/') ? URL.createObjectURL(file) : null,
      status: 'pending', // 'pending' | 'processing' | 'done' | 'error'
      error: '',
      outputBlob: null,
      outputUrl: null,
      outputName: '',
      outputSize: 0,
      outputWidth: 0,
      outputHeight: 0,
      override: { format: '', maxWidth: '', customName: '' },
    }));
    setItems((prev) => [...prev, ...mapped]);
  }, []);

  // Support ?img= URL handoff from Search or Studio
  useEffect(() => {
    const imgUrl = searchParams.get('img');
    if (!imgUrl) return;
    fetchUrlAsFile(imgUrl, searchParams.get('title') || 'pikfinder-asset')
      .then((file) => addFiles([file]))
      .catch(() => { /* ignore invalid handoff */ });
  }, [searchParams, addFiles]);

  // Paste from clipboard support
  useEffect(() => {
    const onPaste = (e) => {
      const files = [];
      for (const item of e.clipboardData?.items || []) {
        if (item.kind === 'file') {
          const f = item.getAsFile();
          if (f) files.push(f);
        }
      }
      if (files.length) addFiles(files);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [addFiles]);

  const removeItem = (id) => {
    setItems((prev) => {
      const target = prev.find((x) => x.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      if (target?.outputUrl) URL.revokeObjectURL(target.outputUrl);
      return prev.filter((x) => x.id !== id);
    });
  };

  const clearAll = () => {
    if (running) return;
    items.forEach((it) => {
      if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
      if (it.outputUrl) URL.revokeObjectURL(it.outputUrl);
    });
    setItems([]);
    setProgress({ done: 0, total: 0 });
  };

  const updateOverride = (id, patch) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, override: { ...it.override, ...patch } } : it)));
  };

  const processOne = async (entry, idx) => {
    setItems((prev) => prev.map((it) => (it.id === entry.id ? { ...it, status: 'processing', error: '' } : it)));
    try {
      const decoded = await decodeImageSafe(entry.file);
      const ov = entry.override || {};
      const fmt = ov.format || settings.format;
      const targetMime = mimeFromFormat(fmt, decoded.mime);
      const maxW = ov.maxWidth ? Number(ov.maxWidth) : settings.maxWidth;

      let dims = { width: decoded.width, height: decoded.height };
      if (settings.resizeMode === 'max-width' || ov.maxWidth) {
        dims = computeTargetDimensions(decoded.width, decoded.height, {
          maxWidth: maxW > 0 ? maxW : decoded.width,
          allowUpscale: settings.allowUpscale,
        });
      } else if (settings.resizeMode === 'exact') {
        dims = computeTargetDimensions(decoded.width, decoded.height, {
          exactWidth: Number(settings.exactWidth) || decoded.width,
          exactHeight: Number(settings.exactHeight) || decoded.height,
          allowUpscale: settings.allowUpscale,
        });
      }

      const canvas = scaleImageHQ(decoded.img, dims.width, dims.height);
      if (settings.watermarkText.trim()) {
        applyTextWatermark(canvas, {
          text: settings.watermarkText,
          opacity: settings.watermarkOpacity,
          position: settings.watermarkPosition,
        });
      }

      let outBlob;
      let outW = canvas.width;
      let outH = canvas.height;
      const kb = Number(settings.targetKB);

      if (kb > 0 && ['image/jpeg', 'image/webp'].includes(targetMime)) {
        const res = await compressToTarget(canvas, kb, targetMime);
        outBlob = res.blob;
        outW = res.width;
        outH = res.height;
      } else {
        outBlob = await encodeCanvas(canvas, targetMime, settings.quality / 100);
      }

      const ext = extFromMime(targetMime, entry.name);
      const outName = ov.customName?.trim()
        ? `${ov.customName.trim().replace(/\.[^/.]+$/, '')}.${ext}`
        : formatOutputName(settings.namingPattern, {
            name: entry.name,
            index: idx + 1,
            width: outW,
            height: outH,
            ext,
          });

      const outUrl = URL.createObjectURL(outBlob);
      setItems((prev) => prev.map((it) => {
        if (it.id !== entry.id) return it;
        if (it.outputUrl) URL.revokeObjectURL(it.outputUrl);
        return {
          ...it,
          status: 'done',
          error: '',
          outputBlob: outBlob,
          outputUrl: outUrl,
          outputName: outName,
          outputSize: outBlob.size,
          outputWidth: outW,
          outputHeight: outH,
        };
      }));
    } catch (err) {
      setItems((prev) => prev.map((it) => (
        it.id === entry.id
          ? { ...it, status: 'error', error: err?.message || 'Processing failed.' }
          : it
      )));
    } finally {
      setProgress((p) => ({ ...p, done: p.done + 1 }));
    }
  };

  const runBatch = async (onlyFailed = false) => {
    const queue = onlyFailed ? items.filter((it) => it.status === 'error') : items;
    if (!queue.length) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true);
    setProgress({ done: 0, total: queue.length });

    try {
      await runWithConcurrency(queue, 3, async (entry, i) => {
        await processOne(entry, i);
      }, controller.signal);
      window.dispatchEvent(new CustomEvent('pikfinder:task-completed'));
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error('Batch run error:', err);
      }
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  };

  function applyDeliveryPreset({format,maxWidth,quality}){
    if(running||zipBusy)return;
    setSettings(prev=>({...prev,format,maxWidth,quality,resizeMode:'max-width',allowUpscale:false,targetKB:''}));
    for(const it of items) if(it.outputUrl) URL.revokeObjectURL(it.outputUrl);
    setItems(prev=>prev.map(it=>({...it,status:'pending',error:'',outputBlob:null,outputUrl:null,outputName:'',outputSize:0,outputWidth:0,outputHeight:0})));
    setProgress({done:0,total:0});
  }

  const cancelBatch = () => {
    abortRef.current?.abort();
    setRunning(false);
  };

  const handleDownloadZip = async () => {
    const ready = items.filter((it) => it.status === 'done' && it.outputBlob);
    if (!ready.length) return;
    setZipBusy(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder('pikfinder-batch');
      const usedNames = new Set();
      const report=[];

      ready.forEach((it) => {
        let name = it.outputName || `image-${it.id}.webp`;
        name=name.replace(/[\\/:*?"<>|]/g,'-').replace(/^\.+/,'image-');
        const dot=name.lastIndexOf('.');
        const stem=dot>0?name.slice(0,dot):name;
        const suffix=dot>0?name.slice(dot):'';
        let serial=2;
        while(usedNames.has(name.toLowerCase())) name=stem+'-'+(serial++)+suffix;
        usedNames.add(name.toLowerCase());
        report.push({input:it.name,output:name,width:it.outputWidth,height:it.outputHeight,inputBytes:it.size,outputBytes:it.outputBlob.size});
        folder.file(name, it.outputBlob);
      });
      zip.file('export-report.json',JSON.stringify({exported:report,omitted:items.filter(it=>it.status!=='done').map(it=>({input:it.name,status:it.status}))},null,2));
      const blob = await zip.generateAsync({ type: 'blob' });
      saveBlob(blob, `pikfinder-batch-${new Date().toISOString().slice(0, 10)}.zip`);
      window.dispatchEvent(new CustomEvent('pikfinder:downloaded'));
    } finally {
      setZipBusy(false);
    }
  };

  const handleSavePreset = () => {
    if (!isLoggedIn) {
      toggleAuthModal('signup');
      return;
    }
    const clean = presetName.trim();
    if (!clean) return;
    const next = saveToolPreset('batch-processor', clean, settings);
    setPresets(next);
    setPresetName('');
  };

  const handleImportSaved = async (fav) => {
    const url = fav.largeImageURL || fav.previewURL;
    if (!url) return;
    try {
      const file = await fetchUrlAsFile(url, fav.tags || 'saved-asset');
      addFiles([file]);
      setShowSavedDrawer(false);
    } catch {
      /* ignore */
    }
  };

  const handleLoadSamples = async () => {
    const samples = [
      { url: '/demos/poppy.jpg', title: 'orange-poppies' },
      { url: '/demos/terrace.jpg', title: 'seaside-terrace' },
    ];
    const files = await Promise.all(samples.map((s) => fetchUrlAsFile(s.url, s.title).catch(() => null)));
    addFiles(files.filter(Boolean));
  };

  const stats = useMemo(() => {
    const doneItems = items.filter((it) => it.status === 'done');
    const failedCount = items.filter((it) => it.status === 'error').length;
    const totalBefore = doneItems.reduce((acc, it) => acc + it.size, 0);
    const totalAfter = doneItems.reduce((acc, it) => acc + it.outputSize, 0);
    const saved = Math.max(0, totalBefore - totalAfter);
    const pct = totalBefore > 0 ? Math.round((saved / totalBefore) * 100) : 0;
    return { doneCount: doneItems.length, failedCount, totalBefore, totalAfter, saved, pct };
  }, [items]);

  const savedList = Array.isArray(favorites) ? favorites.filter(Boolean).slice(0, 12) : [];

  return (
    <div className="pa-workspace">
      {/* Top Action / Dropzone Bar */}
      <div
        className={`pa-dropzone${dragging ? ' is-dragging' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.heic,.heif,.avif,.webp"
          className="sr-only"
          onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
        />
        <div className="pa-dropzone-content">
          <UploadSimple size={28} weight="regular" className="pa-dropzone-icon" aria-hidden="true" />
          <div>
            <strong>Drop images here, click to browse, or paste from clipboard</strong>
            <p>Supports JPG, PNG, WebP, AVIF, HEIC, SVG. Processed locally in your browser with bounded concurrency.</p>
          </div>
        </div>
        <div className="pa-dropzone-actions">
          <button type="button" className="lt-btn lt-btn-primary lt-btn-md" onClick={() => fileInputRef.current?.click()}>
            Add images
          </button>
          <button type="button" className="lt-btn lt-btn-secondary lt-btn-sm" onClick={() => setShowSavedDrawer((v) => !v)}>
            <FolderSimple size={15} /> From Saved ({savedList.length})
          </button>
          <button type="button" className="lt-btn lt-btn-tertiary lt-btn-sm" onClick={handleLoadSamples}>
            <Sparkle size={15} /> Load samples
          </button>
        </div>
      </div>

      {showSavedDrawer && (
        <div className="pa-saved-drawer">
          <div className="pa-saved-head">
            <span>Import from Saved &amp; Collections</span>
            <button type="button" className="pa-icon-btn" onClick={() => setShowSavedDrawer(false)} aria-label="Close">
              <X size={16} />
            </button>
          </div>
          {savedList.length === 0 ? (
            <p className="pa-muted">No saved assets yet. Save photos in <Link to="/search">Discover</Link> to import them here.</p>
          ) : (
            <div className="pa-saved-grid">
              {savedList.map((fav) => (
                <button key={fav.id} type="button" className="pa-saved-tile" onClick={() => handleImportSaved(fav)}>
                  <img src={fav.previewURL || fav.largeImageURL} alt={fav.tags || 'Saved asset'} />
                  <span>Add</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="pa-grid">
        {/* Left: Settings Panel */}
        <aside className="pa-panel">
          <div className="pa-panel-head">
            <h3><SlidersHorizontal size={16} /> Batch settings</h3>
            <span className="pa-meta-tag">EXIF stripped</span>
          </div>

          <div className="pa-field">
            <strong>Delivery presets</strong>
            <div style={{display:'grid',gap:6,marginBlock:8}}>
              {DELIVERY_PRESETS.map(p=><button key={p.label} type="button" disabled={running||zipBusy} className="pa-preset-chip" style={{display:'flex',justifyContent:'space-between',padding:10,flexWrap:'wrap'}} onClick={()=>applyDeliveryPreset(p)}>
                <strong>{p.label}</strong><span>{p.maxWidth}px / {p.format.toUpperCase()} / {p.quality}%</span>
              </button>)}
            </div>
            <small>Applies a maximum width and clears processed results. Watermarks, filenames and individual overrides stay in place.</small>
          </div>
          <div className="pa-field">
            <label htmlFor="bp-format">Output format</label>
            <select id="bp-format" value={settings.format} onChange={(e) => setSettings({ ...settings, format: e.target.value })}>
              <option value="original">Keep original format</option>
              {SUPPORTED_FORMATS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </div>

          <div className="pa-field">
            <label htmlFor="bp-quality">Quality ({settings.quality}%)</label>
            <input
              id="bp-quality"
              type="range"
              min={20}
              max={100}
              value={settings.quality}
              onChange={(e) => setSettings({ ...settings, quality: Number(e.target.value) })}
            />
          </div>

          <div className="pa-field">
            <label htmlFor="bp-target-kb">Target size limit (KB, optional)</label>
            <input
              id="bp-target-kb"
              type="number"
              min={10}
              placeholder="e.g. 200 (leave blank for quality %)"
              value={settings.targetKB}
              onChange={(e) => setSettings({ ...settings, targetKB: e.target.value })}
            />
          </div>

          <div className="pa-field">
            <label htmlFor="bp-resize">Resize mode</label>
            <select id="bp-resize" value={settings.resizeMode} onChange={(e) => setSettings({ ...settings, resizeMode: e.target.value })}>
              <option value="original">Keep original dimensions</option>
              <option value="max-width">Max width (preserve ratio)</option>
              <option value="exact">Exact width &amp; height</option>
            </select>
          </div>

          {settings.resizeMode === 'max-width' && (
            <div className="pa-field">
              <label htmlFor="bp-max-w">Max width (px)</label>
              <input
                id="bp-max-w"
                type="number"
                min={64}
                value={settings.maxWidth}
                onChange={(e) => setSettings({ ...settings, maxWidth: Number(e.target.value) })}
              />
            </div>
          )}

          {settings.resizeMode === 'exact' && (
            <div className="pa-row-2">
              <div className="pa-field">
                <label htmlFor="bp-ex-w">Width (px)</label>
                <input id="bp-ex-w" type="number" min={16} value={settings.exactWidth} onChange={(e) => setSettings({ ...settings, exactWidth: Number(e.target.value) })} />
              </div>
              <div className="pa-field">
                <label htmlFor="bp-ex-h">Height (px)</label>
                <input id="bp-ex-h" type="number" min={16} value={settings.exactHeight} onChange={(e) => setSettings({ ...settings, exactHeight: Number(e.target.value) })} />
              </div>
            </div>
          )}

          <label className="pa-check">
            <input type="checkbox" checked={settings.allowUpscale} onChange={(e) => setSettings({ ...settings, allowUpscale: e.target.checked })} />
            <span>Allow upscaling small images</span>
          </label>

          <div className="pa-field">
            <label htmlFor="bp-naming">Naming pattern</label>
            <input
              id="bp-naming"
              type="text"
              value={settings.namingPattern}
              onChange={(e) => setSettings({ ...settings, namingPattern: e.target.value })}
            />
            <span className="pa-hint">Tokens: {'{name}'}, {'{index}'}, {'{width}'}x{'{height}'}, {'{format}'}</span>
          </div>

          <div className="pa-field">
            <label htmlFor="bp-wm">Text watermark (optional)</label>
            <input
              id="bp-wm"
              type="text"
              placeholder="e.g. © Studio Brand"
              value={settings.watermarkText}
              onChange={(e) => setSettings({ ...settings, watermarkText: e.target.value })}
            />
          </div>

          {settings.watermarkText.trim() && (
            <div className="pa-row-2">
              <div className="pa-field">
                <label htmlFor="bp-wm-pos">Position</label>
                <select id="bp-wm-pos" value={settings.watermarkPosition} onChange={(e) => setSettings({ ...settings, watermarkPosition: e.target.value })}>
                  <option value="bottom-right">Bottom right</option>
                  <option value="bottom-left">Bottom left</option>
                  <option value="top-right">Top right</option>
                  <option value="top-left">Top left</option>
                  <option value="center">Center</option>
                </select>
              </div>
              <div className="pa-field">
                <label htmlFor="bp-wm-op">Opacity ({Math.round(settings.watermarkOpacity * 100)}%)</label>
                <input type="range" min={0.1} max={0.9} step={0.05} value={settings.watermarkOpacity} onChange={(e) => setSettings({ ...settings, watermarkOpacity: Number(e.target.value) })} />
              </div>
            </div>
          )}

          {/* Reusable Presets */}
          <div className="pa-presets-box">
            <div className="pa-panel-head" style={{ marginBottom: 8 }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>Reusable presets</span>
              {!isLoggedIn && <span className="pa-hint">Sign up to save</span>}
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                placeholder="Preset name"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                style={{ flex: 1, minWidth: 0 }}
              />
              <button type="button" className="lt-btn lt-btn-secondary lt-btn-sm" onClick={handleSavePreset}>
                <FloppyDisk size={14} /> Save
              </button>
            </div>
            {presets.length > 0 && (
              <div className="pa-preset-chips">
                {presets.map((p) => (
                  <button key={p.id} type="button" className="pa-preset-chip" onClick={() => setSettings({ ...DEFAULT_SETTINGS, ...p.config })}>
                    {p.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Right: Queue, Progress, Output Summary, Export */}
        <div className="pa-main">
          <div className="pa-toolbar">
            <div className="pa-summary-pills">
              <span className="pa-stat"><strong>{items.length}</strong> queued</span>
              {stats.doneCount > 0 && (
                <>
                  <span className="pa-stat">Before: <strong>{formatBytes(stats.totalBefore)}</strong></span>
                  <span className="pa-stat">After: <strong>{formatBytes(stats.totalAfter)}</strong></span>
                  <span className="pa-stat is-good">Saved {formatBytes(stats.saved)} ({stats.pct}%)</span>
                </>
              )}
            </div>
            <div className="pa-toolbar-actions">
              {items.length > 0 && !running && (
                <button type="button" className="lt-btn lt-btn-tertiary lt-btn-sm" onClick={clearAll}>
                  Clear
                </button>
              )}
              {stats.failedCount > 0 && !running && (
                <button type="button" className="lt-btn lt-btn-secondary lt-btn-sm" onClick={() => runBatch(true)}>
                  <ArrowClockwise size={14} /> Retry failed ({stats.failedCount})
                </button>
              )}
              {running ? (
                <button type="button" className="lt-btn lt-btn-destructive lt-btn-md" onClick={cancelBatch}>
                  Cancel ({progress.done}/{progress.total})
                </button>
              ) : (
                <button type="button" className="lt-btn lt-btn-primary lt-btn-md" disabled={!items.length} onClick={() => runBatch(false)}>
                  Process {items.length > 0 ? `${items.length} files` : 'batch'}
                </button>
              )}
              {stats.doneCount > 0 && (
                <button type="button" className="lt-btn lt-btn-secondary lt-btn-md" disabled={zipBusy} onClick={handleDownloadZip}>
                  <DownloadSimple size={16} /> {zipBusy ? 'Zipping...' : 'Download ZIP'}
                </button>
              )}
            </div>
          </div>

          {running && progress.total > 0 && (
            <div className="pa-progress-track" role="progressbar" aria-valuenow={progress.done} aria-valuemax={progress.total}>
              <div className="pa-progress-fill" style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }} />
            </div>
          )}

          {items.length === 0 ? (
            <div className="pa-empty-state">
              <p>Add images above or click <strong>Load samples</strong> to test bulk resizing, compression, format conversion, and ZIP export.</p>
            </div>
          ) : (
            <div className="pa-file-list">
              {items.map((it) => (
                <div key={it.id} className={`pa-file-row is-${it.status}`}>
                  <div className="pa-file-main">
                    <div className="pa-thumb">
                      {it.outputUrl || it.previewUrl ? (
                        <img src={it.outputUrl || it.previewUrl} alt={it.name} />
                      ) : (
                        <span>FILE</span>
                      )}
                    </div>
                    <div className="pa-file-info">
                      <div className="pa-file-name">{it.outputName || it.name}</div>
                      <div className="pa-file-meta">
                        <span>{formatBytes(it.size)}</span>
                        {it.status === 'done' && (
                          <>
                            <span>-&gt; {formatBytes(it.outputSize)}</span>
                            <span>({it.outputWidth}x{it.outputHeight})</span>
                          </>
                        )}
                        {it.status === 'processing' && <span>Processing...</span>}
                        {it.status === 'error' && (
                          <span className="pa-err-text"><WarningCircle size={13} /> {it.error}</span>
                        )}
                      </div>
                    </div>
                    <div className="pa-file-actions">
                      <button
                        type="button"
                        className="pa-icon-btn"
                        title="Override format / width / name"
                        onClick={() => setEditingId(editingId === it.id ? null : it.id)}
                      >
                        <SlidersHorizontal size={16} />
                      </button>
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
                          <Link
                            to={`/studio?img=${encodeURIComponent(it.outputUrl)}`}
                            className="lt-btn lt-btn-tertiary lt-btn-sm"
                          >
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

                  {editingId === it.id && (
                    <div className="pa-override-bar">
                      <input
                        type="text"
                        placeholder="Custom output filename"
                        value={it.override.customName}
                        onChange={(e) => updateOverride(it.id, { customName: e.target.value })}
                      />
                      <select
                        value={it.override.format}
                        onChange={(e) => updateOverride(it.id, { format: e.target.value })}
                      >
                        <option value="">Format: Batch default</option>
                        {SUPPORTED_FORMATS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                      </select>
                      <input
                        type="number"
                        placeholder="Max width (px)"
                        value={it.override.maxWidth}
                        onChange={(e) => updateOverride(it.id, { maxWidth: e.target.value })}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
