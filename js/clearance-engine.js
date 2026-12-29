// Pure, DOM-free deterministic copyright, public domain, Creative Commons 4.0,
// and 17 U.S.C. § 107 fair-use engine for ClearMark Desk.
// Shared by the page UI (script.js), site actions (site-actions.js),
// cross-origin action bridge (bridge/bridge-actions.js), and Node tests.

/**
 * Pure synchronous SHA-256 (FIPS 180-4) producing lowercase hex.
 * Matches Web Crypto crypto.subtle.digest("SHA-256", ...) byte-for-byte
 * and works synchronously inside browser, bridge, and Node test environments.
 *
 * :param message: UTF-8 string to hash.
 * :return: 64-character lowercase hexadecimal SHA-256 digest.
 */
export function sha256Hex(message) {
  const bytes = new TextEncoder().encode(String(message));
  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const h = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i += 1) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ ((~e) & g);
      const temp1 = (hh + S1 + ch + k[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }
    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }
  return h.map((v) => v.toString(16).padStart(8, "0")).join("");
}

export const JURISDICTIONS = [
  {
    code: "US",
    name: "United States",
    statute: "17 U.S.C. §§ 105, 302–305, 1401 (CLASSICS Act)",
    generalTerm: "Life + 70 years (post-1977) or 95 years from publication (1923–1977 / corporate)",
    shorterTermRule: false,
  },
  {
    code: "EU",
    name: "European Union",
    statute: "Directive 2006/116/EC & Directive 2011/77/EU",
    generalTerm: "Life + 70 years (sound recordings: 70 years from publication)",
    shorterTermRule: true,
  },
  {
    code: "UK",
    name: "United Kingdom",
    statute: "Copyright, Designs and Patents Act 1988 §§ 12–13B",
    generalTerm: "Life + 70 years (sound recordings: 70 years from publication)",
    shorterTermRule: true,
  },
  {
    code: "CN",
    name: "China",
    statute: "Copyright Law of the PRC (2020 Revision, Art. 23)",
    generalTerm: "Life + 50 years (legal entity, audiovisual & sound recordings: 50 years from publication)",
    shorterTermRule: false,
  },
  {
    code: "JP",
    name: "Japan",
    statute: "Copyright Act of Japan Arts. 51–54 (2018 TPP-11 Amendment)",
    generalTerm: "Life + 70 years (author deaths ≤ 1967 remained expired without revival)",
    shorterTermRule: true,
  },
  {
    code: "CA",
    name: "Canada",
    statute: "Copyright Act (R.S.C., 1985, c. C-42, 2022 CUSMA Amendment)",
    generalTerm: "Life + 70 years (author deaths ≤ 1971 remained expired without revival)",
    shorterTermRule: true,
  },
];

export const WORK_TYPES = [
  { id: "literary_visual", label: "Literary, Visual Art, Photo or Score" },
  { id: "sound_recording", label: "Sound Recording (Master Audio)" },
  { id: "audiovisual", label: "Film or Audiovisual Work" },
  { id: "corporate_work_for_hire", label: "Corporate / Work Made for Hire / Anonymous" },
  { id: "us_federal_gov", label: "U.S. Federal Government Work (17 U.S.C. § 105)" },
  { id: "unpublished", label: "Unpublished Work" },
];

export const SOURCE_LICENSES = [
  { id: "PDM-1.0", name: "Public Domain Mark 1.0", attribution: false, commercial: true, derivatives: true, shareAlike: false, copyleft: false },
  { id: "CC0-1.0", name: "CC0 1.0 Universal (Public Domain Dedication)", attribution: false, commercial: true, derivatives: true, shareAlike: false, copyleft: false },
  { id: "CC-BY-4.0", name: "Creative Commons Attribution 4.0", attribution: true, commercial: true, derivatives: true, shareAlike: false, copyleft: false },
  { id: "CC-BY-SA-4.0", name: "Creative Commons Attribution-ShareAlike 4.0", attribution: true, commercial: true, derivatives: true, shareAlike: true, copyleft: true },
  { id: "CC-BY-NC-4.0", name: "Creative Commons Attribution-NonCommercial 4.0", attribution: true, commercial: false, derivatives: true, shareAlike: false, copyleft: false },
  { id: "CC-BY-ND-4.0", name: "Creative Commons Attribution-NoDerivatives 4.0", attribution: true, commercial: true, derivatives: false, shareAlike: false, copyleft: false },
  { id: "CC-BY-NC-SA-4.0", name: "Creative Commons Attribution-NonCommercial-ShareAlike 4.0", attribution: true, commercial: false, derivatives: true, shareAlike: true, copyleft: true },
  { id: "CC-BY-NC-ND-4.0", name: "Creative Commons Attribution-NonCommercial-NoDerivatives 4.0", attribution: true, commercial: false, derivatives: false, shareAlike: false, copyleft: false },
  { id: "ALL-RIGHTS-RESERVED", name: "All Rights Reserved (Standard Copyright)", attribution: true, commercial: false, derivatives: false, shareAlike: false, copyleft: false },
];

export const TARGET_LICENSES = [
  "PROPRIETARY",
  "CC0-1.0",
  "CC-BY-4.0",
  "CC-BY-SA-4.0",
  "CC-BY-NC-4.0",
  "CC-BY-NC-SA-4.0",
  "GPL-3.0",
];

