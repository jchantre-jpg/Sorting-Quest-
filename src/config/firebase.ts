// Firebase configuration and initialization
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDNxyxZslPWKALGJMU2RgL_EMrrDbNLbSI",
  authDomain: "sorting-quest.firebaseapp.com",
  projectId: "sorting-quest",
  storageBucket: "sorting-quest.firebasestorage.app",
  messagingSenderId: "311807128038",
  appId: "1:311807128038:web:e797297959c0a2e5faa627",
  measurementId: "G-WYRBZDHKS0"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const db = getFirestore(app);
export const auth = getAuth(app);

// Initialize Analytics (only in browser environment)
let analytics: ReturnType<typeof getAnalytics> | null = null;
if (typeof window !== 'undefined') {
  analytics = getAnalytics(app);
}
export { analytics };

export default app;

