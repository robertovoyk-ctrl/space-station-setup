# PLAN

## Subject
The International Space Station in low Earth orbit (about 400 km), full assembly with roll-out arrays (iROSA) on all eight wings, two Dragon capsules on Harmony (forward and zenith), Soyuz / Progress ships on the Russian segment. Daylight side of the Earth, ocean with cloud fields; shot 3 passes over a coast with turquoise shallows.

## Coordinates (metres, station frame)
+X port, +Y zenith, +Z forward (flight direction). Origin on the axis of the US modules under the centre of the truss.

## Real parts and sizes
| Part | Size | Where |
|---|---|---|
| Truss S0/S1/P1/S3/P3 | 108.5 m end to end, hex section about 4.4 x 3.6 m | along X, y = 4.9 |
| P4/S4, P5/S5, P6/S6 | box frames with battery boxes, rotary joint (SARJ) at x = +-21.5 | |
| Solar wings x8 | 35 x 11.6 m, two blankets 4.6 m wide, lattice mast between, blanket boxes at the root | masts at x = +-34 and +-47.5 |
| iROSA x8 | 18.3 x 6 m, tilted about 10 deg over the root of each wing | |
| Main radiators x6 | 3.1 x 23 m each, 8 panels, zigzag | aft of S1/P1 at x = +-9.5, 13, 16.5 |
| Array radiators | 3.4 x 13 m | under P4/S4/P6/S6 |
| Destiny | 8.5 x 4.3 m | z -3.5..5 |
| Harmony | 7.2 x 4.4 m | z 5.3..12.3, side ports at z 9.3 |
| Kibo PM / ELM-PS / EF / arm | 11.2 x 4.4, 4.2 x 4.4, 5.6 x 5 x 4, 10 m arm | port side of Harmony |
| Columbus | 6.9 x 4.5 | starboard of Harmony |
| Unity | 5.5 x 4.5 | z -9..-3.8 |
| Tranquility, Cupola, Leonardo, BEAM | 6.7 x 4.5, 3 x 1.5, 6.6 x 4.5, 4 x 3.2 | port of Unity |
| Quest | 5.5 x 4 with 4 gas tanks | starboard of Unity |
| Z1 with Ku dish | 4 x 4 x 4 | zenith of Unity |
| PMA-1/2/3 | 2 m off-axis cones | |
| Zarya | 12.6 x 4.1 | z -11.2..-23.8 |
| Zvezda | 13.1 x 4.15, wings 2 x 11 m | z -23.8..-36.9 |
| Poisk, Rassvet, Nauka, Prichal | 4 x 2.5, 6 x 2.35, 13 x 4.2, 3.3 sphere | zenith / nadir of Zvezda and Zarya |
| Soyuz / Progress x4 | 7.2 x 2.7, wings 10.6 m span | aft, Poisk, Rassvet, Prichal |
| Dragon x2 | 8.1 x 4 (capsule 4.4 + trunk 3.7) | Harmony forward and zenith |
| Canadarm2 + Dextre, mobile base | 17.6 m arm, 0.35 m booms | on the truss, reaching forward |
| ELC x4, ESP, AMS-02 | about 4 x 4.9 m pallets | on S3 / P3 |

## Sun (measured from the reference, it is not the same in every shot)
- Shots 1 and 5: from starboard, 29 degrees above the truss plane: direction to the sun (-0.79, 0.49, 0.38). Found from the shadows: the outer starboard wing shades the left blanket of the inner one, the starboard wings shade the aft end of the starboard radiators, the roll-out arrays shade the blanket to their right.
- Shot 2: from forward and above, (0.13, 0.64, 0.75): the logistics module is lit on its forward two thirds, the port end cone of Kibo only grazed.
- Shot 4: from the side of the camera, (0.55, 0.62, -0.2): in the reference every Russian array is lit and no shadow of the radiators or of Zvezda lies on them; with the sun of shot 2 or a high sun they were black.
- Shot 3: (0.5, 0.6, 0.62): forward, above, slightly port, chosen so that the port roll-out arrays stay dark blue as in the reference and do not mirror the sun.
- The ground keeps a sun at least 49 degrees high in every shot, so that sea and clouds stay as bright as in the reference.

## Lens and camera (fitted to landmarks read off gridded reference frames, least squares)
Camera = target + dist * (az from +Z towards +X, el above the truss plane), then roll.
| Shot | Time | Lens (vertical) | Start | End |
|---|---|---|---|---|
| 1 | 0-4.5 | 9 deg | tg (-3.5, 8.0, 0.2) az -17 el 22.1 dist 674 | tg (-2.3, 7.9, 0) az -11 el 22.6 dist 604: slow push-in with a 6 degree arc |
| 2 | 4.5-8.5 | 22 deg | tg (6.6, 0.5, 11.3) az 79 el 23 dist 50 | tg (5.7, -0.1, 11.3) az 62 el 25.5 dist 50: arc around Kibo |
| 3 | 8.5-12 | 25 deg | tg (23.2, 4.6, 0.7) az 48 el 30.5 dist 81 | tg (24.2, 5, -0.3) az 46 el 31 dist 72: push-in on the port truss |
| 4 | 12-15.5 | 25 deg | tg (-1.5, -3.9, -30.5) az 134 el 33 dist 65 | tg (-0.5, -3.2, -31.2) az 128 el 34 dist 57: push-in on the Russian segment |
| 5 | 15.5-20 | 9 deg | tg (4, 13.1, 0.1) az 19.5 el 42.5 dist 525 roll 3 | tg (6.4, 12.7, 0) az 31 el 41 dist 702 roll 3.4: pull-back with an arc |

