// Shared browser image processing pipeline for Smart Batch Processor,
// PikFinder WebKit, and Product Image Studio.
// Handles magic-byte validation, memory-safe decoding, AVIF/WebP/JPEG/PNG
// encoding, output verification, bounded concurrency, and local presets.

import { drawToCanvas, scaleImageHQ, canvasToBlob, compressToTarget, baseName } from './canvas-utils.js';

export const SUPPORTED_FORMATS = [
  { id: 'webp', label: 'WebP', mime: 'image/webp', ext: 'webp' },
  { id: 'jpeg', label: 'JPEG', mime: 'image/jpeg', ext: 'jpg' },
  { id: 'png', label: 'PNG', mime: 'image/png', ext: 'png' },
  { id: 'avif', label: 'AVIF', mime: 'image/avif', ext: 'avif' },
];

export function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function extFromMime(mime, fallbackName = '') {
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/avif') return 'avif';
  const m = /\.([a-z0-9]+)$/i.exec(fallbackName);
  return m ? m[1].toLowerCase() : 'png';
}

export function mimeFromFormat(format, originalMime = 'image/jpeg') {
  if (format === 'original') {
    if (['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(originalMime)) return originalMime;
    return 'image/png';
  }
  const found = SUPPORTED_FORMATS.find((f) => f.id === format);
  return found ? found.mime : 'image/webp';
}

/**
 * Inspect magic bytes of a Blob/File to detect real image format and reject
 * corrupted or non-image files honestly.
 */
export async function detectMagicFormat(blob) {
  if (!blob || blob.size < 12) return { ok: false, reason: 'File is empty or too small to be a valid image.' };
  const buf = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
  const hex = (i) => buf[i];

  // JPEG: FF D8 FF
  if (hex(0) === 0xff && hex(1) === 0xd8 && hex(2) === 0xff) return { ok: true, mime: 'image/jpeg' };
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (hex(0) === 0x89 && hex(1) === 0x50 && hex(2) === 0x4e && hex(3) === 0x47) return { ok: true, mime: 'image/png' };
  // GIF: GIF8
  if (hex(0) === 0x47 && hex(1) === 0x49 && hex(2) === 0x46 && hex(3) === 0x38) return { ok: true, mime: 'image/gif' };
  // WebP: RIFF....WEBP
  if (hex(0) === 0x52 && hex(1) === 0x49 && hex(2) === 0x46 && hex(3) === 0x46 &&
      hex(8) === 0x57 && hex(9) === 0x45 && hex(10) === 0x42 && hex(11) === 0x50) {
    return { ok: true, mime: 'image/webp' };
  }
  // ISO BMFF (AVIF / HEIC) - 'ftyp' at offset 4
  if (hex(4) === 0x66 && hex(5) === 0x74 && hex(6) === 0x79 && hex(7) === 0x70) {
    const brand = String.fromCharCode(hex(8), hex(9), hex(10), hex(11)).toLowerCase();
    if (brand === 'avif' || brand === 'avis') return { ok: true, mime: 'image/avif' };
    if (['heic', 'heix', 'hevc', 'mif1', 'msf1'].includes(brand)) return { ok: true, mime: 'image/heic' };
  }
  // BMP: BM
  if (hex(0) === 0x42 && hex(1) === 0x4d) return { ok: true, mime: 'image/bmp' };

  // SVG text check
  const headText = new TextDecoder().decode(buf).trimStart();
  if (headText.startsWith('<svg') || headText.startsWith('<?xml')) return { ok: true, mime: 'image/svg+xml' };

  return { ok: false, reason: `Unsupported or corrupted file (${blob.type || 'unknown format'}).` };
}

/**
 * Decode a File/Blob into an HTMLImageElement cleanly, supporting HEIC conversion
 * and revoking object URLs to prevent memory leaks.
 */
export async function decodeImageSafe(fileOrBlob) {
  const magic = await detectMagicFormat(fileOrBlob);
  if (!magic.ok) throw new Error(magic.reason);

  let sourceBlob = fileOrBlob;
  if (magic.mime === 'image/heic') {
    const { heicTo } = await import('heic-to');
    sourceBlob = await heicTo({ blob: fileOrBlob, type: 'image/png', quality: 0.92 });
  }

  const url = URL.createObjectURL(sourceBlob);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image. The file may be corrupted.'));
      el.src = url;
    });
    if (!img.naturalWidth || !img.naturalHeight) {
      throw new Error('Image has zero dimensions.');
    }
    return { img, mime: magic.mime, width: img.naturalWidth, height: img.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Encode a canvas to JPEG, PNG, WebP, or AVIF (via @jsquash/avif).
 * Validates that the output blob is non-empty and matches the requested format.
 */
export async function encodeCanvas(canvas, mime, quality = 0.85) {
  let blob;
  if (mime === 'image/avif') {
    const { encode } = await import('@jsquash/avif');
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const avifBuffer = await encode(imageData, { quality: Math.round(quality * 100) });
    blob = new Blob([avifBuffer], { type: 'image/avif' });
  } else {
    blob = await canvasToBlob(canvas, mime, quality);
  }

  if (!blob || blob.size === 0) {
    throw new Error(`Failed to encode output as ${mime}.`);
  }
  const verified = await detectMagicFormat(blob);
  if (!verified.ok) {
    throw new Error(`Output verification failed for ${mime}.`);
  }
  return blob;
}

/**
 * Compute target dimensions preserving aspect ratio, respecting allowUpscale=false.
 */
export function computeTargetDimensions(srcW, srcH, { maxWidth, maxHeight, exactWidth, exactHeight, allowUpscale = false }) {
  let w = srcW;
  let h = srcH;

  if (exactWidth && exactHeight) {
    w = allowUpscale ? exactWidth : Math.min(srcW, exactWidth);
    h = allowUpscale ? exactHeight : Math.min(srcH, exactHeight);
    return { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) };
  }

  if (maxWidth && (allowUpscale || w > maxWidth)) {
    const ratio = maxWidth / w;
    w = maxWidth;
    h = Math.round(h * ratio);
  }
  if (maxHeight && (allowUpscale || h > maxHeight)) {
    const ratio = maxHeight / h;
    h = maxHeight;
    w = Math.round(w * ratio);
  }
  return { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) };
}

