// Registers ClearMark Desk's operations with the browser agent runtime.
// Loaded by agent-manifest.json ("actions.module"). Only names in "actions.agentTools"
// become website_<name> model tools for agents that list them.
import {
  FAIR_USE_ENUMS,
  JURISDICTION_CODES,
  SOURCE_LICENSE_IDS,
  TARGET_LICENSES,
  WORK_TYPE_IDS,
} from "./js/clearance-engine.js";
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getDeskStateAction());
    actions.register(SiteActions.checkPublicDomainAction());
    actions.register(SiteActions.checkCcCompatibilityAction());
    actions.register(SiteActions.auditFairUseAction());
    actions.register(SiteActions.addAssetAction());
    actions.register(SiteActions.sealDossierAction());
  }

  static getDeskStateAction() {
    return {
      name: "get_desk_state",
      description: "Read today's date, supported jurisdictions, licenses, reference works, partner links, current dossier items, its version, and the latest sealed certificate. Call before answering about the desk, partner links, or dossier, and again in each turn that needs the latest version.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static checkPublicDomainAction() {
    return {
      name: "check_public_domain",
      description: "Calculate copyright expiry and public domain status across US, EU, UK, CN, JP, or CA (with optional Berne Art. 7(8) origin country). Changes nothing on the page. Call whenever a visitor asks if a work is in the public domain.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["jurisdiction", "workType"],
        properties: {
          title: { type: "string", minLength: 1, maxLength: 100, description: "Work title." },
          jurisdiction: { type: "string", enum: JURISDICTION_CODES, description: "Target jurisdiction." },
          workType: { type: "string", enum: WORK_TYPE_IDS, description: "Work category." },
          publicationYear: { type: "integer", minimum: 1400, maximum: 2030, description: "First publication year." },
          authorDeathYear: { type: "integer", minimum: 1400, maximum: 2030, description: "Author death year, if deceased." },
          originJurisdiction: { type: "string", enum: JURISDICTION_CODES, description: "Optional country of origin for Berne shorter term." },
        },
      },
      execute: (args) => App.page.checkPublicDomain(args),
    };
  }

  static checkCcCompatibilityAction() {
    return {
      name: "check_cc_compatibility",
      description: "Check Creative Commons 4.0 / open media license compatibility for commercial or adapted release under a target license, and generate a TASL attribution credit. Changes nothing on the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["sourceLicense", "targetLicense", "commercialUse", "createAdaptation"],
        properties: {
          title: { type: "string", minLength: 1, maxLength: 100, description: "Asset title." },
          author: { type: "string", minLength: 1, maxLength: 80, description: "Asset creator name." },
          sourceUrl: { type: "string", maxLength: 200, description: "Optional source URI." },
          sourceLicense: { type: "string", enum: SOURCE_LICENSE_IDS, description: "Source asset license." },
          targetLicense: { type: "string", enum: TARGET_LICENSES, description: "Intended release license." },
          commercialUse: { type: "boolean", description: "True if release is commercial or monetized." },
          createAdaptation: { type: "boolean", description: "True if asset is edited, remixed, or adapted." },
        },
      },
      execute: (args) => App.page.checkCcCompatibility(args),
    };
  }

  static auditFairUseAction() {
    return {
      name: "audit_fair_use",
      description: "Run the deterministic 17 U.S.C. § 107 four-factor U.S. fair-use risk screener. Changes nothing on the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["purpose", "originalNature", "amountUsed", "marketEffect"],
        properties: {
          title: { type: "string", minLength: 1, maxLength: 100, description: "Referenced work title." },
          purpose: { type: "string", enum: FAIR_USE_ENUMS.purpose, description: "Factor 1 purpose." },
          originalNature: { type: "string", enum: FAIR_USE_ENUMS.originalNature, description: "Factor 2 original work nature." },
          amountUsed: { type: "string", enum: FAIR_USE_ENUMS.amountUsed, description: "Factor 3 amount used." },
          marketEffect: { type: "string", enum: FAIR_USE_ENUMS.marketEffect, description: "Factor 4 market substitution effect." },
        },
      },
      execute: (args) => App.page.auditFairUse(args),
    };
  }

  static addAssetAction() {
    return {
      name: "add_asset_to_dossier",
      description: "Call it only when the visitor asks to add an asset or reference work to their Release Clearance Dossier. Evaluates the work and adds it to the visible queue, returning the new version. Does not seal a certificate.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["mode"],
        properties: {
          mode: { type: "string", enum: ["reference", "public_domain", "cc_license", "fair_use"], description: "Evaluation mode." },
          referenceId: { type: "string", enum: App.page.referenceWorkIds(), description: "Reference id from website_get_desk_state when mode is reference." },
          title: { type: "string", minLength: 1, maxLength: 100, description: "Work title." },
          author: { type: "string", maxLength: 80, description: "Creator name (cc_license)." },
          sourceUrl: { type: "string", maxLength: 200, description: "Source URL (cc_license)." },
          jurisdiction: { type: "string", enum: JURISDICTION_CODES, description: "Jurisdiction (public_domain)." },
          originJurisdiction: { type: "string", enum: JURISDICTION_CODES, description: "Origin country (public_domain)." },
          workType: { type: "string", enum: WORK_TYPE_IDS, description: "Work type (public_domain)." },
          publicationYear: { type: "integer", minimum: 1400, maximum: 2030, description: "Publication year (public_domain)." },
          authorDeathYear: { type: "integer", minimum: 1400, maximum: 2030, description: "Author death year (public_domain)." },
          sourceLicense: { type: "string", enum: SOURCE_LICENSE_IDS, description: "Source license (cc_license)." },
          targetLicense: { type: "string", enum: TARGET_LICENSES, description: "Target license (cc_license)." },
          commercialUse: { type: "boolean", description: "Commercial flag (cc_license)." },
          createAdaptation: { type: "boolean", description: "Adaptation flag (cc_license)." },
          purpose: { type: "string", enum: FAIR_USE_ENUMS.purpose, description: "Fair-use factor 1." },
          originalNature: { type: "string", enum: FAIR_USE_ENUMS.originalNature, description: "Fair-use factor 2." },
          amountUsed: { type: "string", enum: FAIR_USE_ENUMS.amountUsed, description: "Fair-use factor 3." },
          marketEffect: { type: "string", enum: FAIR_USE_ENUMS.marketEffect, description: "Fair-use factor 4." },
          note: { type: "string", maxLength: 200, description: "Optional short note." },
        },
      },
      execute: (args) => App.page.addAssetToDossier(args),
    };
  }

  static sealDossierAction() {
    return {
      name: "seal_clearance_dossier",
      description: "Seal the current Release Clearance Dossier into a SHA-256 Clearance & Attribution Certificate. First ask for releaseTitle and creatorName. In the turn you call it, call website_get_desk_state first and wait for its result to get the current version. The browser asks the visitor to confirm; the seal code is kept private in sly_data.",
      effect: "irreversible",
      slyData: {
        writes: ["clearance_seal_code"],
      },
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["releaseTitle", "creatorName", "expectedVersion"],
        properties: {
          releaseTitle: { type: "string", minLength: 1, maxLength: 120, description: "Release or project title from the visitor." },
          creatorName: { type: "string", minLength: 1, maxLength: 100, description: "Creator or publisher name from the visitor." },
          expectedVersion: { type: "integer", minimum: 0, description: "Latest dossier version in this turn from website_get_desk_state or add_asset_to_dossier." },
        },
      },
      execute: (args) => {
        const res = App.page.sealDossier(args);
        if (!res.ok) {
          return res;
        }
        return {
          ok: true,
          version: res.version,
          issuedDate: res.certificate.issuedDate,
          releaseTitle: res.certificate.releaseTitle,
          overallStatus: res.certificate.overallStatus,
          itemCount: res.certificate.itemCount,
          blockingCount: res.certificate.blockingCount,
          sha256: res.certificate.sha256,
          creditBlock: res.certificate.creditBlock,
          sly_data: {
            clearance_seal_code: res.certificate.sealCode,
          },
        };
      },
    };
  }
}

export const registerActions = SiteActions.registerActions;
