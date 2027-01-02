/* Reusable industrial workshop presentation helpers.
   Pure read-only samplers over Trades/Realm state — never mutates saves,
   never advances batches, and never introduces a second inventory engine. */
import { timberOrigin } from "./milldrive.js";

const unit = x => Math.max(0, Math.min(1, x));

export const whole = n => Math.max(0, Math.floor(n || 0));

/* Sample one reserved workshop batch without mutating Realm or Trades state. */
export function batchClock(R, y) {
  const { id } = y.b, run = y.run;
  const stop = R?.stopped?.[id] ? "Production paused"
    : R?.fires?.shut?.(id) ? "Closed by fire"
    : R?.instant ? "Instant mode"
    : R?.trades && !(R.trades.pace(y) > 0) ? "Waiting for workers"
    : "";
  const progress = run?.T > 0 && Number.isFinite(run.t) ? unit(run.t / run.T) : 0;
  const product = Object.keys(run?.out || {})[0];
  const active = !!run && !stop && progress < 1;
  return { progress, product, active, stop };
}

/* Deterministic rising smoke or steam plume driven by a batch phase. */
export function emitPlume(vapour, x, y, z, phase, count, driftX = .14, rise = .36, r0 = .055, r1 = .095, alpha = .42, driftZ = .06, wobble = .028) {
  if (!vapour || count <= 0) return;
  for (let i = 0; i < count; i++) {
    const t = ((phase + i / count) % 1 + 1) % 1;
    vapour(
      x + driftX * t * t + wobble * Math.sin(i * 2.2),
      y + rise * t,
      z + driftZ * t,
      r0 + r1 * t,
      alpha * (1 - t)
    );
  }
}

/* Deterministic ballistic spark stream rising and arcing from a point. */
export function emitSparks(rig, kit, x, y, z, phase, count, spread = .09, rise = .22, fade = 1, gravity = .08, speed = 1) {
  if (!rig || count <= 0 || fade <= 0) return;
  for (let i = 0; i < count; i++) {
    const t = ((phase * speed + i / count) % 1 + 1) % 1;
    rig(
      kit,
      x + spread * Math.sin(i * 2.1) * t,
      y + rise * t - gravity * t * t,
      z + spread * .78 * Math.cos(i * 2.7) * t,
      0,
      fade * (1 - t)
    );
  }
}

/* Reserve a real assigned adult villager and return a yaw-transformed put helper. */
export function assignCrew(c, R, b, o, put, night, key, roleFilter, body = "man", coat = [.14, .09, .06], scale = .58, active = true) {
  const member = active && R?.people && night <= .9 && !R.stopped?.[b.id] && !R.fires?.shut?.(b.id)
    ? c.part(key, roleFilter)
    : null;
  if (!member) return null;
  const k = Math.cos(o.yaw), s = Math.sin(o.yaw);
  const fn = (u, v, a, act, phase, gear = null) => {
    if (!active || !R?.people || night > .9) return false;
    put(body, o.x + k * u + s * v, o.z + k * v - s * u, o.h + .026, o.yaw + a, act, phase, scale, coat, gear, 1, member);
    return true;
  };
  fn.member = member;
  return fn;
}

/* Subtract exact staged fixture quantities without mutating source goods. */
export function subtractStaged(goods, specs) {
  const out = { ...(goods || {}) };
  for (const sp of specs) {
    if (sp.subtract === false || !sp.key || !(sp.count > 0)) continue;
    const used = sp.count * (sp.unit || 1);
    if (used > 0) out[sp.key] = Math.max(0, (out[sp.key] || 0) - used);
  }
  return out;
}

/* Stage real workshop tray/output inventory onto local structural fixture slots via S.laid.heap. */
export function stageWorkshopStock(S, y, type, prefix, specs, extraStamp = "") {
  const b = y.b;
  if (b?.type !== type || S.sites?.hides?.(b.x, b.y)) return false;
  const o = timberOrigin(b, S.land);
  if (!o) return false;
  const [su, sv] = S.project(o.x, o.h, o.z), margin = 2 * S.cam.z + 70;
  if (su < -margin || sv < -margin || su > S.w + margin || sv > S.h + margin) return true;
  let total = 0;
  const counts = [];
  for (const sp of specs) {
    const n = whole(sp.count);
    total += n;
    counts.push(n);
  }
  if (!total) return true;
  const stamp = [o.x, o.h, o.z, o.yaw, extraStamp, ...counts].join("/");
  S.laid.heap(prefix + b.id, stamp, add => {
    const c = Math.cos(o.yaw), s = Math.sin(o.yaw);
    const place = (name, u, h, v, turn = 0, scale = 1, seed = .42) =>
      add(name, o.x + c * u + s * v, o.h + h, o.z + c * v - s * u, o.yaw + turn, seed, scale);
    for (let k = 0; k < specs.length; k++) {
      const n = counts[k];
      for (let i = 0; i < n; i++) specs[k].place(i, n, place);
    }
  });
  return true;
}
