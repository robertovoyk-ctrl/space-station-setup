// Inspection views: the same station, one second per part, close. Not part of the film.
//   python3 studio.py shot 0.5 1.5 ... --scene scene/insp
import { create } from '../main.js';
export const width = 1920, height = 1080;
const S1 = [-.79, .49, .38], S2 = [.13, .64, .75], sea = { lat: 21, lon: -155, heading: 60, alt: 408, bias: .4, wx: .9 };
const V = (tg, az, el, dist, fov = 30, sun = S2, cover = 14, extra = {}) => ({ fov, place: sea, sun, cover: [...tg, cover], ao: .4, a: { tg, az, el, dist }, ...extra });
const views = [
  V([8, 1, 9.3], 40, 20, 22),            // 0 Kibo and the logistics module
  V([17.5, 0, 9.3], 60, 35, 13),          // 1 exposed facility, Japanese arm
  V([0, 0, 18], 70, 15, 16),              // 2 forward Dragon, adapter, nose cap
  V([0, 6, 9.3], 110, 20, 18),            // 3 zenith Dragon over Harmony
  V([-8, 0, 9.3], -40, 25, 20),           // 4 Columbus
  V([0, 0, 1], 75, 30, 16),               // 5 Destiny under the truss
  V([5, -1, -6.4], 50, -25, 20),          // 6 Tranquility, Cupola, Leonardo from below
  V([-5, 1, -6.4], -55, 30, 16),          // 7 Quest
  V([0, 8, -6], 20, 40, 18),              // 8 Z1, antennas
  V([-3, 5.5, -2.5], -25, 28, 20),        // 9 central truss, mobile base
  V([-12, 6, -2.8], -20, 35, 18),         // 10 AMS, starboard truss
  V([12, 6, -9], 40, 45, 32),             // 11 port radiators
  V([21, 5, -2.8], 35, 25, 14),           // 12 rotary joint
  V([30, 5, -2.8], 30, 30, 18, 30, S1),   // 13 battery slabs
  V([34, 12, -10], 20, 30, 22, 30, S1),   // 14 wing root, roll-out array
  V([34, 30, -25], 30, 30, 22, 30, S1),   // 15 wing tip
  V([-10, 4, 14.5], 40, 15, 12),          // 16 Dextre on the arm
  V([0, 0, -18], 110, 30, 24),            // 17 Zarya, Rassvet
  V([0, 0, -30], 120, 30, 24),            // 18 Zvezda
  V([0, -10, -25], 100, 10, 30),          // 19 Nauka, Prichal, Progress
  V([0, 8, -25], 140, 30, 18),            // 20 Poisk, Soyuz
  V([0, 0, -41], 150, 25, 14),            // 21 Progress aft
  V([0, -8, -6.4], 60, -10, 18),          // 22 Cygnus
  V([-6, 9, 5], -30, 30, 22),             // 23 Canadarm2 booms
];
const shots = views.map((v, i) => ({ ...v, t0: i, t1: i + 1 }));
export default ctx => create(ctx, { shots });
