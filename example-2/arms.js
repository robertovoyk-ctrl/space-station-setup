// Robot arms: Canadarm2 holding Dextre, the Japanese arm over the exposed facility.
import * as THREE from 'three';
import { V, P, aim, box, lathe, cyl, cone, sphere } from './geo.js';
import { C } from './parts.js';

export function buildArms(M, R, K, L) {
  const { rnd, tint, uv, handrail, camera, cable, band } = K;
  // one boom between two points, with wrapped ends and a cable along it
  const boom = (a, b, r, col = C.white) => {
    const d = b.clone().sub(a), l = d.length(); M.at(aim(a, d), () => {
      M.add('mli', cyl(r, l, 16, true), null, tint(col, .02), uv()); for (const y of [.12, l * .33, l * .66, l - .12]) band(r, y, .1, .015, 'paint', tint(C.lgrey, .04), 16);
      M.add('metal', box(.05, l * .8, .04), P(0, l / 2, r + .01), C.dgrey); for (let y = l * .15; y < l * .9; y += .6) M.add('metal', box(.09, .04, .06), P(0, y, r + .01), C.grey);
    });
  };
  // motor joint: a short drum whose axis is `ax`
  const joint = (p, ax, r = .2, l = .5, col = C.white) => M.at(aim(p.clone().addScaledVector(ax.clone().normalize(), -l / 2), ax), () => { M.add('mli', cyl(r, l, 18, true), null, tint(col, .03), uv()); band(r, l * .5, .06, .02, 'metal', C.lgrey, 18); M.add('metal', cyl(r * .6, l + .06, 12, true), P(0, -.03, 0), C.grey); });
  const effector = (a, b, r = .21) => { const d = b.clone().sub(a), l = d.length(); M.at(aim(a, d), () => { M.add('mli', cyl(r, l, 20, true), null, tint(C.white, .02), uv()); M.add('metal', lathe([[r - .04, l], [r + .03, l, 1], [r + .03, l + .08, 1], [r - .06, l + .08]], 20), null, C.dgrey); band(r, l * .3, .08, .02, 'metal', C.lgrey, 20); camera(P(0, l * .6, r, 0, 0, 0)); }); };

  // ----- Canadarm2, from the mobile base on the truss to Dextre beyond the end of Columbus -----
  const mb = V(L.mbsX, L.trussY + .5, L.trussZ + 2.18 + 1.15);
  const p0 = mb.clone(), p1 = mb.clone().add(V(0, 0, 1.0)), p2 = p1.clone().add(V(0, .8, .2)), p3 = p2.clone().add(V(-.55, 0, 0));
  const el = V(-8.6, 11.2, 6.6), el2 = el.clone().add(V(-.5, 0, 0)), w0 = V(-10.0, 5.6, 14.2), w1 = V(-10.0, 5.6, 14.5), w2 = V(-10.0, 5.15, 14.5), tip = V(-10.0, 4.05, 14.5);
  effector(p1, p0); joint(p1, V(0, 0, 1), .2, .5); M.strut('mli', p1, p2, .17, C.white, 12, true); joint(p2, V(0, 1, 0), .2, .5); joint(p3, V(1, 0, 0), .2, .6);
  boom(p3, el, .175); joint(el, V(1, 0, 0), .2, .55); joint(el2, V(1, 0, 0), .2, .55); M.add('metal', box(.7, .25, .25, .03), P(el.x - .25, el.y, el.z), C.lgrey);
  boom(el2, w0, .175); joint(w0, V(1, 0, 0), .2, .6); joint(w1, V(0, 0, 1), .2, .5); joint(w2, V(0, 1, 0), .2, .5); M.strut('mli', w0, w1, .17, C.white, 12, true); effector(w2, tip);
  M.at(aim(el2.clone().lerp(w0, .2), w0.clone().sub(el2)), () => camera(P(0, 0, .18))); M.at(aim(p3.clone().lerp(el, .75), el.clone().sub(p3)), () => camera(P(0, 0, .18)));

  // ----- Dextre: body hangs from the arm, two arms spread fore and aft -----
  M.at(P(tip.x, tip.y, tip.z, 0, -Math.PI / 2, 0), () => {
    M.add('metal', cyl(.3, .1, 20), P(0, -.1, 0), C.lgrey); M.add('mli', cyl(.26, .7, 18), P(0, -.8, 0), tint(C.white, .02), uv());
    M.add('mli', box(1.7, .42, .5, .08), P(0, -1.0, 0), tint(C.white, .02), uv()); M.add('mli', cyl(.23, 2.1, 18), P(0, -3.2, 0), tint(C.off, .02), uv()); for (const y of [-1.5, -2.3, -3.0]) band(.23, y, .1, .02, 'paint', C.lgrey, 18);
    M.add('mli', box(.9, .7, .8, .08), P(0, -3.5, 0), tint(C.white, .03), uv()); M.add('mli', cyl(.21, .95, 18), P(0, -4.8, 0), tint(C.white, .02), uv()); M.add('metal', cyl(.24, .08, 18), P(0, -4.88, 0), C.dgrey);
    M.add('mli', box(.6, .5, .5, .05), P(.55, -3.4, .45), tint(C.off, .04), uv()); M.add('foil', box(.5, .6, .4, .05), P(-.55, -3.3, .4), tint(C.gold, .08), uv()); M.add('paint', box(1.0, .06, .7, .01), P(0, -2.6, .55), C.white); M.strut('metal', V(0, -2.6, .2), V(0, -2.6, .5), .04, C.grey, 5);
    camera(P(.3, -1.0, .25)); camera(P(-.3, -1.0, .25)); handrail(P(0, -2.0, .24));
    for (const s of [-1, 1]) { // seven-joint arms, posed like a W
      const a0 = V(s * .85, -1.0, 0), a1 = V(s * 1.25, -1.0, .15), a2 = V(s * 2.0, -.25, .55), a3 = V(s * 2.35, -1.35, 1.0), a4 = V(s * 1.75, -2.1, 1.45), a5 = V(s * 1.75, -2.55, 1.55);
      joint(a0, V(1, 0, 0), .15, .35); joint(a1, V(0, 0, 1), .14, .35); M.strut('mli', a1, a2, .1, tint(C.white, .03), 10, true); joint(a2, V(0, 0, 1), .14, .4); M.strut('mli', a2, a3, .1, tint(C.white, .03), 10, true); joint(a3, V(1, 0, 0), .13, .35);
      M.strut('mli', a3, a4, .09, tint(C.white, .03), 10, true); joint(a4, V(0, 0, 1), .12, .3); M.add('mli', box(.3, .5, .3, .04), P(a5.x, a5.y, a5.z), tint(C.off, .04), uv()); M.add('metal', box(.12, .25, .1, .02), P(a5.x - .08, a5.y - .36, a5.z), C.dgrey); M.add('metal', box(.12, .25, .1, .02), P(a5.x + .08, a5.y - .36, a5.z), C.dgrey);
    }
  });

  // ----- the Japanese arm: base on the end cone of Kibo, elbow up, hand on the exposed facility -----
  const j0 = V(13.55, 1.45, L.harmonyZ + .7), j1 = V(14.25, 2.05, L.harmonyZ + .75), je = V(17.4, 4.4, L.harmonyZ + 1.0), jw = V(18.7, .75, L.harmonyZ + .55), jt = V(18.7, -.1, L.harmonyZ + .55);
  M.strut('metal', j0.clone().add(V(-.3, -.35, 0)), j0, .3, C.lgrey, 16, true); M.strut('mli', j0, j1, .16, C.white, 12, true); joint(j0, V(0, 0, 1), .22, .55); joint(j1, V(0, 0, 1), .19, .5);
  boom(j1, je, .13); joint(je, V(0, 0, 1), .18, .5); boom(je, jw, .13); joint(jw, V(0, 0, 1), .16, .45); effector(jw, jt, .16);
  M.at(aim(j1.clone().lerp(je, .8), je.clone().sub(j1)), () => camera(P(0, 0, .14)));
}
