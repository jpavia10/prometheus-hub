/* The First Fire · film. An opt-in generated film in place of the painted
   arrival (Joseph, 20 Dec 2026: "something I could either sit through, get a
   ridiculous amount of dopamine, say 15 to 20 seconds ... There's just a skip
   option anyway"). Inspired by a light-burst reel he liked, not a copy of it.

   Try it: open the Hub with ?splash=film once. The choice is remembered on
   that device, so every fresh open plays the film. ?splash=classic goes back.
   arrival.js keeps every existing rule: skip, Escape, back/forward, reduced
   motion and Data Saver (both get the classic still), no replay from inside
   the app. Slow connections (2G/3G) get the classic arrival.

   Files live in art/intro/, which the service worker never caches (the browser
   streams them with range requests). Build them with
   tools/media/first-fire-film.sh. `placeholder` is true until the real
   generated film replaces the test clip. */
(() => {
  'use strict';
  const key = 'prometheus.atlas.splash';
  const ask = new URLSearchParams(location.search).get('splash');
  try {
    if (ask === 'film' || ask === 'video') localStorage.setItem(key, 'film');
    else if (ask === 'classic') localStorage.removeItem(key);
  } catch {}
  let chosen = ask === 'film' || ask === 'video';
  if (!chosen && ask !== 'classic') { try { chosen = localStorage.getItem(key) === 'film'; } catch {} }
  const base = 'art/intro/first-fire-film-';
  const cut = tag => ({
    av1: base + tag + '.av1.webm',
    h264: base + tag + '.mp4',
    poster: base + tag + '.jpg',
  });
  window.FirstFireFilm = {
    version: 'placeholder-1',
    placeholder: true,
    chosen,
    // Seconds. The film ends on near-black; the city fades in under it.
    duration: 22.8,
    fade: 0.9,
    cuts: { tall: cut('9x16'), wide: null },
    // Wide screens use the 16:9 cut when there is one, otherwise the tall
    // cut shown whole on a dark stage (arrival.js sets data-fit=contain).
    pick(w, h) {
      const tall = h >= w;
      return (!tall && this.cuts.wide) || this.cuts.tall;
    },
    // A slow link would stall a 20 s film; those get the classic arrival.
    usable() {
      const c = navigator.connection;
      if (c?.saveData) return false;
      if (c && /^(slow-2g|2g|3g)$/.test(c.effectiveType || '')) return false;
      return true;
    },
  };
})();
