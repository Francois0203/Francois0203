import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuth from './useAuth';
import { signInWithGoogle, signOutUser, isAdminUser } from '../firebase/auth';
import { toast } from '../components/Toast';
import { useCopy } from '../content/copy/store';

const TAPS = 5;
const WINDOW_MS = 3000;
const CANCELLED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

// The only way into admin: five taps on the footer copyright within three seconds. firestore.rules is the real lock.
const useSecretAdminEntry = () => {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const site = useCopy('site');
  const taps = useRef([]);
  const [goAdmin, setGoAdmin] = useState(false);

  // Wait until the app itself sees an admin, so /admin opens the panel and not the 404.
  useEffect(() => {
    if (goAdmin && isAdmin) { setGoAdmin(false); navigate('/admin'); }
  }, [goAdmin, isAdmin, navigate]);

  return () => {
    const now = Date.now();
    taps.current = [...taps.current.filter(t => now - t < WINDOW_MS), now];
    if (taps.current.length < TAPS) return;
    taps.current = [];
    if (isAdmin) { navigate('/admin'); return; }
    // Called straight from the tap, with nothing awaited first, so browsers allow the popup.
    signInWithGoogle()
      .then(async ({ user }) => {
        if (isAdminUser(user)) { setGoAdmin(true); return; }
        await signOutUser().catch(() => {});
        toast.info(site.signInDenied);
      })
      .catch((err) => {
        if (!CANCELLED.includes(err?.code)) toast.error(site.signInFailed);
      });
  };
};

export default useSecretAdminEntry;
