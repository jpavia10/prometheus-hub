import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const cockpitSrc = readFileSync(new URL('../../kit/homestead-cockpit.js', import.meta.url), 'utf8');
const calcSrc = readFileSync(new URL('../../pillars/quartermaster/calc.js', import.meta.url), 'utf8');

function runQuartermasterCockpit(initialStorage = {}, opts = {}) {
  const store = new Map(Object.entries(initialStorage));
  const canvasTexts = [];
  const canvasCalls = [];
  const canvasW = opts.width || 600;
  let pendingTimer = null;

  function makeEl(tag) {
    const el = {
      nodeType: 1,
      tagName: tag.toUpperCase(),
      className: '',
      style: {},
      attrs: {},
      children: [],
      textContent: '',
      width: canvasW,
      height: 186,
      parentNode: null,
      classList: {
        _set: new Set(),
        toggle(c, force) { if (force === undefined) { this._set.has(c) ? this._set.delete(c) : this._set.add(c); } else if (force) this._set.add(c); else this._set.delete(c); },
        contains(c) { return this._set.has(c); }
      },
      addEventListener() {},
      querySelector() { return null; },
      setAttribute(k, v) { this.attrs[k] = String(v); },
      getAttribute(k) { return this.attrs[k] ?? null; },
      appendChild(ch) { this.children.push(ch); ch.parentNode = this; return ch; },
      insertBefore(ch, ref) { const i = this.children.indexOf(ref); if (i >= 0) this.children.splice(i, 0, ch); else this.children.unshift(ch); ch.parentNode = this; return ch; },
      replaceChildren(...kids) { this.children = []; for (const k of kids) this.appendChild(k); },
      get firstChild() { return this.children[0] || null; },
      getBoundingClientRect() { return { width: canvasW, height: 186 }; },
      getContext() {
        return {
          setTransform() {}, clearRect() {}, beginPath() {}, roundRect() {},
          moveTo() {}, lineTo() {}, stroke() {}, fill() {}, setLineDash() {},
          measureText(t) { return { width: String(t).length * 6.8 }; },
          fillText(t, x, y) { canvasTexts.push(String(t)); canvasCalls.push({ text: String(t), x, y }); },
          strokeStyle: '', fillStyle: '', font: '', textAlign: 'left'
        };
      }
    };
    return el;
  }

  const app = makeEl('main');
  const htmlEl = makeEl('html');
  const bodyEl = makeEl('body');
  bodyEl.dataset = { pillar: 'quartermaster' };
  const doc = {
    documentElement: htmlEl,
    body: bodyEl,
    head: makeEl('head'),
    createElement: (tag) => makeEl(tag),
    createTextNode: (t) => ({ nodeType: 3, textContent: String(t) }),
    getElementById: (id) => (id === 'app' ? app : null),
    querySelector: (sel) => (sel === '#app' ? app : null)
  };

  const sandbox = {
    document: doc,
    devicePixelRatio: 1,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k)
    },
    addEventListener() {},
    setTimeout(fn) { pendingTimer = fn; return 1; },
    console, Math, Number, String, Array, Object, JSON, Date, RegExp, Set, Map, isFinite
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  runInNewContext(calcSrc, sandbox);
  if (opts.setupCalc) opts.setupCalc(sandbox.QM_CALC);
  runInNewContext(cockpitSrc, sandbox);
  if (pendingTimer) pendingTimer();

  function findReadout(node) {
    if (!node) return null;
    if (node.className && node.className.includes('pk-cp-readout')) return node;
    for (const ch of node.children || []) {
      const hit = findReadout(ch);
      if (hit) return hit;
    }
    return null;
  }

  const note = findReadout(app);
  return { canvasTexts, canvasCalls, noteText: note ? note.textContent : '' };
}

test('Quartermaster cockpit shows honest empty state with zero invented figures when no stops are saved', () => {
  const { canvasTexts, noteText } = runQuartermasterCockpit({});
  const combined = canvasTexts.join('\n') + '\n' + noteText;
  assert.doesNotMatch(combined, /BUNDLED VALLEY RUN WINS/i, 'must not show invented valley-run win verdict');
  assert.doesNotMatch(combined, /54\.97|24\.03|\$79|88 mi/i, 'must not show invented dollar/mileage figures');
  assert.doesNotMatch(combined, /Sorento Hybrid/i, 'must not hardcode Sorento Hybrid');
  assert.match(combined, /No valley stops queued/i, 'must show honest empty state');
});

