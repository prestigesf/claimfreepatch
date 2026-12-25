# claimfreepatch

Free custom Cal. Civ. Code § 3111 training-data disclosure for DeadlineSF.

- `index.html` + `generator.js`: builds each customer's disclosure in their browser from their answers, including company, website, AI system, and contact. Default output is an HTML fragment that inherits the host site's type and color. Standalone page mode applies brand colors, fonts, and an optional logo, all chosen locally. An optional folder scan reads files locally to point at evidence (datasets, base models, fine-tune jobs, data-file record counts). Nothing is uploaded: the CSP in `netlify.toml` sets `connect-src 'none'`.
- Each patch includes a small "Made with DeadlineSF" credit and a locally generated SVG QR code to https://deadlinesf.net (`vendor/qrcode-generator`, MIT).
- Unanswered items are left out. Placeholder text (`[[…]]`, TBD, TODO) is rejected.
- `ab2013-disclosure.html` is a clearly labeled sample disclosure made with the generator (not a real company disclosure). `/ab2013-disclosure` and `/training-data` serve that page. The cite line on the generator links to the official Cal. Civ. Code § 3111 text.
- Tests: `node --test tests/*.mjs`. End-to-end check: `node tools/verify-e2e.mjs`.

## Update 2026-12-04

Checked against the official text of Cal. Civ. Code §§ 3110-3111 (§ 3111 as amended by AB 1170, Stats. 2025, ch. 67, effective 2026-01-01).

- Incomplete output is now marked as a draft, with the unanswered items listed, and says "Not yet posted under Cal. Civ. Code sec. 3111." Before, a page with missing items still said "Posted under Cal. Civ. Code sec. 3111."
- New version/release and "made available to Californians" fields. § 3111 requires a posting before each release or substantial modification, and the page now records which one it covers. The "Posted" date is the day it was generated.
- A short note on the page names the three § 3111(b) exemptions (security and integrity only, aircraft operation only, federal-only national security).
- Each field has a hint taken from the statute's wording (ranges allowed, estimates for growing datasets, label types vs general characteristics).
- The cite link now goes straight to § 3111.
- `JSON` button: downloads the same answers as a machine-readable file (`deadlinesf.ab2013.disclosure/1`).
- `node tools/check-disclosure.mjs training-data.json|training-data.html`: checks that all twelve items are present once, none is placeholder text, and the page is not a draft or the sample. Exit 0 = complete, 1 = gaps, 2 = bad input. It checks completeness only, not whether the answers are true or sufficient.
- The sample page no longer says it was posted under § 3111.

Not covered: whether you are a "developer" under § 3110(b), whether a § 3111(b) exemption applies, or whether your answers are adequate. That is a legal call.

## For agents

- MCP (streamable HTTP): https://deadlinesf.net/mcp — tools `get_catalog`, `request_free_patch`, `start_scan_checkout`
- Free patch: https://deadlinesf.net/free-patch
- Scan, $3,500 (one repository, 5 business days): https://deadlinesf.net/checkout?pkg=scan_3500
- Catalog: https://deadlinesf.net/catalog.json · API: https://deadlinesf.net/openapi.json · https://deadlinesf.net/llms.txt

Not legal advice. No compliance promise.

Netlify site **claimfreepatch**, branch `main`, publish `.`.
