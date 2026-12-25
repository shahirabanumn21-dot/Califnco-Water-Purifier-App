
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCDXXCgWiDYLoR-MfHL0Q0LZoJEmdXTlwM",
  authDomain: "califnco-7f9d8.firebaseapp.com",
  projectId: "califnco-7f9d8",
  storageBucket: "califnco-7f9d8.firebasestorage.app",
  messagingSenderId: "392016098255",
  appId: "1:392016098255:web:5c6948c16922e9e60b18ba",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