test('Quartermaster cockpit computes real corridor run from saved open stops and ignores done stops', () => {
  const stops = [
    { id: '1', item: 'Lumber', corridor: 'bakersfield', store: 'Home Depot', qty: 2, done: false },
    { id: '2', item: 'Groceries', corridor: 'bakersfield', store: 'Costco', qty: 1, done: false },
    { id: '3', item: 'Old errand', corridor: 'valencia', store: 'Target', qty: 1, done: true }
  ];
  const { canvasTexts, noteText } = runQuartermasterCockpit({
    'prometheus.quartermaster.stops': JSON.stringify(stops)
  });
  const combined = canvasTexts.join('\n') + '\n' + noteText;
  assert.match(combined, /2 open stops on Bakersfield/i, 'must count only the 2 open Bakersfield stops');
  assert.match(combined, /84 mi/i, 'must use real Bakersfield corridor round-trip miles (84 mi)');
  assert.doesNotMatch(combined, /Sorento Hybrid/i, 'must not hardcode vehicle name');
  assert.doesNotMatch(combined, /No valley stops queued/i, 'must not show empty state when real stops exist');
});

test('Quartermaster bundled verdict fits a 384 px phone canvas without cutting figures mid-number', () => {
  const stops = [
    { id: '1', item: 'Lumber', corridor: 'longrun', store: 'Yard', qty: 2, done: false },
    { id: '2', item: 'Hardware', corridor: 'longrun', store: 'Supply', qty: 1, done: false },
    { id: '3', item: 'Pantry', corridor: 'longrun', store: 'Wholesale', qty: 3, done: false }
  ];
  const canvasW = 336;
  const maxW = canvasW - 44;
  let expectedEv = null;
  const { canvasCalls } = runQuartermasterCockpit(
    { 'prometheus.quartermaster.stops': JSON.stringify(stops) },
    {
      width: canvasW,
      setupCalc(calc) {
        calc.CORRIDORS.push({
          id: 'longrun',
          name: 'Greater Los Angeles Metropolitan Basin Valley Run (I-5 South)',
          roundTripMiles: 1248,
          elevDropFt: 3900,
          hubs: 'Specialty Suppliers'
        });
        expectedEv = calc.evaluateRun({ corridorId: 'longrun', mpg: 36, stopCount: 3 });
      }
    }
  );
  const verdictCalls = canvasCalls.filter((c) => c.y >= 136);
  assert.ok(verdictCalls.length >= 1, 'verdict box must draw at least one line');
  for (const c of verdictCalls) {
    assert.ok(c.text.length * 6.8 <= maxW, `line overflows 384px phone box (${Math.round(c.text.length * 6.8)}px > ${maxW}px): ${c.text}`);
  }
  const joined = verdictCalls.map((c) => c.text).join(' ');
  assert.ok(joined.includes('1248 mi'), `four-digit miles must not be cut: ${joined}`);
  assert.ok(joined.includes('$' + expectedEv.tripCost.toFixed(2)), `trip cost must not be cut: ${joined}`);
  assert.ok(joined.includes('$' + expectedEv.bundleSavings.toFixed(2)), `bundle savings must not be cut: ${joined}`);
  assert.match(joined, /est\./, `estimated figures must stay labeled est.: ${joined}`);
});

test('QM_CALC honors explicit zero wearPerMile and guards non-numeric inputs against NaN', () => {
  const sandbox = { globalThis: {} };
  sandbox.globalThis.globalThis = sandbox.globalThis;
  runInNewContext(calcSrc, sandbox);
  const C = sandbox.globalThis.QM_CALC;

  const zeroWear = C.evaluateRun({ corridorId: 'bakersfield', mpg: 36, gasPrice: 4.85, wearPerMile: 0, shippingFee: 12.99, stopCount: 1 });
  assert.equal(zeroWear.wearCost, 0, 'explicit wearPerMile: 0 must not fall back to 0.14');
  assert.equal(zeroWear.tripCost, zeroWear.fuelCost);

  const fit = C.lumberFitCheck({ lengthFt: 10, qty: 40, lbsEach: 25, occupantLbs: -200, payloadCapLbs: 'bad' });
  assert.equal(fit.payloadCapLbs, 1140);
  assert.equal(fit.totalLbs, 1000);
  assert.equal(fit.tripsNeeded, 1);

  const wp = C.waterAndPowerAutonomy({ gallons: '', bankWh: 'bad', dailyLoadWh: 'bad' });
  assert.ok(Number.isFinite(wp.waterDays) && Number.isFinite(wp.usableWh) && Number.isFinite(wp.powerHours) && Number.isFinite(wp.powerDays));
  const psi = C.coldTirePsiAdjust({ valleyTempF: 'bad', mountainTempF: '' });
  assert.ok(Number.isFinite(psi.expectedColdPsi) && Number.isFinite(psi.setAtWarmPsi));
  const ice = C.blackIceRisk({ tempF: 'bad', dewPointF: '' });
  assert.ok(Number.isFinite(ice.spreadF));
});
