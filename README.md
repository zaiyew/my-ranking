# 我的評分榜

替餐廳、動漫……任何東西打分數，系統會依分數自動排名，還能把你的評分榜分享出去，跟朋友比一比。

**網站：** https://juangsophia.github.io/my-ranking/

## 怎麼使用

1. **建立分類**：在「我的評分榜」按分類選單，選「＋ 新分類」，例如「餐廳」、「動漫」。
2. **寫評分標準**：在分類標題旁填一句話，例如「我是否會再訪這間餐廳」。
3. **新增項目**：按畫面下方的「▲ 新增項目」，輸入名稱、0–10 分和說明。分數可以到小數點後兩位，系統會自動排名；雙擊分數可以直接修改。
4. **自訂等級**：按「等級設定」，可以自己決定 S、A、B……的名稱和分數範圍。
5. **分享圖片**：按「分享圖片」，會產生一張排名海報，點圖片就能儲存，再貼到社群軟體。

### 跟朋友比較

- 用 Google 登入後，可以取一個不重複的顯示名稱（右上角點名稱 → 改名）。
- 按「分享到全網」，這個分類就會出現在「全網評分榜」，所有人都看得到分類名稱、評分標準、你的名稱和項目。不想分享時按「停止分享」。
- 在「全網評分榜」點開別人的評分榜，可以按「匯入品項與評分標準」，把品項放進自己的評分榜，再打自己的分數。
- 點別人的名稱，可以看他分享了哪些評分榜，以及他最高分和最低分的各兩個項目。

### 資料存在哪裡

- 你沒有分享的評分只存在**這個瀏覽器**，換裝置或清除瀏覽資料就會消失。請到「備份」頁定期複製備份文字。
- 分享出去的內容存在雲端，不受影響。

---

# 給開發者（維護者）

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
- `shared/<使用者uid>` → `{ name, ts, cats: { <分類id>: { name, criteria, tiers, items: [{n, s, d}] } } }`
- `usernames/<小寫名稱>` → `{ uid, name }`（用文件 ID 保證名稱不重複）

## 更新時的注意事項
- 修改 `firestore.rules` 後，記得到 Firebase 主控台 Rules 分頁貼上並 Publish，repository 裡的檔案只是備份。
- 規則和網站請盡量同一時間更新：規則先更新、網站還是舊版時，舊版的分享會被擋下；網站先更新、規則還是舊版時，名稱登記會失敗。
- `firebaseConfig` 公開沒關係，真正的保護是安全規則。
