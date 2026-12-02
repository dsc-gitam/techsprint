import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyD688trZA3gTld1J_kzc8XrxGeBT9kn7Qw",
  authDomain: "techsprint-gitam.firebaseapp.com",
  projectId: "techsprint-gitam",
  storageBucket: "techsprint-gitam.firebasestorage.app",
  messagingSenderId: "867844819618",
  appId: "1:867844819618:web:9b9c31503e878da90325fb",
  measurementId: "G-X0TE85K7X5"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage };
