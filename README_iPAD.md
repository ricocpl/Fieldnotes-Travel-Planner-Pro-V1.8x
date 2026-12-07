# Fieldnotes Travel Planner Pro V1.6 — iPad Web Edition

## 開啟方法（建議 GitHub Pages）
1. 先在原本 V1.6 匯出 Full ZIP Backup + PDFs，並保留原本程式及備份。
2. 解壓此 ZIP，將資料夾內所有檔案及 `vendor/` 一起上傳至 GitHub Pages 靜態網站。根目錄必須有 `index.html`。不需 Python、Node.js 或後端。
3. 在 iPad Safari 開啟 GitHub Pages HTTPS 網址。可經 Safari 分享選單加入主畫面（如系統提供 Open as Web App 選項，可開啟）。
4. 若未見舊資料，經右上角 `•••` → Restore backup 選擇原本 Full ZIP Backup。確認還原前的摘要。不要清除原有瀏覽器網站資料。

注意：IndexedDB 是按網站 origin（scheme + hostname + port）隔離，而非資料夾隔離；同一瀏覽器、同一 origin 的不同資料夾可能共用原有 V1.6 資料庫。不同裝置、不同 origin、Safari 主畫面 Web App 與一般 Safari 的儲存情況可能不同。請以 ZIP 備份轉移，沒有自動同步。切勿同時在兩個同 origin 版本修改同一份資料。

## iPad UI
- 橫向且寬度至少 1000 CSS px 時，初次開啟預設 Split；可用中間分隔線調整 Calendar 與 Map/Details 闊度。
- 直向、較窄視窗與 Split View 使用全屏 Itinerary/Places/Map。底部導航可隨時切換；可用 Split 時會顯示 Split 按鈕。
- Select：手指或 Pencil 單擊活動會顯示詳情；用 Edit 編輯。Move / Resize：拖曳活動，使用較大上下控制點改時長。精準日期與時間仍可透過 Edit 修改；觸控拖曳需實機確認。
- Places 中 + Plan 可把地點加入日曆，不必依靠原生 HTML 拖放。
- PDF：沿用 V1.6 原生預覽，以全屏閱讀；若 Safari 內嵌只顯示第一頁或無法載入，使用 Open in New Tab 或 Download。
- Export / Backup 保留原有完整 ZIP、JSON、PNG、PDF/Print、ICS；JSON 不包括 PDF bytes。
- `•••` 包含編輯 Trip、Categories、Theme、Undo、Redo、Restore backup 及儲存狀態。

## 資料與限制
APP_VERSION 1.6.0、schema 4、IndexedDB 版本 2、backup format 2 完全保留。單 PDF 30 MiB、PDF 總計 250 MiB、ZIP 300 MiB 上限不變。iPad 記憶體及可用配額可能令實際上限更低。定期匯出完整 ZIP 並另存 Files/iCloud Drive（手動）。不會自動上傳資料。
地圖及地點搜尋需要網絡；Google Maps 模式需要原有受限制 API key。這是 browser-only 靜態 Web App，包含主畫面圖示與 manifest，沒有新增 service worker；不宣稱可離線啟動。原本 desktop 版本依然可使用，兩個版本備份格式相同。
