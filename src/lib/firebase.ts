import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyB3egWFDyYybxIumcUP1s3eG6UWb1wAx6w',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'learn-table-cb088.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'learn-table-cb088',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'learn-table-cb088.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '35903130651',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:35903130651:web:d5427300f45f9a844efcbe',
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const db = getFirestore(app);
