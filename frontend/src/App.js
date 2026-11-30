import { Suspense, useEffect, useRef } from 'react';
import { Routes, Route, Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { NotFound, Loading, Connect, Projects, Bio, Home, Admin, Privacy, Terms } from './pages';
import { ToastProvider, Backdrop } from './components';
import Nav from './components/Nav';
import Foot from './components/Foot';
import Intro from './components/Intro';
import { useThemeSetup, useAnimations, scrollPageTo } from './hooks';
import { useScrollReveal } from './hooks/useReveal';
import useMomentumScroll from './hooks/useMomentumScroll';
import { ContentProvider } from './context/ContentContext';
import { useNavPages } from './content/navigation';
import { metaFor, absoluteUrl, ADMIN_META } from './content/seo';
import useAuth from './hooks/useAuth';
import styles from './App.module.css';

const ScrollToTop = () => {
  const { pathname, hash, key } = useLocation();
  const navigationType = useNavigationType();
  const positions = useRef(new Map());

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useEffect(() => {
    let last = 0;
    const onScroll = () => {
      const now = performance.now();
      if (now - last < 200) return;
      last = now;
      positions.current.set(key, window.scrollY);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      positions.current.set(key, window.scrollY);
      window.removeEventListener('scroll', onScroll);
    };
  }, [key]);

  useEffect(() => {
    if (hash) {
      let timer = 0;
      let tries = 0;
      const land = () => {
        const target = document.querySelector(hash);
        if (target) { scrollPageTo(target, { immediate: true }); return; }
        tries += 1;
        if (tries < 50) timer = setTimeout(land, 90);
      };
      timer = setTimeout(land, 0);
      return () => clearTimeout(timer);
    }

    const restore = navigationType === 'POP' ? positions.current.get(key) ?? 0 : 0;
    scrollPageTo(restore, { immediate: true });
    if (restore === 0) return undefined;

    let timer = 0;
    let tries = 0;
    const settle = () => {
      if (Math.abs(window.scrollY - restore) > 2) scrollPageTo(restore, { immediate: true });
      tries += 1;
      if (tries < 10) timer = setTimeout(settle, 100);
    };
    timer = setTimeout(settle, 60);
    return () => clearTimeout(timer);
  }, [pathname, hash, key, navigationType]);

  return null;
};

// The build gives each route its own head; this keeps it right after in-app navigation.
const setHeadTag = (selector, create, attr, value) => {
  let tag = document.head.querySelector(selector);
  if (value == null) { tag?.remove(); return; }
  if (!tag) { tag = create(); document.head.appendChild(tag); }
  tag.setAttribute(attr, value);
};

const usePageMeta = (isAdmin) => {
  const { pathname } = useLocation();
  useEffect(() => {
    const page = isAdmin && pathname === ADMIN_META.path ? ADMIN_META : metaFor(pathname);
    const url = page.noindex ? null : absoluteUrl(page.path);
    document.title = page.title;
    const meta = (key, name) => () => Object.assign(document.createElement('meta'), { [key]: name });
    setHeadTag('meta[name="description"]', meta('name', 'description'), 'content', page.description ?? null);
    setHeadTag('meta[name="robots"]', meta('name', 'robots'), 'content', page.noindex ? 'noindex, nofollow' : null);
    setHeadTag('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), 'href', url);
  }, [pathname, isAdmin]);
};

// A lighter glide than the one in admin: quick enough that reveals fire where the eye already is.
const PAGE_FEEL = { lerp: 0.1, wheelMultiplier: 1.05 };

const AppLayout = () => {
  const links = useNavPages();
  const { pathname } = useLocation();
  useScrollReveal();
  useMomentumScroll({ feel: PAGE_FEEL });

  return (
    <ContentProvider>
      <Intro />

      <div className={styles.app}>
        <Nav links={links} />

        <main className={styles.main}>
          <Suspense fallback={<Loading />}>
            <div key={pathname} className={styles.route}>
              <Outlet />
            </div>
          </Suspense>
        </main>

        <Foot />
      </div>
    </ContentProvider>
  );
};

const App = () => {
  const { isAdmin, adminPending } = useAuth();
  useThemeSetup();
  useAnimations();
  usePageMeta(isAdmin);

  return (
    <ToastProvider>
      <Backdrop />
      <ScrollToTop />

      <Suspense fallback={<Loading />}>
        <Routes>
          {/* Only routed for an admin; everyone else falls through to the ordinary 404 below. */}
          {(isAdmin || adminPending) && <Route path="/admin" element={isAdmin ? <Admin /> : <Loading />} />}

          <Route path="/" element={<AppLayout />}>
            <Route index element={<Home />} />
            <Route path="bio" element={<Bio />} />
            <Route path="projects" element={<Projects />} />
            <Route path="connect" element={<Connect />} />
            <Route path="privacy" element={<Privacy />} />
            <Route path="terms" element={<Terms />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </ToastProvider>
  );
};

export default App;
