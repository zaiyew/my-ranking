# 我的評分榜

純 HTML / CSS / JavaScript，不需要 Swift，也不需要 Mac。
個人資料存在瀏覽器；Global 分享用 Firebase（Google 登入 + Firestore）。

## 1. 在 VS Code 本機執行
1. 安裝 VS Code 的 **Live Server** 擴充功能。
2. 用 VS Code 開啟這個資料夾，對 `index.html` 按右鍵 → Open with Live Server。
3. 不能直接雙擊開檔案（file://），否則 `cloud.js` 會被瀏覽器擋下。
4. 這時候只有單機功能；要有 Global 請做下面的 Firebase 設定。

## 2. 設定 Firebase（免費方案即可開始）
1. 到 https://console.firebase.google.com 建立專案。
2. 專案設定 → 你的應用程式 → 新增 **Web 應用程式** → 複製 `firebaseConfig`，貼進 `firebase-config.js`。
3. Build → **Authentication** → Sign-in method → 啟用 **Google**。
4. Authentication → Settings → **Authorized domains**，加入：
   - `127.0.0.1`（Live Server 使用）
   - `你的帳號.github.io`（上架 GitHub Pages 後使用）
5. Build → **Firestore Database** → 建立資料庫 → 之後到 Rules 分頁，貼上 `firestore.rules` 的內容 → Publish。

## 3. 發布到 GitHub Pages
把整個資料夾上傳到 GitHub repository 的根目錄，Settings → Pages → Deploy from a branch → `main` / root。

## 資料結構
Firestore：`shared/<使用者uid>` → `{ name, ts, cats: { <分類id>: { name, criteria, items: [{n, s, d}] } } }`
