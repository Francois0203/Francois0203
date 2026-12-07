import { useRef } from 'react';

const TAPS = 5;
const WINDOW_MS = 3000;

// The hidden way into admin: five quick taps on the footer line. The sign-in and firestore.rules are the real lock.
const useSecretAdminEntry = () => {
  const taps = useRef([]);

  return () => {
    const now = Date.now();
    taps.current = [...taps.current.filter(t => now - t < WINDOW_MS), now];
    if (taps.current.length < TAPS) return;
    taps.current = [];
    // A full page load: public pages carry a tighter security policy that sign-in cannot run under.
    window.location.assign('/admin');
  };
};

export default useSecretAdminEntry;
