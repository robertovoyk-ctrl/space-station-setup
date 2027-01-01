// Small parts used everywhere: handrails, boxes, ports, dishes, cables. All are placed with a matrix whose local +Z points away from the surface.
import * as THREE from 'three';
import { V, P, aim, box, lathe, cyl, cone, sphere, tube, curve, quad, arcProf } from './geo.js';

export const C = { white: [.93, .93, .93], off: [.86, .85, .81], grey: [.5, .51, .53], lgrey: [.68, .69, .71], dgrey: [.2, .21, .23], dark: [.055, .055, .06], gold: [1, .58, .14], silver: [.92, .93, .95], yel: [.82, .6, .1], red: [.55, .07, .05], blue: [.1, .2, .5], tan: [.74, .66, .5], glass: [.02, .03, .05], copper: [.8, .42, .2] };

export function makeParts(M, R, decalRect) {
  const rnd = (a = 1, b) => b === undefined ? R() * a : a + R() * (b - a), pick = a => a[Math.floor(R() * a.length) % a.length];
  const tint = (c, v = .05) => { const k = 1 + (R() - .5) * 2 * v, w = (R() - .5) * v; return [c[0] * k * (1 + w), c[1] * k, c[2] * k * (1 - w)]; };
  const uv = () => [R() * 7, R() * 7];
  // matrix on a cylinder around local Y: X = around, Y = along, Z = out; spin turns the part around Z
  const onCyl = (r, th, y, spin = 0) => { const c = Math.cos(th), s = Math.sin(th), m = new THREE.Matrix4().makeBasis(V(s, 0, -c), V(0, 1, 0), V(c, 0, s)).setPosition(r * c, y, r * s); return spin ? m.multiply(P(0, 0, 0, 0, 0, spin)) : m; };
  // raised hoop around local Y
  const band = (r, y, w = .08, t = .03, k = 'paint', col = C.lgrey, seg = 48) => M.add(k, lathe([[r - .01, y - w / 2 - t], [r + t, y - w / 2, 1], [r + t, y + w / 2, 1], [r - .01, y + w / 2 + t]], seg), null, col, uv());
  // handrail: 56 cm gold bar on two stand-offs, along local X
  const handrail = (m, len = .56) => M.at(m, () => { M.add('metal', box(len, .03, .03, .008), P(0, 0, .07), C.yel); for (const s of [-1, 1]) M.add('metal', box(.03, .03, .07), P(s * (len / 2 - .04), 0, .035), C.yel); });
  const rivets = (m, w, h, n = 4, r = .012) => M.at(m, () => { for (const sx of [-1, 1]) for (let i = 0; i < n; i++) { M.add('metal', cyl(r, .012, 5), P(sx * (w / 2 - .03), (i / (n - 1) - .5) * (h - .06), 0, Math.PI / 2, 0, 0), C.grey); } });
  const decal = (name, w, h, m) => M.add('decal', quad(w, h, decalRect[name]), m ? m.clone().multiply(P(0, 0, .006)) : P(0, 0, .006));
  // equipment box sitting on z = 0. kind: 'mli' | 'foil' | 'paint' | 'gold'
  const ebox = (m, w, h, d, kind, o = {}) => M.at(m, () => {
    const k = kind === 'gold' ? 'foil' : kind || pick(['mli', 'mli', 'foil', 'paint']), col = o.col || (kind === 'gold' ? tint(C.gold, .08) : k === 'foil' ? tint(C.silver, .06) : tint(k === 'mli' ? C.off : C.white, .07));
    M.add(k, box(w, h, d, Math.min(w, h, d) * (k === 'paint' ? .06 : .12)), P(0, 0, d / 2), col, uv());
    if (o.plain) return;
    if (R() < .7) M.add('paint', box(w * .82, h * .82, .025, .008), P(0, 0, d + .008), tint(C.white, .08), uv());           // lid
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) M.add('metal', cyl(.02, .03, 6), P(sx * (w / 2 - .06), sy * (h / 2 - .06), d, Math.PI / 2, 0, 0), C.grey);   // bolts
    if (w > .5 && R() < .75) handrail(P((R() - .5) * w * .2, (R() < .5 ? -1 : 1) * h * .28, d + .01), Math.min(.56, w * .6));
    if (h > .7 && R() < .5) handrail(P((R() < .5 ? -1 : 1) * w * .3, 0, d + .01, 0, 0, Math.PI / 2), Math.min(.56, h * .5));
    if (R() < .45) { const s = Math.min(w, h) * .3; decal(pick(['placard', 'text', 'caution', 'text']), s * 1.6, s * .8, P((R() - .5) * w * .3, (R() - .5) * h * .3, d + .03)); }
    if (R() < .5) for (let i = 0, n = 1 + Math.floor(R() * 3); i < n; i++) M.add('metal', cyl(.035, .09, 8), P(-w / 2 + .12 + i * .11, h / 2, d * .35, 0, 0, 0), C.dgrey);   // connectors on one side
  });
  // berthing ring (CBM) around local Y at y = 0, growing to +Y. closed: add the hatch cover
  const cbm = (r = 1.1, len = .3, closed = false, k = 'metal') => {
    M.add(k, lathe([[r - .18, 0], [r + .1, 0, 1], [r + .1, len * .4, 1], [r, len * .55, 1], [r, len, 1], [r - .18, len]], 40), null, tint(C.lgrey, .04), uv());
    for (let i = 0; i < 16; i++) M.add('metal', box(.09, .1, .07, .01), onCyl(r + .09, i / 16 * 6.283, len * .2), C.dgrey);
    for (let i = 0; i < 4; i++) M.add('paint', box(.5, .34, .05, .01), onCyl(r - .02, (i + .5) / 4 * 6.283, len + .12).multiply(P(0, 0, 0, -.5, 0, 0)), tint(C.white, .05), uv());   // alignment petals
    if (closed) { M.add('paint', lathe([[r - .2, len * .3], [r - .2, len * .55, 1], [0, len * .55]], 32), null, tint(C.off, .03), uv()); M.add('metal', box(r * 1.5, .05, .08), P(0, len * .58, 0), C.grey); M.add('metal', box(.08, .05, r * 1.5), P(0, len * .58, 0), C.grey); M.add('glass', cyl(.12, .03, 16), P(0, len * .58, 0), C.glass); }
  };
  // round window looking along local Z
  const porthole = (m, r = .15) => M.at(m, () => { M.add('metal', lathe([[r * .75, 0], [r * 1.35, 0, 1], [r * 1.35, .03, 1], [r, .05, 1], [r * .75, .05]], 20), P(0, 0, 0, Math.PI / 2, 0, 0), C.lgrey); M.add('glass', cyl(r * .8, .02, 20), P(0, 0, .01, Math.PI / 2, 0, 0), C.glass); });
  // grapple fixture
  const pdgf = m => M.at(m, () => { M.add('metal', cyl(.32, .08, 24), P(0, 0, 0, Math.PI / 2, 0, 0), C.lgrey); M.add('metal', cyl(.06, .25, 8), P(0, 0, .05, Math.PI / 2, 0, 0), C.grey); for (let i = 0; i < 3; i++) M.add('metal', box(.09, .22, .1, .02), P(Math.cos(i * 2.094) * .2, Math.sin(i * 2.094) * .2, .1, 0, 0, i * 2.094 + 1.57), C.dgrey); M.add('paint', box(.2, .2, .005), P(.12, .12, .085), C.dark); });
  // dish antenna: opens along local Z
  const dish = (m, r = .6, depth = .18, mast = .5) => M.at(m, () => {
    const pr = []; for (let i = 8; i >= 0; i--) { const q = i / 8; pr.push([r * q, depth * q * q]); } for (let i = 0; i <= 8; i++) { const q = i / 8; pr.push([r * q, depth * q * q - .015]); }
    M.add('metal', cyl(.045, mast, 8), P(0, 0, 0, Math.PI / 2, 0, 0), C.lgrey); M.add('paint', lathe(pr, 32), P(0, 0, mast, Math.PI / 2, 0, 0), tint(C.white, .03), uv());
    for (let i = 0; i < 3; i++) { const a = i * 2.094; M.strut('metal', V(Math.cos(a) * r * .8, Math.sin(a) * r * .8, mast + depth * .64), V(0, 0, mast + depth + r * .45), .012, C.grey, 4); }
    M.add('metal', cyl(.06, .1, 8), P(0, 0, mast + depth + r * .4, Math.PI / 2, 0, 0), C.dgrey);
  });
  // camera / light on a short mast
  const camera = m => M.at(m, () => { M.add('metal', cyl(.03, .35, 6), P(0, 0, 0, Math.PI / 2, 0, 0), C.grey); M.add('mli', box(.22, .3, .2, .03), P(0, .05, .43), tint(C.off), uv()); M.add('metal', cyl(.06, .08, 10), P(0, .2, .43), C.dark); M.add('glass', cyl(.05, .01, 10), P(0, .28, .43), C.glass); });
  // cable or pipe through points
  const cable = (pts, r = .02, col = C.dgrey, k = 'metal', n) => M.add(k, tube(curve(pts, n || pts.length * 6), r, 6), null, col);
  // thin plate with a decal-free painted tint
  const plate = (m, w, h, t = .02, k = 'paint', col) => M.add(k, box(w, h, t, t * .3), m, col || tint(C.white, .06), uv());
  return { rnd, pick, tint, uv, onCyl, band, handrail, rivets, decal, ebox, cbm, porthole, pdgf, dish, camera, cable, plate };
}
