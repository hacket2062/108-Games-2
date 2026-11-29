# 請 Gemini 規劃並審核：英語小鎮便利商店

狀態：2026-11-29 已透過已登入的 Gemini 桌面版送達並取得需求規劃與靜態審核，詳見 [審核紀錄](GEMINI_ENGLISH_SHOP_REVIEW_2026-11-29.md)。下方原始請求由 Codex 整理，仍不可將請求本文歸因為 Gemini 建議。

## 使用者需求與提案

使用者認為英文戰機不好操作，希望換成手機與電腦都容易操作的玩法，已同意「英語小鎮：經營你的便利商店」。玩家接待客人、讀或聽英文需求、點選商品或句子、確認交單。每次五位客人，短關卡，不靠反射操作；完成訂單獲得成長回饋，裝飾店面，逐步擴展生活情境。使用者要求你提出需求規劃、優化建議並審核執行。

## 請先提出需求規劃與優化建議

請以國小英語教育、遊戲設計與前端工程三種角度提出 P0／P1／P2 規劃，每項包含 user story、Given/When/Then 驗收、優先級、風險與具體優化。尤其請檢查：

1. 觸控、滑鼠、鍵盤是否同樣能完成全部玩法；小螢幕初次進入能否找到答案與確認鍵；長句與大字體是否仍可操作。
2. 一至六年級上下學期難度、商品語彙／句型與生活情境是否自然。現有 96 筆新題與原題是否有文法錯誤或閱讀負擔過高。請提出具體修訂例子。
3. 五單循環如何產生經營感、客人故事與長期成長；永久裝潢怎麼安全儲存，避免重置既有資產。優先提出可增量落地、低操作負擔的做法。
4. 聽音、文字輔助、提示、答錯重試與獨立掌握的區別。是否需要純聽力模式；如何避免看答案後重試灌高正確率。
5. 冒險與練習的通關、發獎、結算鎖、重開與退出，是否有重複作答或領獎問題。

## 請審核已實作的差異

目前分支 `codex/english-town`，基底 `57f89c8e25375bbf2a57c61d03f66326354a77b2`。請讀取實際原始碼與測試再下結論；若無法讀取，明確告知，不要只憑本文宣稱通過。

- `src/engines/EnglishShopEngine.tsx`、`englishShop.css`：DOM 遊戲、輸入與階段、暫停、重試與結算。
- `src/core/englishShop.ts`、`englishShop.test.ts`：抽題、組字、首次作答與計分。
- `src/data/questions/englishShopQuestions.ts`、`src/data/questionBank.ts`：語料與原題庫整合。
- `src/screens/hubs/EnglishShopHub.tsx`、`SubjectHubScreen.tsx`、`LobbyScreen.tsx`、`StageSelectScreen.tsx`、`src/data/campaignMap.ts`、`src/data/subjectProgressionData.ts`：新主題入口及舊資產保留。
- `src/App.tsx`：引擎替換、英語練習不發獎分支；`BattleEndModal.tsx`：結算名稱。
- `scripts/verify-english-shop.mjs`、`.github/workflows/verify-english-shop.yml`：實際完整五單、手機觸控與存檔驗證。
- `docs/ENGLISH_SHOP_2026-11-29.md`：已完成、未完成、證據與限制。

輸出請分成：需求規劃、優化建議、實作問題（嚴重度＋檔案／函式＋重現條件＋具體修正）、可接受取捨、仍缺的驗證，以及明確的審核結論。請不要更改 Firebase 專案、身份、正式資料或部署設定，也不要自行發布。
