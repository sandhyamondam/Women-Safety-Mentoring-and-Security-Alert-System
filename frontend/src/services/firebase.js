import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyA8qb5aQfKKyI5dzSJKoXzhpqA7QFtdI5s",
  authDomain: "women-safety-system-df748.firebaseapp.com",
  projectId: "women-safety-system-df748",
  storageBucket: "women-safety-system-df748.firebasestorage.app",
  messagingSenderId: "972178166371",
  appId: "1:972178166371:web:35c013b2664fd73fbc5e56"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