export const REFERENCE_WORKS = [
  {
    id: "ref-steamboat-1928",
    title: "Steamboat Willie (1928 Film Cut)",
    creator: "Walt Disney & Ub Iwerks",
    mode: "public_domain",
    workType: "corporate_work_for_hire",
    jurisdiction: "US",
    publicationYear: 1928,
    authorDeathYear: 1966,
    summary: "1928 U.S. corporate audiovisual work (expired after 95 years on Jan 1, 2024; trademark limits still apply to branding).",
  },
  {
    id: "ref-1931-novel",
    title: "1931 Published U.S. Periodical Illustration",
    creator: "Archival Magazine Illustrator",
    mode: "public_domain",
    workType: "literary_visual",
    jurisdiction: "US",
    publicationYear: 1931,
    authorDeathYear: 1968,
    summary: "1931 U.S. published work crossing the 95-year threshold on Jan 1, 2027 (17 U.S.C. § 304).",
  },
  {
    id: "ref-1925-jazz-78",
    title: "1925 Acoustic Jazz 78 RPM Master Recording",
    creator: "Early Jazz Ensemble",
    mode: "public_domain",
    workType: "sound_recording",
    jurisdiction: "US",
    publicationYear: 1925,
    authorDeathYear: 1960,
    summary: "1925 U.S. sound recording under 17 U.S.C. § 1401 (100-year CLASSICS Act window entered public domain Jan 1, 2026).",
  },
  {
    id: "ref-apollo-nasa",
    title: "NASA Apollo 11 Earthrise Photograph (AS11-44-6550)",
    creator: "NASA (U.S. Federal Agency)",
    mode: "public_domain",
    workType: "us_federal_gov",
    jurisdiction: "US",
    publicationYear: 1969,
    authorDeathYear: null,
    summary: "Prepared by U.S. federal officers in official duties — no U.S. copyright under 17 U.S.C. § 105.",
  },
  {
    id: "ref-cc-bysa-commercial",
    title: "Open Isometric City Tileset",
    creator: "Maren Lindholm",
    mode: "cc_license",
    sourceLicense: "CC-BY-SA-4.0",
    targetLicense: "PROPRIETARY",
    commercialUse: true,
    createAdaptation: true,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Example_Tileset.svg",
    summary: "Adapting a CC BY-SA 4.0 asset inside a closed proprietary game triggers a ShareAlike conflict.",
  },
  {
    id: "ref-cc-by-doc",
    title: "Glacier Retreat Aerial Photo Series",
    creator: "Nordic Field Archive",
    mode: "cc_license",
    sourceLicense: "CC-BY-4.0",
    targetLicense: "PROPRIETARY",
    commercialUse: true,
    createAdaptation: true,
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Glacier_Series.jpg",
    summary: "CC BY 4.0 allows commercial adaptations under proprietary release when TASL attribution & change notice are included.",
  },
  {
    id: "ref-china-1974",
    title: "1955 Chinese Literary Essay (Author d. 1974)",
    creator: "Archival Essayist",
    mode: "public_domain",
    workType: "literary_visual",
    jurisdiction: "CN",
    publicationYear: 1955,
    authorDeathYear: 1974,
    summary: "Under PRC Copyright Law Art. 23 (Life + 50 years), author death 1974 entered Chinese public domain Jan 1, 2025.",
  },
];

export const JURISDICTION_CODES = JURISDICTIONS.map((j) => j.code);
export const WORK_TYPE_IDS = WORK_TYPES.map((w) => w.id);
export const SOURCE_LICENSE_IDS = SOURCE_LICENSES.map((l) => l.id);

export const FAIR_USE_ENUMS = {
  purpose: [
    "commentary_criticism_parody",
    "nonprofit_education_research",
    "news_reporting",
    "commercial_transformative",
    "commercial_entertainment_repackaging",
  ],
  originalNature: [
    "published_factual",
    "published_creative",
    "unpublished_factual",
    "unpublished_creative",
  ],
  amountUsed: [
    "minimal_excerpt",
    "moderate_portion",
    "heart_of_work",
    "entire_work",
  ],
  marketEffect: [
    "no_substitution",
    "indirect_overlap",
    "direct_licensing_market",
    "direct_substitute",
  ],
};

/**
 * Clock hook so Node tests can pin today's date deterministically while browsers
 * compute today's real calendar date on every read (handles tabs open past midnight).
 */
export class Clock {
  static pinnedIso = null;

