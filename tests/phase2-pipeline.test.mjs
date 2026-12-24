import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  detectMagicFormat,
  computeTargetDimensions,
  formatOutputName,
  runWithConcurrency,
} from '../src/tools/engines/batch-pipeline.js';

async function run() {
  // 1. Real images from public/demos
  const jpgBuf = fs.readFileSync(path.resolve('public/demos/compress-before.jpg'));
  const jpgRes = await detectMagicFormat(new Blob([jpgBuf], { type: 'image/jpeg' }));
  assert.equal(jpgRes.ok, true);
  assert.equal(jpgRes.mime, 'image/jpeg');

  const pngBuf = fs.readFileSync(path.resolve('public/demos/studio-after.png'));
  const pngRes = await detectMagicFormat(new Blob([pngBuf], { type: 'image/png' }));
  assert.equal(pngRes.ok, true);
  assert.equal(pngRes.mime, 'image/png');

  const webpBuf = fs.readFileSync(path.resolve('public/demos/compress-after.webp'));
  const webpRes = await detectMagicFormat(new Blob([webpBuf], { type: 'image/webp' }));
  assert.equal(webpRes.ok, true);
  assert.equal(webpRes.mime, 'image/webp');

  // 2. Corrupted, empty, and unsupported files
  const emptyRes = await detectMagicFormat(new Blob([]));
  assert.equal(emptyRes.ok, false);

  const txtRes = await detectMagicFormat(new Blob(['hello world not an image file'], { type: 'text/plain' }));
  assert.equal(txtRes.ok, false);

  const pdfRes = await detectMagicFormat(new Blob(['%PDF-1.7 fake pdf content here'], { type: 'application/pdf' }));
  assert.equal(pdfRes.ok, false);

  // 3. No upscaling by default
  const noUp = computeTargetDimensions(800, 600, { maxWidth: 1920, allowUpscale: false });
  assert.deepEqual(noUp, { width: 800, height: 600 });

  const down = computeTargetDimensions(2000, 1000, { maxWidth: 1000, allowUpscale: false });
  assert.deepEqual(down, { width: 1000, height: 500 });

  // 4. Naming rules & SKU naming
  const named = formatOutputName('{sku}-{width}x{height}', {
    name: 'My Product Photo.jpg',
    sku: 'SKU 001',
    width: 1000,
    height: 1000,
    ext: 'webp',
  });
  assert.equal(named, 'SKU-001-1000x1000.webp');

  // 5. Bounded concurrency + cancellation
  let active = 0;
  let peak = 0;
  const out = await runWithConcurrency([1, 2, 3, 4, 5], 2, async (n) => {
    active += 1;
    peak = Math.max(peak, active);
    await new Promise((r) => setTimeout(r, 10));
    active -= 1;
    return n * 2;
  });
  assert.deepEqual(out, [2, 4, 6, 8, 10]);
  assert.ok(peak <= 2, `Expected concurrency <= 2, got ${peak}`);

  const ac = new AbortController();
  ac.abort();
  await assert.rejects(() => runWithConcurrency([1, 2], 2, async (n) => n, ac.signal), { name: 'AbortError' });

  console.log('Phase 2 pipeline verification passed: all assertions OK.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
