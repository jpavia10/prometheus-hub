/* Prometheus Shared Cockpit Core (Expedition WP3 / IMP-11)
   Consolidates duplicated primitives across kit/*-cockpit.js (h, prepCanvas, readJson, safeStore)
   and provides structured diagnostic logging (prometheus.bus.diagnostics) to replace silent catch blocks.
   Zero dependencies; safe in both browser and Node VM sandboxes. */
(function () {
  "use strict";
  const DIAG_KEY = "prometheus.bus.diagnostics";
  const DIAG_CAP = 50;

  function getLS() {
    try { return typeof localStorage !== "undefined" ? localStorage : null; } catch (_) { return null; }
  }

  function reportError(source, op, err) {
    const entry = {
      at: new Date().toISOString(),
      source: String(source || "kit"),
      op: String(op || "unknown"),
      message: err && err.message ? String(err.message).slice(0, 200) : String(err || "error").slice(0, 200),
    };
    const ls = getLS();
    if (!ls) return entry;
    try {
      const prev = JSON.parse(ls.getItem(DIAG_KEY) || "[]");
      const list = Array.isArray(prev) ? prev : [];
      list.push(entry);
      ls.setItem(DIAG_KEY, JSON.stringify(list.slice(-DIAG_CAP)));
    } catch (_) {
      /* Storage itself unavailable or full — avoid recursive throw */
    }
    return entry;
  }

  function getDiagnostics() {
    const ls = getLS();
    if (!ls) return [];
    try {
      const parsed = JSON.parse(ls.getItem(DIAG_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function readJson(key, fallback, source) {
    const ls = getLS();
    if (!ls) return fallback;
    try {
      const raw = ls.getItem(key);
      if (raw == null) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      reportError(source || "cockpit-core", `readJson:${key}`, err);
      return fallback;
    }
  }

  function safeStore(key, value, source) {
    const ls = getLS();
    if (!ls) return false;
    try {
      ls.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
      return true;
    } catch (err) {
      reportError(source || "cockpit-core", `safeStore:${key}`, err);
      return false;
    }
  }

  function h(tag, attrs, children) {
    if (typeof document === "undefined") return null;
    const el = document.createElement(tag);
    if (attrs && typeof attrs === "object") {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === "class" || k === "className") el.className = String(v);
        else if (k === "text") el.textContent = String(v);
        else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
        else el.setAttribute(k, v === true ? "" : String(v));
      }
    }
    if (Array.isArray(children)) {
      for (const c of children) {
        if (c == null) continue;
        el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
      }
    } else if (typeof children === "string") {
      el.textContent = children;
    }
    return el;
  }

  function prepCanvas(canvas, w, hPx) {
    if (!canvas || typeof canvas.getContext !== "function") return null;
    const dpr = (typeof window !== "undefined" && window.devicePixelRatio) ? Math.min(2, window.devicePixelRatio) : 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(hPx * dpr);
    if (canvas.style) { canvas.style.width = `${w}px`; canvas.style.height = `${hPx}px`; }
    const ctx = canvas.getContext("2d");
    if (ctx && typeof ctx.setTransform === "function") ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  const PCockpitCore = { h, prepCanvas, readJson, safeStore, reportError, getDiagnostics, DIAG_KEY };
  if (typeof window !== "undefined") window.PCockpitCore = PCockpitCore;
  if (typeof globalThis !== "undefined") globalThis.PCockpitCore = PCockpitCore;
})();
