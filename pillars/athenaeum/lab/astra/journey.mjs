import { routesBetween } from "./paths.mjs";

function item(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}
function action(text, fn) {
  const b = item("button", text);
  b.onclick = fn;
  return b;
}
export function showJourney(K, state, move) {
  const area = document.querySelector("#journey");
  area.replaceChildren();
  area.hidden = !state.journey;
  if (!state.journey) return;
  const [from, to] = state.journey;
  const name = (id) => K.get(id)?.title || "Unavailable record";
  const result = routesBetween(K, from, to, state);
  const index = Math.min(
    state.routeIndex || 0,
    Math.max(0, result.paths.length - 1),
  );
  const path = result.paths[index];
  function update(change) {
    move({
      journey: state.journey,
      proposals: state.proposals,
      exclude: state.exclude,
      ...change,
    });
  }
  const heading = item("h1", "What connects these ideas?");
  heading.tabIndex = -1;
  area.append(
    action("‹ Back", () => history.back()),
    heading,
    item("p", name(from) + "   →   " + name(to)),
  );
  const filter = action(
    state.proposals === false
      ? "Allow proposed links"
      : "Exclude proposed links",
    () => update({ proposals: state.proposals === false }),
  );
  filter.id = "filter";
  area.append(filter);
  if (state.exclude)
    area.append(
      action("Restore “" + name(state.exclude) + "”", () =>
        update({ exclude: null }),
      ),
    );
  if (path) {
    const nav = item("nav", "");
    nav.setAttribute("aria-label", "Alternative paths");
    result.paths.forEach((p, i) => {
      const b = action("Path " + (i + 1), () => update({ routeIndex: i }));
      b.setAttribute("aria-pressed", String(i === index));
      nav.append(b);
    });
    area.append(nav);
    const through = path.ids.slice(1, -1);
    const summary = item(
      "h2",
      through.length ? through.map(name).join(" → ") : "Direct connection",
    );
    area.append(
      summary,
      item(
        "p",
        path.steps.length +
          (path.steps.length === 1 ? " link · " : " links · ") +
          path.proposed +
          " proposed",
      ),
    );
    if (
      from === "athenaeum/idea/imp20261113-63" &&
      to === "athenaeum/curated/top-024"
    ) {
      const prompt = through.includes("athenaeum/curated/top-008")
        ? "If a plant can supply both heat and electricity, which output would the water system need, and when?"
        : through.some((id) => name(id).includes("Atmospheric Water"))
          ? "How would you compare harvesting moisture from air with removing salt from water at the same site? What local measurements would decide it?"
          : through.some((id) =>
                name(id).includes("Nuclear-Powered Desalination"),
              )
            ? "A turbine uses a spare corner of a field. Could a water plant use spare generating capacity the same way? What happens when the water is needed at peak demand?"
            : "A farm can have spare land and still lack water. If its wind turbines powered irrigation, which constraint would you measure first — usable land, water supply, or the hours when power is available?";
      area.append(
        item("small", "Astra · thought experiment"),
        item("p", prompt),
      );
    }
    if (path.proposed)
      area.append(
        item(
          "p",
          "This reading depends on editorial proposals. Exclude them to test how much the records alone explain.",
        ),
      );
    else
      area.append(
        item(
          "p",
          "Every step is recorded or confirmed. The path itself is an interpretation.",
        ),
      );
    const list = item("ol", "");
    for (const [i, step] of path.steps.entries()) {
      const r = step.relation;
      const li = item("li", "");
      const meta = item(
        "small",
        r.type +
          " · " +
          r.status +
          " · " +
          (r.provenance?.actor || "Author unrecorded"),
      );
      const target = action(name(step.other) + " →", () =>
        move({ ref: step.other }),
      );
      li.append(
        meta,
        target,
        item("p", r.reason || r.provenance?.basis || "No reasoning recorded."),
      );
      const evidence = item("details", "");
      evidence.append(
        item("summary", "Check this link"),
        item("p", name(r.from) + " → " + name(r.to)),
        item(
          "p",
          step.direction === "incoming"
            ? "Read in reverse here."
            : "Read in the recorded direction.",
        ),
        item("p", r.provenance?.basis || "Basis unrecorded"),
        item("p", "Source · " + (r.provenance?.source || "Unrecorded")),
        item("code", r.id),
      );
      li.append(evidence);
      if (step.other !== to) {
        const remove = action("Try without this step", () =>
          update({ exclude: step.other }),
        );
        remove.setAttribute("aria-label", "Try without " + name(step.other));
        li.append(remove);
      }
      list.append(li);
    }
    area.append(list);
    const prompt = through.find((id) => K.get(id).collection === "inquiry");
    if (prompt) {
      const at = path.ids.indexOf(prompt);
      area.append(
        item("h2", "Test the analogy"),
        item(
          "p",
          "What would have to be true for “" +
            name(path.ids[at - 1]) +
            "” and “" +
            name(path.ids[at + 1]) +
            "” to answer the same question?",
        ),
      );
    }
  } else {
    area.append(
      item("h2", "No path found under these limits"),
      item(
        "p",
        "An empty search leaves the relationship unresolved. Try restoring a step or allowing proposals.",
      ),
    );
  }
  const limits = item("details", "");
  limits.append(
    item("summary", "How the search works"),
    item(
      "p",
      "Up to four distinct readings within five links. Fewer proposals first, then fewer steps. A route may read a link backwards. Only one edge per neighboring record is used. Shared subjects do not establish causation.",
    ),
    item(
      "p",
      result.limited
        ? "A search budget was reached. More routes may exist."
        : "The search stayed within its work limits.",
    ),
  );
  area.append(limits);
  const rejected = item("details", "");
  rejected.append(
    item(
      "summary",
      "Set aside during this search (" + result.rejected.length + ")",
    ),
  );
  if (!result.rejected.length)
    rejected.append(
      item(
        "p",
        "No set-aside links encountered in this example. Excluding a step here changes only this search.",
      ),
    );
  for (const r of result.rejected)
    rejected.append(
      item(
        "p",
        [
          name(r.from) + " → " + name(r.to),
          "Rejected by owner",
          r.type,
          r.provenance?.actor,
          r.reason,
          r.provenance?.source,
        ]
          .filter(Boolean)
          .join(" · "),
      ),
    );
  area.append(rejected);
  heading.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
