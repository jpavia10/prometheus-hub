import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Sound } from "../../pillars/mythos/fort/js/sound.js";

function makeFakeAudioContext() {
  const events = [];
  const gainNode = () => ({
    gain: {
      value: 1,
      setValueAtTime(v, t) { events.push(["set", v, t]); },
      linearRampToValueAtTime(v, t) { events.push(["lin", v, t]); },
      exponentialRampToValueAtTime(v, t) { events.push(["exp", v, t]); },
      setTargetAtTime(v, t) { events.push(["target", v, t]); },
    },
    connect() {},
  });
  const ac = {
    state: "running",
    currentTime: 10,
    sampleRate: 44100,
    destination: {},
    createGain: gainNode,
    createDynamicsCompressor: () => ({ connect() {} }),
    createBiquadFilter: () => ({ type: "", frequency: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {} }, Q: { value: 0 }, connect() {} }),
    createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }),
    createBufferSource: () => ({ buffer: null, playbackRate: { value: 1 }, connect() {}, start(t) { events.push(["buf", t]); } }),
    createOscillator: () => ({ type: "", frequency: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start(t) { events.push(["osc", t]); }, stop() {} }),
    async resume() { this.state = "running"; },
    async suspend() { this.state = "suspended"; },
  };
  return { ac, events };
}

test("fort111: Sound never autoplays pre-tap and stays silent when muted", () => {
  const s = new Sound();
  assert.equal(s.on, false);
  assert.equal(s.ac, undefined);
  for (const k of ["build", "raid", "casualty", "toast", "caravan", "season"]) {
    assert.equal(s.cue(k), false, `pre-tap cue(${k}) must not play`);
  }
  const { ac, events } = makeFakeAudioContext();
  s.ac = ac;
  s.out = ac.createGain();
  s.noise = ac.createBuffer(1, 128);
  // Still muted (on === false)
  assert.equal(s.cue("toast"), false);
  assert.equal(events.length, 0);
});

test("fort111: all 6 FM-3 triggers fire when enabled and volume clamps [0, 1]", () => {
  const s = new Sound();
  const { ac, events } = makeFakeAudioContext();
  s.ac = ac;
  s.out = ac.createGain();
  s.noise = ac.createBuffer(1, 128);
  s.on = true;
  // Stub take() to return false so procedural synthesis runs deterministically in Node
  s.take = () => false;

  s.volume(1.5);
  assert.equal(s.v, 1);
  s.volume(-0.2);
  assert.equal(s.v, 0);
  s.volume(0.65);
  assert.equal(s.v, 0.65);

  for (const k of ["build", "raid", "casualty", "toast", "caravan", "season"]) {
    const before = events.length;
    assert.equal(s.cue(k), true, `cue(${k}) should fire when enabled`);
    assert.ok(events.length > before, `cue(${k}) should schedule audio nodes`);
    ac.currentTime += 1;
  }
});

test("fort111: main.js and army.js wire all 6 triggers and 0 A.D. CC BY-SA 3.0 attribution", () => {
  const mainSrc = fs.readFileSync("pillars/mythos/fort/js/main.js", "utf8");
  const armySrc = fs.readFileSync("pillars/mythos/fort/js/army.js", "utf8");
  assert.match(mainSrc, /sound\.build\(/);
  assert.match(mainSrc, /sound\.cue\("toast"\)/);
  assert.match(mainSrc, /sound\.cue\("season"\)/);
  assert.match(armySrc, /this\.play\("horn"\)/);
  assert.match(armySrc, /this\.play\("fall"/);
  assert.match(armySrc, /this\.sound\?\.cue\("caravan"\)/);
  assert.match(mainSrc, /0 A\.D\./);
  assert.match(mainSrc, /CC BY-SA 3\.0/);
});
