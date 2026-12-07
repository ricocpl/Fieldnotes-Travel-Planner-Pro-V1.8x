# V1.6 — Migration and compatibility

| Item | V1.5 | V1.6 |
|---|---|---|
| appVersion | 1.5.0 | 1.6.0 |
| schemaVersion | 4 | 4 |
| IndexedDB version | 2 | 2 |
| Database | fieldnotes-travel-planner | same |
| Stores | state, pdfAttachments | same |
| ZIP backup format | implicit 1 | explicit 2 |
| PDF archive path | attachments/<id>.pdf | attachments/att-<encoded-id>/<sanitized-original-name>.pdf |

Same-origin upgrade reads existing records without resetting storage. Stable trip, activity, attachment, place and category IDs are preserved. Blob contents remain in the existing PDF store. No data-format migration required beyond application-version update; older schema 1–3 continue through the prior normalization logic. Supported V1.2–V1.4 metadata-only backups contain no PDFs. V1.5 ZIP can be read with its flat paths; missing/bad path mappings are recovered only if the exact stable-ID file exists and no ambiguous/unreferenced archive entries remain. A missing manifest is recoverable for V1.5 only when every attachment has its exact stable-ID path, with size/signature/CRC checks; otherwise rejected. Missing bytes cannot be recovered from metadata.

Restore replaces the entire local library after validation and explicit confirmation, not a merge. All state and binary writes share the existing IndexedDB transaction. An aborted transaction leaves original persistent records untouched; state is swapped only after success. A post-commit UI refresh failure is reported separately. Read-back verifies identifiers, Blob type/size and structured state inside the transaction; archive bytes are hashed before writing. Native persistence across actual browser restarts remains untested here.

Keep a known-good ZIP and original PDFs. If existing unlinked records are detected, export the separate recovery ZIP(s) before replacing data. Never delete the old database just to fix backup. Existing V1.5 browser localStorage fallback may contain stale metadata; do not treat it as proof of PDF persistence. Close other tabs and preserve the original site origin when deploying.
