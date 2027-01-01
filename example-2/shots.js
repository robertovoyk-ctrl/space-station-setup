// Cameras, sun and ground track. Angles in degrees. Camera = target + dist * (az from +Z towards +X, el above the truss plane).
export const SUN = { dir: [-.87, .40, .31], intensity: 7, earth: .27, tone: 'ACES_FILMIC', exposure: 1.02 };
const S1 = [-.79, .49, .38], S2 = [.13, .64, .75], S3 = [.5, .6, .62], S4 = [.5, .72, -.1];
// Where the station is over the Earth in each shot, and how much weather there is.
const P1 = { lat: 21, lon: -155, heading: 60, bias: .43, wx: 1, haze: .13, puff: 1.4, pitch: -.5 }, P2 = { lat: -18, lon: -125, heading: 50, bias: .5, wx: 1, haze: .16 },
  P3 = { lat: 26.6, lon: -81.2, heading: 60, bias: .2, wx: .7, pitch: -5, roll: 11 }, P4 = { lat: 5, lon: -140, heading: 70, bias: .5, wx: 1, pitch: 3, roll: 4 }, P5 = { lat: -30, lon: 80, heading: 120, bias: .31, wx: 1.1, puff: 1.2 };
export const SHOTS = [
  { t0: 0, t1: 4.5, fov: 9, place: P1, sun: S1, cover: [0, 3, -5, 64], ao: 1.6,
    a: { tg: [-3.5, 7.96, .2], az: -17, el: 22.1, dist: 674, roll: .56 }, b: { tg: [-2.27, 7.92, 0], az: -11, el: 22.6, dist: 604, roll: -.3 } },
  { t0: 4.5, t1: 8.5, fov: 22, place: P2, sun: S2, sarj: [104, 0], cover: [4, 2, 6, 26], ao: .5,
    a: { tg: [6.6, 1.0, 11.3], az: 79, el: 23, dist: 50.4 }, b: { tg: [5.7, .3, 11.3], az: 62, el: 25.5, dist: 50 } },
  { t0: 8.5, t1: 12, fov: 25, orbit0: -15, place: P3, sun: S3, cover: [12, 3, 0, 46], ao: .7,
    a: { tg: [23.2, 4.55, .7], az: 48, el: 30.5, dist: 81 }, b: { tg: [24.2, 5, -.3], az: 46, el: 31, dist: 72 } },
  { t0: 12, t1: 15.5, fov: 25, place: P4, sun: S4, cover: [0, -2, -26, 30], ao: .6,
    a: { tg: [-1.46, -3.88, -30.5], az: 134, el: 33, dist: 64.6 }, b: { tg: [-.5, -3.2, -31.2], az: 128, el: 34, dist: 57 } },
  { t0: 15.5, t1: 20, fov: 9, place: P5, sun: S1, cover: [0, 3, -5, 64], ao: 1.6,
    a: { tg: [3.96, 13.1, .14], az: 19.5, el: 42.5, dist: 524.5, roll: 3.05 }, b: { tg: [6.44, 12.66, 0], az: 30.9, el: 41.3, dist: 701.5, roll: 3.4 } },
];
