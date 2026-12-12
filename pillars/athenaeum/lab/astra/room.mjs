import { showJourney } from "./journey.mjs";
import { build } from "./revision.mjs";
import { comparison } from "./compare.mjs";
import { openExampleKnowledge } from "../../js/knowledge-api.mjs";
import { weave } from "./weave.mjs";

const K = openExampleKnowledge();
const compare = comparison(K, move);
const include = ["inquiry", "vault", "curated", "research", "history"];
const pageSize = 16;
function description(count) {
  return count + " route" + (count === 1 ? "" : "s");
}
function readLocation() {
  const locator = new URLSearchParams(location.hash.slice(1)).get("moment");
  if (!locator) return history.state || initial;
  const moment = K.moment(locator);
  if (!moment) return { all: true, missing: true };
  if (history.state?.moment === moment.locator) return history.state;
  return { ref: moment.locator.split("#")[0], moment: moment.locator };
}
function available(rows) {
  const n = rows.filter((e) => e.status === "rejected").length;
  $("aside").hidden = !n;
  $("aside").textContent =
    (state.reveal ? "Hide" : "Show") +
    " " +
    n +
    " set-aside " +
    (n === 1 ? "route" : "routes");
  $("aside").setAttribute("aria-pressed", String(!!state.reveal));
  return rows.filter((e) => state.reveal || e.status !== "rejected");
}
function relationLabel(e) {
  return label(
    e.type,
    e.status === "rejected" ? "Set aside by owner" : e.status,
    e.provenance?.actor,
  );
}
function page(query) {
  const cursors = state.cursors || [null];
  const number = cursors.length;
  const { hits, total, nextCursor } = K.searchPage(query, {
    include,
    limit: pageSize,
    cursor: cursors.at(-1),
  });
  const offset = (number - 1) * pageSize;
  $("pages").hidden = number === 1 && nextCursor === null;
  $("earlier").disabled = number === 1;
  $("later").disabled = nextCursor === null;
  $("earlier").onclick = () => move({ query, cursors: cursors.slice(0, -1) });
  $("later").onclick = () => move({ query, cursors: [...cursors, nextCursor] });
  options = hits.map((h) => {
    const m = h.matches[0];
    return route(
      h.id,
      h.title,
      label(K.get(h.id)?.collection, m.status, m.provenance?.actor),
      m.reason,
    );
  });
  const range = total
    ? offset + 1 + "–" + (offset + hits.length) + " of " + total
    : "0";
  return (
    range +
    (total === 1 ? " result" : " results") +
    (nextCursor === null ? " · That is all." : "")
  );
}
const questions = K.questions();
const $ = (id) => document.getElementById(id);
const canvas = document.querySelector("canvas"),
  dialog = document.querySelector("dialog");
const initial = {
  ref:
    questions.find(
      (q) => q.title === "What else could existing infrastructure do?",
    )?.id || questions[0].id,
};
let options = [],
  index = 0,
  state;
