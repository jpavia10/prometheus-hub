// Daedalus · Workshop (V4.2): the ledger behind "inspect a device, associate a service event and recover its history without credentials".
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const D = createRequire(import.meta.url)("../../pillars/daedalus/devices.js");
const router = () => D.device({ id: "d1", name: "Hall router", kind: "router", make: "Netgear", model: "RAX40", serial: "4NX-2231-77", room: "Hall", bought: "2022-03-14", warranty: "2025-03-14" }).device;

test("credentials are refused wherever they appear; serials, UUIDs and MAC addresses are not credentials", () => {
  for (const t of ["wifi password: hunter22", "PIN 4821", "admin pass = abc123", "api key sk-abcdefghijklmnop", "recovery code 1234-5678", "-----BEGIN OPENSSH PRIVATE KEY-----", "token Zm9vYmFyYmF6cXV4MTIzNDU2Nzg5MGFiY2RlZg=="]) assert.ok(D.secrets(t).length, t);
  for (const t of ["Router in the hall, model AX3000", "serial C02XK1ABJG5H", "id 550e8400-e29b-41d4-a716-446655440000", "MAC a4:83:e7:12:9f:00", "Replaced the battery", "Pinned to the wall"]) assert.deepEqual(D.secrets(t), [], t);
  assert.match(D.device({ name: "Printer", notes: "wifi password: hunter22" }).error, /Notes: .*never keeps credentials/);
  assert.match(D.event({ device: "d1", date: "2024-01-01", type: "note", note: "admin pass = abc123" }).error, /Note: /);
});

test("a device needs a name and a sensible warranty; unknown kinds become other", () => {
  assert.match(D.device({ name: "" }).error, /name/);
  assert.match(D.device({ name: "x", bought: "2024-05-01", warranty: "2023-01-01" }).error, /warranty/);
  assert.equal(D.device({ name: "x", kind: "toaster-robot" }).device.kind, "other");
  assert.equal(D.device({ name: "x", bought: "14/03/2022" }).device.bought, "");
});

test("a service belongs to a device and a date; an update needs its version", () => {
  assert.match(D.event({ date: "2024-01-01", type: "repair" }).error, /device/);
  assert.match(D.event({ device: "d1", type: "repair" }).error, /date/);
  assert.match(D.event({ device: "d1", date: "2024-01-01", type: "magic" }).error, /kind/);
  assert.match(D.event({ device: "d1", date: "2024-01-01", type: "update" }).error, /version/);
  assert.equal(D.event({ device: "d1", date: "2024-01-01", type: "battery" }).event.what, "Battery");
});

test("history adds up: newest first, the version it runs, the last service, age and warranty", () => {
  const d = router(), ev = [
    D.event({ id: "e1", device: "d1", date: "2023-01-02", type: "update", version: "1.0.9" }).event,
    D.event({ id: "e2", device: "d1", date: "2024-06-30", type: "repair", what: "New power brick", by: "Shop" }).event,
    D.event({ id: "e3", device: "d1", date: "2025-02-01", type: "update", version: "1.1.4" }).event,
    D.event({ id: "e4", device: "d1", date: "2025-09-09", type: "note", what: "Moved to the hall" }).event,
    D.event({ id: "x", device: "other", date: "2025-12-01", type: "repair", what: "Not this one" }).event,
  ];
  const H = D.history(d, ev, "2026-12-17");
  assert.deepEqual(H.events.map((e) => e.id), ["e4", "e3", "e2", "e1"]);
  assert.equal(H.version, "1.1.4");
  assert.equal(H.lastService.id, "e3");          // a note is not a service
  const r = D.event({ id: "e5", device: "d1", date: "2026-12-01", type: "retired" }).event;
  assert.equal(D.history(d, ev.concat(r), "2026-12-17").lastService.id, "e3");   // nor is retiring
  assert.equal(H.age, "4 years, 9 months");
  assert.deepEqual(H.warranty, { state: "out", since: "2025-03-14" });
  assert.deepEqual(D.history({ ...d, warranty: "2027-01-01" }, [], "2026-12-17").warranty, { state: "in", until: "2027-01-01" });
});

test("a retired device is still found by part of its serial and keeps its history; it can come back", () => {
  const d = D.retire(router(), "2026-12-01"), other = D.device({ id: "d2", name: "Study printer", make: "Brother" }).device;
  assert.equal(d.retired, "2026-12-01");
  assert.deepEqual(D.find([d, other], "4nx223177").map((x) => x.id), ["d1"]);
  assert.deepEqual(D.find([d, other], "netgear hall").map((x) => x.id), ["d1"]);
  assert.deepEqual(D.find([d, other], "brother").map((x) => x.id), ["d2"]);
  assert.ok(!("retired" in D.restore(d)));
});

test("import adds by id, never replaces, and refuses a file carrying a credential or an orphan event", () => {
  const d = router(), e = D.event({ id: "e1", device: "d1", date: "2024-01-01", type: "check" }).event;
  const env = D.envelope([d], [e]);
  assert.deepEqual(D.plan({ devices: [], events: [] }, env).addDevices.map((x) => x.id), ["d1"]);
  assert.deepEqual(D.plan({ devices: [d], events: [e] }, env), { addDevices: [], addEvents: [] });
  assert.match(D.plan({ devices: [], events: [] }, { ...env, devices: [{ ...d, notes: "PIN 4821" }] }).error, /can't be kept/);
  assert.match(D.plan({ devices: [], events: [] }, { ...env, devices: [] }).error, /doesn't have/);
  assert.match(D.plan({ devices: [], events: [] }, { schema: "x" }).error, /isn't/);
});