/**
 * Render a cropped/resized canvas using focal point (0..1, 0..1) for target aspect ratio.
 */
export function renderFocalCrop(img, targetW, targetH, focalX = 0.5, focalY = 0.5) {
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const targetRatio = targetW / targetH;
  const srcRatio = srcW / srcH;

  let cropW = srcW;
  let cropH = srcH;
  let sx = 0;
  let sy = 0;

  if (srcRatio > targetRatio) {
    cropW = srcH * targetRatio;
    sx = Math.max(0, Math.min(srcW - cropW, focalX * srcW - cropW / 2));
  } else if (srcRatio < targetRatio) {
    cropH = srcW / targetRatio;
    sy = Math.max(0, Math.min(srcH - cropH, focalY * srcH - cropH / 2));
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(targetW));
  canvas.height = Math.max(1, Math.round(targetH));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/**
 * Draw optional text watermark onto a canvas.
 */
export function applyTextWatermark(canvas, { text, opacity = 0.35, position = 'bottom-right', fontSize = 0 }) {
  const clean = String(text || '').trim();
  if (!clean) return;
  const ctx = canvas.getContext('2d');
  const size = fontSize > 0 ? fontSize : Math.max(14, Math.round(Math.min(canvas.width, canvas.height) * 0.04));
  ctx.save();
  ctx.globalAlpha = Math.max(0.05, Math.min(1, opacity));
  ctx.font = `600 ${size}px "Instrument Sans", system-ui, sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 4;

  const pad = Math.round(size * 0.9);
  let x = canvas.width - pad;
  let y = canvas.height - pad;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';

  if (position === 'top-left') {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    x = pad;
    y = pad;
  } else if (position === 'top-right') {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    x = canvas.width - pad;
    y = pad;
  } else if (position === 'bottom-left') {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    x = pad;
    y = canvas.height - pad;
  } else if (position === 'center') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    x = canvas.width / 2;
    y = canvas.height / 2;
  }
  ctx.fillText(clean, x, y);
  ctx.restore();
}

/**
 * Format output filename using pattern tokens: {name}, {index}, {width}, {height}, {format}, {sku}
 */
export function formatOutputName(pattern, vars) {
  const safeBase = baseName(vars.name || 'image').replace(/[^a-zA-Z0-9._-]+/g, '-');
  const ext = vars.ext || 'webp';
  const raw = String(pattern || '{name}')
    .replace(/\{name\}/g, safeBase)
    .replace(/\{index\}/g, String(vars.index ?? 1).padStart(2, '0'))
    .replace(/\{width\}/g, String(vars.width ?? ''))
    .replace(/\{height\}/g, String(vars.height ?? ''))
    .replace(/\{format\}/g, ext)
    .replace(/\{sku\}/g, String(vars.sku || safeBase).replace(/[^a-zA-Z0-9._-]+/g, '-'));
  const cleaned = raw.replace(/-+/g, '-').replace(/^-|-$/g, '') || safeBase;
  return `${cleaned}.${ext}`;
}

/**
 * Bounded concurrency executor with AbortSignal support.
 */
export async function runWithConcurrency(items, concurrency, workerFn, signal) {
  const queue = items.map((item, idx) => ({ item, idx }));
  const results = new Array(items.length);
  const limit = Math.max(1, Math.min(concurrency, items.length || 1));

  async function worker() {
    while (queue.length > 0) {
      if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
      const next = queue.shift();
      if (!next) break;
      results[next.idx] = await workerFn(next.item, next.idx);
    }
  }

  await Promise.all(Array.from({ length: limit }, () => worker()));
  return results;
}

/**
 * Reusable preset persistence (localStorage).
 */
export function loadToolPresets(toolKey) {
  try {
    const raw = localStorage.getItem(`pf-presets-${toolKey}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveToolPreset(toolKey, name, config) {
  const list = loadToolPresets(toolKey).filter((p) => p.name !== name);
  const next = [{ id: `${Date.now()}`, name, config, savedAt: new Date().toISOString() }, ...list].slice(0, 12);
  try {
    localStorage.setItem(`pf-presets-${toolKey}`, JSON.stringify(next));
  } catch { /* ignore */ }
  return next;
}

/**
 * Fetch an external/local image URL (e.g., from Search or Collections) into a File object.
 */
export async function fetchUrlAsFile(url, title = 'pikfinder-asset') {
  const safeUrl = url.startsWith('/') || url.startsWith('blob:') || url.startsWith('data:')
    ? url
    : `/api/proxy-image?url=${encodeURIComponent(url)}`;
  const res = await fetch(safeUrl);
  if (!res.ok) throw new Error(`Could not load asset (${res.status}).`);
  const blob = await res.blob();
  const ext = extFromMime(blob.type, url);
  const cleanName = String(title || 'pikfinder-asset').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'asset';
  return new File([blob], `${cleanName}.${ext}`, { type: blob.type || `image/${ext}` });
}

export { drawToCanvas, scaleImageHQ, canvasToBlob, compressToTarget, baseName };
