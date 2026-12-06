/* ============================================================
   auth.js —— Google / LINE / 訪客 三種登入
   • Google：OIDC 轉址流程（response_type=id_token）
   • LINE  ：OAuth 2.1 + PKCE，code 交給後端換 token
   • 訪客  ：只存 localStorage
   注意：前端解碼 id_token 僅供示範，正式上線一定要由後端驗證簽章。
   ============================================================ */
const Auth = (() => {
  const USER_KEY = "miniword:user";
  const G_STATE = "miniword:g_state";
  const G_NONCE = "miniword:g_nonce";
  const L_STATE = "miniword:l_state";
  const L_VERIFIER = "miniword:l_verifier";

  let user = null;
  let pendingError = null;

  function redirectUri() {
    return APP_CONFIG.redirectUri || location.origin + location.pathname;
  }

  function config(provider) {
    if (provider === "google") return !!(APP_CONFIG.googleClientId || "").trim();
    if (provider === "line") return !!(APP_CONFIG.lineChannelId || "").trim();
    return false;
  }

  /* ---------- 工具 ---------- */

  function b64urlToJson(part) {
    const s = part.replace(/-/g, "+").replace(/_/g, "/");
    const pad = s.length % 4 ? "=".repeat(4 - (s.length % 4)) : "";
    const bytes = Uint8Array.from(atob(s + pad), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function decodeJwt(token) {
    try {
      return b64urlToJson(String(token).split(".")[1] || "");
    } catch {
      return null;
    }
  }

  function randomString(bytes = 32) {
    const arr = crypto.getRandomValues(new Uint8Array(bytes));
    return Array.from(arr, (b) => ("0" + b.toString(16)).slice(-2)).join("");
  }

  function base64url(buffer) {
    return btoa(String.fromCharCode(...new Uint8Array(buffer)))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  }

  async function sha256(text) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  }

  /* ---------- 使用者狀態 ---------- */

  function load() {
    try {
      user = JSON.parse(localStorage.getItem(USER_KEY) || "null");
      if (!user) {
        const demo = localStorage.getItem("miniword:demo_user");
        if (demo) user = JSON.parse(demo);
      }
    } catch {
      user = null;
    }
    return user;
  }

  function save(u) {
    user = u;
    try {
      if (u) {
        localStorage.setItem(USER_KEY, JSON.stringify(u));
        localStorage.removeItem("miniword:demo_user");
      } else {
        localStorage.removeItem(USER_KEY);
      }
    } catch { /* 無痕模式可能失敗，忽略 */ }
  }

  /* ---------- Google ---------- */

  function loginWithGoogle() {
    if (!config("google")) {
      UI.openSetup("google");
      return;
    }
    const state = randomString(16);
    const nonce = randomString(16);
    sessionStorage.setItem(G_STATE, state);
    sessionStorage.setItem(G_NONCE, nonce);

    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({
      client_id: APP_CONFIG.googleClientId.trim(),
      redirect_uri: redirectUri(),
      response_type: "id_token",
      scope: "openid email profile",
      state,
      nonce,
      prompt: "select_account",
    }).toString();
    location.assign(url);
  }

  function consumeGoogle() {
    const hash = new URLSearchParams(location.hash.replace(/^#/, ""));
    if (!hash.has("id_token")) return false;

    const idToken = hash.get("id_token");
    const state = hash.get("state");
    const expected = sessionStorage.getItem(G_STATE);
    sessionStorage.removeItem(G_STATE);
    sessionStorage.removeItem(G_NONCE);

    if (!expected || state !== expected) {
      pendingError = "登入驗證失敗（state 不符），請再試一次。";
      history.replaceState(null, "", location.pathname);
      return false;
    }

    const p = decodeJwt(idToken) || {};
    save({
      mode: "google",
      name: p.name || (p.email || "").split("@")[0] || "Google 使用者",
      email: p.email || "",
      picture: p.picture || "",
      sub: p.sub || "",
    });
    history.replaceState(null, "", location.pathname);
    return true;
  }

  /* ---------- LINE ---------- */

  async function loginWithLine() {
    if (!config("line")) {
      UI.openSetup("line");
      return;
    }
    if (!APP_CONFIG.lineBackendUrl) {
      UI.openSetup("line-backend");
      return;
    }

    const state = randomString(16);
    const nonce = randomString(16);
    const verifier = base64url(crypto.getRandomValues(new Uint8Array(48)));
    const challenge = base64url(await sha256(verifier));

    sessionStorage.setItem(L_STATE, state);
    sessionStorage.setItem(L_VERIFIER, verifier);

    const url = new URL("https://access.line.me/oauth2/v2.1/authorize");
    url.search = new URLSearchParams({
      response_type: "code",
      client_id: APP_CONFIG.lineChannelId.trim(),
      redirect_uri: redirectUri(),
      state,
      nonce,
      scope: "profile openid email",
      code_challenge: challenge,
      code_challenge_method: "S256",
    }).toString();
    location.assign(url);
  }

  async function consumeLine() {
    const params = new URLSearchParams(location.search);
    const code = params.get("code");
    if (!code) return false;

    const state = params.get("state");
    const expected = sessionStorage.getItem(L_STATE);
    const verifier = sessionStorage.getItem(L_VERIFIER);
    sessionStorage.removeItem(L_STATE);
    sessionStorage.removeItem(L_VERIFIER);
    history.replaceState(null, "", location.pathname);

    if (!expected || state !== expected || !verifier) {
      pendingError = "LINE 登入驗證失敗（state 不符），請再試一次。";
      return false;
    }
    if (!APP_CONFIG.lineBackendUrl) {
      pendingError = "已取得 LINE 授權碼，但尚未設定後端，無法完成登入。";
      return false;
    }

    try {
      const res = await fetch(APP_CONFIG.lineBackendUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, redirectUri: redirectUri(), codeVerifier: verifier }),
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      save({
        mode: "line",
        name: data.displayName || "LINE 使用者",
        userId: data.userId || "",
        email: data.email || "",
        picture: data.pictureUrl || "",
      });
      return true;
    } catch (err) {
      pendingError = "LINE 登入失敗：" + err.message;
      return false;
    }
  }

  /* ---------- 訪客 / 示範 ---------- */

  function loginAsGuest() {
    save({ mode: "guest", name: "訪客", guest: true });
    UI.onAuthChange();
  }

  function demoLogin(provider) {
    save({
      mode: provider,
      demo: true,
      name: provider === "line" ? "LINE 示範帳號" : "Google 示範帳號",
      email: provider === "line" ? "demo@line.local" : "demo@gmail.local",
    });
    UI.onAuthChange();
  }

  function logout() {
    save(null);
    pendingError = null;
    UI.onAuthChange();
  }

  /* ---------- 初始化 ---------- */

  async function init() {
    if (window.location.hash.includes("id_token")) consumeGoogle();
    else if (new URLSearchParams(location.search).has("code")) await consumeLine();
    load();
    return user;
  }

  return {
    init,
    getUser: () => user,
    getError: () => pendingError,
    clearError: () => { pendingError = null; },
    isConfigured: config,
    loginWithGoogle,
    loginWithLine,
    loginAsGuest,
    demoLogin,
    logout,
    decodeJwt,
  };
})();
