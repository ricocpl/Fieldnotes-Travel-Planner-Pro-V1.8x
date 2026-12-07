# Fieldnotes Travel Planner Pro — V1.5 Changelog

**Base:** actual V1.4 application source (not a reconstruction).  
**App Version:** `1.5.0`  
**Schema Version:** `4` (previous `3`)  
**IndexedDB Version:** `2` (previous `1`)

## Added

- Robust daily overlap detection and deterministic horizontal-lane layout for overlapping activities.
- Adaptive `+N more` fallback with complete accessible activity list in narrow columns.
- `Map | Activity Details` contextual tabs in the existing right-hand Map panel.
- Single-click Activity Details preview and double-click Edit Activity behaviour.
- Responsive temporary Activity Details drawer when Map is hidden or on mobile.
- Multiple PDF attachment upload, validation, metadata, renaming, removal and download.
- Large browser-native PDF Preview modal with New Tab, Download, Fullscreen and Close actions.
- `pdfAttachments` IndexedDB Blob store, separate from event metadata.
- Full ZIP backup/restore containing actual PDF binaries, a manifest and versioned data JSON.
- Bundled JSZip library for offline ZIP packaging (no local server needed).
- Dense overlap register appended to timetable exports where necessary.

## Updated

- Improved double-click behaviour in both Select and Move / Resize modes.
- New attachment indicators on relevant timetable activities.
- JSON backup clearly labelled as **excluding PDF binaries**.
- Atomic IndexedDB ZIP restoration for state and PDF binaries.
- PDF Blob content type explicitly set to `application/pdf` to support browser-native viewers after restore.
- Activity duplication and trip duplication copy attachments under new IDs; deleting activities/trips deletes their PDF metadata and binaries.

## Preserved

- Trip management, Places Library, geographic pins, saved map areas, MapLibre/OpenFreeMap, Google Maps Embed and map coordinate integrity.
- Category manager and activity colour override.
- Timetable custom start date and 1–15 visible days.
- Timetable Move / Resize, snapping, selectable activity and Undo/Redo for ordinary changes.
- Timetable PNG/PDF/Print export, ICS export and earlier JSON/ZIP backup compatibility.
- Light/Dark themes, resizable/hideable panels and browser-only deployment.

## Compatibility note

Attachment deletion is a destructive binary operation. An attachment-changing Save or deletion clears the relevant in-memory Undo/Redo history to prevent Undo from resurrecting dangling PDF metadata. Always use Full ZIP Backup for recovery.
