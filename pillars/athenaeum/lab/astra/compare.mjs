// A pair consists only of canonical moment locators. Text and edges always come from the API.
function element(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function choices(name, rows, current, onChange) {
  const select = document.createElement("select");
  select.setAttribute("aria-label", name);
  for (const [id, title] of rows) select.add(new Option(title, id));
  select.value = current;
  select.onchange = () => onChange(select.value);
  return select;
}
function edgeDescription(edge) {
  const { relation: r, direction } = edge;
  return [
    r.type,
    direction,
    r.status,
    r.provenance?.actor,
    r.reason || r.provenance?.basis,
  ]
    .filter(Boolean)
    .join(" · ");
}
export function comparison(K, open) {
  const hold = document.getElementById("hold");
  const clear = document.getElementById("clear");
  const tray = document.getElementById("pair");
  let held;
  function preview(option, current) {
    const target = option?.to;
    const locator = target?.moment || K.versions(target?.ref)[0]?.locator;
    const candidate = locator || current;
    const a = held && K.get(held.split("#")[0]);
    clear.hidden = !held;
    clear.textContent = held ? "Held · " + a.title + " · Release" : "";
    hold.hidden = !candidate || candidate === held;
    hold.textContent = held
      ? "Compare with held thought"
      : locator
        ? "Hold this thread"
        : "Hold current idea";
    hold.onclick = () => {
      if (!held) {
        held = candidate;
        preview(option, current);
        clear.focus();
      } else open({ pair: [held, candidate] });
    };
    clear.onclick = () => {
      held = null;
      preview(option, current);
      hold.focus();
    };
  }
  function display(pair, replace) {
    tray.replaceChildren();
    tray.hidden = !pair;
    document.querySelector("main").hidden = !!pair;
    if (!pair) return;
    const title = element("h1", "Reading together");
    title.tabIndex = -1;
    const close = element("button", "Return to weave");
    close.onclick = () => history.back();
    tray.append(close, title);
    const refs = pair.map((locator) => locator.split("#")[0]);
    const nodes = refs.map((ref) => K.get(ref));
    const edges = refs.map((ref) => K.connections(ref));
    const columns = element("div", "");
    columns.className = "readings";
    tray.append(columns);
    if (pair.some((locator) => !K.moment(locator))) {
      tray.append(
        element(
          "p",
          "One moment is unavailable. Return to the weave to choose another.",
        ),
      );
      return;
    }
    for (const [i, node] of nodes.entries()) {
      const reading = element("section", "");
      const m = K.moment(pair[i]);
      const versions = K.versions(node.id);
      const selector = choices(
        "Version " + (i + 1),
        versions.map((v, n) => [
          v.locator,
          n === 0
            ? "Origin"
            : (v.type === "position-change"
                ? "Change of position "
                : "Refinement ") + n,
        ]),
        m.locator,
        (locator) => {
          const next = pair.slice();
          next[i] = locator;
          replace(next, i);
        },
      );
      selector.hidden = versions.length === 1;
      reading.append(
        element("h2", node.title),
        selector,
        element(
          "small",
          [
            m.actor || "Author unrecorded",
            m.date,
            m.source,
            m.supersedes && "Replaces " + m.supersedes,
          ]
            .filter(Boolean)
            .join(" · "),
        ),
        element("p", m.text),
      );
      const inspect = element("button", "Open reading " + (i + 1));
      inspect.onclick = () => open({ ref: node.id, moment: m.locator });
      reading.append(inspect);
      for (const e of edges[i].filter((e) => e.relation.type === "prior-art")) {
        const evidence = K.get(e.other);
        const details = element("details", "");
        details.append(
          element("summary", "Inspect prior art"),
          element("p", edgeDescription(e)),
          element("p", evidence.record.priorArt),
        );
        const source = element("button", "Open research record");
        source.onclick = () => open({ ref: e.other });
        details.append(source);
        reading.append(details);
      }
      columns.append(reading);
    }
    if (refs[0] === refs[1]) {
      tray.append(
        element("h2", "One idea, two readings"),
        element(
          "p",
          pair[0] === pair[1]
            ? "Select another version to compare."
            : "Only an explicit owner decision is labeled a change of position.",
        ),
      );
      return;
    }
    const explore = element("button", "Explore indirect paths →");
    explore.onclick = () => open({ journey: refs });
    columns.before(explore);
    const direct = edges[0].filter((e) => e.other === refs[1]);
    for (const e of direct)
      tray.append(
        element(
          "p",
          "Direct link from the perspective of reading 1 · " +
            edgeDescription(e),
        ),
      );
    const shared = [...new Set(edges[0].map((e) => e.other))].filter((ref) =>
      edges[1].some((e) => e.other === ref),
    );
    shared.sort(
      (a, b) =>
        Number(K.get(a).collection === "inquiry") -
        Number(K.get(b).collection === "inquiry"),
    );
    const meeting = element("h2", "Where they meet");
    meeting.tabIndex = -1;
    tray.append(meeting);
    if (shared.length) {
      const strongest = K.get(shared[0]);
      const isRecorded = edges.every((list) =>
        list.some(
          (e) => e.other === strongest.id && e.relation.status === "recorded",
        ),
      );
      const jump = element(
        "button",
        (isRecorded ? "Both records link to " : "Shared context · ") +
          strongest.title +
          " ↓",
      );
      jump.className = "finding";
      jump.onclick = () => {
        meeting.focus();
        meeting.scrollIntoView({ block: "start" });
      };
      columns.before(jump);
    }
    if (!shared.length)
      tray.append(
        element(
          "p",
          "No shared neighboring record in the visible connections.",
        ),
      );
    else
      tray.append(
        element(
          "p",
          "Both readings have a route to the same record. Each route keeps its own status. A shared destination alone establishes no causal link.",
        ),
      );
    for (const ref of shared) {
      const group = element("section", "");
      const link = element("button", K.get(ref).title + " →");
      link.onclick = () => open({ ref });
      group.append(link);
      for (const [i, list] of edges.entries()) {
        for (const e of list.filter((e) => e.other === ref))
          group.append(
            element("p", "Reading " + (i + 1) + " · " + edgeDescription(e)),
          );
      }
      tray.append(group);
    }
  }
  return { preview, display };
}
