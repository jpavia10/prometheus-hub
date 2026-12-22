#!/usr/bin/env node
/* Fails when a shipped file carries a dollar amount, an APR, a card- or account-like number,
   or an email address, unless that file is on the reference allow-list below.
   Shipped means the static site: deck/, kit/, pillars/, and the root shell.
   Reference datasets (issuer tables, worked cases, the Icarus sample, Apollo foods, fee
   schedules, lure corpora, the public presence card) are listed on purpose. A view is not. */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";

/* Private words (2026-11-20, owner): a home street name reached three public pillars through an AI drop and was erased from
   git history. The guard keeps only the SHA-256 of each lower-case word, so the guard itself publishes nothing, and it scans
   every text file in the repository (docs and collaborators too), allow-list or not. */
export const PRIVATE_SHA256 = new Set([
  "1542bcf466dd3989343d451e220f528e7d74a68c201d913dea38c596a23334bf",
]);
const sha = (w) => createHash("sha256").update(w).digest("hex");
export function privateWords(text) {
  const hits = new Set();
  for (const w of String(text).toLowerCase().match(/[a-z]{4,}/g) || []) if (PRIVATE_SHA256.has(sha(w))) hits.add(w.length);
  return hits.size;
}

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..", "..");
const SKIP = new Set([".git", "node_modules", "proofs", "docs", "artifacts", ".github", "tools", "collaborators"]);
const TEXT = new Set([".js", ".mjs", ".html", ".json", ".css", ".webmanifest", ".svg", ".md", ".txt"]);

