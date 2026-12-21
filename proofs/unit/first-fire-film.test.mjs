/* The opt-in First Fire film (?splash=film). Real playback, timings and
   screenshots come from tools/review/first_fire_film.py in Chromium. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = file => readFileSync(file, 'utf8');
const src = read('city-atlas/first-fire/film.js');

function load({ search = '', stored = null, connection } = {}) {
  const storage = new Map(stored ? [['prometheus.atlas.splash', stored]] : []);
  const window = {};
  runInNewContext(src, {
    window, location: { search },
    navigator: connection ? { connection } : {},
    localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) },
    URLSearchParams,
  });
  return { film: window.FirstFireFilm, storage };
}

test('the film is opt-in, remembered per device, and ?splash=classic goes back', () => {
  assert.equal(load().film.chosen, false);
  const on = load({ search: '?splash=film' });
  assert.equal(on.film.chosen, true);
  assert.equal(on.storage.get('prometheus.atlas.splash'), 'film');
  assert.equal(load({ stored: 'film' }).film.chosen, true);
  const off = load({ search: '?splash=classic', stored: 'film' });
  assert.equal(off.film.chosen, false);
  assert.equal(off.storage.has('prometheus.atlas.splash'), false);
});

test('slow links and Data Saver keep the classic arrival', () => {
  assert.equal(load().film.usable(), true);
  assert.equal(load({ connection: { effectiveType: '4g' } }).film.usable(), true);
  assert.equal(load({ connection: { effectiveType: '3g' } }).film.usable(), false);
  assert.equal(load({ connection: { saveData: true, effectiveType: '4g' } }).film.usable(), false);
});

test('phones get the tall cut; wide screens fall back to it until a 16:9 cut exists', () => {
  const { film } = load();
  assert.equal(film.pick(384, 832), film.cuts.tall);
  assert.equal(film.pick(1440, 900), film.cuts.wide || film.cuts.tall);
});

test('the film files exist, stay within the phone budget, and are streamed, not cached', () => {
  const { film } = load();
  for (const f of [film.cuts.tall.av1, film.cuts.tall.h264, film.cuts.tall.poster]) {
    assert.ok(existsSync(f), f);
    assert.match(f, /^art\/intro\//);
  }
  // About 20 s of film: under 9 MB a file, poster under 250 KB.
  assert.ok(statSync(film.cuts.tall.av1).size < 9 * 2 ** 20);
  assert.ok(statSync(film.cuts.tall.h264).size < 9 * 2 ** 20);
  assert.ok(statSync(film.cuts.tall.poster).size < 250 * 2 ** 10);
  const sw = read('sw.js');
  assert.ok(sw.includes('./city-atlas/first-fire/film.js'));
  assert.ok(/\\\/art\\\/intro\\\/\[\^\/\]\+\\\.\(mp4\|webm\)\$/.test(sw), 'art/intro films bypass the service worker');
});

test('the page loads film.js before arrival.js, and the still path never builds a video', () => {
  const html = read('index.html');
  const a = html.indexOf('first-fire/film.js'), b = html.indexOf('first-fire/arrival.js');
  assert.ok(a > 0 && a < b);
  const arrival = read('city-atlas/first-fire/arrival.js');
  assert.match(arrival, /function filmWanted\(reduced=false\)[\s\S]*?!reduced && !motion\.matches/);
  assert.match(arrival, /muted = true; v\.defaultMuted = true; v\.playsInline = true/);
  assert.ok(!/https?:|fetch\(|sendBeacon/.test(src));
});
