/* The way into the Fort (Joseph, 31 Dec 2026: "you click play the fort, and then it does the loading screen that you see now, and then I want it to load like a thing that says like start new fort or load existing fort,
   basically, and then also maybe like a little settings thing that you can click into, and then say you click load existing fort, it has an option to skip through the cinematic, but it's still going to play it. I think either way we should
   play it every time, and then just have a skip").
   So: the loading screen, this page on the same picture, the film with Skip (overture.js), and then his town; or, for a new one, the valley where he chooses the place for the camp.
   The land is ready behind it and its time stands still until he is through. Nothing here can keep him out: what goes wrong with the film or with this page, the game simply begins. */
import { sum } from "./carry.js"; import { nameOf, shelf } from "./anew.js";
const big = (n) => Math.round(n).toLocaleString("en-US"), DAY = 1500; /* seconds of the town's own clock in one of its days, as on the page for a new town (anew.js) */

/* when is there no door at all: he comes back to where he just was (the page was fetched anew), somebody's link or a test goes straight in, the kingdoms have a door of their own */
export const straight = ({ test, door, at, x, town, trial, kingdoms, carried }) => door !== "1" && !!(test || at || x || town || trial || kingdoms || carried);
/* what stands on his land, in one line under the button: null when nobody has begun here */
export function saved(o) {
  if (!o) return null; const q = sum(o), R = o.realm, op = R && R.opening; if (!q.pieces && (!R || op && !op.established && !op.selectedSite)) return null; /* (nobody has chosen a place for the camp yet: that is still a new fort) */ const days = R && R.t ? Math.max(1, Math.round(R.t / DAY)) : 0, L = R && R.people && Array.isArray(R.people.L) ? R.people.L.length : 0;
  return { name: nameOf(o), line: [q.pieces ? `${big(q.pieces)} ${q.pieces === 1 ? "piece" : "pieces"} built` : "a camp", L && `${big(L)} people`, days && `day ${big(days)}`].filter(Boolean).join(" · ") };
}

const LOOK = `
#boot.door{background-position:center;transition:opacity .6s}#boot.door #bootbar,#boot.door #bootline,#boot.door #retry{display:none}
#boot.door>div{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:0;border-radius:0;padding:max(24px,env(safe-area-inset-top,0px)) 24px max(20px,calc(12px + env(safe-area-inset-bottom,0px)));background:linear-gradient(#0d080500 34%,#0d0805b8 66%,#0d0805f2)}
#boot.door b{font-size:clamp(50px,15vw,76px);margin:0 0 6px}#boot.door i{margin:0 auto 20px}
#door{width:min(100%,380px);display:grid;gap:10px;margin-top:20px}
#door button{min-height:60px;border-radius:16px;border:1px solid #ffe3a24a;background:#1d130bd9;color:#ffeecb;font:600 17px/1.2 var(--ui,inherit);padding:10px 20px;cursor:pointer;text-align:center;box-shadow:0 2px 12px #0007;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#door button small{display:block;font-weight:400;font-size:13.5px;line-height:1.3;color:#e6d3ab;margin-top:3px;overflow-wrap:anywhere}
#door button.go{background:linear-gradient(#ffdd91,#e9ae54);color:#301d11;border-color:#ffe3a2}#door button.go small{color:#5a3a1d}
#door button.low{min-height:48px;background:#1d130b99;font-size:15.5px}#door button:focus-visible{outline:3px solid #fff3cf;outline-offset:2px}#door button:active{transform:translateY(1px)}#door button:disabled{opacity:.55}
#door:focus{outline:none}#door p{margin:2px 4px 4px;color:#e6d3ab;font-size:14px;line-height:1.4;text-align:center}#boot.door a{margin-top:8px;min-height:44px;color:#d9c49a}
@media(orientation:landscape) and (max-height:520px){#boot.door>div{align-items:flex-end;padding-right:max(40px,env(safe-area-inset-right,0px));background:linear-gradient(90deg,#0d080500 34%,#0d0805e0 72%)}#boot.door i{display:none}#boot.door b{font-size:44px}#door{margin-top:10px;gap:8px}#door button{min-height:50px}}
@media(prefers-reduced-motion:no-preference){#boot.door #door{animation:door .28s ease-out both}@keyframes door{from{opacity:1;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}}`;

