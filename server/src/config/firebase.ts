import { initializeApp, applicationDefault, cert, getApps, type App } from 'firebase-admin/app';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { env } from './env.js';

let app: App | null = null;
let firestore: Firestore | null = null;
let auth: Auth | null = null;
let firebaseInitialized = false;
let initError: string | null = null;

try {
  if (getApps().length > 0) {
    app = getApps()[0];
    firebaseInitialized = true;
  } else if (env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    const parsed = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON);
    app = initializeApp({
      credential: cert(parsed),
      projectId: env.FIREBASE_PROJECT_ID || parsed.project_id,
    });
    firebaseInitialized = true;
  } else if (env.GOOGLE_APPLICATION_CREDENTIALS) {
    app = initializeApp({
      credential: applicationDefault(),
      projectId: env.FIREBASE_PROJECT_ID || undefined,
    });
    firebaseInitialized = true;
  } else if (env.NODE_ENV === 'production' && env.FIREBASE_PROJECT_ID) {
    // On Google Cloud Run, default service account credentials work automatically
    app = initializeApp({
      credential: applicationDefault(),
      projectId: env.FIREBASE_PROJECT_ID,
    });
    firebaseInitialized = true;
  }

  if (app) {
    firestore = getFirestore(app);
    auth = getAuth(app);
  }
} catch (err) {
  initError = err instanceof Error ? err.message : 'Unknown Firebase init error';
  console.warn('[Firebase] Admin SDK not initialized:', initError);
}

export function getFirebaseStatus() {
  return {
    configured: firebaseInitialized,
    projectId: env.FIREBASE_PROJECT_ID || null,
    error: initError,
  };
}

export function getDb(): Firestore | null {
  return firestore;
}

export function getAdminAuth(): Auth | null {
  return auth;
}
