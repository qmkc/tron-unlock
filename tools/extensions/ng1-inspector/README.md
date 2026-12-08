# AngularJS Scope Inspector

一個獨立的 Chrome 擴充功能，從 DevTools 直接檢視 AngularJS（1.x）的 `$scope`
階層，並可直接編輯內容——類似早期的 Batarang / ng-inspector。

這個專案與 repo 根目錄的主專案（Tampermonkey script / Chrome extension）**完全獨立**：
有自己的 `package.json`、`pnpm-lock.yaml`、build/lint/format 設定，彼此不共用依賴也不共用
workspace；但依賴版本（preact/vite/`@crxjs/vite-plugin`/typescript）、`vite.config.ts` 的
寫法（`oxc.jsx.importSource`、`build.minify: false`）、`eslint.config.mjs` 的規則，都刻意
對齊根目錄主專案的慣例。

## 兩個介面

- **Elements 面板的「AngularJS Scope」側邊分頁** — 選取任何元素，自動顯示它的
  `scope()`（以及 `isolateScope()`，若與一般 scope 不同）。跟著 Elements 面板的選取走，
  也可以開啟每秒 auto-refresh。
- **獨立的「AngularJS」面板**（跟 Elements / Console / Sources 平行的頂層分頁）—
  左邊是從 `$rootScope` 往下展開的完整 scope 樹，右邊是選中節點的屬性，外加：
  - **Inspect in Elements** — 從樹上的任一 scope 節點反查並高亮對應的 DOM 元素
    （底層用 Chrome Command Line API 的 `inspect()`，跟 React/Redux DevTools「選取
    這個節點」用的是同一套機制）。
  - **Eval 列** — 直接對選中的 scope 執行任意 Angular 運算式（`scope.$eval(...)`），
    結果用跟其他地方一樣的檢視器顯示；下方保留最近 10 筆歷史可重新執行。

兩個介面共用同一套屬性檢視/編輯元件（`ScopeSection`/`ValueView`），行為完全一致：

- 屬性可直接編輯：
  - 布林值是 checkbox，點了立即套用。
  - 字串/數字點擊進入編輯，Enter、點外面(blur)都會自動送出；Esc 才是取消。
  - 每個可編輯的值（不只物件/陣列，字串/數字/布林/null/undefined 也有）旁都有一個鉛筆
    icon，可切換成 raw JSON 編輯——不受原本型別限制，例如可以把一個布林值直接改成
    `"test"`、`null`、或貼上一整個物件。
  - 會過濾掉 `$$` 開頭的 Angular 內部欄位與 `$parent`/`$root`，並標記循環參照/函式/DOM
    節點等不可編輯的佔位符，避免誤改到假資料。
  - 編輯會呼叫 `scope.$apply()`（或在 digest 中改用 `$evalAsync`）觸發畫面更新。
- 「Filter keys…」即時過濾最上層屬性名稱；「Copy」把目前（套用過濾後）的屬性以 JSON
  複製到剪貼簿——兩者看到的是同一份資料，過濾後 Copy 不會偷偷複製全部。
- auto-refresh 期間有變動的 top-level 欄位會短暫高亮。
- 所有圖示都是手畫的 inline SVG（`src/ui/components/icons.tsx`），不用 emoji 字元——
  不同平台的字型不會把它們畫成跟介面風格不搭的彩色 emoji；所有可點擊控制項都支援鍵盤
  （Enter/Space）操作與 focus 樣式。
- 介面文字（按鈕、標籤、placeholder、提示訊息）支援 i18n，走 Chrome 擴充功能內建的
  `chrome.i18n` + `_locales/<lang>/messages.json` 機制（見下方「i18n」一節），會自動
  跟隨瀏覽器語言，不需要額外做語言切換 UI。

## 開發

```bash
pnpm install --ignore-workspace   # 這個子專案故意不加入 repo 根目錄的 pnpm workspace
pnpm run dev                      # vite build --watch，輸出到 dist/
pnpm run build                    # 型別檢查 + 正式打包
pnpm run typecheck                # 只跑型別檢查
pnpm run lint                     # eslint
pnpm run lint:fix                 # eslint --fix
pnpm run format                   # prettier --write
pnpm run format:check             # prettier --check
```

> `--ignore-workspace` 很重要：repo 根目錄有 `pnpm-workspace.yaml`，即使它沒有宣告任何
> `packages:`，光是存在就會讓這裡的 `pnpm install` 想歸併進根目錄的 workspace/lockfile，
> 而不是在這個子目錄建立獨立的 `node_modules`。

