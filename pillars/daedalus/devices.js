/* Daedalus · the device ledger (V4.2). Pure: no DOM, no storage. window.DAEDALUS_DEVICES in the page; require() in Node.
   A device is a thing in the house with a name and what identifies it (make, model, serial, where it lives, when it was bought,
   warranty). A service event belongs to one device: a date, what was done (set up, updated, repaired, battery, reset, warranty
   claim, checked, retired, a note), by whom, a version for updates. History is the device's events, newest first, with what
   they add up to: the version it runs, the last service, its age and warranty. A retired device keeps its history and can come
   back. Nothing here is a credential: text that looks like a password, PIN, key or token is refused, everywhere. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.DAEDALUS_DEVICES = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const KINDS = ["phone", "tablet", "laptop", "desktop", "router", "printer", "camera", "tv", "speaker", "watch", "console", "appliance", "other"];
  const TYPES = { setup: "Set up", update: "Updated", repair: "Repaired", battery: "Battery", reset: "Reset", warranty: "Warranty claim", check: "Checked", retired: "Retired", note: "Note" };
  const LIMIT = { name: 80, field: 120, notes: 1200, what: 200, note: 1200, devices: 500, events: 5000 };
  const ctrl = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
  const clean = (v, n) => String(v == null ? "" : v).replace(ctrl, "").trim().slice(0, n);
  const isoDay = (v) => { const s = clean(v, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T00:00:00Z")) ? s : ""; };
  /* secrets(text) -> why this looks like a credential ([] when it doesn't) */
  function secrets(text) {
    const t = String(text || ""), why = [];
    if (/\b(pass(word|wd|code|phrase)?|pwd|pin|psk|wpa2?|api[ _-]?key|secret|token|private[ _-]?key|recovery[ _-]?(code|key)|2fa|otp)\b\s*[:=#-]?\s*\S{3,}/i.test(t)) why.push("it names a password, PIN, key or token");
    if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(t)) why.push("it holds a private key");
    /* a long unbroken run of letters and digits (a UUID or MAC, broken by hyphens or colons, is not one) */
    if (/(?=[A-Za-z0-9+/_]{28,})(?=[A-Za-z0-9+/_]*\d)(?=[A-Za-z0-9+/_]*[A-Za-z])[A-Za-z0-9+/_]{28,}={0,2}/.test(t)) why.push("it holds a long token");
    if (/\b(sk|pk|ghp|gho|xox[abp]|AKIA)[-_][A-Za-z0-9]{12,}/.test(t)) why.push("it holds an access key");
    return why;
  }
  const refuse = (fields) => { for (const [label, v] of fields) { const w = secrets(v); if (w.length) return `${label}: ${w[0]}. Daedalus never keeps credentials; keep them in your password manager.`; } return null; };
  /* device(input) -> { device } or { error } */
  function device(o, id, at) {
    const d = { id: id || o.id || "d-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: clean(o.name, LIMIT.name), kind: KINDS.includes(o.kind) ? o.kind : "other",
      make: clean(o.make, LIMIT.field), model: clean(o.model, LIMIT.field), serial: clean(o.serial, LIMIT.field), room: clean(o.room, LIMIT.field),
      bought: isoDay(o.bought), warranty: isoDay(o.warranty), notes: clean(o.notes, LIMIT.notes), at: o.at || at || new Date().toISOString() };
    if (o.retired) d.retired = isoDay(o.retired) || String(o.retired).slice(0, 10);
    if (!d.name) return { error: "Give the device a name." };
    const bad = refuse([["Name", d.name], ["Make", d.make], ["Model", d.model], ["Serial", d.serial], ["Where it is", d.room], ["Notes", d.notes]]);
    if (bad) return { error: bad };
    if (d.bought && d.warranty && d.warranty < d.bought) return { error: "The warranty can't end before the device was bought." };
    return { device: d };
  }
  /* event(input) -> { event } or { error } */
  function event(o, id) {
    const e = { id: id || o.id || "e-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), device: clean(o.device, 64), date: isoDay(o.date), type: TYPES[o.type] ? o.type : "",
      what: clean(o.what, LIMIT.what), by: clean(o.by, LIMIT.field), version: clean(o.version, 40), note: clean(o.note, LIMIT.note), at: o.at || new Date().toISOString() };
    if (!e.device) return { error: "Choose the device this belongs to." };
    if (!e.date) return { error: "Give the date it happened." };
    if (!e.type) return { error: "Say what kind of service it was." };
    if (!e.what) e.what = TYPES[e.type];
    if (e.type === "update" && !e.version) return { error: "An update needs the version it moved to." };
    const bad = refuse([["What was done", e.what], ["By", e.by], ["Version", e.version], ["Note", e.note]]);
    if (bad) return { error: bad };
    return { event: e };
  }
  const months = (a, b) => { const x = new Date(a + "T00:00:00Z"), y = new Date(b + "T00:00:00Z"); return (y.getUTCFullYear() - x.getUTCFullYear()) * 12 + (y.getUTCMonth() - x.getUTCMonth()) - (y.getUTCDate() < x.getUTCDate() ? 1 : 0); };
  /* history(device, events, today) -> { events (newest first), version, lastService, age, warranty } */
  function history(d, events, today) {
    const ev = events.filter((e) => e.device === d.id).sort((a, b) => b.date.localeCompare(a.date) || String(b.at).localeCompare(String(a.at)));
    const up = ev.find((e) => e.type === "update" && e.version), svc = ev.find((e) => e.type !== "note" && e.type !== "retired");   /* retiring is not a service */
    const day = today || new Date().toISOString().slice(0, 10);
    const m = d.bought ? Math.max(0, months(d.bought, day)) : null;
    const age = m == null ? null : m < 12 ? `${m} month${m === 1 ? "" : "s"}` : `${Math.floor(m / 12)} year${Math.floor(m / 12) === 1 ? "" : "s"}${m % 12 ? `, ${m % 12} month${m % 12 === 1 ? "" : "s"}` : ""}`;
    const warranty = !d.warranty ? null : d.warranty >= day ? { state: "in", until: d.warranty } : { state: "out", since: d.warranty };
    return { events: ev, version: up ? up.version : null, lastService: svc || null, age, warranty };
  }
  /* find(devices, query) -> devices whose name, make, model, serial or place match every word (retired ones too) */
  function find(devices, q) {
    const words = clean(q, 120).toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return devices.slice();
    return devices.filter((d) => { const hay = [d.name, d.make, d.model, d.serial, d.room, d.kind].join(" ").toLowerCase(), compact = hay.replace(/[\s:-]/g, ""); return words.every((w) => hay.includes(w) || compact.includes(w.replace(/[\s:-]/g, ""))); });
  }
  const retire = (d, day) => ({ ...d, retired: isoDay(day) || new Date().toISOString().slice(0, 10) });
  const restore = (d) => { const o = { ...d }; delete o.retired; return o; };
  function envelope(devices, events) { return { schema: "daedalus-ledger/1", exported: new Date().toISOString(), devices: devices.map((d) => ({ ...d })), events: events.map((e) => ({ ...e })) }; }
  /* plan(here, file) -> { addDevices, addEvents } by id; nothing here is replaced; a damaged or secret-carrying file is refused whole */
  function plan(here, file) {
    if (!file || file.schema !== "daedalus-ledger/1" || !Array.isArray(file.devices) || !Array.isArray(file.events)) return { error: "That isn't a Daedalus ledger file." };
    const ds = file.devices.map((d) => device(d, d.id)), es = file.events.map((e) => event(e, e.id));
    const bad = ds.concat(es).find((r) => r.error);
    if (bad) return { error: `Something in that file can't be kept (${bad.error}), so nothing was imported.` };
    const ids = new Set(ds.map((r) => r.device.id));
    if (!es.every((r) => ids.has(r.event.device) || here.devices.some((d) => d.id === r.event.device))) return { error: "An event in that file belongs to a device it doesn't have, so nothing was imported." };
    const haveD = new Set(here.devices.map((d) => d.id)), haveE = new Set(here.events.map((e) => e.id));
    return { addDevices: ds.map((r) => r.device).filter((d) => !haveD.has(d.id)), addEvents: es.map((r) => r.event).filter((e) => !haveE.has(e.id)) };
  }
  return Object.freeze({ KINDS, TYPES, LIMIT, secrets, device, event, history, find, retire, restore, envelope, plan, clean });
});
