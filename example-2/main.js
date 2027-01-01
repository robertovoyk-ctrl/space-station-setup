// The International Space Station over the Earth, five shots, 20 seconds. Everything is built by code.
import { makeLook, makeSun, load, rng } from '../kit/look.js';
import { Mesher, V } from './geo.js';
import { makeBaker, makeDecals, SURF } from './tex.js';
import { makeEarth, makeEnv } from './earth.js';
import { buildStation, L } from './station.js';
import { SHOTS, SUN } from './shots.js';
export const width = 1920, height = 1080;

export async function create({ THREE, renderer, pixelRatio }, opt = {}) {
  const shots = opt.shots || SHOTS, duration = shots[shots.length - 1].t1;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, width / height, 1, 4000);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; scene.background = new THREE.Color(0);
  const sunDir = new THREE.Vector3(...SUN.dir).normalize();

  // textures
  const bake = makeBaker(renderer), T = {}; for (const k of ['hull', 'mli', 'foil', 'saw', 'irosa', 'rucell', 'rad', 'paint']) T[k] = bake.surface(SURF[k], k === 'paint' || k === 'foil' ? 1024 : 2048, k === 'foil' ? .6 : 1);
  const decals = makeDecals(), noise = bake.noise(1024);
  const [earthMap, cloudMap] = await Promise.all([load('assets/earth_8k.jpg'), load('assets/clouds_2k.jpg', { srgb: false })]);
  for (const t of [earthMap, cloudMap]) { t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; }

  // materials
  const mk = (t, o) => new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughnessMap: t.orm, metalnessMap: t.orm, vertexColors: true, roughness: 1, metalness: 1, ...o });
  const mats = {
    hull: mk(T.hull), mli: mk(T.mli), foil: mk(T.foil, { normalScale: new THREE.Vector2(1, 1) }), saw: mk(T.saw), irosa: mk(T.irosa), rucell: mk(T.rucell), rad: mk(T.rad),
    paint: mk(T.paint, { metalness: 0 }), metal: mk(T.paint, { metalness: .9, roughness: .75 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .06, metalness: 0, vertexColors: true }),
    decal: new THREE.MeshStandardMaterial({ map: decals.tex, roughness: .55, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  };
  mats.decal.userData.noCast = true;

  // the station
  const M = new Mesher(); Object.assign(M.tile, { hull: 4, mli: 3, foil: 1.6, saw: 2.4, irosa: 3, rucell: 2, rad: 2.7, paint: 2, metal: 2, glass: 1, decal: 1 });
  buildStation(M, rng, decals.rect); const parts = M.count, station = M.build(mats); scene.add(station);
  // the two outboard trusses turn on their joints: the wings can stand differently from shot to shot
  const sarj = station.userData.parts, pivot = new THREE.Matrix4().makeTranslation(0, L.trussY, L.trussZ), unpivot = pivot.clone().invert(), rx = new THREE.Matrix4();
  for (const k in sarj) sarj[k].matrixAutoUpdate = false;
  const turn = (g, deg) => { g.matrix.copy(pivot).multiply(rx.makeRotationX(deg * Math.PI / 180)).multiply(unpivot); g.updateMatrixWorld(true); };
  console.log('station: ' + parts + ' parts, ' + Math.round(station.userData.tris) + ' triangles');

  // light: one sun, and the planet as the fill
  const sun = makeSun(scene, { direction: SUN.dir, intensity: SUN.intensity, color: 0xfff6ea, mapSize: 4096 });
  scene.environment = makeEnv(renderer, { sun: sunDir, level: SUN.intensity / Math.PI * SUN.earth }); scene.environmentIntensity = 1;
  const earth = makeEarth({ earth: earthMap, clouds: cloudMap, noise }); earth.material.uniforms.uSunI.value = 5.7; scene.add(earth);

  const look = makeLook({ renderer, scene, camera, width, height, pixelRatio, ao: { radius: 1, intensity: 2.5, samples: 16 }, bloom: { intensity: .25, threshold: 1.1 }, tone: SUN.tone, exposure: SUN.exposure });
  const tg = new THREE.Vector3(), cv = new THREE.Vector3(), sd = new THREE.Vector3(), es = new THREE.Vector3(), lerp = (a, b, k) => a + (b - a) * k, D = Math.PI / 180;
  function update(t) {
    t = Math.min(Math.max(t, 0), duration - 1e-4); const s = shots.find(q => t < q.t1) || shots[shots.length - 1], k = (t - s.t0) / (s.t1 - s.t0), a = s.a, b = s.b || s.a;
    const az = lerp(a.az, b.az, k) * D, el = lerp(a.el, b.el, k) * D, dist = lerp(a.dist, b.dist, k);
    tg.set(lerp(a.tg[0], b.tg[0], k), lerp(a.tg[1], b.tg[1], k), lerp(a.tg[2], b.tg[2], k));
    camera.position.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).multiplyScalar(dist).add(tg);
    camera.up.set(0, 1, 0); camera.lookAt(tg); camera.rotateZ(lerp(a.roll || 0, b.roll || 0, k) * D);
    camera.fov = lerp(a.fov ?? s.fov, b.fov ?? s.fov, k); camera.near = s.near || Math.max(.5, dist * .15); camera.far = dist + 400; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    turn(sarj.sb, s.sarj ? s.sarj[0] : 0); turn(sarj.pt, s.sarj ? s.sarj[1] : 0);
    sun.cover(cv.set(...s.cover.slice(0, 3)), s.cover[3]);
    sd.set(...(s.sun || SUN.dir)).normalize(); sun.position.copy(sun.target.position).addScaledVector(sd, s.cover[3] * 3); sun.updateMatrixWorld();
    es.copy(sd); if (es.y < .75) { es.y = 0; es.normalize().multiplyScalar(Math.sqrt(1 - .75 * .75)); es.y = .75; }   // the ground keeps a high sun, so that it stays bright
    if (look.aoPass) { look.aoPass.configuration.aoRadius = s.ao || 1; }
    earth.place(camera, s.place, (s.orbit0 || 0) + t, es, -(az - a.az * D) * (s.lock ?? 1));
  }
  update(0);
  return { scene, camera, duration, focus: new THREE.Vector3(0, 2, 0), render: look.render, update, look, sun, earth, mats };
}
export default ctx => create(ctx);
