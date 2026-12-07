# Fieldnotes Travel Planner Pro V1.5 — Browser-Only

**Version:** V1.5.0  
**Baseline:** Actual V1.4 app (`index.html`, `app.js`, `styles.css`)  
**Platforms:** Windows Edge / Chrome (primary); Safari / iPhone (responsive with native-PDF limitations)  
**Installation:** None. No Python, Node.js, backend or user-installed tools required.

## 1. 開啟程式

1. 解壓整個 `Fieldnotes_Travel_Planner_Pro_V1_5_Browser_Only.zip`。
2. **保留 `index.html`、`app.js`、`styles.css`、`vendor/` 的相對位置**；不要單獨移走 HTML。
3. 雙擊 `index.html`，用 Microsoft Edge 或 Chrome 開啟。
4. 需要上網才能載入原有的 MapLibre / OpenFreeMap 地圖；Google Maps Embed 需按 V1.4 原本要求設定 API key。
5. 如果本機 `file://` 環境禁止 IndexedDB，程式會顯示儲存限制，PDF 附件上傳將停用。可以改用 **GitHub Pages 或其他 HTTPS 靜態網站**，不需要安裝 Python。

**注意：** Browser-only 不代表資料存放在 HTML 檔內。Trip 資料及 PDF Blob 放在特定瀏覽器與網站來源的本地儲存空間，轉換網站／瀏覽器／裝置不會自動同步。請定期執行 **Full ZIP Backup + PDFs**。

## 2. V1.5 新功能

### A. 重疊活動顯示

- 同一天重疊活動會並排顯示，採用固定時間軸及不同橫向 lanes。
- 在多天、窄欄、同時活動過多時，畫面會顯示 `+N more`，點擊後可以從完整清單選取任何活動。
- 活動開始時間與另一活動結束時間相同，不算重疊。
- Day／Week／Agenda、Select／Move Resize 模式以及原有時長仍然保留。

### B. 右邊 Activity Details

- **單擊**活動：預覽內容，不開啟 Editor。
- **雙擊**活動：開啟原本 Edit Activity 表單。
- 右邊新增 `Map | Activity Details` 頁籤；選擇活動時自動切換 Details，返回 Map 不會重設地點經緯度或地圖 provider。
- 當 Map 被隱藏，或使用手機時：Details 以可關閉側邊 Drawer 顯示，原有隱藏 Map 偏好不會因為單擊活動而改變。
- Details 包含活動名稱、日期與時間、所屬分類、地址、Google Maps 連結、備註、PDF 清單、Edit／Duplicate／Delete 等。
- 在 Move / Resize 模式下，普通點擊仍可預覽；雙擊可編輯；只有真正拖曳才會更改時間。

### C. Activity PDF 附件

1. 選 **+ Activity**，或按已有活動的 **Edit Activity**。
2. 到 **PDF Attachments** 區域，選 **+ Add PDF**。
3. 可以一次加入多份 PDF；系統會檢查 `%PDF-` 檔案標頭。
4. 可以更改顯示名稱、預覽、下載，或標示移除。
5. **按 Save 才會提交附件新增／改名／移除；Cancel 不會套用變動**。
6. 單擊活動 → **Activity Details** → PDF 列表 → **Preview** 以大型對話框開啟瀏覽器原生 PDF Viewer。
7. PDF Preview 提供 **Open in New Tab、Download、Fullscreen（支援時）及 Close**。
8. 若內嵌 PDF 不受支援，可改用 **Open in New Tab** 或 **Download**。

**限制：** 每份 PDF 最多 **30 MB**，每次匯入的附件總容量上限 **250 MB**。實際儲存額度由瀏覽器與裝置決定。PDF 只供閱讀，不包含 PDF 標註／編輯功能。

## 3. 完整備份及還原

### 推薦：Full ZIP Backup + PDFs

- 按 **Export / Backup → Full ZIP Backup + PDFs**。
- ZIP 包含 `data.json`（活動、行程、地點、Map Areas、設定、PDF 元資料）、`manifest.json`、`attachments/*.pdf` 及說明檔。
- `vendor/jszip.min.js` 已隨程式附上。ZIP 功能不需要網上下載 ZIP 工具。
- 還原：按右上角 **Restore Backup (⇧)**，選擇 ZIP，閱讀警告後確認。
- V1.5 使用單一 IndexedDB transaction 同時提交還原 Trip 資料及 PDF binaries，以避免部分 PDF 還原。

### JSON Backup（不包含 PDF 檔案）

- 適合只需要行程／地點／活動元資料的人。**JSON 不包含 PDF binary**。
- 如果匯入帶有 PDF 元資料但欠缺 binary 嘅 JSON，程式會明確警告，只有確認後才會還原行程並移除附件 metadata，避免出現假的可預覽檔案。

**升級提醒：** 升級前，先從 V1.4 匯出原有 JSON 或 ZIP；建議保留 V1.4 檔案一段時間作後備。不要以手動複製 `index.html` 代替數據備份。

## 4. 資料儲存及相容性

- V1.4 IndexedDB database: `fieldnotes-travel-planner`，state store `state`。
- V1.5 保留原來 database 和 state store，將 IndexedDB **database version 1 → 2**，增加 `pdfAttachments` object store。
- 程式資料版本 **`schemaVersion: 3 → 4`**；**`appVersion: 1.5.0`**。
- 新增 `state.attachments[]`（只有 metadata）；PDF binary 只存放在 IndexedDB `pdfAttachments` store，並非 Base64 加入 Activity。
- 舊 V1.4 schema 3 與更早支援版本會安全遷移；沒有附件的活動不會自動建立假附件。
- 原有 MapLibre／OpenFreeMap、Google Maps Embed、地點 pins、Map Area Selection、行程連結、V1.3 自訂顏色及 PNG/PDF timetable export 均沿用。

## 5. 重要限制

- **完全不需要 Python**，但程式使用外部 MapLibre/OpenFreeMap 所以地圖要上網；Google Maps Embed 要有 Google Cloud API Key。
- `file://` 頁面的 IndexedDB 行為及持久儲存會因瀏覽器而異。使用 HTTPS 靜態網站可提供更穩定的 storage origin，但瀏覽器清理資料仍可能刪除本地檔案。
- Safari / iPhone 內嵌 PDF 及 Fullscreen API 功能取決於瀏覽器，請使用 New Tab 或 Download 作後備。
- 附件不會自動加入原有的 Timetable PDF export；如果需要保留 tickets，必須使用 Full ZIP Backup。
- 已運行的開發測試包含 Chromium 模擬及記憶體 IndexedDB 替身；實際瀏覽器的持久 IndexedDB、Safari、外部地圖服務和 Google Cloud API Key 尚未在此環境完成端到端測試。詳見 `TEST_RESULTS_V1_5.md`。
