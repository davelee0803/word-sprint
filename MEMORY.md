# MEMORY.md — 長期記憶

> 最後更新：2026-12-06

## 專案現況

- 工作目錄：`C:\Users\dave_\Documents\預設專案`
- GitHub repo：<https://github.com/davelee0803/word-sprint>（public）
- 線上網站：<https://davelee0803.github.io/word-sprint/>
- 部署方式：GitHub Pages，來源 `main` 分支的 `/docs` 資料夾（push 後自動更新）

## 目錄結構

| 路徑 | 內容 |
| --- | --- |
| `design-system/` | Paper Brutalism 設計系統：`paper.css`、元件示範、登入機制拆解 |
| `docs/` | 單字衝刺站（部署來源） |
| `research/` | 研究筆記，例如 `學得快-機制拆解.md` |
| `serve.ps1` | 本機靜態伺服器（`http://localhost:8080/`） |

## 重要決策

1. **設計風格固定為 Paper Brutalism**（源自 goodlearn5 的「學得快」）：
   奶油紙底 `#f8f3eb`、海軍藍 `#17324d`、珊瑚橘 `#ef8354`、蛋黃黃 `#f7cf68`、硬邊陰影。
2. **登入一律提供 Google + LINE + 訪客**三種入口。
3. `docs/config.js` 是唯一需要填設定的檔案（Client ID / Channel ID / 後端）。
4. 因 GitHub CLI token 缺少 `workflow` scope，**不使用 GitHub Actions**，改用 `/docs` 分支部署。
5. 前端解碼 `id_token` 只供示範；正式服務必須後端驗簽。

## 待辦

- [ ] 使用者尚未提供 **Google Client ID**，`docs/config.js` 仍為空
- [ ] 取得後填入並 push，測試真正 Google 登入
- [ ] （選用）LINE 需要一個換 token 的小後端

## 環境備忘

- Git：`C:\Program Files\Git\cmd\git.exe`（不在 PATH，需手動加）
- GitHub CLI：`C:\Program Files\GitHub CLI\gh.exe`，已登入 `davelee0803`
- 沒有 Node / Python
- `file://` 或桌面預覽下 localStorage 不保存，需用 http(s)
