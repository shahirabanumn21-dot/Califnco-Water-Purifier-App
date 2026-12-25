
import { initializeApp } from 'firebase/app';
import {
  initializeAuth,
  getReactNativePersistence,
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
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

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const db = getFirestore(app);