  static today() {
    if (Clock.pinnedIso) {
      const [y, m, d] = Clock.pinnedIso.split("-").map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d));
      return {
        iso: Clock.pinnedIso,
        year: y,
        month: m,
        day: d,
        weekday: dt.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: "UTC",
        }),
      };
    }
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    const iso = `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    return {
      iso,
      year: y,
      month: m,
      day: d,
      weekday: now.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    };
  }
}

function compareIsoDate(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function computeJurisdictionExpiry(jurisdiction, workType, publicationYear, authorDeathYear, creationYear) {
  const pub = Number.isInteger(publicationYear) ? publicationYear : null;
  const death = Number.isInteger(authorDeathYear) ? authorDeathYear : null;
  const created = Number.isInteger(creationYear) ? creationYear : pub;

  if (workType === "us_federal_gov") {
    if (jurisdiction === "US") {
      return {
        pdDate: "0001-01-01",
        immediatePd: true,
        citation: "17 U.S.C. § 105",
        rationale: "Works prepared by an officer or employee of the U.S. federal government as part of official duties have no U.S. copyright.",
        caveats: [
          "Verify the asset does not contain contractor-owned or third-party copyrighted elements.",
          "17 U.S.C. § 105 applies inside the United States; foreign copyright may still be asserted abroad.",
        ],
      };
    }
    return {
      pdDate: null,
      immediatePd: false,
      citation: `${jurisdiction} domestic law (17 U.S.C. § 105 applies only in the U.S.)`,
      rationale: `U.S. federal government status removes U.S. copyright, but ${jurisdiction} does not automatically treat U.S. government works as public domain.`,
      caveats: ["Verify whether the agency released the file under an explicit global CC0/PD dedication."],
    };
  }

  if (jurisdiction === "US") {
    if (workType === "sound_recording") {
      if (pub === null) {
        return {
          error: "Publication year is required to calculate U.S. sound recording terms under 17 U.S.C. § 1401.",
          field: "publicationYear",
        };
      }
      if (pub < 1923) {
        return {
          pdDate: "2022-01-01",
          citation: "17 U.S.C. § 1401(a)(2)(B)(i) (CLASSICS Act)",
          rationale: `Sound recordings published before 1923 entered the U.S. public domain on January 1, 2022.`,
          caveats: ["Underlying musical composition copyright is separate from the sound recording master."],
        };
      }
      if (pub <= 1946) {
        const pdYear = pub + 101;
        return {
          pdDate: `${pdYear}-01-01`,
          citation: "17 U.S.C. § 1401(a)(2)(B)(ii) (CLASSICS Act)",
          rationale: `U.S. sound recordings published 1923–1946 receive 100 years of protection, entering public domain on January 1, ${pdYear}.`,
          caveats: ["Underlying musical composition must be cleared separately."],
        };
      }
      if (pub <= 1956) {
        const pdYear = pub + 111;
        return {
          pdDate: `${pdYear}-01-01`,
          citation: "17 U.S.C. § 1401(a)(2)(B)(iii) (CLASSICS Act)",
          rationale: `U.S. sound recordings published 1947–1956 receive 110 years of protection, entering public domain on January 1, ${pdYear}.`,
          caveats: ["Underlying musical composition must be cleared separately."],
        };
      }
      if (pub <= 1971) {
        return {
          pdDate: "2067-02-16",
          citation: "17 U.S.C. § 1401(a)(2)(B)(iv) (CLASSICS Act)",
          rationale: "Sound recordings fixed before February 15, 1972 (published 1957–1971) remain protected through February 15, 2067.",
          caveats: ["Recordings fixed on or after Feb 15, 1972 follow standard federal Title 17 terms."],
        };
      }
      if (death !== null && pub >= 1978) {
        const pdYear = death + 71;
        return {
          pdDate: `${pdYear}-01-01`,
          citation: "17 U.S.C. § 302(a)",
          rationale: `Post-1977 sound recording by an individual author expires 70 years after death (January 1, ${pdYear}).`,
          caveats: ["Most commercial masters are works made for hire (95 years from publication)."],
        };
      }
      const pdYear = pub + 96;
      return {
        pdDate: `${pdYear}-01-01`,
        citation: pub < 1978 ? "17 U.S.C. § 304(a)" : "17 U.S.C. § 302(c)",
        rationale: `Sound recording published in ${pub} carries a 95-year corporate/statutory term, entering public domain January 1, ${pdYear}.`,
        caveats: ["Underlying musical composition must also be cleared."],
      };
    }

    if (workType === "unpublished") {
      if (death !== null) {
        const pdYear = death + 71;
        return {
          pdDate: `${pdYear}-01-01`,
          citation: "17 U.S.C. §§ 302(a), 303(a)",
          rationale: `Unpublished works by a known individual author expire 70 years after death (January 1, ${pdYear}).`,
          caveats: ["If published between 1978 and 2002 before expiration, protection extends through at least Dec 31, 2047 (17 U.S.C. § 303(a))."],
        };
      }
      if (created !== null) {
        const pdYear = created + 121;
        return {
          pdDate: `${pdYear}-01-01`,
          citation: "17 U.S.C. § 302(c)",
          rationale: `Unpublished anonymous or corporate works expire 120 years from creation (January 1, ${pdYear}).`,
          caveats: ["Provide author death year if an individual author is known."],
        };
      }
      return {
        error: "For an unpublished work, provide either authorDeathYear or publicationYear/creation year.",
        field: "authorDeathYear",
      };
    }

    if (pub === null) {
      return {
        error: "Publication year is required for published U.S. works.",
        field: "publicationYear",
      };
    }

    if (pub < 1923) {
      return {
        pdDate: `${pub + 96}-01-01`,
        immediatePd: true,
        citation: "17 U.S.C. § 304 (Pre-1923 Public Domain)",
        rationale: `All U.S. published works from ${pub} (before 1923) are unconditionally in the U.S. public domain.`,
        caveats: ["Check that you are using the original edition and not a modern copyrighted translation or restoration."],
      };
    }

    if (pub <= 1977) {
      const pdYear = pub + 96;
      const renewalCaveat = pub <= 1963
        ? "Works published 1923–1963 without Copyright Office renewal entered public domain 28 years after publication; check Stanford Renewal Database if needed."
        : "Works published 1964–1977 received automatic renewal under 17 U.S.C. § 304(a); notice defects before 1978 may still affect status.";
      return {
        pdDate: `${pdYear}-01-01`,
        citation: "17 U.S.C. § 304",
        rationale: `U.S. works published in ${pub} with valid notice and renewal run for 95 years, entering the public domain on January 1, ${pdYear}.`,
        caveats: [renewalCaveat],
        earlyPdPossible: pub <= 1963,
      };
    }

    if (workType === "corporate_work_for_hire") {
      const pdYear = pub + 96;
      return {
        pdDate: `${pdYear}-01-01`,
        citation: "17 U.S.C. § 302(c)",
        rationale: `Post-1977 U.S. corporate/work-for-hire creations expire 95 years from first publication (January 1, ${pdYear}) or 120 years from creation, whichever is earlier.`,
        caveats: ["Applies to works made for hire, anonymous, and pseudonymous works."],
      };
    }

    if (death === null) {
      return {
        pdDate: null,
        citation: "17 U.S.C. § 302(a)",
        rationale: `Post-1977 individual U.S. works last for the author's life plus 70 years. Without an author death year, treat as protected.`,
        caveats: ["Enter author death year once known, or verify corporate work-for-hire status."],
      };
    }
    const pdYear = death + 71;
    return {
      pdDate: `${pdYear}-01-01`,
      citation: "17 U.S.C. § 302(a)",
      rationale: `Post-1977 individual U.S. work enters the public domain 70 years after the end of the author's death year (January 1, ${pdYear}).`,
      caveats: ["For joint works, term is measured from the death of the last surviving author (17 U.S.C. § 302(b))."],
    };
  }

  if (jurisdiction === "EU" || jurisdiction === "UK") {
    const statute = jurisdiction === "EU"
      ? "Directive 2006/116/EC & Directive 2011/77/EU"
      : "CDPA 1988 §§ 12–13B";
    if (workType === "sound_recording") {
      if (pub === null) {
        return { error: `Publication year is required for ${jurisdiction} sound recordings.`, field: "publicationYear" };
      }
      const pdYear = pub + 71;
      return {
        pdDate: `${pdYear}-01-01`,
        citation: jurisdiction === "EU" ? "Directive 2011/77/EU Art. 1(2)" : "CDPA 1988 § 13A",
        rationale: `${jurisdiction} sound recordings expire 70 years after lawful publication (January 1, ${pdYear}).`,
        caveats: ["Underlying musical composition follows Life + 70 years separately."],
      };
    }
    if (workType === "corporate_work_for_hire") {
      if (pub === null) {
        return { error: `Publication year is required for anonymous/corporate ${jurisdiction} works.`, field: "publicationYear" };
      }
      const pdYear = pub + 71;
      return {
        pdDate: `${pdYear}-01-01`,
        citation: statute,
        rationale: `Anonymous or collective works in ${jurisdiction} expire 70 years after lawful publication (January 1, ${pdYear}).`,
        caveats: ["If the natural author's identity is publicly disclosed, Life + 70 applies instead."],
      };
    }
    if (death === null) {
      return {
        pdDate: null,
        citation: statute,
        rationale: `${jurisdiction} standard copyright lasts Life + 70 years. Without the author's death year, treat as protected.`,
        caveats: ["For films, EU/UK measures 70 years from the last survivor among principal director, screenplay author, dialogue author, and composer."],
      };
    }
    const pdYear = death + 71;
    return {
      pdDate: `${pdYear}-01-01`,
      citation: statute,
      rationale: `${jurisdiction} copyright expires 70 years after December 31 of the author's death year (January 1, ${pdYear}).`,
      caveats: jurisdiction === "EU" ? ["France grants wartime extensions (prorogations de guerre) for certain works; verify if French-origin."] : ["Crown copyright follows separate statutory terms (CDPA § 163)."],
    };
  }

  if (jurisdiction === "CN") {
    if (workType === "corporate_work_for_hire" || workType === "audiovisual" || workType === "sound_recording") {
      if (pub === null) {
        return { error: "First publication year is required for corporate, audiovisual, or sound works in China.", field: "publicationYear" };
      }
      const pdYear = pub + 51;
      return {
        pdDate: `${pdYear}-01-01`,
        citation: "Copyright Law of the PRC (2020 Revision) Art. 23",
        rationale: `Legal-entity, audiovisual, and sound recording rights in China expire on December 31 of the 50th year after first publication (public domain January 1, ${pdYear}).`,
        caveats: ["Moral rights of authorship, revision, and integrity remain perpetual under PRC Art. 22."],
      };
    }
    if (death === null) {
      return {
        pdDate: null,
        citation: "Copyright Law of the PRC (2020 Revision) Art. 23",
        rationale: "Natural-person economic copyright in China lasts Life + 50 years. Provide author death year to compute expiry.",
        caveats: ["Moral rights of attribution and integrity remain perpetual under PRC law."],
      };
    }
    const pdYear = death + 51;
    return {
      pdDate: `${pdYear}-01-01`,
      citation: "Copyright Law of the PRC (2020 Revision) Art. 23",
      rationale: `Economic copyright expires 50 years after December 31 of the author's death year (January 1, ${pdYear}).`,
      caveats: ["Perpetual moral rights (attribution and integrity) still require proper credit under PRC law."],
    };
  }

  if (jurisdiction === "JP") {
    if (workType === "corporate_work_for_hire" || workType === "audiovisual" || workType === "sound_recording") {
      if (pub === null) {
        return { error: "Publication year is required for corporate, audiovisual, or sound works in Japan.", field: "publicationYear" };
      }
      const pdYear = pub + 71;
      return {
        pdDate: `${pdYear}-01-01`,
        citation: "Copyright Act of Japan Arts. 53–54",
        rationale: `Corporate, cinematographic, and phonogram terms in Japan run 70 years from publication (January 1, ${pdYear}).`,
        caveats: ["Wartime extensions may apply to Allied works published before WWII under Japan's Exceptional Provisions Act."],
      };
    }
    if (death === null) {
      return {
        pdDate: null,
        citation: "Copyright Act of Japan Art. 51",
        rationale: "Japan applies Life + 70 years (since Dec 30, 2018). Provide author death year to verify expiry.",
        caveats: ["Works whose authors died in 1967 or earlier expired before the 2018 extension and were not revived."],
      };
    }
    if (death <= 1967) {
      const pdYear = death + 51;
      return {
        pdDate: `${pdYear}-01-01`,
        citation: "Copyright Act of Japan Art. 51 (Pre-2018 Non-Revival Rule)",
        rationale: `Author died in ${death} (≤ 1967): copyright already expired under Japan's former Life + 50 term on January 1, ${pdYear} and was NOT revived by the Dec 2018 TPP-11 extension.`,
        caveats: ["Check wartime extension rules if the author was a national of WWII Allied powers."],
      };
    }
    const pdYear = death + 71;
    return {
      pdDate: `${pdYear}-01-01`,
      citation: "Copyright Act of Japan Art. 51 (2018 Amendment)",
      rationale: `Copyright expires 70 years after the end of the author's death year (January 1, ${pdYear}).`,
      caveats: ["Moral rights protections against derogatory treatment survive under Art. 60."],
    };
  }

  if (jurisdiction === "CA") {
    if (workType === "sound_recording") {
      if (pub === null) {
        return { error: "Publication year is required for Canadian sound recordings.", field: "publicationYear" };
      }
      const pdYear = pub + 71;
      return {
        pdDate: `${pdYear}-01-01`,
        citation: "Canada Copyright Act § 23(1.1)",
        rationale: `Published sound recordings in Canada expire 70 years after publication (January 1, ${pdYear}).`,
        caveats: ["Underlying musical composition is cleared separately."],
      };
    }
    if (workType === "corporate_work_for_hire") {
      if (pub === null) {
        return { error: "Publication year is required for anonymous/corporate Canadian works.", field: "publicationYear" };
      }
      const pdYear = pub + 71;
      return {
        pdDate: `${pdYear}-01-01`,
        citation: "Canada Copyright Act § 6.1",
        rationale: `Anonymous works in Canada expire 70 years from publication or 75 years from creation (January 1, ${pdYear}).`,
        caveats: ["Crown copyright follows § 12 (50 years from publication)."],
      };
    }
    if (death === null) {
      return {
        pdDate: null,
        citation: "Canada Copyright Act § 6 (2022 CUSMA Amendment)",
        rationale: "Canada applies Life + 70 years (since Dec 30, 2022). Provide author death year to verify expiry.",
        caveats: ["Works whose authors died in 1971 or earlier entered the public domain under Life + 50 and were not revived."],
      };
    }
    if (death <= 1971) {
      const pdYear = death + 51;
      return {
        pdDate: `${pdYear}-01-01`,
        citation: "Canada Copyright Act § 6 (Pre-2022 Non-Revival Rule)",
        rationale: `Author died in ${death} (≤ 1971): copyright expired under Canada's former Life + 50 term on January 1, ${pdYear} and was NOT revived by the 2022 CUSMA extension.`,
        caveats: ["Joint works use the death year of the last surviving author."],
      };
    }
    const pdYear = death + 71;
    return {
      pdDate: `${pdYear}-01-01`,
      citation: "Canada Copyright Act § 6 (2022 CUSMA Amendment)",
      rationale: `Copyright expires 70 years after the end of the author's death year (January 1, ${pdYear}).`,
      caveats: ["Moral rights match the copyright term under § 14.2."],
    };
  }

  return { error: `Unsupported jurisdiction "${jurisdiction}". Supported: ${JURISDICTION_CODES.join(", ")}.`, field: "jurisdiction" };
}

