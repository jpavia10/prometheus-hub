// Offline extraction from the Hub's existing device backup. No browser storage or network.
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { previewRestore } from '../../deck/core/reach.js';

export async function recover(file, directory) {
  previewRestore(file);
  if (file.integrity != null && !/^fnv2:[0-9a-f]{16}$/.test(file.integrity))
    throw new Error('Unrecognized backup checksum.');
  const slot = 'prometheus-argus/photos';
  const snapshots = [file.idb?.[slot]];
  for (const key of ['prometheus.argus.idbSnapshot', 'prometheus.argus.idbMeta']) {
    if (file.keys[key] != null) snapshots.push(JSON.parse(file.keys[key]));
  }
  const rows = snapshots.find(value => value != null) ?? [];
  if (!Array.isArray(rows)) throw new Error('Invalid photo list.');
  if (file.idbCount != null && file.idbCount !== rows.length) throw new Error('Photo count mismatch.');
  const report = { checksum: file.integrity ? 'matched' : 'absent', photoStatus: file.photoStatus || 'unrecorded', recovered: 0, incomplete: 0, photos: [] };
  if (directory) await mkdir(directory, { mode: 0o700 }); // Exclusive: never replace an earlier recovery.
  try {
    for (const [index, row] of rows.entries()) {
      const { blobDataUrl, ...metadata } = row ?? {};
      const match = typeof blobDataUrl === 'string' && /^data:([\w.+/-]*);base64,([A-Za-z0-9+/]+=*)$/.exec(blobDataUrl);
      const bytes = match && Buffer.from(match[2], 'base64');
      if (!bytes?.length || bytes.toString('base64') !== match[2]) {
        report.incomplete++;
        report.photos.push({ metadata, status: 'missing or malformed image bytes' });
        continue;
      }
      const ext = new Map([['image/jpeg','jpg'],['image/webp','webp'],['image/png','png']]).get(match[1]) || 'bin';
      const name = String(index + 1).padStart(6, '0') + '.' + ext;
      if (directory) await writeFile(join(directory, name), bytes, { flag: 'wx', mode: 0o600 });
      report.recovered++;
      report.photos.push({ metadata, name, mime: match[1], bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
    }
    if (directory) await writeFile(join(directory, 'inventory.json'), JSON.stringify(report, null, 2), { mode: 0o600 });
    return report;
  } catch (error) {
    if (directory) await rm(directory, { recursive: true, force: true });
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (![3,4].includes(process.argv.length)) throw new Error('Usage: node tools/recovery/photos.mjs backup.json [new-output-directory]');
    const result = await recover(JSON.parse(await readFile(process.argv[2], 'utf8')), process.argv[3]);
    console.log(JSON.stringify({ checksum: result.checksum, photoStatus: result.photoStatus, readable: result.recovered, incomplete: result.incomplete }));
    if (result.incomplete) process.exitCode = 2;
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
