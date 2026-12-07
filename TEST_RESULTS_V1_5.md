# Fieldnotes Travel Planner Pro V1.5 — Test Results

## Actual checks executed

| Area | Result | Evidence / Scope |
|---|---|---|
| JavaScript syntax | PASS | `node --check app.js` |
| HTML/CSS initialization | PASS | Chromium with injected local HTML/CSS/JS and no external map requests |
| Day/Week overlap logic | PASS | Two events at 10:00–12:00 and 10:30–11:30 have separate horizontal bounds |
| Three simultaneous events / narrow layout | PASS | Two visible lanes plus `+1 more`; opening the indicator lists all three events |
| Single-click Details | PASS | Right Activity Details opens, without opening Editor |
| Double-click Select Mode | PASS | Existing Edit Activity dialog opens |
| Double-click Move / Resize Mode | PASS | Existing Edit Activity dialog opens after targeted fix |
| Map hidden → Details drawer | PASS | Temporary details drawer opens while map preference remains hidden |
| PDF staging | PASS (mock storage) | Uploaded two distinct valid PDFs through Activity Editor; both are listed |
| Native viewer modal | PASS (UI / Blob URL) | Preview creates a Blob URL in a large iframe modal; Close works |
| PDF download | PASS (mock storage) | Actual browser download event with correct PDF filename |
| PDF display name editing | PASS (mock storage) | Renamed one PDF and retained second filename |
| Full ZIP backup | PASS (mock storage) | Generated a real ZIP; independent Python ZIP reader found valid `data.json`, manifest and two `%PDF-` PDFs |
| ZIP restore | PASS (mock storage) | Deleted activity, imported ZIP, restored attachment metadata and reopened PDF preview |
| V1.4 JSON backup compatibility | PASS (mock storage) | Imported schema 3 JSON and restored activity without fake PDFs |
| 15-day timetable export preview | PASS (mock storage) | 4 timetable pages plus an Overlapping Activity Register containing all three overlapping records |
| JavaScript runtime errors | PASS on executed flows | No uncaught page errors during the recorded mock-browser tests |

## Important test methodology distinction

The automated browser environment **blocked navigation to both `file://` and `http://localhost`**. Therefore, tests were executed by injecting the actual app HTML, CSS and JavaScript into Chromium `about:blank`. To test PDF persistence and ZIP workflows, a **test-only in-memory IndexedDB substitute** was injected. This substitute is **not included in the shipped application**. These tests confirm application-level logic and genuine ZIP/PDF file contents, but are **not proof of persistence in the browser's real IndexedDB after a refresh**.

## Not fully verified in this environment

- Real IndexedDB database upgrade from V1.4, persistence after restarting the browser and real storage quotas.
- `file://` storage restrictions in the user's Edge/Chrome configuration.
- Live MapLibre/OpenFreeMap map loading, real geographic map-area drag and Google Maps Embed using a valid Google Cloud API key.
- Real iPhone Safari touch, PDF viewer and fullscreen behaviour.
- End-to-end PDF print output or the exact system print dialog across different devices.
- Very large attachment collections and 250 MB ZIP restores.

## Recommended manual acceptance steps

1. Backup V1.4 before migration; import it to V1.5 and confirm map pins, events, categories and colours.
2. Create 3 overlapping activities in Day View and Week View, narrow the panel, and open `+N more`.
3. Test single-click and double-click in Select and Move modes; also try drag/resize after switching modes.
4. Create an activity, attach two PDFs, save, refresh, preview and download both PDFs.
5. Rename and remove a PDF in the Editor, press Save, and verify that only the chosen PDF is removed.
6. Export a Full ZIP and restore it in a clean browser profile. Confirm the PDF files open correctly after the restore.
7. Test iPhone Safari, HTTPS deployment and browser-native PDF fallback; test map provider switching and saved map bounds.
