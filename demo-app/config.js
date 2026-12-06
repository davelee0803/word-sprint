/* ============================================================
   設定檔：把下面三個值填成你自己的，就能真正登入。
   沒填也能用：會自動進入「示範登入」模式。
   ============================================================ */
window.APP_CONFIG = {
  // 1) Google：到 https://console.cloud.google.com → API 和服務 → 憑證
  //    建立「OAuth 用戶端 ID」→ 類型選「網頁應用程式」
  //    已授權的重新導向 URI 要填：https://你的網域/路徑/index.html
  googleClientId: "",

  // 2) LINE：到 https://developers.line.biz → 建立 LINE Login channel
  //    Callback URL 同樣要填上完整的 index.html 網址
  lineChannelId: "",

  // 3) LINE 換 token 的後端端點（Channel Secret 只能放在後端）
  //    沒填的話，LINE 登入會顯示「需要後端」的說明。
  lineBackendUrl: "",

  // 4) 登入完成後要回到哪個網址（留空 = 目前頁面）
  redirectUri: "",
};
