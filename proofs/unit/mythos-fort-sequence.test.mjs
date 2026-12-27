import test from "node:test";
import assert from "node:assert/strict";
import { plot, pack, unpack } from "../../pillars/mythos/fort/js/site.js";
const block = {plan:"210/111",level:4,face:0,x0:100,y0:101,carried:1};

test("fort126 • the joined L has a foundation before either roof, and each chimney rises in courses", () => {
  const job=plot(block, null, 65);
  const p=job.phases, last=name=>p.findLast(s=>s.name===name), first=name=>p.find(s=>s.name===name);
  assert.ok(last("footing").end<=first("frame").start);
  assert.ok(last("frame").end<=first("rafters").start);
  assert.ok(last("chimney").end<=first("roof").start);
  assert.ok(last("rafters").end<=first("roof").start);
  assert.ok(first("chimney").count>4);
  assert.ok(p.every((s,i)=>s.count>0 && s.end>s.start && (!i||s.start>=p[i-1].end)));
  assert.deepEqual(unpack(pack(job)[0]).phases,p);
  assert.ok(job.cues.some(c=>c.name==="frame"&&c.load==="carrystone"));
});
test("fort126 • resizing, reverse work and short jobs keep their end frames",()=>{
  for(const [to,from] of [[block,{...block,plan:"110/111"}],[null,block],[block,null]]) {
    const j=plot(to,from,9);
    for(const p of j.phases) assert.ok(p.start>=0 && p.end<=1 && p.end>=p.start);
    if (!to) assert.ok(j.phases.every(s=>s.removing));
    if (to&&from) assert.ok(j.stays>0);
  }
});
