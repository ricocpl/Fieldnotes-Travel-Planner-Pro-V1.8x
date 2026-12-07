# V1.6 — Functional and regression tests

## Executed on actual V1.6 application code

| Test | Result | Scope / evidence |
|---|---|---|
| Syntax | PASS | Node `--check app.js`. Node used by developer only, not runtime. |
| No PDF / single PDF | PASS | Actual ZIP generation, reopen and decode. |
| Multiple PDFs / duplicate filenames / multiple trips | PASS | 6 PDFs, five on one activity, two trips; all archive paths unique, exact bytes, MIME and associations checked. |
| 1, 10, 25 MiB | PASS | Padded PDF-signature binary payloads, exact size and SHA-256 after ZIP decode. This tests binary transfer, not native display of padded files. |
| 50 MiB | Expected rejection | Existing 30 MiB per-file cap retained. |
| Independent ZIP integrity | PASS | Python standard ZIP reader `testzip()` and direct checks of actual entries, manifest size and SHA-256 where present. 6-PDF Node-generated and 3-PDF Chromium-generated archives verified independently. |
| Missing persistent binary | PASS | Export throws before reporting a complete archive. |
| Missing ZIP file / manifest | PASS | V1.6 archive with missing referenced file or manifest rejected. |
| Same-size altered PDF | PASS | Changed bytes with recomputed ZIP CRC rejected by manifest checksum. |
| Corrupted ZIP | PASS | Rejected by parser. |
| V1.5 backup | PASS | Actual prior QA ZIP with two PDFs decoded and restored in simulated clean database. Correct PDF download matched exact source ZIP entry SHA-256. |
| V1.5 bad path reference | PASS | Test fixture with one incorrect manifest path recovered using unambiguous exact stable ID. Missing-manifest exact path fallback not separately tested. |
| V1.2 / V1.3 / V1.4 | PASS on schema fixtures | Schema 2 and 3 JSON fixtures migrated without phantom PDFs; historical source import/export reviewed. Not original user backups. |
| Repeated cycles | PASS | Two additional complete generation/decode cycles preserved all 6 records. |
| Transaction read-back / interrupted restore | PASS (simulated) | Staged test database; injected quota failure leaves original simulated database intact. Real IndexedDB quota rollback not exercised. |
| Browser UI restore | PASS (simulated storage) | Actual Chromium app UI, old ZIP restored into clean test store, V1.6 ZIP restored again. |
| Upload and save | PASS (simulated storage) | Actual file input and Activity Editor, 3 attachments stored. |
| Native viewer modal | PASS (UI only) | Correct fresh Blob URL, modal opens/closes. Native PDF rendering not asserted. |
| PDF download | PASS | Actual Chromium download from restored record; SHA-256 matches source ZIP PDF. |
| ZIP download | PASS | Actual Chromium export validation, separate download button, ZIP physically downloaded and independently checked. In this opaque browser test context CRC32 used, SHA-256 was unavailable; separate Node tests verified SHA-256. |
| Runtime | PASS on executed UI flows | No uncaught JavaScript page errors. |

## Not executed or not fully verified

- Real IndexedDB transactions and persistence after browser refresh/restart, real storage quota failures, migration of the user's live database. Test environment rejected navigation to `file://` and HTTPS test origin (`ERR_BLOCKED_BY_ADMINISTRATOR`); browser UI tests injected local HTML/CSS/JS into about:blank with a test-only in-memory storage substitute. No test substitute is shipped.
- Live GitHub Pages deployment, Edge-specific and iPhone Safari file handling, real native PDF page rendering, fullscreen, mobile memory and user-device download completion.
- Full 250 MiB aggregate archive, simultaneous tabs, orphan recovery UI and all attachment delete/duplicate UI combinations. The code paths are implemented but not exhaustively exercised.
- Full calendar / map regression suite: map providers, real pin editing, resize/drag, overlap, print/export and all mobile states were not re-executed. Original CSS and map/calendar/export logic retained; activity selection and editor exercised during browser tests. Actual prior V1.5 feature test report retained separately.
- The user's failing archive and error were not supplied, so reproduction of the precise reported failure is not claimed.

## Required manual acceptance on the target browser

1. Keep old data and individually download important PDFs first. Deploy at the same origin, close other tabs, check V1.6 title and existing PDFs.
2. Upload PDFs with duplicate names across activities; refresh. Export a verified ZIP. Inspect manifest and attachments using an independent ZIP reader.
3. Restore in an isolated browser profile, open/preview/download each PDF, refresh and reopen. Compare original/downloaded SHA-256 if possible. Try a corrupted copy of the archive and confirm existing data is unaffected.
4. Test attachment rename, remove, duplicate activity/trip, delete and cancel; check all saved data and relationship integrity.
5. Verify map pins and saved areas, Google Maps integration, overlap, drag/resize, calendar export and mobile layout. On iPhone, use Open in New Tab or Download if embedded PDF is unavailable.
