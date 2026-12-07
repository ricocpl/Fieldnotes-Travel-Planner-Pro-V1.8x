# V1.5 Data Migration Notes

| Area | V1.4 | V1.5 | Migration |
|---|---|---|---|
| `appVersion` | `1.4.0` | `1.5.0` | Automatic on load |
| `schemaVersion` | `3` | `4` | Previous schemas 1–3 remain importable |
| IndexedDB version | `1` | `2` | Existing `state` store retained; `pdfAttachments` store added |
| `state.attachments[]` | Absent | PDF metadata only | Initialised to `[]` for older backups |
| PDF binaries | Not supported | IndexedDB Blobs | No migration for absent files |
| Event relationship | `event.id` | `activityId` references `event.id` | Original IDs preserved |
| Places and geographic coordinates | Existing | Unchanged | No coordinate conversion |
| Calendar and map preferences | Existing | Unchanged | Existing settings retained |

**Full ZIP format:** `data.json`, `manifest.json`, `attachments/<attachment-id>.pdf` and `README.txt`. Each manifest record maps a stable attachment ID to its PDF binary and expected size. Restore validates the trip and attachment relationships, ZIP paths, actual sizes and `%PDF-` signatures before applying data.

The ZIP restoration applies trip data and all Blob changes inside one IndexedDB transaction. Old JSON/ZIP backups without attachments remain importable; a JSON backup listing attachments without binaries requires explicit confirmation to restore without them.

**Storage behaviour:** The application does not relocate or synchronize data between browsers, devices, file origins, or HTTPS domains. Make a backup before changing deployment URLs.
