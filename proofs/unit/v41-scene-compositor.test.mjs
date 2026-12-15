import { test } from "node:test";
import assert from "node:assert/strict";
import { createPerformanceGovernor, mountScene, HIGH_BUDGET_MS } from "../../city-atlas/atmosphere/compositor.mjs";
import { createWorldDirector } from "../../kit/world-director.mjs";
import { getSceneProfile } from "../../city-atlas/atmosphere/catalog.mjs";

function makeFakeCanvas() {
  const listeners = new Map();
  let anims = [];
  const ctx = {
    save() {},
    restore() {},
    scale() {},
    translate() {},
    clip() {},
    fillRect() {},
    clearRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    closePath() {},
    stroke() {},
    arc() {},
    fill() {},
    drawImage() {},
    setTransform() {},
    createLinearGradient() {
      return { addColorStop() {} };
    },
    createRadialGradient() {
      return { addColorStop() {} };
    },
  };
  return {
    width: 100,
    height: 100,
    hidden: false,
    dataset: {},
    style: {},
    getContext: () => ctx,
    getAnimations: () => anims,
    animate: () => {
      const a = { paused: false, cancelled: false, pause() { this.paused = true; }, play() { this.paused = false; }, cancel() { this.cancelled = true; anims = anims.filter((x) => x !== a); } };
      anims.push(a);
      return a;
    },
    addEventListener(ev, fn) {
      if (!listeners.has(ev)) listeners.set(ev, new Set());
      listeners.get(ev).add(fn);
    },
    removeEventListener(ev, fn) {
      listeners.get(ev)?.delete(fn);
    },
    _listenerCount: () => [...listeners.values()].reduce((s, set) => s + set.size, 0),
    _emit(ev) { for (const fn of listeners.get(ev) || []) fn({ currentTarget: this, preventDefault() {} }); },
  };
}

function makeFakeContainer() {
  const oldLayer = { style: {}, getAnimations: () => [] };
  const nowLayer = { style: {}, getAnimations: () => [], animate: () => ({ cancel() {} }) };
  return {
    hidden: false,
    dataset: {},
    glass: { dataset: {}, style: {}, firstElementChild: oldLayer, lastElementChild: nowLayer },
    layer: makeFakeCanvas(),
    weather: makeFakeCanvas(),
  };
}

test("V4.1 §4.3 adaptive performance governor steps down after 2 slow windows and requires 10s hysteresis before upgrade", () => {
  let t = 0;
  const gov = createPerformanceGovernor({ tier: "high", now: () => t });
  assert.equal(gov.getState().dprScale, 1);

  // First 2s slow window (>22ms) — should NOT step down yet
  for (let i = 0; i < 6; i++) {
    t += 400;
    gov.record(HIGH_BUDGET_MS + 10, t);
  }
  assert.equal(gov.getState().dprScale, 1);

  // Second consecutive slow window -> steps down DPR by 0.25
  for (let i = 0; i < 6; i++) {
    t += 400;
    gov.record(HIGH_BUDGET_MS + 12, t);
  }
  assert.equal(gov.getState().dprScale, 0.75);

  // Two more slow windows -> reduces effect density by 25%
  for (let w = 0; w < 2; w++) {
    for (let i = 0; i < 6; i++) {
      t += 400;
      gov.record(HIGH_BUDGET_MS + 15, t);
    }
  }
  assert.equal(gov.getState().densityScale, 0.75);

  // Single fast window (<75% budget) must NOT oscillate back up before 10s
  for (let i = 0; i < 6; i++) {
    t += 400;
    gov.record(5, t);
  }
  assert.equal(gov.getState().densityScale, 0.75);

  // 10s+ sustained fast windows permit exactly one single step upgrade
  for (let w = 0; w < 5; w++) {
    for (let i = 0; i < 6; i++) {
      t += 400;
      gov.record(4, t);
    }
  }
  assert.equal(gov.getState().densityScale, 1.0);
  assert.equal(gov.getState().dprScale, 0.75, "at most one step upgrade per 10s window");
});

test("DES-13-HEARTH-06 & V4.1 §4.3: 20 mount/dispose cycles leave 0 leaked listeners, 0 RAFs, and zeroed 1x1 canvases", async () => {
  const dir = createWorldDirector({
    storage: null,
    initialPreview: { variant: "rain" },
    emitIntervalMs: 0,
  });
  const world = dir.createSceneReader();
  const profile = getSceneProfile("hearth");
  const dom = makeFakeContainer();

  for (let i = 0; i < 20; i++) {
    const ctrl = new AbortController();
    const m = await mountScene(dom, {
      profile,
      world,
      signal: ctrl.signal,
      assets: {
        glass: dom.glass,
        layer: dom.layer,
        weather: dom.weather,
        readView: () => ({ view: { x: 887, y: 443.5, s: 1 }, w: 1440, h: 900, reduced: false, plate: null }),
        locateHome() {},
      },
    });
    assert.equal(dom.hidden, false);
    m.pause();
    assert.equal(m.getMetrics().paused, true);
    m.resume();
    assert.equal(m.getMetrics().paused, false);
    ctrl.abort();
    assert.equal(m.getMetrics().dead, true);
    assert.equal(m.getMetrics().rafActive, false);
  }

  assert.equal(dom.layer._listenerCount(), 0, "0 leaked context listeners on layer");
  assert.equal(dom.weather._listenerCount(), 0, "0 leaked listeners on weather");
  assert.equal(dom.layer.width, 1);
  assert.equal(dom.layer.height, 1);
  assert.equal(dom.weather.width, 1);
  assert.equal(dom.weather.height, 1);
  dir.dispose();
});

