/* D3 deep-link / return continuity.
   The city route lives in the URL as safe IDs only:
     ?place=<district-id>[&pillar=<pillar-id>[&entry=1]]
   place=city (or no place) is the city. IDs are validated against the
   atlas itself, so a shared or hand-edited link can never name a path,
   an app, or anything outside the 9 districts / 42 entrances. Other
   query params (arrival, worlds, finder, hearth-light) are preserved.
   A sessionStorage mirror of the last non-city route lets a return
   from a pillar app (which links back to plain /) land where the
   visitor left, within the same tab session only. */
export const STORAGE_KEY = 'prometheus.city.route.v1';
const SAFE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CITY = Object.freeze({ place: 'city', pillar: null, entry: false });

export function validateRoute(route, atlas) {
  if (!route || typeof route.place !== 'string' || !SAFE_ID.test(route.place)) return { ...CITY };
  if (route.place === 'city') return { ...CITY };
  const districts = atlas?.districts || [];
  if (!districts.some(d => d && d.id === route.place)) return { ...CITY };
  const pillar = typeof route.pillar === 'string' && SAFE_ID.test(route.pillar)
    ? atlas?.pillars?.[route.pillar] : null;
  if (!pillar || pillar.district !== route.place) {
    return { place: route.place, pillar: null, entry: false };
  }
  return { place: route.place, pillar: route.pillar, entry: route.entry === true };
}

/* null when the URL carries no place at all (caller may fall back to
   history state / session mirror); a present-but-invalid place is an
   explicit city route so the caller canonicalizes the URL. */
export function parseSearch(search, atlas) {
  const params = new URLSearchParams(search || '');
  if (!params.has('place')) return null;
  return validateRoute({
    place: params.get('place'),
    pillar: params.get('pillar'),
    entry: params.get('entry') === '1',
  }, atlas);
}

export function serializeSearch(route, currentSearch) {
  const params = new URLSearchParams(currentSearch || '');
  params.delete('place'); params.delete('pillar'); params.delete('entry');
  if (route && route.place && route.place !== 'city') {
    params.set('place', route.place);
    if (route.pillar) {
      params.set('pillar', route.pillar);
      if (route.entry) params.set('entry', '1');
    }
  }
  const text = params.toString();
  return text ? '?' + text : '';
}

export function fromState(state, atlas) {
  if (!state || state.prometheusAtlas !== 2) return null;
  return validateRoute(state, atlas);
}

export function toStored(route) {
  if (!route || !route.place || route.place === 'city') return null;
  return JSON.stringify({ place: route.place, pillar: route.pillar || null, entry: !!route.entry });
}

export function fromStored(text, atlas) {
  if (!text || typeof text !== 'string') return null;
  let parsed;
  try { parsed = JSON.parse(text); } catch { return null; }
  if (!parsed || typeof parsed.place !== 'string' || parsed.place === 'city') return null;
  const route = validateRoute(
    { place: parsed.place, pillar: parsed.pillar, entry: parsed.entry === true }, atlas);
  return route.place === 'city' ? null : route;
}

/* Query-only history URLs resolve against document.baseURI, which is the Hub
   root in the isolated lab. Keep the actual document pathname explicit. */
export function historyUrl(pathname,search) {
  if(typeof pathname!=="string"||!pathname.startsWith("/")||pathname.startsWith("//")||/[\\?#]/.test(pathname))throw new TypeError("Invalid document pathname");
  if(typeof search!=="string"||(search!==""&&!search.startsWith("?"))||search.includes("#"))throw new TypeError("Invalid route query");
  return pathname+search;
}