/**
 * Deterministic Public Domain Term Calculator.
 */
export function evaluatePublicDomain(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const jurisdiction = String(input.jurisdiction || "").trim().toUpperCase();
  const workType = String(input.workType || "").trim();
  const originJurisdiction = input.originJurisdiction
    ? String(input.originJurisdiction).trim().toUpperCase()
    : null;
  const title = String(input.title || "Untitled Work").trim() || "Untitled Work";

  if (!JURISDICTION_CODES.includes(jurisdiction)) {
    return { ok: false, field: "jurisdiction", reason: `Choose one of the supported jurisdictions: ${JURISDICTION_CODES.join(", ")}.` };
  }
  if (!WORK_TYPE_IDS.includes(workType)) {
    return { ok: false, field: "workType", reason: `Choose a valid work type: ${WORK_TYPE_IDS.join(", ")}.` };
  }
  if (originJurisdiction && !JURISDICTION_CODES.includes(originJurisdiction)) {
    return { ok: false, field: "originJurisdiction", reason: `Origin jurisdiction must be one of: ${JURISDICTION_CODES.join(", ")}.` };
  }

  const today = Clock.today();
  const pubYear = input.publicationYear === null || input.publicationYear === undefined || input.publicationYear === ""
    ? null
    : Number(input.publicationYear);
  const deathYear = input.authorDeathYear === null || input.authorDeathYear === undefined || input.authorDeathYear === ""
    ? null
    : Number(input.authorDeathYear);

  if (pubYear !== null && (!Number.isInteger(pubYear) || pubYear < 1400 || pubYear > today.year + 1)) {
    return { ok: false, field: "publicationYear", reason: `Publication year must be an integer between 1400 and ${today.year + 1}.` };
  }
  if (deathYear !== null && (!Number.isInteger(deathYear) || deathYear < 1400 || deathYear > today.year)) {
    return { ok: false, field: "authorDeathYear", reason: `Author death year must be an integer between 1400 and ${today.year}.` };
  }
  if (pubYear !== null && deathYear !== null && deathYear < pubYear - 150) {
    return { ok: false, field: "authorDeathYear", reason: "Author death year cannot be more than 150 years before publication year." };
  }

  const primary = computeJurisdictionExpiry(jurisdiction, workType, pubYear, deathYear, pubYear);
  if (primary.error) {
    return { ok: false, field: primary.field || "publicationYear", reason: primary.error };
  }

  let effectivePdDate = primary.pdDate;
  let berneNote = null;
  const jurMeta = JURISDICTIONS.find((j) => j.code === jurisdiction);

  if (originJurisdiction && originJurisdiction !== jurisdiction) {
    const originRes = computeJurisdictionExpiry(originJurisdiction, workType, pubYear, deathYear, pubYear);
    if (!originRes.error && originRes.pdDate) {
      if (jurMeta.shorterTermRule) {
        if (!effectivePdDate || compareIsoDate(originRes.pdDate, effectivePdDate) < 0) {
          effectivePdDate = originRes.pdDate;
          berneNote = `Berne Art. 7(8) Rule of the Shorter Term applies in ${jurisdiction}: origin ${originJurisdiction} expires earlier (${originRes.pdDate}).`;
        } else {
          berneNote = `Berne Art. 7(8) checked against origin ${originJurisdiction} (${originRes.pdDate}); ${jurisdiction} term is already shorter or equal.`;
        }
      } else {
        berneNote = `${jurisdiction} does not apply the Berne Rule of the Shorter Term; domestic ${jurisdiction} duration governs regardless of ${originJurisdiction} expiry (${originRes.pdDate}).`;
      }
    }
  }

  let verdict = "PROTECTED";
  let yearsRemaining = null;
  if (primary.immediatePd) {
    verdict = "PUBLIC_DOMAIN";
    yearsRemaining = 0;
  } else if (effectivePdDate) {
    if (compareIsoDate(effectivePdDate, today.iso) <= 0) {
      verdict = "PUBLIC_DOMAIN";
      yearsRemaining = 0;
    } else {
      const pdYearNum = Number(effectivePdDate.slice(0, 4));
      yearsRemaining = Math.max(0, pdYearNum - today.year);
      verdict = primary.earlyPdPossible ? "BORDERLINE_VERIFY" : "PROTECTED";
    }
  } else {
    verdict = "PROTECTED";
  }

  const caveats = [...(primary.caveats || [])];
  if (berneNote) {
    caveats.push(berneNote);
  }
  const attributionRecommended = verdict === "PUBLIC_DOMAIN"
    ? `${title} (Public Domain in ${jurisdiction}; verified via ClearMark Desk against ${primary.citation}).`
    : null;

  return {
    ok: true,
    mode: "public_domain",
    title,
    jurisdiction,
    originJurisdiction: originJurisdiction || jurisdiction,
    workType,
    publicationYear: pubYear,
    authorDeathYear: deathYear,
    evaluatedOn: today.iso,
    verdict,
    publicDomainDate: primary.immediatePd ? "Immediate (Statutory Exclusion)" : (effectivePdDate || "Indeterminate — Author Living or Unknown Death Year"),
    yearsRemaining,
    citation: primary.citation,
    rationale: primary.rationale,
    berneNote,
    caveats,
    attributionRecommended,
    disclaimer: "Deterministic statutory rule check — not formal legal advice.",
  };
}

