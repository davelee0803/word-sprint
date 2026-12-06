# 部署到 GitHub Pages

因為這台電腦目前**沒有安裝 Git**，下面提供兩條路：A 是完全不用安裝任何東西的做法，
B 是保留整個專案、用 GitHub Actions 自動只部署 `demo-app`。

---

## A. 最快路徑：只上傳 `demo-app`（不用 Git）

1. 登入 GitHub → 右上角 **+ → New repository**。
2. 命名例如 `word-sprint`，選 **Public**，**不要**勾選 README / .gitignore，按 Create。
3. 進入空 repo，點 **uploading an existing file**。
4. 把 `demo-app` 資料夾**裡面的所有檔案**拖進去：
   `index.html`、`paper.css`、`config.js`、`data.js`、`auth.js`、`app.js`、`README.md`、`.nojekyll`
   > 注意是資料夾「裡面的內容」，不要多包一層 `demo-app/`。
5. 按 **Commit changes**。
6. 到 **Settings → Pages**：
   - Source 選 **Deploy from a branch**
   - Branch 選 **main**、資料夾選 **/ (root)**
   - 按 Save，等 1～2 分鐘。
7. 網址會是：`https://<你的帳號>.github.io/word-sprint/`

---

## B. 完整專案 + 自動部署（需要 Git）

這個 repo 已經附好 `.github/workflows/pages.yml`，推上去就會自動把 `demo-app` 發佈。

```bash
git init
git add .
git commit -m "Add paper brutalism demo"
git branch -M main
git remote add origin https://github.com/<你的帳號>/<repo>.git
git push -u origin main
```

然後到 **Settings → Pages → Source** 選 **GitHub Actions**，之後每次 push 都會自動更新。

---

## 設定 Google 登入（兩種路徑都一樣）

1. 先確認網站網址，例如：
   `https://dave.github.io/word-sprint/`
2. 到 [Google Cloud Console](https://console.cloud.google.com/) → **API 和服務 → 憑證**。
3. 建立 **OAuth 用戶端 ID** → 類型 **網頁應用程式**。
4. 「已授權的 JavaScript 來源」填：
   `https://dave.github.io`
5. 「已授權的重新導向 URI」填：
   `https://dave.github.io/word-sprint/`
   （要跟網址**完全一致**，包含結尾的 `/`）
6. 複製 Client ID，編輯 `demo-app/config.js`：

```js
googleClientId: "1234567890-xxxxxxxx.apps.googleusercontent.com",
```

7. 重新上傳 / push `config.js`，等 Pages 更新後按「Google 登入」即可。

> 前端解碼 `id_token` 只適合示範。若要當正式服務，請把 `id_token` 送到後端
> 驗證簽章與 `aud`，再發自己的 session（詳見 `design-system/auth-google-line.md`）。

---

## 本機測試（不部署也能測）

這台電腦沒有 Python / Node，所以附了一支 PowerShell 靜態伺服器：

```powershell
# 在專案資料夾執行
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```

然後開 <http://localhost:8080/>。

用 `http://localhost` 的好處：

- `localStorage` 可以正常保存（`file://` 不行）
- Google OAuth 可以用 `http://localhost:8080/` 當重新導向 URI
  （Google 允許 localhost 使用 http）

---

## 檢查清單

- [ ] 網站用 https 開啟
- [ ] `config.js` 的 Client ID 正確
- [ ] Google Console 的重新導向 URI 與實際網址一字不差
- [ ] 無痕視窗測試一次（排除舊快取）
- [ ] 手機上也開一次
