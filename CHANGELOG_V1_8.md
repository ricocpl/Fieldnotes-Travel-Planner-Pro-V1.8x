# V1.8.0 changelog

Baseline: actual Fieldnotes_Travel_Planner_Pro_V1_7_iPad.zip.

- Near-fullscreen Export / Print workspace with adaptive settings sidebar and narrow-window drawer; fit page, fit width, preview-only zoom, page jumping, continuous page scrolling and sticky export actions. Existing SVG export and print pipelines retained.
- Independent trip-owned PDFs (`activityId: null`) and activity-owned PDFs in one library; multiple upload, optional destination, category and notes, ownership filters, rename, link/unlink/reassign, and safe deletion. Activity deletion can retain its PDFs as trip documents. Trip duplication copies both types using new IDs.
- One compact document action header; overflow preserves all actions. Original filename download, existing browser-native preview, external open and supported share retained.
- Schema 5 / backup format 3: same database name, version 2 and Blob store. Supports legacy backup formats 1 and 2, with the existing V1.6 checks and atomic write path extended for nullable activity ownership.
- PDF.js supplied modern build evaluated but not enabled or bundled because actual rendering failed in Chromium 144; native fallback selected. Matching legacy download inaccessible. Existing calendar, map engine, print layout and backup limits retained.
