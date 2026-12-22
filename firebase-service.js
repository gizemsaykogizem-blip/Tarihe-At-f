import { firebaseConfig } from "./firebase-config.js";

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const configured = Boolean(
  firebaseConfig &&
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.appId
);

let app = null;
let auth = null;
let db = null;

if (configured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

const articlesRef = () => collection(db, "articles");

async function isEditorUser(user) {
  if (!user) return false;

  const editorDoc = await getDoc(
    doc(db, "editors", user.uid)
  );

  return editorDoc.exists() && editorDoc.data().active === true;
}

const TariheAtifFirebase = {
  isConfigured() {
    return configured;
  },

  observeAuth(callback) {
    if (!configured) return () => {};

    return onAuthStateChanged(auth, async user => {
      let isEditor = false;

      try {
        isEditor = await isEditorUser(user);
      } catch (error) {
        console.error("Editör kontrolü:", error);
      }

      callback({
        configured: true,
        user,
        isEditor
      });
    });
  },

  async ensureReaderSession() {
    // Anonim giriş etkinleştirildiğinde okuyucu oturumu açılacak.
    return auth.currentUser;
  },

  async fetchArticles(editorMode = false) {
    const q = editorMode
      ? articlesRef()
      : query(articlesRef(), where("status", "==", "published"));

    const snapshot = await getDocs(q);

    return snapshot.docs.map(item => ({
      id: item.id,
      ...item.data()
    }));
  },

  async fetchUserFavorites(uid) {
    const snapshot = await getDocs(
      collection(db, "users", uid, "favorites")
    );

    return snapshot.docs.map(item => item.id);
  },

  async setUserFavorite(uid, articleId, shouldAdd) {
    const favoriteRef = doc(
      db, "users", uid, "favorites", articleId
    );

    if (shouldAdd) {
      await setDoc(favoriteRef, {
        articleId,
        createdAt: serverTimestamp()
      });
    } else {
      await deleteDoc(favoriteRef);
    }
  },

  async signInEditor(email, password) {
    const result = await signInWithEmailAndPassword(
      auth, email, password
    );

    const allowed = await isEditorUser(result.user);

    if (!allowed) {
      await signOut(auth);
      throw new Error("Bu hesap editör olarak yetkilendirilmemiş.");
    }

    return result;
  },

  async signOut() {
    return signOut(auth);
  },

  async saveArticle(payload, editId = null) {
    if (editId) {
      return updateDoc(doc(db, "articles", editId), {
        ...payload,
        updatedAt: serverTimestamp()
      });
    }

    return addDoc(articlesRef(), {
      ...payload,
      createdAt: serverTimestamp()
    });
  },

  async updateArticleStatus(id, status) {
    return updateDoc(doc(db, "articles", id), {
      status,
      updatedAt: serverTimestamp()
    });
  },

  async deleteArticle(id) {
    return deleteDoc(doc(db, "articles", id));
  },

  async seedDemoArticles(items) {
    const snapshot = await getDocs(articlesRef());

    if (!snapshot.empty) return;

    for (const item of items) {
      await addDoc(articlesRef(), {
        ...item,
        status: "published",
        isDemo: true,
        createdAt: serverTimestamp()
      });
    }
  }
};

if (configured) {
  window.TariheAtifFirebase = TariheAtifFirebase;

  window.dispatchEvent(
    new Event("tarihe-atif-firebase-ready")
  );
}
