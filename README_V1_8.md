# Fieldnotes Travel Planner V1.8 — iPad Document & Export Workspace Edition

Browser-only upgrade of the actual V1.7 iPad Edition. No Python, Node.js, installation, or backend is required for use. Recommended deployment: HTTPS GitHub Pages.

## 使用及升級

1. 在 V1.7 先建立 Full ZIP Backup + PDFs，保留原版及重要 PDF 的獨立副本。
2. 解壓本版本，將整個資料夾內的 `index.html`, `app.js`, `styles.css`, `ipad.css`, `ipad-v17.css`, `ipad-v18.css`, `manifest.webmanifest`, 圖示及 `vendor/` 一同上傳至 GitHub Pages。不要只替換 HTML。
3. 使用原有網站 origin 開啟新版（同一 scheme/host/port 的瀏覽器儲存才可能共用；不同裝置仍須自行備份及還原）。先確認旅程及 PDF，再建立新 ZIP。
4. Export / Print：橫向左側設定、右側預覽；窄畫面撳 Settings 開啟抽屜，再撳 Back to preview 收起。Preview Zoom 不會修改 Export Scale。選擇 Single page 或 Scroll pages；PNG 或 Print / Save as PDF 沿用原本輸出引擎。Safari 的實際 PDF 儲存由系統列印／分享介面處理。
5. Documents → Upload PDF：可同時選擇多份 PDF，預設存為 General trip document，亦可以指定已有活動。唔需要建立 placeholder activity。每份 PDF 旁的 ⋯ 可改名、設定分類及備註、連結／解除／重新指定活動，或者確認刪除。刪除活動時預設保留附件為 Trip Documents。
6. Documents 選取 PDF：頂部單一工具列，透過 ⋯ 可存取其餘動作。Native preview 可能只顯示第一頁或空白；選 Open in Browser 或 Download 開啟完整原始檔。原生 PDF 多頁功能取決於 iPadOS/Safari。
7. Backup / Restore：請使用 Full ZIP Backup + PDFs。Format 3 包含兩類文件及原始 bytes；JSON metadata backup 不含 PDFs。V1.8 支援舊備份格式，舊 app 不應嘗試開啟含獨立文件的 V1.8 備份。

## PDF.js decision

The supplied modern PDF.js 6.5.438 core and worker were inspected and attempted in Chromium 144; rendering failed because modern Map methods were absent. The matching official legacy archive could not be retrieved in the development environment. The shipped application deliberately uses the native reader, with Open in Browser and Download. PDF.js is not bundled or enabled, and the retained optional integration code is not an advertised completed feature. No external PDF processing is used.

## Known limits

- Local IndexedDB persistence and true iPad Safari / GitHub Pages behaviour require real-device verification. The browser test environment blocked navigation to localhost; QA used a storage substitute, real JSZip generation and real byte comparison. Native PDF pixels/multi-page display, print-to-PDF on iPad, Apple Pencil gestures and live maps were not verified.
- Existing attachment limits retained: 30 MiB per PDF, 250 MiB total and 300 MiB ZIP archive. Existing oversized libraries are not automatically pruned.
- Native viewer is the release reader; custom PDF page controls, continuous multi-page PDF.js rendering and pinch gestures are not enabled. Export preview supports single page and scrolling pages separately.
- Fixed adaptive sidebar rather than drag-resizing; portrait drawer is the alternative. Existing page export margins/density model retained.
- Browser storage is device-specific and may be evicted. Keep verified Full ZIP backups outside the browser. Same-origin tabs share the same IndexedDB. Close older app tabs before upgrading; downgrade from schema 5 is not supported.
