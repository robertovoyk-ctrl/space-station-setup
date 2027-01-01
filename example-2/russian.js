// Russian segment: Zarya, Zvezda, Poisk, Rassvet, Nauka, Prichal and the Soyuz / Progress ships.
import * as THREE from 'three';
import { V, P, aim, box, lathe, cyl, cone, sphere, tube, curve, arcProf } from './geo.js';
import { C } from './parts.js';

export function buildRussian(M, R, K, L) {
  const { rnd, pick, tint, uv, onCyl, band, handrail, decal, ebox, porthole, dish, camera, cable, plate, pdgf } = K;
  const UP = V(0, 1, 0), FWD = V(0, 0, 1), AFT = V(0, 0, -1), DOWN = V(0, -1, 0), CREAM = [.9, .88, .82];
  const rOf = (pr, y) => { for (let i = 0; i < pr.length - 1; i++) if (y <= pr[i + 1][1]) { const t = (y - pr[i][1]) / ((pr[i + 1][1] - pr[i][1]) || 1); return pr[i][0] + (pr[i + 1][0] - pr[i][0]) * t; } return pr[pr.length - 1][0]; };
  // quilted body of revolution with straps, hoops, handrails and small boxes
  const body = (pr, o = {}) => {
    const col = o.col || tint(CREAM, .02); M.add('mli', lathe(pr, 48), null, col, uv());
    const y0 = pr[0][1], y1 = pr[pr.length - 1][1];
    for (let y = y0 + .5; y < y1 - .3; y += o.hoop || .9) { const r = rOf(pr, y); if (r > .6) band(r, y, .05, .012, 'mli', tint(col, .06), 40); }
    const ns = o.straps ?? 10; for (let i = 0; i < ns; i++) { const th = i / ns * 6.283 + .2; for (let y = y0 + .4; y < y1 - .6; y += .8) { const r = rOf(pr, y + .4), r2 = rOf(pr, y); if (Math.abs(r - r2) < .08 && r > .8) M.add('mli', box(.06, .8, .02, .005), onCyl(r + .006, th, y + .4), tint(col, .08), uv()); } }
    const nh = o.rails ?? 20; for (let i = 0; i < nh; i++) { const y = rnd(y0 + .4, y1 - .4), r = rOf(pr, y); if (r > .7) handrail(onCyl(r + .01, R() * 6.283, y, R() < .5 ? 1.57 : 0), .5); }
    const nb = o.boxes ?? 6; for (let i = 0; i < nb; i++) { const y = rnd(y0 + .5, y1 - .5), r = rOf(pr, y); if (r > .8) ebox(onCyl(r - .02, R() * 6.283, y), rnd(.25, .6), rnd(.25, .6), rnd(.1, .3), pick(['mli', 'paint', 'foil'])); }
    return y => rOf(pr, y);
  };
  // wing of dark cells in a light frame. local: X along the span from the root, Y across, Z the face
  const wing = (m, len, wid, nseg, rows = 2) => M.at(m, () => {
    M.add('metal', cyl(.06, len * .12 + .6, 8), P(-.6, 0, 0, 0, 0, -Math.PI / 2), C.lgrey); const x0 = len * .12, sl = (len - x0) / nseg, rw = wid / rows;
    for (let i = 0; i < nseg; i++) for (let j = 0; j < rows; j++) { M.add('rucell', box(sl - .05, rw - .05, .03, .006), P(x0 + (i + .5) * sl, (j + .5) * rw - wid / 2, 0, rnd(-.01, .01), 0, 0), tint([1, 1, 1], .05), [R() * 4, R() * 4]); }
    for (let i = 0; i <= nseg; i++) M.add('metal', box(.04, wid, .05), P(x0 + i * sl, 0, -.01), C.lgrey); for (let j = 0; j <= rows; j++) M.add('metal', box(len - x0, .04, .05), P((len + x0) / 2, j * rw - wid / 2, -.01), C.lgrey);
    M.strut('metal', V(0, 0, 0), V(x0, wid * .3, 0), .02, C.lgrey, 4); M.strut('metal', V(0, 0, 0), V(x0, -wid * .3, 0), .02, C.lgrey, 4);
  });
  // port cone for docking: short collar growing along local +Y
  const collar = (r = .65, len = .35) => { M.add('metal', lathe([[r - .1, 0], [r, 0, 1], [r, len * .6, 1], [r + .08, len * .7, 1], [r + .08, len, 1], [r - .15, len]], 28), null, tint(C.dgrey, .1)); for (let i = 0; i < 8; i++) M.add('metal', box(.08, .08, .05), onCyl(r + .08, i * .785, len * .85), C.grey); };

  const soyuz = (o, dir, ref, cargo) => M.at(aim(o, dir, ref), () => {
    collar(.5, .3);
    const g1 = tint([.42, .45, .43], .04), g2 = tint([.36, .36, .34], .04);
    const om = [[.5, .3]]; for (let i = 1; i < 12; i++) { const t = i / 12 * Math.PI; om.push([.5 + .62 * Math.sin(t) + (i > 3 && i < 9 ? .02 : 0), .3 + 1.25 * (1 - Math.cos(t))]); } om.push([.72, 2.8]);
    M.add('mli', lathe(om, 36), null, g1, uv()); band(1.1, 1.55, .08, .02, 'metal', C.grey, 36);
    const dm = [[.72, 2.8], [.95, 2.95], [1.08, 3.4], [1.1, 4.3], [1.08, 4.85]];
    M.add('mli', lathe(dm, 36), null, cargo ? g1 : g2, uv()); band(1.09, 4.85, .1, .03, 'metal', C.dgrey, 36);
    porthole(onCyl(1.07, 1.2, 3.7), .13); porthole(onCyl(1.12, 2.2, 1.6), .12); M.add('paint', box(.5, .5, .03, .01), onCyl(1.09, 4.4, 3.9), tint(C.tan, .1));
    const sm = [[1.08, 4.9], [1.0, 5.0, 1], [1.0, 5.35, 1], [1.1, 5.45, 1], [1.1, 6.75, 1], [1.36, 7.3, 1], [1.36, 7.38, 1], [.55, 7.38, 1], [.55, 7.2, 1], [0, 7.2]];
    M.add('paint', lathe(sm, 40), null, tint(C.white, .03), uv()); M.add('metal', cone(.28, .42, .3, 16, false), P(0, 7.15, 0), C.dark); M.add('metal', lathe([[.55, 7.38], [.55, 7.2]], 24), null, C.dark);
    for (let i = 0; i < 12; i++) M.strut('metal', V(Math.cos(i * .5236) * 1.0, 5.0, Math.sin(i * .5236) * 1.0), V(Math.cos(i * .5236 + .26) * 1.0, 5.35, Math.sin(i * .5236 + .26) * 1.0), .018, C.lgrey, 4);
    for (const y of [5.5, 6.1, 6.7]) band(1.1, y, .04, .01, 'paint', C.lgrey, 36);
    for (let i = 0; i < 4; i++) { M.add('metal', box(.16, .22, .12, .02), onCyl(1.12, i * 1.571 + .3, 6.55), C.dgrey); M.add('metal', box(.12, .16, .1, .02), onCyl(1.36, i * 1.571 + .8, 7.25), C.dgrey); }
    for (const s of [-1, 1]) wing(P(s * 1.1, 5.95, 0, s > 0 ? -1.2 : 1.2 + Math.PI, s > 0 ? 0 : Math.PI, 0), 4.3, 1.35, 4, 1);
    // antennas: rendezvous dish on the orbital module, whips, docking target
    dish(onCyl(1.05, .4, 1.2).multiply(P(0, 0, 0, .3, 0, 0)), .22, .06, .5); for (let i = 0; i < 3; i++) M.strut('metal', V(Math.cos(i * 2.1 + 1) * 1.1, 5.6, Math.sin(i * 2.1 + 1) * 1.1), V(Math.cos(i * 2.1 + 1) * 2.3, 6.3, Math.sin(i * 2.1 + 1) * 2.3), .012, C.lgrey, 4);
    decal('russia', .36, .24, onCyl(1.105, 2.6, 6.0)); for (let i = 0; i < 6; i++) handrail(onCyl(1.0 + .08, i * 1.05, 3.6 + (i % 2) * .5, 1.57), .4);
  });

  // ---------- Zarya ----------
  M.at(aim(V(0, 0, -11.55), AFT, UP), () => {
    const pr = [[.8, 0], [1.02, .08], [1.18, .5], [1.2, 1.1], [1.1, 1.7], [1.0, 2.0, 1], [1.45, 2.5, 1], [1.45, 5.0, 1], [2.05, 5.6, 1], [2.05, 11.3, 1], [1.2, 12.0, 1], [.8, 12.25]];
    body(pr, { straps: 14, rails: 26, boxes: 8, col: tint([.93, .92, .88], .01) });
    for (let i = 0; i < 8; i++) { const th = i * .785 + .39; M.add('mli', sphere(.4, 16, 8), onCyl(1.62, th, 3.2), tint(C.white, .04), uv()); M.add('mli', lathe([[0, 0], [.22, .1], [.26, .3], [.26, 1.2], [.22, 1.4], [0, 1.5]], 12), onCyl(1.62, th + .39, 3.5), tint(C.off, .04), uv()); }
    band(1.45, 2.55, .12, .04, 'metal', C.lgrey, 40); band(2.05, 5.7, .12, .04, 'metal', C.lgrey, 48); band(2.05, 11.2, .12, .04, 'metal', C.lgrey, 48);
    for (let i = 0; i < 6; i++) M.add('rad', box(1.5, 4.2, .04, .01), onCyl(2.07, i * 1.047 + .5, 8.4), tint(C.white, .04), uv());   // body radiators
    decal('red', .5, .12, onCyl(2.1, 1.0, 7.0)); decal('text', .5, .2, onCyl(2.1, 1.0, 7.4));
    // folded solar arrays, both sides
    for (const s of [-1, 1]) M.at(onCyl(2.05, s > 0 ? 0 : Math.PI, 7.2), () => { M.add('metal', cyl(.1, .5, 10), P(0, 0, 0, Math.PI / 2, 0, 0), C.lgrey); M.add('metal', box(.3, 3.4, .2, .03), P(0, 0, .5), C.lgrey);
      for (let i = 0; i < 5; i++) M.add('paint', box(.03, 3.3, 1.0, .008), P(-.9 + i * .45, 0, 1.1, 0, (i % 2 ? 1 : -1) * .42, 0), tint(C.tan, .08), uv()); });
    for (const [th, y] of [[.6, 1.1], [2.5, 1.1]]) M.at(onCyl(1.18, th, y), () => { M.strut('metal', V(0, 0, 0), V(0, 0, .8), .025, C.lgrey, 5); dish(P(0, 0, .8), .2, .06, .1); });
  });
  // docking sphere of Zarya has the nadir port -> Rassvet, then a Soyuz
  M.at(aim(V(0, -1.05, L.zaryaNodeZ), DOWN, FWD), () => {
    collar(.75, .3);
    const pr = [[.75, .3], [1.17, .7, 1], [1.17, 5.5, 1], [.8, 5.95, 1], [.6, 6.0]]; body(pr, { straps: 8, rails: 14, boxes: 3 });
    ebox(onCyl(1.15, 1.0, 3.0), .9, 2.2, .7, 'mli'); ebox(onCyl(1.15, 3.4, 2.6), 1.0, 1.6, .5, 'foil'); M.add('mli', lathe([[0, 0], [.35, .1], [.4, .4], [.4, 1.6], [.35, 1.9], [0, 2.0]], 14), onCyl(1.6, 5.0, 2.0), tint(C.off), uv()); M.add('rad', box(1.3, 2.4, .05, .01), onCyl(1.3, 2.2, 3.4), tint(C.white, .03), uv());
    M.at(P(0, 6.0, 0), () => collar(.6, .3));
  });
  soyuz(V(0, -7.35, L.zaryaNodeZ), DOWN, FWD, false);

  // ---------- Zvezda ----------
  const zv0 = -23.8;
  M.at(aim(V(0, 0, zv0), AFT, UP), () => {
    const sp = [[.8, 0]]; for (let i = 1; i < 10; i++) { const t = i / 10 * Math.PI; sp.push([Math.max(.8, 1.15 * Math.sin(t)), 1.1 - 1.1 * Math.cos(t)]); } sp.push([.95, 2.2]);
    M.add('mli', lathe(sp, 40), null, tint(C.off, .02), uv());
    const pr = [[.95, 2.2], [1.45, 2.6, 1], [1.45, 6.0, 1], [2.07, 6.8, 1], [2.07, 11.4, 1], [1.95, 11.55, 1]];
    body(pr, { straps: 12, rails: 34, boxes: 14, hoop: .7 });
    M.add('paint', lathe([[1.95, 11.55], [1.0, 11.75, 1], [1.0, 12.9, 1], [.75, 13.0, 1], [.5, 13.0]], 40), null, tint(C.off, .03), uv());
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; M.add('metal', cyl(.1, .05, 10), P(Math.cos(a) * 1.55, 11.66, Math.sin(a) * 1.55, 0, 0, 0), C.dark); } for (const a of [.8, 3.9]) M.add('metal', cone(.16, .3, .4, 14, false), P(Math.cos(a) * 1.3, 11.72, Math.sin(a) * 1.3), C.dgrey);
    band(1.45, 2.65, .12, .04, 'metal', C.lgrey, 40); band(2.07, 6.9, .14, .04, 'metal', C.lgrey, 48); band(2.07, 11.3, .14, .04, 'metal', C.lgrey, 48); band(1.0, 12.3, .1, .03, 'metal', C.lgrey, 32);
    // small-diameter compartment is crowded with hardware
    for (let i = 0; i < 26; i++) { const y = rnd(2.8, 5.8), th = R() * 6.283; R() < .6 ? ebox(onCyl(1.44, th, y), rnd(.2, .5), rnd(.2, .6), rnd(.1, .3), pick(['mli', 'paint', 'foil', 'gold'])) : M.add('metal', cyl(rnd(.03, .07), rnd(.15, .4), 8), onCyl(1.44, th, y).multiply(P(0, 0, 0, Math.PI / 2, 0, 0)), tint(C.lgrey, .2)); }
    for (let i = 0; i < 5; i++) porthole(onCyl(2.07, 1.1 + i * 1.1, 7.6 + (i % 3) * 1.1), .13); for (let i = 0; i < 3; i++) porthole(onCyl(1.45, 1.57 + i * 2.1, 3.6), .11);
    decal('russia', .6, .4, onCyl(2.085, 1.571 + .55, 8.8)); decal('green', .5, .25, onCyl(2.085, 1.571 + .2, 7.6)); decal('text', .6, .25, onCyl(2.085, 1.571 + .55, 9.5)); decal('russia', .6, .4, onCyl(2.085, 1.571 - .75, 8.8));
    // antennas: Lira dish on a boom, rendezvous antennas, thruster blocks
    M.at(onCyl(2.07, -1.1, 9.3), () => { M.strut('metal', V(0, 0, 0), V(0, .2, 1.9), .04, C.lgrey, 6); dish(P(0, .2, 1.9, .2, 0, 0), .45, .14, .2); });
    for (const [th, y] of [[.5, 10.6], [2.7, 10.6], [4.2, 7.3], [5.6, 12.1]]) M.at(onCyl(rOf(pr.concat([[1, 11.75], [1, 12.9]]), y), th, y), () => { M.strut('metal', V(0, 0, 0), V(0, 0, .7), .025, C.lgrey, 5); dish(P(0, 0, .7), .17, .05, .08); });
    for (let i = 0; i < 4; i++) M.add('metal', box(.35, .5, .22, .04), onCyl(2.07, i * 1.571 + .785, 10.9), tint(C.dgrey, .1));
    // the two wings
    for (const s of [-1, 1]) wing(onCyl(1.45, s > 0 ? Math.PI : 0, 4.3).multiply(P(0, 0, 0, 0, -Math.PI / 2, 0)).multiply(P(0, 0, 0, -s * .35, 0, 0)), 11.4, 4.2, 6, 2);
  });
  soyuz(V(0, 0, zv0 - 13.0), AFT, UP, true);
  // Poisk on top with a Soyuz
  M.at(aim(V(0, 1.1, L.zvezdaNodeZ), UP, FWD), () => { collar(.75, .25); body([[.75, .25], [1.27, .6, 1], [1.27, 3.5, 1], [.8, 3.95, 1], [.6, 4.0]], { straps: 8, rails: 12, boxes: 3 }); for (const th of [0, Math.PI]) M.add('metal', lathe([[.42, 0], [.55, 0, 1], [.55, .08, 1], [0, .12]], 20), onCyl(1.27, th, 2.0).multiply(P(0, 0, 0, Math.PI / 2, 0, 0)), tint(C.lgrey, .05)); M.at(P(0, 4.0, 0), () => collar(.6, .3)); });
  soyuz(V(0, 5.4, L.zvezdaNodeZ), UP, FWD, false);
  // Nauka below, Prichal, and a Progress
  M.at(aim(V(0, -1.1, L.zvezdaNodeZ), DOWN, FWD), () => {
    collar(.75, .3);
    const pr = [[.75, .3], [1.3, .8, 1], [1.3, 3.0, 1], [2.1, 3.7, 1], [2.1, 10.6, 1], [1.4, 11.3, 1], [1.3, 12.2], [.9, 12.8, 1], [.7, 12.85]];
    body(pr, { straps: 14, rails: 30, boxes: 12, col: tint([.8, .8, .78], .02) });
    band(2.1, 3.8, .14, .04, 'metal', C.lgrey, 48); band(2.1, 10.5, .14, .04, 'metal', C.lgrey, 48);
    M.add('rad', box(2.4, 4.6, .06, .015), onCyl(2.25, -1.571, 7.2), tint(C.white, .03), uv()); for (const dy of [-1.8, 1.8]) M.add('metal', box(.1, .1, .16), onCyl(2.12, -1.571, 7.2 + dy), C.grey);
    M.add('rad', box(3.6, 2.3, .05, .012), onCyl(2.12, -1.571, 4.6).multiply(P(0, 0, 1.3, .9, 0, 0)), tint(C.white, .03), uv()); M.strut('metal', V(0, 4.9, -2.1), V(0, 4.3, -3.0), .04, C.lgrey, 5);
    for (const s of [-1, 1]) wing(onCyl(2.1, s > 0 ? Math.PI : 0, 6.2).multiply(P(0, 0, 0, 0, -Math.PI / 2, 0)).multiply(P(0, 0, 0, -s * 1.1, 0, 0)), 8.6, 3.0, 5, 2);
    // European arm stowed along the hull
    const e0 = V(.5, 4.2, 2.18), e1 = V(.7, 9.4, 2.22), e2 = V(-.5, 4.6, 2.5); M.strut('paint', e0, e1, .12, tint(C.white, .03), 10, true); M.strut('paint', e1.clone().add(V(0, 0, .3)), e2, .12, tint(C.white, .03), 10, true); M.add('metal', sphere(.2, 12, 8), P(e1.x, e1.y, e1.z + .15), C.lgrey); M.add('metal', cyl(.16, .5, 12), P(e0.x, e0.y - .5, e0.z), C.lgrey); M.add('metal', cyl(.16, .5, 12), P(e2.x, e2.y - .5, e2.z), C.lgrey);
    M.add('mli', lathe([[0, 0], [.5, .1], [.55, .4], [.55, 1.3], [.5, 1.6], [0, 1.7]], 16), onCyl(2.1, .5, 9.0).multiply(P(0, 0, .5, Math.PI / 2, 0, 0)), tint(C.off), uv());   // airlock
    for (let i = 0; i < 4; i++) porthole(onCyl(2.1, 1.0 + i * 1.5, 5 + i * 1.2), .14);
    // Prichal node
    M.at(P(0, 12.85, 0), () => { collar(.7, .25); M.add('mli', sphere(1.65, 40, 20), P(0, 1.85, 0), tint([.82, .82, .8], .02), uv());
      for (let i = 0; i < 4; i++) M.at(aim(V(Math.cos(i * 1.571) * 1.5, 1.85, Math.sin(i * 1.571) * 1.5), V(Math.cos(i * 1.571), 0, Math.sin(i * 1.571))), () => { collar(.62, .4); M.add('metal', cyl(.5, .05, 20), P(0, .36, 0), C.dgrey); });
      M.at(P(0, 3.35, 0), () => collar(.62, .35)); for (let i = 0; i < 8; i++) handrail(aim(V(Math.cos(i * .785 + .4) * 1.5, 1.85 + (i % 2 ? .75 : -.75), Math.sin(i * .785 + .4) * 1.5).multiplyScalar(1).setY(1.85 + (i % 2 ? .75 : -.75)), V(0, 1, 0), V(Math.cos(i * .785 + .4), 0, Math.sin(i * .785 + .4))), .5); });
  });
  soyuz(V(0, -1.1 - 12.85 - 3.7, L.zvezdaNodeZ), DOWN, FWD, true);
}
