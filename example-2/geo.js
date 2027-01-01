// Geometry kit: every part is appended to a few big buffers (one per material), so the whole station is a dozen draw calls.
import * as THREE from 'three';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _t = new THREE.Matrix4();
// pose: position + euler XYZ (+ uniform scale)
export const P = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new THREE.Vector3(s, s, s));
// frame whose local +Y points along `dir`, origin at `o`, local +Z as close to `ref` as possible
export function aim(o, dir, ref) {
  const y = dir.clone().normalize(); let r = ref || (Math.abs(y.y) < .95 ? V(0, 1, 0) : V(0, 0, 1));
  const x = new THREE.Vector3().crossVectors(y, r); if (x.lengthSq() < 1e-8) x.crossVectors(y, V(1, 0, 0)); x.normalize();
  const z = new THREE.Vector3().crossVectors(x, y);
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(o);
}

// ---------- primitives: { p, n, u, i, rawU? }  (u in metres unless rawU) ----------
export function box(w, h, d, bv = 0) {
  const H = [w / 2, h / 2, d / 2]; bv = Math.min(bv, H[0] * .49, H[1] * .49, H[2] * .49);
  const p = [], n = [], u = [], ix = [];
  const vid = (a, s, sg) => { const b = (a + 1) % 3, c = (a + 2) % 3; return (a * 2 + (s > 0 ? 1 : 0)) * 4 + (sg[b] > 0 ? 1 : 0) + (sg[c] > 0 ? 2 : 0); };
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const b = (a + 1) % 3, c = (a + 2) % 3, f = a * 2 + (s > 0 ? 1 : 0);
    for (let k = 0; k < 4; k++) { const sb = k & 1 ? 1 : -1, sc = k & 2 ? 1 : -1, q = [0, 0, 0]; q[a] = s * H[a]; q[b] = sb * (H[b] - bv); q[c] = sc * (H[c] - bv); p.push(q[0], q[1], q[2]); const nn = [0, 0, 0]; nn[a] = s; n.push(nn[0], nn[1], nn[2]); u.push(q[b] + f * 1.37, q[c] + f * 2.11); }
  }
  const tri = (i0, i1, i2, ox, oy, oz) => { // orient so that the face looks along (ox,oy,oz)
    const ax = p[i1 * 3] - p[i0 * 3], ay = p[i1 * 3 + 1] - p[i0 * 3 + 1], az = p[i1 * 3 + 2] - p[i0 * 3 + 2], bx = p[i2 * 3] - p[i0 * 3], by = p[i2 * 3 + 1] - p[i0 * 3 + 1], bz = p[i2 * 3 + 2] - p[i0 * 3 + 2];
    const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx; if (cx * ox + cy * oy + cz * oz >= 0) ix.push(i0, i1, i2); else ix.push(i0, i2, i1);
  };
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const f = (a * 2 + (s > 0 ? 1 : 0)) * 4, o = [0, 0, 0]; o[a] = s; tri(f, f + 1, f + 3, ...o); tri(f, f + 3, f + 2, ...o); }
  if (bv > 0) {
    for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
      const c = 3 - a - b, s0 = [0, 0, 0], s1 = [0, 0, 0]; s0[a] = sa; s0[b] = sb; s0[c] = -1; s1[a] = sa; s1[b] = sb; s1[c] = 1;
      const A1 = vid(a, sa, s0), A2 = vid(a, sa, s1), B1 = vid(b, sb, s0), B2 = vid(b, sb, s1), o = [0, 0, 0]; o[a] = sa; o[b] = sb;
      tri(A1, A2, B2, ...o); tri(A1, B2, B1, ...o);
    }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const sg = [sx, sy, sz]; tri(vid(0, sx, sg), vid(1, sy, sg), vid(2, sz, sg), sx, sy, sz); }
  }
  return { p, n, u, i: ix };
}

