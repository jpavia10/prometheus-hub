/* The Fort in a certain state, to be photographed (homework FD-23): tools/fort/look.html?do=raid. Used with tools/fort/looks23a.json and its
   neighbors by the visual-review run, on a phone and a desktop. It opens the real page in a frame as wide as the window, lays out a town of
   tools/fort/weeks.mjs (look-towns.json), and does what a person would do, through the page's own buttons where it can. Nothing in the game
   reads this file. */
const q = new URLSearchParams(location.search), what = q.get("do") || "town", hour = q.get("hour") || "14", f = document.querySelector("#f");
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), log = (t) => { document.querySelector("#log").textContent += t + "\n"; };
/* each scene begins with a page nobody has played on */
for (const k of Object.keys(localStorage)) if (k.startsWith("prometheus.mythos.fort")) localStorage.removeItem(k);
const born = performance.now(); f.src = "../../pillars/mythos/fort/?keep=1&crew=1&hour=" + hour; f.onload = () => { f.contentWindow.addEventListener("error", (e) => log("error: " + e.message)); };
const W = () => f.contentWindow, $ = (s) => W().document.querySelector(s), $$ = (s) => [...W().document.querySelectorAll(s)], text = (s, t) => $$(s).find((b) => b.textContent.trim().startsWith(t));
const me = "joseph", block = ([type, x, y, level, foot], i) => ({ id: "look-" + type + i, owner: me, type, x, y, rotation: 0, level, placed_by: me, placed_at: "2026-12-25T00:00:00.000Z", ...(foot ? { foot: [...foot, ...Array(5 - foot.length).fill(0)] } : {}) });