/**
 * Deterministic Creative Commons 4.0 & Open Media Compatibility Matrix.
 */
export function evaluateLicenseCompatibility(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const sourceLicense = String(input.sourceLicense || "").trim();
  const targetLicense = String(input.targetLicense || "PROPRIETARY").trim();
  const commercialUse = Boolean(input.commercialUse);
  const createAdaptation = Boolean(input.createAdaptation);
  const title = String(input.title || "Untitled Asset").trim() || "Untitled Asset";
  const author = String(input.author || "Unknown Creator").trim() || "Unknown Creator";
  const sourceUrl = String(input.sourceUrl || "").trim();

  const src = SOURCE_LICENSES.find((l) => l.id === sourceLicense);
  if (!src) {
    return { ok: false, field: "sourceLicense", reason: `Choose a supported source license: ${SOURCE_LICENSE_IDS.join(", ")}.` };
  }
  if (!TARGET_LICENSES.includes(targetLicense)) {
    return { ok: false, field: "targetLicense", reason: `Choose a supported target release license: ${TARGET_LICENSES.join(", ")}.` };
  }

  const conflicts = [];
  const obligations = [];
  const citations = [];

  if (sourceLicense === "ALL-RIGHTS-RESERVED") {
    conflicts.push("Source asset is All Rights Reserved — you need written permission or a qualifying statutory exception (e.g., Fair Use) before reusing it.");
    citations.push("17 U.S.C. § 106 (Exclusive Rights)");
  } else {
    if (commercialUse && !src.commercial) {
      conflicts.push(`${sourceLicense} prohibits primarily commercial use (NonCommercial clause). You cannot include it in a monetized or commercial release without a separate commercial license.`);
      citations.push(`${sourceLicense} § 2(a)(1) & § 1(i) (NonCommercial)`);
    }
    if (createAdaptation && !src.derivatives) {
      conflicts.push(`${sourceLicense} prohibits sharing adapted or remixed material (NoDerivatives clause). Only verbatim, unmodified redistribution is allowed.`);
      citations.push(`${sourceLicense} § 2(a)(1)(B) (NoDerivatives)`);
    }
    if (createAdaptation && src.shareAlike) {
      if (sourceLicense === "CC-BY-SA-4.0") {
        const allowedTargets = ["CC-BY-SA-4.0", "GPL-3.0"];
        if (!allowedTargets.includes(targetLicense)) {
          conflicts.push(`CC-BY-SA-4.0 requires adaptations to be released under CC-BY-SA-4.0 (or its officially declared one-way compatible license GPL-3.0), not ${targetLicense}.`);
          citations.push("CC BY-SA 4.0 § 3(b) (ShareAlike & Official GPLv3 One-Way Compatibility)");
        } else if (targetLicense === "GPL-3.0") {
          obligations.push("One-way CC BY-SA 4.0 → GPL-3.0 compatibility applies to adapted material; preserve original CC attribution and GPL-3.0 notices.");
          citations.push("Creative Commons BY-SA 4.0 → GPLv3 Compatibility Declaration (Oct 2015)");
        } else {
          obligations.push("Share your adapted material under CC-BY-SA-4.0 with no additional legal or technological restrictions.");
          citations.push("CC BY-SA 4.0 § 3(b)");
        }
      } else if (sourceLicense === "CC-BY-NC-SA-4.0") {
        if (targetLicense !== "CC-BY-NC-SA-4.0") {
          conflicts.push(`CC-BY-NC-SA-4.0 requires non-commercial adaptations to be released strictly under CC-BY-NC-SA-4.0, not ${targetLicense}.`);
          citations.push("CC BY-NC-SA 4.0 § 3(b)");
        } else {
          obligations.push("Share your adapted material strictly under CC-BY-NC-SA-4.0.");
          citations.push("CC BY-NC-SA 4.0 § 3(b)");
        }
      }
    }
    if (src.attribution) {
      obligations.push("Include full TASL credit: Title, Author, Source URI, and License link.");
      obligations.push("Do not imply creator endorsement and do not apply technical DRM restricting licensed rights.");
      if (createAdaptation) {
        obligations.push("Explicitly indicate that modifications were made to the original work.");
      }
      citations.push(`${sourceLicense} § 3(a) (Attribution)`);
    } else {
      obligations.push("No legal attribution required under CC0 / Public Domain Mark, though archival credit is good practice.");
      citations.push(sourceLicense === "CC0-1.0" ? "CC0 1.0 Universal § 2–3" : "Public Domain Mark 1.0");
    }
  }

  let verdict = "COMPATIBLE";
  if (conflicts.length > 0) {
    verdict = "CONFLICT_DO_NOT_PUBLISH";
  } else if (src.attribution) {
    verdict = "ATTRIBUTION_REQUIRED";
  }

  const licenseUrlMap = {
    "PDM-1.0": "https://creativecommons.org/publicdomain/mark/1.0/",
    "CC0-1.0": "https://creativecommons.org/publicdomain/zero/1.0/",
    "CC-BY-4.0": "https://creativecommons.org/licenses/by/4.0/",
    "CC-BY-SA-4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
    "CC-BY-NC-4.0": "https://creativecommons.org/licenses/by-nc/4.0/",
    "CC-BY-ND-4.0": "https://creativecommons.org/licenses/by-nd/4.0/",
    "CC-BY-NC-SA-4.0": "https://creativecommons.org/licenses/by-nc-sa/4.0/",
    "CC-BY-NC-ND-4.0": "https://creativecommons.org/licenses/by-nc-nd/4.0/",
    "ALL-RIGHTS-RESERVED": "Permission required from rights holder",
  };

  const modNote = createAdaptation ? " (adapted from original)" : "";
  const srcPart = sourceUrl ? ` (${sourceUrl})` : "";
  const taslCredit = sourceLicense === "ALL-RIGHTS-RESERVED"
    ? `Permission required for "${title}" by ${author}${srcPart} before publication.`
    : `"${title}" by ${author}${srcPart}${modNote} — licensed under ${sourceLicense} (${licenseUrlMap[sourceLicense]}).`;

  return {
    ok: true,
    mode: "cc_license",
    title,
    author,
    sourceUrl,
    sourceLicense,
    targetLicense,
    commercialUse,
    createAdaptation,
    verdict,
    conflicts,
    obligations,
    citations: [...new Set(citations)],
    taslCredit,
    disclaimer: "Deterministic Creative Commons 4.0 rule check — not formal legal advice.",
  };
}