// surface of revolution around +Y. prof = [[r, y, sharp?], ...] from bottom to top. o: { arc:[a0,a1], uTiles }
export function lathe(prof, seg = 24, o = {}) {
  const p = [], n = [], u = [], ix = [], a0 = o.arc ? o.arc[0] : 0, a1 = o.arc ? o.arc[1] : Math.PI * 2;
  let rRef = 0; for (const q of prof) rRef = Math.max(rRef, q[0]);
  const sn = []; for (let i = 0; i < prof.length - 1; i++) { const dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.hypot(dr, dy) || 1; sn.push([dy / l, -dr / l, l]); }
  const rings = []; let v = 0; // {r,y,nr,ny,v}
  const segRing = []; // for each profile segment: [ringLow, ringHigh]
  for (let i = 0; i < prof.length; i++) {
    const prev = i > 0 ? sn[i - 1] : null, next = i < prof.length - 1 ? sn[i] : null; if (prev) v += prev[2];
    const sharp = prof[i][2] || !prev || !next;
    if (sharp) { if (prev) { rings.push([prof[i][0], prof[i][1], prev[0], prev[1], v]); segRing[i - 1][1] = rings.length - 1; } if (next) { rings.push([prof[i][0], prof[i][1], next[0], next[1], v]); segRing[i] = [rings.length - 1, -1]; } }
    else { let nr = prev[0] + next[0], ny = prev[1] + next[1]; const l = Math.hypot(nr, ny) || 1; rings.push([prof[i][0], prof[i][1], nr / l, ny / l, v]); segRing[i - 1][1] = rings.length - 1; segRing[i] = [rings.length - 1, -1]; }
  }
  const uMax = o.uTiles != null ? o.uTiles : (a1 - a0) * rRef;
  for (const R of rings) for (let k = 0; k <= seg; k++) { const t = k / seg, th = a0 + (a1 - a0) * t, c = Math.cos(th), s = Math.sin(th); p.push(R[0] * c, R[1], R[0] * s); n.push(R[2] * c, R[3], R[2] * s); u.push(t * uMax, R[4]); }
  for (let i = 0; i < prof.length - 1; i++) { const [lo, hi] = segRing[i], A = lo * (seg + 1), B = hi * (seg + 1); const r0 = prof[i][0], r1 = prof[i + 1][0];
    for (let k = 0; k < seg; k++) { if (r0 > 1e-6) ix.push(A + k, B + k, A + k + 1); if (r1 > 1e-6) ix.push(A + k + 1, B + k, B + k + 1); } }
  return { p, n, u, i: ix, rawU: o.uTiles != null };
}
export const cyl = (r, h, seg = 12, cap = true, o) => lathe(cap ? [[0, 0], [r, 0, 1], [r, h, 1], [0, h]] : [[r, 0], [r, h]], seg, o);
export const cone = (r0, r1, h, seg = 16, cap = true, o) => lathe(cap ? [[0, 0], [r0, 0, 1], [r1, h, 1], [0, h]] : [[r0, 0], [r1, h]], seg, o);
export function sphere(r, seg = 20, rings = 10, t0 = 0, t1 = Math.PI) { const pr = []; for (let i = 0; i <= rings; i++) { const t = t0 + (t1 - t0) * i / rings; pr.push([Math.max(0, r * Math.sin(t)), -r * Math.cos(t)]); } return lathe(pr, seg); }
// rounded profile helper: quarter-circle fillet points between two profile points
export function arcProf(cx, cy, r, a0, a1, k = 5) { const o = []; for (let i = 0; i <= k; i++) { const a = a0 + (a1 - a0) * i / k; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; }

// tube along points
export function tube(pts, r, seg = 6, cap = false) {
  const p = [], n = [], u = [], ix = [], N = pts.length; let nrm = null, len = 0; const T = new THREE.Vector3(), B = new THREE.Vector3(), Np = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)]; T.subVectors(b, a).normalize(); if (i > 0) len += pts[i].distanceTo(pts[i - 1]);
    if (!nrm) { nrm = new THREE.Vector3(0, 1, 0); if (Math.abs(T.y) > .9) nrm.set(1, 0, 0); }
    nrm.addScaledVector(T, -nrm.dot(T)).normalize(); B.crossVectors(T, nrm);
    const rr = typeof r === 'function' ? r(i / (N - 1)) : r;
    for (let k = 0; k <= seg; k++) { const th = k / seg * Math.PI * 2, c = Math.cos(th), s = Math.sin(th); Np.set(0, 0, 0).addScaledVector(nrm, c).addScaledVector(B, s); p.push(pts[i].x + Np.x * rr, pts[i].y + Np.y * rr, pts[i].z + Np.z * rr); n.push(Np.x, Np.y, Np.z); u.push(k / seg * 6.283 * rr, len); }
  }
  for (let i = 0; i < N - 1; i++) for (let k = 0; k < seg; k++) { const A = i * (seg + 1) + k, Bq = A + seg + 1; ix.push(A, A + 1, Bq, A + 1, Bq + 1, Bq); }
  return { p, n, u, i: ix };
}
// smooth curve through control points
export const curve = (pts, n = 24) => new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .5).getPoints(n);
// flat quad in XY facing +Z, uv 0..1 mapped into an atlas rectangle [u0,v0,u1,v1]
export function quad(w, h, r = [0, 0, 1, 1]) { const x = w / 2, y = h / 2; return { p: [-x, -y, 0, x, -y, 0, x, y, 0, -x, y, 0], n: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], u: [r[0], r[1], r[2], r[1], r[2], r[3], r[0], r[3]], i: [0, 1, 2, 0, 2, 3], rawU: true, rawV: true }; }

