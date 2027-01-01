# The International Space Station, five shots, 20 s

## Subject
ISS with eight legacy solar wings, eight roll-out arrays, crew ship on the forward port and cargo ship on the zenith port of Node 2,
Cygnus-type ship with fan arrays, three Soyuz-type ships, one Progress. Orbit 375 km (from the horizon dip of 18.9 degrees), air line about 15 km thick.

## Axes and real sizes (metres)
x = port, y = zenith, z = flight direction. Origin = middle of the main truss.
- Truss 97 long, inboard section 4.4 deep; swivel joints at x = 25.5; masts at x = 34.3 and 47.3
- Legacy wing: 31.5 long, two blankets 4.9 wide, mast 0.8 between; roll-out array 18.2 x 6.4, leans 10 degrees
- Battery boxes 1.3 x 1.4; power radiators 12 x 3.3; main radiators 2 x (3 strips of 8 panels), 22.4 x 11
- Lab, Node 1, 2, 3, Columbus, storage module: diameter 4.4. Kibo 10.8 long, logistics module 4.4 x 4.2, porch 5.9 x 5.1
- Crew capsule 3.7 diameter, 8.1 long. Soyuz 7.2 long, 2.7 at the skirt, span 10.7
- Zarya 12.6 long, 2.9 / 4.1 diameter. Zvezda 13.1 long, arrays 30 span. Nauka 13 long hanging from Zvezda's nadir
- Station arm: two booms about 7 long, 0.36 thick. Kibo arm 4.3 + 4.2

## Shots (solved by bundle adjustment of measured corners, in cams.js)
| shot | time | lens (vertical angle) | move | sun (x, y, z) |
|---|---|---|---|---|
| 1 | 0-4.5 | 10.1 deg, 620 m away | slow drift to port | -.78 .57 .24 |
| 2 | 4.5-8.5 | 23.4 deg, 35 m from Kibo | slide aft to forward | .46 .78 -.48 |
| 3 | 8.5-12 | 22.7 deg, 100 m, high port | slow push and turn | -.08 .58 .81 |
| 4 | 12-15.5 | 27.4 deg, over the Russian end | slide round Zvezda | .42 .85 .06 |
| 5 | 15.5-20 | 22 deg, 230 m, above and ahead | slow drift | -.78 .57 .24 |
Ground moves 7.6 km/s towards -z. Clouds are placed in ground kilometres per shot (earth.js).

## Files
cams.js cameras, kit.js geometry writer, tex.js drawn surfaces, truss.js truss + wings + radiators, modules.js modules + ships,
earth.js planet and reflections, look.js lens, sun, film curve, main.js puts it together.

## Attacks

### First (after compare round 12)
1. Clouds: hard edges, one flat white, visible borders where a cloud field stops, bare sea towards the horizon.
2. Old solar blankets are pink and flat; the glare on the roll-out arrays sits on the wrong wing and never moves on.
3. Covers on top of the truss look like rusty plates; the open bays between them are not dark enough.
4. The Kibo porch is grey and stands in a shadow that the reference does not have.
5. Main radiators: strips glued together, heavy dotted hinges.
Fixed: lobed puffs and decks with relief, softer masks, puffs up to the horizon; darker copper and a paler grid; narrow glare that travels from wing to wing with the camera;
cream cloth covers over black bays; cream porch and a sun turned aft; open gaps with a dark backing, thin hinges.

### Second (after compare round 16)
1. Cloud decks have one size of grain, like felt: no big lumps, no large shading.
2. Blankets still lean to pink; the crew ship's cells are violet, the reference is slate blue.
3. Truss covers in shot 2 look dirty and tan, and the truss wall lacks deep gaps.
4. The shaded half of the Russian end is dead black or flat grey: Nauka's arrays, its radiator, the tan panels.
5. Close up, the porch and the module ends still have bare faces.
Fixed: larger lumps and shading in the decks; copper instead of pink, slate blue cells; pale cloth covers; a little light in shaded cells, lighter tan sheets, calmer Zvezda skin;
fins closed on both sides, thrusters in pairs, fewer loose cables.

### Third (after compare round 19, with the sheet and motion in every shot)
1. Shot 1: small clouds run together into flakes and cover the whole sea; the reference has separate round puffs in streets with open water between.
2. Shot 3: the bay under the porch is almost empty, the reference is full of puffs there; blankets too orange.
3. Shot 1 and 4: the decks are one closed sheet, without torn gaps.
4. Glare on the roll-out arrays is an even grey sheet.
5. Shade side of the truss and modules in shot 1 is lighter than in the reference, so the station looks flat from far away.
Fixed: small clouds in streets with open sea between them, more of them in the bay and around the decks; decks torn by stronger mid-size noise, solid white with soft grey creases and a veil
at the edges; a cloud bank added on the right of shot 5; browner blankets; the roll-out arrays bend along their length, so the glare is a band that travels; less fill light in shot 1; open dark bays on top of the truss.
Still weaker than the reference: see the end of the file.

## Known to be weaker
- Clouds are painted on the sphere with relief shading, not volumes: puffs look flatter up close.
- The Nauka radiator is plain grey, the reference has strips of light across it. The top of Node 1 and its docking adapters are less dark.
- Camera-side parts of the crew ship (badge, square window) and the letters on the modules are simplified.
- The coast and the green hills in shot 3 have less relief; the shallow water follows a different line.

## Final check (after compare round 25)
`motion` inside each shot, biggest jump between neighbours: 0.022, 0.035, 0.039, 0.029, 0.037 (mean change 1.3-2.3), so no jerk and no flicker.
`stats`: 1.41 M triangles, 231 draw calls, 138 ms per frame.
