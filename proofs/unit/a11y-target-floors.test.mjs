import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');

test('no shell control target below the 44px floor (D7)',()=>{
  const heights=[...html.matchAll(/min-height:(\d+)px/g)].map(m=>Number(m[1]));
  assert.ok(heights.length>=8);
  assert.deepEqual(heights.filter(h=>h<44),[]);
});

test('landscape head/rail/info controls keep 44px and 14px text (D7)',()=>{
  assert.match(html,/@media \(max-height:540px\)\{[^}]*\}#head button,#rail button\{min-height:44px[^}]*font-size:14px/);
  assert.match(html,/#info \.actions>\*\{font-size:14px;min-height:44px/);
  assert.doesNotMatch(html,/#info \.actions button\{font-size:11px/);
});

test('classic-deck link is a 44px, 14px target at every viewport (D7)',()=>{
  assert.match(html,/#legacy-link\{[^}]*min-height:44px/);
  assert.match(html,/#legacy-link\{[^}]*font:14px/);
});
