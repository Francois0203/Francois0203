import { useSyncExternalStore } from 'react';
import { onAuthChange, isAdminUser } from '../firebase/auth';

// Set only on a device where an admin was signed in, so a reload of /admin can wait for auth instead of flashing the 404.
const HINT_KEY = 'adminSession';

const readHint = () => {
  try { return localStorage.getItem(HINT_KEY) === '1'; } catch { return false; }
};

const writeHint = (on) => {
  try {
    if (on) localStorage.setItem(HINT_KEY, '1');
    else localStorage.removeItem(HINT_KEY);
  } catch { /* storage off: the 404 shows until auth answers */ }
};

// One auth listener for the whole app, so every component agrees on the same user at the same time.
let current; // undefined while Firebase is still checking
const listeners = new Set();
let started = false;

const subscribe = (fn) => {
  if (!started) {
    started = true;
    onAuthChange((user) => {
      current = user;
      writeHint(isAdminUser(user));
      listeners.forEach(l => l());
    });
  }
  listeners.add(fn);
  return () => listeners.delete(fn);
};

const snapshot = () => current;

const useAuth = () => {
  const user = useSyncExternalStore(subscribe, snapshot, snapshot);
  const loading = user === undefined;
  return {
    user: user ?? null,
    loading,
    isAdmin: !loading && isAdminUser(user),
    // True while auth loads on a device that last had an admin signed in.
    adminPending: loading && readHint(),
  };
};

export default useAuth;
