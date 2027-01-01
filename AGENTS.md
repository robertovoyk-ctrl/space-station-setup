# How to work here

You are building a film-quality 3D scene in the browser with three.js. Your eyes are `studio.py`. Run `python3 studio.py --help` once.
Everything you need is in this folder. Do not install or download anything. Read `kit/look.js` and `examples/satellite/main.js` first: they show the contract. They are a technical sample, not the quality bar.

## The loop

Never judge your work from the code. Render it, open the picture, look.

1. **Study.** Run `python3 studio.py ref`, then open every frame it saved. Write `scene/PLAN.md`: what the subject is, its real parts and real sizes in metres, where the sun is in each shot, what the lens is, how the camera moves. Use what you know about the real object, not only what the video shows.
2. **Block out.** Simple volumes at real scale and all cameras. Compare the start and end of every shot. Do not add detail until the framing matches: silhouettes should land in the same places.
3. **Build.** One part at a time, biggest first. Look at each part alone and close before you move on.
4. **Light and materials.** Then compare again, whole frame and crops.
5. **Detail.** Go shot by shot with `compare T --crop`, at least three crops per shot, at the places the eye goes first.
6. **Attack it.** Pretend a rival made it. Write the five worst things in `scene/PLAN.md`, fix them, and compare again. Do this **three** times. The last time, look at the whole film as a sheet and run `motion` inside every shot.

Budget: at least 15 rounds of `compare` with changes between them, at most 40. Do not say "done" before the third attack is fixed. If a fix fails twice, try a different method.

## What makes it look real

- **Three sizes of detail.** Big forms, medium parts (frames, hatches, pipes, handrails, brackets), small marks (seams, bolts, labels, stitches). A surface with only one or two of them looks like a toy. `fine detail` in `compare` should come near the reference.
- **Nothing is perfect.** Each panel gets its own slight tint, roughness and tilt. Nothing is pure white, pure black or a flat colour. Bevelled edges catch the light.
- **Nothing floats.** Every part is held by something. Every wire ends somewhere. Check joints in close-up.
- **Repeated parts** use `InstancedMesh` or merged geometry, so that you can afford thousands. Draw calls matter more than triangles.
- **Drawn textures** (canvas) for panels, cells, fabric and labels: make colour, roughness and bump from the same drawing, 2048 px or more for close surfaces, anisotropy 16.
- **Real scale.** Metres for the object. A planet needs its own far scale: a large sphere that follows the camera, or a second pass, and a horizon curve that matches the altitude.

## Light

- One key light with a clear direction, exposed so that its bright side is bright but still holds detail (`blown out %` close to the reference). Fill comes from where it comes from in life: in orbit the planet lights the underside in soft blue.
- Metal is only as good as what it reflects. Build an environment that matches the place (black sky, bright planet, sun) and turn it into a PMREM. A room environment in space looks wrong.
- Shadows: call `sun.cover(target, radius)` for every shot with the smallest radius that works. A big radius means blocky shadows.
- Ambient occlusion `radius` is in scene units. Match it to the size of the gaps.

## Planets, clouds, water

- The maps are not sharp enough for low orbit. Add finer detail in the shader: several octaves of noise, warped and stretched along the cloud bands, only where the map already has clouds. Clouds need soft edges, different thickness, and shadows on the surface. White crumbs are a failure.
- Water has a broad, soft sun glint and gets lighter and bluer towards the horizon. The air is a thin, bright, soft line at the edge and a haze in front of the far surface.

## Motion

- `update(t)` must depend on `t` only, never on the previous frame or on the clock. Same `t`, same picture. Random numbers come from `rng(seed)`.
- Camera moves are slow and heavy: smooth curves, no shaking, no sudden start.
- Thin repeated lines (grids, trusses, cells) shimmer when they move. Check with `motion`. Cure it with mipmaps, anisotropy, slightly thicker lines or a rougher surface.

## Honesty

Report what you checked and what is still weaker than the reference. Never claim a check that you did not run.
