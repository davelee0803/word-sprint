# 單字衝刺站（Paper Brutalism 示範專案）

一個可直接開啟的單頁小應用，用來示範如何把 `design-system/` 的風格
與 **Google／LINE／訪客** 三種登入實際套進網站。

## 直接看

用瀏覽器打開 `index.html` 即可，不需要安裝任何東西。

- 按「訪客登入」馬上可以玩（進度存在瀏覽器）
- 按 Google／LINE 時，若還沒填設定，會跳出「設定步驟」說明
- 說明彈窗裡有「先用示範帳號體驗」，可以把登入後的流程走完

> ℹ️ 真正的 OAuth 登入需要 **http/https 網址**（本機 preview 的 `oc-preview://`
> 或 `file://` 無法註冊為重新導向 URI）。正式測試請用 GitHub Pages、
> `python -m http.server` 或任何靜態伺服器開啟。
>
> 另外，部分瀏覽器在 `file://` 下不會保存 `localStorage`，重新整理後進度會消失；
> 部署到 http(s) 後即可正常保存。

## 目錄

| 檔案 | 內容 |
| --- | --- |
| `index.html` | 版面：登入頁 + 主應用 + 設定說明 Modal |
| `paper.css` | 設計系統（複製自 `design-system/paper.css`） |
| `config.js` | **你唯一需要改的檔案**：填入 Client ID |
| `data.js` | 20 個單字，可換成自己的題庫或 API |
| `auth.js` | Google／LINE／訪客 登入邏輯 |
| `app.js` | 畫面渲染、測驗流程、進度儲存 |

## 啟用真正的 Google 登入（約 10 分鐘）

1. 到 [Google Cloud Console](https://console.cloud.google.com/) → 「API 和服務」→「憑證」。
2. 建立「OAuth 用戶端 ID」→ 應用程式類型選 **網頁應用程式**。
3. 「已授權的重新導向 URI」填入這個頁面的完整網址，例如：
   `https://你的帳號.github.io/專案/index.html`
4. 複製 Client ID，貼進 `config.js`：

```js
googleClientId: "1234567890-xxxxxxxx.apps.googleusercontent.com",
```

完成。按「Google 登入」就會跳轉到官方授權頁，回來後自動登入。

> ⚠️ 這個示範在前端解碼 id_token，**僅供教學**。正式上線要把 id_token
> 送到後端驗證簽章、`aud`、`iss`、`exp`，再發自己的 session。

## 啟用真正的 LINE 登入

LINE 比 Google 多一個步驟，因為換 token 需要 **Channel Secret**（不能放前端）。

1. 到 [LINE Developers](https://developers.line.biz/) 建立 provider 與 **LINE Login channel**。
2. Callback URL 填入與上面相同的完整網址。
3. 把 Channel ID 貼進 `config.js` 的 `lineChannelId`。
4. 建立一個小後端（Cloudflare Worker／Vercel／Firebase Functions 皆可），
   它接收 `{ code, redirectUri, codeVerifier }`，然後：
   - POST `https://api.line.me/oauth2/v2.1/token`（帶 `client_secret`）
   - GET `https://api.line.me/v2/profile`
   - 回傳 `{ displayName, userId, pictureUrl }`
5. 把後端網址填入 `lineBackendUrl`。

完整程式碼與流程圖請看 [`../design-system/auth-google-line.md`](../design-system/auth-google-line.md)。

## 設計備註

- 登入卡、按鈕、卡片、Modal 全部使用 `design-system` 的 class，沒有另創樣式。
- 硬陰影、粗邊框、方格紙背景都沿用同一組 CSS 變數。
- 想換色只要把 `<body class="theme-paper">` 改成 `theme-matcha`、`theme-soda` 等。

## 已實作的行為

- 答對／答錯即時回饋，錯題自動寫入錯題本（存在 `localStorage`）
- 「複習錯題」只抽錯題（少於 4 題時提示）
- 進度依帳號分開儲存（訪客與不同 Google／LINE 帳號互不干擾）
- 登出會回到登入頁
