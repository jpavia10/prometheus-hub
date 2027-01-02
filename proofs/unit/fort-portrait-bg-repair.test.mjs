import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const REPO_ROOT = process.cwd();
const DATA_DIR = path.join(REPO_ROOT, 'pillars', 'mythos', 'fort', 'data');
const AUTH_DOC = path.join(REPO_ROOT, 'docs', 'agents', 'handoffs', 'portrait-repair-worst50-20270101.md');

function parseAuthoritativeList() {
  const md = fs.readFileSync(AUTH_DOC, 'utf8');
  const section = md.split('## Repair set (50)')[1].split('## Original worst 50')[0];
  const entries = [];
  const rowRe = /^\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*(npc_\d+)\s*\|\s*(\w+)\s*\|\s*(batch-\d+)\s*\|\s*(\w+)\s*\|\s*([\d.]+)\s*\|\s*([^|]+?)\s*\|$/;
  for (const line of section.split('\n')) {
    const m = line.trim().match(rowRe);
    if (m) {
      entries.push({
        idx: Number(m[1]),
        rank: Number(m[2]),
        npc: m[3],
        stage: m[4],
        batch: m[5],
        people: m[6],
        score: Number(m[7]),
        path: m[8].trim(),
      });
    }
  }
  assert.equal(entries.length, 50, `Expected 50 entries in authoritative doc, found ${entries.length}`);
  return entries;
}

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

test('Fort Portrait BG Repair: exact 50/50 match against authoritative worst-50 list, 512x512 WebP <= 45KB, exact SHA-256 & manifest totals', () => {
  const auth = parseAuthoritativeList();
  const expectedSet = new Set(auth.map((e) => `${e.batch}:${e.npc}:${e.stage}`));
  const authByKey = new Map(auth.map((e) => [`${e.batch}:${e.npc}:${e.stage}`, e]));

  const libraryIndex = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'npc-library-index.json'), 'utf8'));
  const foundSet = new Set();
  let totalRepairedBytes = 0;

  for (const batchNum of ['001', '002', '003', '004', '005', '006', '007']) {
    const batchId = `batch-${batchNum}`;
    const manifestPath = path.join(DATA_DIR, `npc-${batchId}-manifest.json`);
    if (!fs.existsSync(manifestPath)) continue;
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    let computedBatchBytes = 0;
    for (const identity of manifest.identities) {
      for (const stage of Object.keys(identity.stages)) {
        const entry = identity.stages[stage];
        const meta = entry.assetMeta;
        assert.ok(meta, `Missing assetMeta for ${identity.id} ${stage}`);
        computedBatchBytes += meta.fileSizeBytes;

        const key = `${batchId}:${identity.id}:${stage}`;
        if (!meta.backgroundRepair) {
          assert.equal(expectedSet.has(key), false, `Authoritative slot missing backgroundRepair metadata: ${key}`);
          continue;
        }

        assert.equal(expectedSet.has(key), true, `Unexpected non-authoritative slot repaired: ${key}`);
        foundSet.add(key);

        const authItem = authByKey.get(key);
        assert.notEqual(identity.peopleGroup, 'aetherborn', `Excluded aetherborn slot touched: ${key}`);
        assert.equal(meta.backgroundRepair.pass, 'authoritative-worst50-bg-only');
        assert.equal(meta.backgroundRepair.listRank, authItem.rank);
        assert.equal(meta.backgroundRepair.listIndex, authItem.idx);
        assert.notEqual(meta.sha256, meta.backgroundRepair.previousSha256, `Unchanged SHA-256 for ${key}`);

        const b64Path = path.join(REPO_ROOT, authItem.path);
        assert.ok(fs.existsSync(b64Path), `Missing .webp.b64 on disk: ${authItem.path}`);
        const rawB64 = fs.readFileSync(b64Path, 'utf8').trim();
        assert.equal(rawB64.includes('\n'), false, `Expected single-line base64: ${authItem.path}`);

        const webpBuf = Buffer.from(rawB64, 'base64');
        assert.equal(webpBuf.length, meta.fileSizeBytes, `Byte size mismatch for ${key}`);
        assert.ok(webpBuf.length <= 45000, `WebP exceeds 45,000 B budget: ${key} = ${webpBuf.length} B`);

        const sha256 = crypto.createHash('sha256').update(webpBuf).digest('hex');
        assert.equal(sha256, meta.sha256, `SHA-256 mismatch for ${key}`);

        const { width, height } = parseWebpDimensions(webpBuf);
        assert.equal(width, 512, `Expected width 512 for ${key}`);
        assert.equal(height, 512, `Expected height 512 for ${key}`);

        totalRepairedBytes += webpBuf.length;
      }
    }

    assert.equal(manifest.totalRenderedBytes, computedBatchBytes, `Manifest totalRenderedBytes mismatch for ${batchId}`);
    const indexEntry = libraryIndex.batches.find((b) => b.batchId === batchId);
    assert.ok(indexEntry, `Missing ${batchId} in npc-library-index.json`);
    assert.equal(indexEntry.totalRenderedBytes, computedBatchBytes, `Index totalRenderedBytes mismatch for ${batchId}`);
  }

  assert.equal(foundSet.size, 50, `Expected exactly 50 authoritative repaired slots, found ${foundSet.size}`);
  for (const key of expectedSet) {
    assert.equal(foundSet.has(key), true, `Missing authoritative slot: ${key}`);
  }
  const avgBytes = totalRepairedBytes / foundSet.size;
  assert.ok(avgBytes >= 30000 && avgBytes <= 41000, `Expected avg ~35-38KB, got ${avgBytes.toFixed(1)} B`);
});