/** path prefix (posix, relative) and why it may contain the patterns. */
export const ALLOW = [
  ["deck/data/issuers.json", "issuer minimum-payment reference"],
  ["deck/data/offers.json", "published promo terms"],
  ["deck/data/payoff-cases.json", "worked payoff cases"],
  ["deck/data/money-words.js", "payoff copy templates"],
  ["deck/data/demo.js", "invented demo deck, not an account"],
  ["tools/deck/sources/money-offers.js", "offer reference (moved from the retired Money pillar, 2026-12-07)"],
  ["tools/deck/sources/money-issuers.js", "issuer reference (moved from the retired Money pillar, 2026-12-07)"],
  ["pillars/kairos/fixed-dates.js", "statutory deadline reference (KAI-GEM-10): Kern County / DMV penalty schedules carry fixed statutory costs ($10 installment cost, $15 redemption fee) — public fee schedules, not account data"],
  ["pillars/icarus/", "sample journal, rule formulas, and market-day reference"],
  ["pillars/apollo/foods.js", "food reference"],
  ["pillars/apollo/lookup.js", "nutrition lookup reference"],
  ["pillars/apollo/exercises.js", "exercise reference"],
  ["pillars/apollo/data/", "food and exercise reference"],
  ["pillars/selling/", "published marketplace fee schedule"],
  ["pillars/hermes/lures.js", "phishing-lure reference"],
  ["pillars/hermes/phishing-lures.js", "phishing-lure reference"],
  ["pillars/hermes/operators.js", "mail-search examples"],
  ["pillars/hermes/docs/", "queue examples"],
  ["pillars/athenaeum/history-seed.js", "world-history shelf, including historical prices"],
  ["pillars/odyssey/cities.js", "place cards quoting official tourism pages (a city's history can name a price, e.g. Las Vegas's $70-million canopy)"],
  ["pillars/athenaeum/data/", "chronicle reference"],
  ["pillars/bastion/data/", "public-agency contacts in the readiness reference"],
  ["pillars/kin/docs/REQUESTS.md", "record-request letters: public office fees and the offices' own public addresses (Barnardo's, Mt. Elliott, MDHHS, USCIS, VA); no account or card numbers"],
  ["pillars/calliope/library/walden.md", "Walden (1854), the published book: Thoreau's own accounts for building his house and growing beans in 1845"],
  ["pillars/sylade/", "public presence address, not a private inbox"],
  ["pillars/hermes/research/", "public vendor quotas and prices (second-reader checks)"],
  ["pillars/hearth/research/", "public scan-app prices (second-reader checks)"],
  ["pillars/garage/fees.js", "California DMV/BAR published fee schedule (GAR-GEM-12, 2026-11-21): registration, smog and VLF amounts for both vehicles — public fees, not account data"],
  ["pillars/continuity/small-estate.js", "California Probate Code statutory limits (CON-GEM-06, 2026-11-21): small-estate and primary-residence thresholds — public law, not account data"],
  ["pillars/games/gta6-facts.js", "GTA VI facts (2026-11-19): public store list prices quoted from the PlayStation and Xbox stores, not personal money"],
  ["pillars/records/tax-forms-2026.js", "Tax-form reference (2026-11-19): IRS and FTB thresholds quoted from the form instructions, not personal money"],
  ["pillars/kin/album/catalog.js", "Kin media folder listing (2026-11-25): Drive file ids and the family blog's numeric photo file names, not card numbers"],
  ["pillars/kin/lineage/album.js", "Kin family album (2026-11-25): Drive file ids, picture sizes and years, not card numbers"],
  ["pillars/odyssey/photos.js", "Odyssey trip photos (2026-11-19): the ids are camera timestamps (YYYYMMDDhhmmss), not card numbers"],
  ["pillars/polis/kern-rules.js", "Kern County ordinance reference (POL-GEM-04, 2026-11-19): statutory stop-work fines quoted from the county code, not money of Joseph's"],
  ["pillars/hearth/permits.js", "building-code reference (HEA-GEM-17): CRC R315's $1,000-of-work threshold for CO alarms"],
  ["kit/vendor/", "third-party libraries, unmodified (three.js 0.170, MIT; added 2026-11-20 for the Garage showroom): a library author's copyright email and minified digits, no personal data"],
  ["pillars/continuity/legacy-policies.js", "provider legacy-policy reference (CON-GEM-03): a help-centre URL's article id matches the card pattern; no account numbers"],
  ["pillars/aegis/research-r11.js", "public reference (run 11, 11 Dec 2026): Covered California tiers and out-of-pocket maximums, umbrella and life insurance terms as the state and insurers publish them"],
  ["pillars/aether/research-r11.js", "public reference (run 11, 11 Dec 2026): USGS earthquake magnitudes and NWS wind criteria (numbers, not money; flagged by its pattern only)"],
  ["pillars/atlas/research-r11.js", "public reference (run 11, 11 Dec 2026): 2027 SDI, PFL, UI and retirement-plan limits and withholding figures from EDD and the IRS"],
  ["pillars/bastion/research-r11.js", "public reference (run 11, 11 Dec 2026): Red Cross and FEMA water and generator figures (flagged by its pattern only)"],
  ["pillars/continuity/research-r11.js", "public reference (run 11, 11 Dec 2026): how to search PBGC and unclaimed-property databases; no account data"],
  ["pillars/foundry/research-r11.js", "public reference (run 11, 11 Dec 2026): distributors' public part prices and USPTO's published fees"],
  ["pillars/kin/research-r11.js", "public reference (run 11, 11 Dec 2026): the Michigan archives' public contact address and published request fees; no account data"],
  ["pillars/mythos/research-r11.js", "public reference (run 11, 11 Dec 2026): KDP and IngramSpark published royalty terms and fees"],
  ["pillars/observatory/research-r11.js", "public reference (run 11, 11 Dec 2026): agencies' published contract and program amounts"],
  ["pillars/odyssey/research-r11.js", "public reference (run 11, 11 Dec 2026): California State Parks' day-use fees and Mexico's published entry rules"],
  ["pillars/records/research-r11.js", "public reference (run 11, 11 Dec 2026): the state's homeowners' exemption and DMV smog and registration fees as published"],
  ["pillars/aegis/research-r9.js", "public reference (run 9, 6 Dec 2026): California minimum insurance limits, FAIR Plan and CEA terms and statutory thresholds as the DMV, CDI and the plans publish them"],
  ["pillars/atlas/research-r9.js", "public reference (run 9, 6 Dec 2026): IRS, SSA and EDD wage bases, rates and caps; Labor Code rules"],
  ["pillars/hearth/research-r10.js", "public reference (run 10, 10 Dec 2026): Kern permit fees, the air district's change-out voucher amounts and published appliance figures"],
  ["pillars/records/research-r10.js", "public reference (run 10, 10 Dec 2026): DMV license and ID fees and the Kern Recorder's copy fees as the agencies publish them"],
  ["pillars/hearth/research-r9.js", "public reference (run 9, 6 Dec 2026): code thresholds and published rebate amounts from the agencies and utilities"],
  ["pillars/kin/research-r9.js", "public reference (run 9, 6 Dec 2026): public records: obituary and record transcriptions that quote historical dollar figures, no account data"],
  ["pillars/kin/research-r8.js", "public records (run 8): obituary and record transcriptions that quote historical dollar figures, no account data"],
  ["pillars/bastion/research-r6.js", "public reference (runs 4 and 6): official alert channels and checklists; archive and page ids, no account numbers"],
  ["pillars/continuity/research-r6.js", "public reference (run 6): Kern Superior Court probate forms and their statutory fees"],
  ["pillars/hearth/research-r6.js", "public reference (run 6): Kern's permit fee schedule and maker catalogue ids for the deck"],
  ["pillars/hermes/research-r6.js", "public reference (run 6): archive capture ids and agencies' published reporting addresses"],
  ["pillars/observatory/research-r6.js", "public reference (run 4): publishers' feed and post ids, no account numbers"],
  ["pillars/privacy/research-r6.js", "public reference (run 4): services' help-page ids, no account numbers"],
  ["pillars/records/research-r6.js", "public reference (run 6): DMV fees and rules as the DMV states them"],
  ["pillars/continuity/research-r7.js", "public reference (run 7): the AHCD and beneficiary rules, statutory fees quoted from their sources"],
  ["pillars/hearth/research-r7.js", "public reference (run 7): Kern's deck permit fee schedule worked for the deck"],
  ["pillars/kin/research-r7.js", "public reference (run 7): the State Department's child passport fees"],
  ["pillars/mythos/research-r7.js", "public reference (run 7): the Copyright Office's registration fees"],
  ["pillars/odyssey/research-r7.js", "public reference (run 7): park pass, entry and trip fees from official pages"],
  ["pillars/records/research-r7.js", "public reference (run 7): Kern property tax penalties and passport fees"],
  ["pillars/bastion/research-r7.js", "public reference (Muse-checked 25 Nov): Ready.gov and Red Cross kit items, a retail price quoted in one"],
  ["pillars/privacy/research-r7.js", "public reference (Muse-checked 25 Nov): people-search sites' own published opt-out addresses, no personal data"],
  ["pillars/hermes/billers.js", "billers' public sender domains, service and fraud numbers and report addresses, from their own sites"],
  ["pillars/kin/lineage/data.js", "historical 1921 Michigan WWI veteran bonus record ($15/month statutory rate), archival evidence, not personal banking"],
  ["pillars/kin/lineage/stories.js", "historical 1921 Michigan WWI veteran bonus narrative ($15/month statutory rate), archival prose, not personal banking"],
  ["pillars/hearth/deck-ref.js", "public reference (Drive _kept): Kern County Building Inspection public scheduling contact & CRC deck BOM"],
  ["pillars/quartermaster/", "mountain valley-run fuel vs shipping break-even calculator examples, not personal banking"],
];

