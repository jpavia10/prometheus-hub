/* The studio's shelves (21 Dec 2026): what is up on the easel, the one thing to do next, pairs to compare, and canvases to paint. */
(function () {
  "use strict";
  const I = window.IRIS, D = window.IRIS_PAIRS; if (!I || !D || !PK.place) return;
  const S = PK.store("iris"), day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), last = () => { const l = S.get("last", null); return l && D.pair(l.pair) ? l : null; }, todays = D.DABS[day % D.DABS.length];
  let shown = null, PL = null; const resume = last();
  I.today = () => (resume && D.DABS.includes(resume.pair) ? resume.pair : todays); I.refresh = () => { if (PL) PL.refresh(); }; I.choose = (id) => { shown = id; I.refresh(); }; I.wiped = (id) => { shown = id; I.refresh(); }; I.openShown = () => I.open(shown || (last() || {}).pair || todays);
  const blank = { sig: "blank", draw(g, w, h) { const b = g.createLinearGradient(0, 0, w, h); b.addColorStop(0, "#5a4330"); b.addColorStop(1, "#2a1d14"); g.fillStyle = b; g.fillRect(0, 0, w, h); const M = window.IRIS_PAINT, s = M.sheet(220, 250), c = document.createElement("canvas"); c.width = 220; c.height = 250; D.COLOURS[0].c.slice(1, 9).forEach((k, i) => { const q = M.brush({ size: 30, color: k }, i + 2); for (let t = 0; t <= 24; t++) M.stroke(s, q, 26 + t * 7, 40 + i * 23 + Math.sin(t / 3.6 + i * 0.5) * 9); }); const x = c.getContext("2d"), m = x.createImageData(220, 250); M.render(s, 0, 0, 220, 250, m.data); x.putImageData(m, 0, 0); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 22; g.shadowOffsetY = 10; g.drawImage(c, (w - 220) / 2, (h - 250) / 2); } };
  const mine = (c) => ({ sig: c.id + c.at, draw(g, w, h) { g.fillStyle = "#1a1510"; g.fillRect(0, 0, w, h); I.canvasThumb(c.id).then((b) => { if (!b) return; const u = URL.createObjectURL(b), i = new Image(); i.onload = () => { const k = Math.max(w / i.width, h / i.height); g.drawImage(i, (w - i.width * k) / 2, (h - i.height * k) / 2, i.width * k, i.height * k); URL.revokeObjectURL(u); }; i.src = u; }); } });
  const pair = (id) => { const p = D.pair(id), l = last(); return { id, title: p.title, sub: `${p.a[0]} and ${p.b[0].charAt(0).toLowerCase()}${p.b[0].slice(1)}`, tag: l && l.pair === id ? "Last" : undefined, art: { src: `thumbs/${id}.webp` }, open: (b) => I.open(id, b) }; };
  I.place = function (scene) {
    PL = PK.place({
      scene,
      now() {
        const l = last(), id = shown || (l && l.pair) || todays, p = D.pair(id), back = !shown && l; return { kicker: back ? "Where you left off" : shown ? "On the easel" : "Today's pair", title: p.title, sub: back ? `${p.a[0]} and ${p.b[0].charAt(0).toLowerCase()}${p.b[0].slice(1)}` : `${p.looks[0][0]}`, action: back ? "Look again" : "See it large", go: () => I.open(id), also: { label: "Paint", go: () => { const c = I.canvases()[0]; I.paint(c ? { id: c.id } : {}); } } };
      },
      shelves() {
        const c = I.canvases(), P = (id) => I.PICS.find((p) => p[0] === id);
        return [
          c.length ? { id: "mine", title: "Painted by you", note: "Still wet", shape: "square", items: c.map((x, i) => ({ id: x.id, title: i ? new Date(x.at).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "Carry on with the last one", art: mine(x), open: (b) => I.paint({ id: x.id }, b) })) } : null,
          { ...D.ROWS[0], shape: "wide", items: D.ROWS[0].items.map(pair) },
          { id: "paint", title: "Paint with your finger", note: "Your strokes, their colours", shape: "book", items: [{ id: "blank", title: "A blank canvas", sub: "Ten wet paints", art: blank, open: (b) => I.paint({}, b) }, ...["harbour", "artemis", "elysium", "icarus", "peacock", "hearth", "demeter", "aegis"].map((id) => ({ id, title: P(id)[2], art: { src: `../aesthetica/thumbs/${id}.webp` }, open: (b) => I.paint({ from: id }, b) }))] },
          ...D.ROWS.slice(1).map((r) => ({ ...r, shape: r.shape || "wide", items: r.items.map(pair) })),
          { id: "own", title: "Your own two", shape: "square", items: [{ id: "two", title: "Put your own two up", sub: "Two photos, two drafts, two of anything", art: { sig: "two", draw(g, w, h) { const b = g.createLinearGradient(0, 0, w, h); b.addColorStop(0, "#5a4330"); b.addColorStop(1, "#251a12"); g.fillStyle = b; g.fillRect(0, 0, w, h); for (const [x, y, r, a, z] of [[w * 0.4, h * 0.46, -0.1, "#8fb6de", "#f6e7cb"], [w * 0.6, h * 0.54, 0.09, "#25304f", "#e9ab2e"]]) { g.save(); g.translate(x, y); g.rotate(r); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 20; g.shadowOffsetY = 9; g.fillStyle = "#f6eedd"; g.fillRect(-72, -88, 144, 176); g.shadowColor = "transparent"; const s = g.createLinearGradient(0, -78, 0, 50); s.addColorStop(0, a); s.addColorStop(1, z); g.fillStyle = s; g.fillRect(-62, -78, 124, 128); g.fillStyle = "rgba(40,50,40,.75)"; g.beginPath(); g.moveTo(-62, 50); g.lineTo(-62, 18); g.quadraticCurveTo(-20, -16, 12, 20); g.quadraticCurveTo(36, 2, 62, 22); g.lineTo(62, 50); g.fill(); g.restore(); } } }, open: () => I.own() }, { id: "why", title: "Choose between two, and say why", sub: "Kept with both files' marks", art: { src: "thumbs/values.webp" }, open: () => I.bench() }] }
        ];
      },
      desk: { title: "The workbench", note: "Judge two versions closely, and keep the reason" }
    });
    return PL;
  };
})();
