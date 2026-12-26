/* The hour of the day, and whether it goes on (homework FD-23; Joseph, 24 Dec 2026: "Setting the hour freezes time, and the slider shows the
   wrong hour"). Choosing an hour moves the sun there and the day goes on from it. Only "Stands still" stops it. The slider follows the
   sun as long as the page is open, so what it shows is what he sees. */
export const DAY = 1500; /* seconds to a day while time passes */
export const PARTS = [["Dawn", 6.3, 5, 8], ["Day", 12.5, 8, 16.5], ["Golden", 17.6, 16.5, 19.5], ["Night", 22, 19.5, 29]];
export const partOf = (h) => PARTS.find(([, , a, b]) => (h >= a && h < b) || (h + 24 >= a && h + 24 < b))[0];
/* 13.1 as "1:05 pm", rounded to five minutes, since a minute of his day is a second of ours */
export const face = (h) => { const m = Math.round(((h % 24) + 24) % 24 * 12) * 5 % 1440, H = Math.floor(m / 60), q = m % 60; return `${H % 12 || 12}:${String(q).padStart(2, "0")} ${H < 12 ? "am" : "pm"}`; };
/* what a new hour does to the clock: a standing one stays standing, the real one can't be at another hour than the real one */
export const after = (clock) => (clock === "hold" ? "hold" : "slow");
/* until 25 Dec 2026 choosing an hour stopped the clock and nobody was told. Whoever's clock stands from then gets it going again, once */
export const wound = (prefs) => { if (prefs.flows) return false; prefs.flows = 1; if (prefs.clock !== "hold") return false; prefs.clock = "slow"; return true; };
/* the part of the sheet that is about the hour. o: { el, prefs, now(): the hour he sees, go(h, quick): to that hour, keep(), real(): the real hour } */
export function hours({ el, prefs, now, go, keep, real }) {
  let held = 0; const line = el("p", { class: "now", "aria-live": "off" }), slide = el("input", { type: "range", min: 0, max: 23.95, step: .05, "aria-label": "Hour of the day", oninput: (e) => { held = Date.now(); prefs.clock = after(prefs.clock); go(+e.target.value, true); keep(); show(); } });
  const seg = (...b) => el("div", { class: "seg" }, ...b), parts = PARTS.map(([t, h]) => el("button", { type: "button", "data-part": t, onclick: () => { held = 0; prefs.clock = after(prefs.clock); go(h, false); keep(); show(); } }, t));
  const ways = [["slow", "Passes"], ["real", "Real time"], ["hold", "Stands still"]].map(([k, t]) => el("button", { type: "button", "data-clock": k, onclick: () => { prefs.clock = k; if (k === "real") go(real(), false); else go(now(), true); keep(); show(); } }, t));
  const say = el("p", { class: "goes" }), SAY = { slow: `The day goes on from the hour you pick. A whole one takes ${DAY / 60} minutes.`, real: "The sun stands where it does outside your window.", hold: "It stays at this hour until you let time pass again." };
  function show() { const h = now(); if (Date.now() - held > 400) slide.value = String(h); slide.setAttribute("aria-valuetext", face(h)); line.textContent = `${partOf(h)}, ${face(h)}`; for (const b of parts) b.setAttribute("aria-pressed", String(b.dataset.part === partOf(h))); for (const b of ways) b.setAttribute("aria-pressed", String(b.dataset.clock === prefs.clock)); say.textContent = SAY[prefs.clock] || SAY.slow; }
  show(); return { nodes: [line, slide, seg(...parts), el("h3", {}, "Time"), seg(...ways), say], show };
}
