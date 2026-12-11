import { initializeApp, getApps, getApp } from "firebase/app";
import { Auth, browserLocalPersistence, browserSessionPersistence, getAuth, initializeAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Values come from .env.local (never committed). See .env.example.
// A Firebase web config is not a secret on its own; access is controlled by firestore.rules
// and by restricting the API key to your domains in Google Cloud Console.
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

if (!firebaseConfigured) {
  const msg =
    "Firebase config missing. Locally: copy .env.example to .env.local. On Vercel: add the NEXT_PUBLIC_FIREBASE_* variables in Project Settings > Environment Variables, then redeploy.";
  // Don't break the build (pages are pre-rendered on the server); fail loudly in the browser instead.
  if (typeof window !== "undefined") throw new Error(msg);
  console.warn(msg);
}

// Placeholders only let the server pre-render without config; no request is made with them.
const app = getApps().length
  ? getApp()
  : initializeApp(firebaseConfigured ? firebaseConfig : { ...firebaseConfig, apiKey: "build-placeholder", projectId: "build-placeholder" });

// In presentation mode each browser tab keeps its own sign-in, so the student, the wellbeing lead and a
// department can be open side by side. Real use keeps the normal shared, persistent sign-in.
const perTab = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
function makeAuth(): Auth {
  if (typeof window === "undefined") return getAuth(app);
  try {
    return initializeAuth(app, { persistence: perTab ? browserSessionPersistence : browserLocalPersistence });
  } catch {
    return getAuth(app);
  }
}
export const auth = makeAuth();
export const db = getFirestore(app);
