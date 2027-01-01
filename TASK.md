# The task

Rebuild the film in `reference/ref.mp4` as a real 3D scene, written entirely in code, in `scene/main.js` (plus any files you add inside `scene/`).

- Same subject, same number of shots, same timing, same camera moves and framing as the reference.
- Every object is built by your code. No downloaded models, no generated images, no frames of the reference used as textures. The Earth and cloud maps in `assets/` are allowed.
- No captions, no logos, no sound.
- It must survive close-ups: someone will pause the film and zoom in, and someone will open the scene and fly around the object.
- Where the reference is weak, do better than it.

Work by the rules in `AGENTS.md`. Finish with `python3 studio.py video out/film.mp4`.
