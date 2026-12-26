# MEMORY.md — 長期記憶

> 最後更新：2026-12-26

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
6. **GitHub：每專案一個 Repo**（2026-12-26 定）。新專案另開資料夾建 repo，
   不要新增子資料夾進本 repo；第三方 clone（如 `study-stack/`）以 `.gitignore` 排除。

## 待辦

- [ ] 使用者尚未提供 **Google Client ID**，`docs/config.js` 仍為空
- [ ] 取得後填入並 push，測試真正 Google 登入
- [ ] （選用）LINE 需要一個換 token 的小後端

## 環境備忘

- Git：`C:\Program Files\Git\cmd\git.exe`（不在 PATH，需手動加）
- GitHub CLI：`C:\Program Files\GitHub CLI\gh.exe`，已登入 `davelee0803`
- Python 3.12.10：`%LOCALAPPDATA%\Programs\Python\Python312`（2026-12-09 用 winget 裝，含 `python3.exe` 副本；使用者環境變數 `PYTHONUTF8=1`）
- Node.js LTS v26.14.0：`C:\Program Files\nodejs`（同日安裝；PowerShell 要用 `npm.cmd`，`npm.ps1` 被執行原則擋）
- `file://` 或桌面預覽下 localStorage 不保存，需用 http(s)

## StudyStack（AI 學習工具包）

- 程式碼：`study-stack/`（<https://github.com/junxi-lab/study-stack>，MIT，v0.2.5）
- 學習 vault：`C:\Users\dave_\Desktop\資料\my-study-vault`（self 模式，科目 maths/physics/english，週日休息，zh-CN 表頭）
- 接入方式：vault 內 `.agents\skills` 與 `.agents\tools` 是 **junction**，指向 `study-stack\dist\universal`
- 入口 skill：`study-mode`（OpenCode 用 `@study-mode`，不是斜線指令）
- 詳細環境備忘寫在 vault 的 `AGENTS.md`
