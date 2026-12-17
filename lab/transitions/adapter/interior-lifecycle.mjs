/* Optional interiors are a presentation layer, not a second world engine.
   No private record reads; the existing casual passcode is not encryption. */
export const ROOM_IDS = Object.freeze(["athenaeum", "foundry", "hearth"]);
/** Exact same-origin application pathname, never a protected or arbitrary URL. */
export function previewAppId(pathname, rootPath) {
  if (typeof pathname !== "string" || typeof rootPath !== "string" || !rootPath.startsWith("/") || !rootPath.endsWith("/") || !pathname.startsWith(rootPath)) return null;
  const m = /^pillars\/([a-z0-9-]+)\/(?:index\.html)?$/.exec(pathname.slice(rootPath.length));
  return m && ROOM_IDS.includes(m[1]) ? m[1] : null;
}
export function interiorUnlocked(win, doc) {
  try {
    return !doc.getElementById("pk-lock") &&
      (!win.localStorage.getItem("prometheus.lock.hash") ||
       win.sessionStorage.getItem("prometheus.lock.open") === "1");
  } catch { return false; }
}
export function createInteriorCoordinator({ loadRoom, allowed, preference = () => true }) {
  let serial = 0, room = null, disposed = false;
  const authorized = id => {
    try { return !disposed && ROOM_IDS.includes(id) && allowed(id) === true; }
    catch { return false; }
  };
  const permits = id => {
    try { return authorized(id) && preference(id) === true; }
    catch { return false; }
  };
  function cancel() {
    serial++;
    const old = room; room = null;
    try { old?.dispose(); } catch {}
  }
  async function offer({ kind, id, isCurrent = () => false }) {
    if (kind !== "arrival" || !permits(id)) return null;
    const current = () => { try { return isCurrent() === true && authorized(id); } catch { return false; } };
    if (!current()) return null;
    cancel();
    const ticket = serial;
    try {
      const factory = await loadRoom(id);
      const mayOpen = () => ticket === serial && current();
      if (!mayOpen() || !permits(id) || typeof factory !== "function") return null;
      const next = factory({ mayOpen });
      if (!mayOpen()) { next?.dispose(); return null; }
      room = next || null;
      return room;
    } catch { return null; }
  }
  function warm(id) {
    if (!permits(id)) return;
    try { Promise.resolve(loadRoom(id)).catch(() => {}); } catch {}
  }
  return Object.freeze({ offer, warm, cancel, get room() { return room; },
    dispose() { disposed = true; cancel(); } });
}
