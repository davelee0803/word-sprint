# Google／LINE 登入機制拆解（以「學得快」為例）

> 結論：**可以，而且兩種都有。** 該站提供「Google 登入」「LINE 登入」「訪客登入」三種入口；
> 另有 Facebook、Apple 的按鈕程式碼，但目前顯示「安全升級維護中」，實際停用。

---

## 1. 實際觀察到的事實

| 項目 | 觀察結果 |
| --- | --- |
| Google | 使用 **Google OAuth 2.0 / OpenID Connect**，`response_type=id_token`，導向 `accounts.google.com` 官方頁面（不是彈出式 GIS 按鈕） |
| LINE | 使用 **LINE Login v2.1 OAuth** + **PKCE(S256)**，導向 `access.line.me`；在 LINE App 內建瀏覽器時改用 **LIFF SDK** |
| 後端 | 前端只負責跳轉，授權完成後把 token 交給 Cloudflare Worker 驗證、換 session |
| 訪客 | 免登入，資料只存在瀏覽器 `localStorage`，不列入排行榜 |
| 其他 | Facebook、Apple 有預留設定但停用 |

從原始碼可看到公開設定（**Client ID 是公開資訊，不是機密**）：

```
Google Client ID : 1033868027938-tudq6nuvo7onc3rc7i7b4lr8pgohv6oa.apps.googleusercontent.com
LINE Channel ID  : 2011959467
後端 API         : https://studyhub-edge-backend.jimmylee1020227.workers.dev
```

> ⚠️ 只有 **Client Secret / Channel Secret** 才是機密，而且**絕對不能放在前端**。
> 這類純前端網站（GitHub Pages）一定要有一個後端（Worker／Serverless Function）代為驗證。

---

## 2. Google 登入流程（該站做法）

```
使用者點「Google 登入」
        │
        ▼
前端產生 state、nonce，暫存在 sessionStorage
        │
        ▼
導向 https://accounts.google.com/o/oauth2/v2/auth
   ?client_id=...
   &redirect_uri=https://你的網域/learn5/
   &response_type=id_token
   &scope=email profile openid
   &nonce=...&state=...
        │
        ▼
Google 官方頁面登入 → 同意授權
        │
        ▼
重導回你的網址，id_token 放在「#」後面（hash）
        │
        ▼
前端解析 JWT 的 payload 拿到 email / 名稱 / 大頭貼
並把 id_token 送到後端驗證（簽章、aud、iss、exp、nonce）
        │
        ▼
後端建立自己的 session（HttpOnly Cookie 或 token）→ 完成登入
```

### 最小可用範例

```js
const CLIENT_ID = "你的-xxxx.apps.googleusercontent.com";
const REDIRECT_URI = location.origin + location.pathname;

function loginWithGoogle() {
  const state = crypto.randomUUID();
  const nonce = crypto.randomUUID();
  sessionStorage.setItem("oauth_state", state);
  sessionStorage.setItem("oauth_nonce", nonce);

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: "id_token",
    scope: "openid email profile",
    state,
    nonce,
    prompt: "select_account",
  });
  location.assign(url);
}

// 回到頁面後
function handleGoogleCallback() {
  const params = new URLSearchParams(location.hash.slice(1));
  const idToken = params.get("id_token");
  if (!idToken) return null;

  if (params.get("state") !== sessionStorage.getItem("oauth_state")) {
    throw new Error("state 不符，可能是 CSRF");
  }
  // 真正上線時：把 idToken 丟給後端驗證，不要只靠前端解碼
  const payload = JSON.parse(atob(idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
  return payload; // { email, name, picture, ... }
}
```

### 另一種更簡單的做法：Google Identity Services（GIS）

不想自己處理轉址，可以載入官方 SDK，用「一鍵登入」按鈕：

```html
<script src="https://accounts.google.com/gsi/client" async defer></script>

<div id="g_id_onload"
     data-client_id="你的-xxxx.apps.googleusercontent.com"
     data-callback="onGoogleCredential"
     data-auto_prompt="false"></div>
<div class="g_id_signin" data-type="standard" data-shape="pill"></div>

<script>
  async function onGoogleCredential(response) {
    // response.credential 就是 JWT id_token，送後端驗證
    await fetch("/api/auth/google", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credential: response.credential }),
    });
  }
</script>
```

**選哪個？**
- 想要「自己的按鈕樣式」→ 轉址流程（該站做法）。
- 想要「最快接好、由 Google 管 UI」→ GIS。

---

## 3. LINE 登入流程（該站做法）