/**
 * Deterministic 17 U.S.C. § 107 Four-Factor Fair Use Risk Screener.
 */
export function evaluateFairUse(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const title = String(input.title || "Untitled Work").trim() || "Untitled Work";
  const purpose = String(input.purpose || "").trim();
  const originalNature = String(input.originalNature || "").trim();
  const amountUsed = String(input.amountUsed || "").trim();
  const marketEffect = String(input.marketEffect || "").trim();

  if (!FAIR_USE_ENUMS.purpose.includes(purpose)) {
    return { ok: false, field: "purpose", reason: `Choose a valid purpose: ${FAIR_USE_ENUMS.purpose.join(", ")}.` };
  }
  if (!FAIR_USE_ENUMS.originalNature.includes(originalNature)) {
    return { ok: false, field: "originalNature", reason: `Choose a valid originalNature: ${FAIR_USE_ENUMS.originalNature.join(", ")}.` };
  }
  if (!FAIR_USE_ENUMS.amountUsed.includes(amountUsed)) {
    return { ok: false, field: "amountUsed", reason: `Choose a valid amountUsed: ${FAIR_USE_ENUMS.amountUsed.join(", ")}.` };
  }
  if (!FAIR_USE_ENUMS.marketEffect.includes(marketEffect)) {
    return { ok: false, field: "marketEffect", reason: `Choose a valid marketEffect: ${FAIR_USE_ENUMS.marketEffect.join(", ")}.` };
  }

  const f1Map = {
    commentary_criticism_parody: { score: 2, leaning: "FAVORS_FAIR_USE", note: "Core transformative purpose enumerated in § 107 (Campbell v. Acuff-Rose, 510 U.S. 569)." },
    nonprofit_education_research: { score: 2, leaning: "FAVORS_FAIR_USE", note: "Nonprofit educational or scholarly use explicitly favored under § 107(1)." },
    news_reporting: { score: 1, leaning: "FAVORS_FAIR_USE", note: "News reporting generally favors fair use when proportionate to the story." },
    commercial_transformative: { score: 1, leaning: "NEUTRAL", note: "Commercial character weighs against fair use unless new purpose/meaning is strongly distinct (Warhol v. Goldsmith, 2023)." },
    commercial_entertainment_repackaging: { score: -2, leaning: "WEIGHS_AGAINST", note: "Commercial repackaging with the same expressive purpose weighs heavily against fair use (Warhol v. Goldsmith, 2023)." },
  };
  const f2Map = {
    published_factual: { score: 1, leaning: "FAVORS_FAIR_USE", note: "Published factual or scientific works enjoy thinner copyright protection." },
    published_creative: { score: -1, leaning: "WEIGHS_AGAINST", note: "Highly creative works (music, fiction, film, art) sit near the core of copyright." },
    unpublished_factual: { score: -1, leaning: "WEIGHS_AGAINST", note: "Unpublished status weighs against fair use (Harper & Row v. Nation, 471 U.S. 539)." },
    unpublished_creative: { score: -2, leaning: "WEIGHS_AGAINST", note: "Unpublished creative works carry the strongest presumption against unauthorized first publication." },
  };
  const f3Map = {
    minimal_excerpt: { score: 2, leaning: "FAVORS_FAIR_USE", note: "Using only the minimum snippet necessary for commentary or verification supports fair use." },
    moderate_portion: { score: 0, leaning: "NEUTRAL", note: "Moderate excerpts must be tightly justified by the transformative purpose." },
    heart_of_work: { score: -2, leaning: "WEIGHS_AGAINST", note: "Copying the qualitative 'heart of the work' weighs sharply against fair use (Harper & Row)." },
    entire_work: { score: -2, leaning: "WEIGHS_AGAINST", note: "Copying an entire work rarely qualifies unless strictly necessary (e.g., thumbnail indexing)." },
  };
  const f4Map = {
    no_substitution: { score: 2, leaning: "FAVORS_FAIR_USE", note: "No substitution for the original or its derivative licensing market." },
    indirect_overlap: { score: 0, leaning: "NEUTRAL", note: "Some audience overlap exists; document why your release does not replace buying or licensing the original." },
    direct_licensing_market: { score: -2, leaning: "WEIGHS_AGAINST", note: "An active licensing market exists for this exact use (e.g., stock photos, music sync)." },
    direct_substitute: { score: -3, leaning: "WEIGHS_AGAINST", note: "Direct market substitution is typically fatal to a fair-use defense." },
  };

  const factors = [
    { factor: "1. Purpose & Character (§ 107(1))", ...f1Map[purpose] },
    { factor: "2. Nature of Original Work (§ 107(2))", ...f2Map[originalNature] },
    { factor: "3. Amount & Substantiality (§ 107(3))", ...f3Map[amountUsed] },
    { factor: "4. Market Effect (§ 107(4))", ...f4Map[marketEffect] },
  ];
  const totalScore = factors.reduce((sum, f) => sum + f.score, 0);

  let verdict = "MODERATE_REVIEW_RECOMMENDED";
  let guidance = "Mixed four-factor balance: tighten excerpt length, strengthen transformative commentary, or request a license before commercial distribution.";
  if (totalScore >= 3 && f4Map[marketEffect].score >= 0 && f1Map[purpose].score >= 1) {
    verdict = "LOW_RISK_TRANSFORMATIVE";
    guidance = "Strong four-factor alignment for U.S. fair use. Retain attribution and keep clips strictly limited to what commentary requires.";
  } else if (totalScore <= -1 || f4Map[marketEffect].score <= -2) {
    verdict = "HIGH_RISK_LICENSE_REQUIRED";
    guidance = "High infringement risk under 17 U.S.C. § 107. Obtain written permission/license or replace with a public-domain or CC-compatible asset.";
  }

  return {
    ok: true,
    mode: "fair_use",
    title,
    evaluatedOn: Clock.today().iso,
    verdict,
    score: totalScore,
    factors,
    citation: "17 U.S.C. § 107 (Four-Factor Fair Use Balancing Test)",
    guidance,
    disclaimer: "Fair use is a U.S. case-by-case legal defense — this structured checklist does not guarantee legal immunity or replace counsel.",
  };
}

