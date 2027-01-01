// The planet behind the station. Every pixel shoots one ray at a sphere of the true size from the true height (375 km),
// so the horizon curve is exact. Clouds, sea, coast and air are computed in kilometres on the ground.
import * as THREE from 'three';
import { rng } from '../kit/look.js';
import { noise } from './tex.js';
import { GROUND as G } from './ground.js';
export const ALT = 375, RE = 6371;
// signed distance to a closed outline, positive inside
const sd = (P, x, z) => { let d = 1e9, s = -1; for (let i = 0, n = P.length, j = n - 2; i < n; j = i, i += 2) { const ax = P[i], az = P[i + 1], ex = P[j] - ax, ez = P[j + 1] - az, wx = x - ax, wz = z - az, t = Math.max(0, Math.min(1, (wx * ex + wz * ez) / (ex * ex + ez * ez + 1e-9))), bx = wx - ex * t, bz = wz - ez * t; d = Math.min(d, bx * bx + bz * bz); if ((az > z) !== (P[j + 1] > z) && x < ex * (z - az) / (P[j + 1] - az) + ax) s = -s; } return s * Math.sqrt(d); };
function paint({ box: [x0, x1, z0, z1], ...L }) { const n = 256, o = new Uint8Array(n * n * 4); ['bank', 'pop', 'ci', 'land'].forEach((k, c) => { const B = L[k].map(([P, a, s]) => { if (a > 0) if (k === 'pop') a *= .82; s *= k === 'pop' ? 2.6 : k === 'bank' ? 1.5 : 1; let q = [1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < P.length; i += 2) q = [Math.min(q[0], P[i]), Math.max(q[1], P[i]), Math.min(q[2], P[i + 1]), Math.max(q[3], P[i + 1])]; return [P, a, s, q[0] - s, q[1] + s, q[2] - s, q[3] + s]; }); if (B.length) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = x0 + (x1 - x0) * (i + .5) / n, Z = z0 + (z1 - z0) * (j + .5) / n; let q = 1; for (const [P, a, s, l, r, b, t] of B) { if (X < l || X > r || Z < b || Z > t) continue; const u = Math.max(0, Math.min(1, .5 + sd(P, X, Z) / s * .5)), v = u * u * (3 - 2 * u); q = a < 0 ? q + (1 - q) * v * -a : q * (1 - a * v); } o[(j * n + i) * 4 + c] = (1 - q) * 255; } });
  const t = new THREE.DataTexture(o, n, n); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
