# Fieldnotes Travel Planner Pro V1.6 — Browser Only

## 使用方法（繁體中文）

本版以實際 V1.5 ZIP 的程式為基礎，專門改善 PDF 附件及 Full ZIP 備份／還原。地圖引擎、原生 PDF Viewer、日曆和原有 UI 保留。毋須安裝 Python、Node.js 或伺服器。

### 1. 安全升級（重要）

- **唔好清除原本瀏覽器網站資料、IndexedDB 或舊版程式。** 原本 V1.5 還能打開的 PDF 是最佳復原來源。
- 如可行，先用 V1.5 下載每份重要 PDF；保留舊 JSON／ZIP 檔案，即使懷疑有錯亦唔好刪除。
- GitHub Pages：將 `index.html`、`app.js`、`styles.css` 和整個 `vendor/` 更新至**原本相同網站 origin**（scheme + hostname + port），保留原本網址。先關閉其他版本及分頁。刷新頁面並確認標題為 V1.6。若仍見 V1.5，重新載入或使用 Ctrl+F5。
- 本地 HTML：解壓後用 Edge / Chrome 開啟 `index.html`；本地檔案的儲存隔離由瀏覽器決定。新路徑可能見不到舊資料，不能據此判斷舊資料已刪除。HTTPS 部署較可靠。
- 如舊資料沒有出現，停止操作並回到原本網站／瀏覽器 profile，勿匯入空白資料覆蓋。只有完整 ZIP 或原本仍存在的 IndexedDB 才能復原 PDF bytes。
- Google Maps API key 不包含在備份，亦不需重新設定（同一 origin 的既有 key 保留）。外部地圖及搜尋仍需要網絡。

### 2. Full ZIP Backup

1. 點擊 **Export / Backup → Full ZIP Backup + PDFs**。
2. 核對旅程、活動、地點、PDF 數量及總容量，點擊 **Create & verify ZIP**。
3. 等候程式讀取 PDF、建立及重新開啟 ZIP、檢查內容。任何已登記 PDF 缺失或不符時，會中止完整備份並顯示旅程／活動／附件名稱及 ID。
4. 出現 **Validation passed** 後，點擊 **Download verified ZIP**。另一步下載可保留瀏覽器使用者操作觸發，較適合 Safari；下載後自行確認檔案存在。
5. 解壓 ZIP 時會見到 `manifest.json`、`data.json` 和 `attachments/att-<ID>/<filename>.pdf`。相同文件名不會互相覆蓋。
6. 如出現 unlinked PDF 記錄，先下載獨立的 **unlinked PDF recovery ZIP**；另外可選擇明確標記的 registered-data recovery ZIP。這兩份並不是單一完整備份，未連結附件需自行辨識、重新附加，程式不會猜測關係或刪除舊記錄。

JSON Metadata Backup 只包含資料及附件 metadata，沒有 PDF bytes，不是完整備份。不要用它取代 Full ZIP。

### 3. Restore Backup

1. 建議先在獨立瀏覽器 profile（同一靜態網站亦可）測試，勿直接覆蓋唯一資料。
2. 點擊右上角 **Restore backup**（上箭頭），選擇 ZIP。
3. 程式會先驗證完整檔案、大小、CRC、可用 SHA-256、關係、版本，顯示預覽及兼容狀態。
4. 確認內容及現有備份後才按 **Replace library**，再確認一次。這是取代整個資料庫，不是合併。
5. 成功後關閉視窗，進入活動 → Activity Details → Preview / Download，核對附件。刷新頁面，再試一次。
6. 若發生錯誤，保留原始資料及原 ZIP。若 ZIP 中沒有某份 PDF 的原始 bytes，程式不能從名稱或 metadata 重建它。

### 4. 已知限制

- 沿用 V1.5 單份 PDF 30 MiB 上限；完整 ZIP 的 PDF 總容量 250 MiB、壓縮檔 300 MiB。超限會拒絕完整備份／還原，不會假報成功。大型資料庫可先逐份下載 PDF 及 JSON 作獨立復原資料；這不是可自動還原的完整備份。
- SHA-256 需要 Web Crypto；不可用時使用 CRC32、大小、PDF signature，並在介面明確顯示。
- 本機／Safari／iPhone 記憶體、儲存配額及 PDF iframe 顯示因裝置而異；建議桌面 HTTPS + Edge/Chrome。勿同時開啟多個版本或編輯分頁，跨分頁並發未受完整保護。
- 只確認瀏覽器下載已被請求，不能確認最終磁碟寫入。瀏覽器清除資料亦可造成失去本地記錄。
- 這次實際測試涵蓋真實 ZIP bytes、Chromium UI 和模擬 IndexedDB transactions；真實 IndexedDB 跨 refresh 持久化及 iPhone Safari 尚未驗證。詳見 `TEST_RESULTS_V1_6.md`。

## Files

- `index.html`, `app.js`, `styles.css`, `vendor/jszip.min.js` — runtime files.
- `ROOT_CAUSE_V1_6.md`, `CHANGELOG_V1_6.md`, `MIGRATION_V1_6.md`, `TEST_RESULTS_V1_6.md` — release documentation.
- Previous release documentation retained for reference. No runtime installation needed.
