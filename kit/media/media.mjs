/* Media library contract (Claude, 12 Dec 2026, C3 cinematic transitions and media infrastructure).
   Pregenerated transitions, worlds and sound can run to many gigabytes. None of it ships in this repo and none of it is
   needed to use the Hub: the app stays a small static site, every navigation happens at once, every transition can be
   skipped, and with nothing downloaded the Hub still moves (a procedural Aetherium transition, or none).

   - Assets live in separate media repos or approved free hosting, listed by origin in the manifest (none approved yet).
   - Asset ids are immutable "<pack>/<name>@<revision>"; content is addressed by SHA-256 and verified before it is cached,
     whole files up to 32 MB, larger files as individually hashed segments (never a multi-GB buffer).
   - Packs (a district, an experience, a transition set) are optional and download only when asked or when prefetch allows.
   - Quality variants (low, standard, high, ultra) are chosen from the screen, the connection and Save-Data.
   - Storage-aware eviction: least recently used first, never the pack in use or a pinned pack.
   - Only public, licensed, generated or owned media appears here. Private media never enters a manifest, a cache or a URL.
   cacheVerified is ChatGPT's verified fetch from the 12 Dec foundation, kept as written apart from the segment path. */

export const SEGMENT_MAX = 32 * 1024 * 1024;
export const QUALITIES = Object.freeze(["low", "standard", "high", "ultra"]);
const MIME = new Set(["video/mp4", "video/webm", "image/avif", "image/webp", "image/jpeg", "image/png", "audio/ogg", "audio/mpeg", "audio/webm", "model/gltf-binary"]);
const HEX = /^[a-f0-9]{64}$/;
const ASSET_ID = /^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*@\d+$/;
const MB = 1024 * 1024;

const urlOk = (url, origins) => {
  try { const u = new URL(url); return u.protocol === "https:" && !u.username && !u.password && !u.search && !u.hash && origins.includes(u.origin); } catch { return false; }
};

export function assetKey(a) {
  if (!HEX.test((a && a.sha256) || "")) throw new Error("Invalid digest");
  if (a.access !== "public") throw new Error("Private media not permitted");
  return `https://prometheus-cache.invalid/v1/${a.sha256}`;
}

