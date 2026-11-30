/* The home (owner, 2026-11-24: "Just have the main hub home be like a full screen town thing but cooler than just town and remove the
   inside the pillars and other shit and shift to system tab. That frees up space and helps to make room for cooler town and more pillars").
   The home is the town, full screen, alive with the real hour and the real weather (realm.js), with the weather chip over it (wxchip.js),
   an on-screen 12-Plate Sky & Atmosphere Director, Autopilot Valley Flyover Tour, Domain Spotlight bar, and 1-tap switch to Levels or 3D Reactor.
   Nothing here is a table, and nothing here is a dollar figure. */
import { put, h, icon, plural } from "../core/ui.js";
import { eventsSince } from "../core/reach.js";
import { clock, today } from "../core/dates.js";
import { nowFacts } from "../core/now.js";
import { untilText } from "./parts.js";
import { boot, ticker, reactor, PILLAR_DOMAINS } from "./orrery.js";
import { realm } from "./realm.js";
import { menu, unpin, todayRowsFor } from "./menu.js";
import { wxChip } from "./wxchip.js";
import { townSound } from "./townsound.js";
import { pillarStats } from "../core/legacy.js";
import { TOWN_PLATES, getSavedPlatePin, setSavedPlatePin } from "../core/town-plates.js";
import { tick, blip } from "../core/fx.js";

const ago = (iso) => { const m = Math.round((Date.now() - new Date(iso)) / 6e4); return m < 60 ? m + " min" : m < 1440 ? Math.round(m / 60) + " h" : Math.round(m / 1440) + " d"; };
function homeMode() {
  const q = new URLSearchParams(location.search).get("home");
  if (q === "orbit" || q === "menu" || q === "reactor") return q;
  try {
    const saved = localStorage.getItem("prom.deck.home");
    return saved === "menu" || saved === "reactor" ? saved : "orbit";
  } catch (e) { return "orbit"; }
}
function setHomeMode(m) {
  try { localStorage.setItem("prom.deck.home", m); } catch (_) {}
  unpin();
  location.hash = "#/";
  dispatchEvent(new HashChangeEvent("hashchange"));
}

/* when this session began, the visit before it: read once per session, shared by the home and System */
function lastVisit() {
  const key = "prom.deck.lastSeen";
  try {
    let s = sessionStorage.getItem(key + ".s");
    if (s === null) { s = localStorage.getItem(key) || ""; sessionStorage.setItem(key + ".s", s); }
    localStorage.setItem(key, new Date().toISOString());
    return s || null;
  } catch (e) { return null; }
}

/* the briefing: what is true now, what changed since the last visit, what comes after; on System since 2026-11-24 */
export function briefing(ctx) {
  const now = clock.now(), facts = nowFacts(now);
  const eventText = facts.event ? `${facts.event.title}, ${untilText(facts.event, now)}` : "none";
  const deadlineText = facts.deadline ? `${facts.deadline.title}, ${untilText(facts.deadline, now)}` : "none";
  const nowLine = h("p.now-line" + (facts.event ? "" : ".one"), { "aria-label": `Now. Next event ${eventText}. Next deadline ${deadlineText}. ${facts.session.label}.` },
    facts.event ? h("span.now-fact", h("b", "Next event"), " · " + eventText) : null,
    h("span.now-fact", h("b", "Next deadline"), " · " + deadlineText),
    h("span.now-fact.now-session", facts.session.label));
  const since = lastVisit(), fresh = eventsSince(since || "", 8);
  const recent = fresh.length ? fresh : eventsSince(new Date(clock.now().getTime() - 3 * 864e5).toISOString(), 4);
  const said = [facts.event && facts.event.title, facts.deadline && facts.deadline.title];
  const { rows } = todayRowsFor(now, today(), 3, said);
  const cards = [];
  if (recent.length) cards.push(h("section.panel.since.context-card", { "aria-label": fresh.length ? "Since you were here" : "Lately" },
    h("header.panel-head", h("h2", fresh.length ? "Since you were here" : "In the last three days"), h("small.quiet", fresh.length ? plural(fresh.length, "change") : "")),
    ...recent.slice(0, 4).map((e) => h("a.since-row", { href: e.href }, h("b", e.name), h("span", e.say + (e.title ? ": " + e.title : "")), h("small.quiet", ago(e.at))))));
  cards.push(h("section.panel.context-card.next-card", { "aria-label": "After that, across every pillar" },
    h("header.panel-head", h("h2", "After that"), h("a.link", { href: "#/time/agenda" }, "Agenda")),
    rows.length ? h("div.mn-trows", ...rows) : h("p.quiet", "Nothing dated yet. Add one with +.")));
  return h("div.briefing", { id: "briefing" }, ticker(ctx, today(), pillarStats(today())), nowLine, ...cards);
}

const SHORT_PLATE = {
  dawn: "Dawn", midday: "Midday", golden: "Golden", dusk: "Dusk", night: "Night",
  "rain-day": "Rain Day", "rain-night": "Rain Night", "fog-day": "Fog Day", "fog-night": "Fog Night",
  "snow-day": "Snow Day", "snow-night": "Snow Night", "storm-night": "Storm ⚡",
};

