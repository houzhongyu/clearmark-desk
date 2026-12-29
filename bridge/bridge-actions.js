// Public read-only actions ClearMark Desk shares with every site on the Open Agentic Web
// through bridge/action-bridge.html. Runs in a hidden frame with no access to any visitor's
// personal dossier or sealed certificates.
import {
  Clock,
  FAIR_USE_ENUMS,
  JURISDICTIONS,
  JURISDICTION_CODES,
  REFERENCE_WORKS,
  SOURCE_LICENSES,
  SOURCE_LICENSE_IDS,
  TARGET_LICENSES,
  WORK_TYPES,
  WORK_TYPE_IDS,
  evaluateFairUse,
  evaluateLicenseCompatibility,
  evaluatePublicDomain,
} from "../js/clearance-engine.js";
import { trustedHtml } from "../runtime/trusted-types.js";

class BridgeActions {
  // Public statutory calculators return only open public rules and the caller's own input.
  static EVERY_SITE = ["*"];
  static PAGE = new URL("../index.html", import.meta.url).href;

  static registerActions(actions) {
    actions.register(BridgeActions.getDeskStateAction());
    actions.register(BridgeActions.checkPublicDomainAction());
    actions.register(BridgeActions.checkCcCompatibilityAction());
    actions.register(BridgeActions.auditFairUseAction());
  }

  static getDeskStateAction() {
    return {
      name: "get_desk_state",
      description: "Read today's date, supported jurisdictions, Creative Commons licenses, verified reference works, and ClearMark Desk's public disclaimer and links. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readPublicDesk,
    };
  }

  static async readPublicDesk() {
    const today = Clock.today();
    let disclaimer = "ClearMark Desk provides deterministic statutory and license checks — not legal advice.";
    let partnerUrl = "https://kevin9327.github.io/license-ledger/";
    if (typeof DOMParser !== "undefined") {
      try {
        const page = await BridgeActions.readPage(BridgeActions.PAGE);
        disclaimer = page.querySelector("#page-disclaimer")?.textContent?.trim() || disclaimer;
        partnerUrl = page.querySelector("#partner-license-ledger-link")?.href || partnerUrl;
      } catch (_err) {
        // Fall back to static text if the HTML cannot be parsed.
      }
    }
    return {
      today: today.iso,
      todayLabel: today.weekday,
      jurisdictions: JURISDICTIONS,
      workTypes: WORK_TYPES,
      sourceLicenses: SOURCE_LICENSES.map((l) => ({ id: l.id, name: l.name })),
      targetLicenses: TARGET_LICENSES,
      referenceWorks: REFERENCE_WORKS.map((w) => ({ id: w.id, title: w.title, mode: w.mode, summary: w.summary })),
      pageFacts: {
        siteName: "ClearMark Desk",
        disclaimer,
        partners: [
          {
            name: "LicenseLedger",
            purpose: "Open-source software SPDX license conflict and OSV CVE dependency audits",
            url: partnerUrl,
          },
        ],
      },
    };
  }

  static checkPublicDomainAction() {
    return {
      name: "check_public_domain",
      description: "Calculate copyright expiration and public domain status across US, EU, UK, CN, JP, or CA (with optional Berne Art. 7(8) origin country). Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["jurisdiction", "workType"],
        properties: {
          title: { type: "string", minLength: 1, maxLength: 100, description: "Work title." },
          jurisdiction: { type: "string", enum: JURISDICTION_CODES, description: "Target jurisdiction." },
          workType: { type: "string", enum: WORK_TYPE_IDS, description: "Work category." },
          publicationYear: { type: "integer", minimum: 1400, maximum: 2030, description: "First publication year." },
          authorDeathYear: { type: "integer", minimum: 1400, maximum: 2030, description: "Author death year." },
          originJurisdiction: { type: "string", enum: JURISDICTION_CODES, description: "Origin country for Berne shorter term." },
        },
      },
      execute: (args) => evaluatePublicDomain(args),
    };
  }

  static checkCcCompatibilityAction() {
    return {
      name: "check_cc_compatibility",
      description: "Check Creative Commons 4.0 license compatibility and generate a TASL attribution block. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["sourceLicense", "targetLicense", "commercialUse", "createAdaptation"],
        properties: {
          title: { type: "string", minLength: 1, maxLength: 100, description: "Asset title." },
          author: { type: "string", minLength: 1, maxLength: 80, description: "Creator name." },
          sourceUrl: { type: "string", maxLength: 200, description: "Optional source URI." },
          sourceLicense: { type: "string", enum: SOURCE_LICENSE_IDS, description: "Source asset license." },
          targetLicense: { type: "string", enum: TARGET_LICENSES, description: "Target release license." },
          commercialUse: { type: "boolean", description: "True if release is commercial." },
          createAdaptation: { type: "boolean", description: "True if asset is adapted." },
        },
      },
      execute: (args) => evaluateLicenseCompatibility(args),
    };
  }

  static auditFairUseAction() {
    return {
      name: "audit_fair_use",
      description: "Run the deterministic 17 U.S.C. § 107 four-factor U.S. fair-use risk screener. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["purpose", "originalNature", "amountUsed", "marketEffect"],
        properties: {
          title: { type: "string", minLength: 1, maxLength: 100, description: "Referenced work title." },
          purpose: { type: "string", enum: FAIR_USE_ENUMS.purpose, description: "Factor 1 purpose." },
          originalNature: { type: "string", enum: FAIR_USE_ENUMS.originalNature, description: "Factor 2 work nature." },
          amountUsed: { type: "string", enum: FAIR_USE_ENUMS.amountUsed, description: "Factor 3 amount used." },
          marketEffect: { type: "string", enum: FAIR_USE_ENUMS.marketEffect, description: "Factor 4 market effect." },
        },
      },
      execute: (args) => evaluateFairUse(args),
    };
  }

  static async readPage(url) {
    if (typeof DOMParser === "undefined") {
      throw new Error("Reading the site's page needs a browser.");
    }
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`The site's page answered ${response.status}.`);
    }
    const page = new DOMParser().parseFromString(trustedHtml(await response.text()), "text/html");
    const base = page.createElement("base");
    base.href = url;
    page.head.prepend(base);
    return page;
  }
}

export const registerActions = BridgeActions.registerActions;
