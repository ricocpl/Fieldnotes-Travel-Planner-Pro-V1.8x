# Migration and document ownership

| Field | V1.7 | V1.8 |
|---|---|---|
| App version | 1.7.0 | 1.8.0 |
| Schema | 4 | 5 |
| Backup format | 2 | 3 |
| IndexedDB | fieldnotes-travel-planner, v2 | unchanged |
| Stores | state, pdfAttachments | unchanged |

Ownership uses the existing `tripId` plus nullable `activityId` as the single source of truth: null = independent Trip Document; a string must reference an existing activity in the same trip. No redundant ownerType field. Existing activity-owned metadata and binary records are unchanged; no migration of Blob keys. Missing/ambiguous references are rejected rather than guessed. A document can have at most one activity. Linking/unlinking rewrites metadata and binary record in the existing atomic transaction without generating a new attachment ID. A trip copy intentionally creates independent new IDs. Existing category and attachment IDs are preserved when opening old backups.

Schema 5 reflects the changed ownership contract; backup format 3 avoids falsely claiming compatibility with older apps that require activityId. Format 1/2 decoding remains supported for valid activity-owned backups. Format 3 requires schema 5, unique paths, original filenames, sizes and CRC checks, and SHA-256 when comparable. Missing files or invalid ownership abort verification. The manifest continues to store the nullable activityId and tripId explicitly. JSON metadata-only restore excludes PDF binaries and warns about replacement. No migration clears a database. Rollback: keep a verified V1.7 ZIP and original app; do not try to open V1.8 schema 5 data in V1.7. Restore into a separate browser profile if rollback needed. Do not clear live site data.