// r: soft fbm, g: billows (round heads, sharp valleys), b: torn puffs, a: combed veil
function cloudNoise() { const n = 1024, a = noise(n, 5, 7, 901), b = noise(n, 9, 6, 77), R = rng(5), o = new Uint16Array(n * n * 4), bil = new Float32Array(n * n);
  const worley = (p, amp) => { const P = new Float32Array(p * p * 2); for (let i = 0; i < P.length; i++) P[i] = R(); const s = n / p; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x, u = (x + (a[k] - .5) * s * 1.7) / s, v = (y + (b[k] - .5) * s * 1.7) / s, i = Math.floor(u), j = Math.floor(v); let m = 9; for (let q = -1; q < 2; q++) for (let w = -1; w < 2; w++) { const I = ((i + w) % p + p) % p, J = ((j + q) % p + p) % p, dx = i + w + P[(J * p + I) * 2] - u, dy = j + q + P[(J * p + I) * 2 + 1] - v, d = dx * dx + dy * dy; if (d < m) m = d; } bil[k] += amp * (1 - Math.min(1, m * 1.15)); } };
  const lob = new Float32Array(n * n); { const keep = bil.slice(); worley(128, 1); worley(230, .6); for (let k = 0; k < lob.length; k++) lob[k] = bil[k] - keep[k] - .75; bil.set(keep); }
  const c1 = noise(n, 24, 2, 55), c2 = noise(n, 90, 2, 56), puff = new Float32Array(n * n).fill(-2); for (const [p, r0, r1, pw, lb] of [[30, -.9, .42, 1.0, .15], [56, -.5, .43, .85, .12], [110, -.45, .42, .8, .06]]) { const P = new Float32Array(p * p * 3); for (let i = 0; i < P.length; i++) P[i] = R(); const s = n / p; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x, u = (x + (c1[k] - .5) * 14) / s + (c2[k] - .5) * .5, v = (y + (c1[(k + 5000) % c1.length] - .5) * 14) / s + (c2[(k + 90000) % c2.length] - .5) * .5, i = Math.floor(u), j = Math.floor(v); let m = -9; for (let q = -1; q < 2; q++) for (let w = -1; w < 2; w++) { const I = (((j + q) % p + p) % p * p + ((i + w) % p + p) % p) * 3, dx = i + w + P[I] - u, dy = j + q + P[I + 1] - v, d = r0 + (r1 - r0) * Math.pow(P[I + 2], pw) - Math.sqrt(dx * dx + dy * dy); m = d > m ? d + Math.max(0, .12 - d + m) ** 2 / .48 : m + Math.max(0, .12 - m + d) ** 2 / .48; } m += lob[k] * lb; if (m > puff[k]) puff[k] = m; } }
  worley(10, .46); worley(22, .28); worley(50, .16); worley(110, .10); const norm = (q, s) => { let m = 0, v = 0; for (const x of q) m += x; m /= q.length; for (const x of q) v += (x - m) ** 2; v = s / Math.sqrt(v / q.length); for (let i = 0; i < q.length; i++) q[i] = .5 + (q[i] - m) * v; }; norm(a, .15); norm(bil, .15); norm(b, .15); const f = THREE.DataUtils.toHalfFloat;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x, e = ((y * 5 + Math.round(60 * a[k])) % n) * n + (((x >> 1) + (x >= 512 ? 512 : 0) + Math.round(140 * b[k])) % n); o[k * 4] = f(a[k]); o[k * 4 + 1] = f(bil[k]); o[k * 4 + 2] = f(puff[k]); o[k * 4 + 3] = f(a[e]); }
  const t = new THREE.DataTexture(o, n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 16; t.needsUpdate = true; return t; }
const AIR = `
  vec3 limb(float h){ h = max(h, 0.); return vec3(.37 * exp(-pow(h / 3.9, 1.35)), .62 * exp(-pow(h / 5.6, 1.6)), .70 * exp(-pow(h / 9.0, 1.9))); }
  const vec3 AIRC = vec3(.345, .615, .715);
  vec3 haze(float d, float k){ return 1. - exp(-k * pow(vec3(d) / vec3(1390., 1465., 1345.), vec3(4.3, 4.9, 4.06))); }`;