/** Every problem with a media manifest, as sentences. */
export function validateManifest(m) {
  const errors = [];
  if (!m || m.media !== 1) return ["media manifest: 'media' must be 1"];
  const origins = m.origins || [];
  for (const o of origins) { try { if (new URL(o).origin !== o || !o.startsWith("https://")) throw 0; } catch { errors.push(`media manifest: origin '${o}' must be a bare https origin`); } }
  const packs = new Map((m.packs || []).map((p) => [p.id, p]));
  const ids = new Set();
  const checkFile = (f, at) => {
    if (!HEX.test(f.sha256 || "")) errors.push(`${at}: sha256 must be 64 lower-case hex digits`);
    if (!Number.isSafeInteger(f.bytes) || f.bytes <= 0) errors.push(`${at}: bytes must be a positive whole number`);
    if (!urlOk(f.url, origins)) errors.push(`${at}: url must be https on an approved origin, with no query or fragment`);
    if (f.bytes > SEGMENT_MAX) {
      const segs = f.segments || [];
      if (!segs.length) errors.push(`${at}: over 32 MB, so it must be split into hashed segments`);
      let sum = 0;
      segs.forEach((s, i) => {
        if (!HEX.test(s.sha256 || "") || !Number.isSafeInteger(s.bytes) || s.bytes <= 0 || s.bytes > SEGMENT_MAX || !urlOk(s.url, origins)) errors.push(`${at}: segment ${i} needs sha256, bytes up to 32 MB and an approved https url`);
        sum += s.bytes || 0;
      });
      if (segs.length && sum !== f.bytes) errors.push(`${at}: segments add up to ${sum} bytes, not ${f.bytes}`);
    }
  };
  for (const a of m.assets || []) {
    const at = `media '${a && a.id}'`;
    if (!a || !ASSET_ID.test(a.id || "")) { errors.push(`${at}: id must be '<pack>/<name>@<revision>'`); continue; }
    if (ids.has(a.id)) errors.push(`${at}: duplicate id (revisions are immutable: publish a new @revision instead)`);
    ids.add(a.id);
    if (!packs.has(a.id.split("/")[0])) errors.push(`${at}: pack '${a.id.split("/")[0]}' is not declared`);
    if (a.access !== "public") errors.push(`${at}: only public media can be listed`);
    if (!MIME.has(a.mime)) errors.push(`${at}: mime '${a.mime}' is not allowed`);
    if (!a.license || !a.source) errors.push(`${at}: needs license and source (provenance)`);
    if (!(a.variants || []).length) errors.push(`${at}: needs at least one quality variant`);
    for (const v of a.variants || []) {
      if (!QUALITIES.includes(v.quality)) errors.push(`${at}: unknown quality '${v.quality}'`);
      checkFile(v, `${at} ${v.quality}`);
    }
    if (a.poster && !(m.assets || []).some((p) => p.id === a.poster && /^image\//.test(p.mime))) errors.push(`${at}: poster '${a.poster}' is not an image in this manifest`);
  }
  return errors;
}

/** The variant to fetch for this device, or null (Save-Data, or nothing fits). */
export function pickVariant(asset, { saveData = false, effectiveType = "4g", width = 1440, dpr = 1, mode = "balanced" } = {}) {
  const vs = (asset.variants || []).filter((v) => QUALITIES.includes(v.quality));
  if (!vs.length || saveData || mode === "off") return null;
  const slow = /(^|-)2g$|^3g$/.test(effectiveType);
  const px = width * Math.min(dpr, 2);
  let want = slow ? "low" : px <= 900 ? "standard" : mode === "cinematic" && px >= 2400 ? "ultra" : "high";
  const rank = (q) => QUALITIES.indexOf(q);
  const below = vs.filter((v) => rank(v.quality) <= rank(want)).sort((a, b) => rank(b.quality) - rank(a.quality));
  return below[0] || (slow ? null : vs.sort((a, b) => rank(a.quality) - rank(b.quality))[0]);
}

/** How to move between two places. Navigation never waits for media: the plan only says what plays over it. */
export function transitionPlan({ from, to, reducedMotion = false, skip = false, ready = new Set(), manifest = null, procedural = true } = {}) {
  const base = { navigate: "now", skippable: true, maxBlockMs: 0, from, to };
  if (skip) return { ...base, mode: "instant" };
  const t = manifest && (manifest.transitions || []).find((x) => x.from === from && x.to === to) || manifest && (manifest.transitions || []).find((x) => x.from === "*" && x.to === to);
  const asset = t && (manifest.assets || []).find((a) => a.id === t.asset);
  const poster = asset && asset.poster && (manifest.assets || []).find((a) => a.id === asset.poster);
  const readyVariant = (a) => a && (a.variants || []).find((v) => ready.has(v.sha256));
  if (reducedMotion) {
    const p = readyVariant(poster);
    return p ? { ...base, mode: "poster", asset: poster.id, sha256: p.sha256, durationMs: 250 } : { ...base, mode: "instant" };
  }
  const v = readyVariant(asset);
  if (v) return { ...base, mode: "video", asset: asset.id, sha256: v.sha256, durationMs: t.durationMs || 1800, audio: "off-until-asked" };
  const p = readyVariant(poster);
  if (p) return { ...base, mode: "poster", asset: poster.id, sha256: p.sha256, durationMs: 600 };
  if (procedural) return { ...base, mode: "procedural", preset: `portal:${to}`, durationMs: 900 };
  return { ...base, mode: "instant" };
}

/** What to download in the background: transitions to the places one step away first, then the current district's pack.
    Nothing on Save-Data, metered connections, manual or off, or without free storage. */
export function prefetchPlan(manifest, { at, neighbours = [], district = null, mode = "balanced", unmetered = false, saveData = false, freeBytes = 0, cached = new Set(), device = {} } = {}) {
  if (!["balanced", "cinematic", "manual", "off"].includes(mode)) throw new Error("Invalid mode");
  if (mode === "off" || mode === "manual" || saveData || !unmetered || !Number.isFinite(freeBytes) || freeBytes <= 0) return [];
  let budget = Math.min(freeBytes * 0.2, (mode === "cinematic" ? 512 : 64) * MB);
  const byId = new Map((manifest.assets || []).map((a) => [a.id, a]));
  const wanted = [];
  for (const n of neighbours) {
    const t = (manifest.transitions || []).find((x) => x.from === at && x.to === n);
    if (t) { const a = byId.get(t.asset); if (a) { wanted.push(a); if (a.poster && byId.get(a.poster)) wanted.push(byId.get(a.poster)); } }
  }
  if (district) for (const a of manifest.assets || []) if (a.id.startsWith(`${district}/`)) wanted.push(a);
  const out = [], seen = new Set(cached);
  for (const a of wanted) {
    const v = pickVariant(a, { ...device, mode });
    if (!v || seen.has(v.sha256) || !urlOk(v.url, manifest.origins || []) || v.bytes > budget) continue;
    seen.add(v.sha256); budget -= v.bytes;
    out.push({ asset: a.id, quality: v.quality, sha256: v.sha256, bytes: v.bytes, segments: (v.segments || []).length });
  }
  return out;
}

/** Which cached entries to drop to get back under the target, oldest use first. Pinned and in-use packs are kept. */
export function evictionPlan(entries, { usage, quota, targetRatio = 0.8, keepPacks = [] } = {}) {
  if (!Number.isFinite(usage) || !Number.isFinite(quota) || quota <= 0) return [];
  let over = usage - quota * targetRatio;
  if (over <= 0) return [];
  const keep = new Set(keepPacks);
  const drop = [];
  for (const e of [...entries].filter((e) => !e.pinned && !keep.has(e.pack)).sort((a, b) => a.lastUsed - b.lastUsed)) {
    if (over <= 0) break;
    drop.push(e.key); over -= e.bytes;
  }
  return drop;
}

// --- verified fetch (ChatGPT, 12 Dec 2026), with hashed segments for files over 32 MB ---
export async function cacheVerified(asset, { cache, fetcher = fetch, cryptoImpl = crypto, signal, allowedOrigins = [], maxBytes = SEGMENT_MAX } = {}) {
  const key = assetKey(asset), u = new URL(asset.url);
  if (u.protocol !== "https:" || u.username || u.password || !allowedOrigins.includes(u.origin)) throw new Error("Origin denied");
  if (!Number.isSafeInteger(asset.bytes) || asset.bytes <= 0 || asset.bytes > maxBytes) throw new Error("Asset exceeds segment budget");
  if (signal?.aborted) throw new Error("Aborted");
  if (await cache.match(key)) return { key, status: "cached" };
  const response = await fetcher(u.href, { signal, credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", cache: "no-store" });
  if (!response.ok || response.type === "opaque" || !response.body) throw new Error("Unreadable media");
  const reader = response.body.getReader(), chunks = []; let size = 0;
  try {
    while (true) {
      if (signal?.aborted) throw new Error("Aborted");
      const { done, value } = await reader.read(); if (done) break;
      size += value.byteLength; if (size > asset.bytes) throw new Error("Size mismatch"); chunks.push(value);
    }
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
  if (size !== asset.bytes) throw new Error("Size mismatch");
  const data = new Uint8Array(size); let offset = 0; for (const c of chunks) { data.set(c, offset); offset += c.length; }
  const digest = Array.from(new Uint8Array(await cryptoImpl.subtle.digest("SHA-256", data)), (b) => b.toString(16).padStart(2, "0")).join("");
  if (digest !== asset.sha256) throw new Error("Digest mismatch");
  if (signal?.aborted) throw new Error("Aborted");
  await cache.put(key, new Response(data, { headers: { "Content-Type": asset.mime || "application/octet-stream" } }));
  return { key, status: "stored" };
}

/** A whole variant: one verified file, or each hashed segment in order (resumable: stored segments are skipped). */
export async function cacheVariant(variant, { mime, ...opts } = {}) {
  const parts = variant.bytes > SEGMENT_MAX ? variant.segments || [] : [variant];
  if (!parts.length) throw new Error("Large media needs segments");
  const out = [];
  for (const p of parts) out.push(await cacheVerified({ ...p, access: "public", mime }, opts));
  return { segments: out.length, stored: out.filter((r) => r.status === "stored").length };
}
