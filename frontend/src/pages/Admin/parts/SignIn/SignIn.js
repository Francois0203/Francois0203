import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FcGoogle } from 'react-icons/fc';
import Backdrop from '../../../../components/Backdrop';
import Button from '../../../../components/Button';
import Logo from '../../../../components/Logo';
import { toast } from '../../../../components/Toast';
import { signInWithGoogle, signOutUser, isAdminUser } from '../../../../firebase/auth';
import { useCopy } from '../../../../content/copy/store';
import styles from './SignIn.module.css';

const CANCELLED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];

// The gate in front of the admin. firestore.rules is the real lock; this only keeps the screens out of sight.
const SignIn = () => {
  const site = useCopy('site');
  const [denied, setDenied] = useState(false);

  const [status, setStatus] = useState('idle');

  // The popup opens straight from the click, with nothing awaited first, so browsers allow it.
  const signIn = async () => {
    setDenied(false);
    setStatus('loading');
    try {
      const { user } = await signInWithGoogle();
      if (isAdminUser(user)) return;
      // An account that is not on the list is signed straight out again.
      await signOutUser().catch(() => {});
      setDenied(true);
      setStatus('idle');
    } catch (err) {
      setStatus('idle');
      if (!CANCELLED.includes(err?.code)) toast.error(site.signInFailed);
    }
  };

  return (
    <main className={styles.gate}>
      <Backdrop />
      <div className={`glass-panel ${styles.card}`}>
        <Logo size={40} />
        <h1 className={styles.title}>Admin</h1>
        <p className={styles.text}>Sign in with the Google account that owns this site.</p>
        <Button variant="primary" size="lg" icon={<FcGoogle />} status={status} onClick={signIn} className={styles.button}>
          Sign in with Google
        </Button>
        {denied && <p className={styles.denied} role="alert">{site.signInDenied}</p>}
        <Link to="/" className={styles.back}>Back to the site</Link>
      </div>
    </main>
  );
};

export default SignIn;
