import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { app } from './app';

// Sign-in lives here so only the admin page loads it.
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
// Always show the account picker, so you never sign in with the wrong Google account by accident.
googleProvider.setCustomParameters({ prompt: 'select_account' });

const ADMIN_EMAILS = (import.meta.env.ADMIN_EMAILS || '')
  .split(',')
  .map(e => e.trim().toLowerCase())
  .filter(Boolean);

const isAdminEmail = (email) =>
  ADMIN_EMAILS.includes((email || '').toLowerCase());

// Same test as isAdmin() in firestore.rules: a verified email on the admin list.
export const isAdminUser = (user) =>
  !!user && user.emailVerified === true && isAdminEmail(user.email);

export const signInWithGoogle = () => signInWithPopup(auth, googleProvider);
export const signOutUser      = () => signOut(auth);
export const onAuthChange     = (cb) => onAuthStateChanged(auth, cb);
