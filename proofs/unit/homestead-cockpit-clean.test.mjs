import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const cockpitSrc = readFileSync(new URL('../../kit/homestead-cockpit.js', import.meta.url), 'utf8');

const PILLARS = ['hearth', 'bastion', 'aether', 'garage', 'quartermaster'];

const FORBIDDEN_STRINGS = [
  '4,632 ft',
  '200A',
  'NEC 80%: 160A',
  'Loft & Roofline',
  'skylight seals',
  'Starlink',
  'mini-split',
  'PEX',
  'Wolfgang',
  '4 Cats',
  '4 cat carriers',
  'BVS',
  'Gate / 202',
  'Hwy 202',
  'SR-58',
  'Woodford-Tehachapi',
  '114"',
  '43.5"',
  '23 Nm',
  '27mm',
];

function makeDomEnv(pillar, initialStorage = {}) {
  const store = new Map(Object.entries(initialStorage));
  const canvasTexts = [];
  const timers = [];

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
      height: 190,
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
        for (const fn of (listeners.get(ev) || [])) fn(payload);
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
      get innerHTML() { return ''; },
      set innerHTML(_) { this.children = []; },
      getBoundingClientRect() { return { left: 0, top: 0, width: 600, height: 190 }; },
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
  };

  const sandbox = {
    document,
    window: null,
    localStorage: {
      getItem(k) { return store.has(k) ? store.get(k) : null; },
      setItem(k, v) { store.set(k, String(v)); },
    },
    setTimeout(fn) { timers.push(fn); return timers.length; },
    clearTimeout() {},
    Number, String, Array, Object, Math, Date, JSON, RegExp, Error,
  };
  sandbox.window = Object.assign(sandbox, {
    devicePixelRatio: 1,
    addEventListener() {},
  });

  runInNewContext(cockpitSrc, sandbox, { filename: 'kit/homestead-cockpit.js' });
  while (timers.length) timers.shift()();

  return {
    app,
    canvasTexts,
    getDomText: () => collectText(app).join('\n'),
    getAllText: () => collectText(app).join('\n') + '\n' + canvasTexts.join('\n'),
  };
}

for (const pillar of PILLARS) {
  test(`homestead cockpit (${pillar}) mounts cleanly without InvalidCharacterError`, () => {
    const res = makeDomEnv(pillar);
    const deck = res.app.querySelector('.pk-cockpit-deck');
    assert.ok(deck, `${pillar} should mount .pk-cockpit-deck`);
    assert.ok(res.getDomText().trim().length > 0, `${pillar} should render DOM text`);
    assert.ok(res.canvasTexts.length > 0, `${pillar} should draw canvas text`);
  });

  test(`homestead cockpit (${pillar}) renders no removed invented or wrong-town strings`, () => {
    const res = makeDomEnv(pillar);
    // Exercise interactive pill buttons (including Garage MT-07 toggle and Bastion scenarios)
    const buttons = res.app.querySelectorAll('button');
    for (const btn of buttons) {
      btn.dispatch('click');
    }
    const allText = res.getAllText();
    for (const forbidden of FORBIDDEN_STRINGS) {
      assert.ok(
        !allText.includes(forbidden),
        `${pillar} must not render invented/wrong-town string ${JSON.stringify(forbidden)}`
      );
    }
  });
}

test('hearth cockpit uses repo-grounded 100A panel and Second Floor deck cutaway', () => {
  const res = makeDomEnv('hearth');
  const all = res.getAllText();
  assert.match(all, /100A/);
  assert.match(all, /Second Floor/);
  assert.match(all, /Example/i);
});

test('bastion cockpit uses Frazier Park corridor and example scenario framing', () => {
  const res = makeDomEnv('bastion');
  const all = res.getAllText();
  assert.match(all, /Frazier Park/);
  assert.match(all, /Tejon Pass/);
  assert.match(all, /Example/i);
});

test('aether cockpit reads saved prometheus.aether.solar config when present', () => {
  const res = makeDomEnv('aether', {
    'prometheus.aether.solar': JSON.stringify({ arrayW: 600, bankWh: 3072 }),
  });
  const all = res.getAllText();
  assert.match(all, /600 W/);
  assert.match(all, /3072/);
});

test('garage cockpit shows repo-verified Sorento 35 PSI and MT-07 105 N·m / 51–56 mm specs', () => {
  const res = makeDomEnv('garage');
  assert.match(res.getAllText(), /35 PSI/);
  const mtBtn = res.app.querySelectorAll('button').find((b) => /MT-07/.test(b.textContent || (b.children[0]?.textContent || '')));
  assert.ok(mtBtn, 'MT-07 button should exist');
  mtBtn.dispatch('click');
  const all = res.getAllText();
  assert.match(all, /105 N·m/);
  assert.match(all, /51–56 mm/);
});

test('quartermaster cockpit keeps honest empty state and clean badge', () => {
  const res = makeDomEnv('quartermaster');
  const all = res.getAllText();
  assert.match(all, /Local Stock & Stops/);
  assert.match(all, /No stock items logged yet/);
});
