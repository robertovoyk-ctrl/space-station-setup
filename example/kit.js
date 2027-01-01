// Geometry kit: thousands of small parts are written into one buffer per material, so the station is a few dozen draw calls.
import * as THREE from 'three';
import { rng } from '../kit/look.js';
const V = THREE.Vector3, M4 = THREE.Matrix4, UP = new V(0, 1, 0), tmp = new V(), nm = new THREE.Matrix3();
export const v3 = (x, y, z) => new V(x, y, z);
const cache = new Map(), memo = (k, f) => { let g = cache.get(k); if (!g) cache.set(k, g = f()); return g; };
// box with a 45-degree bevel on all twelve edges: the bevel is what catches the light
function bevelBox(w, h, d, b) {
  const X = w / 2, Y = h / 2, Z = d / 2; b = Math.min(b, X * .8, Y * .8, Z * .8); const P = [], N = [], U = [], I = [];
  const quad = (pts, n) => { const o = P.length / 3, a = Math.abs(n[0]), c = Math.abs(n[1]), e = Math.abs(n[2]); for (const p of pts) { P.push(...p); N.push(...n); U.push(a >= c && a >= e ? p[2] : p[0], c > a && c >= e ? p[2] : p[1]); } const q = new V(...pts[1]).sub(tmp.set(...pts[0])), r = new V(...pts[2]).sub(tmp.set(...pts[0])); const f = q.cross(r).dot(new V(...n)) > 0; for (let i = 1; i < pts.length - 1; i++) f ? I.push(o, o + i, o + i + 1) : I.push(o, o + i + 1, o + i); };
  for (const s of [-1, 1]) { quad([[s * X, -Y + b, -Z + b], [s * X, Y - b, -Z + b], [s * X, Y - b, Z - b], [s * X, -Y + b, Z - b]], [s, 0, 0]); quad([[-X + b, s * Y, -Z + b], [X - b, s * Y, -Z + b], [X - b, s * Y, Z - b], [-X + b, s * Y, Z - b]], [0, s, 0]); quad([[-X + b, -Y + b, s * Z], [X - b, -Y + b, s * Z], [X - b, Y - b, s * Z], [-X + b, Y - b, s * Z]], [0, 0, s]); }
  const k = Math.SQRT1_2; if (b > 0) for (const s of [-1, 1]) for (const t of [-1, 1]) {
    quad([[s * X, t * (Y - b), -Z + b], [s * (X - b), t * Y, -Z + b], [s * (X - b), t * Y, Z - b], [s * X, t * (Y - b), Z - b]], [s * k, t * k, 0]);
    quad([[s * X, -Y + b, t * (Z - b)], [s * (X - b), -Y + b, t * Z], [s * (X - b), Y - b, t * Z], [s * X, Y - b, t * (Z - b)]], [s * k, 0, t * k]);
    quad([[-X + b, s * Y, t * (Z - b)], [-X + b, s * (Y - b), t * Z], [X - b, s * (Y - b), t * Z], [X - b, s * Y, t * (Z - b)]], [0, s * k, t * k]);
    for (const u of [-1, 1]) quad([[s * X, t * (Y - b), u * (Z - b)], [s * (X - b), t * Y, u * (Z - b)], [s * (X - b), t * (Y - b), u * Z]], [s * .577, t * .577, u * .577]); }
  return { p: new Float32Array(P), n: new Float32Array(N), u: new Float32Array(U), i: I };
}
const from = g => { if (!g.index) { const c = g.attributes.position.count; g.setIndex([...Array(c).keys()]); } return { p: g.attributes.position.array, n: g.attributes.normal.array, u: g.attributes.uv.array, i: g.index.array }; };
export class Kit {
  constructor(seed = 7) { this.b = new Map(); this.m = new M4(); this.st = []; this.R = rng(seed); this.tint = 1; }
  push(...a) { this.st.push(this.m.clone()); this.m.multiply(a[0] instanceof M4 ? a[0] : T(...a)); return this; }
  pop() { this.m = this.st.pop(); return this; }
  in(m, f) { this.push(m); f(); this.pop(); return this; }
  // mat: bucket name. c: [r,g,b] linear tint or a grey number. box: take uv from metres on the largest face
  raw(mat, g, L, c = 1, uvs = 1, du = 0, dv = 0) {
    let b = this.b.get(mat); if (!b) this.b.set(mat, b = { P: [], N: [], U: [], C: [], I: [], n: 0 });
    const m = L ? new M4().multiplyMatrices(this.m, L) : this.m, e = m.elements, n = g.p.length / 3, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3); nm.getNormalMatrix(m); const k = nm.elements, flip = m.determinant() < 0;
    const r = typeof c === 'number' ? c : c[0], gg = typeof c === 'number' ? c : c[1], bb = typeof c === 'number' ? c : c[2];
    for (let i = 0; i < n; i++) { const a = i * 3, x = g.p[a], y = g.p[a + 1], z = g.p[a + 2], X = g.n[a], Y = g.n[a + 1], Z = g.n[a + 2]; P[a] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[a + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[a + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const p = k[0] * X + k[3] * Y + k[6] * Z, q = k[1] * X + k[4] * Y + k[7] * Z, s = k[2] * X + k[5] * Y + k[8] * Z, l = 1 / Math.hypot(p, q, s); N[a] = p * l; N[a + 1] = q * l; N[a + 2] = s * l; C[a] = r; C[a + 1] = gg; C[a + 2] = bb; U[i * 2] = g.u[i * 2] * uvs + du; U[i * 2 + 1] = g.u[i * 2 + 1] * uvs + dv; }
    const I = new Uint32Array(g.i.length); for (let i = 0; i < I.length; i += 3) { I[i] = g.i[i] + b.n; I[i + 1] = g.i[i + (flip ? 2 : 1)] + b.n; I[i + 2] = g.i[i + (flip ? 1 : 2)] + b.n; }
    b.P.push(P); b.N.push(N); b.U.push(U); b.C.push(C); b.I.push(I); b.n += n; return this;
  }
  vary(c, a = .08) { const k = 1 + (this.R() - .5) * 2 * a, w = (this.R() - .5) * a * .5; return typeof c === 'number' ? [c * k * (1 + w), c * k, c * k * (1 - w)] : [c[0] * k * (1 + w), c[1] * k, c[2] * k * (1 - w)]; }
  box(mat, x, y, z, w, h, d, c = 1, o = {}) { const b = o.b ?? Math.min(.03, Math.min(w, h, d) * .18), g = memo('b' + [w, h, d, b].map(q => q.toFixed(3)), () => bevelBox(w, h, d, b)); const s = o.uv ?? 1; return this.raw(mat, g, T(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0), this.vary(c, o.v ?? .08), s, this.R() * 7, this.R() * 7); }
  // cylinder / cone along +y of a local frame that points from a to b
  rod(mat, a, b, r, c = 1, seg = 6, r2 = r, caps = false) { const d = b.clone().sub(a), l = d.length(), k = memo('c' + [seg, caps, (r2 / r).toFixed(3)], () => from(new THREE.CylinderGeometry(r2 / r, 1, 1, seg, 1, !caps))); return this.raw(mat, k, new M4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), new V(r, l, r)), this.vary(c, .05)); }
  // square beam between two points
  beam(mat, a, b, w, c = 1, h = w) { const d = b.clone().sub(a), l = d.length(); d.normalize(); const s = Math.abs(d.y) > .95 ? v3(1, 0, 0) : UP, x = new V().crossVectors(s, d).normalize(), y = new V().crossVectors(d, x), m = new M4().makeBasis(x, y, d).setPosition(a.clone().add(b).multiplyScalar(.5)); return this.raw(mat, memo('b' + [w, h, l].map(q => q.toFixed(2)) + 'bm', () => bevelBox(w, h, l, w * .14)), m, this.vary(c, .06), 1, this.R() * 5, this.R() * 5); }
  cyl(mat, x, y, z, r, h, c = 1, o = {}) { const s = o.seg ?? 20, k = memo('k' + [r.toFixed(3), (o.r2 ?? r).toFixed(3), h.toFixed(3), s, !!o.open], () => from(new THREE.CylinderGeometry(o.r2 ?? r, r, h, s, 1, !!o.open))); return this.raw(mat, k, T(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0), this.vary(c, o.v ?? .05), o.uv ?? 1); }
  ball(mat, x, y, z, r, c = 1, o = {}) { const k = memo('s' + (o.seg ?? 20), () => from(new THREE.SphereGeometry(1, o.seg ?? 20, Math.ceil((o.seg ?? 20) * .6)))); return this.raw(mat, k, T(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, r * (o.sx ?? 1), r * (o.sy ?? 1), r * (o.sz ?? 1)), c, o.uv ?? 1); }
  // surface of revolution around +y. pts: [radius, y]; u runs 0..1 around, v is y mapped to v0..v1
  lathe(mat, pts, c = 1, seg = 64, v0 = 0, v1 = 1, rep = 1) {
    const P = [], N = [], U = [], I = [], y0 = pts[0][1], y1 = pts[pts.length - 1][1]; let o = 0; const sn = pts.slice(1).map((q, j) => { const dr = q[0] - pts[j][0], dy = q[1] - pts[j][1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; }), vn = (j, k) => { const a = sn[j], b = sn[k]; if (!b || a[0] * b[0] + a[1] * b[1] < .8) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
    for (let j = 0; j < pts.length - 1; j++) { const [r0, a] = pts[j], [r1, b] = pts[j + 1], n0 = vn(j, j - 1), n1 = vn(j, j + 1);
      for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, s = Math.sin(t), k = Math.cos(t); for (const [r, y, n] of [[r0, a, n0], [r1, b, n1]]) { P.push(r * s, y, r * k); N.push(n[0] * s, n[1], n[0] * k); U.push(i / seg * rep, v0 + (v1 - v0) * (y1 === y0 ? r : (y - y0) / (y1 - y0))); } }
      for (let i = 0; i < seg; i++) { const q = o + i * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } o += (seg + 1) * 2; }
    return this.raw(mat, { p: new Float32Array(P), n: new Float32Array(N), u: new Float32Array(U), i: I }, null, c);
  }
  ring(mat, r, t, y, c = 1, seg = 48) { return this.raw(mat, memo('t' + [r.toFixed(3), t.toFixed(3), seg], () => from(new THREE.TorusGeometry(r, t, 6, seg))), T(0, y, 0, Math.PI / 2, 0, 0), c); }
  tube(mat, pts, r, c = 1, seg = 5, n = 0) { const g = from(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .4), n || pts.length * 5, r, seg)); return this.raw(mat, g, null, c); }
  quad(mat, a, b, c_, d, c = 1, uv = [0, 0, 1, 1]) { const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(); return this.raw(mat, { p: new Float32Array([...a, ...b, ...c_, ...d]), n: new Float32Array([...n, ...n, ...n, ...n]), u: new Float32Array([uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]]), i: [0, 1, 2, 0, 2, 3] }, null, c); }
  // handrail: a bar on two or more feet, standing h above the surface along the y axis
  rail(a, b, up, c = YEL, h = .1, r = .016) { const A = a.clone().addScaledVector(up, h), B = b.clone().addScaledVector(up, h), n = Math.max(1, Math.round(a.distanceTo(b) / 1.1)); this.rod('paint', A, B, r, c, 6); for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); this.rod('paint', p, p.clone().addScaledVector(up, h), r * 1.1, c, 5); } return this; }
  // square lattice beam between two points: 4 chords, battens and zig-zag diagonals
  lattice(mat, a, b, w, n, r, c = 1, upHint) { const d = b.clone().sub(a).normalize(), s = upHint || (Math.abs(d.y) > .9 ? v3(1, 0, 0) : UP), x = new V().crossVectors(s, d).normalize().multiplyScalar(w / 2), y = new V().crossVectors(d, x).normalize().multiplyScalar(w / 2), K = [[1, 1], [-1, 1], [-1, -1], [1, -1]], at = (i, k) => a.clone().lerp(b, i / n).addScaledVector(x, K[k % 4][0]).addScaledVector(y, K[k % 4][1]);
    for (let k = 0; k < 4; k++) { this.rod(mat, at(0, k), at(n, k), r * 1.3, c, 5); for (let i = 0; i <= n; i++) { this.rod(mat, at(i, k), at(i, k + 1), r, c, 4); if (i < n) this.rod(mat, at(i, k + (i % 2)), at(i + 1, k + 1 - (i % 2)), r, c, 4); } } return this; }
  build(mats, group = new THREE.Group()) { for (const [k, b] of this.b) { const cat = (A, n, K = Float32Array) => { const o = new K(n); let i = 0; for (const a of A) { o.set(a, i); i += a.length; } return o; }, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(cat(b.P, b.n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(cat(b.N, b.n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(cat(b.U, b.n * 2), 2)); g.setAttribute('color', new THREE.BufferAttribute(cat(b.C, b.n * 3), 3)); g.setIndex(new THREE.BufferAttribute(cat(b.I, b.I.reduce((s, a) => s + a.length, 0), Uint32Array), 1));
      if (!mats[k]) throw new Error('no material ' + k); const o = new THREE.Mesh(g, mats[k]); o.castShadow = o.receiveShadow = true; o.name = k; group.add(o); } this.b.clear(); return group; }
}
export const YEL = [.50, .33, .05];
export function T(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { return new M4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V(sx, sy, sz)); }
// frame whose +y points along dir; roll turns it around dir
export function along(x, y, z, dir, roll = 0) { const d = new V(...dir).normalize(), q = new THREE.Quaternion().setFromUnitVectors(UP, d); if (roll) q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, roll)); return new M4().compose(new V(x, y, z), q, new V(1, 1, 1)); }
