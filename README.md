# 預設專案

這裡放了兩個資料夾：

| 資料夾 | 內容 |
| --- | --- |
| `design-system/` | 「學得快」風格的設計系統：`paper.css`、元件示範頁、Google／LINE 登入機制拆解 |
| `docs/` | 用同一套風格做的單字測驗小站，含 Google／LINE／訪客登入；同時是 GitHub Pages 的發佈來源 |

## 快速開始

1. 想看設計系統：打開 `design-system/index.html`
2. 想玩示範網站：打開 `docs/index.html`，按「訪客登入」
3. 想接真正的登入：編輯 `docs/config.js`，填入 Google Client ID／LINE Channel ID
   （步驟見 `docs/README.md` 與 `design-system/auth-google-line.md`）
4. 想在本機用 http 測試（進度才會保存）：
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\serve.ps1
   ```
   然後開 <http://localhost:8080/>

## 部署

GitHub Pages 會直接從 `main` 分支的 `/docs` 資料夾發佈，push 後自動更新。

- 線上網址：<https://davelee0803.github.io/word-sprint/>
- 設定步驟與 Google 登入設定：見 [`DEPLOY.md`](./DEPLOY.md)
