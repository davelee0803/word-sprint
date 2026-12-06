# 部署到 GitHub Pages

目前這個 repo 已經設定成：**GitHub Pages 直接從 `main` 分支的 `/docs` 資料夾發佈**。
也就是說，只要 push，網站就會自動更新，不需要 Actions。

- 線上網址：<https://davelee0803.github.io/word-sprint/>
- 原始碼：<https://github.com/davelee0803/word-sprint>

## 平常怎麼更新

改完 `docs/` 裡的檔案後：

```powershell
git add .
git commit -m "Update site"
git push
```

等 1～2 分鐘，Pages 會自動重新建置。

> 這台電腦的 Git 安裝在 `C:\Program Files\Git\cmd`，如果終端機找不到 `git`，
> 先執行：
> ```powershell
> $env:Path = "C:\Program Files\Git\cmd;" + $env:Path
> ```

## 為什麼是 `/docs` 而不是 GitHub Actions

原本附的 `pages.yml` 需要 token 的 `workflow` 權限才能上傳，目前這組
GitHub CLI 憑證沒有該權限（`git push` 會被拒絕）。改成 `/docs` 分支發佈後：

- 不需要額外權限
- 不需要維護 workflow
- 一樣是「push 就自動更新」

## 設定 Google 登入

1. 到 [Google Cloud Console](https://console.cloud.google.com/) → **API 和服務 → 憑證**。
2. 建立 **OAuth 用戶端 ID** → 類型 **網頁應用程式**。
3. 「已授權的 JavaScript 來源」填：
   `https://davelee0803.github.io`
4. 「已授權的重新導向 URI」填：
   `https://davelee0803.github.io/word-sprint/`
   （要跟網址**完全一致**，包含結尾的 `/`）
5. 複製 Client ID，編輯 `docs/config.js`：

```js
googleClientId: "1234567890-xxxxxxxx.apps.googleusercontent.com",
```

6. commit + push，等 Pages 更新後按「Google 登入」即可。

> 前端解碼 `id_token` 只適合示範。若要當正式服務，請把 `id_token` 送到後端
> 驗證簽章與 `aud`，再發自己的 session（詳見 `design-system/auth-google-line.md`）。

## 本機測試（不用部署）

這台電腦沒有 Python / Node，所以附了一支 PowerShell 靜態伺服器：

```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```

然後開 <http://localhost:8080/>。

好處：

- `localStorage` 可以正常保存（`file://` 不行）
- Google OAuth 可以用 `http://localhost:8080/` 當重新導向 URI
  （Google 允許 localhost 使用 http）

## 檢查清單

- [ ] 網站用 https 開啟
- [ ] `docs/config.js` 的 Client ID 正確
- [ ] Google Console 的重新導向 URI 與實際網址一字不差
- [ ] 無痕視窗測試一次（排除舊快取）
- [ ] 手機上也開一次
