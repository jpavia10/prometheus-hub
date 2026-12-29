// Records (22 Dec 2026): renewing a paper, templates filed for their next date, the passport panel, and the archive room.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../../pillars/records/calc.js";

const R = globalThis.RECORDS;
const app = readFileSync(new URL("../../pillars/records/app.js", import.meta.url), "utf8");
const room = readFileSync(new URL("../../pillars/records/room.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../../pillars/records/index.html", import.meta.url), "utf8");

test("a renewed paper takes its new due date, keeps the old one in its history, and stops being overdue", () => {
  const rows = [{ id: "reg", title: "Registration", category: "vehicle", due: "2026-06-30", revision: 1 }, { id: "x", title: "Other", due: "2027-01-01" }];
  assert.equal(R.classify(rows[0], "2026-12-22").flag, "overdue");
  const next = R.nextDue(rows[0].due, "2026-12-22");
  assert.equal(next, "2027-06-30");
  const out = R.renew(rows, rows[0], next, "2026-12-22");
  assert.equal(out[0].due, "2027-06-30");
  assert.deepEqual(out[0].renewals, [{ was: "2026-06-30", now: "2027-06-30", at: "2026-12-22" }]);
  assert.equal(out[0].revision, 2);
  assert.equal(R.classify(out[0], "2026-12-22").flag, "ok");
  assert.deepEqual(out[1], rows[1], "other papers untouched");
  assert.throws(() => R.renew(rows, rows[0], "2026-06-30"), /already on file/);
  assert.throws(() => R.renew(rows, rows[0], "next year"), /new due date/);
  assert.throws(() => R.renew(rows, { ...rows[0], title: "changed" }, "2027-06-30"), /changed/);
});

test("a year on from a long-past date is suggested from today instead", () => {
  assert.equal(R.nextDue("2023-03-01", "2026-12-22"), "2027-12-22");
  assert.equal(R.nextDue("", "2026-12-22"), "");
});

test("the page offers Renewed on a dated paper and saves through renew()", () => {
  assert.match(app, /"Renewed"/);
  assert.match(app, /RECORDS\.renew\(durableDocs\(\),d,input\.value,t\)/);
});

test("a deadline template that has passed this year is filed for its next date", () => {
  const src = app.match(/const nextOf = \(iso, today\) => \{[^\n]*\};/)[0];
  const nextOf = new Function(src + "; return nextOf;")();
  assert.equal(nextOf("2026-04-15", "2026-12-22"), "2027-04-15");
  assert.equal(nextOf("2026-12-10", "2026-12-22"), "2027-12-10");
  assert.equal(nextOf("2027-08-01", "2026-12-22"), "2027-08-01");
});

test("the passport panel reads the due date the form files", () => {
  assert.match(app, /\(d\.expires \|\| d\.due\)/);
  assert.doesNotMatch(app, /Schengen\/Asia boarding/);
});

test("the archive room reads the page's own papers and is wired as a place", () => {
  assert.match(room, /A\.data\(\)/);
  assert.match(room, /R\.classify\(d, t\)/);
  assert.match(html, /data-place\b/);
  assert.ok(html.indexOf("kit/place.js") < html.indexOf('src="room.js"') && html.indexOf('src="room.js"') < html.indexOf('src="stage.js"'));
});

test("renew rejects nonexistent calendar dates and nextDue/shredStatus clamp leap days without overflow", () => {
  const rows = [{ id: "reg", title: "Registration", category: "vehicle", due: "2026-06-30", revision: 1 }];
  for (const bad of ["2026-02-30", "2026-04-31", "2026-13-01"]) {
    assert.throws(() => R.renew(rows, rows[0], bad, "2026-12-28"), /new due date/);
  }
  assert.equal(R.nextDue("2024-02-29", "2024-12-22"), "2025-02-28");
  assert.equal(R.nextDue("2026-02-30", "2026-12-28"), "");
  const prevRules = globalThis.RECORDS_RETENTION;
  globalThis.RECORDS_RETENTION = [{ document: "Federal tax return W2", keep_years: 3, starts_from: "filing date" }];
  try {
    const leap = R.shredStatus({ title: "Federal tax return W2", date: "2024-02-29" }, "2027-02-28");
    assert.equal(leap.canShred, false);
    assert.match(leap.keepUntilLabel, /2027-02-28/);
    const badDate = R.shredStatus({ title: "Federal tax return W2", date: "2024-02-30" }, "2027-02-28");
    assert.equal(badDate.canShred, false);
    assert.match(badDate.keepUntilLabel, /no date filed/);
  } finally {
    globalThis.RECORDS_RETENTION = prevRules;
  }
});
