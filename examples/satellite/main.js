// A tiny example that shows the contract: export a function, return { scene, camera, duration, update(t), render() }.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeLook, makeSun, load, rng } from '../../kit/look.js';
export const width = 1920, height = 1080;
export default async function ({ THREE, renderer, pixelRatio }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, width / height, .05, 400), R = rng(4);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; scene.background = new THREE.Color(0);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .12;
  const sun = makeSun(scene, { direction: [1, .7, .6], intensity: 5 }); sun.cover(new THREE.Vector3(), 3.2);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(100, 256, 128), new THREE.MeshStandardMaterial({ map: await load('assets/earth_4k.jpg'), roughness: .9 })); earth.position.set(0, -108, -30); earth.rotation.set(.9, 2.2, 0); scene.add(earth);
  const sat = new THREE.Group(), foil = new THREE.MeshStandardMaterial({ color: 0xc8871f, metalness: 1, roughness: .28 }), white = new THREE.MeshStandardMaterial({ color: 0xdedede, roughness: .6 }), dark = new THREE.MeshStandardMaterial({ color: 0x15182c, metalness: .6, roughness: .25 });
  const add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; sat.add(o); return o; };
  add(new RoundedBoxGeometry(1, 1, 1.4, 4, .05), foil, 0, 0, 0); add(new THREE.CylinderGeometry(.34, .34, .08, 48), white, 0, .55, 0);
  for (let i = 0; i < 46; i++) add(new THREE.BoxGeometry(.05 + R() * .16, .03 + R() * .05, .05 + R() * .2), R() < .6 ? white : foil, (R() - .5) * .8, .52, (R() - .5) * 1.2);
  for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(.03, .03, .5, 12), white, s * .72, 0, 0).rotation.z = Math.PI / 2; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) add(new THREE.BoxGeometry(.42, .02, .36), dark, s * (1.2 + i * .44), 0, (j - 1) * .38); }
  scene.add(sat); const look = makeLook({ renderer, scene, camera, width, height, pixelRatio, ao: { radius: .4, intensity: 3 } });
  return { scene, camera, duration: 4, focus: sat.position, render: look.render, update(t) { const a = .5 + t * .12; camera.position.set(Math.sin(a) * 5, 1.6, Math.cos(a) * 5); camera.lookAt(0, 0, 0); sat.rotation.y = t * .03; } };
}