// ---------- the mesher ----------
export class Mesher {
  constructor() { this.b = new Map(); this.tile = {}; this.stack = [new THREE.Matrix4()]; this.count = 0; }
  get m() { return this.stack[this.stack.length - 1]; }
  push(m) { this.stack.push(this.m.clone().multiply(m)); return this; }
  pop() { this.stack.pop(); return this; }
  at(m, fn) { this.push(m); fn(); this.pop(); return this; }
  _bk(k) { let b = this.b.get(k); if (!b) { b = { p: new Float32Array(3 << 14), n: new Float32Array(3 << 14), u: new Float32Array(2 << 14), c: new Float32Array(3 << 14), i: new Uint32Array(3 << 15), nv: 0, ni: 0 }; this.b.set(k, b); } return b; }
  _grow(b, nv, ni) {
    if ((b.nv + nv) * 3 > b.p.length) { const cap = Math.max((b.nv + nv) * 2, b.p.length / 3 * 2); for (const [k, s] of [['p', 3], ['n', 3], ['u', 2], ['c', 3]]) { const a = new Float32Array(cap * s); a.set(b[k].subarray(0, b.nv * s)); b[k] = a; } }
    if (b.ni + ni > b.i.length) { const a = new Uint32Array(Math.max((b.ni + ni) * 2, b.i.length * 2)); a.set(b.i.subarray(0, b.ni)); b.i = a; }
  }
  // k: material key, g: primitive, local: Matrix4 (optional), col: [r,g,b] (optional), uvo: [ou, ov, scale] (optional)
  add(k, g, local, col, uvo) {
    const b = this._bk(this.part ? k + '@' + this.part : k), m = local ? _t.multiplyMatrices(this.m, local) : this.m, e = m.elements, nv = g.p.length / 3; this._grow(b, nv, g.i.length); this.count++;
    const sc = Math.hypot(e[0], e[1], e[2]), t = (this.tile[k] || 1) / (uvo && uvo[2] ? uvo[2] : 1), ou = uvo ? uvo[0] : 0, ov = uvo ? uvo[1] : 0, su = g.rawU ? 1 : sc / t, sv = g.rawV ? 1 : sc / t;
    const cr = col ? col[0] : 1, cg = col ? col[1] : 1, cb = col ? col[2] : 1, P_ = b.p, N_ = b.n, U_ = b.u, C_ = b.c, gp = g.p, gn = g.n, gu = g.u; let o3 = b.nv * 3, o2 = b.nv * 2;
    for (let i = 0; i < nv; i++, o3 += 3, o2 += 2) {
      const x = gp[i * 3], y = gp[i * 3 + 1], z = gp[i * 3 + 2], nx = gn[i * 3], ny = gn[i * 3 + 1], nz = gn[i * 3 + 2];
      P_[o3] = e[0] * x + e[4] * y + e[8] * z + e[12]; P_[o3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P_[o3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      N_[o3] = (e[0] * nx + e[4] * ny + e[8] * nz) / sc; N_[o3 + 1] = (e[1] * nx + e[5] * ny + e[9] * nz) / sc; N_[o3 + 2] = (e[2] * nx + e[6] * ny + e[10] * nz) / sc;
      U_[o2] = gu[i * 2] * su + ou; U_[o2 + 1] = gu[i * 2 + 1] * sv + ov; C_[o3] = cr; C_[o3 + 1] = cg; C_[o3 + 2] = cb;
    }
    const I_ = b.i, gi = g.i, base = b.nv, ni = gi.length, oi = b.ni; for (let i = 0; i < ni; i++) I_[oi + i] = gi[i] + base;
    b.nv += nv; b.ni += ni; return this;
  }
  // cylinder between two points (local coords)
  strut(k, a, b, r, col, seg = 5, cap = false) { const d = new THREE.Vector3().subVectors(b, a), l = d.length(); if (l < 1e-5) return this; return this.add(k, cyl(r, l, seg, cap), aim(a, d), col); }
  // box beam between two points; w across, h along ref
  beam(k, a, b, w, h, col, ref, bv = 0) { const d = new THREE.Vector3().subVectors(b, a), l = d.length(); if (l < 1e-5) return this; const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(.5); return this.add(k, box(w, l, h, bv), aim(mid, d, ref), col); }
  build(materials, opt = {}) {
    const g = new THREE.Group(); let tris = 0;
    for (const [k, b] of this.b) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(b.p.slice(0, b.nv * 3), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(b.n.slice(0, b.nv * 3), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(b.u.slice(0, b.nv * 2), 2)); geo.setAttribute('color', new THREE.BufferAttribute(b.c.slice(0, b.nv * 3), 3)); geo.setIndex(new THREE.BufferAttribute(b.i.slice(0, b.ni), 1)); geo.computeBoundingSphere();
      const [mk, part] = k.split('@'), mat = materials[mk]; if (!mat) throw new Error('no material for ' + k); const mesh = new THREE.Mesh(geo, mat); mesh.name = k; mesh.castShadow = !mat.userData.noCast; mesh.receiveShadow = true; tris += b.ni / 3;
      if (part) { const P_ = g.userData.parts || (g.userData.parts = {}); if (!P_[part]) { P_[part] = new THREE.Group(); g.add(P_[part]); } P_[part].add(mesh); } else g.add(mesh);
    }
    g.userData.tris = tris; this.b.clear(); return g;
  }
}
