/* Makes the two cuts of Joseph's film that the Fort plays before a new town (js/overture.js), from whatever master is at hand:
     node tools/fort/film.mjs <master.mp4> [out dir]
   The master is 16:9. A phone held upright can't show that: fort-tall.mp4 follows the people in it with a window of 4:5, and lets it run out into its own colors above and below, over the full height of the screen.
   fort-wide.mp4 is the film as it is. Needs ffmpeg. The better the master, the sharper both become: only WHERE below knows the film, by its seconds, so a sharper copy of the same film needs no other change. */
import { execFileSync } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
/* where the film cuts, and the middle of the window from there on: [second, how far across]. Between two of them it glides */
export const SHOTS = [
  [[0, .36], [1.2, .34], [2.6, .33], [4.0, .40], [4.958, .40]], /* the refugees on the forest track */
  [[4.958, .50], [6.2, .60], [7.2, .52], [9.0, .47], [12, .44]], /* unloading, the first peg, the camp */
  [[12, .66], [13.4, .68], [14.833, .68]], /* dragging timber, the saw */
  [[14.833, .50], [17, .52], [19, .50], [22.5, .47], [24.2, .42], [25.6, .58], [27, .52], [28.5, .50]], /* frame, thatch, village, wall, castle */
  [[28.5, .52], [30.2, .55], [31.4, .50], [32.292, .48]], /* harbor, forge, elven wood */
  [[32.292, .46], [33.4, .58], [34.4, .50], [36, .54]], /* the handshake, and riding home */
  [[36, .42], [36.8, .36], [38.2, .38], [40.958, .34]], /* the king */
  [[40.958, .46], [42.2, .47], [43.2, .56], [44.958, .56]], /* the order */
  [[44.958, .50], [47, .50], [50, .44]], /* the siege, and the city at dawn */
];
export const TITLE = 50; /* from here on there is only the title, on black: it is shown across the whole width */
export const TALL = { w: 720, h: 1560, pic: 900, top: 236, soft: 120 };
/* the middle of the window at a second, as ffmpeg works it out */
export function track(shots = SHOTS) { const L = []; for (const s of shots) for (let i = 1; i < s.length; i++) L.push([s[i - 1], s[i]]); let e = String(L[L.length - 1][1][1]); for (const [a, b] of L.reverse()) { const u = `((t-${a[0]})/${(b[0] - a[0]).toFixed(3)})`; e = `if(lt(t,${b[0]}),${a[1]}+(${(b[1] - a[1]).toFixed(4)})*${u}*${u}*(3-2*${u}),${e})`; } return e; }
export const midAt = (t, shots = SHOTS) => { for (const s of shots) for (let i = 1; i < s.length; i++) if (t < s[i][0]) { const a = s[i - 1], b = s[i], u = Math.max(0, (t - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * u * u * (3 - 2 * u); } const s = shots[shots.length - 1]; return s[s.length - 1][1]; };
const run = (...a) => execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...a], { stdio: "inherit" });
function make(src, out) {
  fs.mkdirSync(out, { recursive: true }); const p = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,codec_name,bit_rate", "-of", "json", src])).streams[0], H = Math.max(p.height, 960), W = Math.round(p.width * H / p.height / 2) * 2, T = TALL, w = Math.round(H * T.w / T.pic / 2) * 2, x = `min(max((${track()})*${W}-${w / 2},0),${W - w})`;
  const sharp = p.height < 1000 ? `,unsharp=5:5:${p.height < 600 ? ".55" : ".30"}:3:3:0` : "", ramp = `if(lt(Y,${T.soft}),Y/${T.soft},if(gt(Y,${T.pic - T.soft}),(${T.pic}-Y)/${T.soft},1))`;
  const under = T.h - T.top - T.pic, g = `[0:v]scale=${W}:${H}:flags=lanczos,setsar=1,split[a][c];[a]crop=${w}:${H}:x='${x}':y=0,scale=${T.w}:${T.pic}:flags=lanczos${sharp},split=3[pic][a1][a2];`
    /* above and below it goes on in its own colors, as in a dark mirror, far out of focus: nothing shows where the one becomes the other */ + `[a1]vflip,split[u][d];[u]crop=iw:${T.top}:0:ih-${T.top}[up];[d]crop=iw:${under}:0:0[low];[up][a2][low]vstack=3,scale=90:195,gblur=sigma=5,scale=${T.w}:${T.h}:flags=bicubic,eq=brightness=-.05:saturation=.92[back];`
    /* the picture, with soft edges above and below */ + `[pic]format=yuva420p[p4];color=black:s=${T.w}x${T.pic}:r=24,format=gray,geq=lum='255*(${ramp})*(${ramp})*(3-2*(${ramp}))',trim=end_frame=1,loop=-1:1:0[m];[p4][m]alphamerge[soft];[back][soft]overlay=0:${T.top}:shortest=1[film];`
    /* the title, as wide as the screen takes it, on black */ + `[c]crop=iw*.72:ih,scale=${T.w}:-2:flags=lanczos,pad=${T.w}:${T.h}:0:${T.top + T.pic / 2}-ih/2:black[name];[film][name]overlay=enable='gte(t,${TITLE - .02})',format=yuv420p[v]`;
  const code = (crf, rate) => ["-c:v", "libx264", "-preset", "slower", "-crf", String(crf), "-maxrate", rate, "-bufsize", "4M", "-profile:v", "high", "-g", "48", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart"];
  run("-i", src, "-filter_complex", g, "-map", "[v]", "-map", "0:a:0", ...code(24, "1400k"), path.join(out, "fort-tall.mp4"));
  /* the wide one is the film as it is; a master that is small enough already is not pressed a second time */ const small = p.height <= 720 && p.codec_name === "h264" && +p.bit_rate < 1.9e6; run("-i", src, "-map", "0:v:0", "-map", "0:a:0", ...(small ? ["-c", "copy", "-movflags", "+faststart"] : ["-vf", `scale=-2:${Math.min(720, p.height)}:flags=lanczos,format=yuv420p`, ...code(24, "1700k")]), path.join(out, "fort-wide.mp4"));
  for (const k of ["tall", "wide"]) { run("-ss", "3.0", "-i", path.join(out, `fort-${k}.mp4`), "-frames:v", "1", "-c:v", "libwebp", "-quality", "74", path.join(out, `fort-${k}.webp`)); }
  for (const f of fs.readdirSync(out).filter((f) => f.startsWith("fort-"))) console.log(f.padEnd(16), (fs.statSync(path.join(out, f)).size / 1e6).toFixed(2), "MB");
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const [src, out = fileURLToPath(new URL("../../pillars/mythos/fort/art/intro/", import.meta.url))] = process.argv.slice(2); if (!src) { console.error("node tools/fort/film.mjs <master.mp4> [out dir]"); process.exit(1); } make(src, out); }
