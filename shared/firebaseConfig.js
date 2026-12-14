// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API,
  authDomain: "viziproject.firebaseapp.com",
  projectId: "viziproject",
  storageBucket: "viziproject.firebasestorage.app",
  messagingSenderId: "1017042937324",
  appId: "1:1017042937324:web:033b936e0184b185baccc9",
  measurementId: "G-0C8LZ5ZCQL"
};

// Initialize Firebase once across Next.js SSR and HMR reloads.
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);

// Analytics relies on browser APIs, so initialize it only on the client when supported.
let analytics = null;
if (typeof window !== "undefined") {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  });
}

export { db, storage, analytics };
export default app;