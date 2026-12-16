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
  for (const p of m.packs || []) {
    if (p.base !== undefined && !(typeof p.base === "string" && p.base.endsWith("/") && urlOk(p.base + "x", origins))) errors.push(`pack '${p.id}': base must be an https folder on an approved origin, ending in /`);
  }
  for (const a of m.assets || []) {
    const at = `media '${a && a.id}'`;
    if (!a || !ASSET_ID.test(a.id || "")) { errors.push(`${at}: id must be '<pack>/<name>@<revision>'`); continue; }
    if (ids.has(a.id)) errors.push(`${at}: duplicate id (revisions are immutable: publish a new @revision instead)`);
    ids.add(a.id);
    if (!packs.has(a.id.split("/")[0])) errors.push(`${at}: pack '${a.id.split("/")[0]}' is not declared`);
    if (a.access !== "public") errors.push(`${at}: only public media can be listed`);
    // The sole JSON exception is the bounded, public, non-executable aperture map.
    const cues = ["worlds/interior-cues@1","worlds/interior-cues@2"].includes(a.id) && a.mime === "application/json"
      && a.variants?.length === 1 && a.variants[0].bytes <= 32768
      && a.variants[0].url === "https://jpavia10.github.io/prometheus-media-worlds/a/" + a.variants[0].sha256 + ".json";
    if (!MIME.has(a.mime) && !cues) errors.push(`${at}: mime '${a.mime}' is not allowed`);
    if (!a.license || !a.source) errors.push(`${at}: needs license and source (provenance)`);
    if (!(a.variants || []).length) errors.push(`${at}: needs at least one quality variant`);
    const home = (packs.get(a.id.split("/")[0]) || {}).base;
    for (const v of a.variants || []) {
      if (!QUALITIES.includes(v.quality)) errors.push(`${at}: unknown quality '${v.quality}'`);
      checkFile(v, `${at} ${v.quality}`);
      if (home && [v, ...(v.segments || [])].some((f) => typeof f.url === "string" && !f.url.startsWith(home))) errors.push(`${at} ${v.quality}: files must live in the pack's own repo (${home})`);
    }
    if (a.poster && !(m.assets || []).some((p) => p.id === a.poster && /^image\//.test(p.mime))) errors.push(`${at}: poster '${a.poster}' is not an image in this manifest`);
  }
  const assetIds = new Set((m.assets || []).map((a) => a && a.id));
  const segIds = new Set();
  for (const sg of m.segments || []) {
    const at = `segment '${sg && sg.id}'`;
    const p = parseSegmentId(sg && sg.id);
    if (!p) { errors.push(`${at}: id must be PX.{TYPE}.{subject}.{in}-{out}.{variant}.{season}.{style}.v{n}`); continue; }
    if (segIds.has(sg.id)) errors.push(`${at}: duplicate id (publish a new .v{n} instead)`);
    segIds.add(sg.id);
    if (!assetIds.has(sg.asset)) errors.push(`${at}: asset '${sg.asset}' is not in this manifest`);
    if (p.type === "ENT" && p.anchorOut !== "WORLD") errors.push(`${at}: an entrance must end on WORLD (the page's own painting)`);
    if (p.type === "EXT" && p.anchorIn !== "WORLD") errors.push(`${at}: an exit must start on WORLD (the page's own painting)`);
    if (p.type === "CON" && !/^[a-z0-9-]+~[a-z0-9-]+$/.test(p.subject)) errors.push(`${at}: a connector's subject is a district pair 'a~b'`);
    if (p.type === "CON" && p.subject !== p.subject.split("~").sort().join("~")) errors.push(`${at}: write the district pair in alphabetical order`);
    if (!Number.isSafeInteger(sg.durationMs) || sg.durationMs <= 0 || sg.durationMs > 15000) errors.push(`${at}: durationMs must be 1 to 15000`);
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

// --- Journeys: exit + connector + entrance, joined at anchor frames (Grok's cinematic system, 12 Dec 2026) ---
// Segment ids: PX.{TYPE}.{subject}.{anchorIn}-{anchorOut}.{variant}.{season}.{style}.v{n}. A manifest's "segments" list
// points each id at an asset. Adding variety means adding rows, never code. Navigation still never waits (maxBlockMs 0).
export const ANCHORS = Object.freeze(["IRIS", "VEIL", "SHAFT", "HORIZON", "WORLD", "KEY"]);
export const SEGMENT_TYPES = Object.freeze(["ENT", "EXT", "CON", "BES", "LOOP", "HND", "SPC"]);
export const TIERS = Object.freeze({ express: 1500, journey: 6000, odyssey: 15000 });
const SEG_ID = /^PX\.([A-Z]{3})\.([a-z0-9~-]+)\.([A-Z]+)-([A-Z]+)\.([a-z0-9-]+)\.([a-z0-9-]+)\.([a-z0-9-]+)\.v(\d+)$/;

export function parseSegmentId(id) {
  const m = SEG_ID.exec(id || "");
  if (!m || !SEGMENT_TYPES.includes(m[1]) || !ANCHORS.includes(m[3]) || !ANCHORS.includes(m[4])) return null;
  return { type: m[1], subject: m[2], anchorIn: m[3], anchorOut: m[4], variant: m[5], season: m[6], style: m[7], v: Number(m[8]) };
}

/** How two segments join: a hard cut on the same anchor, a 6-frame blend between bright-centre anchors, a 10-frame dissolve
    through a veil, or null when they cannot join. */
export function joinOf(out, into) {
  if (out === into) return { kind: "cut", frames: 0 };
  if (out === "VEIL" || into === "VEIL") return { kind: "dissolve", frames: 10 };
  const centre = new Set(["IRIS", "SHAFT", "HORIZON"]);
  if (centre.has(out) && centre.has(into)) return { kind: "blend", frames: 6 };
  return null;
}

export function seasonOf(date) {
  const m = date.getMonth();
  return m === 11 || m <= 1 ? "winter" : m <= 4 ? "spring" : m <= 7 ? "summer" : "autumn";
}

function hash32(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

/** The best segment of a type and subject for this moment: weather, time and first visit pick the variant; season and the
    person's style choice narrow it; ties are broken by a seed of the day, so it varies by day but holds within one. */
export function pickSegment(manifest, type, subject, ctx = {}, ready = null) {
  const date = ctx.date || new Date();
  const season = ctx.season || seasonOf(date);
  const hour = ctx.hour != null ? ctx.hour : date.getHours();
  const wantVariant = ctx.firstVisit ? "first" : hour >= 1 && hour < 4 ? "nocturne" : ctx.weather || (hour >= 19 || hour < 6 ? "night" : "base");
  const style = ctx.style || "painted";
  const day = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  let best = null;
  for (const sg of manifest && manifest.segments || []) {
    const p = parseSegmentId(sg.id);
    if (!p || p.type !== type || p.subject !== subject) continue;
    if (ready && !isReady(manifest, sg, ready)) continue;
    if (p.season !== "any" && p.season !== season && !(ctx.holiday && p.season === "holiday")) continue;
    if (p.style !== style && p.style !== "painted") continue;
    const score = (p.variant === wantVariant ? 4 : p.variant === "base" ? 1 : -1) + (p.season === season || (ctx.holiday && p.season === "holiday") ? 2 : 0) + (p.style === style ? 1 : 0);
    if (score < 0) continue;
    const tie = hash32(day + sg.id);
    if (!best || score > best.score || (score === best.score && tie > best.tie)) best = { sg, p, score, tie };
  }
  return best && { ...best.sg, parsed: best.p };
}

function isReady(manifest, sg, ready) {
  const a = (manifest.assets || []).find((x) => x.id === sg.asset);
  return !!(a && (a.variants || []).some((v) => ready.has(v.sha256)));
}
const pair = (a, b) => [a, b].sort().join("~");

/** A whole journey from one place to another. Express (the default) plays only the end of the destination's entrance,
    1.5 s at most; Journey chains exit, connector and entrance; Odyssey prefers a bespoke film. Anything missing, not yet
    cached or unable to join falls back a tier, and finally to transitionPlan (poster, procedural portal or instant). */
export function journeyPlan({ from, to, fromDistrict, toDistrict, tier = "express", context = {}, manifest = null, ready = new Set(), reducedMotion = false, skip = false, procedural = true } = {}) {
  const base = { navigate: "now", skippable: true, maxBlockMs: 0, from, to, audio: "off-until-asked" };
  const fallback = () => ({ ...transitionPlan({ from, to, reducedMotion, skip, ready, manifest, procedural }), tier: "fallback" });
  if (skip || reducedMotion || !manifest || !TIERS[tier]) return fallback();
  const ent = pickSegment(manifest, "ENT", to, context, ready);
  const express = () => {
    if (!ent) return fallback();
    const ms = Math.min(ent.expressMs || 1300, TIERS.express);
    return { ...base, mode: "segments", tier: "express", durationMs: ms, segments: [{ id: ent.id, asset: ent.asset, startMs: Math.max(0, ent.durationMs - ms), endMs: ent.durationMs }], joins: [] };
  };
  const chain = (parts, name) => {
    const joins = [];
    for (let i = 1; i < parts.length; i++) {
      const j = joinOf(parts[i - 1].parsed.anchorOut, parts[i].parsed.anchorIn);
      if (!j) return null;
      joins.push(j);
    }
    const total = parts.reduce((t, s) => t + s.durationMs, 0);
    const cap = TIERS[name];
    const scale = total > cap ? cap / total : 1;
    return { ...base, mode: "segments", tier: name, durationMs: Math.round(total * scale), joins,
      segments: parts.map((s) => ({ id: s.id, asset: s.asset, startMs: Math.round(s.durationMs * (1 - scale)), endMs: s.durationMs })) };
  };
  const journey = (name = "journey") => {
    const ext = pickSegment(manifest, "EXT", from, context, ready);
    const con = fromDistrict && toDistrict ? pickSegment(manifest, "CON", pair(fromDistrict, toDistrict), context, ready) : null;
    if (!ext || !con || !ent) return null;
    return chain([ext, con, ent], name);
  };
  if (tier === "odyssey") {
    const bes = pickSegment(manifest, "BES", `${from}~${to}`, context, ready);
    if (bes) return { ...base, mode: "segments", tier: "odyssey", durationMs: Math.min(bes.durationMs, TIERS.odyssey), joins: [], segments: [{ id: bes.id, asset: bes.asset, startMs: 0, endMs: Math.min(bes.durationMs, TIERS.odyssey) }] };
    const j = journey("odyssey");
    if (j) return j;
    return express();
  }
  if (tier === "journey") return journey() || express();
  return express();
}
