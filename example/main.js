// Flight around the space station: five shots, twenty seconds. Everything is built in code, in metres.
import { SHOTS } from './cams.js';
import { Kit } from './kit.js';
import { makeMats } from './tex.js';
import { inboard, attachments, radiators, outboard, wing } from './truss.js';
import { american, russian } from './modules.js';
import { makeEarth, makeEnv } from './earth.js';
import { makeCamera, makeSun } from './look.js';
export const width = 1920, height = 1080;
const DEG = Math.PI / 180;
// per shot: sun direction, shadow circle (centre, radius), wing angles [truss, blanket], clip planes, sky fill, contact-shadow radius, haze [amount, lift, on clouds], cloud seed
const LIT = [
  { sun: [-.78, .57, .24], at: [0, -3, -4], r: 63, wing: [-49.8, 39.2], clip: [420, 760], env: .33, ao: [2.2, 3.0], sunI: 6.0, haze: [1, 0, .9], seed: [0, 0] },
  { sun: [.46, .78, -.48], at: [7, -3, 6], r: 25, wing: [-155, -15.6], clip: [22, 260], env: 1.85, ao: [1.1, 2.8], sunI: 6.0, haze: [1.5, .9, .6], seed: [310, 90] },
  { sun: [-.08, .58, .81], at: [13, -2, 0], r: 48, wing: [-34.6, 3.9], clip: [30, 320], env: 1.2, ao: [1.3, 2.6], sunI: 6.0, haze: [1.1, .16, .9], seed: [700, 400] },
  { sun: [.42, .85, .06], at: [0, -5, -25], r: 32, rad: 13.5, wing: [-60, 0], clip: [22, 260], env: .85, ao: [1.1, 2.8], sunI: 6.0, haze: [1.4, .12, .7], seed: [120, 640] },
  { sun: [-.78, .57, .24], at: [0, -3, -4], r: 63, wing: [-59.7, 26.7], clip: [90, 420], env: .55, ao: [1.8, 2.8], sunI: 6.0, haze: [2.5, .10, .5], seed: [520, 250], lean: [-.045, .078] },
];
export default async function ({ THREE, renderer, pixelRatio }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, width / height, 1, 1000); scene.background = null; renderer.setClearColor(0, 1);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const mats = makeMats(), station = new THREE.Group(); scene.add(station);
  const part = (seed, ...f) => { const k = new Kit(seed); f.forEach(g => g(k)); return k.build(mats); };
  station.add(part(11, inboard, attachments), part(12, american), part(13, russian));
  // heat radiators swing on their joints
  const r0 = part(16, radiators), rads = [r0, r0.clone()]; rads.forEach((g, i) => { g.position.set(i ? -12.45 : 12.45, .5, -3); station.add(g); });
  // the outer truss turns with the sun joint, and every wing turns round its own mast
  const arms = [part(14, outboard)]; arms.push(arms[0].clone()); arms.forEach(a => { a.position.set(0, -.55, .1); station.add(a); });
  const w0 = part(15, wing), wings = []; for (const X of [34.3, 47.3, -34.3, -47.3]) for (const s of [1, -1]) { const w = wings.length ? w0.clone() : w0; w.userData = { s }; w.position.set(X, -.55, .1); wings.push(w); station.add(w); }
  const lean = (A, B, [p, q]) => { const a = A * DEG, b = B * DEG; mats.irosa.userData.lean.value.set(Math.cos(b) * p, -Math.sin(a) * Math.sin(b) * p + Math.cos(a) * q, Math.cos(a) * Math.sin(b) * p + Math.sin(a) * q); };
  const pose = (A, B, tilt) => { const a = A * DEG, b = B * DEG, X = new THREE.Vector3(1, 0, 0), u = new THREE.Vector3(0, Math.cos(a), Math.sin(a)), q = new THREE.Vector3(0, -Math.sin(a), Math.cos(a)), w = X.clone().multiplyScalar(Math.cos(b)).addScaledVector(q, Math.sin(b)), n = q.clone().multiplyScalar(Math.cos(b)).addScaledVector(X, -Math.sin(b)), m = new THREE.Matrix4(), neg = v => v.clone().negate();
    arms[0].quaternion.setFromRotationMatrix(m.makeBasis(X, u, q)); arms[1].quaternion.setFromRotationMatrix(m.makeBasis(neg(X), neg(u), q)); wings.forEach((o, i) => { o.quaternion.setFromRotationMatrix(o.userData.s > 0 ? m.makeBasis(w, u, n) : m.makeBasis(neg(w), neg(u), n)); o.rotateY(tilt[i] * DEG); }); };
  const earth = makeEarth(scene), envs = LIT.map((l, i) => i === 4 ? null : makeEnv(renderer, l.sun)); envs[4] = envs[0]; const sun = makeSun(scene, 4096), film = makeCamera({ renderer, scene, camera, width, height, pixelRatio });
  const V = new THREE.Vector3(), cubic = (R, u, o) => o.set(...[0, 1, 2].map(i => R[0][i] + u * (R[1][i] + u * (R[2][i] + u * R[3][i])))), duration = 20; let now = -1;
  return { scene, camera, duration, focus: new THREE.Vector3(0, -3, 0), render: film.render, update(t) {
    const i = Math.max(0, SHOTS.findIndex(s => t < s.to)) , k = t >= 20 ? 4 : i, s = SHOTS[k], l = LIT[k], u = (t - s.from) / (s.to - s.from);
    if (k !== now) { now = k; camera.fov = 2 * Math.atan(540 / s.f) / DEG; [camera.near, camera.far] = l.clip; camera.updateProjectionMatrix(); pose(...l.wing, [.2, .6, -.2, .4, .3, -.5, 0, .7]); lean(...l.wing, l.lean ?? [0, 0]); sun.aim(l.sun, l.at, l.r); sun.intensity = l.sunI; scene.environment = envs[k]; scene.environmentIntensity = l.env; rads.forEach((g, i) => { g.rotation.z = (l.rad ?? 0) * DEG; g.scale.z = l.rad ? 1.1 : 1; g.position.x = (i ? -1 : 1) * (l.rad ? 13.1 : 12.45); }); earth.set(k, l.sun, l.haze, l.seed); [film.ao.aoRadius, film.ao.intensity] = l.ao; renderer.shadowMap.needsUpdate = true; }
    cubic(s.pos, u, camera.position); cubic(s.rot, u, V); const a = V.length(); camera.quaternion.setFromAxisAngle(V.multiplyScalar(-1 / a), a); camera.updateMatrixWorld(); earth.move(t - (s.from + s.to) / 2, camera);
  } };
}
