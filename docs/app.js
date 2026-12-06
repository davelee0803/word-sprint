/* ============================================================
   app.js —— 畫面、測驗流程、本機進度
   ============================================================ */
const UI = (() => {
  const els = {};
  const state = {
    view: "dashboard", // dashboard | quiz | result
    quiz: null,
    toastTimer: null,
  };

  /* ---------- 小工具 ---------- */

  const $ = (sel) => document.querySelector(sel);

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function todayKey() {
    return new Date().toISOString().slice(0, 10);
  }

  /* ---------- 登入狀態 ---------- */

  function uid() {
    const u = Auth.getUser();
    if (!u) return "guest";
    return u.email || u.userId || u.sub || (u.mode + ":demo");
  }

  function loadProgress() {
    try {
      return JSON.parse(localStorage.getItem("miniword:progress:" + uid()) || "null") || {
        learned: [], wrong: [], plays: 0, lastPlayed: "",
      };
    } catch {
      return { learned: [], wrong: [], plays: 0, lastPlayed: "" };
    }
  }

  function saveProgress(p) {
    try {
      localStorage.setItem("miniword:progress:" + uid(), JSON.stringify(p));
    } catch { /* 忽略 */ }
  }

  /* ---------- 版面 ---------- */

  function render() {
    const user = Auth.getUser();
    document.getElementById("screen-login").hidden = !!user;
    document.getElementById("screen-app").hidden = !user;
    document.getElementById("topbar").hidden = !user;

    if (!user) {
      renderLogin();
      return;
    }
    renderUserChip(user);
    renderMain();
  }

  function renderLogin() {
    const err = Auth.getError();
    const box = document.getElementById("login-error");
    if (err) {
      box.innerHTML = '<div class="login-note" style="background:#fef2f2;border-color:#ef4444;color:#991b1b">⚠️ ' + esc(err) + "</div>";
      box.hidden = false;
    } else {
      box.hidden = true;
    }
    document.getElementById("google-hint").textContent = Auth.isConfigured("google")
      ? "使用 Google 帳號登入"
      : "尚未設定 Client ID（點擊看設定步驟）";
    document.getElementById("line-hint").textContent = Auth.isConfigured("line")
      ? "使用 LINE 帳號登入"
      : "尚未設定 Channel ID（點擊看設定步驟）";
  }

  function renderUserChip(user) {
    const chip = document.getElementById("user-chip");
    const avatar = user.picture
      ? `<img src="${esc(user.picture)}" alt="" style="width:34px;height:34px;border-radius:50%;object-fit:cover;border:2px solid var(--ink)" />`
      : `<span style="width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--accent-soft);border:2px solid var(--ink);font-weight:900;font-size:.9rem">${esc((user.name || "訪")[0])}</span>`;

    const modeLabel = { google: "Google", line: "LINE", guest: "訪客" }[user.mode] || "帳號";
    chip.innerHTML = `${avatar}
      <span style="display:flex;flex-direction:column;line-height:1.2">
        <strong style="font-size:.86rem">${esc(user.name)}${user.demo ? "（示範）" : ""}</strong>
        <span class="dim" style="font-size:.7rem;font-weight:700">${esc(modeLabel)}登入${user.email ? "・" + esc(user.email) : ""}</span>
      </span>`;
  }

  /* ---------- 主畫面 ---------- */

  function renderMain() {
    if (state.view === "quiz" && state.quiz) return renderQuiz();
    if (state.view === "result") return renderResult();
    return renderDashboard();
  }

  function statCard(label, value, suffix, highlight) {
    return `<div class="card ${highlight ? "card--yellow" : "card--hover"}" style="padding:18px 20px">
      <div class="dim" style="font-size:.78rem;font-weight:800;letter-spacing:.02em">${esc(label)}</div>
      <div style="font-size:1.9rem;font-weight:900;letter-spacing:-.04em;margin-top:2px">${esc(value)}<span style="font-size:.9rem;font-weight:800"> ${esc(suffix || "")}</span></div>
    </div>`;
  }

  function renderDashboard() {
    const p = loadProgress();
    const learned = new Set(p.learned);
    const wrong = new Set(p.wrong);
    const pct = Math.round((learned.size / WORDS.length) * 100);

    document.getElementById("view").innerHTML = `
      <section class="section" style="padding-bottom:24px">
        <span class="badge badge-coral">● 每日 8 字・約 3 分鐘</span>
        <h1 class="display" style="margin-top:16px">今天，<br /><span class="accent-text">再多記 8 個</span>。</h1>
        <p class="muted" style="max-width:520px;margin-top:14px;font-size:1.02rem">
          選出正確的中文意思，答錯的單字會自動進入你的錯題本。進度存在這個瀏覽器裡，換裝置再登入同一個帳號就能同步。
        </p>
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:24px">
          <button class="btn btn-primary btn-lg" data-action="start">開始今日測驗</button>
          ${wrong.size ? `<button class="btn btn-secondary btn-lg" data-action="review">複習錯題（${wrong.size}）</button>` : ""}
          <button class="btn btn-gold btn-lg" data-action="browse">瀏覽單字庫</button>
        </div>
      </section>

      <section class="section" style="padding-top:0;padding-bottom:24px">
        <div class="grid-3">
          ${statCard("已學會", learned.size, "/ " + WORDS.length + " 字")}
          ${statCard("錯題本", wrong.size, "字", wrong.size > 0)}
          ${statCard("完成測驗", p.plays, "回")}
        </div>
      </section>

      <section class="section" style="padding-top:0">
        <div class="card" style="padding:22px 24px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
            <h2 style="font-size:1.05rem">學習進度</h2>
            <span class="badge badge-gold">${pct}%</span>
          </div>
          <div style="height:14px;margin-top:14px;background:var(--bg);border:2px solid var(--ink);border-radius:999px;overflow:hidden">
            <div style="height:100%;width:${pct}%;background:var(--accent);border-right:2px solid var(--ink);box-sizing:content-box"></div>
          </div>
          <p class="dim" style="margin-top:10px;font-size:.8rem;font-weight:700">
            共 ${WORDS.length} 個單字${p.lastPlayed ? "・上次練習：" + esc(p.lastPlayed) : ""}
          </p>
        </div>
      </section>
    `;
  }

  /* ---------- 測驗 ---------- */

  function startQuiz(pool) {
    const source = pool && pool.length >= 4 ? pool : WORDS;
    const picked = shuffle(source).slice(0, Math.min(8, source.length));
    const questions = picked.map((w) => {
      const distractors = shuffle(WORDS.filter((x) => x.id !== w.id)).slice(0, 3).map((x) => x.meaning);
      return {
        word: w,
        choices: shuffle([
          { text: w.meaning, correct: true },
          ...distractors.map((d) => ({ text: d, correct: false })),
        ]),
      };
    });
    state.quiz = { questions, i: 0, correct: 0, wrong: [], answered: false, picked: -1 };
    state.view = "quiz";
    renderMain();
  }

  function renderQuiz() {
    const q = state.quiz;
    const item = q.questions[q.i];
    const total = q.questions.length;
    const pct = Math.round((q.i / total) * 100);

    document.getElementById("view").innerHTML = `
      <section class="section" style="padding-bottom:20px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px">
          <span class="badge badge-coral">第 ${q.i + 1} / ${total} 題</span>
          <span class="badge badge-green">已答對 ${q.correct}</span>
        </div>
        <div style="height:12px;background:var(--bg);border:2px solid var(--ink);border-radius:999px;overflow:hidden">
          <div style="height:100%;width:${pct}%;background:var(--accent)"></div>
        </div>

        <div class="card" style="margin-top:20px;padding:26px 24px">
          <div style="display:flex;align-items:baseline;gap:10px">
            <h2 style="font-size:2rem;letter-spacing:-.03em">${esc(item.word.word)}</h2>
            <span class="badge">${esc(item.word.pos)}</span>
          </div>
          <p class="dim" style="font-size:.85rem;font-weight:700;margin-top:4px">請選出正確的中文意思</p>

          <div style="display:flex;flex-direction:column;gap:10px;margin-top:18px">
            ${item.choices.map((c, idx) => {
              let cls = "quiz-option";
              if (q.answered) {
                if (c.correct) cls += " is-correct";
                else if (idx === q.picked) cls += " is-wrong";
              } else if (idx === q.picked) {
                cls += " is-selected";
              }
              return `<button class="${cls}" data-action="answer" data-index="${idx}" ${q.answered ? "disabled" : ""}>
                <strong style="margin-right:8px">${"ABCD"[idx]}.</strong>${esc(c.text)}
              </button>`;
            }).join("")}
          </div>

          ${q.answered ? `
            <div style="margin-top:16px;padding:14px 16px;border-radius:16px;border:1.5px solid ${q.questions[q.i].wasCorrect ? "#54a87a" : "var(--accent)"};background:${q.questions[q.i].wasCorrect ? "#e8f6ed" : "var(--accent-soft)"};color:${q.questions[q.i].wasCorrect ? "#347650" : "var(--accent-text)"};font-size:.9rem;font-weight:700;line-height:1.6">
              ${q.questions[q.i].wasCorrect ? "✅ 答對了！" : "❌ 再記一次："}
              <strong>${esc(item.word.word)}</strong> = ${esc(item.word.meaning)}
            </div>
            <button class="btn btn-primary" style="width:100%;margin-top:14px" data-action="next">
              ${q.i + 1 === total ? "看成績 →" : "下一題 →"}
            </button>
          ` : ""}
        </div>

        <button class="btn btn-dashed" style="margin-top:16px" data-action="quit">← 先回首頁</button>
      </section>
    `;
  }

  function answer(index) {
    const q = state.quiz;
    if (!q || q.answered) return;
    const item = q.questions[q.i];
    const chosen = item.choices[index];
    q.answered = true;
    q.picked = index;
    item.wasCorrect = chosen.correct;

    const p = loadProgress();
    const learned = new Set(p.learned);
    const wrong = new Set(p.wrong);

    if (chosen.correct) {
      q.correct += 1;
      learned.add(item.word.id);
      wrong.delete(item.word.id);
      p.wrong = [...wrong];
    } else {
      q.wrong.push(item.word);
      wrong.add(item.word.id);
    }
    p.learned = [...learned];
    p.wrong = [...wrong];
    saveProgress(p);
    renderQuiz();
  }

  function next() {
    const q = state.quiz;
    if (q.i + 1 >= q.questions.length) return finish();
    q.i += 1;
    q.answered = false;
    q.picked = -1;
    renderQuiz();
  }

  function finish() {
    const q = state.quiz;
    const p = loadProgress();
    p.plays = (p.plays || 0) + 1;
    p.lastPlayed = todayKey();
    saveProgress(p);
    state.view = "result";
    renderMain();
  }

  function renderResult() {
    const q = state.quiz;
    const total = q.questions.length;
    const score = q.correct;
    const pct = Math.round((score / total) * 100);
    const msg =
      pct === 100 ? "完美！全部答對 🎉" :
      pct >= 75 ? "很穩，再練一次就變長期記憶了。" :
      pct >= 50 ? "有進步空間，錯題已經幫你收好了。" :
      "別擔心，錯題才是進步最快的地方。";

    document.getElementById("view").innerHTML = `
      <section class="section">
        <div class="card card--yellow" style="text-align:center;padding:32px 24px">
          <span class="badge badge-gold">本回成績</span>
          <div style="font-size:4rem;font-weight:900;letter-spacing:-.05em;line-height:1.1;margin-top:10px">${score}<span style="font-size:1.5rem;color:var(--muted)"> / ${total}</span></div>
          <p class="muted" style="font-weight:700;margin-top:6px">${msg}</p>
        </div>

        ${q.wrong.length ? `
          <div class="card" style="margin-top:20px;padding:22px 24px">
            <h3 style="font-size:1.05rem">${"❌"} 這次的錯題（${q.wrong.length}）</h3>
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:12px">
              ${q.wrong.map((w) => `
                <div style="display:flex;justify-content:space-between;gap:12px;padding:10px 14px;background:var(--accent-soft);border:1.5px solid #edc8b7;border-radius:12px">
                  <strong>${esc(w.word)}</strong>
                  <span class="muted" style="font-size:.9rem">${esc(w.meaning)}</span>
                </div>`).join("")}
            </div>
          </div>` : ""}

        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:22px">
          <button class="btn btn-primary btn-lg" data-action="start">再練一次</button>
          ${q.wrong.length ? `<button class="btn btn-secondary btn-lg" data-action="review">只練錯題</button>` : ""}
          <button class="btn btn-secondary btn-lg" data-action="home">回首頁</button>
        </div>
      </section>
    `;
  }

  /* ---------- 單字庫 ---------- */

  function renderBrowse() {
    document.getElementById("view").innerHTML = `
      <section class="section">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px">
          <h1 style="font-size:1.6rem">單字庫（${WORDS.length}）</h1>
          <button class="btn btn-secondary" data-action="home">← 回首頁</button>
        </div>
        <div class="grid-auto">
          ${WORDS.map((w) => `
            <div class="card card--hover" style="padding:16px 18px">
              <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
                <strong style="font-size:1.05rem">${esc(w.word)}</strong>
                <span class="badge">${esc(w.pos)}</span>
              </div>
              <p class="muted" style="font-size:.88rem;margin-top:6px">${esc(w.meaning)}</p>
            </div>`).join("")}
        </div>
      </section>
    `;
  }

  /* ---------- 設定說明 Modal ---------- */

  function displayRedirectUri() {
    const configured = (APP_CONFIG.redirectUri || "").trim();
    if (configured) return configured;
    if (/^https?:$/.test(location.protocol)) return location.origin + location.pathname;
    // 用 file:// 或桌面預覽開啟時，示範一個正式網址
    return "https://你的網域/index.html";
  }

  const SETUP_COPY = {
    google: {
      title: "設定 Google 登入",
      steps: [
        "到 <strong>Google Cloud Console</strong> →「API 和服務」→「憑證」。",
        "建立「OAuth 用戶端 ID」，類型選「網頁應用程式」。",
        "在「已授權的重新導向 URI」貼上：<br><code class='code-line'>" + esc(displayRedirectUri()) + "</code>",
        "把 Client ID 貼進 <code>config.js</code> 的 <code>googleClientId</code>。",
      ],
      note: "Client ID 是公開資訊，放前端沒問題；但 Client Secret 絕對不能放前端。",
    },
    line: {
      title: "設定 LINE 登入",
      steps: [
        "到 <strong>LINE Developers</strong> 建立 provider 與「LINE Login」channel。",
        "在 Callback URL 貼上：<br><code class='code-line'>" + esc(displayRedirectUri()) + "</code>",
        "把 Channel ID 貼進 <code>config.js</code> 的 <code>lineChannelId</code>。",
        "設定換 token 的後端網址 <code>lineBackendUrl</code>（見下一步）。",
      ],
      note: "LINE 的 Channel Secret 只能用來向 api.line.me 換 token，必須放在後端。",
    },
    "line-backend": {
      title: "LINE 需要一個小後端",
      steps: [
        "前端只會拿到 <code>code</code>，必須由後端用 Channel Secret 換 access_token。",
        "後端收到 <code>{ code, redirectUri, codeVerifier }</code> 後，POST 到 <code>https://api.line.me/oauth2/v2.1/token</code>。",
        "再用 access_token 呼叫 <code>https://api.line.me/v2/profile</code> 取得使用者資料。",
        "把 <code>lineBackendUrl</code> 指向你的端點即可（Cloudflare Worker、Vercel、Firebase Functions 都可以）。",
      ],
      note: "範例程式碼在 design-system/auth-google-line.md。",
    },
  };

  function openSetup(kind) {
    const copy = SETUP_COPY[kind] || SETUP_COPY.google;
    document.getElementById("setup-title").textContent = copy.title;
    document.getElementById("setup-body").innerHTML = `
      <ol style="padding-left:20px;display:flex;flex-direction:column;gap:12px;font-size:.9rem;line-height:1.65">
        ${copy.steps.map((s) => `<li>${s}</li>`).join("")}
      </ol>
      <p style="margin-top:16px;padding:12px 14px;border-radius:12px;background:var(--accent-soft);border:1.5px solid #edc8b7;color:var(--accent-text);font-size:.82rem;font-weight:700">
        💡 ${copy.note}
      </p>
      <p class="dim" style="margin-top:12px;font-size:.8rem">還沒設定好嗎？可以先按下面的「示範登入」把整個流程走一遍。</p>
    `;
    document.getElementById("setup-demo-btn").dataset.provider = kind === "line" || kind === "line-backend" ? "line" : "google";
    document.getElementById("setup-modal").hidden = false;
  }

  function closeSetup() {
    document.getElementById("setup-modal").hidden = true;
  }

  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => (el.hidden = true), 2600);
  }

  /* ---------- 事件 ---------- */

  function bind() {
    document.addEventListener("click", (e) => {
      const hit = e.target.closest("[data-action]");
      if (!hit) return;
      const action = hit.dataset.action;

      switch (action) {
        case "start": return startQuiz();
        case "review": {
          const p = loadProgress();
          const pool = WORDS.filter((w) => p.wrong.includes(w.id));
          if (pool.length < 4) return toast("錯題少於 4 個，先用全部單字練習吧！");
          return startQuiz(pool);
        }
        case "answer": return answer(Number(hit.dataset.index));
        case "next": return next();
        case "quit":
        case "home":
          state.view = "dashboard";
          state.quiz = null;
          return renderMain();
        case "browse": return renderBrowse();
        case "guest": return Auth.loginAsGuest();
        case "google": return Auth.loginWithGoogle();
        case "line": return Auth.loginWithLine();
        case "demo-login":
          closeSetup();
          return Auth.demoLogin(hit.dataset.provider || "google");
        case "logout": return Auth.logout();
        case "close-setup": return closeSetup();
        case "dismiss-error": Auth.clearError(); return renderLogin();
      }
    });

    document.getElementById("setup-modal").addEventListener("click", (e) => {
      if (e.target.id === "setup-modal") closeSetup();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeSetup();
    });
  }

  /* ---------- 啟動 ---------- */

  function onAuthChange() {
    state.view = "dashboard";
    state.quiz = null;
    render();
  }

  async function boot() {
    bind();
    if (location.protocol !== "http:" && location.protocol !== "https:") {
      document.getElementById("env-note").hidden = false;
    }
    await Auth.init();
    render();
    if (Auth.getError()) {
      // 顯示錯誤後清掉，避免重整一直跳
      setTimeout(() => Auth.clearError(), 100);
    }
  }

  return { boot, onAuthChange, openSetup, onAuthChanged: onAuthChange };
})();

document.addEventListener("DOMContentLoaded", () => UI.boot());
