# 開發者說明（維護者）

純 HTML / CSS / JavaScript，不需要 Swift，也不需要 Mac。個人資料存在瀏覽器；全網評分榜使用 Firebase（Google 登入 + Firestore）。

## 檔案

| 檔案 | 用途 |
|---|---|
| `index.html` | 整個網站的畫面與邏輯 |
| `cloud.js` | 與 Firebase 溝通（登入、讀寫、名稱登記） |
| `firebase-config.js` | 你的 Firebase 專案設定（未填時為單機模式） |
| `firestore.rules` | 資料庫安全規則，需貼到 Firebase 主控台發布 |

## 1. 在 VS Code 本機執行
1. 安裝 VS Code 的 **Live Server** 擴充功能。
2. 用 VS Code 開啟這個資料夾，對 `index.html` 按右鍵 → Open with Live Server。
3. 不能直接雙擊開檔案（file://），否則 `cloud.js` 會被瀏覽器擋下。
4. 還沒設定 Firebase 時只有單機功能；要有全網評分榜請做下面的設定。

## 2. 設定 Firebase（免費方案即可開始）
1. 到 https://console.firebase.google.com 建立專案。
2. 專案設定 → 你的應用程式 → 新增 **Web 應用程式** → 複製 `firebaseConfig`，貼進 `firebase-config.js`。
3. Build → **Authentication** → Sign-in method → 啟用 **Google**。
4. Authentication → Settings → **Authorized domains**，加入：
   - `127.0.0.1`（Live Server 使用）
   - `你的帳號.github.io`（上架 GitHub Pages 後使用）
5. Build → **Firestore Database** → 建立資料庫 → 之後到 Rules 分頁，貼上 `firestore.rules` 的內容 → Publish。

## 3. 發布到 GitHub Pages
把檔案上傳到 GitHub repository 的根目錄，Settings → Pages → Deploy from a branch → `main` / root。之後更新只要覆蓋檔案，約一到兩分鐘生效。

## 資料結構
- `users/<使用者uid>` → `{ cats, items, displayName, sync, rev }`：個人資料，只有本人能讀寫。`rev` 是最後修改時間，用來判斷哪一邊較新。
- `shared/<使用者uid>` → `{ name, ts, cats: { <分類id>: { name, criteria, tiers, items: [{n, s, d}] } } }`：分享出去的評分榜，所有人可讀。
- `usernames/<小寫名稱>` → `{ uid, name }`（用文件 ID 保證名稱不重複）
- `friendReqs/<送出者uid>_<接收者uid>` → `{ from, to, fromName, ts }`：好友請求，只有雙方讀得到；雙方都能刪除（取消／拒絕）。
- `friendships/<兩個uid排序後用 _ 連接>` → `{ users: [uidA, uidB], ts }`：好友關係。規則要求建立時必須已有「對方寄給我」的請求，所以無法單方面加人；接受請求時用 batch 同時建立關係並刪除請求。
- `friendShared/<使用者uid>` → 結構同 `shared`，但只有本人和好友讀得到（規則用 `exists(friendships/…)` 判斷）。因為規則依賴好友關係，前端是「對每位好友各自 watch 一份文件」，不能整個集合查詢。
- 分類上的旗標：`cat.shared`＝分享到全網、`cat.fshared`＝分享給好友（隨個人資料一起同步）；`state.fsync` 記錄這台裝置用過好友分享，取消分享時才會把好友文件清空。

## 個人資料同步規則（index.html）
- 登入後監聽 `users/<uid>`，本機另存一份在 localStorage（含 `rev`、`cloudUid`）。
- 雲端沒有資料：上傳本機。第一次登入且本機有資料、雲端也有：依 id 合併後上傳。本機是空的：直接用雲端。
- 本機留有別的帳號的資料（`cloudUid` 不同）：以目前帳號的雲端為準，不合併，避免洩漏。
- 之後本機修改 2 秒後寫入；其他裝置的新版本（`rev` 較大）會直接取代本機。同時修改以最後一次為準。
- 登出前先確認寫入成功，再清空本機；寫入失敗則保留本機資料。
- 離線且快取為空的快照不會當成「雲端沒資料」，避免覆蓋。
- 單一文件上限 1 MiB；規則限制 100 個分類、4000 個項目。說明文字沒有字數上限，太長會讓寫入失敗。

## 更新時的注意事項
- 修改 `firestore.rules` 後，記得到 Firebase 主控台 Rules 分頁貼上並 Publish，repository 裡的檔案只是備份。
- 更新順序：**先到 Firebase 主控台發布新規則，再上傳網站**。網站先更新、規則還是舊版時，名稱登記與個人資料同步都會失敗（畫面會顯示「雲端儲存失敗」），但本機功能不受影響；規則先更新、網站還是舊版時沒有副作用。
- `firebaseConfig` 公開沒關係，真正的保護是安全規則。

---

使用者說明請見 [README.md](README.md)。

## 容量與費用（估算）
Firebase 免費方案（Spark）每日額度，來源：[Firestore quotas](https://docs.cloud.google.com/firestore/quotas)：讀取 50,000、寫入 20,000、刪除 20,000、儲存 1 GiB，對外傳輸每月 10 GiB。依 [Firebase 方案說明](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)，超過免費額度時，該產品在當月剩餘時間會被關閉，等於網站的雲端功能整個停擺，請當成硬上限。

以下是依目前程式的讀寫方式算出的粗估，不是實測：
- 每個訪客打開網站，會讀取全部 `shared` 與 `usernames` 文件，約 2×(分享人數) 次讀取；登入者再加 1 次讀取自己的 `users` 文件。
- 分享人數 20 → 每天約 1,250 位訪客；100 → 約 250；500 → 約 50。
- 每次修改約 1–2 次寫入（個人資料 + 已分享的分類），每天 20,000 次寫入夠數千次修改。
- 即時更新：每次有人更新 `shared`，每個開著網頁的人都會多讀 1 次。
- 同時在線人數本身沒有查到明確上限，實際瓶頸是上面的每日讀取額度，而且分享的人越多，每位訪客花的讀取越多。

要撐更多人的做法（尚未實作）：只在打開「全網評分榜」時才讀 `shared`；改成登記名稱時只讀一份文件，不再監聽整個 `usernames`；升級為 Blaze 方案並設定預算警示。
