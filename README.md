# 預設專案

這裡放了兩個資料夾：

| 資料夾 | 內容 |
| --- | --- |
| `design-system/` | 「學得快」風格的設計系統：`paper.css`、元件示範頁、Google／LINE 登入機制拆解 |
| `demo-app/` | 用同一套風格做的單字測驗小站，含可運作的 Google／LINE／訪客登入 |

## 快速開始

1. 想看設計系統：打開 `design-system/index.html`
2. 想玩示範網站：打開 `demo-app/index.html`，按「訪客登入」
3. 想接真正的登入：編輯 `demo-app/config.js`，填入 Google Client ID／LINE Channel ID
   （步驟見 `demo-app/README.md` 與 `design-system/auth-google-line.md`）
4. 想在本機用 http 測試（進度才會保存）：
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\serve.ps1
   ```
   然後開 <http://localhost:8080/>

## 部署

GitHub Pages 的完整步驟（含不用 Git 的上傳方式）請看 [`DEPLOY.md`](./DEPLOY.md)。
`.github/workflows/pages.yml` 已設定好，push 到 main 就會自動發佈 `demo-app`。

## 設計風格

**Paper Brutalism**：奶油紙底、方格背景、海軍藍粗框、珊瑚橘重點色、硬邊位移陰影。
所有新網頁都沿用 `design-system/paper.css`，詳見 `design-system/README.md`。
