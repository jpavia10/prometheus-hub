import test from "node:test"; import assert from "node:assert"; import fs from "node:fs";
const css=fs.readFileSync(new URL("../../pillars/mythos/fort/fort.css",import.meta.url),"utf8");
const main=fs.readFileSync(new URL("../../pillars/mythos/fort/js/main.js",import.meta.url),"utf8");
test("bulk confirm card layer above tray",()=>{ assert.match(css,/#card:has\(\[data-sure\]\)\{z-index:8\}/); assert.match(css,/#tray,#card[^{]*\{z-index:3\}/); });
test("paint and ring share data-sure confirm",()=>{ assert.match(main,/confirmBulkBuild/); assert.match(main,/"data-sure": "1"/); assert.match(main,/layShape[\s\S]*confirmBulkBuild/); });
