# ClearMark Desk — Open Copyright, Public Domain & Creative Commons Clearance Desk

**ClearMark Desk** is a zero-server, browser-native **Open Agentic Website** (Worldwide Agentic Web MVP Profile 0.3) that helps creators, publishers, educators, indie game developers, and other AI agents clear historical media and Creative Commons assets before publication.

- **Live Open Agentic Website:** `https://houzhongyu.github.io/clearmark-desk/`
- **Published Network URL:** `https://houzhongyu.github.io/clearmark-desk/clearmark_desk`
- **Agent Manifest:** `https://houzhongyu.github.io/clearmark-desk/agent-manifest.json`
- **Resolved Network Graph:** `https://houzhongyu.github.io/clearmark-desk/clearmark_desk.network.json`

## Why ClearMark Desk?

Creators routinely mix archival photos, vintage sound recordings, Creative Commons illustrations, documentary clips, and open-source software libraries in a single release. Asking a general LLM "is this 1925 recording public domain?" or "can I mix CC BY-SA 4.0 into a commercial game?" invites costly legal hallucinations.

ClearMark Desk separates **deterministic legal code** from **conversational orchestration**:

1. **Code decides statutory rules; agents gather facts and explain citations.**
   - **Public Domain Term Calculator (6 Jurisdictions + Berne Art. 7(8)):** Deterministic duration logic for **US** (17 U.S.C. §§ 105, 302–305, and § 1401 CLASSICS Act sound recording tiers), **EU** (Directives 2006/116/EC & 2011/77/EU), **UK** (CDPA 1988), **China** (PRC Copyright Law Art. 23 Life + 50 / corporate 50), **Japan** (Arts. 51–54 including 2018 non-revival for deaths ≤ 1967), and **Canada** (§ 6 including 2022 CUSMA non-revival for deaths ≤ 1971), plus optional Berne Convention Art. 7(8) Rule of the Shorter Term.
   - **Creative Commons 4.0 & Open Media Compatibility Matrix (9 × 7):** Detects NonCommercial (NC), NoDerivatives (ND), and ShareAlike (SA) conflicts—including the official **CC BY-SA 4.0 → GPL-3.0** one-way compatibility declaration—and generates ready-to-paste **TASL** (Title, Author, Source, License) attribution credits.
   - **17 U.S.C. § 107 Four-Factor Fair Use Screener:** Structured risk matrix grounded in statutory factors and landmark precedent (*Campbell v. Acuff-Rose*, *Harper & Row v. Nation*, *Warhol v. Goldsmith*).
   - **Works immediately with zero AI key** directly in the workbench, and pairs seamlessly with the embedded Neuro SAN browser assistant (BYOK via Mozilla Otari, OpenRouter, OpenAI, Anthropic, Gemini, etc.).

2. **Two-Agent Least-Privilege Architecture + Private Context (`sly_data`):**
   - `clearmark_assistant` (front agent): Handles statutory reads, dossier queueing (`website_add_asset_to_dossier`), CRUSE UI components, and partner delegation.
   - `clearmark_registrar` (specialist agent): Exclusively owns the irreversible `website_seal_clearance_dossier` action, verifying optimistic `expectedVersion`, opening a custom human-readable confirmation dialog before sealing, computing an auditable **SHA-256 Clearance & Attribution Certificate**, and storing `clearance_seal_code` privately in `sly_data` (`to_downstream: false`).

3. **Two-Way Cross-Origin Federation on the Open Agentic Web:**
   - **Callable by every site on the web:** `bridge/action-bridge.html` + `bridge/bridge-actions.js` exposes 4 public read-only clearance tools (`get_desk_state`, `check_public_domain`, `check_cc_compatibility`, `audit_fair_use`) with `callerOrigins: ["*"]`—zero visitor dossier data ever leaves the tab.
   - **Calls a live cross-origin partner:** When a release combines creative media with open-source software dependencies (e.g., AGPL-3.0 + MIT), ClearMark Desk delegates SPDX/CVE checks to **LicenseLedger** (`https://kevin9327.github.io/license-ledger/license_ledger`) strictly behind a closed `peer_policy` and explicit visitor Consent Card.

## Linked Site

- **Partner Network URL:** `https://kevin9327.github.io/license-ledger/license_ledger`
- **Consent Card:** Before any request is sent to `kevin9327.github.io`, the runtime displays a consent card showing the destination host and the first 140 characters of the request. Choosing **Always allow** skips the card for that host until the page is reloaded.
- **Privacy Boundary:** `clearmark_assistant` is instructed never to include unpublished project titles, creator names, emails, or personal details in partner requests, and `allow.to_downstream.sly_data` is `false`. Visitors review every request text on the card before allowing contact.
- **Execution:** LicenseLedger's network runs inside the visitor's browser on the visitor's chosen LLM router and key, using only the read-only actions LicenseLedger's bridge shares. A partner call consumes more tokens than the card's request-only estimate.

## Privacy & BYOK Notice

When you use the embedded assistant chat, your messages and the page data the assistant reads are sent directly from your browser to the LLM provider you configure in **AI model settings**. ClearMark Desk has no backend server and never collects your API key. If you test locally on `127.0.0.1` or `localhost`, delete your saved setup under **Advanced settings** and close the tab when finished.

## Project Files

- `index.html`, `styles.css`, `favicon.svg` — ClearMark Desk workbench, Verified Case Archive, Release Dossier, and `#assistant` mount.
- `js/clearance-engine.js` — DOM-free deterministic copyright, CC 4.0, fair-use, and SHA-256 certificate engine.
- `script.js` — Page controller (`App.page`) shared by manual forms and agent actions.
- `site.js` — Runtime boot, custom irreversible confirmation dialog, and accessible consent-card focus manager.
- `site-actions.js` — 6 `local-only` page actions wrapped as `website_*` tools.
- `clearmark_desk.hocon` → `clearmark_desk.network.json` — Declarative Neuro SAN multi-agent graph.
- `agent-manifest.json`, `links.json`, `agent-mcp.json`, `.well-known/` — Open Agentic Web MVP 0.3 discovery and policy bundle.
- `bridge/action-bridge.html`, `bridge/agent-manifest.json`, `bridge/bridge-actions.js` — Public read-only cross-origin action bridge.
- `runtime/` — Official Cognizant `agentify-website` browser runtime (copied unchanged).
- `tests/agentified.test.mjs` — Automated Node 22+ statutory, runtime, dialog, and privacy test suite.

## Run & Verify Locally

Requires Node.js 22+.

```bash
# 1. Run full automated unit & runtime integration tests
node --test "tests/*.test.mjs"

# 2. Serve with CORS headers (using agentic-web's serve_site.mjs)
node ../_official_kit/skills/agentify-website/scripts/serve_site.mjs . --port 8080

# 3. Run the official Open Agentic Web Stage 1 conformance checker
node ../_official_kit/conformance/check_site.mjs http://127.0.0.1:8080/ --local-site --scripted-only
```

## License

MIT License. See [LICENSE](LICENSE). Notice: ClearMark Desk provides deterministic statutory and license checks for informational workflows and is not legal counsel.