```
使用者點「LINE 登入」
        │
        ├─ 若在 LINE App 內建瀏覽器 → 用 LIFF SDK（liff.login()）
        │
        ▼
一般瀏覽器：產生 state / nonce / code_verifier，算出 code_challenge
        │
        ▼
導向 https://access.line.me/oauth2/v2.1/authorize
   ?response_type=code
   &client_id=你的ChannelID
   &redirect_uri=...
   &state=...&nonce=...
   &scope=profile%20openid%20email
   &code_challenge=...&code_challenge_method=S256
        │
        ▼
LINE 授權完成 → 重導回你的網址，網址帶 ?code=...&state=...
        │
        ▼
前端把 code + code_verifier 送到後端
        │
        ▼
後端用 Channel Secret 向 https://api.line.me/oauth2/v2.1/token 換 access_token
再呼叫 https://api.line.me/v2/profile 取得 userId / displayName / pictureUrl
        │
        ▼
建立 session → 完成登入
```

### 最小可用範例

```js
const CHANNEL_ID = "你的 Channel ID";
const REDIRECT_URI = location.origin + location.pathname;

function base64url(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function loginWithLine() {
  const state = crypto.randomUUID();
  const nonce = crypto.randomUUID();
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(48)));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = base64url(digest);

  sessionStorage.setItem("line_state", state);
  sessionStorage.setItem("line_verifier", verifier);

  const url = new URL("https://access.line.me/oauth2/v2.1/authorize");
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: CHANNEL_ID,
    redirect_uri: REDIRECT_URI,
    state,
    nonce,
    scope: "profile openid email",
    code_challenge: challenge,
    code_challenge_method: "S256",
  });
  location.assign(url);
}
```

後端（Node 範例）：

```js
const body = new URLSearchParams({
  grant_type: "authorization_code",
  code,
  redirect_uri: REDIRECT_URI,
  client_id: CHANNEL_ID,
  client_secret: process.env.LINE_CHANNEL_SECRET, // 只放伺服器
  code_verifier: verifier,
});

const tokenRes = await fetch("https://api.line.me/oauth2/v2.1/token", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body,
});
const { access_token, id_token } = await tokenRes.json();

const profile = await fetch("https://api.line.me/v2/profile", {
  headers: { Authorization: `Bearer ${access_token}` },
}).then((r) => r.json());
// profile = { userId, displayName, pictureUrl, statusMessage }
```

### 在 LINE App 內建瀏覽器（LIFF）

LINE 的內建瀏覽器對一般 OAuth 轉址常常不穩，官方建議用 **LIFF**：

1. 到 LINE Developers 建立 LIFF App，取得 **LIFF ID**。
2. 在 `https://你的網域/liff.html` 引入：

```html
<script src="https://static.line-scdn.net/liff/edge/2/sdk.js"></script>
<script>
  await liff.init({ liffId: "你的-LIFF-ID" });
  if (!liff.isLoggedIn()) liff.login();
  const profile = await liff.getProfile();      // userId, displayName, pictureUrl
  const idToken = liff.getIDToken();            // 送後端驗證
</script>
```

3. 後端用 `https://api.line.me/oauth2/v2.1/verify` 驗證 ID token。

該站的做法是：**偵測到 LINE WebView 才動態載入 LIFF SDK**（避免一般瀏覽器首屏變慢），
其他情況走標準 OAuth + PKCE，兩條路最後都回到同一個後端驗證。

---

## 4. 上線前檢查清單

- [ ] **Secret 只放後端**（環境變數），前端只放 Client ID / Channel ID。
- [ ] 到 Google Cloud Console →「OAuth 同意畫面」填寫應用名稱、隱私權政策網址。
- [ ] 「已授權的重新導向 URI」要**逐字**相符（含結尾斜線、http/https）。
- [ ] LINE Developers → LIFF／Login channel 的 Callback URL 同樣要完全一致。
- [ ] 一定要驗證 `state`（防 CSRF）與 `nonce`（防重放）。
- [ ] 後端要驗證 token 的 **簽章、aud、iss、exp**，不要相信前端解碼結果。
- [ ] 用 HTTPS；`localStorage` 不要存長期敏感憑證，優先用 `HttpOnly` Cookie。
- [ ] 設定 **CSP**（該站有完整白名單）：
      `script-src` 允許 `accounts.google.com`、`static.line-scdn.net`；
      `frame-src` 允許 `accounts.google.com`、`access.line.me`；
      `connect-src` 允許 `api.line.me`、`www.googleapis.com`。
- [ ] 提供「訪客模式」與清楚的隱私權政策（該站有 Cookie 同意視窗）。
- [ ] 在 Facebook / Safari 內建瀏覽器要提示使用者「用外部瀏覽器開啟」。

---

## 5. 若你想「最快上線」

| 需求 | 建議 |
| --- | --- |
| 只有靜態網站（GitHub Pages） | 用 Firebase Authentication 或 Supabase Auth，兩者都支援 Google；LINE 需自建 |
| 已經有 Cloudflare | Cloudflare Workers + 自寫 OAuth callback（就是該站架構） |
| 只要 Google | Google Identity Services + 後端驗證 id_token，半天可完成 |
| 台灣使用者為主 | Google + LINE 兩者都放，訪客模式一定要有（降低註冊門檻） |
