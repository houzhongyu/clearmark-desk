// Main browser page module for ClearMark Desk.
// Exports App (with static App.page) so site-actions.js and site.js share the exact
// same rules, validation, and dossier state as the manual workbench UI.
import {
  ClearMarkStore,
  Clock,
  JURISDICTIONS,
  REFERENCE_WORKS,
  SOURCE_LICENSES,
  TARGET_LICENSES,
  WORK_TYPES,
  evaluateFairUse,
  evaluateLicenseCompatibility,
  evaluatePublicDomain,
} from "./js/clearance-engine.js";

function verdictClass(verdict) {
  if (["PUBLIC_DOMAIN", "COMPATIBLE", "LOW_RISK_TRANSFORMATIVE", "CLEAR_TO_SHIP"].includes(verdict)) {
    return "verdict-ok";
  }
  if (["ATTRIBUTION_REQUIRED", "BORDERLINE_VERIFY", "MODERATE_REVIEW_RECOMMENDED", "CLEAR_WITH_ATTRIBUTION", "REVIEW_BEFORE_RELEASE"].includes(verdict)) {
    return "verdict-warn";
  }
  if (["PROTECTED", "CONFLICT_DO_NOT_PUBLISH", "HIGH_RISK_LICENSE_REQUIRED", "BLOCKED_BY_CONFLICT"].includes(verdict)) {
    return "verdict-danger";
  }
  return "verdict-neutral";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

class ClearMarkPage {
  constructor() {
    this.store = new ClearMarkStore();
    this.lastResult = null;
    this.activeTab = "pd";
    this.bindEvents();
    this.renderReferenceArchive();
    this.renderDateBanner();
    this.runDefaultEvaluation();
    this.renderDossier();
  }

  byId(id) {
    return document.getElementById(id);
  }

  bindEvents() {
    const tabPd = this.byId("tab-pd");
    const tabCc = this.byId("tab-cc");
    const tabFu = this.byId("tab-fu");
    tabPd?.addEventListener("click", () => this.switchTab("pd"));
    tabCc?.addEventListener("click", () => this.switchTab("cc"));
    tabFu?.addEventListener("click", () => this.switchTab("fu"));

    this.byId("form-pd")?.addEventListener("submit", (event) => {
      event.preventDefault();
      this.handlePublicDomainSubmit();
    });
    this.byId("form-cc")?.addEventListener("submit", (event) => {
      event.preventDefault();
      this.handleCcSubmit();
    });
    this.byId("form-fu")?.addEventListener("submit", (event) => {
      event.preventDefault();
      this.handleFairUseSubmit();
    });

    this.byId("btn-pd-add")?.addEventListener("click", () => {
      const res = this.handlePublicDomainSubmit();
      if (res && res.ok) {
        this.addEvaluatedToDossier(res);
      }
    });
    this.byId("btn-cc-add")?.addEventListener("click", () => {
      const res = this.handleCcSubmit();
      if (res && res.ok) {
        this.addEvaluatedToDossier(res);
      }
    });
    this.byId("btn-fu-add")?.addEventListener("click", () => {
      const res = this.handleFairUseSubmit();
      if (res && res.ok) {
        this.addEvaluatedToDossier(res);
      }
    });

    this.byId("btn-clear-dossier")?.addEventListener("click", () => {
      this.clearDossier();
    });

    this.byId("form-seal")?.addEventListener("submit", (event) => {
      event.preventDefault();
      this.handleSealSubmit();
    });

    this.byId("btn-copy-cert")?.addEventListener("click", () => {
      const cert = this.store.certificates[0];
      if (cert && typeof navigator !== "undefined" && navigator.clipboard) {
        navigator.clipboard.writeText(cert.canonicalPayload).catch(() => {});
      }
    });
  }

  switchTab(mode) {
    this.activeTab = mode;
    const pairs = [
      ["pd", "tab-pd", "form-pd"],
      ["cc", "tab-cc", "form-cc"],
      ["fu", "tab-fu", "form-fu"],
    ];
    for (const [key, tabId, formId] of pairs) {
      const active = key === mode;
      const tab = this.byId(tabId);
      const form = this.byId(formId);
      if (tab) {
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", active ? "true" : "false");
      }
      if (form) {
        form.hidden = !active;
      }
    }
  }

  renderDateBanner() {
    const today = Clock.today();
    const el = this.byId("desk-date-banner");
    if (el) {
      el.textContent = `Statutory thresholds active for ${today.weekday} (${today.iso}).`;
    }
  }

  runDefaultEvaluation() {
    const initial = evaluatePublicDomain({
      title: "1931 Periodical Illustration",
      jurisdiction: "US",
      workType: "literary_visual",
      publicationYear: 1931,
      authorDeathYear: 1968,
    });
    if (initial.ok) {
      this.lastResult = initial;
      this.renderResult(initial);
    }
  }

  clearFormError(id) {
    const el = this.byId(id);
    if (el) {
      el.textContent = "";
    }
  }

  setFormError(id, msg) {
    const el = this.byId(id);
    if (el) {
      el.textContent = msg || "";
    }
  }

  handlePublicDomainSubmit() {
    this.clearFormError("pd-error");
    const pubRaw = this.byId("pd-pub-year")?.value ?? "";
    const deathRaw = this.byId("pd-death-year")?.value ?? "";
    const args = {
      title: this.byId("pd-title")?.value ?? "",
      jurisdiction: this.byId("pd-jurisdiction")?.value ?? "US",
      workType: this.byId("pd-work-type")?.value ?? "literary_visual",
      publicationYear: pubRaw === "" ? null : Number(pubRaw),
      authorDeathYear: deathRaw === "" ? null : Number(deathRaw),
      originJurisdiction: this.byId("pd-origin")?.value || null,
    };
    const res = evaluatePublicDomain(args);
    if (!res.ok) {
      this.setFormError("pd-error", res.reason);
      return res;
    }
    this.lastResult = res;
    this.renderResult(res);
    return res;
  }

  handleCcSubmit() {
    this.clearFormError("cc-error");
    const args = {
      title: this.byId("cc-title")?.value ?? "",
      author: this.byId("cc-author")?.value ?? "",
      sourceUrl: this.byId("cc-url")?.value ?? "",
      sourceLicense: this.byId("cc-source")?.value ?? "CC-BY-4.0",
      targetLicense: this.byId("cc-target")?.value ?? "PROPRIETARY",
      commercialUse: Boolean(this.byId("cc-commercial")?.checked),
      createAdaptation: Boolean(this.byId("cc-adaptation")?.checked),
    };
    const res = evaluateLicenseCompatibility(args);
    if (!res.ok) {
      this.setFormError("cc-error", res.reason);
      return res;
    }
    this.lastResult = res;
    this.renderResult(res);
    return res;
  }

  handleFairUseSubmit() {
    this.clearFormError("fu-error");
    const args = {
      title: this.byId("fu-title")?.value ?? "",
      purpose: this.byId("fu-purpose")?.value ?? "commentary_criticism_parody",
      originalNature: this.byId("fu-nature")?.value ?? "published_factual",
      amountUsed: this.byId("fu-amount")?.value ?? "minimal_excerpt",
      marketEffect: this.byId("fu-market")?.value ?? "no_substitution",
    };
    const res = evaluateFairUse(args);
    if (!res.ok) {
      this.setFormError("fu-error", res.reason);
      return res;
    }
    this.lastResult = res;
    this.renderResult(res);
    return res;
  }

  handleSealSubmit() {
    this.clearFormError("seal-error");
    const releaseTitle = this.byId("seal-release-title")?.value ?? "";
    const creatorName = this.byId("seal-creator-name")?.value ?? "";
    const res = this.sealDossier({
      releaseTitle,
      creatorName,
      expectedVersion: this.store.version,
    });
    if (!res.ok) {
      this.setFormError("seal-error", res.reason);
      const fieldMap = {
        releaseTitle: "seal-release-title",
        creatorName: "seal-creator-name",
      };
      const focusTarget = fieldMap[res.field] ? this.byId(fieldMap[res.field]) : null;
      if (focusTarget && typeof focusTarget.focus === "function") {
        focusTarget.focus();
      }
      return res;
    }
    const form = this.byId("form-seal");
    if (form && typeof form.reset === "function" && Array.isArray(form.elements)) {
      form.reset();
    }
    return res;
  }

  renderResult(res) {
    const badge = this.byId("result-badge");
    const citation = this.byId("result-citation");
    const title = this.byId("result-title");
    const summary = this.byId("result-summary");
    const metrics = this.byId("result-metrics");
    const details = this.byId("result-details");
    const creditWrap = this.byId("result-credit-wrap");
    const creditEl = this.byId("result-credit");

    if (badge) {
      badge.textContent = res.verdict.replaceAll("_", " ");
      badge.className = `verdict-badge ${verdictClass(res.verdict)}`;
    }
    if (citation) {
      citation.textContent = res.citation || (res.citations ? res.citations[0] : "") || "";
    }
    if (title) {
      title.textContent = res.title;
    }

    if (res.mode === "public_domain") {
      if (summary) summary.textContent = res.rationale;
      if (metrics) {
        metrics.innerHTML = [
          `<dt>Jurisdiction</dt><dd>${escapeHtml(res.jurisdiction)} (Origin: ${escapeHtml(res.originJurisdiction)})</dd>`,
          `<dt>Public Domain Date</dt><dd>${escapeHtml(res.publicDomainDate)}</dd>`,
          `<dt>Evaluated On</dt><dd>${escapeHtml(res.evaluatedOn)}</dd>`,
          `<dt>Years Remaining</dt><dd>${res.yearsRemaining === null ? "Unknown (author living or death year missing)" : `${res.yearsRemaining} year(s)`}</dd>`,
        ].join("");
      }
      if (details) {
        details.innerHTML = res.caveats.length
          ? `<ul>${res.caveats.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}</ul>`
          : "";
      }
      if (creditWrap && creditEl) {
        if (res.attributionRecommended) {
          creditWrap.hidden = false;
          creditEl.textContent = res.attributionRecommended;
        } else {
          creditWrap.hidden = true;
          creditEl.textContent = "";
        }
      }
    } else if (res.mode === "cc_license") {
      if (summary) {
        summary.textContent = res.conflicts.length
          ? res.conflicts[0]
          : `Compatible under ${res.sourceLicense} for ${res.commercialUse ? "commercial" : "non-commercial"} ${res.createAdaptation ? "adapted" : "verbatim"} release as ${res.targetLicense}.`;
      }
      if (metrics) {
        metrics.innerHTML = [
          `<dt>Source License</dt><dd>${escapeHtml(res.sourceLicense)}</dd>`,
          `<dt>Target Release</dt><dd>${escapeHtml(res.targetLicense)}</dd>`,
          `<dt>Use Scope</dt><dd>${res.commercialUse ? "Commercial" : "Non-Commercial"} · ${res.createAdaptation ? "Adaptation / Remix" : "Verbatim"}</dd>`,
        ].join("");
      }
      if (details) {
        const blocks = [];
        if (res.conflicts.length) {
          blocks.push(`<p><strong>Blocking Conflicts:</strong></p><ul>${res.conflicts.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}</ul>`);
        }
        if (res.obligations.length) {
          blocks.push(`<p><strong>Compliance Obligations:</strong></p><ul>${res.obligations.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}</ul>`);
        }
        details.innerHTML = blocks.join("");
      }
      if (creditWrap && creditEl) {
        creditWrap.hidden = false;
        creditEl.textContent = res.taslCredit;
      }
    } else if (res.mode === "fair_use") {
      if (summary) summary.textContent = res.guidance;
      if (metrics) {
        metrics.innerHTML = [
          `<dt>Statutory Framework</dt><dd>${escapeHtml(res.citation)}</dd>`,
          `<dt>Balance Score</dt><dd>${res.score >= 0 ? "+" : ""}${res.score} / +7</dd>`,
          `<dt>Evaluated On</dt><dd>${escapeHtml(res.evaluatedOn)}</dd>`,
        ].join("");
      }
      if (details) {
        details.innerHTML = res.factors
          .map((f) => {
            const cls = f.leaning === "FAVORS_FAIR_USE"
              ? "verdict-ok"
              : f.leaning === "NEUTRAL"
                ? "verdict-warn"
                : "verdict-danger";
            return `<div class="factor-row"><div><strong>${escapeHtml(f.factor)}</strong><span>${escapeHtml(f.note)}</span></div><span class="factor-pill ${cls}">${escapeHtml(f.leaning.replaceAll("_", " "))}</span></div>`;
          })
          .join("");
      }
      if (creditWrap && creditEl) {
        creditWrap.hidden = true;
        creditEl.textContent = "";
      }
    }
  }

  renderReferenceArchive() {
    const grid = this.byId("reference-grid");
    if (!grid) return;
    grid.innerHTML = "";
    for (const work of REFERENCE_WORKS) {
      const card = document.createElement("article");
      card.className = "archive-card";
      const badge = work.mode === "public_domain"
        ? `${work.jurisdiction} · ${work.publicationYear}`
        : `${work.sourceLicense} → ${work.targetLicense}`;
      card.innerHTML = `
        <div>
          <span class="citation-tag">${escapeHtml(badge)}</span>
          <h3>${escapeHtml(work.title)}</h3>
          <p>${escapeHtml(work.summary)}</p>
        </div>
      `;
      const actions = document.createElement("div");
      actions.className = "archive-actions";

      const loadBtn = document.createElement("button");
      loadBtn.type = "button";
      loadBtn.className = "btn btn-secondary";
      loadBtn.textContent = "Inspect in Workbench";
      loadBtn.addEventListener("click", () => this.loadReferenceWork(work.id));

      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "btn btn-primary";
      addBtn.textContent = "Add to Dossier";
      addBtn.addEventListener("click", () => this.addReferenceWorkToDossier(work.id));

      actions.append(loadBtn, addBtn);
      card.append(actions);
      grid.append(card);
    }
  }

  loadReferenceWork(refId) {
    const work = REFERENCE_WORKS.find((w) => w.id === refId);
    if (!work) return { ok: false, field: "id", reason: `Unknown reference work "${refId}".` };
    if (work.mode === "public_domain") {
      this.switchTab("pd");
      if (this.byId("pd-title")) this.byId("pd-title").value = work.title;
      if (this.byId("pd-jurisdiction")) this.byId("pd-jurisdiction").value = work.jurisdiction;
      if (this.byId("pd-work-type")) this.byId("pd-work-type").value = work.workType;
      if (this.byId("pd-pub-year")) this.byId("pd-pub-year").value = work.publicationYear ?? "";
      if (this.byId("pd-death-year")) this.byId("pd-death-year").value = work.authorDeathYear ?? "";
      if (this.byId("pd-origin")) this.byId("pd-origin").value = "";
      return this.handlePublicDomainSubmit();
    }
    this.switchTab("cc");
    if (this.byId("cc-title")) this.byId("cc-title").value = work.title;
    if (this.byId("cc-author")) this.byId("cc-author").value = work.creator;
    if (this.byId("cc-url")) this.byId("cc-url").value = work.sourceUrl || "";
    if (this.byId("cc-source")) this.byId("cc-source").value = work.sourceLicense;
    if (this.byId("cc-target")) this.byId("cc-target").value = work.targetLicense;
    if (this.byId("cc-commercial")) this.byId("cc-commercial").checked = Boolean(work.commercialUse);
    if (this.byId("cc-adaptation")) this.byId("cc-adaptation").checked = Boolean(work.createAdaptation);
    return this.handleCcSubmit();
  }

  addReferenceWorkToDossier(refId) {
    const work = REFERENCE_WORKS.find((w) => w.id === refId);
    if (!work) return { ok: false, field: "id", reason: `Unknown reference work "${refId}".` };
    const evaluated = work.mode === "public_domain"
      ? evaluatePublicDomain(work)
      : evaluateLicenseCompatibility({
          title: work.title,
          author: work.creator,
          sourceUrl: work.sourceUrl,
          sourceLicense: work.sourceLicense,
          targetLicense: work.targetLicense,
          commercialUse: work.commercialUse,
          createAdaptation: work.createAdaptation,
        });
    return this.addEvaluatedToDossier(evaluated, work.summary);
  }

  renderDossier() {
    const status = this.store.overallStatus();
    const badge = this.byId("dossier-status-badge");
    const versionTag = this.byId("dossier-version-tag");
    const countEl = this.byId("dossier-count");
    const navCount = this.byId("nav-dossier-count");
    const listEl = this.byId("dossier-items");

    if (badge) {
      badge.textContent = status.replaceAll("_", " ");
      badge.className = `verdict-badge ${verdictClass(status)}`;
    }
    if (versionTag) {
      versionTag.textContent = `Version ${this.store.version}`;
    }
    if (countEl) {
      countEl.textContent = String(this.store.items.length);
    }
    if (navCount) {
      navCount.textContent = String(this.store.items.length);
    }
    if (!listEl) return;

    if (this.store.items.length === 0) {
      listEl.innerHTML = `<p class="empty-copy">No assets queued yet. Evaluate any work above or ask the agent desk to add assets to your release dossier.</p>`;
      return;
    }

    listEl.innerHTML = "";
    for (const item of this.store.items) {
      const row = document.createElement("div");
      row.className = "dossier-row";
      const left = document.createElement("div");
      left.innerHTML = `
        <span class="verdict-badge ${verdictClass(item.verdict)}">${escapeHtml(item.verdict.replaceAll("_", " "))}</span>
        <h4>${escapeHtml(item.title)}</h4>
        <p>${escapeHtml(item.detail)} · ${escapeHtml(item.citation)}</p>
      `;
      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn-link";
      removeBtn.textContent = "Remove";
      removeBtn.addEventListener("click", () => this.removeAssetFromDossier(item.id));
      row.append(left, removeBtn);
      listEl.append(row);
    }
  }

  renderLatestCertificate() {
    const cert = this.store.certificates[0];
    const box = this.byId("certificate-output");
    if (!box) return;
    if (!cert) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    if (this.byId("cert-code")) this.byId("cert-code").textContent = cert.sealCode;
    if (this.byId("cert-meta")) {
      this.byId("cert-meta").textContent = `${cert.releaseTitle} — ${cert.creatorName} · ${cert.itemCount} asset(s) · ${cert.overallStatus.replaceAll("_", " ")} (${cert.issuedDate})`;
    }
    if (this.byId("cert-hash")) this.byId("cert-hash").textContent = cert.sha256;
    if (this.byId("cert-credits")) this.byId("cert-credits").textContent = cert.creditBlock;
  }

  // ---- Shared Operations (called by both UI buttons and website_* actions) ----

  pageFacts() {
    const partnerLink = this.byId("partner-license-ledger-link");
    const disclaimer = this.byId("page-disclaimer");
    return {
      siteName: "ClearMark Desk",
      disclaimer: disclaimer?.textContent?.trim() || "Deterministic statutory and license checks — not legal advice.",
      partners: [
        {
          name: "LicenseLedger",
          purpose: "Open-source software SPDX license conflict and OSV CVE dependency audits",
          url: partnerLink?.href || "https://kevin9327.github.io/license-ledger/",
          networkUrl: "https://kevin9327.github.io/license-ledger/license_ledger",
        },
      ],
    };
  }

  getState() {
    const base = this.store.publicState();
    return {
      ...base,
      pageFacts: this.pageFacts(),
      lastEvaluation: this.lastResult
        ? {
            mode: this.lastResult.mode,
            title: this.lastResult.title,
            verdict: this.lastResult.verdict,
          }
        : null,
    };
  }

  checkPublicDomain(args) {
    return evaluatePublicDomain(args);
  }

  checkCcCompatibility(args) {
    return evaluateLicenseCompatibility(args);
  }

  auditFairUse(args) {
    return evaluateFairUse(args);
  }

  addEvaluatedToDossier(evaluated, note = "") {
    this.clearFormError("seal-error");
    const res = this.store.addEvaluatedItem(evaluated, note);
    if (!res.ok) return res;
    this.renderDossier();
    return res;
  }

  addAssetToDossier(args) {
    this.clearFormError("seal-error");
    const input = args && typeof args === "object" ? args : {};
    const mode = String(input.mode || "").trim();
    let evaluated;
    if (mode === "reference") {
      return this.addReferenceWorkToDossier(input.referenceId);
    }
    if (mode === "public_domain") {
      evaluated = evaluatePublicDomain(input);
    } else if (mode === "cc_license") {
      evaluated = evaluateLicenseCompatibility(input);
    } else if (mode === "fair_use") {
      evaluated = evaluateFairUse(input);
    } else {
      return { ok: false, field: "mode", reason: 'Mode must be "public_domain", "cc_license", "fair_use", or "reference".' };
    }
    if (!evaluated.ok) {
      return evaluated;
    }
    this.lastResult = evaluated;
    this.renderResult(evaluated);
    return this.addEvaluatedToDossier(evaluated, input.note || "");
  }

  removeAssetFromDossier(id) {
    this.clearFormError("seal-error");
    const res = this.store.removeItem(id);
    if (!res.ok) return res;
    this.renderDossier();
    return res;
  }

  clearDossier() {
    this.clearFormError("seal-error");
    const res = this.store.clearDossier();
    this.renderDossier();
    return res;
  }

  checkSealDossier(args) {
    return this.store.checkSeal(args);
  }

  sealDossier(args) {
    this.clearFormError("seal-error");
    const res = this.store.sealDossier(args);
    if (!res.ok) return res;
    this.renderDossier();
    this.renderLatestCertificate();
    return res;
  }

  referenceWorkIds() {
    return REFERENCE_WORKS.map((w) => w.id);
  }
}

export class App {
  static page = new ClearMarkPage();
  static Clock = Clock;
  static JURISDICTIONS = JURISDICTIONS;
  static WORK_TYPES = WORK_TYPES;
  static SOURCE_LICENSES = SOURCE_LICENSES;
  static TARGET_LICENSES = TARGET_LICENSES;
}
