// Image helpers that run in the browser before uploading.

/**
 * For logos shot or designed on black: the black becomes see-through and the lit parts keep their light,
 * so the logo sits naturally on any dark background (no black box around it). Each pixel's brightness
 * becomes its opacity, and its color is brightened back so it looks the same over black. Then the empty
 * edges are cut off and the picture is scaled to at most `maxHeight` pixels tall (sharp on phones too).
 */
export async function removeDarkBackground(file, { maxHeight = 320, floor = 18 } = {}) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxHeight / bitmap.height);
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const m = Math.max(d[i], d[i + 1], d[i + 2]);
    // brightness → opacity; anything at or below the "floor" (near-black) is fully see-through
    const a = Math.max(0, Math.min(1, (m - floor) / (255 - floor))) * (d[i + 3] / 255);
    if (a > 0) {
      const k = 255 / m;
      d[i] = Math.min(255, d[i] * k);
      d[i + 1] = Math.min(255, d[i + 1] * k);
      d[i + 2] = Math.min(255, d[i + 2] * k);
    }
    d[i + 3] = Math.round(a * 255);
    if (a > 0.06) {
      const x = p % w;
      const y = (p - x) / w;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  ctx.putImageData(img, 0, 0);
  if (maxX < 0) return file; // nothing bright: leave the picture as it was
  // trim the empty edges (with a small margin)
  const pad = Math.round(Math.max(w, h) * 0.01);
  const x0 = Math.max(0, minX - pad);
  const y0 = Math.max(0, minY - pad);
  const tw = Math.min(w, maxX + pad + 1) - x0;
  const th = Math.min(h, maxY + pad + 1) - y0;
  const out = document.createElement('canvas');
  out.width = tw;
  out.height = th;
  out.getContext('2d').drawImage(canvas, x0, y0, tw, th, 0, 0, tw, th);
  // WebP keeps transparency and is small; browsers that cannot make WebP (iPhone Safari) get PNG
  let blob = await new Promise((res) => out.toBlob(res, 'image/webp', 0.9));
  let ext = 'webp';
  if (!blob || blob.type !== 'image/webp') {
    blob = await new Promise((res) => out.toBlob(res, 'image/png'));
    ext = 'png';
  }
  const name = `${file.name.replace(/\.[^.]+$/, '')}-logo.${ext}`;
  return new File([blob], name, { type: blob.type });
}
