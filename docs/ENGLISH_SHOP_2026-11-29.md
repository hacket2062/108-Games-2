# 英語小鎮便利商店：實作與交接

工作分支 `codex/english-town`。基底為主線 `57f89c8e25375bbf2a57c61d03f66326354a77b2`，包含最新各科基地、獨立養成與自然科介面。本機透過 GitHub 連接器取得並驗證完整 Git tree 與 commit SHA；命令列 Git 網路不可用。其他工作樹與未提交工作保留。

## 已實作

- 英文入口由戰鬥機改成便利商店，新增暖色 SVG 店面、五位客人、商品櫃與集章卡。大廳、科目基地、三章三十關標題、選關說明與結算科目名稱一併更新；既有關卡 key 保持原樣。
- 每次接待五位客人，提供商品認字、閱讀需求、既有題庫的對話填空、留言組句與字母拼字。手機單欄優先顯示答案，電腦左右雙欄；觸控、滑鼠、Tab / Enter，按鈕至少 44px。不需走位或拖曳，也沒有倒數。
- 新增 96 筆穩定 ID 的情境題，涵蓋一年級至六年級、上下學期；保留原有英文題庫。每次選取五題不重複，限制為當前年級、學期，沿用錯題與焦點優先順序。
- 手動播放英文、可開關提示、卡片撤回與清空、錯題解析後重試、營業結束後重練本次錯題。僅首次提交進入正式學習統計，所有重試不重複計分。使用提示及播放組句／拼字答案語音會傳入既有 `usedHint` 欄位，避免被標成獨立掌握。
- 明確開門教學；暫停保留訂單和答案，背景不可操作，切到背景自動暫停；重新營業與返回地圖。暫停、解析閱讀時間不計入本引擎答題時間。結算有同步鎖，無自動跳題。
- 依首次作答計星：5 題正確三星，3–4 題二星，0–2 題一星；完成五單後才能結算。冒險沿用既有發獎服務。英語練習顯示成果但不呼叫發獎服務，不發幣、不增加通關或推進關卡。
- 兩位客人解鎖盆栽／藍色配色，四位解鎖彩旗／粉色配色。這些是單次營業裝飾；永久商店裝潢購買和跨裝置配色儲存尚未實作。金幣、星星、學習紀錄沿用既有存檔。
- 舊英語收藏、機庫核心與模組資料保留；新入口不出售對此玩法沒有作用的戰機裝備。未改 Firebase、Google 登入、UID、存檔 schema、Firestore rules 或正式資料。

## 驗證

使用 Node 24.22.3：

1. `node node_modules/typescript/bin/tsc --noEmit` 通過。
2. `node scripts/run-release-tests.mjs`：18 tests passed / 0 failed，含新增三組邏輯測試、12 種年級學期各 20 次抽題、96 筆情境題與計分／練習獎勵驗證。
3. `node node_modules/vite/bin/vite.js build` 通過。沿用主線的 configLoader 與 500kB chunk 警告仍存在。
4. `node scripts/verify-english-shop.mjs`：本機 Chromium 五種視窗完整五單流程通過：1440×1000、390×640、375×568、844×390、320×568。包含實際觸控 tap、錯答→暫停→重試、提示、組句撤回、錯題再練、五題統計、結算前不發獎、練習不改進度或資產、舊武器保留與重新載入存檔。無未捕捉應用程式錯誤；截圖已實際查看。

瀏覽器使用新的 isolated context，阻擋非 localhost 請求；不屬於真實 Google 登入、Firestore 雲端 round-trip 或手機實機驗收。主線圖片與 Firebase 規則原樣保留。新增 PR workflow 會以 Chromium 與 WebKit 執行同樣的流程並上傳截圖；雲端結果須另外記錄，不能用本機 Chromium 取代 WebKit 的證據。

本機瀏覽器工具：`PLAYWRIGHT_MODULE_PATH=C:/Users/SD007/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright`，`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=C:/Program Files/Google/Chrome/Application/chrome.exe`。

## Gemini 狀態與未完成事項

使用者明確要求 Gemini 提出需求規劃、優化建議並審核實作。已實際嘗試：Antigravity CLI (`agy models`) 回報未登入，Gemini 桌面程式啟動的存取授權逾時。因此尚未送達 Gemini、未收到它的規劃／審核，不能標成 Gemini 已驗收。

完整規劃與審核輸入見 [Gemini 請求](GEMINI_ENGLISH_SHOP_REQUEST.md)。該文件的需求與建議是 Codex 撰寫的待審稿，不是 Gemini 的輸出。保持 draft，不自行合併、部署或宣稱正式上線。取得 Gemini 可用管道後，送出文件、差異與瀏覽器證據，逐項落實或記錄建議取捨，再完成最終審核。

後續產品優化：永久裝潢收藏與儲存遷移、更多情境故事與每章題型配置、人工教師校閱難度與英文語料、純聽力文字隱藏模式、手機實機效能／語音、完整其他三科回歸及雲端同步。這些並非本輪已交付功能。
