# 專案慣例

## 網頁設計風格（固定偏好）

所有新網頁一律採用 `design-system/` 內的 **Paper Brutalism** 風格，靈感來自
<https://goodlearn5.github.io/learn5/>：

- 奶油紙底 `#f8f3eb` + 24px 方格背景
- 海軍藍 `#17324d` 2～3px 粗邊框、圓角 16～28px
- 珊瑚橘 `#ef8354` 作為主要行動色，蛋黃黃 `#f7cf68` 作強調
- 硬邊位移陰影（`6px 6px 0`），不用模糊陰影
- 標題字重 900、負字距；中文 Noto Sans TC、英文 Plus Jakarta Sans

優先直接引用 `design-system/paper.css`，不要另創一套視覺語言。
元件用法見 `design-system/README.md`。

## 登入機制

新網站若需要登入，提供 **Google + LINE + 訪客模式** 三種入口，
實作方式與安全檢查見 `design-system/auth-google-line.md`。
