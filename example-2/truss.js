// Integrated truss, rotary joints, solar wings with roll-out arrays, radiators, pallets.
import * as THREE from 'three';
import { V, P, aim, box, lathe, cyl, cone, sphere, tube, curve } from './geo.js';
import { C } from './parts.js';

export function buildTruss(M, R, K, L) {
  const { rnd, pick, tint, uv, ebox, handrail, cable, plate, decal, dish, camera, pdgf } = K;
  const SEC = [[2.0, .9], [1.3, 1.6], [-1.3, 1.6], [-2.0, .9], [-2.0, -.9], [-1.3, -1.6], [1.3, -1.6], [2.0, -.9]]; // (z, y) of the eight longerons
  const X0 = 21, BAY = 2.1, NB = Math.round(2 * X0 / BAY), beamC = () => tint(C.white, .04);

  M.at(P(0, L.trussY, L.trussZ), () => {
    // longerons
    for (const [z, y] of SEC) M.add('paint', box(2 * X0, .13, .13, .02), P(0, y, z), beamC(), uv());
    for (let i = 0; i <= NB; i++) { const x = -X0 + i * BAY;
      for (let k = 0; k < 8; k++) { const a = SEC[k], b = SEC[(k + 1) % 8]; M.beam('paint', V(x, a[1], a[0]), V(x, b[1], b[0]), .09, .09, beamC()); }
      M.strut('metal', V(x, SEC[1][1], SEC[1][0]), V(x, SEC[5][1], SEC[5][0]), .03, C.lgrey, 5); M.strut('metal', V(x, SEC[2][1], SEC[2][0]), V(x, SEC[6][1], SEC[6][0]), .03, C.lgrey, 5);
      if (i === NB) break; const xc = x + BAY / 2, flip = i % 2;
      // bracing on the four wide faces
      for (const [k0, k1] of [[7, 0], [1, 2], [3, 4], [5, 6]]) { const a = SEC[k0], b = SEC[k1]; M.strut('paint', V(x + (flip ? BAY : 0), a[1], a[0]), V(x + (flip ? 0 : BAY), b[1], b[0]), .035, beamC(), 6); }
      // closed panels
      const face = (k0, k1, p, k) => { if (R() > p) return; const a = SEC[k0], b = SEC[k1], mid = V(xc, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2), w = Math.hypot(a[0] - b[0], a[1] - b[1]); const out = V(0, mid.y, mid.z).normalize(); M.add(k, box(BAY - .16, w - .16, .03, .01), aim(mid, V(0, b[1] - a[1], b[0] - a[0]), out), tint(k === 'hull' ? [.9, .9, .91] : C.white, .07), [R() * 3, R() * 3, 1.6]); };
      face(7, 0, .93, 'hull'); face(1, 2, .22, 'paint'); face(0, 1, .55, 'hull'); face(3, 4, .6, 'hull'); face(2, 3, .3, 'paint'); face(5, 6, .7, 'hull'); face(6, 7, .6, 'hull'); face(4, 5, .3, 'paint');
      // a crumpled blanket in the bottom of the bay, seen through the open top
      if (R() < .75) M.add('foil', box(BAY - .25, .06, rnd(2.0, 3.0), .02), P(xc, rnd(-1.2, -.6), rnd(-.3, .3), rnd(-.08, .08), 0, rnd(-.05, .05)), tint(R() < .6 ? C.silver || [.8, .8, .78] : [.78, .68, .5], .08), [R() * 3, R() * 3]);
      // equipment inside the bay
      for (let n = 0, N = 1 + Math.floor(R() * 3); n < N; n++) { const w = rnd(.7, 1.7), h = rnd(.6, 1.4), d = rnd(.5, 1.2); ebox(P(xc + rnd(-.3, .3), rnd(-.7, .7), rnd(-1.1, 1.1) - d / 2, 0, 0, 0), Math.min(w, BAY - .3), h, d, pick(['foil', 'foil', 'mli', 'paint', 'gold']), { plain: R() < .5 }); }
      // things on the zenith and nadir faces
      if (R() < .6) ebox(P(xc, 1.66, rnd(-.7, .7), -Math.PI / 2, 0, 0), rnd(.6, 1.5), rnd(.5, 1.2), rnd(.25, .7), pick(['mli', 'paint', 'foil']));
      if (R() < .5) ebox(P(xc, -1.66, rnd(-.7, .7), Math.PI / 2, 0, 0), rnd(.6, 1.5), rnd(.5, 1.2), rnd(.25, .7), pick(['mli', 'paint', 'foil']));
      if (R() < .7) handrail(P(xc + rnd(-.5, .5), 1.66, 1.3 * (R() < .5 ? -1 : 1), -Math.PI / 2, 0, 0)); if (R() < .6) handrail(P(xc + rnd(-.5, .5), .9 * (R() < .5 ? -1 : 1), 2.07, 0, 0, 0));
    }
    // rails of the mobile transporter on the forward face, utility trays, fluid lines
    for (const y of [-.82, .82]) { M.add('metal', box(2 * X0, .16, .1, .015), P(0, y, 2.12), C.lgrey, uv()); M.add('metal', box(2 * X0, .05, .16), P(0, y, 2.04), C.grey); }
    M.add('paint', box(2 * X0, .5, .07, .015), P(0, 1.3, 1.72, -.85, 0, 0), tint(C.white, .03), uv()); M.add('paint', box(2 * X0, .4, .06, .015), P(0, -1.3, 1.72, .85, 0, 0), tint(C.off, .03), uv());
    for (let i = 0; i < 4; i++) { M.add('metal', cyl(.045, 2 * X0 - 1, 8), P(-X0 + .5, 1.42 - i * .13, -1.58 - i * .13, 0, 0, -Math.PI / 2), tint(C.lgrey, .1)); }
    for (let x = -X0 + 1; x < X0; x += 2.1) M.add('metal', box(.08, .2, .75, .01), P(x, 1.25, -1.78, -.78, 0, 0), C.grey);
    for (let i = 0; i < 3; i++) cable([V(-X0 + 1, -1.5 + i * .07, 1.5 + rnd(.1)), V(-8 + rnd(2), -1.55, 1.45), V(rnd(-2, 2), -1.5 + i * .05, 1.5), V(9 + rnd(2), -1.58, 1.42), V(X0 - 1, -1.5, 1.5)], .025, tint(C.dgrey, .2), 'metal', 40);
    // struts down to the laboratory (nothing floats)
    for (const sx of [-1, 1]) for (const [z0, z1] of [[-1.3, -.6], [1.3, 2.6], [1.3, 5.2], [-1.3, -2.2]]) M.strut('metal', V(sx * 1.9, -1.6, z0), V(sx * 1.15, -L.trussY + 1.85, z1 - L.trussZ - 2.8 + (z1 > 2 ? 0 : 0)), .06, C.lgrey, 8);
    // named equipment: pump modules, ammonia tanks, radiator joints, antennas, cameras
    for (const s of [-1, 1]) {
      ebox(P(s * 15.5, -1.68, 0, Math.PI / 2, 0, 0), 1.9, 1.5, .95, 'mli'); ebox(P(s * 9.2, -1.68, .2, Math.PI / 2, 0, 0), 1.6, 1.3, .8, 'foil');
      for (const dz of [-.55, .55]) { M.add('mli', lathe([[0, 0], [.42, .15], [.48, .5], [.48, 1.7], [.42, 2.05], [0, 2.2]], 16), P(s * 17 - 1.1, 1.9, dz - .3, 0, 0, -Math.PI / 2), tint(C.off), uv()); }
      M.add('metal', box(2.6, .08, 1.5), P(s * 17, 1.62, -.3), C.grey);
      // S-band antenna boom and a camera stanchion with lights
      M.strut('metal', V(s * 11.5, 1.6, 1.2), V(s * 11.5, 3.5, 1.5), .05, C.lgrey, 6); M.add('mli', box(.5, .5, .4, .05), P(s * 11.5, 3.6, 1.5), tint(C.off), uv()); M.add('paint', cyl(.1, .9, 10), P(s * 11.5, 3.85, 1.5), C.white);
      camera(P(s * 19.5, 1.62, 1.6, -Math.PI / 2, 0, 0)); camera(P(s * 6.4, -1.62, 1.6, Math.PI / 2, 0, 0)); camera(P(s * 19.8, -1.62, -1.2, Math.PI / 2, 0, 0));
      M.strut('metal', V(s * 6.4, 1.6, -1.3), V(s * 6.4, 4.2, -1.3), .05, C.lgrey, 6); camera(P(s * 6.4, 4.2, -1.3, -Math.PI / 2, 0, 0));
    }
    for (let i = 0; i < 4; i++) ebox(P(-3.2 + i * 2.1, 1.66, -.2, -Math.PI / 2, 0, 0), 1.2, 1.5, .7, i % 2 ? 'mli' : 'paint');
    dish(P(3.8, 1.66, -.9, -Math.PI / 2, 0, 0), .35, .1, 1.1);

    // thermal radiators: three per side on a beam that turns on a rotary joint
    for (const s of [-1, 1]) {
      M.add('mli', lathe([[.5, 0], [.78, .05], [.82, .5], [.6, .62], [.6, .85]], 24), P(s * 12.2, 0, -1.95, -Math.PI / 2, 0, 0), tint(C.off), uv());
      M.at(P(0, 0, -2.75, s > 0 ? .11 : -.2, 0, 0), () => {
        M.add('paint', box(14.6, .55, .55, .05), P(s * 12.2, 0, 0), tint(C.white, .03), uv());
        for (let x = 5.5; x < 19.2; x += 1.14) { M.strut('metal', V(s * x, .3, -.28), V(s * (x + .57), -.3, .28), .025, C.lgrey, 4); }
        L.radX.forEach((x, ri) => radiator(s * x, ri + (s > 0 ? 0 : 3)));
      });
    }
    // mobile transporter and base
    M.at(P(L.mbsX, 0, 2.18), () => {
      M.add('metal', box(2.6, 2.3, .45, .04), P(0, 0, .3), tint(C.lgrey, .05), uv()); for (const sx of [-1, 1]) for (const sy of [-1, 1]) M.add('metal', cyl(.14, .2, 10), P(sx * 1.1, sy * .82, .02, Math.PI / 2, 0, 0), C.dgrey);
      M.add('paint', box(5.2, 3.6, .55, .06), P(0, .3, .85), tint(C.white, .03), uv()); M.add('foil', box(4.6, 3.0, .04), P(0, .3, 1.14), tint(C.gold, .1), uv());
      ebox(P(-1.6, 1.2, 1.13), 1.2, .9, .6, 'mli'); ebox(P(1.5, 1.3, 1.13), 1.0, .8, .8, 'paint'); ebox(P(1.7, -.7, 1.13), .9, 1.1, .5, 'foil'); ebox(P(-1.7, -.8, 1.13), 1.1, .7, .7, 'mli'); ebox(P(0, -1.0, 1.13), .8, .6, .4, 'paint');
      pdgf(P(0, .5, 1.15)); pdgf(P(2.75, .3, .85, 0, Math.PI / 2, 0)); pdgf(P(-2.75, .3, .85, 0, -Math.PI / 2, 0));
      M.strut('metal', V(2.2, 1.9, 1.1), V(2.5, 3.6, 1.6), .05, C.lgrey, 6); camera(P(2.5, 3.6, 1.6, -Math.PI / 2, 0, 0));
    });
    // rotary joints at the ends of the inner truss
    for (const s of [-1, 1]) M.at(P(s * X0, 0, 0, 0, 0, -s * Math.PI / 2), () => {
      M.add('paint', lathe([[0, 0], [2.2, 0, 1], [2.2, .12, 1], [1.72, .3, 1], [1.72, .75, 1], [1.5, .8, 1], [1.5, .95, 1], [1.72, 1.0, 1], [1.72, 1.55, 1], [1.5, 1.75, 1], [0, 1.75]], 56), null, tint(C.white, .03), uv());
      for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; M.add('mli', box(.42, .42, .07, .02), K.onCyl(1.73, a, .52), tint(C.off, .08), uv()); M.add('mli', box(.42, .5, .07, .02), K.onCyl(1.73, a + .14, 1.28), tint(C.off, .08), uv()); }
      M.add('metal', lathe([[1.52, .8], [1.56, .83], [1.56, .92], [1.52, .95]], 56), null, C.dgrey);
      for (let i = 0; i < 6; i++) M.add('metal', box(.3, .6, .3, .03), K.onCyl(1.9, i / 6 * 6.283 + .3, .3), tint(C.lgrey, .1));
    });
  });

  // pallets on S3 / P3 and the spectrometer
  const elc = (m, seed) => M.at(m, () => {
    M.add('metal', box(.3, .3, 1.5, .03), P(0, 0, .75), C.lgrey); M.add('metal', box(.9, .9, .25, .04), P(0, 0, 1.5), C.grey);
    M.at(P(0, 0, 1.75), () => {
      for (const sx of [-1, 1]) { M.add('paint', box(.16, 4.9, .3, .02), P(sx * 2.05, 0, 0), tint(C.white, .04), uv()); }
      for (let i = 0; i < 5; i++) M.add('paint', box(4.1, .14, .28, .02), P(0, -2.38 + i * 1.19, 0), tint(C.white, .04), uv());
      M.add('paint', box(4.0, 4.8, .05), P(0, 0, 0), tint(C.off, .04), uv()); M.add('foil', box(1.9, 1.1, .02), P(.9, -1.2, .045), tint(C.gold, .1), uv()); M.add('foil', box(1.2, 1.6, .02), P(-1.1, 1.1, -.045), tint(C.gold, .1), uv());
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if (R() < .2) continue; const w = rnd(.75, 1.2), h = rnd(.8, 1.35), d = rnd(.45, 1.1); ebox(P(-1.35 + i * 1.35, -1.55 + j * 1.55, .03), w, h, d, pick(['mli', 'mli', 'paint', 'foil', 'gold'])); }
      for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { if (R() < .35) continue; ebox(P(-.7 + i * 1.5, -1.5 + j * 1.5, -.03, Math.PI, 0, 0), rnd(.7, 1.1), rnd(.7, 1.2), rnd(.35, .8), pick(['mli', 'paint', 'foil'])); }
      pdgf(P(1.6, 2.0, .05)); for (const sx of [-1, 1]) M.add('metal', cyl(.06, .3, 8), P(sx * 2.1, 0, 0, 0, 0, -sx * Math.PI / 2), C.grey);
      for (let i = 0; i < 4; i++) handrail(P(rnd(-1.8, 1.8), pick([-2.38, 2.38]), .16));
    });
  });
  for (const [x, up] of [[18.9, 1], [18.9, -1], [-18.9, 1], [-18.9, -1], [14.2, -1]]) elc(P(x, L.trussY + up * 1.62, L.trussZ + (up > 0 ? -.1 : .2), -up * Math.PI / 2, 0, 0), x);
  M.at(P(-13.8, L.trussY + 1.62, L.trussZ - .1), () => { // AMS-02
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.strut('metal', V(sx * 1.2, 0, sz * 1.2), V(sx * .9, 1.1, sz * .9), .05, C.lgrey, 6);
    M.add('mli', lathe([[0, 1.0], [1.35, 1.0, 1], [1.5, 1.3, 1], [1.5, 2.5, 1], [1.2, 2.9, 1], [0, 2.9]], 8), P(0, 0, 0, 0, .39, 0), tint(C.off), uv()); M.add('foil', cyl(1.0, .5, 24), P(0, 2.9, 0), tint(C.silver), uv()); M.add('paint', box(1.6, .4, 1.6, .05), P(0, 3.55, 0), tint(C.white), uv());
    for (const sx of [-1, 1]) { M.add('rad', box(.06, 2.3, 2.6), P(sx * 1.9, 2.0, 0, 0, 0, -sx * .3), tint(C.white, .03), uv()); M.strut('metal', V(sx * 1.45, 2.3, 0), V(sx * 1.85, 2.5, 0), .04, C.grey, 5); M.strut('metal', V(sx * 1.45, 1.4, .8), V(sx * 1.7, 1.3, .8), .04, C.grey, 5); }
    ebox(P(0, 3.75, 0, -Math.PI / 2, 0, 0), .7, .7, .5, 'foil'); camera(P(.9, 3.7, .6, -Math.PI / 2, 0, 0));
  });

  function radiator(x, idx) { // local: beam at origin, panels run to -Z
    M.add('paint', box(3.7, .42, .5, .04), P(x, 0, -.5), tint(C.white, .03), uv()); M.add('mli', box(1.2, .5, .4, .05), P(x, .05, -.2), tint(C.off), uv());
    const n = 8, pl = 2.76, z0 = -.8;
    for (let j = 0; j < n; j++) { const zc = z0 - (j + .5) * pl, a = (j % 2 ? 1 : -1) * .07 + rnd(-.012, .012);
      M.add('rad', box(4.0, .045, pl - .05, .012), P(x, 0, zc, a, 0, rnd(-.006, .006)), tint(C.white, .035), [R() * 5, R() * 5]);
      M.add('metal', cyl(.03, 4.0, 6), P(x - 2, (j % 2 ? 1 : -1) * -.095, z0 - j * pl, 0, 0, -Math.PI / 2), C.lgrey);
      for (const sx of [-1.3, 1.3]) M.strut('metal', V(x + sx, -.06, zc + pl * .45), V(x + sx, -.3, zc - pl * .45), .022, C.lgrey, 4);
      for (const sx of [-1.3, 1.3]) M.strut('metal', V(x + sx, -.3, zc + pl * .45), V(x + sx, -.06, zc - pl * .45), .022, C.lgrey, 4);
    }
    M.add('paint', box(4.0, .1, .12, .01), P(x, 0, z0 - n * pl - .04), C.white);
    cable([V(x - 1.5, -.2, -.3), V(x - 1.55, -.35, -.75), V(x - 1.5, -.1, -1.1)], .03, C.lgrey, 'metal', 10); cable([V(x + 1.5, -.2, -.3), V(x + 1.55, -.35, -.75), V(x + 1.5, -.1, -1.1)], .03, C.lgrey, 'metal', 10);
  }

  // ---------- outboard truss, turned by the rotary joint so that the wings face the sun ----------
  const iea = (s, a, b, seed) => { // slab from x=a to x=b (|x|), local Y along the masts, Z towards the sun
    const hy = 1.9, hz = 1.05, len = b - a, xc = s * (a + b) / 2, corners = [[hy, hz], [-hy, hz], [-hy, -hz], [hy, -hz]];
    for (const [y, z] of corners) M.add('paint', box(len, .14, .14, .02), P(xc, y, z), beamC(), uv());
    const nb = Math.max(2, Math.round(len / 2.4)), bl = len / nb;
    for (let i = 0; i <= nb; i++) { const x = s * (a + i * bl); for (let k = 0; k < 4; k++) { const p = corners[k], q = corners[(k + 1) % 4]; M.beam('paint', V(x, p[0], p[1]), V(x, q[0], q[1]), .1, .1, beamC()); }
      if (i < nb) { const x1 = s * (a + (i + 1) * bl); for (let k = 0; k < 4; k++) { const p = corners[k], q = corners[(k + 1) % 4]; M.strut('paint', V(i % 2 ? x1 : x, p[0], p[1]), V(i % 2 ? x : x1, q[0], q[1]), .035, beamC(), 6); } } }
    return { hy, hz, len, xc, nb, bl };
  };
  const boxesDeck = (s, a, b) => { // battery and electronics boxes, two rows on the sunny face, some behind
    const f = iea(s, a, b); M.add('paint', box(f.len - .2, 3.7, .05), P(f.xc, 0, f.hz - .05), tint(C.off, .04), uv()); M.add('mli', box(f.len - .2, 3.7, .05), P(f.xc, 0, -f.hz + .05), tint(C.off, .04), uv());
    const n = Math.floor((f.len - .3) / 1.28);
    for (let i = 0; i < n; i++) for (const sy of [-1, 1]) { const x = s * (a + .3 + (i + .5) * (f.len - .6) / n), grille = R() < .3;
      M.at(P(x, sy * .93, f.hz), () => { const col = tint(C.white, .05); M.add('paint', box(1.08, 1.62, .5, .05), P(0, 0, .25), col, uv()); M.add(grille ? 'rad' : 'paint', box(.92, 1.42, .05, .015), P(0, 0, .52), tint(C.white, .07), uv());
        for (const sx of [-1, 1]) for (const q of [-1, 1]) M.add('metal', cyl(.025, .03, 6), P(sx * .46, q * .72, .5, Math.PI / 2, 0, 0), C.grey);
        if (R() < .8) handrail(P(0, -.52, .55), .5); if (R() < .4) decal(pick(['placard', 'text', 'caution']), .36, .18, P(rnd(-.2, .2), .3, .55)); M.add('metal', cyl(.03, .08, 6), P(-.3, .84, .2), C.dgrey); M.add('metal', cyl(.03, .08, 6), P(-.18, .84, .2), C.dgrey); });
    }
    for (let i = 0; i < n; i++) { if (R() < .3) continue; const x = s * (a + .3 + (i + .5) * (f.len - .6) / n); ebox(P(x, rnd(-.9, .9), -f.hz, Math.PI, 0, 0), rnd(.8, 1.1), rnd(.9, 1.6), rnd(.3, .7), pick(['mli', 'paint', 'foil'])); }
    for (let i = 0; i < 3; i++) cable([V(s * (a + .2), -1.7 + i * .08, f.hz + .05), V(f.xc, -1.75 + i * .07, f.hz + .09), V(s * (b - .2), -1.7 + i * .08, f.hz + .05)], .022, tint(C.dgrey, .2), 'metal', 12);
    return f;
  };
  for (const s of [-1, 1]) { M.part = s < 0 ? 'sb' : 'pt'; const fe = s < 0 ? L.feather : L.featherPort; M.at(P(0, L.trussY, L.trussZ, -L.wingTilt, 0, 0), () => {
    // transition from the joint to the first equipment slab
    for (const [y, z] of [[1.9, 1.05], [-1.9, 1.05], [-1.9, -1.05], [1.9, -1.05]]) M.strut('paint', V(s * 22.75, y * .75, z * 1.1), V(s * 24.4, y, z), .07, beamC(), 6);
    boxesDeck(s, 24.4, 32.6); iea(s, 32.6, 37.4); boxesDeck(s, 37.4, 46.2); iea(s, 46.2, 48.6);
    for (const x of [33.5, 36.5]) ebox(P(s * x, rnd(-.8, .8), 1.05), 1.0, 1.2, .5, 'mli');
    M.add('paint', box(.3, 3.9, 2.2, .04), P(s * 48.7, 0, 0), tint(C.white, .03), uv()); ebox(P(s * 48.85, .6, 0, 0, s * Math.PI / 2, 0), .9, .9, .4, 'foil');
    // array radiators behind the slabs, edge-on to the sun
    for (const x of [27.5, 41]) M.at(P(s * x, 0, -1.05), () => { M.add('paint', box(.5, 3.5, .5, .04), P(0, 0, -.3), tint(C.white, .03), uv()); for (let j = 0; j < 7; j++) M.add('rad', box(.045, 3.4, 1.78, .012), P(0, 0, -.6 - (j + .5) * 1.82, 0, (j % 2 ? 1 : -1) * .09, 0), tint(C.white, .035), [R() * 5, R() * 5]); for (let j = 0; j < 7; j++) M.strut('metal', V(.2, 1.2, -.6 - j * 1.82), V(-.2, 1.2, -.6 - (j + 1) * 1.82), .02, C.lgrey, 4); });
    L.wingX.forEach((x, wi) => { wing(P(s * x, 0, 0, 0, -fe, 0), wi); wing(P(s * x, 0, 0, 0, 0, Math.PI).multiply(P(0, 0, 0, 0, fe, 0)), wi + 2); });
  }); M.part = null; }

  function wing(m, wi) { M.at(m, () => {
    // gimbal, canister, blanket boxes
    M.add('metal', box(1.5, .3, 1.5, .04), P(0, 2.05, 0), tint(C.lgrey, .05), uv()); M.add('metal', lathe([[.5, 2.2], [.62, 2.25, 1], [.62, 2.45, 1], [.46, 2.5, 1], [.46, 2.95, 1], [.6, 3.0, 1], [.6, 3.1]], 24), null, tint(C.lgrey, .04));
    M.add('paint', lathe([[.58, 3.1], [.58, 4.9, 1], [.45, 5.0, 1], [0, 5.0]], 28), null, tint(C.white, .03), uv()); for (const y of [3.5, 4.5]) K.band(.58, y, .1, .025, 'paint', tint(C.lgrey, .05), 28);
    ebox(P(.62, 3.9, 0, 0, Math.PI / 2, 0), .5, .8, .3, 'mli');
    const y0 = 5.15, y1 = 36, bw = 4.5, bx = 3.45;
    for (const sx of [-1, 1]) { M.add('paint', box(bw + .1, .5, .36, .05), P(sx * bx, y0 - .2, 0), tint(C.white, .03), uv()); for (let i = 0; i < 5; i++) M.add('metal', box(.12, .2, .1, .02), P(sx * (bx - 2 + i), y0 - .2, .2), C.lgrey);
      M.add('saw', box(bw, y1 - y0, .018), P(sx * bx, (y0 + y1) / 2, 0), tint([1, 1, 1], .03), [R() * 3, R() * 3]);
      M.add('paint', box(bw + .1, .14, .12, .02), P(sx * bx, y1 + .07, 0), tint(C.white, .03));
      M.strut('metal', V(sx * (bx - bw / 2), y0, .03), V(sx * (bx - bw / 2), y1, .03), .012, C.lgrey, 4); M.strut('metal', V(sx * (bx + bw / 2), y0, .03), V(sx * (bx + bw / 2), y1, .03), .012, C.lgrey, 4); }
    M.add('paint', box(2.6, .2, .2, .03), P(0, y0 - .2, 0), C.white); M.add('paint', box(2.8, .18, .18, .03), P(0, y1 + .07, 0), C.white); M.add('paint', cyl(.5, .22, 16), P(0, y1 - .05, 0), tint(C.white, .03));
    // lattice mast
    const q = .42, bay = 1.05, nb = Math.round((y1 - 5) / bay), cm = tint(C.lgrey, .04);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.strut('metal', V(sx * q, 5, sz * q), V(sx * q, y1, sz * q), .026, cm, 5);
    for (let i = 0; i <= nb; i++) { const y = 5 + i * (y1 - 5) / nb, yn = y + (y1 - 5) / nb, cor = [[q, q], [-q, q], [-q, -q], [q, -q]];
      for (let k = 0; k < 4; k++) { const a = cor[k], b = cor[(k + 1) % 4]; M.strut('metal', V(a[0], y, a[1]), V(b[0], y, b[1]), .016, cm, 4); if (i < nb) M.strut('metal', V(a[0], (i + k) % 2 ? y : yn, a[1]), V(b[0], (i + k) % 2 ? yn : y, b[1]), .011, cm, 4); } }
    // roll-out array in front, tilted a few degrees
    M.at(P(0, 5.3, 1.5, .17, 0, 0), () => {
      const ln = 18.2;
      M.add('paint', box(6.5, .34, .34, .05), P(0, 0, 0), tint(C.white, .03), uv()); M.add('paint', cyl(.19, 6.5, 16), P(-3.25, ln, 0, 0, 0, -Math.PI / 2), tint(C.lgrey, .05), uv());
      for (const sx of [-1, 1]) { M.add('metal', cyl(.085, ln, 10), P(sx * 3.15, 0, 0), tint([.32, .34, .33], .05)); M.add('irosa', box(2.92, ln - .5, .014), P(sx * 1.54, ln / 2, .02), tint([1, 1, 1], .04), [R() * 3, R() * 3]); M.add('metal', cyl(.12, .3, 10), P(sx * 3.15, ln - .15, 0), C.lgrey); }
      M.add('paint', box(.1, ln - .4, .05), P(0, ln / 2, 0), C.lgrey);
      for (let i = 1; i < 6; i++) M.add('metal', box(6.2, .04, .03), P(0, i * ln / 6, -.02), C.grey);
      // bracket to the canister and to the mast
      for (const sx of [-1, 1]) { M.strut('metal', V(sx * 1.6, 0, -.15), V(sx * .4, -1.2, -1.2), .04, C.lgrey, 6); M.strut('metal', V(sx * 3.0, .2, -.1), V(sx * .4, -1.0, -1.1), .03, C.lgrey, 6); M.strut('metal', V(sx * 3.1, 6.5, -.05), V(sx * .42, 5.2, -1.55), .03, C.lgrey, 6); }
    });
  }); }
}
