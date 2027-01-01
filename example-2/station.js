// The station: US segment, ships, assembly of everything else.
import * as THREE from 'three';
import { V, P, aim, box, lathe, cyl, cone, sphere, tube, curve, arcProf } from './geo.js';
import { makeParts, C } from './parts.js';
import { buildTruss } from './truss.js';
import { buildRussian } from './russian.js';
import { buildArms } from './arms.js';

export const L = { // layout, metres. +X port, +Y zenith, +Z forward
  trussY: 4.9, trussZ: -2.8, wingX: [34, 47.5], wingTilt: 52 * Math.PI / 180, feather: 38 * Math.PI / 180, featherPort: 10 * Math.PI / 180, radX: [7.5, 12.2, 16.9],
  harmonyZ: 9.3, unityZ: -6.4, zaryaNodeZ: -12.65, zvezdaNodeZ: -24.9, mbsX: -6,
};
const UP = V(0, 1, 0), FWD = V(0, 0, 1), AFT = V(0, 0, -1), PORT = V(1, 0, 0), STBD = V(-1, 0, 0), DOWN = V(0, -1, 0);

export function buildStation(M, rng, decalRect) {
  const R = rng(11), K = makeParts(M, R, decalRect), { rnd, pick, tint, uv, onCyl, band, handrail, decal, ebox, cbm, porthole, pdgf, dish, camera, cable, plate } = K;

  // A pressurised can: hull with end cones, hoops, handrails, conduits, trunnion pins. `extra(h)` runs in the can's frame (Y along the axis).
  const can = (o, dir, ref, len, r, q = {}, extra) => {
    const F = aim(o, dir, ref), e = F.elements, X = V(e[0], e[1], e[2]), Z = V(e[8], e[9], e[10]);
    const h = { r, len, th: v => Math.atan2(v.dot(Z), v.dot(X)), on: (v, y, spin = 0, dr = 0) => onCyl(r + dr, typeof v === 'number' ? v : Math.atan2(v.dot(Z), v.dot(X)), y, spin) };
    const k = q.k || 'hull', c0 = q.c0 ?? .55, c1 = q.c1 ?? .55, r0 = q.r0 ?? 1.25, r1 = q.r1 ?? 1.25, col = q.col || (k === 'hull' ? [.97, .97, .97] : C.off), uT = q.uT ?? Math.max(2, Math.round(6.283 * r / 4));
    M.at(F, () => {
      M.add(k, lathe([[0, 0], [r0, 0, 1], [r, c0, 1], [r, len - c1, 1], [r1, len, 1], [0, len]], 56, { uTiles: k === 'hull' ? uT : 6.283 * r / M.tile[k] }), null, col, [R() * 3, R() * 3, q.vs || 1]);
      band(r, c0, .1, .035, 'paint', tint(C.lgrey, .04), 56); band(r, len - c1, .1, .035, 'paint', tint(C.lgrey, .04), 56);
      const nr = q.rings ?? Math.max(1, Math.round((len - c0 - c1) / 2.2)); for (let i = 1; i < nr; i++) band(r, c0 + (len - c0 - c1) * i / nr, .05, .012, 'paint', tint(C.lgrey, .05), 56);
      const n = q.rails ?? Math.round(len * r * 1.4); for (let i = 0; i < n; i++) handrail(onCyl(r + .005, R() * 6.283, rnd(c0 + .4, len - c1 - .4), R() < .55 ? Math.PI / 2 : 0));
      for (let i = 0, nc = q.conduits ?? 3; i < nc; i++) { const th = R() * 6.283, a = rnd(c0, len * .4), b = rnd(len * .6, len - c1); M.add('paint', box(.1, b - a, .06, .015), onCyl(r + .03, th, (a + b) / 2), tint(C.lgrey, .08), uv()); for (let y = a + .3; y < b; y += .7) M.add('metal', box(.16, .05, .08, .01), onCyl(r + .03, th, y), C.grey); }
      if (!q.noPins) for (const s of [-1, 1]) for (const y of [c0 + .5, len - c1 - .5]) M.at(onCyl(r, h.th(s > 0 ? PORT : STBD) + (Math.abs(dir.x) > .5 ? 1.57 : 0), y), () => { M.add('metal', box(.45, .45, .06, .015), P(0, 0, .03), C.lgrey); M.add('metal', cyl(.075, .32, 10), P(0, 0, .05, Math.PI / 2, 0, 0), C.grey); });
      for (let i = 0, nb = q.boxes ?? 2; i < nb; i++) ebox(onCyl(r, R() * 6.283, rnd(c0 + .5, len - c1 - .5)), rnd(.3, .6), rnd(.3, .7), rnd(.12, .3), pick(['mli', 'paint']));
      if (extra) extra(h);
    });
    return h;
  };
  // radial port stub on a node: from the hull outwards along `dir`, ends with a berthing ring
  const stub = (axisPoint, dir, r, out = .45, closed = false) => M.at(aim(axisPoint.clone().addScaledVector(dir, r - .25), dir), () => { M.add('hull', lathe([[1.32, 0], [1.32, .25 + out * .5, 1], [1.2, .25 + out]], 40, { uTiles: 2 }), null, [.95, .95, .95], uv()); M.at(P(0, .25 + out, 0), () => cbm(1.1, .3, closed)); });
  // berthing ring between two cans in line
  const joint = (o, dir, r = 1.1, len = .3) => M.at(aim(o, dir), () => cbm(r, len, false));

  // ---------- Destiny ----------
  can(V(0, 0, -3.5), FWD, UP, 8.5, 2.15, { rings: 5 }, h => { porthole(h.on(DOWN, 4.6), .28); pdgf(h.on(V(-.5, .8, 0), 6.6)); decal('placard', .6, .3, h.on(V(.8, .6, 0), 2.5)); decal('text', .5, .25, h.on(V(-.8, .5, 0), 5.5)); });
  joint(V(0, 0, 5.0), FWD);
  // ---------- Harmony ----------
  const hz = L.harmonyZ;
  can(V(0, 0, 5.3), FWD, UP, 7.0, 2.2, { rings: 4 }, h => { pdgf(h.on(V(.7, .7, 0), 1.2)); decal('text', .5, .25, h.on(V(.75, .65, 0), 5.9)); });
  stub(V(0, 0, hz), PORT, 2.2, .1); stub(V(0, 0, hz), STBD, 2.2, .1); stub(V(0, 0, hz), UP, 2.2, .2); stub(V(0, 0, hz), DOWN, 2.2, .25, true);
  // ---------- Kibo ----------
  can(V(2.85, 0, hz), PORT, UP, 11.0, 2.2, { rings: 6, uT: 4, c1: .75, r1: 1.5 }, h => {
    decal('japan', .9, .6, h.on(V(0, .62, .78), 8.2, 0)); decal('placard', 1.1, .35, h.on(V(0, .62, .78), 6.9, 0)); decal('text', .7, .3, h.on(V(0, .8, .6), 3.2));
    // end cone: airlock, windows, arm base, berthing for the exposed facility
    M.add('paint', cyl(.55, .45, 24), P(0, 11.0, -.55), tint(C.white, .03), uv()); M.add('metal', lathe([[.4, 0], [.58, 0, 1], [.58, .08, 1], [.4, .08]], 24), P(0, 11.45, -.55), C.lgrey);
    porthole(onCyl(1.8, .95, 10.68).multiply(P(0, 0, 0, -.75, 0, 0)), .2); porthole(onCyl(1.8, 2.2, 10.68).multiply(P(0, 0, 0, -.75, 0, 0)), .2);
    for (let i = 0; i < 5; i++) handrail(onCyl(1.8, i * 1.26 + 3.3, 10.68, 0).multiply(P(0, 0, 0, -.75, 0, 0)));
  });
  can(V(5.6, 2.15, hz), UP, FWD, 4.25, 2.2, { rings: 3, uT: 4, c0: .5, c1: .3, r1: 1.95, rails: 14 }, h => { // logistics module on top
    M.add('paint', lathe([[0, 4.25], [1.95, 4.25, 1], [1.95, 4.3, 1], [0, 4.3]], 40), null, tint(C.white, .03), uv()); pdgf(P(.5, 4.3, .3, -Math.PI / 2, 0, 0)); for (let i = 0; i < 5; i++) ebox(P(rnd(-1.2, 1.2), 4.3, rnd(-1.2, 1.2), -Math.PI / 2, 0, rnd(3)), rnd(.25, .6), rnd(.2, .5), rnd(.08, .2), 'paint'); for (let i = 0; i < 4; i++) handrail(P(Math.cos(i * 1.57 + .5) * 1.5, 4.31, Math.sin(i * 1.57 + .5) * 1.5, -Math.PI / 2, 0, i * 1.57));
    decal('text', .6, .3, h.on(V(.7, 0, .7), 2.2));
  });
  exposedFacility();
  // ---------- Columbus ----------
  can(V(-2.85, 0, hz), STBD, UP, 6.7, 2.24, { rings: 4, c1: .8, r1: 1.3 }, h => {
    decal('placard', .9, .4, h.on(V(0, .6, .8), 3.5)); pdgf(h.on(V(0, 1, .2), 4.8));
    M.add('hull', lathe([[0, 6.7], [1.3, 6.7, 1], [1.3, 6.78, 1], [0, 6.78]], 32, { uTiles: 2 }), null, [.9, .9, .9]);
    // external payload platform at the far end
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { M.strut('metal', V(sx * 1.2, 6.5, sz * .9), V(sx * 1.25, 7.5, sz * 1.1), .05, C.lgrey, 6); ebox(P(sx * 1.25, 7.5, sz * 1.1, sz > 0 ? 0 : Math.PI, 0, 0), .9, 1.1, .8, pick(['mli', 'foil', 'gold'])); }
    M.add('paint', box(3.0, .12, .12, .02), P(0, 7.45, 1.1), C.white); M.add('paint', box(3.0, .12, .12, .02), P(0, 7.45, -1.1), C.white);
    // Bartolomeo platform on the forward side
    M.at(h.on(FWD, 5.6), () => { M.add('paint', box(2.2, 1.6, .12, .02), P(0, 0, .6), tint(C.white, .04), uv()); for (const sx of [-1, 1]) M.strut('metal', V(sx * .9, 0, 0), V(sx * .9, 0, .6), .05, C.lgrey, 6); for (let i = 0; i < 4; i++) ebox(P(-.8 + i * .55, rnd(-.3, .3), .66), .45, .6, rnd(.3, .6), pick(['mli', 'foil', 'gold', 'paint'])); });
  });
  // ---------- Unity, Tranquility, Leonardo, BEAM, Cupola, Quest ----------
  const uz = L.unityZ;
  joint(V(0, 0, -3.8), FWD);
  can(V(0, 0, -9.0), FWD, UP, 5.2, 2.2, { rings: 3 }, h => { decal('placard', .7, .35, h.on(V(.75, .65, 0), 1.0)); });
  stub(V(0, 0, uz), PORT, 2.2, .1); stub(V(0, 0, uz), STBD, 2.2, .1); stub(V(0, 0, uz), UP, 2.2, .1); stub(V(0, 0, uz), DOWN, 2.2, .15);
  can(V(2.85, 0, uz), PORT, UP, 6.5, 2.2, { rings: 4 }, h => { decal('text', .7, .3, h.on(V(0, .7, .7), 2)); M.at(P(0, 6.5, 0), () => cbm(1.1, .3, true)); });
  const n3x = 7.4; stub(V(n3x, 0, uz), FWD, 2.2, .1); stub(V(n3x, 0, uz), AFT, 2.2, .1); stub(V(n3x, 0, uz), DOWN, 2.2, .1); stub(V(n3x, 0, uz), UP, 2.2, .1, true);
  can(V(n3x, 0, uz + 2.85), FWD, UP, 6.4, 2.25, { rings: 4, c1: .7, r1: 1.2 }, h => { M.add('hull', lathe([[0, 6.4], [1.2, 6.4, 1], [1.2, 6.5, 1], [0, 6.5]], 32, { uTiles: 2 }), null, [.92, .92, .92]); decal('placard', .8, .4, h.on(V(.75, .65, 0), 3)); pdgf(h.on(V(.3, 1, 0), 4.5)); });
  M.at(aim(V(n3x, 0, uz - 2.85), AFT, UP), () => { // BEAM, the inflatable room
    const pr = [[1.0, 0], [1.15, .05]]; for (let i = 0; i <= 28; i++) { const t = i / 28; pr.push([1.18 + .42 * Math.sin(Math.min(1, t * 2.2) * 1.571) * (1 - Math.pow(Math.max(0, t - .8) / .2, 2) * .55) + .035 * Math.sin(t * 44), .1 + t * 3.8]); } pr.push([.7, 4.0], [0, 4.02]);
    M.add('mli', lathe(pr, 48), null, tint(C.off, .03), uv()); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; M.add('metal', tube([0, .25, .5, .75, 1].map(t => V(Math.cos(a) * (1.24 + .42 * Math.sin(Math.min(1, t * 2.2) * 1.571)), .1 + t * 3.8, Math.sin(a) * (1.24 + .42 * Math.sin(Math.min(1, t * 2.2) * 1.571)))), .03, 5), null, C.lgrey); }
    M.add('foil', lathe([[1.18, .02], [1.24, .06], [1.24, .3], [1.18, .34]], 40), null, tint(C.silver, .05), uv());
  });
  M.at(aim(V(n3x, -2.7, uz), DOWN, FWD), () => { // Cupola
    M.add('hull', lathe([[1.2, 0], [1.45, .1, 1], [1.45, .55, 1], [1.02, 1.45, 1], [0, 1.45]], 6, { uTiles: 2 }), P(0, 0, 0, 0, .52, 0), [.95, .95, .95], uv());
    M.add('glass', cyl(.42, .03, 24), P(0, 1.46, 0), C.glass); M.add('metal', lathe([[.42, 1.45], [.5, 1.45, 1], [.5, 1.5, 1], [.42, 1.5]], 24), null, C.lgrey);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; M.at(P(Math.cos(a) * 1.08, 1.0, Math.sin(a) * 1.08, 0, -a, 0).multiply(P(0, 0, 0, 0, 0, .445)), () => { M.add('glass', box(.02, .7, .8, .005), P(.06, 0, 0), C.glass); M.add('metal', box(.04, .84, .94, .01), P(.03, 0, 0), C.lgrey); M.add('paint', box(.03, .78, .88, .01), P(.45, .5, 0, 0, 0, -.9), tint(C.white, .04), uv()); }); }
  });
  can(V(-2.85, 0, uz), STBD, UP, 2.9, 2.0, { rings: 2, c1: .45, r1: 1.1, rails: 10 }, h => { // Quest equipment lock with its gas tanks
    for (let i = 0; i < 4; i++) { const th = h.th(UP) + (i - 1.5) * .62; M.at(onCyl(2.0, th, 1.35), () => { M.add('mli', lathe([[0, -.75], [.38, -.62], [.5, -.3], [.5, .3], [.38, .62], [0, .75]], 20), P(0, 0, .42), tint(i % 2 ? C.off : C.white, .04), uv()); M.add('metal', box(.7, .08, .4, .01), P(0, -.45, .2), C.lgrey); M.add('metal', box(.7, .08, .4, .01), P(0, .45, .2), C.lgrey); }); }
  });
  can(V(-5.75, 0, uz), STBD, UP, 2.7, 1.05, { k: 'mli', rings: 2, c0: .3, c1: .3, r0: .9, r1: .75, rails: 8, noPins: true, conduits: 1, boxes: 0 }, h => { M.add('metal', lathe([[0, 2.7], [.75, 2.7, 1], [.75, 2.78, 1], [0, 2.78]], 24), null, C.lgrey); handrail(P(.3, 2.8, 0, -Math.PI / 2, 0, 0)); });
  // ---------- Z1 with the Ku-band dish ----------
  M.at(P(0, 4.1, uz - .2), () => {
    const hx = 1.9, hy = 1.75, hzz = 1.6; for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.add('paint', box(.14, 2 * hy, .14, .02), P(sx * hx, 0, sz * hzz), tint(C.white, .04), uv());
    for (const sy of [-1, 1]) { for (const sz of [-1, 1]) M.add('paint', box(2 * hx, .14, .14, .02), P(0, sy * hy, sz * hzz), tint(C.white, .04)); for (const sx of [-1, 1]) M.add('paint', box(.14, .14, 2 * hzz, .02), P(sx * hx, sy * hy, 0), tint(C.white, .04)); }
    for (const sx of [-1, 1]) { M.strut('paint', V(sx * hx, -hy, -hzz), V(sx * hx, hy, hzz), .04, C.white, 6); plate(P(sx * (hx - .04), 0, 0, 0, Math.PI / 2, 0), 2 * hzz - .3, 2 * hy - .3, .03, 'mli'); }
    plate(P(0, 0, -hzz + .03), 2 * hx - .3, 2 * hy - .3, .03, 'mli'); plate(P(0, hy - .03, 0, Math.PI / 2, 0, 0), 2 * hx - .3, 2 * hzz - .3, .03, 'paint');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.add('foil', sphere(.62, 20, 10), P(sx * .85, .2, sz * .75), tint(C.silver, .05), uv());
    for (let i = 0; i < 5; i++) ebox(P(rnd(-1.3, 1.3), hy, rnd(-1.1, 1.1), -Math.PI / 2, 0, 0), rnd(.5, .9), rnd(.4, .8), rnd(.2, .5), pick(['mli', 'paint', 'foil']));
    ebox(P(0, -.3, hzz, 0, 0, 0), 1.6, 1.2, .5, 'mli'); ebox(P(-hx, .4, .3, 0, -Math.PI / 2, 0), 1.0, 1.0, .4, 'foil');
    M.strut('paint', V(.9, hy, -.8), V(.9, hy + 2.9, -.8), .09, C.white, 8); M.add('mli', box(.55, .5, .55, .06), P(.9, hy + 3.1, -.8), tint(C.off), uv()); dish(P(.9, hy + 3.35, -.8, -Math.PI / 2 + .5, .2, 0), .95, .28, .35);
    M.strut('paint', V(-1.2, hy, .9), V(-1.2, hy + 1.6, .9), .05, C.white, 6); M.add('paint', cyl(.09, .7, 10), P(-1.2, hy + 1.6, .9), C.white);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.strut('metal', V(sx * 1.5, -hy, sz * 1.2), V(sx * .9, -hy - .25, sz * .7), .05, C.lgrey, 6);
  });
  // ---------- mating adapters and the two Dragons ----------
  const pma = (o, dir, ref) => M.at(aim(o, dir, ref), () => {
    const sh = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, .16, 1, 0, 0, 0, 0, 1);
    M.add('mli', lathe([[1.28, 0], [1.3, .12], [1.26, .5], [1.12, 1.0], [.98, 1.45], [.9, 1.75], [.88, 1.9, 1], [.7, 1.92]], 40), sh, tint(C.white, .02), uv());
    for (const y of [.35, .95, 1.5]) M.add('mli', lathe([[1.3 - y * .22, y - .05], [1.34 - y * .22, y], [1.3 - y * .22, y + .05]], 40), P(0, 0, y * .16), tint(C.off, .03));
    M.at(P(0, 1.9, .3), () => { M.add('metal', lathe([[.6, 0], [.82, 0, 1], [.82, .35, 1], [.68, .5, 1], [.68, .62, 1], [.5, .62]], 32), null, tint(C.dgrey, .1)); for (let i = 0; i < 3; i++) M.add('metal', box(.45, .3, .04, .01), onCyl(.6, i * 2.094 + .5, .68).multiply(P(0, 0, 0, .35, 0, 0)), C.grey); for (let i = 0; i < 12; i++) M.add('metal', box(.07, .12, .06), onCyl(.83, i / 12 * 6.283, .2), C.dark); });
    for (let i = 0; i < 6; i++) handrail(onCyl(1.22 - .1 * i % 2, i * 1.05, .5 + (i % 2) * .6, Math.PI / 2));
    return 2.52;
  });
  const dragon = (o, dir, ref, cap) => M.at(aim(o, dir, ref), () => {
    // the nose cap, swung open on its hinge beside the docking ring
    M.at(cap, () => { M.add('paint', lathe([[1.02, 0], [1.0, .25], [.86, .62], [.55, .95], [.2, 1.1], [0, 1.12]], 36), null, [.98, .98, .98], uv()); M.add('paint', lathe([[0, .98], [.5, .83], [.8, .5], [.93, .2], [.95, .02, 1], [1.02, 0]], 36), null, [.8, .8, .8]); M.add('metal', cyl(.18, .12, 14), P(0, .75, 0), C.lgrey); for (let i = 0; i < 3; i++) M.add('metal', box(.07, .05, .7, .01), P(0, .7, 0, 0, i * 2.094, 0).multiply(P(0, 0, .38, .5, 0, 0)), C.lgrey); });
    M.strut('metal', V(0, .3, 0).lerp(new THREE.Vector3().setFromMatrixPosition(cap), .55), new THREE.Vector3().setFromMatrixPosition(cap), .07, C.lgrey, 8); M.strut('metal', V(0, .3, 0).lerp(new THREE.Vector3().setFromMatrixPosition(cap), .55).setY(.45), V(0, .3, 0).lerp(new THREE.Vector3().setFromMatrixPosition(cap), .55), .07, C.lgrey, 8);
    M.add('metal', lathe([[.45, 0], [.62, 0, 1], [.62, .3, 1], [.7, .42]], 28), null, C.dgrey);
    const body = [[.7, .38], [.78, .5], [.98, 1.15], [1.28, 2.1], [1.58, 3.05], [1.8, 3.8], [1.86, 4.1], [1.84, 4.3]];
    M.add('paint', lathe(body, 56), null, [.99, .99, .99], uv()); M.add('metal', lathe([[1.84, 4.3], [1.88, 4.38, 1], [1.84, 4.5, 1], [0, 4.5]], 56), null, C.dark);
    const rAt = y => { for (let i = 0; i < body.length - 1; i++) if (y <= body[i + 1][1]) { const t = (y - body[i][1]) / (body[i + 1][1] - body[i][1]); return body[i][0] + (body[i + 1][0] - body[i][0]) * t; } return 1.84; };
    const onBody = (th, y, spin = 0) => onCyl(rAt(y), th, y, spin).multiply(P(0, 0, 0, .29, 0, 0));
    for (let i = 0; i < 4; i++) { const th = i * 1.571 + .785; M.add('paint', lathe(arcProf(0, 0, 1, -1.571, 1.571, 10).map(([c, s]) => [c * .3, s * .95]), 14), onBody(th, 3.1).multiply(P(0, 0, -.1)), [.97, .97, .97]); for (const [dx, dy] of [[-.1, .0], [.1, .0], [0, .16], [0, -.5]]) M.add('metal', cyl(.055, .03, 10), onBody(th, 3.1).multiply(P(dx, dy + .6, .2 + (dy < -.2 ? .0 : 0), Math.PI / 2, 0, 0)), C.dark); }
    for (const th of [1.1, 2.05, 4.25, 5.2]) M.add('glass', box(.42, .5, .03, .05), onBody(th, 1.9).multiply(P(0, 0, .005)), C.glass);
    for (let i = 0; i < 4; i++) for (const [dx, dy] of [[0, 0], [.12, .1], [-.12, .1]]) M.add('metal', cyl(.04, .02, 8), onBody(i * 1.571, 1.05).multiply(P(dx, dy, .005, Math.PI / 2, 0, 0)), C.dark);
    decal('disc', .34, .34, onBody(1.571, 2.9)); decal('disc', .34, .34, onBody(4.712, 2.9)); decal('red', .5, .06, onBody(.3, 3.95)); decal('text', .3, .12, onBody(2.6, 3.6));
    // trunk: half solar cells, half radiator, open at the back, four fins
    const t0 = 4.5, t1 = 8.2, rt = 1.84;
    M.add('rucell', lathe([[rt, t0], [rt, t1]], 28, { arc: [0, Math.PI], uTiles: 3 }), null, [.55, .58, .72], [0, R(), .55]); M.add('rad', lathe([[rt, t0], [rt, t1]], 28, { arc: [Math.PI, 6.2832] }), null, tint(C.white, .02), uv());
    M.add('metal', lathe([[rt - .05, t1], [rt - .05, t0 + .3]], 40), null, C.dgrey); M.add('metal', lathe([[rt, t1], [rt + .02, t1 + .03, 1], [rt - .06, t1 + .03, 1], [rt - .05, t1]], 40), null, C.lgrey); M.add('metal', lathe([[rt - .05, t0 + .3], [0, t0 + .3]], 24), null, C.dark);
    for (const y of [t0 + .05, t1 - .05]) band(rt, y, .06, .012, 'paint', C.white, 56);
    for (let i = 0; i < 4; i++) M.add('paint', box(.05, 1.1, .75, .02), onCyl(rt + .3, i * 1.571 + .4, t1 - .6).multiply(P(0, 0, 0, .3, 0, 0)), [.96, .96, .96]);
  });
  pma(V(0, 0, 12.3), FWD, UP); dragon(V(0, 0, 14.85), FWD, UP, P(-1.55, .35, .75, 0, 0, 1.75).multiply(P(0, 0, 0, .5, 0, 0)));
  pma(V(0, 2.7, hz), UP, FWD); dragon(V(0, 5.25, hz), UP, FWD, P(.5, .5, -1.6, -1.8, 0, 0).multiply(P(0, 0, 0, 0, 0, -.4)));
  pma(V(0, 0, -9.0), AFT, UP);
  // ---------- Cygnus under Unity ----------
  M.at(aim(V(0, -2.95, uz), DOWN, FWD), () => {
    M.add('foil', lathe([[.75, 0], [1.45, .35, 1], [1.53, .5], [1.53, 4.4, 1], [1.2, 4.75, 1]], 40), null, tint(C.silver, .04), uv()); for (const y of [.5, 1.8, 3.1, 4.4]) band(1.53, y, .08, .02, 'metal', C.lgrey, 40);
    M.add('foil', lathe([[1.2, 4.75], [1.2, 5.9, 1], [.5, 6.0, 1], [0, 6.0]], 32), null, tint(C.gold, .08), uv()); M.add('metal', cone(.18, .3, .35, 12), P(0, 6.0, 0), C.dgrey);
    for (const s of [-1, 1]) { M.strut('metal', V(s * 1.2, 5.3, 0), V(s * 2.1, 5.3, 0), .04, C.lgrey, 6); M.add('rucell', cyl(1.85, .03, 40), P(s * 3.95, 5.3, 0, 0, 0, 0), [1.1, 1.15, 1.4], uv()); for (let i = 0; i < 10; i++) M.strut('metal', V(s * 3.95, 5.28, 0), V(s * 3.95 + Math.cos(i * .6283) * 1.85, 5.28, Math.sin(i * .6283) * 1.85), .012, C.lgrey, 4); }
    for (let i = 0; i < 6; i++) handrail(onCyl(1.54, i * 1.05, rnd(1, 4), 1.57));
  });

  function exposedFacility() { M.at(P(18.6, -1.5, L.harmonyZ, 0, 0, 0, 1.3), () => {
    M.add('hull', box(5.6, 1.5, 2.7, .06), null, [.93, .93, .93], uv()); M.add('metal', cyl(.85, 1.0, 28), P(-3.75, .75, 0, 0, 0, -Math.PI / 2), tint(C.lgrey, .04)); M.add('metal', lathe([[.85, 0], [1.0, 0, 1], [1.0, .15, 1], [.85, .15]], 28), P(-3.1, .75, 0, 0, 0, -Math.PI / 2), C.grey);
    M.add('paint', box(5.7, .08, 2.8, .02), P(0, .79, 0), tint(C.white, .03), uv());
    // payload boxes on both long sides and at the end, each on its own attach fitting
    for (const sz of [-1, 1]) for (let i = 0; i < 5; i++) { const w = rnd(.85, 1.02), hgt = rnd(1.1, 1.9), d = rnd(.8, 1.1), x = -2.2 + i * 1.1; M.add('metal', box(.5, .5, .2, .02), P(x, .1, sz * 1.42), C.lgrey); const kind = pick(['mli', 'mli', 'paint', 'foil', 'gold', 'paint']), y = -.75 + hgt / 2 + rnd(.1, .4), face = P(x, y, sz * (1.5 + d), sz > 0 ? 0 : Math.PI, 0, 0);
      ebox(P(x, y, sz * 1.5, sz > 0 ? 0 : Math.PI, 0, 0), w, hgt, d, kind, kind === 'mli' || kind === 'paint' ? { col: tint(pick([C.white, C.off, C.lgrey, C.off]), .05) } : {});
      if (R() < .6) decal(pick(['placard', 'text', 'caution', 'hazard']), .42, .2, face.clone().multiply(P(rnd(-.15, .15), rnd(-.3, .3), .03))); if (R() < .5) M.add('metal', cyl(rnd(.1, .2), rnd(.15, .4), 14), P(x + rnd(-.2, .2), y + hgt / 2, sz * (1.5 + d / 2)), tint(pick([C.lgrey, C.grey, C.dgrey]), .08));
      if (R() < .5) M.add('metal', box(.3, .3, .06, .01), face.clone().multiply(P(rnd(-.2, .2), rnd(-.4, .4), .03)), tint(C.grey, .1)); for (let n = 0; n < 2; n++) M.add('metal', cyl(.03, .08, 6), face.clone().multiply(P(rnd(-.35, .35), rnd(-.5, .5), .0, Math.PI / 2, 0, 0)), C.dgrey); }
    for (let i = 0; i < 16; i++) { const r = rnd(.06, .16); M.add('metal', cyl(r, rnd(.12, .45), 12), P(rnd(-2.6, 2.6), .83, rnd(-1.25, 1.25)), tint(pick([C.lgrey, C.grey, C.dgrey, C.white]), .08)); }
    for (let i = 0; i < 10; i++) M.add('metal', box(rnd(.2, .5), .05, rnd(.15, .4), .01), P(rnd(-2.6, 2.6), .84, rnd(-1.25, 1.25), 0, rnd(3), 0), tint(pick([C.grey, C.dgrey, C.lgrey]), .1));
    for (const z of [-1.0, -.35, .35, 1.0]) M.add('metal', box(5.5, .03, .05), P(0, .835, z), C.grey);
    ebox(P(2.8, .2, 0, 0, Math.PI / 2, 0), 2.2, 1.7, 1.2, 'mli'); ebox(P(2.8, 1.3, .6, 0, Math.PI / 2, 0), .8, .6, .6, 'gold');
    // deck clutter
    for (let i = 0; i < 12; i++) ebox(P(rnd(-2.4, 2.4), .83, rnd(-1.05, 1.05), -Math.PI / 2, 0, rnd(0, .2)), rnd(.3, .8), rnd(.3, .7), rnd(.2, .7), pick(['mli', 'paint', 'foil', 'gold', 'paint']));
    for (let i = 0; i < 6; i++) handrail(P(rnd(-2.5, 2.5), .84, pick([-1.3, 1.3]), -Math.PI / 2, 0, 0));
    for (const [x, z] of [[-2.3, 1.1], [2.2, -1.1]]) { M.strut('metal', V(x, .8, z), V(x, 2.1, z), .04, C.lgrey, 6); camera(P(x, 2.1, z, -Math.PI / 2, 0, 0)); }
    dish(P(.6, .83, -.4, -Math.PI / 2 - .3, 0, .3), .42, .12, .9);
    for (let i = 0; i < 4; i++) cable([V(-2.6, .86, -1 + i * .6), V(-1 + rnd(.5), .9, -.9 + i * .55 + rnd(.2)), V(1 + rnd(.5), .87, -1 + i * .6), V(2.5, .86, -.8 + i * .5)], .02, tint(C.dgrey, .2), 'metal', 16);
  }); }

  buildTruss(M, R, K, L);
  buildRussian(M, R, K, L, can);
  buildArms(M, R, K, L);
}
