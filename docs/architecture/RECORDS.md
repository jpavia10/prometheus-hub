<!-- doc-status: current; normative: yes -->
# Records, references and relationships

The contract every pillar and every contributor follows for the information Prometheus keeps (Claude, 10 Dec 2026; from the
owner's evolution commission, Phase 1). Code: `kit/records.js` (the resolver and the generated map), `kit/links.js` (relationships),
`tools/registry/records_map.py` (writes the map), checks in `tools/registry/validate.mjs` and `proofs/unit/records.test.mjs`.

## 1. Four kinds of information, kept apart

| Kind | What it is | Where it lives | Who may change it |
|---|---|---|---|
| Authoritative record | A fact of the owner's life the pillar exists for: a service done on the Sorento, a room, a warranty, a family member's date | The owning pillar's declared collection (`records` in its `pillar.json`) | That pillar only |
| Relationship | A typed, attributed claim that two records are connected | `kit/links.js` (`prometheus.bus.links`) | The person, or a contributor as a proposal |
| Derived view | Anything computed from records: the hub's Today, search results, countdowns, a context packet for an AI | Nowhere permanent; rebuilt when shown | Nobody: a view never writes back |
| Shared knowledge | General facts many pillars draw on: world history, inventions, prior art | Athenaeum (`pillars/athenaeum/data/`) | Athenaeum, with sources |

The hub is not a second database. It reads a pillar's declared collection when it needs a title or a status and keeps no copy.

## 2. Naming a record

A record is named by where it lives: `<pillar>/<collection>/<id>`, each part URI-encoded, for example `garage/service/mxk2a9q1b3c`.
`<pillar>/<collection>/<id>@<rev>` names a revision where a collection keeps them (Odyssey's trips carry `rev`).

- The id is the record's `id` field, which the kit store gives every row it adds. A title, a file name, a position in a list or a date is never an identity. (Apollo's day log is the one map keyed by date; its id is that date because the day is the record.)
- The collection names come from the owning pillar's manifest, so a reference stays valid when the pillar redraws its screens.
- `PRec.resolve(ref)` returns the record's live title and status, whether it was found, the key it came from and its visibility. A missing record says `missing`; it is never guessed.
- Old links that name only a pillar still resolve (`PRec.find`), to the first collection holding the id; new links name the collection.
- A pillar opened at `#rec=<reference>` shows that record: it switches to the right view (Garage to the right vehicle), opens the
  tab that holds it and marks it (`PK.reveal` in `kit/kit.js`). A deadline whose `ref` is a reference opens this way from the hub
  and from Kairos, so an obligation always leads back to the record that owns it.

## 3. Relationships

A link stores `{ fromPillar, fromCollection, fromId, toPillar, toCollection, toId, kind, label, basis, review, source, at }` and nothing
of either record. `basis` says what the link claims:

| basis | Meaning | Default review |
|---|---|---|
| `user` | The owner made it | accepted |
| `source` | A document says so (name it in `source`) | accepted |
| `structural` | One record is part of the other (a material of a renovation phase) | accepted |
| `calculated` | Computed by a stated rule (the next oil change from the last one and the interval) | accepted |
| `ai-proposed` | A contributor suggests it | proposed, until the owner accepts or rejects it (`PLinks.review`) |
| `proximity` | Near in place or time, nothing more | accepted as proximity only |
| `causal` | One led to the other, with a source | accepted |
| `disputed` | Two sources disagree | disputed |

An association is not evidence: an ancestor alive during a war did not thereby serve in it, a coin struck in a crisis does not
place its owner in that crisis, and two records with similar titles are not the same record. Such links carry `proximity`, never
`source` or `causal`.

## 4. Visibility

Every collection is `standard` or `private`. A pillar whose registry `protectionLevel` is `private_local`, `journal_only` or
`ram_crypto_only` is private, and a collection may be private on its own (Apollo's day logs and meals are health records).
Private records show only on the owner's own device: they never go into a repository file, a fixture, a log, a screenshot, a
preview or an AI context packet without the owner's say. `PRec.visibility(ref)` answers it for any reference.

## 5. Declaring a collection

In `pillars/<id>/pillar.json`, `records` lists the pillar's real record lists and nothing else (settings, seed flags and caches stay
in `owns` only):

```json
{ "collection": "service", "key": "prometheus.garage.history", "kind": "service done", "title": "service",
  "titleAlt": ["name"], "status": "state", "statusDefault": "open",
  "storage": "local | map | idb", "mirror": "key of the saved copy (idb)", "seed": "window global used until the pillar writes",
  "idPrefix": "phase-", "visibility": "private" }
```

Only `collection`, `key`, `kind` and `title` are required. `status` is a field name or one of the shared rules in `kit/records.js`
(`archived-flag`, `foundry-stage`, `doc-due`, `interval`, `done-flag`, `done-date`). After changing a manifest, run
`python3 tools/registry/records_map.py`; CI fails when the map is stale, when a collection is unnamed or declared twice, when its
key is not owned, and when a pillar adds rows to a list its manifest does not declare (`proofs/unit/records.test.mjs`).

## 6. Workflows built on it

**Vehicle maintenance (Workflow C, deck d175).** Garage owns the schedule and every service done; the rest only read or link.
1. Garage works out when each service falls due from its interval and the last service of that item (matched by the item's id,
   so renaming an interval keeps its history), and publishes one obligation per item to the deadline bus with
   `ref: "garage/schedule/<id>"` plus what the owner's manual says the service takes (`needs`, `needsSrc`: the page). A new due
   date reopens the obligation; the same date leaves a "done" mark alone.
2. The hub's Today and Kairos list the obligation and open the exact schedule item in Garage.
3. Quartermaster reads the published obligations due in the next 60 days and queues the documented supplies onto the valley run,
   linked to the schedule item (`basis: "source"`, the manual's page). Nothing the manual does not state is filled in: part
   numbers are "not on file".
4. Logging the service in Garage moves the obligation to the next date. The logged service offers "File the receipt in Records":
   Records opens with the form filled in, and Register links the new document to the service (`kind: "receipt"`, `basis: "user"`).
   Garage shows the receipt on the service and Records shows what the document is for; each opens the other.

Browser proof: `WORKFLOW-C` in `proofs/run.py` walks all of it in Chromium on a phone-sized screen.

**Renovation to documented asset (Workflow B, deck d176).** Hearth owns the renovation and what it installs.
1. Quartermaster lists the materials still to buy for renovations not yet finished (read from Hearth's list) and queues one onto the
   valley run linked to the material (`basis: "structural"`); Hearth's material row shows it on the run, and bought once the stop is done.
2. A renovation hands over to Argus for its before or after photos; the photos saved there are linked to it (`kind: "shows"`). The
   start gate counts them.
3. Once a renovation has started, "Record what was installed" opens Hearth's item form filled in (its room, today); the new item is
   linked to the renovation (`kind: "built-in"`, `basis: "structural"`), and each shows the other.
4. An item hands over to Records for its documents (`kind: "documented-by"`), to Aegis to say which policy covers it (Aegis asks,
   the person picks, `kind: "covers"`), and sets its own upkeep (what, how often) whose next date reaches Kairos and the hub with
   the item's reference. Its warranty date does too (source `hearth-warranty`).
5. Every hand-off carries a way back (`back`), shown once the record is saved.

Before d176 Hearth wrote a placeholder document straight into Records and matched existing documents by title; it now hands over
like every other pillar. Still open: Hearth's "capital basis" button upserts a computed materials total into Records as a document;
a derived total belongs in a view, not in another pillar's records.

Browser proof: `WORKFLOW-B` in `proofs/run.py`.

**A family investigation (Workflow D, deck d178).** Kin owns the family history; its shipped research (people, events, sources,
questions, hypotheses, weighed conflicts, the research log) is a read-only dataset (`pillars/kin/lineage/data.js`) that Claude keeps
under the genealogical proof standard. What this device adds is kept beside it, never inside it:
1. **Testimony.** "Ask at the table" keeps a relative's answer in their own words with who answered, how (in person, a call, a text,
   a letter) and when (`kin/testimony/<id>`), linked to the question or hypothesis it bears on (`kind: "answers"`, `basis: "source"`,
   the source naming the person, the means and the date). It shows beside that question on the person's page and in the research
   plan as what they reported, to weigh against the records: never a fact, and it changes no conclusion by itself.
2. **Searches.** The research plan logs a search (question, where, terms, found or not, a note) as `kin/search/<id>`, linked to its
   question (`kind: "searched-for"`), so a search is not repeated and the search can be shown to be reasonably exhaustive. It lists
   with the shipped log and counts on the person's page.
3. **Unresolved claims and documentary evidence** stay where they were: the weighed conflicts and the sources in `data.js`, now
   named records (`kin/conflict/C11`, `kin/source/S-anc-tree`, `kin/question/Q22`, `kin/hypothesis/H8`) any pillar can link to.
4. **Historical context** comes from Athenaeum's one world-history dataset (`kit/history.js`), filtered to the family's own places
   and years; Kin keeps no history of its own.
5. Testimony and searches travel in "Send my additions" and merge by id ("Add someone's additions"); nothing is replaced. The ask
   ticks moved from `kin.asked` (outside the backup) into `prometheus.kin.asked`. Kin is private: none of it enters shared search or
   an AI context packet.

Claude correlates new testimony into the tree in a release, with its source, as it does for any record.

Browser proof: `KIN-WORK-D` in `proofs/run.py`.

**How a pillar hands over.** `PK.handTo(pillar, command, { fields, link, back }, page)` leaves the request for one page load;
`PK.takeHand(pillar, command)` collects it there. Nothing is saved until the person saves it in the receiving pillar, which then
links its new record with `PLinks.linkRefs(fromRef, toRef, { kind, basis, label })`. `PLinks.about(ref)` lists every live link
touching a record with the other end resolved; it is how a pillar shows what is linked to one of its records.

## 7. Not done yet

- Most collections keep no revisions; a change overwrites the row. Revision history is per collection and comes when a pillar needs it.
- Argus photos live in IndexedDB; outside Argus a photo resolves only through the backup's saved copy.
- Read-only datasets are collections with `storage: "static"` and a dotted `seed` (Athenaeum's curated library and world history
  since d177, Kin's questions, hypotheses, sources and conflicts since d178); they resolve only on a page that loads the dataset.
  Kin's people are not named records yet (the household `person` collection holds that name; lineage people need their own).
