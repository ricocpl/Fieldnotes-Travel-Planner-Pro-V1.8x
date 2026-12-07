# V1.6 iPad Web Edition — QA

Baseline: actual V1.6 release ZIP. Browser-only runtime unchanged. Changes limited to iPad-specific stylesheet, responsive workspace/navigation, pointer handling, presentation of activity/PDF details, home-screen metadata/icons. The IndexedDB setup/load block and backup implementation block from attachmentLabel through wire are byte-for-byte identical to V1.6. No data schema or backup format migration.

## Executed
- `node --check app.js`: PASS (development syntax check only; no Node runtime needed).
- Chromium touch-enabled emulation, 1180×820 and 820×1180: landscape split, portrait itinerary, panel switches, add activity, tap preview, explicit Edit, split inline details and theme toggle: PASS.
- Real PDF fixture from previous release test: original V1.6 createFullZip and decodeBackup generated and validated a real ZIP; decoded PDF bytes identical to input: PASS. PDF modal opened and closed: PASS. This is archive-level testing, not IndexedDB restore.
- No uncaught JS errors during tested flows: PASS.
- Visual review of Chromium screenshots: PASS for tested landscape detail/editor layouts.

## Not verified / limitations
Environment denied navigation to localhost (ERR_BLOCKED_BY_ADMINISTRATOR). Therefore tests ran with inline HTML/CSS/JS on about:blank and a test-only memory localStorage shim. Real browser IndexedDB attachment upload, restore transaction and refresh persistence were not verified. Actual iPadOS Safari, Apple Pencil drag/resize, native full multi-page PDF rendering, Files download/share sheet, live maps, Google API key, home-screen launch and full existing V1.6 regression not verified. No test shim or QA hook is shipped. No offline launch guarantee. Use a copied backup and test on your iPad before relying on this version for travel.
