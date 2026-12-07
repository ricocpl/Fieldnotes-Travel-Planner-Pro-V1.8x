# Fieldnotes Travel Planner Pro V1.7 — iPad Productivity Edition

**Partial release: Compact Calendar + Documents workspace; native reader fallback included.** Upgraded directly from the actual V1.6 iPad source. No Python, Node.js or server required for runtime. No map-provider changes. Existing PDF binaries remain in the original database. The PDF.js dependency could not be retrieved in this environment; it is NOT bundled. See `vendor/pdfjs/INSTALL.md` for optional local installation and limitations.

## 安裝及升級
1. 在 V1.6 使用 Full ZIP Backup + PDFs，保存已驗證備份；重要 PDF 另行下載。保留舊版，勿清除 IndexedDB。
2. 解壓新版 ZIP，將所有檔案（包括 vendor/）上傳至 GitHub Pages 靜態網站的發布根目錄。建議使用 HTTPS，不需任何 runtime 安裝。
3. 用 iPad Safari 打開。若未見原有資料，可經右上角 ••• → Restore backup 選擇完整 ZIP，核對摘要後還原。避免同時在同 origin 的不同版本修改同一資料庫。
4. 在 Safari 可選 Add to Home Screen。此版沒有新增 service worker，未承諾離線啟動。

## Calendar
- 兩行頂部：Trip selector、＋新增活動、•••；第二行日期、View、Select/Move、Zoom、Focus。窄視窗將次要按鈕移入日期／縮放 popover 或 More。
- 日期範圍按鈕：開始日期、可見日數、Today、Trip Start/End。
- Select/Move：切換編輯模式、Undo/Redo、Snap。
- Zoom：−／＋；撳比例開啟兩個比例滑桿。取消 Link axes 可獨立調整。35–200% 顯示比例；Fit Width / Height / Screen；Full Day、Travel Day、Automatic Activity Range、Custom hours。
- Overview：顯示全旅程按週分組的每日活動摘要；點日期回到 Day。點活動查看詳情。Overview 不直接拖曳編輯。超過 15 日仍可查看，普通 Week 編輯仍為 1–15 日。
- Focus：最大化日曆，再按相同按鈕離開。窄視窗可經 More → Calendar focus mode。
- Pinch：已加入 calendar-only touch handling；尚未在 iPad Safari 實測，請優先用按鈕／滑桿。極密集的活動使用每日活動清單或重疊清單。
- PNG/PDF/Print、備份、Theme、Category Manager 移至 More。

## Documents
底部 Documents 自動索引當前 Trip 的活動 PDF，不會重複儲存 binary。支援按日期／活動／分類分組，搜尋、Today/Upcoming（旅程時區）、收藏、排序、前後文件、Go to Activity。橫向：文件清單＋閱讀區。直向：先清單再全寬閱讀。Maximise 隱藏主要導航，Back 返回。

**PDF.js 未隨本 ZIP 提供。** 缺少本地 PDF.js 或渲染失敗時，使用原生內嵌預覽。iPad Safari 內嵌可能只顯示第一頁；請用 Open in Browser、Native Viewer 或 Download。可用時 Share 使用瀏覽器原生檔案分享。已加入本地 PDF.js 單頁閱讀整合程式碼（需另裝正式套件並測試），非已驗證的完整 PDF.js 交付。連續多頁捲動、內置 PDF 雙指縮放、PDF 搜尋、逐份閱讀位置記憶及文件分隔線拖動未完成。PDF 預覽不需要上傳檔案。

## Storage and backup
APP_VERSION 1.7.0; schema 4; IndexedDB version 2; database name fieldnotes-travel-planner; backup format 2. Existing attachment storage, ZIP validation and restore transaction code retained. New settings are optional `trip.ui.presentation17` properties. Old backups default safely. Full ZIP includes PDFs; JSON metadata export excludes binary. Limits remain 30 MiB per file, 250 MiB PDF total and 300 MiB ZIP. Actual iPad available memory/storage can be lower. No cross-device sync.

See TEST_RESULTS_V1_7.md for tested and untested workflows. This build has not been validated on physical iPad Safari, live map connections, actual IndexedDB persistence or the missing PDF.js distribution. Always maintain a verified backup before deploying an upgrade.