function move(to) {
  const hash = to.moment
    ? "#" + new URLSearchParams({ moment: to.moment })
    : "";
  history.pushState(
    { ...to, depth: (state.depth || 0) + 1 },
    "",
    location.pathname + hash,
  );
  render(history.state, true);
}
function para(text) {
  const p = document.createElement("p");
  p.textContent = text;
  return p;
}
function label(...parts) {
  return parts.filter(Boolean).join(" · ");
}
function route(id, title, status, reason, key = id) {
  return { id, key, title, status, reason, to: { ref: id } };
}
function choose(i) {
  index = Math.max(0, Math.min(options.length - 1, i));
  const o = options[index];
  if (state.selected !== (o?.key ?? o?.id)) {
    state = { ...state, selected: o?.key ?? o?.id };
    history.replaceState(state, "");
  }
  compare.preview(o, state.moment || K.versions(state.ref)[0]?.locator);
  $("pick").value = index;
  $("pick").setAttribute("aria-valuetext", o?.title || "No threads");
  $("prev").disabled = index === 0;
  $("next").disabled = index >= options.length - 1;
  $("count").textContent = o
    ? "Thread " + (index + 1) + " of " + options.length
    : "No threads";
  $("status").textContent = o?.status || "";
  $("choice").textContent =
    o?.title ||
    (!$("aside").hidden
      ? "All routes set aside"
      : state.query
        ? "Nothing found"
        : "End of this thread");
  $("reason").textContent =
    o?.reason ||
    (!$("aside").hidden
      ? "Use Show to inspect the set-aside routes."
      : state.query
        ? "Try a shorter phrase, or return to the questions."
        : "Retrace or explore another question.");
  $("follow").hidden = !o;
  $("pick").disabled = options.length < 2;
  weave(
    canvas,
    options.map((x) => x.id),
    index,
  );
}
function notesFor(node) {
  const r = node.record,
    box = $("notes");
  box.append(para(node.id));
  for (const key of [
    "why",
    "next",
    "source",
    "by",
    "check",
    "priorArt",
    "feasibilityWhy",
    "lever",
  ])
    if (typeof r[key] === "string") box.append(para(key + " · " + r[key]));
  for (const s of [...(r.sources || []), ...(r.realWorld || [])]) {
    box.append(para(label(s.name || s.cite, s.note, s.url)));
  }
}
function render(s, focus = false) {
  state = s || initial;
  function changePair(pair, i) {
    state = { ...state, pair };
    history.replaceState(state, "");
    compare.display(pair, changePair);
    $("pair").querySelectorAll("select")[i].focus({ preventScroll: true });
  }
  compare.display(state.pair, changePair);
  showJourney(K, state, move);
  if (state.journey) {
    document.querySelector("main").hidden = true;
    $("back").disabled = !state.depth;
    return;
  }
  if (state.pair) {
    $("back").disabled = false;
    $("pair").querySelector("h1").focus();
    window.scrollTo(0, 0);
    return;
  }
  options = [];
  let title,
    kind,
    body = "";
  $("pages").hidden = true;
  $("aside").hidden = true;
  $("notes").replaceChildren();
  $("source").open = false;
  $("source").hidden = true;
  if (state.all) {
    title = "Which question stays with you?";
    kind = "Question collection";
    options = questions.map((q) =>
      route(
        q.id,
        q.title,
        label(q.kind, q.provenance?.actor),
        description(q.routes.filter((r) => r.status !== "rejected").length) +
          " in the example collection.",
      ),
    );
  } else if (state.query) {
    kind = "Archive search";
    title = state.query;
    body = page(state.query);
  } else {
    const node = K.get(state.ref);
    if (!node) {
      render({ all: true });
      return;
    }
    title = node.title;
    kind = node.collection;
    const r = node.record;
    $("source").hidden = false;
    notesFor(node);
    const q = questions.find((q) => q.id === node.id);
    if (q) {
      kind = label("Editorial question", q.provenance?.actor);
      body =
        "Move across the weave to compare the routes. Follow the one that interests you.";
      options = available(q.routes).map((r) =>
        route(r.id, r.title, relationLabel(r), r.reason, r.relation),
      );
    } else {
      const versions = K.versions(node.id);
      const origin = versions[0];
      kind = label(
        node.collection,
        r.origin === "ai" ? "Proposed by AI" : "",
        origin?.actor || (origin ? "Author unrecorded" : ""),
        origin?.source,
      );
      body = origin?.text || r.priorArt || r.text || r.description || "";
      if (versions.length > 1) {
        const box = $("notes");
        for (const v of versions.slice(1))
          box.append(
            para(
              label(
                v.type,
                v.date,
                v.actor || "Author unrecorded",
                v.source,
                v.supersedes && "Replaces " + v.supersedes,
              ) +
                " — " +
                v.text,
            ),
          );
      }
      const edges = K.connections(node.id, { includeRejected: true }).map(
        ({ other, relation, direction }) => ({ ...relation, other, direction }),
      );
      const connectionOptions = available(edges).map((e) =>
        route(
          e.other,
          K.get(e.other).title,
          label(
            relationLabel(e),
            e.type === "explicit-link" ? e.direction : "",
          ),
          e.reason || e.provenance?.basis,
          e.id,
        ),
      );
      const moments = versions.slice(1).map((v, i) => ({
        id: v.locator,
        title:
          v.type === "position-change"
            ? "Recorded change of position"
            : "Refinement " + (i + 1),
        status: label(v.date, v.actor || "Author unrecorded"),
        reason: v.text,
        to: { ref: node.id, moment: v.locator },
      }));
      options = [...moments, ...connectionOptions];
      if (origin)
        for (const x of K.related(node.id, { limit: 6 }))
          options.push(
            route(
              x.id,
              x.title,
              "Suggested · vocabulary overlap",
              label(x.reason, ...x.sharedTags, ...x.sharedTerms),
            ),
          );
      const v = state.moment && K.moment(state.moment);
      if (v && versions.some((m) => m.locator === v.locator)) {
        kind = label(v.type, v.date, v.actor || "Author unrecorded");
        body = v.text;
        $("notes").prepend(
          para(
            "Origin · " +
              (origin.actor || "Author unrecorded") +
              " — " +
              origin.text,
          ),
        );
        options = options.filter((o) => o.to.moment !== v.locator);
        if (v.type !== "origin")
          options.unshift({
            id: origin.locator,
            title: "Original thought",
            status: label(origin.actor || "Author unrecorded", origin.source),
            reason: origin.text,
            to: { ref: node.id, moment: origin.locator },
          });
      }
      if (node.collection === "history") {
        const year = Number(String(r.date).match(/^-?\d+/)?.[0]);
        if (Number.isInteger(year))
          for (const e of K.historyFor({
            regions: r.regions || [],
            from: Math.max(-9999, year - 10),
            to: Math.min(9999, year + 10),
            limit: 12,
          }).filter((x) => x.ref !== node.id))
            options.push(
              route(
                e.ref,
                e.title,
                "Context only · " + e.date,
                e.reason + "; participation is not established.",
              ),
            );
      }
      for (const tag of (r.tags || r.themes || []).slice(0, 4))
        options.push({
          id: "search:" + tag,
          title: "Explore “" + tag + "”",
          status: "Search the shared archive",
          reason:
            "Look for this recorded term in ideas, research and world history.",
          to: { query: tag },
        });
    }
  }
  $("demo").hidden = state.ref !== initial.ref;
  $("title").textContent = title;
  $("body").textContent = state.missing
    ? "This moment is unavailable. Choose another thread."
    : body;
  $("kind").textContent = kind;
  $("back").disabled = !state.depth;
  $("pick").max = Math.max(1, options.length - 1);
  choose(options.findIndex((o) => (o.key ?? o.id) === state.selected));
  if (focus) {
    $("title").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}
$("pick").oninput = (e) => choose(Number(e.target.value));
$("prev").onclick = () => choose(index - 1);
$("next").onclick = () => choose(index + 1);
$("follow").onclick = () => {
  if (options[index]) move(options[index].to);
};
$("back").onclick = () => history.back();
$("home").onclick = () => move({ all: true });
$("find").onclick = () => {
  dialog.showModal();
  $("query").focus();
};
$("cancel").onclick = () => dialog.close();
dialog.querySelector("form").onsubmit = (e) => {
  e.preventDefault();
  const q = $("query").value.trim();
  dialog.close();
  move(q ? { query: q } : { all: true });
};
$("aside").onclick = () => {
  state = { ...state, reveal: !state.reveal };
  history.replaceState(state, "");
  render(state);
};
window.onpopstate = () => render(readLocation(), true);
new ResizeObserver(
  () =>
    canvas.clientWidth &&
    canvas.clientHeight &&
    weave(
      canvas,
      options.map((x) => x.id),
      index,
    ),
).observe(canvas);
const demo = ["athenaeum/idea/imp20261113-63", "athenaeum/curated/top-024"];
$("demo").onclick = () => move({ journey: demo });
const info = $("build").querySelector("div");
for (const line of [
  "ATH-AST-03 + Reading Together + Indirect paths",
  "Experimental · pending independent review",
  "Example vault active · " + K.stats().canonicalIdeas + " ideas",
  "Revision · " + build.revision,
  "Repository baseline · " + build.baseline,
  "Built · " + build.utc,
])
  info.append(para(line));
render(readLocation());
