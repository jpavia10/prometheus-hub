import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const cockpitSrc = readFileSync(new URL('../../kit/journey-craft-cockpit.js', import.meta.url), 'utf8');
const odysseyDataSrc = readFileSync(new URL('../../pillars/odyssey/odyssey-data.js', import.meta.url), 'utf8');

const PILLARS = ['odyssey', 'forge', 'foundry'];

const FORBIDDEN_STRINGS = [
  'BVS',
  "4,632'",
  '4,632 ft',
  'PEX',
  'Wolfgang',
  '4 Cats',
  '19 Trips',
  '55 Places',
  '7,310 mi',
  '6,340 mi',
  '17h air',
  '2h I-5 S',
  '29 Queues',
  '79✓',
  '57 open',
  '54✓',
  '43✓',
];

function makeDomEnv(pillar, opts = {}) {
  const canvasTexts = [];
  const intervals = [];

  function makeEl(tag) {
    const listeners = new Map();
    const classes = new Set();
    const el = {
      tagName: String(tag || 'div').toUpperCase(),
      nodeType: 1,
      attrs: {},
      children: [],
      textContent: '',
      value: '',
      width: 600,
      height: 140,
      clientWidth: 600,
      parentNode: null,
      get className() { return Array.from(classes).join(' '); },
      set className(v) {
        classes.clear();
        String(v || '').split(/\s+/).filter(Boolean).forEach((c) => classes.add(c));
      },
      classList: {
        add(...cs) { cs.forEach((c) => classes.add(c)); },
        remove(...cs) { cs.forEach((c) => classes.delete(c)); },
        toggle(c, force) {
          const on = force === undefined ? !classes.has(c) : Boolean(force);
          if (on) classes.add(c); else classes.delete(c);
          return on;
        },
        contains(c) { return classes.has(c); },
      },
      setAttribute(k, v) {
        if (!/^[A-Za-z_:][A-Za-z0-9_.:-]*$/.test(String(k))) {
          const err = new Error(`InvalidCharacterError: Failed to execute 'setAttribute' on 'Element': '${k}' is not a valid attribute name.`);
          err.name = 'InvalidCharacterError';
          throw err;
        }
        this.attrs[k] = String(v);
      },
      getAttribute(k) { return this.attrs[k] ?? null; },
      addEventListener(ev, fn) {
        if (!listeners.has(ev)) listeners.set(ev, []);
        listeners.get(ev).push(fn);
      },
      dispatch(ev, payload = {}) {
        for (const fn of (listeners.get(ev) || [])) fn({ currentTarget: this, target: this, ...payload });
      },
      appendChild(ch) { this.children.push(ch); ch.parentNode = this; return ch; },
      insertBefore(ch, ref) {
        const i = this.children.indexOf(ref);
        if (i >= 0) this.children.splice(i, 0, ch);
        else this.children.unshift(ch);
        ch.parentNode = this;
        return ch;
      },
      replaceChildren(...kids) { this.children = []; for (const k of kids) this.appendChild(k); },
      get firstChild() { return this.children[0] || null; },
      getBoundingClientRect() { return { left: 0, top: 0, width: 600, height: 140 }; },
      querySelector(sel) {
        const want = sel.startsWith('.') ? sel.slice(1) : sel;
        const walk = (n) => {
          if (sel.startsWith('.') ? n.classList?.contains(want) : n.tagName === want.toUpperCase()) return n;
          for (const c of (n.children || [])) { const hit = walk(c); if (hit) return hit; }
          return null;
        };
        for (const c of this.children) { const hit = walk(c); if (hit) return hit; }
        return null;
      },
      querySelectorAll(sel) {
        const out = [];
        const want = sel.startsWith('.') ? sel.slice(1) : sel;
        const walk = (n) => {
          if (sel.startsWith('.') ? n.classList?.contains(want) : n.tagName === want.toUpperCase()) out.push(n);
          for (const c of (n.children || [])) walk(c);
        };
        walk(this);
        return out;
      },
      getContext() {
        return {
          setTransform() {},
          clearRect() {},
          beginPath() {},
          moveTo() {},
          lineTo() {},
          quadraticCurveTo() {},
          closePath() {},
          roundRect() {},
          rect() {},
          strokeRect() {},
          fillRect() {},
          arc() {},
          fill() {},
          stroke() {},
          setLineDash() {},
          measureText(s) { return { width: String(s).length * 6.8 }; },
          fillText(s) { canvasTexts.push(String(s)); },
        };
      },
    };
    return el;
  }

  function collectText(node, out = []) {
    if (!node) return out;
    if (node.nodeType === 3) { out.push(node.textContent || ''); return out; }
    if (node.textContent) out.push(node.textContent);
    for (const c of (node.children || [])) collectText(c, out);
    return out;
  }

  const app = makeEl('main');
  const document = {
    documentElement: makeEl('html'),
    body: Object.assign(makeEl('body'), { dataset: { pillar } }),
    getElementById(id) { return id === 'app' ? app : null; },
    createElement: makeEl,
    createTextNode(s) { return { nodeType: 3, textContent: String(s) }; },
    querySelectorAll() { return []; },
  };

  const sandbox = {
    document,
    window: null,
    setInterval(fn) { intervals.push(fn); return intervals.length; },
    clearInterval() {},
    Number, String, Array, Object, Math, Date, JSON, RegExp, Error,
  };
  sandbox.window = Object.assign(sandbox, {
    devicePixelRatio: 1,
    addEventListener() {},
    ...(opts.globals || {}),
  });

  if (opts.loadOdysseyData) {
    runInNewContext(odysseyDataSrc, sandbox, { filename: 'pillars/odyssey/odyssey-data.js' });
  }
  runInNewContext(cockpitSrc, sandbox, { filename: 'kit/journey-craft-cockpit.js' });

  return {
    app,
    canvasTexts,
    getDomText: () => collectText(app).join('\n'),
    getAllText: () => collectText(app).join('\n') + '\n' + canvasTexts.join('\n'),
  };
}

