# Fieldnotes Travel Planner Pro V1.6 — Changelog

**Release:** Critical backup / restore reliability. Baseline: actual V1.5 shipped source.

- Application version 1.6.0; schema remains 4; IndexedDB name `fieldnotes-travel-planner`, version 2 and stores `state`, `pdfAttachments` unchanged. Backup format version 2 introduced independently.
- Full backup: snapshot persistent PDFs, validate file size/signature/relationships, store with unique readable paths, manifest counts/size, CRC32 and SHA-256 where available, STORE compression for PDFs, reopen and verify before download. 250 MiB total PDF / 300 MiB archive limits now enforced symmetrically.
- Restore: full validation and summary before confirmation; missing/corrupted/ambiguous files rejected; conservative V1.5 exact stable-ID path recovery; typed PDF Blob reconstruction and atomic replacement with read-back validation.
- PDF edit, duplicate, and delete operations with attachments now commit metadata and binary records together. Pending autosaves serialised; no automatic localStorage failover on IndexedDB write error.
- Explicit progress, verified archive summary, last verified archive date, separate download step, metadata-only warning, and optional distinct recovery exports for unlinked PDF records.
- Retain native viewer; validate persistent PDF size/signature before preview/download and extend download URL lifetime.
- Existing calendar, category, map, layout and timetable export implementation retained; only attachment-related actions and storage/backup UI changed. No new backend, framework, runtime installation or database migration.