test("Context-loss recovery & neutral-private-threshold fallback hide overlay cleanly without error", async () => {
  const dir = createWorldDirector({ storage: null, initialPreview: { variant: "dusk" }, emitIntervalMs: 0 });
  const dom = makeFakeContainer();
  const ctrl = new AbortController();
  const m = await mountScene(dom, {
    profile: getSceneProfile("hearth"),
    world: dir.createSceneReader(),
    signal: ctrl.signal,
    assets: {
      glass: dom.glass,
      layer: dom.layer,
      weather: dom.weather,
      readView: () => ({ view: { x: 887, y: 443.5, s: 1 }, w: 1440, h: 900, reduced: false, plate: null }),
      locateHome() {},
    },
  });
  assert.equal(dom.hidden, false);
  m.simulateContextLoss();
  assert.equal(dom.hidden, true);
  assert.equal(m.getMetrics().contextLost, true);
  m.simulateContextRestore();
  assert.equal(dom.hidden, false);
  assert.equal(m.getMetrics().contextLost, false);
  ctrl.abort();

  // Protected gateway (Midas) must stay hidden/neutral even if Explore dusk is requested
  const ctrl2 = new AbortController();
  const m2 = await mountScene(dom, {
    profile: getSceneProfile("midas"),
    world: dir.createSceneReader(),
    signal: ctrl2.signal,
    assets: {
      glass: dom.glass,
      layer: dom.layer,
      weather: dom.weather,
      readView: () => ({ view: { x: 887, y: 443.5, s: 1 }, w: 1440, h: 900, reduced: false, plate: null }),
      locateHome() {},
    },
  });
  assert.equal(dom.hidden, true);
  m2.dispose();
  dir.dispose();
});


test("missing camera, off and low-quality states do not retain a recurring frame", async () => {
  const raf = new Map();
  let next = 0;
  const oldRequest = globalThis.requestAnimationFrame;
  const oldCancel = globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame = fn => { const id = ++next; raf.set(id, fn); return id; };
  globalThis.cancelAnimationFrame = id => raf.delete(id);
  const dir = createWorldDirector({ storage: null, initialPreview: { variant: "rain" }, emitIntervalMs: 0 });
  const dom = makeFakeContainer();
  let view = { view: { x: 887, y: 443.5, s: 1 }, w: 1440, h: 900, reduced: false, plate: null };
  const ready = view;
  let m;
  try {
    m = await mountScene(dom, { profile: getSceneProfile("hearth"), world: dir.reader,
      assets: { glass: dom.glass, layer: dom.layer, weather: dom.weather, readView: () => view } });
    assert.equal(raf.size, 1, "animated public view has one scheduled frame");
    view = null;
    const [id, fn] = raf.entries().next().value;
    raf.delete(id); fn(performance.now() + 100);
    assert.equal(raf.size, 0, "missing camera must stop rather than schedule another frame");
    assert.equal(dom.hidden, true);
    assert.equal(dom.weather.getAnimations().length, 0);
    view = ready; m.project(); assert.equal(raf.size, 1);
    dir.controller.setPreferences({ ambience: "off" }); assert.equal(raf.size, 0); assert.equal(dom.hidden, true);
    dir.controller.setPreferences({ ambience: "quiet", tier: "low" });
    assert.equal(dom.hidden, false); assert.equal(raf.size, 0, "static low tier needs no steady RAF");
    dir.controller.setPreferences({ tier: "high" }); assert.equal(raf.size, 1);
    dir.controller.setAccessibility({ locked: true }); assert.equal(raf.size, 0); assert.equal(dom.hidden, true);
  } finally {
    m?.dispose(); dir.dispose();
    if (oldRequest === undefined) delete globalThis.requestAnimationFrame; else globalThis.requestAnimationFrame = oldRequest;
    if (oldCancel === undefined) delete globalThis.cancelAnimationFrame; else globalThis.cancelAnimationFrame = oldCancel;
  }
});

test("dual canvas context loss recovers only after both restore", async () => {
  const dir = createWorldDirector({ storage: null, initialPreview: { variant: "dusk" }, emitIntervalMs: 0 });
  const dom = makeFakeContainer();
  const m = await mountScene(dom, { profile: getSceneProfile("hearth"), world: dir.reader,
    assets: { glass: dom.glass, layer: dom.layer, weather: dom.weather,
      readView: () => ({ view: { x: 887, y: 443.5, s: 1 }, w: 1440, h: 900, reduced: false, plate: null }) } });
  try {
    dom.layer._emit("contextlost"); dom.weather._emit("contextlost");
    assert.equal(m.getMetrics().contextLost, true); assert.equal(dom.hidden, true);
    dom.layer._emit("contextrestored");
    assert.equal(m.getMetrics().contextLost, true); assert.equal(dom.hidden, true);
    dom.weather._emit("contextrestored");
    assert.equal(m.getMetrics().contextLost, false); assert.equal(dom.hidden, false);
  } finally { m.dispose(); dir.dispose(); }
  assert.equal(dom.weather._listenerCount(), 0); assert.equal(dom.layer._listenerCount(), 0);
});
