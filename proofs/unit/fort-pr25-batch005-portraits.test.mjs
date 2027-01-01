/* PR #25 — Batch 005 (40x5 = 200) Borderless Square-Crop WebP Portrait Asset & Disk Integrity Tests */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";

import {
  PORTRAIT_BUDGET,
  NPC_STAGE_IDS,
  NpcIdentityRegistry,
} from "../../pillars/mythos/fort/js/npc-identity.js";

const REPO_ROOT = new URL("../../", import.meta.url);
const batch005 = JSON.parse(readFileSync(new URL("pillars/mythos/fort/data/npc-batch-005-manifest.json", REPO_ROOT), "utf8"));

function parseWebpDimensions(buf) {
  assert.equal(buf.subarray(0, 4).toString("ascii"), "RIFF", "Missing RIFF header");
  assert.equal(buf.subarray(8, 12).toString("ascii"), "WEBP", "Missing WEBP signature");
  const chunk = buf.subarray(12, 16).toString("ascii");
  if (chunk === "VP8 ") {
    const width = buf.readUInt16LE(26) & 0x3fff;
    const height = buf.readUInt16LE(28) & 0x3fff;
    return { width, height, chunk };
  }
  if (chunk === "VP8L") {
    const bits = buf.readUInt32LE(21);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    return { width, height, chunk };
  }
  if (chunk === "VP8X") {
    const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    return { width, height, chunk };
  }
  throw new Error(`Unsupported WebP chunk type: ${chunk}`);
}

test("PR25 Batch 005: all 200 borderless 512x512 WebP portraits exist on disk with exact byte size <= 45KB, ~35KB avg, exact SHA-256, cropBox, unique traits, and QA pass", () => {
  assert.equal(batch005.batchIdentityCount, 40);
  assert.equal(batch005.renderedSlots, 200);
  assert.equal(batch005.qaPassedSlots, 200);

  const reg = new NpcIdentityRegistry(batch005);
  const audit = reg.audit();
  assert.equal(audit.ok, true, `Batch 005 audit errors: ${JSON.stringify(audit.errors.slice(0, 5))}`);

  let verifiedCount = 0;
  let totalBytes = 0;
  for (const npc of batch005.identities) {
    /* Verify zero duplicate distinctiveTraits per identity (Sebastian guard) */
    const traits = (npc.distinctiveTraits || []).map((t) => String(t).trim().toLowerCase());
    assert.equal(new Set(traits).size, traits.length, `Duplicate distinctiveTraits on ${npc.id}`);

    for (const stage of NPC_STAGE_IDS) {
      const slot = npc.stages[stage];
      assert.equal(slot.framingRule, "borderless_square_crop");
      assert.equal(slot.renderStatus, "rendered");

      const meta = slot.assetMeta;
      assert.equal(meta.format, "webp");
      assert.equal(meta.widthPx, 512);
      assert.equal(meta.heightPx, 512);
      assert.equal(meta.qaStatus, "passed");
      assert.ok(Array.isArray(meta.cropBox) && meta.cropBox.length === 4);
      assert.equal(meta.cropBox[2], meta.cropBox[3], `Non-square cropBox on ${npc.id}_${stage}`);

      // Portraits ship as base64 text (.webp.b64): GitHub connector push is UTF-8 only.
      const fileUrl = new URL(slot.assetPath + ".b64", REPO_ROOT);
      const buf = Buffer.from(readFileSync(fileUrl, "utf8").trim(), "base64");
      const st = { size: buf.length };
      assert.equal(st.size, meta.fileSizeBytes, `Byte size mismatch on ${slot.assetPath}`);
      assert.ok(st.size > 0 && st.size <= PORTRAIT_BUDGET.targetMaxBytesPerPortrait, `Budget exceeded on ${slot.assetPath}: ${st.size}`);

      const dims = parseWebpDimensions(buf);
      assert.equal(dims.width, 512, `Actual WebP width != 512 on ${slot.assetPath}`);
      assert.equal(dims.height, 512, `Actual WebP height != 512 on ${slot.assetPath}`);

      const actualSha = createHash("sha256").update(buf).digest("hex");
      assert.equal(actualSha, meta.sha256, `SHA-256 mismatch on ${slot.assetPath}`);

      totalBytes += st.size;
      verifiedCount++;
    }
  }
  assert.equal(verifiedCount, 200);
  assert.equal(totalBytes, batch005.totalRenderedBytes);
  assert.ok(totalBytes / 200 <= 36500, `Average WebP size drifted too high: ${(totalBytes / 200).toFixed(1)} B`);
});
