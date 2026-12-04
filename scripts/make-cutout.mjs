// Builds the transparent hero cut-out (public/images/profile/aji-cutout*.webp)
// from aji-cutout-source.webp, a portrait whose transparency was flattened onto pure black.
//
// Pure black (0,0,0) only occurs where the background was, while the darkest hair is still
// a few levels above it, so the background can be recovered without any ML:
//   1. flood-fill pure black from the image edges (dark pixels inside the hair survive);
//   2. for the thin band along that boundary, the flattened pixel is roughly colour × alpha,
//      so alpha is recovered by comparing it with the nearest solid neighbour, and the colour
//      is replaced by that neighbour's colour (no dark halo);
//   3. trim the empty margins and write 900px and 450px WebP files with alpha.
import sharp from 'sharp';
import path from 'node:path';

const SRC = path.resolve('public/images/profile/aji-cutout-source.webp');
const OUT = path.resolve('public/images/profile/aji-cutout.webp');
const OUT_SMALL = path.resolve('public/images/profile/aji-cutout-450.webp');

const BLACK_MAX = 2; // max channel value treated as background (pure black + compression noise)
const BAND = 6; // px of soft (pre-multiplied) edge to rebuild around the background
const SEARCH = 10; // px radius to look for a solid neighbour colour

const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const N = W * H;
const maxC = (i) => Math.max(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);

// 1. Background = pure black connected to the image border.
const bg = new Uint8Array(N);
const stack = [];
const push = (i) => {
  if (!bg[i] && maxC(i) <= BLACK_MAX) {
    bg[i] = 1;
    stack.push(i);
  }
};
for (let x = 0; x < W; x += 1) {
  push(x);
  push((H - 1) * W + x);
}
for (let y = 0; y < H; y += 1) {
  push(y * W);
  push(y * W + W - 1);
}
while (stack.length) {
  const i = stack.pop();
  const x = i % W;
  if (x > 0) push(i - 1);
  if (x < W - 1) push(i + 1);
  if (i >= W) push(i - W);
  if (i < N - W) push(i + W);
}

// Compression noise leaves near-black specks in the background that the flood fill stops at.
// Keep only the largest foreground blob, then open the mask (erode + dilate) to drop thin spurs.
const keepLargestForeground = () => {
  const label = new Int32Array(N).fill(-1);
  let best = -1;
  let bestSize = 0;
  for (let s = 0, id = 0; s < N; s += 1) {
    if (bg[s] || label[s] !== -1) continue;
    let size = 0;
    const q = [s];
    label[s] = id;
    while (q.length) {
      const i = q.pop();
      size += 1;
      const x = i % W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (j < 0 || j >= N || bg[j] || label[j] !== -1) continue;
        label[j] = id;
        q.push(j);
      }
    }
    if (size > bestSize) {
      bestSize = size;
      best = id;
    }
    id += 1;
  }
  for (let i = 0; i < N; i += 1) if (!bg[i] && label[i] !== best) bg[i] = 1;
};
const openMask = (r) => {
  const fg = (i) => !bg[i];
  const eroded = new Uint8Array(N);
  for (let y = r; y < H - r; y += 1) {
    for (let x = r; x < W - r; x += 1) {
      const i = y * W + x;
      let solid = fg(i);
      for (let d = 1; d <= r && solid; d += 1) solid = fg(i - d) && fg(i + d) && fg(i - d * W) && fg(i + d * W);
      eroded[i] = solid ? 1 : 0;
    }
  }
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const i = y * W + x;
      if (bg[i]) continue;
      let keep = false;
      for (let dy = -r; dy <= r && !keep; dy += 1) {
        for (let dx = -r; dx <= r && !keep; dx += 1) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < W && ny < H && eroded[ny * W + nx]) keep = true;
        }
      }
      if (!keep) bg[i] = 1;
    }
  }
};
keepLargestForeground();
openMask(1);
keepLargestForeground();

// Distance (chebyshev, capped) from each foreground pixel to the background.
const near = new Uint8Array(N); // 0 = far/solid, k = within k px of background
for (let i = 0; i < N; i += 1) {
  if (!bg[i]) continue;
  const x = i % W;
  const y = (i - x) / W;
  for (let dy = -BAND; dy <= BAND; dy += 1) {
    for (let dx = -BAND; dx <= BAND; dx += 1) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (bg[j]) continue;
      const d = Math.max(Math.abs(dx), Math.abs(dy));
      if (!near[j] || d < near[j]) near[j] = d;
    }
  }
}

// 2. Build RGBA with recovered edge alpha and decontaminated colour.
const out = Buffer.alloc(N * 4);
for (let i = 0; i < N; i += 1) {
  out[i * 4] = data[i * 3];
  out[i * 4 + 1] = data[i * 3 + 1];
  out[i * 4 + 2] = data[i * 3 + 2];
  out[i * 4 + 3] = bg[i] ? 0 : 255;
  if (bg[i] || !near[i]) continue;

  const x = i % W;
  const y = (i - x) / W;
  let ref = -1;
  let refDist = Infinity;
  for (let dy = -SEARCH; dy <= SEARCH; dy += 1) {
    for (let dx = -SEARCH; dx <= SEARCH; dx += 1) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (bg[j] || near[j]) continue;
      const d = dx * dx + dy * dy;
      if (d < refDist) {
        refDist = d;
        ref = j;
      }
    }
  }
  if (ref < 0) continue;

  const a = Math.min(1, maxC(i) / Math.max(maxC(ref), 1));
  out[i * 4 + 3] = Math.round(a * 255);
  if (a < 0.98) {
    out[i * 4] = data[ref * 3];
    out[i * 4 + 1] = data[ref * 3 + 1];
    out[i * 4 + 2] = data[ref * 3 + 2];
  }
}

// 3. Trim empty margins around the subject (keep a little headroom).
let top = H;
let bottom = 0;
let left = W;
let right = 0;
for (let y = 0; y < H; y += 1) {
  for (let x = 0; x < W; x += 1) {
    if (out[(y * W + x) * 4 + 3] < 16) continue;
    if (y < top) top = y;
    if (y > bottom) bottom = y;
    if (x < left) left = x;
    if (x > right) right = x;
  }
}
const pad = Math.round((bottom - top) * 0.03);
const box = {
  left: Math.max(0, left - pad),
  top: Math.max(0, top - pad),
  width: Math.min(W, right + pad + 1) - Math.max(0, left - pad),
  height: Math.min(H, bottom + 1) - Math.max(0, top - pad),
};

const image = sharp(out, { raw: { width: W, height: H, channels: 4 } }).extract(box);
const trimmed = await image.png().toBuffer();
const webp = (width, quality) =>
  sharp(trimmed).resize({ width, withoutEnlargement: true }).webp({ quality, alphaQuality: 100, effort: 6 });

const big = await webp(900, 90).toFile(OUT);
const small = await webp(450, 88).toFile(OUT_SMALL);

console.log(`cut-out: ${path.relative(process.cwd(), OUT)} ${big.width}x${big.height}`);
console.log(`cut-out: ${path.relative(process.cwd(), OUT_SMALL)} ${small.width}x${small.height}`);
