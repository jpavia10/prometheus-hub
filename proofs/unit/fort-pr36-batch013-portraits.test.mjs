/* PR #36 — Batch 013 FINAL (20x5 = 100, npc_0481-npc_0500) Borderless Square-Crop WebP Portrait Asset & Disk Integrity Tests */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

import {
  PORTRAIT_BUDGET,
  NPC_STAGE_IDS,
  NpcIdentityRegistry,
} from "../../pillars/mythos/fort/js/npc-identity.js";

const REPO_ROOT = new URL("../../", import.meta.url);
const batch013 = JSON.parse(readFileSync(new URL("pillars/mythos/fort/data/npc-batch-013-manifest.json", REPO_ROOT), "utf8"));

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

test("PR36 Batch 013 FINAL: all 100 borderless 512x512 WebP portraits (npc_0481-npc_0500) exist on disk with exact byte size <= 45KB, <=36.5KB avg, unique SHA-256, square cropBox, unique traits, and QA pass", () => {
  assert.equal(batch013.batchIdentityCount, 20);
  assert.equal(batch013.renderedSlots, 100);
  assert.equal(batch013.qaPassedSlots, 100);
  assert.equal(batch013.identities[0].id, "npc_0481");
  assert.equal(batch013.identities[batch013.identities.length - 1].id, "npc_0500");

  const reg = new NpcIdentityRegistry(batch013);
  const audit = reg.audit();
  assert.equal(audit.ok, true, `Batch 013 audit errors: ${JSON.stringify(audit.errors.slice(0, 5))}`);

  let verifiedCount = 0;
  let totalBytes = 0;
  const seenShas = new Set();

  for (const npc of batch013.identities) {
    /* Verify zero duplicate distinctiveTraits per identity */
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
      assert.equal(seenShas.has(actualSha), false, `Duplicate SHA-256 on ${slot.assetPath}`);
      seenShas.add(actualSha);

      totalBytes += st.size;
      verifiedCount++;
    }
  }
  assert.equal(verifiedCount, 100);
  assert.equal(totalBytes, batch013.totalRenderedBytes);
  assert.ok(totalBytes / 100 <= 36500, `Average WebP size drifted too high: ${(totalBytes / 100).toFixed(1)} B`);
});
