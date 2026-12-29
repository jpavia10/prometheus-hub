/* Academia · practice from a cited passage (V4.2). Pure: no DOM, no storage. window.ACADEMIA_PRACTICE in the page; require() in Node.

   An exercise is a passage with its citation and the words to recall:
     { id, at, title, text, cite: { from: "calliope" | "athenaeum" | "typed", id?, title, locator? }, blanks: [word index], note? }
   The passage is split into tokens (words and the spaces and punctuation between them); a blank names a word token by index.
   An attempt is { exId, at, answers: { [index]: typed }, right: [index], missed: [index] }. An item (one blank) is "missed"
   until it has been answered right in a later attempt; missed() lists what still waits, oldest exercise first. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ACADEMIA_PRACTICE = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const LIMIT = { text: 4000, title: 160, blanks: 40 };
  const ctrl = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
  const WORD = /[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu;
  const STOP = new Set("a an and are as at be been but by for from had has have he her his i if in into is it its me my no not of on or our she so than that the their them then there these they this to was we were what when which who will with you your".split(" "));

  /* tokens(text) -> [{ t, w: true|false, i }] words and the gaps between them, in order, joining back to the text exactly */
  function tokens(text) {
    const s = String(text || ""), out = [];
    let last = 0, m;
    WORD.lastIndex = 0;
    while ((m = WORD.exec(s))) {
      if (m.index > last) out.push({ t: s.slice(last, m.index), w: false });
      out.push({ t: m[0], w: true });
      last = m.index + m[0].length;
    }
    if (last < s.length) out.push({ t: s.slice(last), w: false });
    return out.map((x, i) => ({ ...x, i }));
  }
  /* suggest(text, n) -> up to n word indexes worth recalling: numbers and names first, then the longest content words,
     spread through the passage (never two neighbours), in reading order */
  function suggest(text, n = 5) {
    const tk = tokens(text).filter((x) => x.w);
    const score = (x) => (/\d/.test(x.t) ? 100 : 0) + (/^\p{Lu}/u.test(x.t) && x.i > 0 ? 40 : 0) + (STOP.has(x.t.toLowerCase()) ? -100 : 0) + Math.min(x.t.length, 12) * 3;
    const picked = [];
    for (const x of tk.slice().sort((a, b) => score(b) - score(a) || a.i - b.i)) {
      if (picked.length >= n || score(x) <= 0 || x.t.length < 4 && !/\d/.test(x.t)) continue;
      if (picked.some((p) => Math.abs(p - x.i) <= 2)) continue;
      picked.push(x.i);
    }
    return picked.sort((a, b) => a - b);
  }
  const norm = (s) => String(s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}']+/gu, "").trim();
  /* right(expected, typed) -> true when the words match ignoring case, accents and punctuation */
  function right(expected, typed) { const a = norm(expected), b = norm(typed); return !!a && a === b; }

  function make({ id, at, title, text, cite, blanks, note }) {
    const t = String(text || "").replace(ctrl, "").trim();
    if (!t) return { error: "Paste or choose a passage first." };
    if (t.length > LIMIT.text) return { error: `A passage for practice is up to ${LIMIT.text} characters; choose a shorter one.` };
    if (!cite || !["calliope", "athenaeum", "typed"].includes(cite.from)) return { error: "Say where the passage comes from." };
    const ctitle = String(cite.title || "").replace(ctrl, "").trim().slice(0, LIMIT.title);
    if (!ctitle) return { error: "Give the source a title, so the exercise can be cited." };
    const tk = tokens(t), words = new Set(tk.filter((x) => x.w).map((x) => x.i));
    const b = [...new Set(Array.isArray(blanks) ? blanks : [])].filter((i) => words.has(i)).sort((x, y) => x - y);
    if (!b.length) return { error: "Choose at least one word to recall." };
    if (b.length > LIMIT.blanks) return { error: `Up to ${LIMIT.blanks} words per exercise.` };
    const c = { from: cite.from, title: ctitle };
    if (cite.id) c.id = String(cite.id).slice(0, 128);
    if (cite.locator) c.locator = String(cite.locator).replace(ctrl, "").slice(0, 600);
    const ex = { id: id || "x-" + Date.now().toString(36), at: at || new Date().toISOString(), title: String(title || ctitle).replace(ctrl, "").trim().slice(0, LIMIT.title), text: t, cite: c, blanks: b };
    if (note) ex.note = String(note).replace(ctrl, "").trim().slice(0, 600);
    return { exercise: ex };
  }
  /* grade(exercise, answers) -> an attempt */
  function grade(ex, answers, at) {
    const tk = tokens(ex.text), out = { exId: ex.id, at: at || new Date().toISOString(), answers: {}, right: [], missed: [] };
    for (const i of ex.blanks) {
      const typed = String((answers || {})[i] || "").slice(0, 200);
      out.answers[i] = typed;
      (right(tk[i] && tk[i].t, typed) ? out.right : out.missed).push(i);
    }
    return out;
  }
  /* state(exercises, attempts) -> for each exercise and blank, whether it is still missed: missed in some attempt and not answered
     right in any attempt after that miss. Never-tried blanks are "new". */
  function state(exs, attempts) {
    const st = new Map();
    for (const ex of exs) st.set(ex.id, new Map(ex.blanks.map((i) => [i, "new"])));
    for (const a of attempts.slice().sort((x, y) => String(x.at).localeCompare(String(y.at)))) {
      const m = st.get(a.exId); if (!m) continue;
      for (const i of a.missed || []) if (m.has(i)) m.set(i, "missed");
      for (const i of a.right || []) if (m.has(i)) m.set(i, "known");
    }
    return st;
  }
  /* missed(exercises, attempts) -> [{ ex, blanks: [index] }] what still waits, oldest exercise first */
  function missed(exs, attempts) {
    const st = state(exs, attempts);
    return exs.slice().sort((a, b) => String(a.at).localeCompare(String(b.at)))
      .map((ex) => ({ ex, blanks: [...st.get(ex.id)].filter(([, v]) => v === "missed").map(([i]) => i) })).filter((x) => x.blanks.length);
  }
  /* the export envelope and an import plan: new exercises and attempts by id, nothing replaced */
  function valid(ex) { return !!ex && typeof ex.id === "string" && !!ex.id.trim() && typeof ex.text === "string" && ex.text.length <= LIMIT.text && Array.isArray(ex.blanks) && ex.blanks.length > 0 && ex.blanks.length <= LIMIT.blanks && ex.blanks.every((i) => Number.isInteger(i) && i >= 0) && !!ex.cite && ["calliope", "athenaeum", "typed"].includes(ex.cite.from) && typeof ex.cite.title === "string" && !!ex.cite.title.trim(); }
  function plan(here, file) {
    if (!file || file.schema !== "academia-practice/1" || !Array.isArray(file.exercises) || !Array.isArray(file.attempts)) return { error: "That isn't an Academia practice file." };
    if (!file.exercises.every(valid) || !file.attempts.every((a) => a && typeof a.exId === "string" && typeof a.at === "string" && Array.isArray(a.right) && Array.isArray(a.missed))) return { error: "Something in that file isn't complete, so nothing was imported." };
    if (new Set(file.exercises.map((x) => x.id)).size !== file.exercises.length) return { error: "Two exercises in that file share an id, so nothing was imported." };
    const ids = new Set(here.exercises.map((x) => x.id)), seen = new Set(here.attempts.map((a) => a.exId + "@" + a.at));
    return { addEx: file.exercises.filter((x) => !ids.has(x.id)), addAt: file.attempts.filter((a) => !seen.has(a.exId + "@" + a.at)), kept: here.exercises.length };
  }
  return Object.freeze({ LIMIT, tokens, suggest, right, make, grade, state, missed, valid, plan });
});
