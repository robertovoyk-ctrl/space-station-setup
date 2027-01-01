// The "camera body": HDR rendering, contact shadows, glow, film tone curve, anti-aliasing.
// Everything here is a starting point. Tune it against the reference.
import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, SMAAEffect, SMAAPreset, ToneMappingEffect, ToneMappingMode, VignetteEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
export function makeLook({ renderer, scene, camera, width, height, pixelRatio = 1, ao = { radius: 1, intensity: 3 }, bloom = { intensity: .35, threshold: 1 }, tone = 'AGX', exposure = 1, vignette = 0 }) {
  renderer.toneMapping = THREE.NoToneMapping; renderer.toneMappingExposure = exposure; // exposure is used by ToneMappingEffect
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType }); composer.addPass(new RenderPass(scene, camera));
  let aoPass = null; if (ao) { aoPass = new N8AOPostPass(scene, camera, width, height); Object.assign(aoPass.configuration, { aoRadius: ao.radius, intensity: ao.intensity, distanceFalloff: ao.falloff ?? 1, aoSamples: ao.samples ?? 32, denoiseSamples: 8, denoiseRadius: 8, halfRes: false, gammaCorrection: false }); composer.addPass(aoPass); }
  const fx = []; if (bloom) fx.push(new BloomEffect({ intensity: bloom.intensity, luminanceThreshold: bloom.threshold, luminanceSmoothing: .2, mipmapBlur: true }));
  fx.push(new ToneMappingEffect({ mode: ToneMappingMode[tone] })); if (vignette) fx.push(new VignetteEffect({ darkness: vignette, offset: .3 })); composer.addPass(new EffectPass(camera, ...fx)); composer.addPass(new EffectPass(camera, new SMAAEffect({ preset: SMAAPreset.ULTRA })));
  composer.setSize(width, height); return { composer, aoPass, render: () => composer.render(1 / 60) };
}
// One hard sun. `target` and `radius` say what the shadow map must cover: keep it TIGHT around what this shot shows.
export function makeSun(scene, { direction = [1, 1, 1], color = 0xfff4e6, intensity = 6, mapSize = 4096 } = {}) {
  const sun = new THREE.DirectionalLight(color, intensity), d = new THREE.Vector3(...direction).normalize(); sun.castShadow = true; sun.shadow.mapSize.set(mapSize, mapSize); scene.add(sun, sun.target);
  sun.cover = (target, radius) => { sun.target.position.copy(target); sun.position.copy(target).addScaledVector(d, radius * 3); const c = sun.shadow.camera; c.left = c.bottom = -radius; c.right = c.top = radius; c.near = radius * .5; c.far = radius * 6; c.updateProjectionMatrix(); sun.shadow.bias = -.0002; sun.shadow.normalBias = radius / mapSize * 3; sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); };
  sun.cover(new THREE.Vector3(), 10); return sun;
}
export const load = (url, { srgb = true, aniso = 16 } = {}) => new THREE.TextureLoader().loadAsync(url).then(t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; t.wrapS = THREE.RepeatWrapping; return t; });
// Seeded random: the same scene every time it is opened.
export const rng = (s = 1) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
