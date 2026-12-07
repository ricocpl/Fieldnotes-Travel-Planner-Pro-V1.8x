# V1.7 QA results — 2026-12-07

## Test method
Chromium headless with touch-enabled 820×1180 and 1180×820 viewports, actual V1.6 and V1.7 HTML/CSS/JS loaded into a test page. No user data was used. Navigation to the isolated HTTPS test origin failed with ERR_BLOCKED_BY_ADMINISTRATOR; storage/PDF retrieval used in-memory substitutes, external maps were not loaded. JavaScript syntax checked with `node --check` during development only. The runtime needs no Node.js. PDF.js release assets could not be downloaded (DNS failure; release binary inaccessible to retrieval tools).

## Executed and observed
- V1.6 header-to-grid 290.625px; V1.7 105px, at 820×1180. Approximately 64% reduction. V1.7 calendar viewport 1020px high with test fixture and no details drawer. Landscape split and portrait layout rendered.
- Calendar fit screen: seven columns and all 24 hours displayed in portrait fixture; zoom 100→90% adjusted hour-row height. Independent scale conversion tested programmatically at 50/100/150% (24/48/72px per hour): resizing a 10:00–11:00 event by one displayed hour returned 12:00 end at all three scales. This is calculation-level testing, not a full pointer drag regression.
- Whole-trip overview contained 14 and 30 date cards in separate fixtures; selecting a date returned to Day. Time range exclusion indicators present for early/overnight fixtures. Focus entered from Split and restored Split on exit.
- Activity creation dialog opened; Go to Activity selected correct day and showed detail drawer. Landscape/portrait resizing exercised.
- Documents: three registered attachments listed; same original filenames remained separately addressable. Search and favourite filter narrowed to one row, next-document selected correct filename, switching trip showed zero docs in other trip. Fullscreen hid header/library and Back restored them. Fallback iframe opened and status message was truthful; actual PDF page rendering not verified. Download from mock binary store matched original test PDF bytes exactly.
- Actual JSZip backup core generated a V1.7 format-2 archive with three PDF records sharing an original filename. Core reopened archive and checked manifest, file sizes and CRC; separate decode yielded all three original byte arrays with exact equality. Test used actual original binary from isolated V1.6 fixture. No live IndexedDB transaction was executed. SHA-256 depends on secure context availability; byte equality was explicitly tested. No uncaught page errors during both suites.

## Not verified / not complete
- Physical iPad Safari, Apple Pencil, genuine pinch interaction, real pointer drag and resize at all scales, actual IndexedDB persistence/transaction rollback across refresh, live external maps, every older version restore and full regression of exports.
- Native PDF content display (test environment blocks navigation), PDF.js actual worker/page rendering (assets missing), full offline startup. PDF.js continuous multi-page scrolling, PDF pinch, search, saved per-document reading position and resizable library divider not implemented.
- All other acceptance criteria are not assumed passed. Verify on HTTPS deployment before relying on this build during travel. Original V1.6 code and backup should be retained.
