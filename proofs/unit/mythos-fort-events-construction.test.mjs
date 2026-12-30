/* NEON-FIX-01 (Event Accessibility & Persistent History) and NEON-FIX-03 (Construction Transparency) regression tests. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Realm, costOf } from "../../pillars/mythos/fort/js/realm.js";
import { Haul, haulSpeed } from "../../pillars/mythos/fort/js/haul.js";
import { Villagers } from "../../pillars/mythos/fort/js/villagers.js";
import { Court } from "../../pillars/mythos/fort/js/court.js";
import { Voice, roost } from "../../pillars/mythos/fort/js/warn.js";
import { constructionReport, buildReadout, deliveryLine, bring } from "../../pillars/mythos/fort/js/foreman.js";
import { goodsOf } from "../../pillars/mythos/fort/js/goods.js";
import { FOOT, footFor, tilesOf } from "../../pillars/mythos/fort/js/pieces.js";

let seq = 0;
const B = (type, x, y, o = {}) => ({
  id: "ec" + seq++,
  owner: "joseph",
  type,
  x,
  y,
  rotation: 0,
  level: 1,
  ...(FOOT[type] ? { foot: footFor(type, o.rotation || 0) } : {}),
  ...o
});

function world(blocks) {
  const w = {
    list: blocks,
    plot: { x0: 2125, y0: 2125 },
    camp: [2500, 2500],
    town: () => w.list,
    at: null,
    index() {
      const m = new Map();
      for (const b of w.list) {
        for (const [x, y] of tilesOf(b)) {
          const k = x + "," + y;
          const s = m.get(k);
          s ? s.push(b) : m.set(k, [b]);
        }
      }
      w.at = m;
      w.of = w.list;
    },
    get(x, y) {
      if (w.of !== w.list) w.index();
      return w.at.get(Math.floor(x) + "," + Math.floor(y)) || [];
    },
    name: (x, y) => {
      const s = w.get(x, y);
      return s.length ? s[s.length - 1].type : "";
    },
    wet: () => false,
    steep: () => false
  };
  return w;
}

test("NEON-FIX-01: toast layer sits above open side toolbar in CSS and perch avoids #side", () => {
  const css = readFileSync(new URL("../../pillars/mythos/fort/fort.css", import.meta.url), "utf8");
  const warnSrc = readFileSync(new URL("../../pillars/mythos/fort/js/warn.js", import.meta.url), "utf8");
  const toastMatches = [...css.matchAll(/#toast\{z-index:(\d+)\}/g)].map((m) => Number(m[1]));
  const sideMatch = css.match(/#side\[data-open\]\{z-index:(\d+)\}/);
  assert.ok(toastMatches.length >= 1 && sideMatch);
  const effectiveToastZ = toastMatches[toastMatches.length - 1];
  const sideZ = Number(sideMatch[1]);
  assert.ok(effectiveToastZ > sideZ, `toast z-index (${effectiveToastZ}) must exceed #side[data-open] (${sideZ})`);
  assert.match(warnSrc, /"#side"/, "perch() must include #side as an obstacle");

  // Mobile roost keeps toast clear of overlapping top & bottom chrome
  const q = roost(300, 52, 390, 844, [{ left: 0, right: 390, top: 680, bottom: 844 }], [{ left: 0, right: 390, top: 0, bottom: 160 }], false);
  assert.equal(q.at, "above");
  assert.ok(q.up >= 844 - 680 + 10);
});

test("NEON-FIX-01: Voice maintains persistent event history and recovers missed actionable events", () => {
  const origAdd = globalThis.addEventListener;
  globalThis.addEventListener = () => {};
  try {
    let triggered = 0;
    const fakeToast = {
      classList: {
        _s: new Set(),
        contains(k) { return this._s.has(k); },
        add(...ks) { ks.forEach((k) => this._s.add(k)); },
        remove(...ks) { ks.forEach((k) => this._s.delete(k)); },
        toggle(k, v) { v ? this._s.add(k) : this._s.delete(k); }
      },
      style: { _p: {}, getPropertyValue(k) { return this._p[k] || ""; }, setProperty(k, v) { this._p[k] = v; } },
      dataset: {},
      replaceChildren() {},
      getBoundingClientRect() { return { width: 200, height: 48 }; },
      parentNode: null
    };
    const v = new Voice({
      $: () => fakeToast,
      el: (tag, attrs, ...kids) => ({ tag, attrs, kids }),
      boxes: () => [],
      test: true
    });
    v.perch = () => {};
    v.say("A family asks for a well.", 5500, "Hear them", () => { triggered++; });
    v.say("Timber shipment stored.", 4000);

    const hist = v.history();
    assert.equal(hist.length, 2);
    assert.equal(hist[0].text, "Timber shipment stored.");
    assert.equal(hist[1].text, "A family asks for a well.");
    assert.equal(hist[1].hasAction, true);

    const pending = v.pendingActions();
    assert.equal(pending.length, 1);
    assert.equal(v.triggerEvent(pending[0].id), true);
    assert.equal(triggered, 1);
    assert.equal(v.pendingActions().length, 0, "triggered event no longer pending");
  } finally {
    globalThis.addEventListener = origAdd;
  }
});

test("NEON-FIX-01: Court persists event history and clear outcomes across save/restore and exposes pending()", () => {
  const blocks = [
    B("house", 2500, 2500), B("house", 2504, 2500), B("house", 2508, 2500),
    B("house", 2512, 2500), B("house", 2516, 2500), B("well", 2506, 2504)
  ];
  const w = world(blocks);
  const r = new Realm(w);
  r.people = new Villagers(r, null, 1e12);
  r.census();
  const court = new Court(r, null, 1e12);
  const opened = court.open("quarrel") || court.open();
  assert.ok(opened, "court case opened");
  assert.equal(court.pending().k, opened.k);

  const choiceKey = opened.opts[opened.opts.length - 1].k;
  const err = court.decide(choiceKey);
  assert.equal(err, "");
  assert.equal(court.pending(), null);
  assert.equal(court.history.length, 1);
  assert.equal(court.history[0].k, opened.k);
  assert.ok(court.history[0].outcome.length > 0);

  const saved = JSON.parse(JSON.stringify(court.save()));
  const court2 = new Court(r, saved, 1e12 + 5000);
  assert.equal(court2.history.length, 1);
  assert.equal(court2.history[0].outcome, court.history[0].outcome);
});

test("NEON-FIX-03: constructionReport exposes missing materials, assigned workers, active deliveries, and delay reasons while preserving buildReadout", () => {
  const wh = B("warehouse", 2504, 2500, { level: 1 });
  const hs = B("house", 2516, 2500, { level: 1 });
  const w = world([wh, hs]);
  const r = new Realm(w);
  const haul = new Haul(r);
  r.census();

  const cost = costOf("house", 1);
  assert.ok(r.pay(cost, 1, "house"));
  const wk = (r.works[hs.id] = { k: "up", t: 0, T: 60, hands: 1, eta: 0, wait: 1 });
  haul.bill(wk, goodsOf(cost, "house"));
  wk.got.stone = 20;

  // Add an active cart in transit with 40 stone
  haul.hands.push({
    id: 7, cart: true, x: 2510, y: 2500, a: 0, st: "carry",
    w: hs.id, load: { stone: 40 }, drops: [{ id: hs.id, load: { stone: 40 }, yard: [2516, 2500] }],
    path: { P: [[2510, 2500], [2516, 2500]], D: [0, 6], L: 6 }, s: 1, t: 0, walked: 1
  });

  const rep = constructionReport(r, hs.id, wk);
  assert.equal(rep.status, "short");
  assert.equal(rep.workers.assigned, 1);
  assert.ok(rep.workers.required >= 1);
  assert.equal(rep.deliveries.length, 1);
  assert.equal(rep.deliveries[0].carrierType, "cart");
  assert.equal(rep.deliveries[0].state, "in_transit");
  assert.equal(rep.deliveries[0].load.stone, 40);
  assert.ok(rep.deliveries[0].etaSeconds > 0);

  const stoneMat = rep.materials.find((m) => m.good === "stone");
  assert.ok(stoneMat);
  assert.equal(stoneMat.delivered, 20);
  assert.equal(stoneMat.inTransit, 40);
  assert.equal(stoneMat.remaining, stoneMat.required - 20);
  assert.match(rep.reason, /Waiting for/);

  // Existing Astra buildReadout still works intact
  const readout = buildReadout(r, hs.id, null, haul.hands[0]);
  assert.equal(readout.length, 2);
  assert.match(readout[0], /Cart on the way/);
});

test("The selected site shows only its own goods and never quotes a different unloading stop",()=>{
  const a=B("house",2511,2503),b=B("house",2515,2503);
  const r=new Realm(world([a,b])),H=new Haul(r);
  r.census();
  for(const t of [a,b]){
    const job=r.works[t.id]={k:"up",t:0,T:30,hands:1,men:3,wait:1};
    H.bill(job,{stone:60});
  }
  const h={id:31,cart:true,st:"go",w:a.id,x:2501,y:2501,s:3,t:1.6,
    load:{stone:45},path:{L:17},drops:[{id:a.id,load:{stone:25}},{id:b.id,load:{stone:20}}]};
  H.hands.push(h);
  const read=()=>constructionReport(r,b.id),item=x=>x.materials.find(m=>m.good==="stone");
  for(const st of ["go","load","carry","drop"]){
    h.st=st;
    const pre=JSON.stringify([r.works,h,r.res]);
    const report=read(),d=report.deliveries[0],m=item(report),row=deliveryLine(d);
    assert.equal(report.workers.required,3);
    assert.deepEqual(d.load,{stone:20});
    assert.equal(d.etaSeconds,null);
    assert.equal(d.stopsAhead,1);
    assert.equal(row.carrier,"Cart 31");
    assert.match(row.cargo,/20 stone/);
    assert.doesNotMatch(row.phase,/to site|Unloading/);
    assert.equal(m.delivered+m.inTransit+m.pendingPickup+m.booked,60);
    if(st==="go"||st==="load"){
      assert.equal(m.inTransit,0);
      assert.equal(m.booked,20);
    }else{
      assert.equal(m.inTransit,20);
      assert.equal(m.booked,0);
      assert.match(row.phase,/1 stop first/);
      assert.match(bring(r,b.id,r.works[b.id],"stone"),/after earlier stops/);
    }
    assert.equal(JSON.stringify([r.works,h,r.res]),pre);
  }
  h.drops.shift();h.w=b.id;h.st="carry";h.load={stone:20};
  const direct=read().deliveries[0];
  assert.equal(direct.etaSeconds,Math.ceil(14/haulSpeed(r,h)));
  assert.match(deliveryLine(direct).phase,/to site/);
  h.st="drop";
  assert.equal(deliveryLine(read().deliveries[0]).phase,"Unloading · 2s left");
  h.st="back";
  assert.equal(read().deliveries.length,0);
});

test("Delivery estimates use the movement multipliers for paved roads, rain, boots and improved carts",()=>{
  const R={w:{paved:()=>false},mud:.8,kit:{carts:1},comforts:{stride:()=>1.1}};
  const h={st:"carry",cart:true};
  const close=n=>assert.ok(Math.abs(haulSpeed(R,h)-n)<1e-9);
  close(1.05*1.12*.76*.92);
  R.w.paved=()=>true; close(1.05*1.12*1.7*.92);
  h.cart=false; close(1.15*1.35*1.1*.92);
  h.st="go";close(1.15*1.35*1.1*1.12);
});

import { newsCount, pendingNews } from "../../pillars/mythos/fort/js/townnews.js";

test("Town news shows live choices only and rejects a later hearing or trading party on the same route",()=>{
  const R={
    court:{on:{t:"A quarrel over a fence"},history:[{title:"Already settled"}]},
    foe:{st:"offer",guest:{},name:"Visitor"},
    traders:{
      runs:{east:{k:3,st:"here"},south:{k:1,st:"gone"}},
      here(){return this.runs.east.st==="here"?[{who:"east",k:this.runs.east.k}]:[];}
    }
  };
  const list=pendingNews(R);
  assert.equal(newsCount(R),3);
  assert.deepEqual(list.map(n=>n.kind),["court","offer","trade"]);
  assert.ok(list.every(n=>n.active()));
  R.court.on={t:"Another case"};
  R.foe.guest={};
  R.traders.runs.east={k:4,st:"here"};
  assert.ok(list.every(n=>!n.active()));
  const next=pendingNews(R);
  R.court.on=null;
  R.foe.st="sworn";
  R.traders.runs.east.st="gone";
  assert.equal(newsCount(R),0);
  assert.deepEqual(pendingNews(R),[]);
  assert.ok(next.every(n=>!n.active()));
  assert.equal(newsCount({}),0);
  assert.deepEqual(pendingNews({}),[]);
});
