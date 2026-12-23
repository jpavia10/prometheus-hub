/* terrain.bin.gz -> its heights as raw floats, so a new bake can keep the ground under every town */
import { readFileSync, writeFileSync } from "node:fs"; import { gunzipSync } from "node:zlib";
export function heights(buf) { const r = gunzipSync(buf), N = 1024, n = N * N, H = new Float32Array(n); for (let j = 0, q = 0; j < N; j++) { let p = 0; for (let i = 0; i < N; i++, q++) { let d = (r[q] << 8) | r[n + q]; d = (d >>> 1) ^ -(d & 1); p += d; H[q] = (((p + 8192) & 65535) - 8192) / 200; } } return H; }
const [, me, src, out] = process.argv; if (me && me.endsWith("unpack-terrain.mjs")) writeFileSync(out, Buffer.from(heights(readFileSync(src)).buffer));