function fmtPhaseClock(ph) {
  const mins = Math.round((((Number(ph) || 0) % 1 + 1) % 1) * 1440) % 1440;
  const hh = Math.floor(mins / 60), mm = mins % 60;
  const tag = ph < 0.21 ? "Night" : ph < 0.30 ? "Dawn" : ph < 0.65 ? "Day" : ph < 0.74 ? "Golden" : ph < 0.81 ? "Dusk" : "Night";
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")} · ${tag}`;
}

export function render(root, route, ctx) {
  lastVisit();
  const mode = homeMode();
  if (mode === "menu") {
    const rx = menu(ctx, {
      rerender: () => { if (rx && rx.cleanup) rx.cleanup(); location.hash = "#/"; dispatchEvent(new HashChangeEvent("hashchange")); },
      toReactor: () => { if (rx && rx.cleanup) rx.cleanup(); setHomeMode("reactor"); },
    });
    put(root, rx, briefing(ctx));
    return () => { if (rx && rx.cleanup) rx.cleanup(); };
  }
  if (mode === "reactor") {
    const rx = reactor(ctx);
    const bar = h("div.rx-home-switch",
      h("button.mn-mode", { type: "button", onclick: () => { tick(); if (rx.cleanup) rx.cleanup(); setHomeMode("orbit"); } }, icon("picture", 14), h("span", "Living Town")),
      h("button.mn-mode", { type: "button", onclick: () => { tick(); if (rx.cleanup) rx.cleanup(); setHomeMode("menu"); } }, icon("grid", 14), h("span", "Levels")));
    put(root, bar, rx, briefing(ctx));
    return () => { if (rx && rx.cleanup) rx.cleanup(); };
  }

  const rx = realm(ctx); boot(new URLSearchParams(location.search).get("boot") === "1");
  let chip = wxChip(ctx); const onWx = () => { const open = chip.classList.contains("open"); const n = wxChip(ctx); chip.replaceWith(n); chip = n; if (open) { const c = n.querySelector(".wx-chip"); if (c && n.querySelector(".wx-panel")) c.click(); } };
  const snd = townSound(() => rx.sky(), () => { const w = ctx.weather(); return { temp: w && w.now ? w.now.temp : null, season: rx.season ? rx.season().name : "", view: rx.view ? rx.view() : null }; });
  rx.onflash = () => snd.flash();
  rx.sound = snd;

  const sndB = h("button.rl-sound", { type: "button", "aria-pressed": String(snd.on()), "aria-label": "The town's sound", title: "Town soundscape: spatial river & waterfall, weather, birds, tower bells" }, icon(snd.on() ? "speaker" : "mute", 15));
  sndB.onclick = () => { const on = snd.toggle(); sndB.setAttribute("aria-pressed", String(on)); sndB.replaceChildren(icon(on ? "speaker" : "mute", 15)); };

  /* Sky & 12-Plate Atmosphere Director Popover */
  const skyPop = h("div.rl-sky-pop", { hidden: true, role: "dialog", "aria-label": "Living Town Atmosphere Director" });
  const skyB = h("button.rl-tool-btn.rl-sky-btn", {
    type: "button", "aria-expanded": "false", "aria-label": "Sky and 12-plate atmosphere director",
    title: "Atmosphere Director: crossfade 12 painted weather/time plates, scrub solar hour, or trigger lightning",
    onclick: () => { tick(); skyPop.hidden = !skyPop.hidden; skyB.setAttribute("aria-expanded", String(!skyPop.hidden)); if (!skyPop.hidden) syncSkyPop(); },
  }, h("span.rl-tool-ic", "✦"), h("span.rl-tool-txt", "Sky"));

  function syncSkyPop() {
    const pin = getSavedPlatePin();
    const curPlate = rx.plate ? rx.plate() : {};
    const sk = rx.sky ? rx.sky() : { ph: 0.5 };
    const phRead = h("small.rl-sky-clock.num", fmtPhaseClock(sk.ph));
    const slider = h("input.rl-sky-range", {
      type: "range", min: "0", max: "100", value: String(Math.round((sk.ph || 0.5) * 100)),
      "aria-label": "Solar hour across the Living Town",
      oninput: (e) => {
        const ph = Number(e.target.value) / 100;
        phRead.textContent = fmtPhaseClock(ph);
        if (rx.setSolarPhase) rx.setSolarPhase(ph);
      },
    });
    const pickPlate = (id) => {
      blip();
      setSavedPlatePin(id);
      if (rx.setSolarPhase) rx.setSolarPhase(null);
      if (rx.syncPlateNow) rx.syncPlateNow();
      skyB.classList.toggle("pinned", id !== "auto");
      syncSkyPop();
    };
    skyPop.replaceChildren(
      h("div.rl-sky-head",
        h("div", h("p.wx-k", "Atmosphere Director · 12 Painted Plates"), h("b.rl-sky-cur", pin === "auto" ? `Auto Live (${SHORT_PLATE[curPlate.id] || "Syncing"})` : `Pinned · ${SHORT_PLATE[pin] || pin}`)),
        h("button.wx-x", { type: "button", "aria-label": "Close Sky Director", onclick: () => { skyPop.hidden = true; skyB.setAttribute("aria-expanded", "false"); } }, "×")),
      h("div.rl-plate-grid",
        h("button.rl-plate-chip" + (pin === "auto" ? ".on" : ""), { type: "button", onclick: () => pickPlate("auto") }, "Auto Live"),
        ...TOWN_PLATES.map((p) => h("button.rl-plate-chip" + (pin === p.id ? ".on" : ""), { type: "button", title: p.label, onclick: () => pickPlate(p.id) }, SHORT_PLATE[p.id] || p.id))),
      h("div.rl-sky-scrub",
        h("div.rl-sky-scrub-top", h("span", "Solar Phase Scrubber"), phRead, h("button.rl-mini-btn", { type: "button", onclick: () => { tick(); if (rx.setSolarPhase) rx.setSolarPhase(null); syncSkyPop(); } }, "Live Clock")),
        slider),
      h("div.rl-sky-fx",
        h("button.rl-fx-btn", { type: "button", onclick: () => { blip(); if (rx.triggerLightning) rx.triggerLightning(); } }, "⚡ Lightning Flash"),
        h("button.rl-fx-btn", { type: "button", onclick: () => { blip(); if (!snd.on()) { snd.toggle(); sndB.setAttribute("aria-pressed", "true"); sndB.replaceChildren(icon("speaker", 15)); } setTimeout(() => snd.strike(1), 120); } }, "🔔 Tower Chime")),
      h("div.rl-sky-scrub",
        h("div.rl-sky-scrub-top",
          h("span", "Town Soundscape"),
          h("small.rl-sky-clock", snd.on() ? ((snd.state().playing || []).slice(0, 3).join(" · ") || "Warming outdoor IR…") : "Muted")),
        h("input.rl-sky-range", {
          type: "range", min: "10", max: "100", value: String(Math.round((snd.volume ? snd.volume() : 0.62) * 100)),
          "aria-label": "Town ambient soundscape volume",
          oninput: (e) => {
            if (!snd.on()) { snd.toggle(true); sndB.setAttribute("aria-pressed", "true"); sndB.replaceChildren(icon("speaker", 15)); }
            if (snd.setVolume) snd.setVolume(Number(e.target.value) / 100);
          },
        }))
    );
  }
  skyB.classList.toggle("pinned", getSavedPlatePin() !== "auto");

  /* Autopilot Aerial Tour button */
  const tourB = h("button.rl-tool-btn.rl-tour-btn", {
    type: "button", "aria-pressed": "false", "aria-label": "Autopilot valley flyover tour",
    title: "Autopilot Tour: glide across the valley from pillar to pillar",
    onclick: () => { blip(); const on = rx.toggleTour ? rx.toggleTour() : false; tourB.setAttribute("aria-pressed", String(on)); tourB.classList.toggle("on", on); },
  }, h("span.rl-tool-ic", "◎"), h("span.rl-tool-txt", "Tour"));
  rx.ontourchange = (on) => { tourB.setAttribute("aria-pressed", String(on)); tourB.classList.toggle("on", on); };

  /* 3D Reactor + Levels switchers */
  const toReactor = h("button.rl-tool-btn.rl-3d-btn", {
    type: "button", "aria-label": "3D Orbital Synapse Reactor", title: "Switch to 3D Orbital & Hex Reactor",
    onclick: () => { tick(); done(); setHomeMode("reactor"); },
  }, h("span.rl-tool-ic", "◈"), h("span.rl-tool-txt", "3D"));
  const toMenu = h("button.mn-back.rl-levels", {
    type: "button", "aria-label": "Levels: the game menu", title: "Levels: AAA painted world switcher",
    onclick: () => { tick(); done(); setHomeMode("menu"); },
  }, icon("grid", 14), h("span.rl-tool-txt", "Levels"));

  /* Floating Domain Spotlight Bar (above dock when at rest) */
  const domBar = h("div.rl-domains", { role: "toolbar", "aria-label": "Spotlight pillar domain" },
    ...PILLAR_DOMAINS.map((d) => h("button.rl-dom-pill" + (d.id === "all" ? ".on" : ""), {
      type: "button", dataset: { dom: d.id },
      onclick: () => {
        tick();
        if (rx.setDomain) rx.setDomain(d.id);
        domBar.querySelectorAll(".rl-dom-pill").forEach((b) => b.classList.toggle("on", b.dataset.dom === d.id));
      },
    }, d.id === "all" ? "All" : d.short)));

  put(root, rx, chip, h("div.rl-tools", sndB, skyB, tourB, toReactor, toMenu), skyPop, domBar);
  rx.fit();
  addEventListener("deck:weather", onWx);
  document.body.classList.add("town-home");
  const done = () => { removeEventListener("deck:weather", onWx); document.body.classList.remove("town-home"); snd.cleanup(); if (rx.cleanup) rx.cleanup(); };
  done.refresh = onWx;
  return done;
}
