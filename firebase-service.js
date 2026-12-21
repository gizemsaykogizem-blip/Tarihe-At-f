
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
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

// Kullanıcı girişi
export async function login(email, password) {
  return await signInWithEmailAndPassword(auth, email, password);
}

// Kullanıcı çıkışı
export async function logout() {
  return await signOut(auth);
}

// Oturum durumunu takip et
export function watchAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

// Yeni içerik kaydet
export async function addArticle(data) {
  return await addDoc(collection(db, "articles"), {
    ...data,
    createdAt: serverTimestamp()
  });
}

// İçerikleri getir
export async function getArticles() {
  const snapshot = await getDocs(collection(db, "articles"));
  return snapshot.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

// İçerik güncelle
export async function editArticle(id, data) {
  return await updateDoc(doc(db, "articles", id), data);
}

// İçerik sil
export async function removeArticle(id) {
  return await deleteDoc(doc(db, "articles", id));
}
