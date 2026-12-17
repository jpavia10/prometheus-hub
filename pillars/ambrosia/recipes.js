/* Ambrosia · recipes (V4.2). Pure: no DOM, no storage. window.AMBROSIA_RECIPES in the page; require() in Node.
   A recipe keeps its ingredients exactly as written (the original quantities never change). An ingredient line is read into a
   quantity (a number, a fraction like 1 1/2 or ½, or a range like 1-2), a unit and the rest; a line without a quantity ("a pinch
   of salt") stays as words. Scaling makes a new recipe, a copy marked with what it was scaled from and by how much; quantities
   are shown in kitchen fractions for cups and spoons and rounded sensibly for weights. A step that mentions a time ("bake for
   25-30 minutes") offers a timer for it. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.AMBROSIA_RECIPES = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const LIMIT = { title: 120, line: 300, lines: 120, notes: 2000, recipes: 500 };
  const ctrl = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
  const clean = (v, n) => String(v == null ? "" : v).replace(ctrl, "").trim().slice(0, n);
  const VULGAR = { "¼": 0.25, "½": 0.5, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125, "⅜": 0.375, "⅝": 0.625, "⅞": 0.875, "⅕": 0.2, "⅙": 1 / 6 };
  const UNITS = {
    cup: ["cup", "cups", "c"], tbsp: ["tbsp", "tbsps", "tablespoon", "tablespoons", "tbs", "tbl", "T"], tsp: ["tsp", "tsps", "teaspoon", "teaspoons", "t"],
    g: ["g", "gram", "grams", "gr"], kg: ["kg", "kilo", "kilos", "kilogram", "kilograms"], ml: ["ml", "millilitre", "milliliter", "millilitres", "milliliters"],
    l: ["l", "litre", "liter", "litres", "liters"], oz: ["oz", "ounce", "ounces"], lb: ["lb", "lbs", "pound", "pounds"], "fl oz": ["fl oz", "fl. oz", "fluid ounce", "fluid ounces"],
    pinch: ["pinch", "pinches"], clove: ["clove", "cloves"], can: ["can", "cans", "tin", "tins"], slice: ["slice", "slices"], stick: ["stick", "sticks"],
  };
  const FRACTIONAL = new Set(["cup", "tbsp", "tsp", "oz", "lb", "fl oz", "pinch", "clove", "can", "slice", "stick", ""]);
  const unitOf = (w) => { const s = String(w || "").replace(/\.$/, ""); for (const [u, names] of Object.entries(UNITS)) if (names.some((n) => (n === "T" || n === "t" || n === "c" ? s === n : s.toLowerCase() === n.toLowerCase()))) return u; return null; };
  /* one number: 2, 2.5, 2,5, 1/2, 1 1/2, ½, 1½ */
  const NUM = String.raw`(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+[.,]\d+|\d+\s*[¼½¾⅓⅔⅛⅜⅝⅞⅕⅙]|[¼½¾⅓⅔⅛⅜⅝⅞⅕⅙]|\d+)`;
  function num(s) {
    s = String(s).trim().replace(",", ".");
    let m;
    if ((m = /^(\d+)\s+(\d+)\/(\d+)$/.exec(s))) return +m[1] + +m[2] / +m[3];
    if ((m = /^(\d+)\/(\d+)$/.exec(s))) return +m[2] ? +m[1] / +m[2] : NaN;
    if ((m = /^(\d+)\s*([¼½¾⅓⅔⅛⅜⅝⅞⅕⅙])$/.exec(s))) return +m[1] + VULGAR[m[2]];
    if (VULGAR[s] != null) return VULGAR[s];
    return +s;
  }
  /* parseLine("2 1/2 cups plain flour, sifted") -> { qty: 2.5, unit: "cup", item: "plain flour, sifted", raw } ; a range gives qty [a, b] */
  function parseLine(raw) {
    const line = clean(raw, LIMIT.line), re = new RegExp(String.raw`^(${NUM})(?:\s*(?:-|–|to)\s*(${NUM}))?\s*(.*)$`, "i"), m = re.exec(line);
    if (!m) return { qty: null, unit: "", item: line, raw: line };
    const a = num(m[1]), b = m[2] ? num(m[2]) : null;
    if (!Number.isFinite(a) || (b != null && !Number.isFinite(b))) return { qty: null, unit: "", item: line, raw: line };
    let rest = m[3], unit = "";
    const two = /^(fl\.?\s*oz)\b\.?\s*/i.exec(rest);
    if (two) { unit = "fl oz"; rest = rest.slice(two[0].length); }
    else { const w = /^([A-Za-z]+\.?)(?:\s+|$)/.exec(rest); const u = w && unitOf(w[1]); if (u) { unit = u; rest = rest.slice(w[0].length); } }
    rest = rest.replace(/^of\s+/i, "");
    return { qty: b != null ? [a, b] : a, unit, item: rest, raw: line };
  }
  /* kitchen fractions to the nearest eighth for cups, spoons and counts; weights and volumes rounded to sense */
  const FR = [[0, ""], [0.125, "⅛"], [0.25, "¼"], [1 / 3, "⅓"], [0.375, "⅜"], [0.5, "½"], [0.625, "⅝"], [2 / 3, "⅔"], [0.75, "¾"], [0.875, "⅞"], [1, ""]];
  function fmtQty(q, unit) {
    if (!Number.isFinite(q)) return "";
    if (FRACTIONAL.has(unit)) {
      let whole = Math.floor(q), f = q - whole, best = FR[0];
      for (const x of FR) if (Math.abs(x[0] - f) < Math.abs(best[0] - f)) best = x;
      if (best[0] === 1) { whole += 1; best = FR[0]; }
      if (!whole && !best[1]) return q > 0 ? "⅛" : "0";
      return (whole ? String(whole) : "") + best[1];
    }
    if (unit === "g" || unit === "ml") return String(q >= 100 ? Math.round(q / 5) * 5 : q >= 10 ? Math.round(q) : Math.round(q * 10) / 10);
    return String(Math.round(q * 100) / 100);
  }
  const UNIT_WORD = { cup: ["cup", "cups"], tbsp: ["tbsp", "tbsp"], tsp: ["tsp", "tsp"], g: ["g", "g"], kg: ["kg", "kg"], ml: ["ml", "ml"], l: ["l", "l"], oz: ["oz", "oz"], lb: ["lb", "lb"], "fl oz": ["fl oz", "fl oz"], pinch: ["pinch", "pinches"], clove: ["clove", "cloves"], can: ["can", "cans"], slice: ["slice", "slices"], stick: ["stick", "sticks"] };
  /* show(parsed) -> the line as text, quantities formatted */
  function show(p) {
    if (p.qty == null) return p.item;
    const big = Array.isArray(p.qty) ? p.qty[1] : p.qty, q = Array.isArray(p.qty) ? `${fmtQty(p.qty[0], p.unit)}–${fmtQty(p.qty[1], p.unit)}` : fmtQty(p.qty, p.unit);
    const u = p.unit ? " " + UNIT_WORD[p.unit][big > 1 ? 1 : 0] : "";
    return `${q}${u}${p.item ? " " + p.item : ""}`;
  }
  /* recipe(input) -> { recipe } or { error }: lines are kept exactly as written */
  function recipe(o, id) {
    const lines = (v) => String(v || "").split(/\r?\n/).map((l) => clean(l.replace(/^\s*(?:[-*•·]|\d+[.)])\s+/, ""), LIMIT.line)).filter(Boolean).slice(0, LIMIT.lines);
    const r = { id: id || o.id || "r-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), title: clean(o.title, LIMIT.title), serves: Math.max(0, Math.min(200, Math.round(+o.serves || 0))) || null,
      ingredients: Array.isArray(o.ingredients) ? o.ingredients.map((l) => clean(l, LIMIT.line)).filter(Boolean) : lines(o.ingredients), steps: Array.isArray(o.steps) ? o.steps.map((l) => clean(l, LIMIT.line)).filter(Boolean) : lines(o.steps),
      source: clean(o.source, LIMIT.title), notes: clean(o.notes, LIMIT.notes), at: o.at || new Date().toISOString() };
    if (o.scaledFrom) { r.scaledFrom = clean(o.scaledFrom, 64); r.factor = +o.factor || 1; }
    if (!r.title) return { error: "Give the recipe a title." };
    if (!r.ingredients.length) return { error: "List the ingredients, one per line." };
    if (!r.steps.length) return { error: "Write the steps, one per line." };
    return { recipe: r };
  }
  /* scale(original, { factor } | { serves }) -> { copy } : a new recipe; the original object is not touched */
  function scale(orig, by) {
    const f = by && by.serves && orig.serves ? by.serves / orig.serves : by && +by.factor;
    if (!Number.isFinite(f) || f <= 0 || f > 50) return { error: "Scale by a number between a little and fifty times." };
    const lines = orig.ingredients.map((l) => { const p = parseLine(l); if (p.qty == null) return l; return show({ ...p, qty: Array.isArray(p.qty) ? p.qty.map((x) => x * f) : p.qty * f }); });
    const nice = Math.round(f * 100) / 100, serves = orig.serves ? Math.round(orig.serves * f * 10) / 10 : null;
    const r = recipe({ title: `${orig.title} (${serves ? `for ${serves}` : `×${nice}`})`, serves, ingredients: lines, steps: orig.steps.slice(), source: orig.source, notes: orig.notes, scaledFrom: orig.scaledFrom || orig.id, factor: Math.round((orig.factor || 1) * f * 1000) / 1000 });
    return r.error ? r : { copy: r.recipe, factor: nice };
  }
  /* timers(step) -> [{ label, seconds }] for each time a step mentions; a range uses its lower end */
  function timers(step) {
    const out = [], re = /(\d+(?:[.,]\d+)?)\s*(?:(?:-|–|to)\s*(\d+(?:[.,]\d+)?))?\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?)\b/gi;
    let m;
    while ((m = re.exec(String(step || "")))) {
      const a = +m[1].replace(",", "."), u = m[3].toLowerCase(), k = u.startsWith("h") ? 3600 : u.startsWith("m") ? 60 : 1;
      if (a > 0 && a * k <= 48 * 3600) out.push({ label: m[0].trim(), seconds: Math.round(a * k) });
    }
    return out;
  }
  const clock = (s) => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`; };
  const valid = (r) => !!r && typeof r.id === "string" && typeof r.title === "string" && Array.isArray(r.ingredients) && Array.isArray(r.steps) && r.ingredients.every((x) => typeof x === "string") && r.steps.every((x) => typeof x === "string");
  function envelope(recipes) { return { schema: "ambrosia-recipes/1", exported: new Date().toISOString(), recipes: recipes.map((r) => ({ ...r })) }; }
  function plan(here, file) {
    if (!file || file.schema !== "ambrosia-recipes/1" || !Array.isArray(file.recipes)) return { error: "That isn't an Ambrosia recipes file." };
    if (!file.recipes.every(valid)) return { error: "Something in that file isn't complete, so nothing was imported." };
    const ids = new Set(here.map((r) => r.id));
    return { add: file.recipes.filter((r) => !ids.has(r.id)).map((r) => recipe(r, r.id).recipe).filter(Boolean), kept: here.length };
  }
  return Object.freeze({ LIMIT, parseLine, fmtQty, show, recipe, scale, timers, clock, valid, envelope, plan, clean });
});