/**
 * Release Clearance Dossier store with optimistic version counter and SHA-256 sealing.
 */
export class ClearMarkStore {
  constructor() {
    this.items = [];
    this.version = 0;
    this.nextSeq = 1;
    this.certificates = [];
  }

  overallStatus() {
    if (this.items.length === 0) {
      return "EMPTY";
    }
    const blocking = new Set(["PROTECTED", "CONFLICT_DO_NOT_PUBLISH", "HIGH_RISK_LICENSE_REQUIRED"]);
    const caution = new Set(["BORDERLINE_VERIFY", "MODERATE_REVIEW_RECOMMENDED"]);
    if (this.items.some((it) => blocking.has(it.verdict))) {
      return "BLOCKED_BY_CONFLICT";
    }
    if (this.items.some((it) => caution.has(it.verdict))) {
      return "REVIEW_BEFORE_RELEASE";
    }
    if (this.items.some((it) => it.verdict === "ATTRIBUTION_REQUIRED")) {
      return "CLEAR_WITH_ATTRIBUTION";
    }
    return "CLEAR_TO_SHIP";
  }

  addEvaluatedItem(result, note = "") {
    if (!result || !result.ok) {
      return { ok: false, reason: result?.reason || "Invalid asset evaluation.", field: result?.field || "title" };
    }
    const cleanNote = String(note || "").trim().slice(0, 200);
    const id = `asset-${this.nextSeq++}`;
    const entry = {
      id,
      mode: result.mode,
      title: result.title,
      verdict: result.verdict,
      citation: result.citation || (result.citations ? result.citations.join("; ") : ""),
      detail: result.mode === "public_domain"
        ? `${result.jurisdiction} · PD Date: ${result.publicDomainDate}`
        : result.mode === "cc_license"
          ? `${result.sourceLicense} → ${result.targetLicense} (${result.commercialUse ? "Commercial" : "Non-Commercial"}${result.createAdaptation ? ", Adapted" : ", Verbatim"})`
          : `17 U.S.C. § 107 score ${result.score >= 0 ? "+" : ""}${result.score}`,
      credit: result.taslCredit || result.attributionRecommended || "",
      note: cleanNote,
      evaluation: result,
    };
    this.items.push(entry);
    this.version += 1;
    return {
      ok: true,
      item: entry,
      version: this.version,
      overallStatus: this.overallStatus(),
      itemCount: this.items.length,
    };
  }