/* o: { el, boot: the loading screen, here: what is saved, vault, film(): gives an Overture that is loading or null, settings(): opens his settings, anew(): asks about a new town and clears the land (it opens the page again), back(o): brings one back that he set aside,
   fresh: he has just cleared the land and the page has opened again for the new town, begin(how): the game goes on from here }. Gives how he came in: "load", "new", and how the film ended */
export async function enter(o) {
  const { el, boot } = o; let gone = false; const through = (way, how) => { if (!gone) { gone = true; try { o.begin?.(way, how); } catch (e) { console.error(e); } } return [way, how]; };
  try {
    const have = saved(o.here), way = o.fresh || !boot ? "new" : await ask(o, have);
    /* Continue means continue: film only for a new fort (Joseph fresh play: replay made it unplayable). */ let how = "none"; const f = way === "new" ? await Promise.resolve(o.film?.()).catch(() => null) : null;
    if (f) { if (boot) { boot.classList.add("film"); const d = boot.querySelector("#door"); if (d) d.replaceChildren(el("p", { role: "status" }, "One moment…")); } if (await f.ready()) how = await new Promise((done) => { f.run({ begin: (h) => { through(way, h); done(h); } }).then(done, () => done("lost")); }); }
    return through(way, how);
  } catch (e) { console.error(e); return through("load", "lost"); }
}
/* the page itself. Gives "load" or "new" when he has chosen; a new town over an old one goes by way of anew(), which opens the page again and doesn't come back here */
function ask(o, have) {
  const { el, boot } = o; if (!document.getElementById("door-look")) { const s = el("style", { id: "door-look" }); s.textContent = LOOK; document.head.append(s); } boot.classList.add("door"); boot.removeAttribute("aria-hidden"); boot.setAttribute("role", "dialog"); boot.setAttribute("aria-label", "The Fort");
  return new Promise((done) => {
    const box = boot.querySelector("#door") || el("nav", { id: "door", "aria-label": "Start" }), inner = boot.firstElementChild, a = inner.querySelector("a"); if (!box.parentNode) inner.insertBefore(box, a || null);
    const b = (c, t, small, f) => el("button", { type: "button", class: c, onclick: f }, t, small ? el("small", {}, small) : null);
    /* a keyboard starts at the first button; under a thumb nothing is ringed */ const at = (b) => (globalThis.matchMedia?.("(pointer: coarse)").matches ? b : b.querySelector("button")).focus({ preventScroll: true }); box.tabIndex = -1;
    const first = (focus) => {
      box.replaceChildren(...[have ? b("go", "Load existing fort", `${have.name} · ${have.line}`, () => done("load")) : null, b(have ? "" : "go", "Start new fort", have ? "Your fort is backed up first" : "Nine people, three wagons, and a valley to settle", () => (have ? o.anew() : done("new"))), o.kept?.length ? b("", "Forts you set aside", o.kept.length === 1 ? o.kept[0].name : `${o.kept.length} of them`, others) : null, b("low", "Settings", "", () => o.settings())].filter(Boolean)); if (focus) at(box);
    };
    const others = () => { box.replaceChildren(el("p", {}, have ? `${have.name} is set aside when another one comes back.` : "Choose the one to bring back."), ...o.kept.slice(0, 4).map((q) => b("", q.name, saved(q.o)?.line || "", () => o.back(q.o))), b("low", "Back", "", () => first(true))); at(box); };
    first(true); /* the towns on the shelf are looked up meanwhile */ shelf(o.vault).then((L) => { if (L.length) { o.kept = L; if (!box.contains(document.activeElement) || [box, box.firstElementChild].includes(document.activeElement)) first(true); } }, () => {});
  });
}
