#!/usr/bin/env node
/* Publish one media file into a Prometheus media repo and list it in the Hub's media manifest (Claude, 12 Dec 2026).

   node tools/media/publish.mjs --repo ../prometheus-media-transitions --pack transitions --name to-kin --rev 1 \
     --quality high --mime video/mp4 --license "owned (Iris Atelier)" --source "how it was made" [--poster transitions/to-kin-poster@1] FILE

   The file is stored content-addressed: a/<sha256>.<ext> (whole, up to 32 MB) or, when larger, as hashed parts
   a/<sha256-of-part>.part, so an unchanged file is never stored twice and a cached copy can always be verified.
   The repo's pack.json and this repo's kit/media/manifest.json get the same row, then the manifest is validated.
   Only public media: nothing personal, private or derived from private records, no keys, no generator audio tracks. */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { validateManifest, SEGMENT_MAX } from "../../kit/media/media.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "..");
const PAGES = "https://jpavia10.github.io";
const args = process.argv.slice(2);
const opt = {};
const files = [];
for (let i = 0; i < args.length; i++) { if (args[i].startsWith("--")) opt[args[i].slice(2)] = args[++i]; else files.push(args[i]); }
const need = ["repo", "pack", "name", "rev", "quality", "mime", "license", "source"];
const missing = need.filter((k) => !opt[k]);
if (missing.length || files.length !== 1) { console.error(`usage: --${need.join(" --")} FILE (missing: ${missing.join(", ") || "FILE"})`); process.exit(2); }

const repoDir = path.resolve(opt.repo);
const repoName = path.basename(repoDir);
if (!/^prometheus-media-[a-z0-9-]+$/.test(repoName)) { console.error("the repo folder must be a prometheus-media-* clone"); process.exit(2); }
const base = `${PAGES}/${repoName}/`;
const sha = (b) => createHash("sha256").update(b).digest("hex");
const buf = fs.readFileSync(files[0]);
const ext = path.extname(files[0]).toLowerCase().replace(/[^.a-z0-9]/g, "") || ".bin";
const writes = []; // nothing touches disk until the manifest validates
const whole = sha(buf);
const variant = { quality: opt.quality, sha256: whole, bytes: buf.length };
if (buf.length <= SEGMENT_MAX) {
  writes.push([path.join(repoDir, "a", `${whole}${ext}`), buf]);
  variant.url = `${base}a/${whole}${ext}`;
} else {
  variant.url = `${base}a/${whole}${ext}`; // the whole file is never stored; clients fetch the parts below
  variant.segments = [];
  for (let off = 0; off < buf.length; off += SEGMENT_MAX) {
    const part = buf.subarray(off, Math.min(off + SEGMENT_MAX, buf.length));
    const ps = sha(part);
    writes.push([path.join(repoDir, "a", `${ps}.part`), part]);
    variant.segments.push({ sha256: ps, bytes: part.length, url: `${base}a/${ps}.part` });
  }
}
const id = `${opt.pack}/${opt.name}@${opt.rev}`;
const row = { id, access: "public", mime: opt.mime, license: opt.license, source: opt.source, variants: [variant] };
if (opt.poster) row.poster = opt.poster;

function upsert(list, r) {
  const at = list.findIndex((a) => a.id === r.id);
  if (at < 0) { list.push(r); return; }
  const old = list[at];
  if (old.variants.some((v) => v.quality === variant.quality && v.sha256 !== variant.sha256)) throw new Error(`${r.id} ${variant.quality} already published with other bytes: publish a new --rev`);
  old.variants = old.variants.filter((v) => v.quality !== variant.quality).concat(variant);
}

const packFile = path.join(repoDir, "pack.json");
const pack = JSON.parse(fs.readFileSync(packFile, "utf8"));
const manFile = path.join(ROOT, "kit/media/manifest.json");
const man = JSON.parse(fs.readFileSync(manFile, "utf8"));
try { upsert(pack.assets, structuredClone(row)); upsert(man.assets, structuredClone(row)); }
catch (e) { console.error(e.message); process.exit(1); }
const errors = validateManifest(man);
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
fs.mkdirSync(path.join(repoDir, "a"), { recursive: true });
for (const [file, bytes] of writes) fs.writeFileSync(file, bytes);
pack.updated = new Date().toISOString().slice(0, 10);
fs.writeFileSync(packFile, JSON.stringify(pack, null, 1) + "\n");
fs.writeFileSync(manFile, JSON.stringify(man, null, 1) + "\n");
console.log(`published ${id} (${variant.quality}, ${buf.length} bytes${variant.segments ? `, ${variant.segments.length} parts` : ""}) to ${repoName}`);
