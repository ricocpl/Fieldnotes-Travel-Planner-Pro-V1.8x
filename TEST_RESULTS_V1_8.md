# V1.8 QA — actual results and limitations

Baseline: extracted actual V1.7 iPad ZIP, targeted edits. `node --check app.js` passed. Chromium 144.0.7559.96 using Playwright touch viewport emulation. Navigation to localhost was explicitly blocked (`ERR_BLOCKED_BY_ADMINISTRATOR`); the application was loaded with set_content, local scripts and CSS; an in-memory binary/state storage substitute replaced IndexedDB methods. No production test hooks are shipped. No live user data was accessed. The PDF fixture was a synthetic two-page document. Final scripted smoke/regression run reported no page-level JavaScript errors.

| Check | Actual result |
|---|---|
| Landscape 1180x820 | Settings 302.6x682 px; preview 861.4x597.6 px; settings ~26% of workspace width |
| V1.7 baseline same viewport | Preview 1068x370 px; V1.8 preview height ~61.5% higher (area ~30.3% larger); equivalent viewport, example trip fixture |
| Portrait 820x1180 | Preview 804x957.6 px, settings hidden until opened; drawer close verified |
| 11-day scope, preview zoom, next page, scrolling mode | 3 pages, preview zoom preserved page count; next page and scroll layout tested |
| Multi-file upload | Two same-name PDFs saved independently using substitute storage |
| Link / unlink / relink | Correct ownership and unchanged number of stored binary records |
| Delete activity, retain PDFs | Activity removed; PDF became independent and original file record preserved |
| Duplicate trip | Both independent PDFs copied as new records in duplicate; four total |
| Full ZIP, independent inspection | Format 3 / schema 5; two ownership types; actual ZIP reopened by JSZip and independently by Python zipfile, CRC and original bytes matched |
| Clean substitute restore | Cleared simulated store and used actual restore UI; both PDF records and relationships restored |
| Original PDF download | Exact bytes matched original test file |
| Older backup compatibility | Actual V1.7 source created format 2 ZIP; V1.8 decoder loaded schema 5, preserved old-event ownership and binary |
| PDF.js supplied modern build | Rendering failed due missing JS APIs; native fallback selected; not shipped/enabled |
| Native viewer action | Fallback displayed; original download verified. Native rendering pixels and multipage behaviour NOT verified |

Not executed or incomplete: actual IndexedDB transactions/quota failures, persistence across true page reload, actual iPad Safari/Apple Pencil/Stage Manager, live map services, native PDF display and sharing, actual iPad printing/Save PDF, full PNG/print regression on every range, 15-day overlapping export and large PDF stress tests, V1.2–V1.6 individual archived fixtures (decoder support retained but not individually rerun), all unrelated calendar and map workflows. Preview output uses the unchanged V1.7 SVG layout; no claim of fully tested production/device reliability. Continuous export preview scroll mode was checked structurally; detailed scroll/anchor edge cases untested. Before/after document toolbar layout inspected from source and screenshot; V1.7 document-toolbar height was not independently measured. No real-device validation claim.
