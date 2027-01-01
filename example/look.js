// Camera body of this film, grown out of kit/look.js: HDR, contact shadows, glow, a film curve that leaves mid-tones alone, anti-aliasing.
import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, SMAAEffect, SMAAPreset, Effect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
// linear up to 0.55, then a soft shoulder that never reaches 1; bright colours lose saturation the way film does
class Film extends Effect { constructor() { super('Film', `uniform float expo; uniform vec3 lift;
  vec3 curve(vec3 x){ const float a = .55; vec3 y = max(x - a, 0.); return min(x, a) + (1. - a) * (1. - exp(-y / (1. - a))) * .985; }
  void mainImage(const in vec4 c, const in vec2 uv, out vec4 o){ vec3 x = max(c.rgb, 0.) * expo; float l = dot(x, vec3(.2126, .7152, .0722)); x = mix(x, vec3(l), smoothstep(.7, 3., l) * .5); x = curve(x); x = mix(x, x * x * (3. - 2. * x), .10); vec2 q = uv - .5; x *= 1. - dot(q, q) * .10; o = vec4(x + lift, c.a); }`, { uniforms: new Map([['expo', new THREE.Uniform(1)], ['lift', new THREE.Uniform(new THREE.Vector3(.0007, .0008, .0012))]]) }); } }
export function makeCamera({ renderer, scene, camera, width, height }) {
  renderer.toneMapping = THREE.NoToneMapping; const c = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType }); c.addPass(new RenderPass(scene, camera));
  const ao = new N8AOPostPass(scene, camera, width, height); Object.assign(ao.configuration, { aoRadius: 1, intensity: 3, distanceFalloff: 1, aoSamples: 16, denoiseSamples: 8, denoiseRadius: 8, halfRes: false, gammaCorrection: false }); c.addPass(ao);
  const film = new Film(), bloom = new BloomEffect({ intensity: .25, luminanceThreshold: 1.0, luminanceSmoothing: .3, mipmapBlur: true, radius: .6 }); c.addPass(new EffectPass(camera, bloom, film)); c.addPass(new EffectPass(camera, new SMAAEffect({ preset: SMAAPreset.HIGH }))); c.setSize(width, height);
  return { ao: ao.configuration, expose: v => { film.uniforms.get('expo').value = v; }, render: () => c.render(1 / 60) };
}
// one hard sun whose direction can change from shot to shot; cover() fits the shadow map round what the shot shows
export function makeSun(scene, size) { const L = new THREE.DirectionalLight(0xffffff, 3.4); L.color.setRGB(1, .992, 1.005); L.castShadow = true; L.shadow.mapSize.set(size, size); scene.add(L, L.target);
  L.aim = (dir, at, r) => { const d = new THREE.Vector3(...dir).normalize(); L.target.position.set(...at); L.position.set(...at).addScaledVector(d, 150); const c = L.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 20; c.far = 290; c.updateProjectionMatrix(); L.shadow.bias = -.00006; L.shadow.normalBias = r / size * 1.7; L.target.updateMatrixWorld(); L.updateMatrixWorld(); }; return L; }
