/* terrain.raw (float height, float woods) -> row deltas, zigzag, split bytes, gzip. land.js reads it back. */
import { readFileSync, writeFileSync } from "node:fs"; import { gzipSync } from "node:zlib";
const [, , src, out] = process.argv, N = 1024, n = N * N, b = readFileSync(src), f = new Float32Array(b.buffer, b.byteOffset, 2 * n), o = new Uint8Array(3 * n);
for (let j = 0, q = 0; j < N; j++) { let p = 0, pf = 0; for (let i = 0; i < N; i++, q++) { const h = Math.round(f[q] * 200 / 4) * 4; const d = ((h - p + 32768) & 65535) - 32768; p = h; /* a step above 163 wraps; the reader wraps it back */ const z = ((d << 1) ^ (d >> 31)) & 0xffff; o[q] = z >> 8; o[n + q] = z & 255; const w = Math.round(f[n + q] * 63) * 4; o[2 * n + q] = (w - pf) & 255; pf = w; } }
const z = gzipSync(o, { level: 9 }); writeFileSync(out, z); console.log("terrain", (z.length / 1024).toFixed(0) + " KB");
