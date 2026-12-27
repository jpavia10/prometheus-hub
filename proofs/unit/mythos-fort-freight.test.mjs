import test from 'node:test';
import assert from 'node:assert/strict';
import { freight, transfer, handoffs, pads, stage } from '../../pillars/mythos/fort/js/freight.js';
import { gauge } from '../../pillars/mythos/fort/js/stockyard.js';
import { rig } from '../../pillars/mythos/fort/js/traffic.js';
import { CART, LIE } from '../../pillars/mythos/fort/js/haul.js';

const count=(p,g)=>p.filter(r=>r[0]===g).length;
const main=['logs','beams','planks','stone','iron'];
test('a single delivered piece stays the same size as the stockyard model',()=>{
  for (const g of main) {
    const {kit,scale,pitch,rise}=gauge(g);
    assert.ok(rig(kit));
    for (const n of [1,2,24,70,159,CART]) {
      const cargo=freight({[g]:n});
      assert.equal(cargo.length,n);
      const slots=new Set();
      for(const [good,x,z,h,name,k] of cargo) {
        assert.equal(good,g);assert.equal(name,kit);assert.equal(k,scale);
        assert.ok(Math.abs(x)+pitch/2<=.095&&Math.abs(z)<.22&&h+rise<.38);
        const key=[x,z,h].join();assert.ok(!slots.has(key));slots.add(key);
      }
    }
    for (const n of [1,70,160,LIE]) {
      const seen=new Set();
      stage({[g]:n},(model,x,z,h,k,i)=>{
        assert.equal(model,kit);assert.equal(k,scale);
        assert.ok(Math.abs(x)+pitch/2<.48&&Math.abs(z)<.48&&h<.41,g+' '+[x,z,h]);
        const coord=y=>[x,z,y.toFixed(4)].join();
        if(h>.0211)assert.ok(seen.has(coord(h-rise)),g+' unsupported layer '+i);
        assert.ok(!seen.has(coord(h)));seen.add(coord(h));
      });
      assert.equal(seen.size,n);
    }
  }
  assert.ok(rig("stage_skid"));
});
test('a route keeps every later stop aboard during the first unload',()=>{
  const h={cart:true,st:'drop',load:{stone:24,beams:70,planks:66},w:'wall',
    drops:[{id:'wall',load:{stone:24,beams:15}},{id:'hall',load:{beams:55,planks:66}}]};
  const source=JSON.stringify(h.load);
  for(let i=0;i<=100;i++) {
    h.t=2-i/50;
    const {list,shifted}=transfer(h);
    assert.ok(count(list,'beams')>=55);assert.equal(count(list,'planks'),66);
    for(const g in h.load) assert.equal(count(list,g)+(shifted[g]||0),h.load[g]);
  }
  assert.deepEqual(transfer(h).shifted,{beams:15,stone:24});
  assert.equal(JSON.stringify(h.load),source);
});
test('the same transfer frame credits the pads and debits stores before booking, without mutating the simulation',()=>{
  const stop={cart:true,st:'drop',w:'x',load:{stone:40},t:1};
  const H={R:{works:{x:{}}},hands:[stop,{...stop},{...stop,st:'load',t:1.2}]};
  const frozen=JSON.stringify(H),{at,carts,stores}=handoffs(H);
  assert.equal(at.get('x').stone,80-carts.get(stop).length*2);
  assert.equal(-stores.stone,carts.get(H.hands[2]).length);
  assert.equal(JSON.stringify(H),frozen);
  assert.ok(Object.keys(pads).length>=5);
});
