/* The hour and the season. Every colour below is linear light; the game glides between the marks. */
const K = [ /* hour, sun/moon colour, sky, bounce, haze, mist colour, lamps, window glow, mist, exposure */
  [0, [.17, .24, .44], [.070, .105, .205], [.030, .038, .068], [.045, .070, .130], [.075, .105, .180], 1, 1, .42, 1.32],
  [4.6, [.16, .22, .40], [.080, .110, .205], [.034, .040, .066], [.06, .08, .14], [.10, .13, .20], 1, 1, .58, 1.28],
  [6.1, [1.55, .74, .42], [.36, .34, .47], [.15, .12, .12], [.60, .43, .40], [.62, .50, .50], .72, .8, .80, .82],
  [7.6, [2.55, 1.72, 1.06], [.52, .57, .70], [.27, .22, .17], [.70, .64, .60], [.78, .72, .68], .10, .22, .40, .68],
  [10, [3.05, 2.62, 2.02], [.60, .71, .90], [.37, .33, .24], [.60, .70, .82], [.8, .84, .88], 0, .08, .05, .62],
  [14, [3.15, 2.80, 2.24], [.60, .72, .92], [.38, .34, .25], [.58, .69, .83], [.8, .84, .88], 0, .08, .0, .61],
  [17.2, [3.30, 2.12, 1.14], [.54, .56, .70], [.37, .28, .19], [.74, .60, .48], [.8, .7, .6], .05, .25, .03, .64],
  [18.7, [2.15, .92, .42], [.38, .34, .48], [.20, .14, .13], [.62, .40, .36], [.58, .42, .42], .55, .8, .14, .80],
  [19.8, [.46, .26, .36], [.18, .18, .34], [.070, .060, .095], [.20, .16, .26], [.22, .18, .28], .92, 1, .30, 1.08],
  [21.2, [.18, .25, .45], [.078, .115, .22], [.032, .040, .072], [.05, .075, .14], [.085, .115, .19], 1, 1, .36, 1.30],
  [24, [.17, .24, .44], [.070, .105, .205], [.030, .038, .068], [.045, .070, .130], [.075, .105, .180], 1, 1, .42, 1.32]];
const mix = (a, b, t) => a.map ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
export function skyAt(h) {
  h = ((h % 24) + 24) % 24; let i = 0; while (i < K.length - 2 && h >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = (h - a[0]) / (b[0] - a[0]), s = t * t * (3 - 2 * t); const v = a.map((x, k) => k ? mix(x, b[k], s) : h);
  const day = h > 5.35 && h < 19.35; let az, el; if (day) { const u = (h - 5.35) / 14; az = -1.75 + 2.72 * u; el = Math.max(.12, Math.sin(Math.PI * u) * 1.02); } else { az = -.95; el = .92; } /* azimuth from +z toward +x: the light always comes from the viewer's left or over his shoulder */
  const c = Math.cos(el); return { hour: h, day, sun: [Math.sin(az) * c, Math.sin(el), Math.cos(az) * c], sunCol: v[1], sky: v[2], gnd: v[3], fog: v[4], mistCol: v[5], lamp: v[6], glow: v[7], mist: v[8], expo: v[9] };
}
export const SEASONS = ["spring", "summer", "autumn", "winter"];
const G = { spring: [[.080, .140, .034], [.138, .200, .052], [.205, .225, .080]], summer: [[.066, .108, .030], [.112, .152, .044], [.188, .176, .074]], autumn: [[.098, .104, .034], [.158, .142, .050], [.225, .165, .066]], winter: [[.180, .180, .125], [.240, .232, .165], [.270, .245, .175]] };
export function grassOf(w) { const o = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; SEASONS.forEach((s, i) => { if (w[i]) G[s].forEach((c, k) => c.forEach((v, j) => { o[k][j] += v * w[i]; })); }); return o; }
export const realSeason = (d = new Date()) => { const n = (d.getMonth() + 1) * 100 + d.getDate(); return n >= 320 && n < 621 ? "spring" : n >= 621 && n < 922 ? "summer" : n >= 922 && n < 1221 ? "autumn" : "winter"; };