export function makeEarth(scene) {
  const masks = G.map(paint), N = cloudNoise(), U = { tN: { value: N }, tM: { value: masks[0] }, box: { value: new THREE.Vector4() }, sun: { value: new THREE.Vector3(0, 1, 0) }, off: { value: new THREE.Vector2() }, inv: { value: new THREE.Matrix4() }, hz: { value: new THREE.Vector3(1, 0, 1) }, seed: { value: new THREE.Vector2() }, km: { value: 1 }, sz: { value: new THREE.Vector2() } };
  const m = new THREE.ShaderMaterial({ uniforms: U, depthWrite: false, depthFunc: THREE.LessEqualDepth, vertexShader: `uniform mat4 inv; varying vec3 vD; void main(){ vec4 q = projectionMatrix * vec4(0., 0., -1., 1.); vec2 p = position.xy; vec3 d = vec3(p.x / projectionMatrix[0][0], p.y / projectionMatrix[1][1], -1.); vD = mat3(inv) * d; gl_Position = vec4(p, 1., 1.); }`,
    fragmentShader: `precision highp float; varying vec3 vD; uniform sampler2D tN, tM; uniform vec4 box; uniform vec3 sun, hz; uniform vec2 off, seed; uniform float km; uniform vec2 sz; ${AIR}
    const float RE = ${RE.toFixed(1)}, AL = ${ALT.toFixed(1)};
    vec4 mask(vec2 p){ vec2 u = (p - box.xz) / (box.yw - box.xz); return texture2D(tM, clamp(u, .002, .998)); }
    // x: deck thickness, y: small cumulus, z: veil
    vec4 cloud(vec2 p, vec4 w){
      vec2 q = (p + seed) / sz.x, qp = (p + seed) / sz.y; vec4 a = texture2D(tN, q / 210. + .31), b = texture2D(tN, mat2(.8, -.6, .6, .8) * q / 61.), c = texture2D(tN, mat2(.28, .96, -.96, .28) * q / 23.);
      vec4 m = mask(p + ((w.rg - .5) * 20. + (a.rg - .5) * 26.) * km);
      vec4 f = texture2D(tN, mat2(.6, .8, -.8, .6) * qp / 250. + .17); float bil = max(f.b, -.35) * 1.15 + .12 + (b.g - .5) * .6 + (c.g - .5) * .18, soft = (m.r - .46) * 1.9 + (w.g - .5) * 1.1 + (a.r - .5) * 2.3 + (b.r - .5) * 2.5 + (c.r - .5) * .9, deck = soft * 1.25 + bil * .42 + .04;
      float street = smoothstep(.38, .60, w.r * .35 + a.r * .65), pm = max(m.g, smoothstep(.10, .55, m.r) * .8);
      vec4 e = texture2D(tN, qp / 150. + .63), g = texture2D(tN, qp / 210. + .31, -.7);
      float far = smoothstep(450., 1500., length(p + vec2(0., 0.))); float st2 = mix(street * (.5 + .5 * smoothstep(.40, .60, e.r)), 1., smoothstep(.78, 1., m.g) * .55); float pop = (g.b - .40 + far * .10 + pm * .46 * st2) * smoothstep(.02, .3, pm) * 1.9;
      float ci = m.b * smoothstep(.42, .80, texture2D(tN, mat2(.35, .94, -.94, .35) * (p + seed) / vec2(300., 800.) ).r * .6 + w.r * .2 + a.r * .2);
      ci += smoothstep(-.5, .2, pop) * smoothstep(.1, .4, pm) * .30 + smoothstep(-.5, .35, soft + (w.a - .5) * .5) * smoothstep(.05, .45, m.r) * .95;
      return vec4(max(deck, 0.), max(pop, 0.), ci, bil); }
    void main(){
      vec3 d = normalize(vD); float H = RE + AL, b = d.y * H, D = b * b - (H * H - RE * RE); vec3 col;
      if (D <= 0. || b >= 0.) { float h = b >= 0. ? 900. : sqrt(H * H - b * b) - RE; col = limb(h); }
      else {
        float t = -b - sqrt(D); vec3 P = vec3(0., H, 0.) + d * t, n = P / RE; float r = length(n.xz) + 1e-6, dist = RE * atan(r, n.y); vec2 g = n.xz / r * dist, p = g - off; 
        vec4 w = texture2D(tN, (p + seed) / 780.); vec4 c = cloud(p, w); float cz = max(.06, -dot(n, d)); vec2 sd = normalize(sun.xz);
        vec4 c1 = cloud(p + sd * 1.3, w), c2 = cloud(p + sd * 5., w);
        float A = 1. - exp(-c.x * c.x * 22. - c.x * 3.), B = smoothstep(0., .17, c.y), a = 1. - (1. - A) * (1. - B);
        float hh = c.x + c.y * .6, h1 = c1.x + c1.y * .6, h2 = c2.x + c2.y * .6, lit = smoothstep(-.35, 1.05, .60 + clamp((hh - h1) * 1.1 + (hh - h2) * 1.1, -.5, .5) + (c.w - c1.w) * .75 * A + (c.w - c2.w) * .5 * A + c.w * .30 * A); lit = mix(lit, .62, smoothstep(700., 1500., dist) * .6);
        // sea: deep, slightly uneven, paler towards the horizon
        vec3 sea = vec3(.046, .098, .236) * (.90 + .42 * (w.r - .2)) ; sea = mix(sea, vec3(.050, .115, .272), smoothstep(.45, .7, w.a) * .6);
        vec3 hv = normalize(sun - d); float gl = pow(max(dot(hv, n), 0.), 55.) * .55; sea += vec3(1., .95, .85) * gl * (.25 + .5 * pow(1. - cz, 3.));
        float L = mask(p + (w.rb - .5) * 26.).a; vec4 k = texture2D(tN, p / 260. + .7), k2 = texture2D(tN, p / 64.);
        float land = (L - .5) * 1.5 + (k.r - .5) * .45 + (k2.r - .5) * .28;
        if (L > .01) { vec4 k3 = texture2D(tN, p / 19.); vec3 green = mix(vec3(.066, .120, .078), vec3(.170, .205, .100), smoothstep(.35, .65, k.r)); green = mix(green, vec3(.27, .215, .135), smoothstep(.48, .68, k2.r * .45 + k.g * .35 + k3.r * .2) * .75); green = mix(green, vec3(.06, .115, .10), smoothstep(.5, .72, k.g * .6 + k2.g * .4) * .5); green *= .78 + .42 * k2.g + .25 * k3.g; green *= 1. + (k2.r - texture2D(tN, (p + sd * 1.5) / 64.).r) * 2.;
          vec3 shoal = mix(vec3(.05, .24, .33), vec3(.13, .42, .42), smoothstep(-.16, .0, land)); sea = mix(sea, shoal, smoothstep(-.42, -.04, land) * smoothstep(.42, .58, w.g * .5 + k.r * .5)); sea = mix(sea, green, smoothstep(.0, .035, land)); }
        float sh = 1. - exp(-c1.x * 5. - c1.y * 8.), sh2 = 1. - exp(-c2.x * 4.); sea *= 1. - .42 * max(sh, sh2 * .8);
        vec3 air = mix(AIRC, vec3(.47, .60, .70), hz.y), hz3 = haze(dist, hz.x); sea = mix(sea, vec3(.232, .315, .49), hz.y * .85); sea = mix(sea, mix(vec3(.21, .33, .57), air, smoothstep(.15, .8, hz3.g)), hz3);
        // cloud tops: lit side warm white, valleys blue-grey, thin edges let the sea through
        vec3 cw = mix(vec3(.55, .595, .70), vec3(1.10, 1.095, 1.10), lit) * (.92 + .16 * w.g); cw *= mix(.80, 1.06, smoothstep(.0, 1.0, hh + c.w * .25)) * (.90 + .20 * smoothstep(.3, .7, texture2D(tN, (p + seed) / 140. + .2).r)); cw = mix(cw, vec3(.72, .80, .86), hz3 * hz.z * .72);
        col = mix(sea, vec3(.68, .715, .79), min(c.z * .42, .6) * (1. - hz3.g * .6)); col = mix(col, cw, a * (1. - hz3.g * hz.z * .45));
        float e = H - 0.; col = mix(col, air * 1.02, smoothstep(1950., 2160., dist) * .75);
      }
      gl_FragColor = vec4(col, 1.); }` });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, 3, -1, 1, -1, 3, 1]), 3)); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 1000; o.castShadow = o.receiveShadow = false; scene.add(o);
  return { mesh: o, set(i, sun, hz, seed) { const B = G[i].box; U.tM.value = masks[i]; U.box.value.set(B[0], B[1], B[2], B[3]); U.km.value = [1.5, 1.2, 1, .7, .45][i]; U.sz.value.set([2.4, 2.3, 1.5, 1.7, 1.25][i], [1.0, 1.0, .9, .9, .85][i]); U.sun.value.set(...sun).normalize(); U.hz.value.set(...hz); U.seed.value.set(...seed); }, move(dt, cam) { U.off.value.set(-.5 * dt, -7.6 * dt); U.inv.value.copy(cam.matrixWorld); } };
}
// what the metal sees: black sky, the thin bright edge, the lit planet below
export function makeEnv(renderer, sunDir) { const s = new THREE.Scene(), d = new THREE.Vector3(...sunDir).normalize(); s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 48), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { s: { value: d } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 d; uniform vec3 s; ${AIR} void main(){ vec3 n = normalize(d); float e = degrees(asin(n.y)) + 18.9; vec3 c; if (e > 0.) c = limb(e * 45.) + vec3(.004, .006, .010); else { float q = .5 + .5 * sin(n.x * 9. + 2. * sin(n.z * 7.)) * sin(n.z * 11. + n.x * 3.); vec3 sea = mix(vec3(.10, .13, .22), vec3(.74, .75, .78), smoothstep(.2, .7, q)); c = mix(sea, vec3(.52, .62, .70), exp(e / 6.)); } float k = max(dot(n, s), 0.); c += vec3(1., .96, .9) * (pow(k, 900.) * 22. + pow(k, 60.) * .25); gl_FragColor = vec4(c, 1.); }` }))); const p = new THREE.PMREMGenerator(renderer), r = p.fromScene(s, 0, .1, 50); p.dispose(); return r.texture; }
