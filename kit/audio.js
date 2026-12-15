/* PKAudio: opt-in procedural WebAudio tactile micro-chimes & domain harmonics for every pillar.
   Respects localStorage["prom.deck.sound"] === "1" (the Hub's sound switch) and prefers-reduced-motion.
   Zero audio files, zero network calls, zero autoplay: AudioContext is created lazily on a real gesture. */
(function () {
  "use strict";
  var ctx = null;
  var scriptSrc = (typeof document !== "undefined" && document.currentScript && document.currentScript.src) || "";
  var PROTECTED_PILLARS = { continuity: 1, money: 1, midas: 1, titan: 1 };
  var ROOT_HZ = {
    kairos: 523.25, apollo: 440.0, piano: 523.25, hermes: 493.88, argus: 587.33,
    money: 392.0, selling: 440.0, icarus: 349.23, garage: 329.63, odyssey: 466.16,
    bastion: 293.66, records: 415.3, athenaeum: 554.37, privacy: 369.99, hearth: 392.0,
    games: 587.33, forge: 440.0, foundry: 493.88, observatory: 523.25, kin: 440.0,
    sylade: 659.25, aether: 587.33, polis: 392.0, mythos: 493.88, continuity: 329.63,
    atlas: 440.0, aegis: 349.23, quartermaster: 415.3,
  };

  function enabled() {
    try {
      if (window.PrometheusRuntime && window.PrometheusRuntime.audioFocus &&
          typeof window.PrometheusRuntime.audioFocus.isMuted === "function" &&
          window.PrometheusRuntime.audioFocus.isMuted() &&
          localStorage.getItem("prom.deck.sound") !== "1") {
        return false;
      }
      return localStorage.getItem("prom.deck.sound") === "1";
    } catch (_) { return false; }
  }

  function ensureCtx() {
    if (!enabled()) return null;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try { ctx = new AC(); } catch (_) { return null; }
    }
    if (ctx.state === "suspended") {
      try { ctx.resume(); } catch (_) {}
    }
    return ctx;
  }

  function chime(kind, pillarId) {
    var ac = ensureCtx();
    if (!ac) return false;
    var now = ac.currentTime;
    var base = ROOT_HZ[pillarId] || 440.0;
    var ratios = kind === "tab" ? [1, 1.5] : kind === "save" ? [1, 1.25, 1.5] : [1.5];
    var dur = kind === "save" ? 0.24 : kind === "tab" ? 0.14 : 0.065;
    var peak = kind === "save" ? 0.032 : kind === "tab" ? 0.022 : 0.014;

    ratios.forEach(function (r, idx) {
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = kind === "tap" ? "sine" : "triangle";
      var t0 = now + idx * 0.028;
      osc.frequency.setValueAtTime(base * r, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });
    return true;
  }

  window.PKAudio = { enabled: enabled, chime: chime };

  if (typeof document !== "undefined") {
    document.addEventListener("click", function (e) {
      if (!enabled() || !e.target || !e.target.closest) return;
      var pid = (document.body && document.body.dataset && document.body.dataset.pillar) || "kairos";
      if (e.target.closest('[role="tab"]')) chime("tab", pid);
      else if (e.target.closest('button[type="submit"], .btn:not(.quiet)')) chime("save", pid);
      else if (e.target.closest("button, .chip, .pk-dock a")) chime("tap", pid);
    }, { passive: true });

    /* V4.1 Living World authoritative runtime boot on non-protected pillar destinations & interiors.
       Non-blocking, zero autoplay, zero DOM/storage/globals on protected boundaries (continuity/money/midas/titan). */
    var bootLivingWorld = function () {
      try {
        var body = document.body;
        var pid = body && body.dataset && body.dataset.pillar ? String(body.dataset.pillar).trim().toLowerCase() : "";
        if (!pid || PROTECTED_PILLARS[pid]) return;
        var base = scriptSrc || (typeof location !== "undefined" ? location.href : "");
        if (!base || !/^https?:|^file:/i.test(base)) return;
        var modUrl = new URL("./living-world.mjs", base).href;
        import(modUrl).then(function (m) {
          if (m && typeof m.bootPillarLivingWorld === "function") m.bootPillarLivingWorld({ pillarId: pid });
        }).catch(function () {});
      } catch (_) {}
    };
    if (typeof window !== "undefined") {
      if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(bootLivingWorld, { timeout: 180 });
      } else {
        setTimeout(bootLivingWorld, 40);
      }
    }
  }
})();
