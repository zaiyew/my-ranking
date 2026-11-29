import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, setDoc, collection, onSnapshot, writeBatch, query, where, deleteDoc }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

// 還沒填設定時，維持單機模式（全網評分榜不會出現）
if (!firebaseConfig.apiKey.startsWith("YOUR_")) {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  // index.html 會透過 window.cloud 使用這些函式
  window.cloud = {
    signIn: () => signInWithPopup(auth, new GoogleAuthProvider()),
    signOut: () => signOut(auth),
    onUser: (cb) =>
      onAuthStateChanged(auth, (u) =>
        cb(u ? { uid: u.uid, name: u.displayName || "使用者" } : null)),
    // 每位使用者只有一份文件：shared/<uid>
    save: (uid, data) => setDoc(doc(db, "shared", uid), data),
    watch: (ok, err) =>
      onSnapshot(
        collection(db, "shared"),
        (snap) => ok(snap.docs.map((d) => ({ uid: d.id, data: d.data() }))),
        err
      ),

    // 個人資料：users/<uid>，只有本人能讀寫（見 firestore.rules）
    watchMine: (uid, ok, err) =>
      onSnapshot(
        doc(db, "users", uid),
        (snap) => ok(snap.exists() ? snap.data() : null, snap.metadata.hasPendingWrites, snap.metadata.fromCache),
        err
      ),
    saveMine: (uid, data) => setDoc(doc(db, "users", uid), data),

    // 使用者名稱不重複：每個名稱登記成 usernames/<小寫名稱>，同名只有第一個人能建立
    watchNames: (ok, err) =>
      onSnapshot(
        collection(db, "usernames"),
        (snap) => ok(snap.docs.map((d) => ({ key: d.id, uid: d.data().uid, name: d.data().name }))),
        err
      ),
    // 一次完成：刪掉舊名稱的登記，登記新名稱（任何一步失敗就全部不生效）
    changeName: async (uid, oldKey, newKey, newName) => {
      const batch = writeBatch(db);
      if (oldKey && oldKey !== newKey) batch.delete(doc(db, "usernames", oldKey));
      batch.set(doc(db, "usernames", newKey), { uid, name: newName });
      await batch.commit();
    },

    // ===== 好友功能 =====
    // friendReqs/<送出者>_<接收者>：好友請求；friendships/<兩人 uid 排序後用 _ 連起來>：好友關係；
    // friendShared/<uid>：只分享給好友的評分榜（只有本人和好友讀得到，見 firestore.rules）
    saveFriendBoard: (uid, data) => setDoc(doc(db, "friendShared", uid), data),
    watchFriendBoard: (uid, ok, err) =>
      onSnapshot(doc(db, "friendShared", uid), (s) => ok(s.exists() ? s.data() : null), err),
    watchFriendships: (uid, ok, err) =>
      onSnapshot(
        query(collection(db, "friendships"), where("users", "array-contains", uid)),
        (s) => ok(s.docs.map((d) => ({ id: d.id, users: d.data().users || [] }))),
        err
      ),
    watchRequests: (uid, ok, err) => {
      let inc = [], out = [];
      const map = (d) => ({ id: d.id, from: d.data().from, to: d.data().to, fromName: d.data().fromName || "" });
      const push = () => ok({ incoming: inc, outgoing: out });
      const u1 = onSnapshot(query(collection(db, "friendReqs"), where("to", "==", uid)),
        (s) => { inc = s.docs.map(map); push(); }, err);
      const u2 = onSnapshot(query(collection(db, "friendReqs"), where("from", "==", uid)),
        (s) => { out = s.docs.map(map); push(); }, err);
      return () => { u1(); u2(); };
    },
    sendRequest: (from, to, fromName) =>
      setDoc(doc(db, "friendReqs", from + "_" + to), { from, to, fromName, ts: Date.now() }),
    cancelRequest: (id) => deleteDoc(doc(db, "friendReqs", id)),
    // 接受請求：建立好友關係並刪掉請求，一次完成
    acceptRequest: (from, me) => {
      const users = [from, me].sort();
      const batch = writeBatch(db);
      batch.set(doc(db, "friendships", users.join("_")), { users, ts: Date.now() });
      batch.delete(doc(db, "friendReqs", from + "_" + me));
      return batch.commit();
    },
    removeFriend: (id) => deleteDoc(doc(db, "friendships", id)),
  };
  window.dispatchEvent(new Event("cloud-ready"));
}