for (const pillar of PILLARS) {
  test(`journey-craft cockpit (${pillar}) mounts cleanly without InvalidCharacterError`, () => {
    const res = makeDomEnv(pillar, { loadOdysseyData: pillar === 'odyssey' });
    const deck = res.app.querySelector('.pk-cockpit-deck');
    assert.ok(deck, `${pillar} should mount .pk-cockpit-deck`);
    assert.ok(res.getDomText().trim().length > 0, `${pillar} should render DOM text`);
    assert.ok(res.canvasTexts.length > 0, `${pillar} should draw canvas text`);
  });

  test(`journey-craft cockpit (${pillar}) renders no removed invented or wrong-town strings`, () => {
    const res = makeDomEnv(pillar, { loadOdysseyData: pillar === 'odyssey' });
    for (const btn of res.app.querySelectorAll('button')) {
      btn.dispatch('click');
    }
    const slider = res.app.querySelector('input');
    if (slider) {
      slider.value = '7';
      slider.dispatch('input');
    }
    const allText = res.getAllText();
    for (const forbidden of FORBIDDEN_STRINGS) {
      assert.ok(
        !allText.includes(forbidden),
        `${pillar} must not render removed string ${JSON.stringify(forbidden)}`
      );
    }
  });
}

test('odyssey cockpit uses Frazier Park home and routes from ODYSSEY_DATA', () => {
  const res = makeDomEnv('odyssey', { loadOdysseyData: true });
  const all = res.getAllText();
  assert.match(all, /Frazier Park/);
  assert.match(all, /Bakersfield/);
  assert.match(all, /84 mi/);
  assert.match(all, /12 Places/);
  assert.doesNotMatch(all, /0 Seeded Trips/);
  assert.match(all, /Away Gate 0\/3/);
});

test('forge cockpit shows honest empty/loading state when no live snapshot is loaded', () => {
  const res = makeDomEnv('forge');
  const all = res.getAllText();
  assert.match(all, /No live Forge snapshot|Waiting for Forge snapshot/i);
});

test('forge cockpit renders live counts when window.FORGE.data() is populated', () => {
  const res = makeDomEnv('forge', {
    globals: {
      FORGE: {
        data: () => ({
          queueState: 'ok',
          scoreState: 'ok',
          snapshot: { sources: { queues: { read: 14, of: 14 } } },
          per: [
            { ai: 'Gemini', open: [{}, {}] },
            { ai: 'Claude', open: [{}] },
          ],
          scores: [{ ai: 'Gemini' }, { ai: 'Gemini' }, { ai: 'Claude' }],
          hubScores: [],
        }),
      },
    },
  });
  const all = res.getAllText();
  assert.match(all, /14 Queues · Live/);
  assert.match(all, /2✓ · 2 open/);
  assert.match(all, /1✓ · 1 open/);
});

test('foundry cockpit reads active drafting sheet and keeps TRL 7 clean', () => {
  const res = makeDomEnv('foundry', {
    globals: {
      FOUNDRY: {
        table: () => [{ t: 'Solar Ridge Beacon' }],
        focus: () => 0,
      },
    },
  });
  const slider = res.app.querySelector('input');
  slider.value = '7';
  slider.dispatch('input');
  const all = res.getAllText();
  assert.match(all, /Solar Ridge Beacon/);
  assert.match(all, /TRL 7 · Operational Field Test/);
});