  removeItem(id) {
    const cleanId = String(id || "").trim();
    const idx = this.items.findIndex((it) => it.id === cleanId);
    if (idx === -1) {
      return { ok: false, field: "id", reason: `No dossier item with id "${cleanId}".` };
    }
    const [removed] = this.items.splice(idx, 1);
    this.version += 1;
    return {
      ok: true,
      removedId: removed.id,
      version: this.version,
      overallStatus: this.overallStatus(),
      itemCount: this.items.length,
    };
  }

  clearDossier() {
    if (this.items.length === 0) {
      return { ok: true, version: this.version, overallStatus: "EMPTY", itemCount: 0 };
    }
    this.items = [];
    this.version += 1;
    return { ok: true, version: this.version, overallStatus: "EMPTY", itemCount: 0 };
  }

  checkSeal(raw) {
    const args = raw && typeof raw === "object" ? raw : {};
    const releaseTitle = String(args.releaseTitle || "").trim();
    const creatorName = String(args.creatorName || "").trim();
    const expectedVersion = args.expectedVersion;

    if (this.items.length === 0) {
      return { ok: false, field: "dossier", reason: "Your Release Clearance Dossier is empty. Add at least one evaluated asset before sealing a certificate." };
    }
    if (!releaseTitle || releaseTitle.length < 2) {
      return { ok: false, field: "releaseTitle", reason: "Enter a release or project title (at least 2 characters)." };
    }
    if (releaseTitle.length > 100) {
      return { ok: false, field: "releaseTitle", reason: "Release title must be 100 characters or fewer." };
    }
    if (!creatorName || creatorName.length < 2) {
      return { ok: false, field: "creatorName", reason: "Enter the creator or publisher name (at least 2 characters)." };
    }
    if (creatorName.length > 80) {
      return { ok: false, field: "creatorName", reason: "Creator or publisher name must be 80 characters or fewer." };
    }
    if (!Number.isInteger(expectedVersion) || expectedVersion !== this.version) {
      return {
        ok: false,
        field: "expectedVersion",
        reason: `The dossier changed since it was last read (expected version ${this.version}, got ${expectedVersion}). Read the dossier again and confirm the current list.`,
      };
    }

    const blockingItems = this.items.filter((it) =>
      ["PROTECTED", "CONFLICT_DO_NOT_PUBLISH", "HIGH_RISK_LICENSE_REQUIRED"].includes(it.verdict)
    );
    const credits = this.items.map((it) => it.credit).filter(Boolean);
    return {
      ok: true,
      releaseTitle,
      creatorName,
      expectedVersion,
      overallStatus: this.overallStatus(),
      itemCount: this.items.length,
      blockingCount: blockingItems.length,
      itemsSummary: this.items.map((it) => `${it.title} [${it.verdict}]`).join("; "),
      credits,
    };
  }

  sealDossier(raw) {
    const check = this.checkSeal(raw);
    if (!check.ok) {
      return check;
    }
    const today = Clock.today();
    const canonicalPayload = JSON.stringify({
      schema: "clearmark-clearance-certificate/v1",
      issuedDate: today.iso,
      releaseTitle: check.releaseTitle,
      creatorName: check.creatorName,
      dossierVersion: this.version,
      overallStatus: check.overallStatus,
      assets: this.items.map((it) => ({
        id: it.id,
        title: it.title,
        mode: it.mode,
        verdict: it.verdict,
        citation: it.citation,
        detail: it.detail,
        credit: it.credit,
      })),
    });
    const sha256 = sha256Hex(canonicalPayload);
    const sealCode = `CM-${sha256.slice(0, 4).toUpperCase()}-${sha256.slice(4, 8).toUpperCase()}`;
    const certificate = {
      sealCode,
      sha256,
      issuedDate: today.iso,
      releaseTitle: check.releaseTitle,
      creatorName: check.creatorName,
      overallStatus: check.overallStatus,
      itemCount: check.itemCount,
      blockingCount: check.blockingCount,
      assets: this.items.map((it) => ({
        id: it.id,
        title: it.title,
        verdict: it.verdict,
        citation: it.citation,
        detail: it.detail,
        credit: it.credit,
      })),
      creditBlock: check.credits.length
        ? check.credits.map((line, i) => `${i + 1}. ${line}`).join("\n")
        : "No mandatory license attribution strings required for this release.",
      canonicalPayload,
    };
    this.certificates.unshift(certificate);
    this.version += 1;
    return {
      ok: true,
      certificate,
      version: this.version,
    };
  }

  publicState() {
    const today = Clock.today();
    return {
      today: today.iso,
      todayLabel: today.weekday,
      version: this.version,
      overallStatus: this.overallStatus(),
      dossierCount: this.items.length,
      dossier: this.items.map((it) => ({
        id: it.id,
        mode: it.mode,
        title: it.title,
        verdict: it.verdict,
        citation: it.citation,
        detail: it.detail,
        credit: it.credit,
        note: it.note,
      })),
      latestCertificate: this.certificates[0]
        ? {
            sealCode: this.certificates[0].sealCode,
            sha256: this.certificates[0].sha256,
            issuedDate: this.certificates[0].issuedDate,
            releaseTitle: this.certificates[0].releaseTitle,
            overallStatus: this.certificates[0].overallStatus,
            itemCount: this.certificates[0].itemCount,
            blockingCount: this.certificates[0].blockingCount,
          }
        : null,
      jurisdictions: JURISDICTIONS,
      workTypes: WORK_TYPES,
      sourceLicenses: SOURCE_LICENSES.map((l) => ({ id: l.id, name: l.name })),
      targetLicenses: TARGET_LICENSES,
      referenceWorks: REFERENCE_WORKS.map((w) => ({
        id: w.id,
        title: w.title,
        mode: w.mode,
        summary: w.summary,
      })),
    };
  }
}
