/* Athenaeum threads: twelve ideas kept whole, from the first spark to the
   tension they still carry. The data is static and read-only
   (data/threads.json); nothing here touches the vault, the shelf or any
   stored record. A quotation is shown as Joseph's words only when the
   record marks it verified; everything else is labelled paraphrase. */

let cache = null, loading = null;

export function threadYears(thread) {
  const dates = [thread.spark, ...(thread.refinements || [])].map((r) => String(r.date || "")).filter(Boolean).sort();
  return dates.length ? [dates[0], dates[dates.length - 1]] : ["", ""];
}

export function verifiedCount(threads) {
  let verified = 0, paraphrase = 0;
  for (const t of threads || []) for (const r of [t.spark, ...(t.refinements || [])]) (r && r.verified ? verified++ : paraphrase++);
  return { verified, paraphrase };
}

async function loadThreads() {
  if (cache) return cache;
  if (!loading) {
    loading = fetch("data/threads.json")
      .then((r) => { if (!r.ok) throw new Error("threads " + r.status); return r.json(); })
      .then((doc) => { cache = (doc && doc.threads) || []; return cache; })
      .catch((e) => { loading = null; throw e; });
  }
  return loading;
}

function entry(h, fmt, r, kind) {
  const verified = !!(r && r.verified);
  return h("li.ath-thread-entry" + (verified ? "" : ".is-paraphrase"), null,
    h("div.ath-thread-meta", null,
      h("time", { datetime: r.date || "" }, fmt(r.date)),
      h("span.ath-thread-kind", null, kind),
      h("span.ath-thread-voice", null, verified ? (r.excerpt ? "In his words (excerpt)" : "In his words") : "Paraphrase — not a quotation")),
    h("blockquote.ath-thread-quote", null, r.quote || r.quote_or_paraphrase || ""),
    r.source ? h("p.ath-thread-source", null, r.source) : null);
}

function detail(h, fmt, go, threads, thread) {
  const byId = new Map(threads.map((t) => [t.id, t]));
  const [first, last] = threadYears(thread);
  return [
    h("div.ath-pagehead", null,
      h("button.ath-chip", { type: "button", onclick: () => go("threads", true) }, "← All threads"),
      h("h2", null, thread.title),
      h("p.ath-folio", null, h("span", null, fmt(first) + (last !== first ? " → " + fmt(last) : "")))),
    h("section.ath-thread-block", { "aria-label": "The spark and its refinements" },
      h("ol.ath-thread-line", null,
        entry(h, fmt, thread.spark, "The spark"),
        ...(thread.refinements || []).map((r) => entry(h, fmt, r, "Refinement")))),
    h("section.ath-thread-block", { "aria-label": "Where it stands now" },
      h("h3.ath-thread-head", null, "Now"),
      h("p.ath-thread-now", null, thread.now && thread.now.summary ? thread.now.summary : "")),
    h("section.ath-thread-block.is-tension", { "aria-label": "The tension it still carries" },
      h("h3.ath-thread-head", null, "The tension"),
      h("p.ath-thread-now", null, thread.tension || "")),
    (thread.connections || []).length
      ? h("section.ath-thread-block", { "aria-label": "Connected threads" },
          h("h3.ath-thread-head", null, "Threads it touches"),
          h("div.ath-tags", null, ...thread.connections.map((id) => {
            const other = byId.get(id);
            return other ? h("button.ath-tag.go", { type: "button", onclick: () => go("thread/" + encodeURIComponent(id), false) }, other.title + " →") : null;
          })),
          ...thread.connections.filter((id) => thread.connection_notes && thread.connection_notes[id])
            .map((id) => h("p.ath-thread-source", null, (byId.get(id) ? byId.get(id).title + ": " : "") + thread.connection_notes[id])))
      : null,
  ];
}

function list(h, fmt, go, threads) {
  if (!threads || !threads.length) {
    return [
      h("div.ath-pagehead", null,
        h("h2", null, "Threads"),
        h("p.ath-thread-lede", null, "No entries yet.")),
    ];
  }
  const counts = verifiedCount(threads);
  return [
    h("div.ath-pagehead", null,
      h("h2", null, "Threads"),
      h("p.ath-thread-lede", null, `${threads.length} ${threads.length === 1 ? "idea" : "ideas"} kept whole: the spark, everything it became, and the tension it still carries. Words are shown as quotation only where the record verifies them; the rest is labelled paraphrase. Dates are Pacific; excerpts are marked; the December 2026 voice quotations are single-transcription grade.`),
      h("p.ath-folio", null,
        h("span", null, h("b", null, String(threads.length)), " threads"),
        h("span", null, h("b", null, String(counts.verified)), " verified quotations"),
        h("span", null, h("b", null, String(counts.paraphrase)), " paraphrases"))),
    h("div.ath-list", null, ...threads.map((t) => {
      const [first, last] = threadYears(t);
      return h("div.ath-row.ath-thread-row", null,
        h("button.ath-rowmain", { type: "button", onclick: () => go("thread/" + encodeURIComponent(t.id), false) },
          h("span.ath-kept", null, h("b", null, first.slice(0, 4)), h("small", null, last.slice(0, 4) !== first.slice(0, 4) ? "→ " + last.slice(0, 4) : "")),
          h("span.ath-thread-card", null,
            h("b", null, t.title),
            h("span", null, t.now && t.now.summary ? t.now.summary : ""))));
    })),
  ];
}

/* Paint the threads page: the list at #threads, one thread whole at
   #thread/<id>. An unknown id falls back to the list, never a dead page. */
export async function paintThreads(page, { h, fill, fmt, go, threadId = null }) {
  fill(page, h("p.ath-thread-lede", null, "Unrolling the threads…"));
  let threads;
  try { threads = await loadThreads(); }
  catch (e) {
    fill(page,
      h("div.ath-pagehead", null, h("h2", null, "Threads")),
      h("p.ath-thread-lede", null, "The threads could not be loaded. The sky, the library and the chronicle are untouched."),
      h("button.ath-chip", { type: "button", onclick: () => go("library", true) }, "Open the Library →"));
    return;
  }
  const thread = threadId ? threads.find((t) => t.id === threadId) : null;
  fill(page, ...(thread ? detail(h, fmt, go, threads, thread) : list(h, fmt, go, threads)));
  page.scrollTop = 0;
}
