/**
 * REVIEW-ONLY Real-ESRGAN quality test on a small sample of catalogue images.
 *
 * Purpose: decide whether AI upscaling is good enough as a temporary fallback
 * while official high-resolution photos are collected from the brands. It is not
 * a production tool. It never modifies the original images, catalogue JSON,
 * MongoDB or any API.
 *
 * Reads:   scripts/data/catalogue-products/images/<brand>/<file>   (read only)
 * Writes:  reports/upscale-quality-test/                          (git-ignored)
 *            sample.json              the chosen images (reused on re-runs)
 *            x2/<brand>/<file>        Real-ESRGAN 4x, then halved (Lanczos)
 *            x4/<brand>/<file>        Real-ESRGAN 4x
 *            official/<brand>/<file>  put official photos here (same filename)
 *            index.html               Original | 2x | 4x | Official, side by side
 *
 * Model: realesrgan-x4plus (the general photo model; the anime models are not
 * used). It only produces 4x, so 2x is the 4x result downsampled by half.
 *
 * Requires the realesrgan-ncnn-vulkan release (not an npm dependency):
 *   https://github.com/xinntao/Real-ESRGAN/releases  (v0.2.5.0, windows zip)
 * Default location: %LOCALAPPDATA%/realesrgan-ncnn-vulkan, or --bin <exe path>.
 *
 * Usage (from bd/):
 *   node scripts/upscaleQualityTest.js                 # pick sample, upscale, build page
 *   node scripts/upscaleQualityTest.js --per-brand 5 --brands ROI,TRIVO,FIANA
 *   node scripts/upscaleQualityTest.js --html-only     # rebuild page, e.g. after adding official photos
 *   node scripts/upscaleQualityTest.js --reselect      # choose a new sample
 *   node scripts/upscaleQualityTest.js --gpu 1         # pick a GPU (default: auto)
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(scriptDir, 'data', 'catalogue-products');
const IMAGES_DIR = path.join(DATA_DIR, 'images');
const OUT_DIR = path.resolve(scriptDir, '..', 'reports', 'upscale-quality-test');
const SAMPLE_PATH = path.join(OUT_DIR, 'sample.json');
const MODEL = 'realesrgan-x4plus';
const QUALITY = 92;

// ---------------------------------------------------------------- arguments
const flag = (name) => process.argv.includes(`--${name}`);
const option = (name) => {
  const prefix = `--${name}=`;
  const inline = process.argv.find((arg) => arg.startsWith(prefix));
  if (inline) return inline.slice(prefix.length);
  const index = process.argv.indexOf(`--${name}`);
  return index !== -1 ? process.argv[index + 1] : undefined;
};

const brands = (option('brands') || 'ROI,TRIVO,FIANA').split(',').map((b) => b.trim().toUpperCase()).filter(Boolean);
const perBrand = Number(option('per-brand') || 5);
const gpu = option('gpu');
const htmlOnly = flag('html-only');
const reselect = flag('reselect');
const defaultBinDir = path.join(process.env.LOCALAPPDATA || os.homedir(), 'realesrgan-ncnn-vulkan');
const bin = option('bin') || path.join(defaultBinDir, 'realesrgan-ncnn-vulkan.exe');

// ---------------------------------------------------------------- helpers
// Refuse any write that is not inside reports/upscale-quality-test/.
const assertOutputPath = (target) => {
  const relative = path.relative(OUT_DIR, target);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(`Refusing to write outside ${OUT_DIR}: ${target}`);
  }
};

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const href = (file) => path.relative(OUT_DIR, file).split(path.sep).map(encodeURIComponent).join('/');

const size = async (file) => {
  if (!fs.existsSync(file)) return null;
  const meta = await sharp(file).metadata().catch(() => null);
  return meta?.width ? { width: meta.width, height: meta.height } : null;
};

// ---------------------------------------------------------------- sample
// Per brand: the smallest images first (the hardest cases), then the most
// landscape and most portrait shapes, then other product types, so the sample
// covers both the worst crops and different product shapes.
const chooseSample = async () => {
  const sample = [];
  for (const code of brands) {
    const catalogue = JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${code}.json`), 'utf8'));
    const seen = new Map();
    for (const product of catalogue.products || []) {
      const image = product.image;
      if (typeof image !== 'string' || !image.startsWith('images/') || image.includes('..') || seen.has(image)) continue;
      const dims = await size(path.join(DATA_DIR, image));
      if (!dims) continue;
      seen.set(image, { ...dims, image, productName: product.productName, model: product.model, productType: product.productType });
    }
    const all = [...seen.values()];
    const area = (c) => c.width * c.height;
    const ratio = (c) => c.width / c.height;
    const picked = [];
    const take = (candidate) => {
      if (candidate && !picked.includes(candidate) && picked.length < perBrand) picked.push(candidate);
    };

    const bySize = [...all].sort((a, b) => area(a) - area(b));
    take(bySize[0]);
    take(bySize.find((c) => !picked.includes(c) && c.productType !== picked[0]?.productType));
    take([...all].sort((a, b) => ratio(b) - ratio(a))[0]); // most landscape
    take([...all].sort((a, b) => ratio(a) - ratio(b))[0]); // most portrait
    for (const candidate of bySize) {
      if (picked.length >= perBrand) break;
      if (!picked.some((p) => p.productType === candidate.productType)) take(candidate);
    }
    for (const candidate of bySize) take(candidate);

    sample.push(...picked.map((c) => ({ brand: catalogue.brand, code, ...c })));
  }
  return sample;
};

// ---------------------------------------------------------------- upscale
const upscale = async (item, tempDir) => {
  const parts = item.image.slice('images/'.length).split('/');
  const original = path.join(IMAGES_DIR, ...parts);
  const x4 = path.join(OUT_DIR, 'x4', ...parts);
  const x2 = path.join(OUT_DIR, 'x2', ...parts);
  [x4, x2].forEach(assertOutputPath);

  // Lossless intermediate in a temp folder, then encoded like the originals.
  const raw = path.join(tempDir, `${parts.join('_')}.png`);
  const args = ['-i', original, '-o', raw, '-n', MODEL, '-s', '4', '-f', 'png', '-m', path.join(path.dirname(bin), 'models')];
  if (gpu !== undefined) args.push('-g', gpu);
  execFileSync(bin, args, { stdio: 'ignore' });

  const ai = await sharp(raw).metadata();
  fs.mkdirSync(path.dirname(x4), { recursive: true });
  fs.mkdirSync(path.dirname(x2), { recursive: true });
  await sharp(raw).jpeg({ quality: QUALITY, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(x4);
  await sharp(raw)
    .resize(Math.round(ai.width / 2), Math.round(ai.height / 2), { kernel: sharp.kernel.lanczos3, fit: 'fill' })
    .jpeg({ quality: QUALITY, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toFile(x2);
  fs.rmSync(raw, { force: true });
};

// ---------------------------------------------------------------- page
const writeHtml = async (sample) => {
  const cards = [];
  for (const item of sample) {
    const parts = item.image.slice('images/'.length).split('/');
    const columns = [
      ['Original', path.join(IMAGES_DIR, ...parts)],
      ['Real-ESRGAN 2×', path.join(OUT_DIR, 'x2', ...parts)],
      ['Real-ESRGAN 4×', path.join(OUT_DIR, 'x4', ...parts)],
      ['Official photo', path.join(OUT_DIR, 'official', ...parts)],
    ];
    const figures = [];
    for (const [label, file] of columns) {
      const dims = await size(file);
      const body = dims
        ? `<a href="${href(file)}" target="_blank"><img loading="lazy" src="${href(file)}" alt=""></a>`
        : `<div class="none">${label === 'Official photo' ? 'Not received yet' : 'Missing'}</div>`;
      figures.push(`<figure>${body}<figcaption>${label} · ${dims ? `${dims.width} × ${dims.height}px` : '—'}</figcaption></figure>`);
    }
    cards.push(`<article>
  <header><strong>${escapeHtml(item.code)} · ${escapeHtml(item.brand)}</strong> — ${escapeHtml(item.productName)}
    <span class="meta">${escapeHtml(item.model || '')} · ${escapeHtml(item.productType || '')} · ${escapeHtml(parts.at(-1))}</span></header>
  <div class="row">${figures.join('')}</div>
  <div class="check">Check: text &amp; logos unchanged · colours unchanged · no invented edges/holes/texture · sharper than original?</div>
</article>`);
  }

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Upscale Quality Test</title>
<style>
  :root { --bg: #f5f5f4; --card: #fff; --line: #e7e5e4; --text: #1c1917; --muted: #57534e; --well: #fafaf9; }
  @media (prefers-color-scheme: dark) { :root { --bg: #1c1917; --card: #292524; --line: #44403c; --text: #f5f5f4; --muted: #a8a29e; --well: #fff; } }
  body { font: 14px/1.4 system-ui, sans-serif; margin: 0; padding: 16px; background: var(--bg); color: var(--text); }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .intro { color: var(--muted); margin-bottom: 16px; max-width: 900px; }
  article { background: var(--card); border: 1px solid var(--line); border-radius: 8px; padding: 12px; margin-bottom: 16px; }
  header { margin-bottom: 8px; }
  .meta { display: block; color: var(--muted); font-size: 12px; }
  .row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  figure { margin: 0; }
  /* Same box for every column, so all versions are compared at the same displayed size. */
  img, .none { display: block; width: 100%; height: 300px; object-fit: contain; background: var(--well); border: 1px solid var(--line); }
  .none { display: flex; align-items: center; justify-content: center; color: #a8a29e; }
  figcaption { font-size: 12px; color: var(--muted); margin-top: 4px; }
  .check { font-size: 12px; color: var(--muted); margin-top: 8px; }
  @media (max-width: 800px) { .row { grid-template-columns: 1fr 1fr; } img, .none { height: 200px; } }
</style></head>
<body>
<h1>Real-ESRGAN quality test — ${sample.length} catalogue images</h1>
<div class="intro">Model ${MODEL}. 2× is the 4× result halved. Review only: nothing here is used by the website.
Click any image to open it at full size and zoom in on text, edges and holes. To add an official photo, save it as
<code>official/&lt;brand folder&gt;/&lt;same filename&gt;</code> next to this page and run
<code>node scripts/upscaleQualityTest.js --html-only</code>.</div>
${cards.join('\n')}
</body></html>
`;
  const target = path.join(OUT_DIR, 'index.html');
  assertOutputPath(target);
  fs.writeFileSync(target, html, 'utf8');
};

// ---------------------------------------------------------------- run
const run = async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let sample;
  if (fs.existsSync(SAMPLE_PATH) && !reselect) {
    sample = JSON.parse(fs.readFileSync(SAMPLE_PATH, 'utf8'));
  } else {
    sample = await chooseSample();
    fs.writeFileSync(SAMPLE_PATH, JSON.stringify(sample, null, 2));
  }
  for (const code of brands) fs.mkdirSync(path.join(OUT_DIR, 'official', code.toLowerCase()), { recursive: true });

  if (!htmlOnly) {
    if (!fs.existsSync(bin)) throw new Error(`Real-ESRGAN not found at ${bin} (use --bin <path to realesrgan-ncnn-vulkan.exe>)`);
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'upscale-test-'));
    let failed = 0;
    try {
      for (const [index, item] of sample.entries()) {
        process.stdout.write(`[${index + 1}/${sample.length}] ${item.image} (${item.width}×${item.height}) ... `);
        try {
          await upscale(item, tempDir);
          console.log('ok');
        } catch (error) {
          failed += 1;
          console.log(`FAILED: ${error.message.split('\n')[0]}`);
        }
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
    console.log(`\nUpscaled ${sample.length - failed}/${sample.length}${failed ? `, ${failed} failed` : ''}`);
  }

  await writeHtml(sample);
  console.log(`Review page: ${path.join(OUT_DIR, 'index.html')}`);
};

run().catch((error) => {
  console.error(`Quality test failed: ${error.message}`);
  process.exit(1);
});
