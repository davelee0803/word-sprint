# 「學得快」風格設計系統

這個資料夾把 <https://goodlearn5.github.io/learn5/> 的視覺風格整理成可重複使用的版本，
以後做新網頁直接複製 `paper.css` 就能沿用同樣的質感。

## 這是什麼風格？

**Paper Brutalism（紙張粗獷風）** — 奶油色紙底 + 海軍藍粗框 + 珊瑚橘重點色 + 硬邊位移陰影，
搭配超粗字重與圓角卡片，看起來像「高質感的手帳／參考書」，而不是冷冰冰的 SaaS 後台。

## 檔案

| 檔案 | 用途 |
| --- | --- |
| `index.html` | 範例頁：Hero、卡片、按鈕、測驗選項、Modal、登入卡、主題切換 |
| `paper.css` | 設計系統本體（色彩變數 + 元件樣式 + 8 套主題） |
| `auth-google-line.md` | Google／LINE 登入機制拆解與實作範例 |

用瀏覽器打開 `index.html` 就能看到效果。

## 設計 Token

```css
/* 顏色 */
--bg:      #f8f3eb;  /* 紙張底色 */
--card:    #fffdf9;  /* 卡片紙白 */
--ink:     #17324d;  /* 海軍藍：文字與所有邊框 */
--accent:  #ef8354;  /* 珊瑚橘：主要行動 */
--accent-dark: #d76740; /* 按鈕立體厚底 */
--highlight:   #f7cf68; /* 蛋黃黃：重點提示 */
--line:    #e8ded0;  /* 紙張分隔線 */

/* 圓角 */
--r-sm: 12px;  --r-md: 16px;  --r-lg: 20px;  --r-xl: 28px;  --r-full: 9999px;

/* 陰影（重點：不用模糊，用實色位移） */
--shadow-card: 6px 6px 0 var(--ink);
--shadow-card-lg: 10px 10px 0 var(--ink);
--shadow-card-yellow: 8px 8px 0 var(--highlight);
--shadow-btn: 3px 3px 0 var(--ink);

/* 字體 */
--font-sans: "Plus Jakarta Sans", "Noto Sans TC", ...;
```

## 五個必守規則

1. **背景永遠是 24px 方格紙**
   ```css
   background-image:
     linear-gradient(rgba(23,50,77,.045) 1px, transparent 1px),
     linear-gradient(90deg, rgba(23,50,77,.045) 1px, transparent 1px);
   background-size: 24px 24px;
   ```

2. **邊框一律 2～3px 實線海軍藍**，圓角 16～28px。不要用灰色細線。

3. **陰影是實色位移，不是模糊**
   - 卡片：`6px 6px 0 #17324d`
   - 重點卡：`8px 8px 0 #f7cf68`
   - 按鈕：`3px 3px 0 #17324d`
   - 按下時：`translate(2px,2px)` + 陰影縮成 1px（「壓下去」的手感）

4. **字要超級粗**：標題 `font-weight: 900`、`letter-spacing: -0.03em ~ -0.045em`。
   中文用 Noto Sans TC，英文用 Plus Jakarta Sans。

5. **顏色只用四種角色**：海軍藍（結構）、紙白（表面）、珊瑚橘（行動）、蛋黃黃（強調）。
   科目色（國文／英語／數學／自然／社會）只用在卡片底色，不能拿來當按鈕主色。

## 常用元件

```html
<link rel="stylesheet" href="paper.css" />
<body class="theme-paper">

<!-- 卡片 -->
<div class="card card--hover">…</div>
<div class="card card--yellow">…</div>   <!-- 黃色硬陰影重點卡 -->

<!-- 按鈕 -->
<button class="btn btn-primary">主要行動</button>
<button class="btn btn-secondary">次要</button>
<button class="btn btn-gold">重點</button>
<button class="btn btn-dashed">訪客／低承諾</button>

<!-- 標籤 -->
<span class="badge badge-coral">公告</span>

<!-- 測驗選項 -->
<button class="quiz-option is-selected">B. …</button>

<!-- 登入 -->
<div class="login-card"> … <button class="btn btn-google"> … </button>
  <button class="btn btn-line"> … </button></div>
```

## 八套主題

改 `body` 的 class 即可整站換色：

`theme-paper`（經典）、`theme-matcha`（抹茶）、`theme-soda`（蘇打藍）、
`theme-sakura`（櫻花）、`theme-lavender`（薰衣草）、`theme-lemon`（檸檬）、
`theme-oat`（燕麥）、`theme-glacier`（冰川）。

## 無障礙與細節

- 所有互動元素都有 `:focus-visible` 珊瑚橘外框。
- 手機版 `input` 字級至少 16px，避免 iOS 自動放大。
- 支援 `prefers-reduced-motion`。
- 觸控區至少 44×44px。

## 參考

- 原始網站：<https://goodlearn5.github.io/learn5/>
- 登入機制細節：見 [`auth-google-line.md`](./auth-google-line.md)