What the fit also gave for the object itself: the wings lean back 52 degrees from the zenith, their tips are 36 m from the truss axis, the starboard wings are feathered 38 degrees outboard, the port ones about 10 degrees; in shot 2 the starboard joint stands differently (the wings are out of the background), so the two outboard trusses are separate groups that turn on their rotary joints per shot.
The planet is at true scale (6371 km, 408 km up): the reference horizon is more curved than that, it is kept true here.

## Build order
1. Kit (merged geometry, procedural textures on the GPU), Earth by ray in one full-screen shader, cameras.
2. Block-out of all modules at real scale, match framing.
3. Wings, radiators, truss, US modules, Russian segment, ships, arms, pallets.
4. Light, environment (black sky + bright Earth), materials.
5. Detail pass per shot, then three attacks.

## Attack lists

### Attack 1 (after the crops of all five shots)
1. Port wings: the roll-out arrays throw long black diagonal shadows over the blankets; the reference has a narrow band. Fixed: port wings feathered +10 degrees, the sun is now 42 degrees off their normal.
2. Clouds: puffs too small and grey, big masses rare, in places solid white sheets like ice floes. Fixed: masses are eroded by four sizes of billows and never reach a solid sheet, puffs gather at 8 km, the cloud top is lit as a bumpy surface.
3. The hull read as white plaster with drawn lines. Fixed: satin metal (metalness 0.8, roughness 0.27-0.66), darker base, per-panel tint 0.78-1.10, thinner hoops, less fill from the planet.
4. Russian arrays nearly black, Dragon trunk cells too bright and too blue. Fixed both.
5. Shot 2: exposed facility too small, flag hidden under a placard, Dextre too far away. Fixed: facility 1.3 times larger, placard moved, arm re-posed forward of Harmony.

### Attack 2 (whole frames, start of every shot)
1. Shot 5 was mostly white cloud (brightness 0.63 against 0.50). Fixed: less weather there (0.57 now).
2. Shot 2 was framed too high, the exposed facility fell out of the bottom. Fixed: target lowered 1 m.
3. Shot 3: the shallow water was one big bright turquoise blob. Fixed: shelf colour cut to a fringe, ground track moved so that the land fills the lower left.
4. Shot 1: the air near the horizon was saturated blue; the reference is pale cyan. Fixed: air goes pale towards grazing angles, haze rises with airmass to the power 1.6 (clear below, milky at the limb).
5. Shadows were pure black in shots 3 and 4 (2.2 % against 0.3 %), nothing near white. Fixed partly: planet fill 0.27, exposure 1.08.

### Attack 3 (sheet of the whole film, motion inside every shot, crops at 100 %)
1. Cloud masses were flat white wool under the long lens. Fixed: the cloud top is a surface of billows (8-17 km and 2-4 km), lit by its slope over 1 km and 4 km, dark in the creases, brightest on the sunward tops.
2. In the closest shot the payloads of the exposed facility were bare white cubes. Fixed: labels, fittings, instrument cans, deck rails, blankets in different tints.
3. The land in shot 3 was blurred green paint with a smeared coast (the map is 5 km per pixel). Fixed: relief lit from the side of the sun, dry fields and woods, a sharp ragged coast with a bright shallow fringe.
4. The ground swept behind the station by more than a frame width whenever the camera arced (true for a far planet, but the reference ground hardly moves, and it read as a fast slide). Fixed: the station yaws under the camera, the ground holds still and only streams at orbital speed (7.66 km/s).
5. Nothing reached white and shot 1 lost its black sky during the shot. Fixed: bright cloud tops, elevation 21.7 to 21.95 degrees in shot 1, exposure 1.02.

Fixed after the third list, found on the last whole-frame comparison:
- Shot 1: the horizon sat at 36 % of the frame height, the reference has it at 17 % with black above. The fitted elevation is back (22.1 to 22.6 degrees) and the ground is pitched 0.5 degrees; the limb glow is thinner (scale 4-5 km instead of 8-11 km), so that the sky above it is black.
- Shot 3: the horizon and black sky showed in the upper left, the reference shows ground only. The ground is tilted 11 degrees in roll and 5 in pitch for this shot and the track starts 115 km earlier, which keeps the coast in frame.
- Shot 4: the horizon showed in the upper right (ground tilted 3 and 4 degrees); the Russian arrays were black (new sun for this shot, cells less metallic and rougher).
- Camera moves are left at constant speed inside each shot: the reference cuts into moves that are already under way, and `motion` shows an even change per frame with no jump.

Still weaker than the reference after the third attack: see the final report.
