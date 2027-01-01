// Drawn surfaces. Each one is painted once in three layers (colour, height, roughness/metal) from the same drawing.
import * as THREE from 'three';
import { rng } from '../kit/look.js';
// tileable noise, n x n, period p cells, several octaves, 0..1
export function noise(n, p, oct, seed, gain = .5) {
  const o = new Float32Array(n * n); let a = 1, s = 0; for (let k = 0; k < oct; k++, p *= 2, a *= gain) { const R = rng(seed + k * 17), g = new Float32Array(p * p); for (let i = 0; i < g.length; i++) g[i] = R(); s += a; const f = p / n;
    const ix = new Int32Array(n), jx = new Int32Array(n), fx = new Float32Array(n); for (let x = 0; x < n; x++) { const u = x * f, i = Math.floor(u), t = u - i; ix[x] = i % p; jx[x] = (i + 1) % p; fx[x] = t * t * t * (t * (t * 6 - 15) + 10); }
    for (let y = 0; y < n; y++) { const A = ix[y] * p, B = jx[y] * p, v = fx[y]; for (let x = 0; x < n; x++) { const u = fx[x], l = g[A + ix[x]] + (g[A + jx[x]] - g[A + ix[x]]) * u, m = g[B + ix[x]] + (g[B + jx[x]] - g[B + ix[x]]) * u; o[y * n + x] += a * (l + (m - l) * v); } } }
  for (let i = 0; i < o.length; i++) o[i] /= s; return o;
}
// crumpled foil: folded noise gives flat facets with sharp creases
export function crumple(n, p, seed) { const a = noise(n, p, 3, seed), b = noise(n, p * 2, 2, seed + 5), o = new Float32Array(n * n); for (let i = 0; i < o.length; i++) o[i] = .6 * Math.abs(a[i] * 2 - 1) * 1.6 + .4 * Math.abs(b[i] * 2 - 1) * 1.5; return o; }
const css = c => typeof c === 'number' ? `rgb(${c * 255 | 0},${c * 255 | 0},${c * 255 | 0})` : typeof c === 'string' ? c : `rgb(${c[0] * 255 | 0},${c[1] * 255 | 0},${c[2] * 255 | 0})`;
export class Skin {
  constructor(w, h, { c = .8, r = .5, m = 0, seed = 1 } = {}) { this.w = w; this.h = h; this.R = rng(seed); const mk = f => { const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d', { willReadFrequently: true }); g.fillStyle = f; g.fillRect(0, 0, w, h); return g; }; this.C = mk(css(c)); this.H = mk(css(.5)); this.S = mk(`rgb(0,${r * 255 | 0},${m * 255 | 0})`); }
  // fill a rectangle in any of the layers
  rect(x, y, w, h, { c, h: q, r, m, a = 1 } = {}) { if (c !== undefined) { this.C.globalAlpha = a; this.C.fillStyle = css(c); this.C.fillRect(x, y, w, h); this.C.globalAlpha = 1; } if (q !== undefined) { this.H.fillStyle = css(q); this.H.fillRect(x, y, w, h); } if (r !== undefined) { this.S.fillStyle = `rgb(0,${r * 255 | 0},${(m ?? 0) * 255 | 0})`; this.S.fillRect(x, y, w, h); } return this; }
  seam(x0, y0, x1, y1, t = 3, c = .25, a = .8, hh = .25) { for (const [g, s, al, k] of [[this.C, css(c), a, t], [this.H, css(hh), 1, t + 1]]) { g.globalAlpha = al; g.strokeStyle = s; g.lineWidth = k; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.globalAlpha = 1; } return this; }
  frame(x, y, w, h, t = 3, c = .25, a = .8, hh = .25) { return this.seam(x, y, x + w, y, t, c, a, hh).seam(x, y + h, x + w, y + h, t, c, a, hh).seam(x, y, x, y + h, t, c, a, hh).seam(x + w, y, x + w, y + h, t, c, a, hh); }
  dot(x, y, r, c = .3, a = .8, hh = .75) { for (const [g, s, al] of [[this.C, css(c), a], [this.H, css(hh), 1]]) { g.globalAlpha = al; g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; } return this; }
  bolts(x0, y0, x1, y1, step, r = 2, c = .35, a = .6) { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step)); for (let i = 0; i <= n; i++) this.dot(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r, c, a); return this; }
  text(s, x, y, size, c = .15, rot = 0, a = .85, font = '600') { const g = this.C; g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = a; g.fillStyle = css(c); g.font = `${font} ${size}px Helvetica, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore(); return this; }
  // tiny technical lettering that reads as print from a metre away
  print(x, y, w, n = 3, c = .2, a = .6) { for (let i = 0; i < n; i++) { let q = x; while (q < x + w * (.6 + .4 * this.R())) { const l = 2 + this.R() * 7; this.C.globalAlpha = a; this.C.fillStyle = css(c); this.C.fillRect(q, y + i * 6, l, 3); q += l + 2; } } this.C.globalAlpha = 1; return this; }
  stain(x, y, r, c, a) { const g = this.C, k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, css(c).replace('rgb', 'rgba').replace(')', `,${a})`)); k.addColorStop(1, css(c).replace('rgb', 'rgba').replace(')', ',0)')); g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); return this; }
  // grime: [amount of colour noise, of height noise, of roughness noise]; relief: optional Float32Array (square, size n) added to height
  done({ grime = [.06, .04, .1], period = 6, relief, rel = .5, bake = 0, aniso = 16, rep = true, seed = 3 } = {}) {
    const { w, h } = this, N = 512, a = noise(N, period, 5, seed), b = noise(N, period * 8, 3, seed + 31), c = this.C.getImageData(0, 0, w, h), H = this.H.getImageData(0, 0, w, h).data, S = this.S.getImageData(0, 0, w, h), D = c.data, E = S.data, rn = relief ? Math.round(Math.sqrt(relief.length)) : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, k = (y % N) * N + x % N, n = a[k] - .5, f = b[k] - .5, q = relief ? relief[(y % rn) * rn + x % rn] - .35 : 0, g = 1 + n * grime[0] * 2.4 + f * grime[0] + q * bake; D[i] *= g * (1 + n * grime[0] * .5); D[i + 1] *= g; D[i + 2] *= g * (1 - n * grime[0] * .5); E[i] = Math.max(0, Math.min(255, H[i] + (n + f) * grime[1] * 255 + q * rel * 255)); E[i + 1] = Math.max(8, Math.min(255, E[i + 1] + (n * 1.4 + f) * grime[2] * 255)); }
    this.C.putImageData(c, 0, 0); this.S.putImageData(S, 0, 0);
    const t = (g, s) => { const k = new THREE.CanvasTexture(g.canvas); k.colorSpace = s ? THREE.SRGBColorSpace : THREE.NoColorSpace; k.anisotropy = aniso; k.wrapS = k.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; k.generateMipmaps = true; k.minFilter = THREE.LinearMipmapLinearFilter; return k; };
    return { map: t(this.C, true), orm: t(this.S, false) };
  }
}
export const mat = ({ map, orm }, { bump = 1, rough = 1, metal = 1, scale = 1, color = 0xffffff, env = 1, side = THREE.FrontSide, ...o } = {}) => { if (scale !== 1) for (const t of [map, orm]) t.repeat.set(1 / scale, 1 / scale); const k = new (o.specularIntensity === undefined ? THREE.MeshStandardMaterial : THREE.MeshPhysicalMaterial)({ map, bumpMap: orm, bumpScale: bump * .022, roughnessMap: orm, metalnessMap: orm, roughness: rough, metalness: metal, color, vertexColors: true, envMapIntensity: env, side, ...o }); k.onBeforeCompile = trueBump; return k; };
// bump height in real metres: three.js normalises the surface derivatives, which makes relief grow with distance
const trueBump = q => { q.fragmentShader = q.fragmentShader.replace('#include <bumpmap_pars_fragment>', THREE.ShaderChunk.bumpmap_pars_fragment.replace('normalize( dFdx( surf_pos.xyz ) )', 'dFdx( surf_pos.xyz )').replace('normalize( dFdy( surf_pos.xyz ) )', 'dFdy( surf_pos.xyz )')); };

// ---------------------------------------------------------------- the surfaces
export function makeMats() {
  const M = {}, P = (k, s) => s.R() * k;
  const cr = crumple(512, 9, 11), cr2 = crumple(512, 16, 4);
  { // pressurised modules: shield panels round the hull. u = 14 m of circumference, v = 7 m
    const s = new Skin(2048, 1024, { c: .80, r: .40, m: .42, seed: 21 }), U = 16, rows = [0, .14, .36, .58, .80, 1];
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < U; i++) { const x = i * 128, y = rows[j] * 1024, h = (rows[j + 1] - rows[j]) * 1024, w = (j + i) % 5 === 0 ? 256 : 128; if ((j + i) % 5 === 1) continue; const k = .78 + P(.12, s); s.rect(x + 1, y + 1, w - 2, h - 2, { c: [k, k * .997, k * .985], h: .46 + P(.08, s), r: .36 + P(.14, s), m: .2 + P(.14, s) }); s.frame(x, y, w, h, 2.4, .16, .8, .2); s.bolts(x + 9, y + 9, x + w - 9, y + 9, 24, 1.6); s.bolts(x + 9, y + h - 9, x + w - 9, y + h - 9, 24, 1.6); if (P(1, s) < .35) s.bolts(x + w / 2, y + 14, x + w / 2, y + h - 14, 24, 1.3, .4, .5); if (P(1, s) < .4) s.print(x + 20 + P(40, s), y + 24 + P(h * .5, s), 44, 3); if (P(1, s) < .35) s.rect(x + 30 + P(50, s), y + 40 + P(h * .4, s), 5, 26, { c: .07, h: .15 }); if (P(1, s) < .25) s.frame(x + 30, y + h * .4, 46, 34, 2, .25, .7); if (P(1, s) < .3) s.dot(x + 30 + P(60, s), y + 30 + P(h * .6, s), 5, .1, .9, .2); }
    for (let i = 0; i < 26; i++) s.stain(P(2048, s), P(1024, s), 60 + P(160, s), [.35, .32, .28], .10); M.hull = mat(s.done({ grime: [.05, .03, .12] }), { bump: 1.4 });
  }
  { // Kibo: long narrow plates with rows of dashes, thin white bands
    const s = new Skin(2048, 2048, { c: .78, r: .36, m: .45, seed: 5 }), U = 24, w = 2048 / U; const rows = [0, .05, .2, .35, .5, .65, .8, .95, 1];
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < U; i++) { const x = i * w, y = rows[j] * 2048, h = (rows[j + 1] - rows[j]) * 2048, k = .77 + P(.12, s) - (i % 6 === 2 ? .08 : 0); s.rect(x, y, w, h, { c: [k, k, k * .985], h: .45 + P(.1, s), r: .3 + P(.16, s), m: .24 + P(.12, s) }); s.frame(x, y, w, h, 2, .2, .75, .22); s.bolts(x + 7, y + 10, x + 7, y + h - 10, 30, 1.5); if (i % 3 === 1 && h > 200) { for (let q = y + 20; q < y + h - 20; q += 17) s.rect(x + w * .5, q, 3, 11, { c: .06, h: .15 }); } if (i % 4 === 3 && h > 200) { s.frame(x + 14, y + h * .2, w - 28, h * .25, 1.6, .3, .6); s.frame(x + 14, y + h * .55, w - 28, h * .25, 1.6, .3, .6); } if (P(1, s) < .25) s.print(x + 14, y + 30 + P(h * .5, s), 40, 3); if (P(1, s) < .2) s.rect(x + 20, y + P(h, s), 30, 6, { c: [.55, .38, .1], h: .7 }); }
    for (const v of [.2, .5, .8]) s.rect(0, v * 2048 - 5, 2048, 10, { c: .88, h: .78, r: .4, m: .2 }); M.jem = mat(s.done({ grime: [.05, .03, .1] }), { bump: 1.5 });
  }
  { // Kibo logistics module: rectangular coffers with dark slots
    const s = new Skin(2048, 1024, { c: .74, r: .42, m: .3, seed: 9 }); for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) { const w = 2048 / 12, h = j === 0 ? 120 : (1024 - 120) / 3, x = i * w, y = j === 0 ? 0 : 120 + (j - 1) * h, k = .80 + P(.07, s); s.rect(x, y, w, h, { c: [k * .99, k * .995, k * 1.005], h: .5, r: .36 + P(.12, s), m: .3 }); s.frame(x, y, w, h, 3, .28, .85, .15); if (i % 3 !== 1 && j > 0) { for (const [a, b, c, d] of [[.1, .08, .36, .38], [.54, .08, .36, .38], [.1, .54, .36, .38], [.54, .54, .36, .38]]) { s.rect(x + a * w, y + b * h, c * w, d * h, { h: .36 }); s.frame(x + a * w, y + b * h, c * w, d * h, 2.5, .42, .8, .72); } } else { s.bolts(x + w * .25, y + 12, x + w * .25, y + h - 12, 26, 2); s.bolts(x + w * .75, y + 12, x + w * .75, y + h - 12, 26, 2); } if (P(1, s) < .8) s.rect(x + w * .48, y + h * .35, 9, 46, { c: .1, h: .1 }); s.print(x + 20, y + h - 40, 50, 2, .3, .4); }
    M.jlp = mat(s.done({ grime: [.04, .03, .1] }), { bump: 1.6 });
  }
  { // Russian segment: sewn blankets, warm white, stained near the thrusters
    const s = new Skin(2048, 2048, { c: [.86, .845, .81], r: .74, m: 0, seed: 77 }), U = 10, V = 8; for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const w = 2048 / U, h = 2048 / V, x = i * w, y = j * h, k = .9 + P(.13, s); s.rect(x, y, w, h, { c: [.90 * k, .885 * k, .85 * k], h: .46 + P(.08, s) }); s.frame(x, y, w, h, 2.2, [.36, .30, .22], .6, .2); for (let q = 0; q < w; q += 9) { s.rect(x + q, y + 6, 4, 2, { c: [.6, .56, .48], a: .45 }); } if (P(1, s) < .4) { s.rect(x + 24, y + 30, 50 + P(80, s), 40 + P(60, s), { c: [.85 * k, .83 * k, .79 * k], h: .64 }); } if (P(1, s) < .22) s.print(x + 20 + P(90, s), y + 30 + P(170, s), 50, 2, [.5, .46, .40], .3); if (P(1, s) < .5) { const a = x + P(w, s); s.seam(a, y, a + P(14, s) - 7, y + h, 1.6, [.4, .34, .26], .5, .3); } if (P(1, s) < .5) s.dot(x + P(w, s), y + P(h, s), 5, [.3, .26, .2], .8); }
    for (let i = 0; i < 46; i++) s.stain(P(2048, s), P(2048, s), 40 + P(150, s), [.5, .42, .30], .09); M.ru = mat(s.done({ grime: [.09, .05, .1], relief: cr2, rel: .18, bake: .04 }), { bump: 1.5 });
  }
  { // white multilayer blanket for boxes and structure, tile = 2 m
    const s = new Skin(1024, 1024, { c: [.84, .835, .82], r: .7, seed: 3 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const k = .82 + P(.09, s); s.rect(i * 256, j * 256, 256, 256, { c: [k, k * .99, k * .965], h: .5 }); s.frame(i * 256, j * 256, 256, 256, 2.4, [.55, .53, .48], .6, .3); for (let q = 6; q < 256; q += 13) { s.rect(i * 256 + q, j * 256 + 7, 6, 2, { c: [.5, .46, .38], a: .7 }); s.rect(i * 256 + 7, j * 256 + q, 2, 6, { c: [.5, .46, .38], a: .7 }); } if (P(1, s) < .5) s.print(i * 256 + 40, j * 256 + 40 + P(150, s), 70, 3, .3, .5); }
    M.mli = mat(s.done({ grime: [.06, .03, .1], relief: cr, rel: .24, bake: .04 }), { bump: .9, scale: 2 });
  }
  M.cream = M.mli.clone(); M.cream.color.set(0xfffbf6); M.cream.onBeforeCompile = trueBump;
  { // quilted covers, sun-tanned in patches, tile = 2.4 m
    const s = new Skin(1024, 1024, { c: [.86, .85, .81], r: .75, seed: 91 }); for (let i = 0; i < 90; i++) { const x = P(1024, s), y = P(1024, s), q = P(1, s); for (let j = 0; j < 5; j++) s.stain(x + P(90, s) - 45, y + P(90, s) - 45, 18 + P(40, s), q < .5 ? [.70, .66, .57] : [.95, .94, .90], .34); } for (let i = 0; i < 4; i++) { s.seam(i * 256, 0, i * 256, 1024, 3, [.45, .40, .32], .6, .2); s.seam(0, i * 256, 1024, i * 256, 3, [.45, .40, .32], .6, .2); } for (let i = 0; i < 26; i++) { const x = P(1024, s), y = P(1024, s); s.rect(x, y, 30 + P(60, s), 14 + P(30, s), { c: [.90, .89, .86], h: .66 }); } M.quilt = mat(s.done({ grime: [.08, .05, .1], relief: cr, rel: .4, bake: .10 }), { bump: 2, scale: 2.4 });
  }
  { // painted equipment panels, tile = 3 m
    const s = new Skin(1024, 1024, { c: .8, r: .5, m: .1, seed: 14 }); const cut = (x, y, w, h, d) => { if (d > 0 && (w > 150 || h > 150)) { const t = .35 + P(.3, s); if (w > h) { cut(x, y, w * t, h, d - 1); cut(x + w * t, y, w * (1 - t), h, d - 1); } else { cut(x, y, w, h * t, d - 1); cut(x, y + h * t, w, h * (1 - t), d - 1); } return; } const k = .74 + P(.15, s); s.rect(x, y, w, h, { c: [k, k * .995, k * .98], h: .44 + P(.12, s), r: .42 + P(.22, s), m: P(.25, s) }); s.frame(x, y, w, h, 2.4, .2, .75, .2); s.bolts(x + 8, y + 8, x + w - 8, y + 8, 22, 2); s.bolts(x + 8, y + h - 8, x + w - 8, y + h - 8, 22, 2); if (P(1, s) < .3) s.print(x + 12, y + h * .4, w * .5, 3, .2, .6); if (P(1, s) < .2) for (let q = y + 18; q < y + h - 16; q += 8) s.rect(x + 14, q, w - 28, 3, { c: .25, h: .25 }); if (P(1, s) < .18) s.rect(x + w * .3, y + h * .3, w * .3, h * .2, { c: .22, h: .6, r: .5 }); }; cut(0, 0, 1024, 1024, 7);
    for (let i = 0; i < 20; i++) s.stain(P(1024, s), P(1024, s), 30 + P(90, s), [.4, .34, .26], .14); M.panel = mat(s.done({ grime: [.06, .03, .12] }), { bump: 1.8, scale: 3 });
  }
  { // front wall of the truss: shield plates in frames, tile = 6.4 x 3.2 m
    const s = new Skin(2048, 1024, { c: .70, r: .5, m: .18, seed: 33 }); let x = 0; while (x < 2048) { const big = P(1, s) < .45, w = Math.min(2048 - x, big ? 210 + P(90, s) : 70 + P(50, s)), n = big ? 2 : 5 + (P(3, s) | 0); for (let j = 0; j < n; j++) { const y = j * 1024 / n, h = 1024 / n, k = .72 + P(.14, s); s.rect(x, y, w, h, { c: [k, k * .996, k * .985], h: .44 + P(.12, s), r: .42 + P(.2, s), m: .1 + P(.2, s) }); s.frame(x, y, w, h, 3, .14, .85, .15); s.bolts(x + 9, y + 9, x + w - 9, y + 9, 26, 2); s.bolts(x + 9, y + 12, x + 9, y + h - 12, 26, 2); if (big && P(1, s) < .6) s.seam(x + 14, y + h * .5, x + w - 14, y + h * .5, 2, .25, .6); if (P(1, s) < .25) s.print(x + 16, y + h * .3, 50, 3, .15, .6); if (P(1, s) < .2) s.dot(x + w * .6, y + h * .6, 7, .08, .9, .15); } s.seam(x, 0, x, 1024, 6, .84, .8, .7); x += w; } s.seam(0, 512, 2048, 512, 4, .2, .7);
    for (let i = 0; i < 40; i++) s.stain(P(2048, s), P(1024, s), 30 + P(120, s), [.3, .25, .2], .16); M.wall = mat(s.done({ grime: [.08, .03, .12] }), { bump: 2 });
  }
  { // radiator sheet: one hinged panel, 3.5 x 2.8 m, fine tubes
    const s = new Skin(1024, 1024, { c: .86, r: .36, m: 0, seed: 8 }); for (let y = 0; y < 1024; y += 24) { s.rect(0, y, 1024, 3, { c: .76, h: .40, a: .7 }); s.rect(0, y + 11, 1024, 2, { c: .90, h: .6, a: .5 }); } for (const x of [341, 682]) s.seam(x, 0, x, 1024, 2, .6, .5, .4); s.rect(0, 0, 1024, 14, { c: .62, h: .7 }); s.rect(0, 1010, 1024, 14, { c: .62, h: .7 }); s.rect(0, 0, 10, 1024, { c: .74, h: .7 }); s.rect(1014, 0, 10, 1024, { c: .74, h: .7 });
    M.rad = mat(s.done({ grime: [.035, .02, .12] }), { bump: .8, side: THREE.DoubleSide });
  }
  { // old solar blanket: one strip 4.55 m wide, 10 leaves of 0.39 m; copper-brown cells, pale grid, gold edge
    const s = new Skin(1024, 1024, { c: [.54, .395, .205], r: .7, m: .12, seed: 41 }), n = 10, c = 6, e = 34, w = (1024 - 2 * e) / c, h = 1024 / n; for (let j = 0; j < n; j++) for (let i = 0; i < c; i++) { const k = .88 + P(.24, s), x = e + i * w, y = j * h; s.rect(x + 5, y + 6, w - 10, h - 12, { c: [.300 * k, .190 * k, .090 * k], h: .55, r: .62 + P(.1, s), m: 0 }); for (let q = 1; q < 4; q++) s.rect(x + 5 + q * (w - 10) / 4, y + 6, 1.6, h - 12, { c: [.40, .27, .16], a: .5 }); s.seam(x + 5, y + h / 2, x + w - 5, y + h / 2, 1.5, [.30, .18, .10], .6, .5); } for (let j = 0; j < n; j++) s.rect(0, j * h - 2, 1024, 5, { c: [.57, .42, .225], h: .6, r: .7 });
    for (const x of [0, 1024 - e]) { s.rect(x, 0, e, 1024, { c: [.66, .50, .21], h: .6, r: .6, m: 0 }); for (let j = 0; j < n; j++) s.rect(x, j * h - 4, e, 8, { c: [.55, .34, .10], h: .4 }); }
    const t = s.done({ grime: [.07, .03, .08], rep: true }); M.saw = mat(t, { bump: .5, side: THREE.DoubleSide, env: .7, emissiveMap: t.map, emissive: new THREE.Color(.10, .032, .018) });
  }
  { // roll-out arrays: dark violet cells, grey wires, dull red cross bands. 3 m x 3.6 m
    const s = new Skin(1024, 1024, { c: [.17, .165, .22], r: .27, m: 0, seed: 51 }); const c = 8, n = 20, w = 128, h = 1024 / n; for (let j = 0; j < n; j++) for (let i = 0; i < c; i++) { const k = .8 + P(.4, s); s.rect(i * w + 3, j * h + 2, w - 6, h - 4, { c: [.155 * k, .146 * k, .188 * k], h: .55, r: .26, m: 0 }); } for (let i = 0; i < c; i++) s.rect(i * w - 2, 0, 4, 1024, { c: [.34, .34, .40], h: .6 }); for (let j = 0; j < n; j += 5) s.rect(0, j * h - 3, 1024, 7, { c: [.43, .20, .27], h: .62 });
    M.irosa = mat(s.done({ grime: [.10, .01, .004], period: 3 }), { bump: 0, side: THREE.DoubleSide, env: .6, rough: .62, specularIntensity: .02 });
  }
  M.irosa.userData.lean = { value: new THREE.Vector3() }; M.irosa.onBeforeCompile = q => { trueBump(q); q.uniforms.lean = M.irosa.userData.lean; q.fragmentShader = 'uniform vec3 lean;\n' + q.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + (viewMatrix * vec4(lean, 0.)).xyz);'); };
  { // Russian and capsule arrays, tile = 1 m: near-black cells in a fine light grid
    const s = new Skin(1024, 1024, { c: [.60, .60, .64], r: .5, m: .1, seed: 61 }), n = 12, w = 1024 / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = .88 + P(.24, s); s.rect(i * w + 2, j * w + 2, w - 4, w - 4, { c: [.235 * k, .235 * k, .285 * k], h: .56, r: .24 + P(.14, s), m: .3 }); s.rect(i * w + 2, j * w + w * .5, w - 4, 1.5, { c: [.42, .42, .47], a: .6 }); } M.cells = mat(s.done({ grime: [.06, .02, .1] }), { bump: .7, side: THREE.DoubleSide, emissive: 0x24232a });
  }
  { // back of a folded array: tan sheet, diagonal stays
    const s = new Skin(512, 512, { c: [.73, .675, .60], r: .7, seed: 62 }); s.seam(0, 0, 512, 512, 4, [.80, .72, .56], .8, .7).seam(512, 0, 0, 512, 4, [.80, .72, .56], .8, .7).frame(6, 6, 500, 500, 10, [.36, .30, .22], .8, .7); for (let q = 64; q < 512; q += 64) s.seam(0, q, 512, q, 1.5, [.5, .42, .30], .5); const t = s.done({ grime: [.08, .03, .1] }); M.tan = mat(t, { bump: 1, side: THREE.DoubleSide, emissiveMap: t.map, emissive: 0xaaa79c });
  }
  { // gold foil, tile = 1 m
    const s = new Skin(512, 512, { c: [.80, .66, .36], r: .5, m: .25, seed: 63 }); for (let q = 0; q < 512; q += 128) { s.seam(q, 0, q, 512, 2, [.5, .34, .1], .7); s.seam(0, q, 512, q, 2, [.5, .34, .1], .7); } M.gold = mat(s.done({ grime: [.08, .03, .15], relief: cr, rel: .5, bake: .12 }), { bump: 1.8 });
  }
  { // capsule blankets, grey-green cloth. u round the hull, v along
    const s = new Skin(1024, 1024, { c: [.44, .44, .41], r: .88, seed: 64 }); for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) { const k = .86 + P(.28, s); s.rect(i * 85.3, j * 204.8, 85.3, 204.8, { c: [.46 * k, .46 * k, .425 * k], h: .45 + P(.1, s) }); s.frame(i * 85.3, j * 204.8, 85.3, 204.8, 2, [.16, .16, .14], .7, .2); if (P(1, s) < .3) s.print(i * 85 + 12, j * 204 + 60, 50, 3, .7, .4); } for (let i = 0; i < 70; i++) { const x = P(1024, s), y = P(1024, s); s.seam(x, y, x + P(50, s) - 25, y + 60 + P(140, s), 2, [.22, .22, .2], .35, .32); } M.cloth = mat(s.done({ grime: [.12, .06, .06], relief: cr2, rel: .4, bake: .2 }), { bump: 3 });
  }
  { // clean white capsule: thermal tiles and paint
    const s = new Skin(1024, 1024, { c: .88, r: .34, seed: 65 }); for (const y of [180, 420, 700, 930]) s.seam(0, y, 1024, y, 1.6, .55, .5, .4); for (let i = 0; i < 8; i++) s.seam(i * 128 + 30, 0, i * 128 + 30, 1024, 1.5, .6, .4, .42); for (let i = 0; i < 22; i++) s.stain(P(1024, s), P(1024, s), 60 + P(120, s), [.6, .56, .5], .10); M.white = mat(s.done({ grime: [.025, .015, .06] }), { bump: .8 });
  }
  { // bare metal, dark anodised parts, plain paint (tinted by vertex colour)
    const s = new Skin(512, 512, { c: .78, r: .38, m: .92, seed: 66 }); for (let i = 0; i < 60; i++) s.seam(0, P(512, s), 512, P(512, s), 1, .6, .25, .47); M.metal = mat(s.done({ grime: [.08, .02, .2] }), { bump: .5 });
    const p = new Skin(512, 512, { c: .92, r: .55, seed: 67 }); for (let i = 0; i < 26; i++) p.stain(P(512, p), P(512, p), 20 + P(70, p), [.5, .45, .38], .16); M.paint = mat(p.done({ grime: [.07, .03, .14] }), { bump: .8 });
  }
  M.glass = new THREE.MeshStandardMaterial({ color: 0x05070b, roughness: .08, metalness: .3, vertexColors: true });
  return M;
}
