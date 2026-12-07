# V1.6 — Root cause investigation

## Baseline and scope

Inspected the actual `Fieldnotes_Travel_Planner_Pro_V1_5_Browser_Only.zip` (app.js, index.html, styles.css and bundled JSZip 3.10.1). Compared V1.2–V1.4 JSON import/export implementations and inspected the actual V1.5 QA ZIP containing two distinct PDFs. That QA archive is structurally valid and decodes; therefore the precise failure in the user's environment is not established without their failing ZIP, browser error and/or live IndexedDB state. The following are confirmed code-level defects or limitations, not a claim that all V1.5 backups fail.

| Confirmed V1.5 finding | Risk | V1.6 correction |
|---|---|---|
| `openExport` retrieved each Blob and generated a ZIP without reopening or validating the archive, metadata size or stored relationships. | A ZIP download was not proof of recoverability. | Read immutable Blob snapshots in one transaction, explicit ArrayBuffer ZIP input, per-file CRC32 and SHA-256 where supported; reopen and validate before enabling download. |
| `importFile` treated ZIP lacking manifest as metadata-only even when it listed PDF attachments. | A user could confirm a restore that discarded attachment references and existing PDF binaries. | Reject incomplete archives before confirmation; recover V1.5 path mappings only where exact stable-ID paths and file checks are unambiguous. |
| `commitEventAttachments`, `mutate`, debounced `scheduleSave`, and deletion/copy functions wrote structured state and PDF binaries in separate transactions. | Interrupted saves/deletes or quota failures can leave orphaned files or dangling metadata; old undo records can reintroduce dangling references. | Atomic state/file transaction for attachment edits, duplication, and deletion, with synchronous read-back checks before transaction commit; serialise pending state saves and clear incompatible undo snapshots. |
| `scheduleSave` switched to localStorage when IndexedDB writes failed. | Metadata and binaries could be separated across storage backends; a reload might see stale state. | Do not switch backends after a write failure; report failure and preserve in-memory data. Avoid overwriting on IndexedDB read/normalisation failure. |
| Export had no global PDF total limit while restore had a 250 MiB PDF total / 300 MiB input limit. | A generated archive could exceed its own import limits. | Apply symmetric limits before generation and restoration, refuse incomplete output. |
| Download object URLs were revoked after one second. | Browser-dependent risk of premature revocation, especially on mobile; not reproduced as the user's failure. | Extend download URL lifetime to 60 seconds; verified ZIP download is an explicit second user action. |
| No operation lock around export/restore, and pending debounced saves were not explicitly drained before restore. | Concurrent UI edits or stale saves could undermine snapshot and replacement consistency. | Block same-tab input during file operations and defer/drain saves around atomic writes. Multi-tab concurrency is still not fully protected. |

The previous implementation already awaited each PDF retrieval and used stable attachment IDs for flat archive paths; duplicate names were not proven to overwrite in V1.5. V1.6 retains stable IDs and adds readable sanitized filenames. The previous restore used a single IndexedDB transaction, but manifest/size/CRC validation and explicit read-back were incomplete. The new restore stages and validates the entire incoming archive before confirmation or mutation. No evidence establishes that Blob URLs were persisted in prior backups; they continue to be generated dynamically.

## Remaining risks

The actual failing ZIP was not provided. Real browser IndexedDB storage, quota behavior, navigation/reload persistence, native PDF rendering, and Safari remain to be validated on the user's device. Tests use an actual ZIP library and real binary comparisons; Chromium storage testing uses a test substitute, not a real database. No storage reset, schema bump, PDF engine change or map change was introduced.
