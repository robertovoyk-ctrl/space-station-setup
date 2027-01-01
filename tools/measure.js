// Numbers that help the eye: how bright, how contrasty, how colourful, how much fine detail.
export const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
export function measure(src, w = 640, h = 360) {
  const c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, L = new Float32Array(w * h); let s = 0, s2 = 0, sat = 0, clip = 0, black = 0, e = 0, r = 0, b = 0;
  for (let i = 0; i < L.length; i++) { const R = d[i * 4] / 255, G = d[i * 4 + 1] / 255, B = d[i * 4 + 2] / 255, l = .2126 * R + .7152 * G + .0722 * B; L[i] = l; s += l; s2 += l * l; r += R; b += B; const M = Math.max(R, G, B); sat += M ? (M - Math.min(R, G, B)) / M : 0; clip += l > .97; black += l < .03; }
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x; e += Math.abs(L[i + 1] - L[i]) + Math.abs(L[i + w] - L[i]); }
  const n = L.length, m = s / n; return { L, stats: { brightness: m, contrast: Math.sqrt(s2 / n - m * m), saturation: sat / n, 'red-blue': (r - b) / n, 'fine detail': e / n * 10, 'blown out %': clip / n * 100, 'pure black %': black / n * 100 } };
}
export const diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length * 100; };
export async function openRef() {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = '/reference/ref.mp4';
  await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('This Chrome cannot decode reference/ref.mp4 (use H.264)')); });
  v.at = t => new Promise(ok => { const go = () => v.requestVideoFrameCallback ? setTimeout(ok, 30) : ok(); t = Math.min(Math.max(t, 0), v.duration - .02); if (Math.abs(v.currentTime - t) < 1e-4) return go(); v.onseeked = go; v.currentTime = t; }); return v;
}
