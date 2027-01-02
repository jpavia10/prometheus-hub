import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const REPO_ROOT = process.cwd();
const DATA_DIR = path.join(REPO_ROOT, 'pillars', 'mythos', 'fort', 'data');

function parseWebpDimensions(buf) {
  assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', 'Expected RIFF header');
  assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP', 'Expected WEBP header');
  const chunk = buf.subarray(12, 16).toString('ascii');
  if (chunk === 'VP8 ') {
    assert.equal(buf[23], 0x9d);
    assert.equal(buf[24], 0x01);
    assert.equal(buf[25], 0x2a);
    return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === 'VP8L') {
    const bits = buf.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === 'VP8X') {
    return {
      width: 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16)),
      height: 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16)),
    };
  }
  throw new Error(`Unsupported WebP chunk: ${chunk}`);
}

test('PR31 Batch 011: all 200 borderless 512x512 WebP (.webp.b64) portraits exist on disk with exact byte size <= 45KB, exact SHA-256, cropBox, and QA pass', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'npc-batch-011-manifest.json'), 'utf8'));
  const libraryIndex = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'npc-library-index.json'), 'utf8'));

  assert.equal(manifest.batchId, 'batch-011');
  assert.equal(manifest.identities.length, 40);
  assert.equal(manifest.renderedSlots, 200);
  assert.equal(manifest.qaPassedSlots, 200);

  const stages = ['child', 'teenager', 'young_adult', 'adult', 'old_age'];
  let totalBytes = 0;
  let count = 0;

  for (const ident of manifest.identities) {
    for (const stage of stages) {
      const entry = ident.stages[stage];
      assert.equal(entry.renderStatus, 'rendered');
      assert.equal(entry.framingRule, 'borderless_square_crop');
      const meta = entry.assetMeta;
      assert.equal(meta.widthPx, 512);
      assert.equal(meta.heightPx, 512);
      assert.equal(meta.format, 'webp');
      assert.equal(meta.qaStatus, 'passed');
      assert.ok(Array.isArray(meta.cropBox) && meta.cropBox.length === 4);

      const b64Path = path.join(REPO_ROOT, `${entry.assetPath}.b64`);
      assert.ok(fs.existsSync(b64Path), `Missing .webp.b64: ${entry.assetPath}.b64`);
      const rawB64 = fs.readFileSync(b64Path, 'utf8').trim();
      assert.equal(rawB64.includes('\n'), false);

      const webpBuf = Buffer.from(rawB64, 'base64');
      assert.equal(webpBuf.length, meta.fileSizeBytes);
      assert.ok(webpBuf.length <= 45000, `Exceeds 45KB: ${ident.id}_${stage} = ${webpBuf.length}`);

      const sha256 = crypto.createHash('sha256').update(webpBuf).digest('hex');
      assert.equal(sha256, meta.sha256);

      const { width, height } = parseWebpDimensions(webpBuf);
      assert.equal(width, 512);
      assert.equal(height, 512);

      totalBytes += webpBuf.length;
      count += 1;
    }
  }

  assert.equal(count, 200);
  assert.equal(manifest.totalRenderedBytes, totalBytes);

  const indexEntry = libraryIndex.batches.find((b) => b.batchId === 'batch-011');
  assert.ok(indexEntry);
  assert.equal(indexEntry.renderedSlots, 200);
  assert.equal(indexEntry.qaPassedSlots, 200);
  assert.equal(indexEntry.totalRenderedBytes, totalBytes);
  assert.equal(indexEntry.status, 'rendered_qa_passed');
});
