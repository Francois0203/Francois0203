import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import Backdrop from '../Backdrop';
import Nav from '../Nav';
import Footer from '../Footer';
import Loading from '../../pages/Loading';
import { useSmoothScroll } from '../../hooks';
import { useCopy } from '../../content/copy/store';
import styles from './Shell.module.css';

// The frame around every public page: the backdrop, the glass bar, the page itself and the footer.
const Shell = () => {
  const words = useCopy('a11y');
  useSmoothScroll();
  return (
    <>
      <Backdrop />
      <a className={styles.skip} href="#content">{words.skip}</a>
      <Nav />
      <main id="content" className={styles.main} tabIndex={-1}>
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </>
  );
};

export default Shell;