## 載入到 Chrome

1. `pnpm install --ignore-workspace && pnpm run build`
2. 打開 `chrome://extensions`，開啟「開發人員模式」
3. 「載入未封裝項目」，選擇這個目錄底下的 `dist/`
4. 到任何有 AngularJS 1.x 的頁面打開 DevTools：
   - Elements 面板旁會多一個「AngularJS Scope」分頁（選取元素查看）
   - 頂層分頁列會多一個「AngularJS」（完整 scope 樹 + Eval + 反查元素）

## 原理

- `src/devtools/devtools.ts` 用 `chrome.devtools.panels.elements.createSidebarPane`
  註冊側邊分頁、用 `chrome.devtools.panels.create` 註冊獨立面板，分別指到
  `src/sidebar/sidebar.html` 與 `src/scope-panel/scope-panel.html`。
- `src/core/page-scripts.ts` 裡的函式會被 `.toString()` 成原始碼字串，再透過
  `chrome.devtools.inspectedWindow.eval` 丟進「被檢查的頁面」的 JS context 執行
  （不是這個擴充功能自己的 context）。因此這些函式必須完全自含：不能 import 任何
  東西，也不能依賴外層閉包變數——這也是為什麼 `vite.config.ts` 關掉 minify：保留
  這些函式被注入後的可讀性，方便除錯。
  - 單元素查詢（側邊分頁用）：`ng1InspectorScopeForElement`，用 `$0` 取得 Elements
    面板目前選取的節點。
  - 整棵樹的「形狀」（完整面板用）：`ng1InspectorScopeTreeShape` 只回傳 id + 子節點
    結構，不序列化屬性——選到哪個節點才用 `ng1InspectorScopePropertiesById` 另外抓，
    避免一次性序列化整棵樹拖垮大型頁面。
  - Eval 列：`ng1InspectorEvalOnScope` 呼叫 `scope.$eval(expression)`。
  - 反查元素：`ng1InspectorFindElementForScope` 掃過頁面上的元素比對 scope id，找到
    後呼叫 Command Line API 的 `inspect()` 切換 Elements 面板的選取。
- `src/core/` 是純邏輯 + 上述注入函式，不依賴 Preact；`src/ui/` 是共用的 Preact
  元件（`ValueView` 屬性檢視/編輯器、抽出來共用的 `ScopeSection`、`ScopeTree`、
  `EvalBar`、`icons.tsx`）。`src/sidebar/` 與 `src/scope-panel/` 各自只有版面相關的
  程式碼，實際的屬性檢視/編輯都是重用 `ui/` 底下的元件。

## i18n

介面文字走 Chrome 原生的 i18n 機制，不是自己刻的方案：

- 訊息放在 `public/_locales/<lang>/messages.json`（跟 `public/icons/` 一樣，build 時
  會原封不動複製到 `dist/` 根目錄——Chrome 在執行時直接讀這個目錄，跟 Vite 的
  bundling 無關）。目前有 `en`（`manifest.config.ts` 設的 `default_locale`，也是
  `__MSG_x__` 找不到對應語言時的 fallback）跟 `zh_TW`。
- `src/core/i18n.ts` 的 `t(key, substitutions?)` 包了一層 `chrome.i18n.getMessage`，
  在所有 Preact 元件、以及 `devtools.ts` 裡要顯示文字的地方使用。
- `manifest.config.ts` 的 `name`/`description` 用 `__MSG_appName__`/
  `__MSG_appDescription__` 佔位符，由 Chrome 在載入擴充功能時依瀏覽器語言解析，
  不是 build time 解析的（所以 `dist/manifest.json` 看到的仍是佔位符字串，這是
  正常現象）。
- **範圍限制**：`src/core/page-scripts.ts` 裡的函式是注入到「被檢查頁面」的 context
  執行，那個 context 不是這個擴充功能的頁面，`chrome.i18n` 在那裡不存在——所以這些
  函式回傳的錯誤訊息（例如「AngularJS was not found on this page.」）目前還是英文，
  沒有跟著語言切換。要做的話需要把這些函式改成回傳穩定的錯誤代碼，再由擴充功能自己
  的 context 翻譯，是一次獨立的小改動，這次沒有一起做。
- 新增語言：複製 `public/_locales/en/messages.json` 到新的語言資料夾，鍵值要跟
  `en`/`zh_TW` 完全對齊（兩邊目前鍵值相同，可以互相核對）。