const ALLOW_EMAIL = new Set([
  "sylade.ais@gmail.com", // public presence address
  "paypal-support@gmail.com", // Hermes lookalike example, not a contact
]);

/* $952.19, $1,000, $20. A lone $0 or $1 (a regex backreference) is not an amount. */
const DOLLAR = /\$\s*(?:\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+\.\d{2}|\d{2,})(?!\d)/;
/* 11.99%, apr: 11.99, "apr": 11.99. The month abbreviation apr: 4 does not match. */
const APR = /\b\d{1,2}\.\d{2}\s*%|\bapr\s*[:=]\s*\d+\.\d+|"apr"\s*:\s*\d+|\bAPR\b[^%\n]{0,24}\d+(?:\.\d+)?/;
const CARD = /\b(?:\d{4}[- ]?){3}\d{4,7}\b|\b\d{13,19}\b/;
const ACCOUNT = /\b(?:account|acct|card)\s*(?:number|no\.?|#)?\s*[:#]?\s*\d{6,}\b/i;
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

function relPosix(file) {
  return path.relative(ROOT, file).split(path.sep).join("/");
}

export function allowed(rel) {
  return ALLOW.some(([prefix]) => rel === prefix || rel.startsWith(prefix));
}

function walk(dir, out) {
  for (const name of readdirSync(dir)) {
    if (dir === ROOT && SKIP.has(name)) continue;
    const p = path.join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (TEXT.has(path.extname(name).toLowerCase())) {
      const rel = relPosix(p);
      if (rel.endsWith(".md") || rel.endsWith(".txt")) {
        if (!rel.startsWith("pillars/")) continue;
      }
      out.push(p);
    }
  }
}

function emails(line) {
  const hits = [];
  for (const m of line.matchAll(EMAIL)) {
    const addr = m[0];
    if (ALLOW_EMAIL.has(addr.toLowerCase())) continue;
    if (/@example\.com$/i.test(addr)) continue;
    hits.push(addr);
  }
  return hits;
}

export function scanFile(rel, text) {
  if (allowed(rel)) return [];
  const hits = [];
  const lines = text.split(/\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const found = [];
    if (DOLLAR.test(line)) found.push("dollar");
    if (APR.test(line)) found.push("apr");
    if (CARD.test(line)) found.push("card");
    if (ACCOUNT.test(line)) found.push("account");
    if (emails(line).length) found.push("email");
    if (found.length) hits.push({ file: rel, line: i + 1, kind: found.join("+"), text: line.trim().slice(0, 160) });
  }
  return hits;
}

export function scanTree(root = ROOT) {
  const files = [];
  walk(root, files);
  const hits = [];
  for (const file of files) {
    let text = "";
    try { text = readFileSync(file, "utf8"); } catch (e) { continue; }
    hits.push(...scanFile(relPosix(file), text));
  }
  return hits;
}

/* Every text file in the repository, for the private-word list (not the money patterns). */
export function scanPrivate(root = ROOT) {
  const hits = [];
  (function walkAll(dir) {
    for (const name of readdirSync(dir)) {
      if (name === ".git" || name === "node_modules") continue;
      const p = path.join(dir, name);
      const st = statSync(p);
      if (st.isDirectory()) walkAll(p);
      else if (TEXT.has(path.extname(name).toLowerCase()) || /\.(py|yml|yaml|csv|tsv|jsonl)$/i.test(name)) {
        let text = "";
        try { text = readFileSync(p, "utf8"); } catch (e) { continue; }
        text.split(/\n/).forEach((line, i) => { if (privateWords(line)) hits.push({ file: relPosix(p), line: i + 1, kind: "private", text: "(a private word; the guard does not print it)" }); });
      }
    }
  })(root);
  return hits;
}

const isCli = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isCli) {
  const hits = [...scanTree(), ...scanPrivate()];
  if (!hits.length) {
    console.log("GUARD_OK");
    process.exit(0);
  }
  for (const h of hits) console.error(`${h.file}:${h.line}: ${h.kind}: ${h.text}`);
  console.error(`GUARD_FAIL ${hits.length}`);
  process.exit(1);
}
