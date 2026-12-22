/* Continuity · Sovereign Vault: real WebCrypto PBKDF2-SHA256 (250k iter) + AES-256-GCM encrypted emergency binder + non-secret readiness checklist.
   Passphrases and decrypted plaintext are NEVER saved to localStorage/sessionStorage. window.CONTINUITY = { encryptText, decryptVault, data } */
(function () {
  "use strict";
  const { $, h, day, toast, need, store, download, pickFile } = PK;
  const S = store("continuity"), app = $("#app");
  const KDF_ITERATIONS = 250000;

  // Existing sections are owner records. Startup must not seed, rewrite or filter them.
  const te = new TextEncoder(), td = new TextDecoder();
  const toB64 = (buf) => {
    const bytes = new Uint8Array(buf);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  };
  const fromB64 = (str) => {
    const bin = atob(str);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  };

  async function deriveKey(passphrase, saltBytes, iterations, usages) {
    if (!passphrase || String(passphrase).length < 8) throw new Error("Passphrase must be at least 8 characters");
    const subtle = (globalThis.crypto || window.crypto).subtle;
    const baseKey = await subtle.importKey("raw", te.encode(String(passphrase)), "PBKDF2", false, ["deriveKey"]);
    return subtle.deriveKey(
      { name: "PBKDF2", salt: saltBytes, iterations, hash: "SHA-256" },
      baseKey,
      { name: "AES-GCM", length: 256 },
      false,
      usages
    );
  }

  async function encryptText(plainText, passphrase) {
    const rng = globalThis.crypto || window.crypto;
    const subtle = rng.subtle;
    const salt = rng.getRandomValues(new Uint8Array(16));
    const iv = rng.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(passphrase, salt, KDF_ITERATIONS, ["encrypt"]);
    const ct = await subtle.encrypt({ name: "AES-GCM", iv }, key, te.encode(String(plainText || "")));
    return {
      v: 1,
      kdf: "PBKDF2-SHA256",
      iter: KDF_ITERATIONS,
      cipher: "AES-256-GCM",
      salt: toB64(salt),
      iv: toB64(iv),
      ct: toB64(ct),
      updatedAt: day(),
    };
  }

  /* A version 1 vault exactly as encryptText writes it (2026-12-10, SEC-01: a load used to take any file with a salt, an IV and a
     ciphertext, and decrypt trusted the file's iteration count). Returns what is wrong, or null. */
  const b64len = (x) => typeof x === "string" && x.length % 4 === 0 && /^[A-Za-z0-9+/]*={0,2}$/.test(x) ? x.length / 4 * 3 - (x.endsWith("==") ? 2 : x.endsWith("=") ? 1 : 0) : -1;
  const ENVELOPE_KEYS = ["v", "kdf", "iter", "cipher", "salt", "iv", "ct", "updatedAt"];
  function envelopeProblem(v) {
    if (!v || typeof v !== "object" || Array.isArray(v)) return "Not a Continuity vault file";
    /* C02 (2026-12-14, V4.1 round 8): exact key allowlist. Extra fields were accepted and persisted
       inside the stored envelope, so plaintext could ride into localStorage in an unknown field.
       Reject extras outright rather than normalizing them away silently. */
    const keys = Object.keys(v);
    if (keys.length !== ENVELOPE_KEYS.length || !ENVELOPE_KEYS.every((k) => Object.prototype.hasOwnProperty.call(v, k)))
      return "Not a version 1 Continuity vault (unexpected or missing envelope fields)";
    if (v.v !== 1 || v.kdf !== "PBKDF2-SHA256" || v.cipher !== "AES-256-GCM") return "Not a version 1 Continuity vault (AES-256-GCM, PBKDF2-SHA256)";
    if (!Number.isInteger(v.iter) || v.iter < 100000 || v.iter > 2000000) return "The vault's key-stretching count is out of range";
    if (b64len(v.salt) !== 16 || b64len(v.iv) !== 12 || b64len(v.ct) < 16) return "The vault's salt, IV or ciphertext is malformed";
    if (typeof v.updatedAt !== "string" || !/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/.test(v.updatedAt))
      return "The vault's updated date is malformed";
    return null;
  }

  /* C02 import allowlist: only the keys this pillar declares, each type-checked, before anything is
     written. vaultPrev is stripped (never imported) for compatibility with older exports; every other
     unknown key rejects the whole import. Returns an error string, or null when data is importable. */
  const IMPORT_KEYS = ["vault", "sections", "legacySetup", "binderSeedV1"];
  const SECTION_KEYS = ["id", "name", "status", "locator", "at"];
  function importDataProblem(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) return "This file carries no Continuity data";
    for (const k of Object.keys(data)) {
      if (k === "vaultPrev") continue;
      if (!IMPORT_KEYS.includes(k)) return `This file carries an unknown Continuity key (${k}): nothing was imported`;
    }
    if (data.vault != null) { const bad = envelopeProblem(data.vault); if (bad) return `The file's vault is not usable (${bad}): nothing was imported`; }
    if (data.sections != null) {
      if (!Array.isArray(data.sections)) return "The file's binder sections are malformed: nothing was imported";
      for (const sec of data.sections) {
        if (!sec || typeof sec !== "object" || Array.isArray(sec)) return "The file's binder sections are malformed: nothing was imported";
        if (!Object.keys(sec).every((k) => SECTION_KEYS.includes(k))) return "A binder section carries unknown fields: nothing was imported";
        if (typeof sec.name !== "string" || !sec.name || sec.name.length > 200) return "A binder section name is malformed: nothing was imported";
        if (typeof sec.locator !== "string" || sec.locator.length > 500) return "A binder section locator is malformed: nothing was imported";
        if (!["ready", "partial", "missing"].includes(sec.status)) return "A binder section status is malformed: nothing was imported";
        if (sec.id != null && typeof sec.id !== "string") return "A binder section id is malformed: nothing was imported";
        if (sec.at != null && typeof sec.at !== "string") return "A binder section date is malformed: nothing was imported";
      }
    }
    if (data.legacySetup != null) {
      if (typeof data.legacySetup !== "object" || Array.isArray(data.legacySetup)) return "The file's legacy setup marks are malformed: nothing was imported";
      if (!Object.entries(data.legacySetup).every(([k, v]) => k.length <= 100 && typeof v === "string" && v.length <= 100))
        return "The file's legacy setup marks are malformed: nothing was imported";
    }
    if (data.binderSeedV1 != null && typeof data.binderSeedV1 !== "boolean") return "The file's binder seed flag is malformed: nothing was imported";
    return null;
  }

  async function decryptVault(envelope, passphrase) {
    if (!envelope) throw new Error("No encrypted vault present");
    const bad = envelopeProblem(envelope);
    if (bad) throw new Error(bad);
    const subtle = (globalThis.crypto || window.crypto).subtle;
    const salt = fromB64(envelope.salt);
    const iv = fromB64(envelope.iv);
    const ct = fromB64(envelope.ct);
    const key = await deriveKey(passphrase, salt, envelope.iter, ["decrypt"]);
    try {
      const plain = await subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
      return td.decode(plain);
    } catch (e) {
      throw new Error("Wrong passphrase or tampered vault ciphertext");
    }
  }

  let unlockedText = null, unlockedEnvelope = null;
  let editorDirty = false;
  /* Bumped by every lock, seal, load and import (2026-12-10, SEC-01): an unlock still deriving its key when one of them happens is
     dropped, so locking can no longer be undone by a slow unlock finishing afterwards. */
  let vaultOp = 0;

  window.CONTINUITY = {
    encryptText,
    decryptVault,
    data: () => {
      /* C06 (2026-12-14, V4.1 round 8): while locked, same-origin callers (stage readouts included)
         get no section names/locators, no readiness, and no vault parameters — only that a sealed
         vault exists. The checklist's own locked visibility is an owner classification decision
         and is deliberately not changed here. */
      const vault = S.get("vault", null);
      if (unlockedText === null) return { sections: [], pct: null, vault: vault ? { sealed: true } : null, unlocked: false };
      const sections = S.list("sections");
      const ready = sections.filter((s) => s.status === "ready").length;
      const pct = sections.length ? Math.round((ready / sections.length) * 100) : 0;
      return {
        sections,
        pct,
        vault: vault ? { v: vault.v, kdf: vault.kdf, iter: vault.iter, cipher: vault.cipher, updatedAt: vault.updatedAt } : null,
        unlocked: true,
      };
    },
  };

  let tab = "vault";
  app.innerHTML = `
    <div class="tabs" role="tablist" aria-label="Continuity views">
      <button class="tab" type="button" role="tab" data-tab="vault" aria-selected="true">Printouts</button>
      <button class="tab" type="button" role="tab" data-tab="checklist" aria-selected="false">Where things are</button>
      <button class="tab" type="button" role="tab" data-tab="accounts" aria-selected="false">Accounts</button>
    </div>
    <section id="co-pane-vault" class="grid">
      <div class="glass span-7">
        <h2>The vault</h2>
        <div class="vault-banner" id="co-vstate">Looking for a vault on this device</div>
        <form class="form" id="co-unlock-form" autocomplete="off">
          <label class="f wide">Passphrase<input name="pass" id="co-pass" type="password" minlength="8" required autocomplete="new-password" placeholder="At least 8 characters"></label>
          <button class="btn" id="co-btn-unlock" type="submit">Unlock</button>
          <button class="btn quiet" id="co-btn-lock" type="button" hidden>Lock it</button>
        </form>
        <div id="co-editor" style="margin-top:12px">
          <label class="f wide" for="co-plain">What they would need to know</label>
          <textarea class="ta" id="co-plain" placeholder="Who to call first. Where the papers are. What has to be paid, and what can wait."></textarea>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
            <button class="btn" id="co-btn-seal" type="button">Seal it</button>
            <button class="btn quiet" id="co-btn-dl" type="button">Save a sealed copy</button>
            <button class="btn quiet" id="co-btn-load" type="button">Bring in a sealed copy</button>
            <button class="btn quiet" id="co-btn-prev" type="button" hidden>Put back the one before</button>
          </div>
        </div>
        <div id="co-envelope" style="margin-top:12px"></div>
      </div>
      <div class="glass lit span-5">
        <h2>The sheet for the drawer</h2>
        <p class="sub">A page to print and keep with the papers. It says whether there is a vault, how to open it, and where things are kept. The passphrase is not on it, and neither is anything you sealed.</p>
        <div id="co-meter" class="kv"><span>Passphrase check</span><b>Checked here as you type</b></div>
        <div id="co-readiness" style="margin-top:8px"></div>
        <div class="row-actions" style="margin-top:12px">
          <button class="btn quiet small" id="co-print" type="button">Save the sheet</button>
        </div>
      </div>
    </section>
    <section id="co-pane-checklist" class="grid" hidden>
      <div class="glass span-12 co-folio">
        <h2>Where things are</h2>
        <div class="co-titleblock">
          <div class="co-tb-main">
            <p class="sub">Write down where each thing is kept, so someone can find it fast. This list is not locked, so never put a password or a secret in it. Anything not recorded yet stays on the list below until it is.</p>
          </div>
          <div class="co-tb-side">
            <div id="co-folio-summary" aria-label="Binder completeness by chapter"></div>
            <button class="btn quiet small" id="co-drill" type="button">Remind me to test this in six months</button>
          </div>
        </div>
        <div id="co-docket"></div>
        <div id="co-sections"></div>
        <div class="co-amend">
          <h3 class="co-amend-h">Add something</h3>
          <form class="form" id="co-sform">
            <label class="f">What it is<input name="name" required maxlength="80" placeholder="The will, the spare key"></label>
            <label class="f">Status<select name="status"><option value="ready">recorded</option><option value="partial">partly recorded</option><option value="missing">not recorded</option></select></label>
            <label class="f wide">Where it is<input name="locator" required maxlength="160" placeholder="Top shelf of the safe"></label>
            <button class="btn" type="submit">Add it</button>
          </form>
        </div>
      </div>
    </section>
    <section id="co-pane-accounts" class="grid" hidden>
      <div class="glass span-12">
        <h2>What happens to each account when its owner dies</h2>
        <p class="sub"><span id="co-acc-intro">The services</span>: what to set up now, and what the family can do after, each with a link to the company's own page. Mark one when it is set up. Never type a password here.</p>
        <div id="co-acc-sum" class="kv" style="margin:6px 0 10px"></div>
        <label class="f wide" style="display:block;margin:0 0 10px">Search<input id="co-aq" type="search" placeholder="Google, bank, crypto, password manager…"></label>
        <div id="co-accounts"></div>
      </div>
    </section>`;

  function switchTab(next) {
    tab = next;
    app.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === next)));
    ["vault", "checklist", "accounts"].forEach((k) => { $("#co-pane-" + k).hidden = k !== next; });
  }
  /* 2026-12-17 (task-level probe): a tab picked by hand is a place in the address (only its public name), so a reload keeps it
     and Back steps back to it */
  const TABS = ["vault", "checklist", "accounts"];
  const fromHash = () => { const k = location.hash.slice(1); switchTab(TABS.includes(k) ? k : "vault"); };
  app.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => {
    const was = tab; switchTab(b.dataset.tab);
    if (was !== b.dataset.tab) try { history.pushState({ coTab: b.dataset.tab }, "", "#" + b.dataset.tab); } catch (_) { /* fine */ }
  }));
  window.addEventListener("popstate", fromHash);
  if (TABS.includes(location.hash.slice(1))) fromHash();

  function emitStore() {
    window.dispatchEvent(new CustomEvent("pk:store", { detail: { pillar: "continuity", k: "vault" } }));
  }

  const NEXT_ST = { missing: "partial", partial: "ready", ready: "missing" };

  /* Folio presentation (design pass): chapters carry an honest seal — solid for recorded,
     half for partial, dashed and empty for not recorded — and the seal is always paired
     with its word, never color alone. Gap clauses inside a locator (the segments that say
     "not recorded yet") are set apart in the text itself; the words are never altered. */
  const STATUS_LABEL = { ready: "Recorded", partial: "Partially recorded", missing: "Not recorded" };
  const sealEl = (status) => h("span.co-seal", { "data-status": status, role: "img", "aria-label": STATUS_LABEL[status] || status },
    h("span.co-seal-disc", null, status === "ready" ? "✓" : ""));
  const locatorNodes = (locator) => {
    const out = [];
    String(locator || "").split(" · ").forEach((part, idx) => {
      if (idx) out.push(h("span.co-sep", { "aria-hidden": "true" }, " · "));
      out.push(/not recorded yet/i.test(part) ? h("span.co-gap", null, part) : part);
    });
    return out;
  };
  const gapText = (s) => {
    const gaps = String(s.locator || "").split(" · ").filter((part) => /not recorded yet/i.test(part));
    return gaps.length ? gaps.join(" · ") : String(s.locator || "");
  };

  /* CON-GEM-03 (2026-11-19): every service's legacy policy (window.CONTINUITY_POLICIES, legacy-policies.js); "set up" marks live in
     this pillar's store under "legacySetup" as { n: date }. */
  function paintAccounts() {
    const box = $("#co-accounts"); if (!box || !window.CONTINUITY_POLICIES) return;
    const done = S.get("legacySetup", {}), all = window.CONTINUITY_POLICIES, q = ($("#co-aq").value || "").toLowerCase();
    const rows = all.filter((r) => !q || (r.service + " " + r.feature + " " + r.set_up_now + " " + r.after_death).toLowerCase().includes(q));
    const n = all.filter((r) => done[r.n]).length;
    $("#co-acc-sum").replaceChildren(h("span", null, h("b", null, `${n} of ${all.length}`), " set up"), h("div.meter", { style: "flex:1;margin-left:12px" }, h("i", { style: `width:${Math.round((n / all.length) * 100)}%` })));
    const intro = $("#co-acc-intro"); if (intro) intro.textContent = `${all.length} services`;
    if (!rows.length) { box.replaceChildren(h("p.stat-s", { role: "status" }, `No service matches “${$("#co-aq").value.trim()}”. `, h("button.btn.quiet.small", { type: "button", onclick: () => { $("#co-aq").value = ""; paintAccounts(); $("#co-aq").focus(); } }, `Show all ${all.length}`))); return; }
    box.replaceChildren(...rows.map((r) => h("div.kv", { style: "align-items:flex-start" },
      h("span", null, h("b", null, r.service), " ", h("span.pill", null, r.feature), r.unchecked ? h("span.pill.warn", null, " not second-read") : null, h("br"),
        h("span", null, h("b", null, "Now: "), r.set_up_now), h("br"),
        h("span.stat-s", null, h("b", null, "After: "), r.after_death),
        r.quote ? h("q.stat-s", { style: "display:block;margin:4px 0;font-style:italic" }, r.quote) : null,
        r.corrected ? h("span.stat-s", { style: "display:block;margin:2px 0;opacity:.75" }, r.corrected) : null,
        r.note ? h("span.stat-s", { style: "display:block" }, "Note: " + r.note) : null,
        h("a.stat-s", { href: r.url, target: "_blank", rel: "noopener" }, "provider's page ↗")),
      h("button.btn.small" + (done[r.n] ? "" : ".quiet"), { type: "button", "aria-pressed": String(!!done[r.n]), onclick: () => {
        const d = S.get("legacySetup", {}); if (d[r.n]) delete d[r.n]; else d[r.n] = day(); S.set("legacySetup", d); paintAccounts(); emitStore();
      } }, done[r.n] ? "Set up ✓" : "Mark set up"))));
  }
  if ($("#co-aq")) { $("#co-aq").addEventListener("input", paintAccounts); paintAccounts(); }

  function paint() {
    const vault = S.get("vault", null), D = { sections: S.list("sections") };
    const banner = $("#co-vstate");
    if (unlockedText !== null) {
      banner.textContent = `Read it, change it, then seal it again. It locks by itself after five minutes without a tap or a key, and as soon as you leave this page. Changes you have not sealed are lost when it locks.`;
      /* C08: a repaint (checklist action, store event) must not discard unsaved edits. */
      if (!editorDirty) $("#co-plain").value = unlockedText;
      $("#co-btn-lock").hidden = false;
    } else if (vault) {
      banner.textContent = `Your passphrase opens it. This page never saves it, so there is no way to look it up here.`;
      $("#co-btn-lock").hidden = true;
    } else {
      banner.textContent = `Write what they would need, choose a passphrase, and seal it. Only the locked copy is kept, and only on this device.`;
      $("#co-btn-lock").hidden = true;
    }

    banner.dataset.state = unlockedText !== null ? "open" : vault ? "sealed" : "empty";
    const prev = S.get("vaultPrev", null);
    $("#co-btn-prev").hidden = !(prev && prev.vault);
    if (prev && prev.vault) $("#co-btn-prev").title = `Kept ${String(prev.savedAt || "").slice(0, 10)} when the vault was last replaced (still locked)`;

    $("#co-envelope").replaceChildren(vault
      ? h("div.mono-box", null, "Save a sealed copy somewhere else too. It is just as locked, and it brings the vault back if this device is lost.")
      : h("p.stat-s", null, "Nothing is kept until you seal it. The box is cleared if you leave this page or stop for five minutes."));

    const secNo = (i) => "§ " + String(i + 1).padStart(2, "0");

    const sumEl = $("#co-folio-summary");
    if (sumEl) {
      const nR = D.sections.filter((s) => s.status === "ready").length;
      const nP = D.sections.filter((s) => s.status === "partial").length;
      const nM = D.sections.filter((s) => s.status === "missing").length;
      const totS = D.sections.length || 1;
      sumEl.replaceChildren(
        h("span.co-sum-line", null,
          h("b", null, String(nR)), " recorded · ", h("b", null, String(nP)), " partial · ", h("b", null, String(nM)), " not recorded"),
        h("span.co-meter3", { "aria-hidden": "true" },
          h("i.co-m3-r", { style: `width:${(nR / totS) * 100}%` }),
          h("i.co-m3-p", { style: `width:${(nP / totS) * 100}%` }),
          h("i.co-m3-m", { style: `width:${(nM / totS) * 100}%` })));
    }

    const docket = $("#co-docket");
    if (docket) {
      const open = D.sections.map((s, i) => ({ s, i })).filter(({ s }) => s.status !== "ready");
      docket.replaceChildren(
        h("div.co-docket-head", null,
          h("h3.co-docket-title", null, "Still to do"),
          h("span.co-docket-note", null, open.length ? `${open.length} of ${D.sections.length} not fully recorded` : "")),
        ...(open.length
          ? open.map(({ s, i }) => h("a.co-docket-row", { href: "#co-ch-" + s.id, "data-status": s.status },
              h("span.co-docket-sec", null, secNo(i)),
              h("span.co-docket-main", null,
                h("b", null, s.name),
                h("span.co-docket-gap", null, gapText(s))),
              h("span.co-docket-state", null, STATUS_LABEL[s.status] || s.status)))
          : [h("p.co-docket-clear", null, "Nothing is waiting here.")]));
    }

    $("#co-sections").replaceChildren(...D.sections.map((s, i) => h("article.co-chapter", { id: "co-ch-" + s.id, "data-status": s.status },
      h("div.co-ch-rail", null,
        h("span.co-sec", null, secNo(i)),
        sealEl(s.status)),
      h("div.co-ch-main", null,
        h("div.co-ch-head", null,
          h("h3.co-ch-name", null, s.name),
          h("span.co-ch-state", null, STATUS_LABEL[s.status] || s.status)),
        h("p.co-locator", null, locatorNodes(s.locator)),
        h("div.co-ch-actions", null,
          h("button.btn.quiet.small", { type: "button", onclick: () => { S.update("sections", s.id, { status: NEXT_ST[s.status] || "ready" }); paint(); emitStore(); } }, "Change status"),
          h("button.btn.quiet.small", { type: "button", onclick: () => {   // Undo for six seconds (Muse's phone walk, 12 Dec 2026: one mis-tap lost a chapter)
            const all = S.list("sections"), at = all.findIndex((x) => x.id === s.id), gone = all[at];
            S.remove("sections", s.id); paint(); emitStore();
            toast(`Removed “${s.name}”`, 6000, () => { const now = S.list("sections"); if (gone && !now.some((x) => x.id === gone.id)) { now.splice(Math.min(at, now.length), 0, gone); S.set("sections", now); paint(); emitStore(); } });
          } }, "Remove"))))));

    const ready = D.sections.filter((s) => s.status === "ready").length, tot = D.sections.length || 1;
    const rdBox = document.getElementById("co-readiness");
    if (rdBox) {
      rdBox.innerHTML = `<div class="kv"><span>Recorded so far</span><b>${ready} / ${D.sections.length} (${Math.round(ready / tot * 100)}%)</b></div>`
        + `<div class="kv"><span>How it is locked</span><b>AES-256-GCM, key stretched with PBKDF2</b></div>`
        + `<div class="kv"><span>Still to do</span><b>${D.sections.length - ready} of ${D.sections.length}</b></div>`;
    }
  }

  const plainIn = document.getElementById("co-plain");
  if (plainIn) plainIn.addEventListener("input", () => { editorDirty = unlockedText !== null && plainIn.value !== unlockedText; });
  const passIn = document.getElementById("co-pass");
  if (passIn) {
    passIn.addEventListener("input", () => {
      /* C07: a character-pool bit count rated "Password123!" near-strong. Report only what can be
         honestly checked here — length, character classes, and common/guessable patterns — with
         no entropy-bit or time-to-crack promise. */
      const p = passIn.value || "";
      const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(p)).length;
      const lower = p.toLowerCase();
      const common = /(password|passw0rd|qwerty|letmein|welcome|admin|iloveyou|monkey|dragon|football|sunshine|master|shadow|superman|trustno1|123456|12345|1234|abcd|1111|0000)/.test(lower);
      const repeated = /(.)\1\1/.test(p);
      let score = p.length + classes * 2 - (common ? 14 : 0) - (repeated ? 4 : 0);
      const tier = !p ? "Checked here as you type"
        : common ? "Weak. It has a common, guessable pattern; use a longer phrase only you would think of"
        : score >= 24 ? "Long and varied. Use it only for this vault"
        : score >= 16 ? "Fair. A longer phrase is better"
        : "Weak. Use a longer phrase";
      $("#co-meter").innerHTML = `<span>Passphrase check</span><b>${p.length} characters, ${classes} kind${classes === 1 ? "" : "s"} of character. ${tier}</b>`;
    });
  }
  const printBtn = document.getElementById("co-print");
  if (printBtn) {
    printBtn.onclick = () => {
      const vault = S.get("vault", null), secs = S.list("sections");
      const sheet = [
        `WHAT TO DO WITH THE VAULT, ${day()}`,
        `No passphrase and nothing from the vault is on this sheet, but it does say where things are kept. Store it with care.`,
        ``,
        `1. VAULT`,
        vault ? `A sealed vault exists in the browser where it was created (AES-256-GCM, PBKDF2 key stretching). It opens only with its passphrase; this sheet cannot open it.` : `Status: No vault sealed yet.`,
        ``,
        `2. PHYSICAL & DIGITAL LOCATORS`,
        ...secs.map((s, i) => `${i + 1}. [${s.status.toUpperCase()}] ${s.name} -> ${s.locator}`),
        ``,
        `3. DECRYPTION INSTRUCTIONS`,
        `Open Prometheus Hub, then Continuity. Type the passphrase and press Unlock. If the vault is not on that device, type the passphrase first, press "Bring in a sealed copy" and choose the .vault.json file. Then type the passphrase again and press Unlock.`
      ].join("\n");
      download(`continuity_recovery_sheet_${day()}.txt`, sheet);
      toast("Saved. It says where things are kept, so store it with care");
    };
  }

  /* Locking clears the decrypted text from memory and the page; also used by the idle and hidden-page auto-lock below. */
  function lockVault(message) {
    vaultOp++;
    unlockedText = null; unlockedEnvelope = null;
    editorDirty = false;
    $("#co-plain").value = "";
    $("#co-unlock-form").pass.value = "";
    if (message) toast(message);
    paint();
    emitStore();
  }
  /* Before the sealed vault is replaced (a new seal, a loaded file, an import), the one it replaces is kept, still encrypted, as
     vaultPrev, so a mistyped passphrase or a wrong file can be undone with "Put back the previous vault". */
  const recovery = cur => ({savedAt:new Date().toISOString(),vault:cur});
  function snapshotVault(){
    const transaction=ContinuityImportStorage.create(localStorage);
    const before=transaction.capture();
    // Never treat malformed or inaccessible existing ciphertext as an empty slot.
    const current=before.vault===null?null:JSON.parse(before.vault);
    if(current!==null&&envelopeProblem(current))throw Error("Current vault requires recovery review. Nothing changed.");
    return {transaction,before,current};
  }
  async function exclusive(epoch,run){
    if(!navigator.locks?.request)throw Error("A secure browser with exclusive storage locks is required. Nothing changed.");
    return navigator.locks.request("prometheus:continuity:vault:v1",{mode:"exclusive"},()=>{
      if(epoch!==vaultOp||document.hidden||document.getElementById("pk-lock"))throw Error("Operation cancelled. Reopen the vault.");
      return run();
    });
  }
  async function replaceVault(snapshot,candidate,epoch){
    const {transaction,before,current}=snapshot;
    const change={vault:candidate};
    if(current)change.vaultPrev=recovery(current);
    const result=await exclusive(epoch,()=>transaction.commit(before,change));
    if(!result.ok)throw Error(result.rollbackComplete?"The vault changed or could not be saved. Reload before retrying.":"Save status uncertain. Stop and check the encrypted recovery copies.");
  }
  const sameVault = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  /* C04 (2026-12-14, V4.1 round 8): compare-and-swap guard. Every vault operation captures the live
     envelope it started from and re-checks it immediately before committing; if another tab (or any
     writer) changed the vault meanwhile, the stale operation refuses instead of overwriting the
     newer vault, and the user's text stays in the editor. */
  const vaultUnchangedSince = (expected) => sameVault(S.get("vault", null), expected ?? null);
  /* C01 (2026-12-14, V4.1 round 8): no path replaces the live vault on shape + confirm() alone. A candidate
     envelope (loaded file, imported vault, previous vault) must first decrypt in memory with the passphrase
     currently entered above; a wrong/tampered candidate leaves the live bytes and vaultPrev untouched.
     Returns true only when the candidate authenticated. The plaintext is discarded, never displayed. */
  async function authenticateCandidate(candidate, what) {
    const pass = $("#co-unlock-form").pass.value;
    if (String(pass).length < 8) { need($("#co-pass"), `First type the passphrase that opens ${what}. The vault is never replaced without it`); return false; }
    const my = vaultOp;
    try { await decryptVault(candidate, pass); return my === vaultOp; }
    catch (_) { toast(`That passphrase does not open ${what}: nothing was changed`); return false; }
  }

  $("#co-unlock-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const pass = e.target.pass.value, vault = S.get("vault", null);
    if (!vault) { toast("Nothing is sealed yet. Write it in the box, then press Seal it"); return; }
    const my = ++vaultOp;
    try {
      const text = await decryptVault(vault, pass);
      if (my !== vaultOp) return;
      if (!vaultUnchangedSince(vault)) { toast("The vault changed in another tab while unlocking: unlock again to see the current vault"); paint(); return; }
      unlockedText = text; unlockedEnvelope = vault;
      editorDirty = false;
      e.target.pass.value = "";
      toast("Unlocked, on this page only");
      paint();
      emitStore();
    } catch (err) {
      if (my === vaultOp) need(e.target.pass, /wrong passphrase/i.test(err.message) ? "That passphrase does not open this vault" : err.message);
    }
  });

  $("#co-btn-seal").addEventListener("click", async () => {
    const pass = $("#co-unlock-form").pass.value;
    const text = $("#co-plain").value;
    if (!text.trim()) return need($("#co-plain"), "Write something to seal first");
    if (String(pass).length < 8) return need($("#co-pass"), "The passphrase needs at least 8 characters");
    const my = ++vaultOp;
    try {
      const snapshot=snapshotVault(),existing=snapshot.current;
      if(unlockedText!==null&&!sameVault(existing,unlockedEnvelope))throw Error("The vault changed after unlock. Keep your edits and reopen the current vault.");
      /* C01: sealing over an existing vault while locked requires the entered passphrase to open the
         current vault first. To change passphrase, unlock first, then seal with the new one. */
      if (existing && unlockedText === null) {
        try { await decryptVault(existing, pass); }
        catch (_) { if (my === vaultOp) toast("That passphrase does not open the current vault, so it was not replaced. Unlock first to change passphrase."); return; }
      }
      /* C03: a hide/pagehide/lock during any await bumps vaultOp; a superseded seal aborts silently
         and never writes. */
      if (my !== vaultOp) return;
      const env = await encryptText(text, pass);
      if (my !== vaultOp) return;
      const cur = existing;
      if (!vaultUnchangedSince(cur)) { toast("The vault changed in another tab while sealing: nothing was overwritten and your text is still here. Unlock the current vault before sealing again."); paint(); return; }
      if(await decryptVault(env,pass)!==text)throw Error("Could not verify the new encryption. Nothing changed.");
      if(my!==vaultOp)return;
      await exclusive(my,async()=>{
        if($("#co-plain").value!==text)throw Error("The editor changed while sealing. Review and seal again.");
        const change={vault:env};
        if(cur)change.vaultPrev=recovery(cur);
        const outcome=snapshot.transaction.commit(snapshot.before,change);
        if(!outcome.ok)throw Error(outcome.rollbackComplete?"Vault save refused. Your text is still here.":"Save status uncertain. Stop and check recovery copies.");
        const putBack = () => { if (sameVault(S.get("vault", null), env)) {
          const written=snapshot.transaction.capture();
          if(written.vault!==JSON.stringify(env)||written.vaultPrev!==(cur?JSON.stringify(change.vaultPrev):snapshot.before.vaultPrev))return false;
          return snapshot.transaction.commit(written,{vault:cur}).ok;
        } };
        let back=null;
        try{back=await decryptVault(S.get("vault",null),pass);}catch{}
        if(!sameVault(S.get("vault",null),env))throw Error("The vault changed in another tab while sealing: your text is still here, not sealed into the current vault.");
        if(back!==text)throw Error(putBack()?"Verification failed. Prior vault restored.":"Verification failed. Stop and check recovery copies.");
      });
      if(my!==vaultOp)return;
      if($("#co-plain").value!==text){toast("Earlier text sealed. Newer edits are still in the editor.");unlockedEnvelope=env;return;}
      if (window.PB && PB.events) PB.events.publish({ type: "continuity.sealed", pillar: "continuity", title: "The vault was sealed" });
      lockVault("Sealed and locked");
    } catch (err) {
      toast(err.message);
    }
  });

  $("#co-btn-lock").addEventListener("click", () => lockVault("Locked. The words and the passphrase are cleared from the page"));

  $("#co-btn-dl").addEventListener("click", () => {
    const vault = S.get("vault", null);
    if (!vault) { toast("Seal a vault first, then save a copy"); return; }
    download(`continuity_${day()}.vault.json`, JSON.stringify(vault, null, 2));
  });

  $("#co-btn-load").addEventListener("click", async () => {
    const epoch=++vaultOp;
    try {
      const snapshot=snapshotVault();
      const f=await pickFile();
      if(!f||epoch!==vaultOp)return;
      const v = JSON.parse(await f.text());
      if(epoch!==vaultOp)return;
      const bad = envelopeProblem(v);
      if (bad) throw new Error(bad + ": nothing was changed");
      const cur = snapshot.current;
      if (cur && sameVault(cur, v)) { toast("That file is the vault already on this device"); return; }
      if (!(await authenticateCandidate(v, "the vault file"))) return;
      if (!vaultUnchangedSince(cur)) { toast("The vault changed in another tab: the file was not loaded"); paint(); return; }
      if (cur && !window.confirm("Replace the sealed vault on this device with this file? The current one is kept, still locked, and \"Put back the one before\" restores it.")) return;
      await replaceVault(snapshot,v,epoch);
      if(epoch!==vaultOp)return;
      lockVault("The sealed copy is in place. Its passphrase opens it");
    } catch (err) {
      toast(err.message);
    }
  });

  $("#co-btn-prev").addEventListener("click", async () => {
    const epoch=++vaultOp;
    try {
    const snapshot=snapshotVault(),cur=snapshot.current;
    const prev=JSON.parse(snapshot.before.vaultPrev);
    if (!prev || !prev.vault) return;
    const badPrev = envelopeProblem(prev.vault);
    if (badPrev) { toast(`The previous vault is not usable (${badPrev}): nothing was changed`); return; }
    if (!(await authenticateCandidate(prev.vault, "the previous vault"))) return;
    if (!vaultUnchangedSince(cur) || !sameVault((S.get("vaultPrev", null) || {}).vault ?? null, prev.vault)) { toast("The vault changed in another tab: nothing was put back"); paint(); return; }
    if (!window.confirm(`Put back the vault kept ${String(prev.savedAt || "").slice(0, 10)}? The one sealed now becomes the previous vault, so this can be undone.`)) return;
    await replaceVault(snapshot,prev.vault,epoch);
    if(epoch!==vaultOp)return;
    lockVault("The one before is back. Its passphrase opens it");
    }catch(error){toast(error.message);}
  });

  $("#co-sform").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    S.add("sections", { name: f.name.value.trim(), status: f.status.value, locator: f.locator.value.trim() });
    f.reset();
    toast("Added");
    paint();
    emitStore();
  });

  $("#co-drill").addEventListener("click", () => {
    const d = new Date();
    d.setDate(d.getDate() + 180);
    const due = day(d);
    if (window.PB && PB.deadlines) {
      PB.deadlines.publish({ title: "Continuity: Test Emergency Binder & Passphrase Recall", date: due, source: "continuity", kind: "vault", ref: "drill-180" });
      toast(`On your calendar for ${due}`);
    }
  });

  /* C02/C06: the export is scoped to declared keys only — S.dump() carried vaultPrev and any unknown
     planted key under a "meta" filename. The vault ciphertext is included, and the name says so. */
  $("#export").onclick = () => {
    const data = {};
    for (const k of IMPORT_KEYS) { const v = S.get(k, null); if (v != null) data[k] = v; }
    download(`continuity_export_with_vault_${day()}.json`, { pillar: "continuity", exported: new Date().toISOString(), data });
  };
  $("#import").onclick = async () => { const epoch=++vaultOp; try {
    const {transaction,before}=snapshotVault();
    const f=await pickFile();if(!f||epoch!==vaultOp)return;
    const obj = JSON.parse(await f.text());
    if(epoch!==vaultOp)return;
    if (!obj || obj.pillar !== "continuity" || !obj.data || typeof obj.data !== "object" || Array.isArray(obj.data))
      throw new Error("This file is not a continuity export.");
    /* C02: allowlist + typed validation of every key before any write; vaultPrev is stripped, never imported. */
    const problem = importDataProblem(obj.data);
    if (problem) throw new Error(problem);
    const data = {};
    for (const k of IMPORT_KEYS) if (obj.data[k] != null) data[k] = obj.data[k];
    // Capture exact local bytes before awaiting authentication. Refuse stale or
    // unreadable storage; the generic store loader cannot write a vault.

    const importExpected=before.vault===null?null:JSON.parse(before.vault);
    if(data.vault!=null){
      const cur=importExpected;
      if(cur&&sameVault(cur,data.vault)){delete data.vault;}
      else{
        if(cur&&envelopeProblem(cur))throw new Error("Current vault format requires recovery review; nothing was imported");
        if(!(await authenticateCandidate(data.vault,"the vault in this file"))){toast("Nothing was imported");return;}
        if(cur){
          if(!window.confirm("This file holds a different sealed vault. Import it and replace the one on this device? The current one is kept, still locked, and \"Put back the one before\" restores it.")){toast("Nothing was imported");return;}
          data.vaultPrev={savedAt:new Date().toISOString(),vault:cur};
        }
      }
    }
    if (Object.keys(data).some(k=>k!=="vault"&&k!=="vaultPrev"&&before[k]!==null&&before[k]!==JSON.stringify(data[k])) &&
        !window.confirm("Replace existing binder metadata with the selected file? Cancel to keep the current records.")) return;
    if(data.vault!=null&&!vaultUnchangedSince(importExpected))throw new Error("The vault changed in another tab: nothing was imported");
    const outcome=await exclusive(epoch,()=>transaction.commit(before,data));
    if(!outcome.ok){
      if(!outcome.rollbackComplete)throw new Error("This device would not save the import and could not verify rollback. Stop and use the encrypted recovery copy; newer or uncertain bytes were not overwritten.");
      throw new Error("This device would not save the import, or another writer changed it. No verified import was applied.");
    }
    toast("Imported"); lockVault(); } catch (e) { toast(e.message); } };

  paint();

  /* 5-Minute Idle Dead-Man RAM Zeroizer & Printable Non-Secret ICE Red-Binder Cover Sheet */
  (function mountContinuityGuard() {
    const host = $("#app");
    let idleTimer = 0;
    function scrubPlaintextRam() {
      /* C03 (2026-12-14, V4.1 round 8): always lock, even while locked-with-a-pending-operation.
         lockVault bumps vaultOp, which is what invalidates a pending unlock/seal/authentication;
         the old scrub only locked when already unlocked, so a pending unlock completed into the
         hidden page and a pending seal replaced the vault after the user hid it. */
      const wasOpen = unlockedText !== null;
      lockVault(wasOpen ? "Continuity auto-locked: cleared the decrypted vault from memory." : undefined);
    }
    function armIdleZeroizer() {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(scrubPlaintextRam, 5 * 60 * 1000);
    }
    ["pointerdown", "keydown", "input"].forEach((ev) => document.addEventListener(ev, armIdleZeroizer, { passive: true }));
    document.addEventListener("visibilitychange", () => { if (document.hidden) scrubPlaintextRam(); });
    /* C03: pagehide (including bfcache entry) and a persisted pageshow restore both lock, so plaintext
       neither sits in a frozen page nor resurrects when the browser restores it. */
    window.addEventListener("pagehide", scrubPlaintextRam);
    window.addEventListener("pageshow", (e) => { if (e.persisted) scrubPlaintextRam(); });
    armIdleZeroizer();

    if (!host || typeof host.appendChild !== "function" || $("#co-ice-v2")) return;
    const sec = h("section.glass", { id: "co-ice-v2", style: "margin-top:14px" });
    sec.innerHTML = `<h2>A cover page for the binder</h2>
      <p class="stat-s">One page for the front of a red binder: each thing on your list and where it is, just as you wrote it. Nothing from the vault is on it.</p>
      <button type="button" class="btn quiet small" id="co-ice-dl">Save the cover page</button>`;
    host.appendChild(sec);
    sec.querySelector("#co-ice-dl").onclick = () => {
      const rows = S.list("sections");
      const txt = [
        `THE RED BINDER: WHERE THINGS ARE (${day()})`,
        "This is the list as it was written. Nothing from the vault is on it.",
        "If there is a locked vault, it is in Prometheus Hub, under Continuity, in the browser where it was made. Only its passphrase opens it.",
        "",
        "WHAT IS WHERE:",
        ...rows.map((s, i) => `${i + 1}. [${String(s.status || "pending").toUpperCase()}] ${s.name}: ${s.locator || "Not recorded"}`)
      ].join("\n");
      download(`red_binder_cover_${day()}.txt`, txt);
      toast("Saved the cover page");
    };
  })();
})();
