/* The gallery's shelves (21 Dec 2026): what the floor is laid as, the one thing to do next, and a row for every room of the gallery. */
(function () {
  "use strict";
  const A = window.AESTHETICA, G = window.AESTHETICA_SHOWS; if (!A || !G || !PK.place) return;
  const S = PK.store("aesthetica"), ids = Object.keys(G.FLOOR).filter((k) => k !== "peacock"), day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), order = ["peacock", ...ids.slice(day % ids.length), ...ids.slice(0, day % ids.length)];
  let floor = "peacock", touched = false, PL = null;
  A.floor = () => floor;
  A.onFloor = (id) => { floor = id; touched = true; if (PL) PL.refresh(); if (A.preload) A.preload(order[(order.indexOf(id) + 1) % order.length]); };
  A.next = (from) => A.lay && A.lay(order[(order.indexOf(floor) + 1) % order.length], from);
  A.refresh = () => { if (PL) PL.refresh(); };
  const lane = () => { const s = S.get("stroll", null), r = s && G.ROOMS.find((x) => x.id === s.room), i = r ? r.works.indexOf(s.work) : -1; return r && i >= 0 && !s.done ? { r, i, w: G.work(s.work) } : null; };
  function frame(g, w, h) {                                      /* an empty gold frame on the gallery's wall */
    const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, "#5b4634"); b.addColorStop(1, "#2c2119"); g.fillStyle = b; g.fillRect(0, 0, w, h); const l = g.createRadialGradient(w / 2, 0, 0, w / 2, h * 0.3, h * 0.9); l.addColorStop(0, "rgba(255,226,170,.5)"); l.addColorStop(1, "rgba(255,226,170,0)"); g.fillStyle = l; g.fillRect(0, 0, w, h);
    const x = w * 0.2, y = h * 0.2, W = w * 0.6, H = h * 0.58; g.save(); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 26; g.shadowOffsetY = 12; const k = g.createLinearGradient(x, y, x + W, y + H); k.addColorStop(0, "#f7dd9c"); k.addColorStop(0.5, "#b98a3c"); k.addColorStop(1, "#e9c878"); g.fillStyle = k; g.fillRect(x, y, W, H); g.restore(); g.fillStyle = "#1b1611"; g.fillRect(x + 16, y + 16, W - 32, H - 32); g.strokeStyle = "rgba(90,58,18,.7)"; g.lineWidth = 2; g.strokeRect(x + 7, y + 7, W - 14, H - 14); g.strokeStyle = "#f4d494"; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(w / 2, y + H / 2 - 20); g.lineTo(w / 2, y + H / 2 + 20); g.moveTo(w / 2 - 20, y + H / 2); g.lineTo(w / 2 + 20, y + H / 2); g.stroke();
  }
  const hung = (r) => ({ sig: r.id + r.works[0], draw(g, w, h) { g.fillStyle = "#1a1510"; g.fillRect(0, 0, w, h); A.thumb(r.works[0]).then((u) => { if (!u) return; const i = new Image(); i.onload = () => { const k = Math.max(w / i.width, h / i.height); g.drawImage(i, (w - i.width * k) / 2, (h - i.height * k) / 2, i.width * k, i.height * k); }; i.src = u; }); } });
  A.place = function (scene) {
    PL = PK.place({
      scene,
      now() {
        const l = lane(), w = G.work(G.FLOOR[floor]);
        if (!touched && l) return { kicker: "Where you stopped", title: l.w.title, sub: `${l.r.title} · ${l.i + 1} of ${l.r.works.length}`, progress: (l.i + 1) / l.r.works.length, action: "Keep walking", go: () => A.stroll(l.r.id, l.w.id), also: { label: "New floor", go: () => A.next() } };
        const r = G.roomOf(w.id); return { kicker: "On the floor", title: w.title, sub: touched ? w.looks[0].t : "Draw a finger over the stones. Tap them and they become another picture.", action: "Step inside", go: () => A.stroll(r ? r.id : "one", w.id), also: { label: "New floor", go: () => A.next() } };
      },
      shelves() {
        const own = A.rooms().filter((r) => r.works.length), seen = S.get("stroll", null);
        return [...G.ROOMS.map((r) => ({ id: r.id, title: r.title, note: r.note, shape: r.shape, items: r.works.map((id) => { const w = G.work(id); return { id, title: w.title, tag: seen && !seen.done && seen.room === r.id && seen.work === id ? "Here" : undefined, art: { src: `thumbs/${id}.webp` }, open: (b) => A.stroll(r.id, id, b) }; }) })),
          { id: "own", title: "Hung by you", note: own.length ? "" : "Any picture on this device", shape: "square", items: [...own.map((r) => ({ id: r.id, title: r.title, sub: `${r.works.length} picture${r.works.length === 1 ? "" : "s"}`, art: hung(r), open: () => A.openWalk(r.id, null, true) })), { id: "add", title: "Hang your own pictures", sub: "They stay on this device", art: { sig: "frame", draw: frame }, open: () => A.pick() }] }];
      },
      desk: { title: "Your own exhibitions", note: "Your pictures, in the order you want them seen" }
    });
    return PL;
  };
})();
