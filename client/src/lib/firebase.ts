
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey:  import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: "ai-trip-22055.firebaseapp.com",
  projectId: "ai-trip-22055",
  storageBucket: "ai-trip-22055.firebasestorage.app",
  messagingSenderId: "584498195785",
  appId: "1:584498195785:web:4987b068c2cb69c7363e98",
  measurementId: "G-9PYGEY6EF3"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const provider = new GoogleAuthProvider()

export {auth , provider}
