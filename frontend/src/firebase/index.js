import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getFirestore } from 'firebase/firestore';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

const firebaseConfig = {
  apiKey:            import.meta.env.FIREBASE_API_KEY,
  authDomain:        import.meta.env.FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.FIREBASE_APP_ID,
  measurementId:     import.meta.env.FIREBASE_MEASUREMENT_ID,
};

export const app = initializeApp(firebaseConfig);

// App Check proves requests come from this site (sendMessage refuses calls without it); it must start before Firestore or Auth.
// Locally, set FIREBASE_APPCHECK_DEBUG_TOKEN=true and register the printed token under App Check > Apps > Manage debug tokens.
const appCheckKey = import.meta.env.FIREBASE_APPCHECK_SITE_KEY;
if (appCheckKey) {
  // Read only inside the DEV check, so a local production build never ships the token.
  if (import.meta.env.DEV) {
    const debugToken = String(import.meta.env.FIREBASE_APPCHECK_DEBUG_TOKEN ?? '').trim();
    if (debugToken && debugToken !== 'false') self.FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken === 'true' ? true : debugToken;
  }
  initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(appCheckKey), isTokenAutoRefreshEnabled: true });
}

// Must match the list limit in firestore.rules; public queries over it are refused.
export const PUBLIC_LIST_LIMIT = 200;

export const db             = getFirestore(app);
export const auth           = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
// Always show the account picker, so you never sign in with the wrong Google account by accident.
googleProvider.setCustomParameters({ prompt: 'select_account' });
