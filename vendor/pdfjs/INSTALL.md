# PDF.js status — V1.8

This release deliberately uses the native PDF preview, Open in Browser and original PDF download. No installation is required for the released features.

The supplied modern 6.5.438 distribution was inspected and tested. It failed in Chromium 144 because required modern JavaScript APIs were missing. The official legacy distribution could not be retrieved in the test environment. See PDFJS_COMPATIBILITY_V1_8.md. The original optional loader remains in app.js but PDFJS_ENABLED18 is false; no incompatible distribution is activated or shipped. Do not change that flag or add a library in production until the chosen official build and its matching worker/assets have been tested on the target Safari version.