async function look() {
  while (!W().__fortReady) await wait(100);
  const F = W().__fort, S = F.S, C = F.C, R = C.R, towns = await (await fetch("look-towns.json")).json();
  let t = 1; if (F.news) F.news.quiet = false; const draw = (n = 1, dt = .4) => { for (let i = 0; i < n; i++) F.draw(t += dt); };
  const run = (s) => { for (let i = 0; i < s * 10; i++) { R.step(.1); for (const e of R.events.splice(0)) C.heard(e); } };
  const home = (z = 34) => { F.goTo(2504, 2508, z); draw(); };
  const lay = async (k) => { const was = R.free; R.free = true; const r = F.lay(towns[k].map(block)); if (r && r.then) await r; R.works = {}; R.free = was; R.census(); for (const [g, n] of [["logs", 900], ["beams", 700], ["planks", 700], ["stone", 1900], ["food", 1400], ["iron", 260], ["gold", 900]]) R.res[g] = Math.max(R.res[g] || 0, n); C.count(); };
  const raid = async () => { R.peace = false; R.raid = { ...R.raid, n: 5, at: R.t + .2, said: 1 }; run(4); home(30); await tick(4); };
  const pick = (kind) => towns.middle.find((o) => o[0] === kind);
  const tick = async (n = 3) => { for (let i = 0; i < n; i++) { await wait(280); C.count(); draw(); } };
  const D = {
    async town() { await lay("middle"); home(+(q.get("z") || 34)); },
    async empty() { home(40); },
    async raid() { await lay("middle"); await raid(); },
    async raidcard() { await lay("middle"); await raid(); const b = pick("barracks"); F.choose({ x: b[1], y: b[2] }); await wait(300); draw(); },
    async low() { await lay("middle"); R.res.food = 60; run(30); home(); await wait(1500); draw(); },
    async menu() { await lay("middle"); home(); $('[data-m="build"]').click(); await wait(400); const g = $('#cats [data-c="' + (q.get("group") || "town") + '"]'); if (g) g.click(); await wait(500); draw(); },
    async chosen() { await D.menu(); F.pick(q.get("piece") || "tavern"); await wait(500); draw(); },
    async find() { await D.menu(); $("#find").click(); await wait(200); const e = $("#seek"); e.value = q.get("word") || "bla"; e.dispatchEvent(new (W().Event)("input", { bubbles: true })); await wait(500); draw(); },
    async ghost() { await lay("small"); home(); for (const g of ["logs", "beams", "planks", "stone", "gold"]) R.res[g] = Math.min(R.res[g], +(q.get("have") || 40)); $('[data-m="build"]').click(); await wait(300); F.pick(q.get("piece") || "barracks"); await wait(300); draw(); const b = $("#place"); if (b) b.click(); await wait(900); draw(); },
    async hour() { await lay("middle"); home(); $("#when").click(); await wait(300); $('[data-part="Golden"]').click(); draw(3); await wait(500); draw(1); },
    async fort() { await lay("small"); home(); $("#saved").click(); await wait(700); },
    async anew() { await D.fort(); text("#sheet .act", "Start a new town").click(); await wait(400); if (q.get("two")) { text("#sheet .act", "Back it up").click(); await wait(1200); } },
    async stores() { await lay("middle"); run(90); home(); $("#stores").click(); await wait(500); },
    async works() { await lay("small"); home(); R.res.stone = 40; for (const [type, x, y] of [["chapel", 2512, 2502], ["house", 2488, 2502], ["tavern", 2490, 2514]]) { try { F.placeAt(type, x, y); } catch (e) { log(type + ": " + e.message); } } run(25); home(); $("#works").click(); await wait(500); },
    async people() { await lay("middle"); run(5); home(); $("#stores").click(); await wait(300); text("#sheet .row", "Your people").click(); await wait(500); },
    async card() { await lay("middle"); run(3); const b = pick(q.get("piece") || "tavern"); F.goTo(b[1], b[2], 60); draw(); F.choose({ x: b[1], y: b[2] }); await wait(600); draw(); },
    async army() { await lay("middle"); home(); $('[data-m="army"]').click(); await wait(400); draw(); },
    async towns() { await lay("small"); home(); $("#towns").click(); await wait(500); },
    async tools() { await lay("middle"); home(); const m = $("#more"); if (m && W().getComputedStyle(m).display !== "none") m.click(); await wait(400); draw(); },
    async lord() { await lay("small"); F.goTo(R.hero.x, R.hero.y, 90); draw(); F.lord(); await wait(600); draw(); },
    async villager() { await lay("middle"); run(3); home(60); const p = R.people.L[+(q.get("n") || 6)]; if (C.folk.open) C.folk.open(p.id); await wait(600); draw(); },
    async map() { await lay("middle"); home(); $("#mapwrap").click(); await wait(1500); },
    async lost() { await lay("middle"); home(); $("#mapwrap").click(); await wait(1200); $("#sheet").close(); F.goTo(2760, 2440, 34); draw(); await wait(300); draw(); },
    async line() { await lay("small"); home(); $('[data-m="build"]').click(); F.pick("wall"); await wait(300); draw(); const cv = $("#view"), P = (X, Y) => S.project(X, F.W.land.heightAt(X, Y), Y), ev = (t, p) => cv.dispatchEvent(new (W().PointerEvent)(t, { bubbles: true, clientX: p[0], clientY: p[1], pointerId: 1, pointerType: "touch", button: 0, buttons: 1, isPrimary: true })), a = [2500, 2516], b = [2511, 2516]; try { cv.setPointerCapture = () => {}; } catch (e) { log(e.message); } ev("pointerdown", P(...a)); for (let i = 1; i <= 10; i++) ev("pointermove", P(a[0] + (b[0] - a[0]) * i / 10, a[1])); ev("pointerup", P(...b)); await wait(300); draw(); },
  };
  await D[what](); await tick(2); document.title = `${what} in ${Math.round((performance.now() - born) / 1000)} s`;
}
look().catch((e) => log(what + ": " + (e.stack || e))).then(() => { document.body.className = "done"; });
