import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, setDoc, collection, onSnapshot }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

// 還沒填設定時，維持單機模式（Global 不會出現）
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
  };
  window.dispatchEvent(new Event("cloud-ready"));
}
