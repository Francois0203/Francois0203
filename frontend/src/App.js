import { Suspense, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Loading, Home, Experience, Projects, About, Contact, Admin, NotFound, Privacy, Terms, Ui } from './pages';
import Shell from './components/Shell';
import Toaster from './components/Toast';
import { useThemeSetup, useAnimations } from './hooks';
import { metaFor, ADMIN_META } from './content/seo';

// The build gives each page its own title; this keeps it right after moving between pages.
const usePageTitle = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = (pathname === ADMIN_META.path ? ADMIN_META : metaFor(pathname)).title;
  }, [pathname]);
};

// Public pages share the Shell (backdrop, bar, footer). The admin is its own app frame. Any other address shows the not found page.
const App = () => {
  useThemeSetup();
  useAnimations();
  usePageTitle();

  return (
    <>
      <Routes>
        <Route element={<Shell />}>
          <Route path="/" element={<Home />} />
          <Route path="/experience" element={<Experience />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/about" element={<About />} />
          <Route path="/bio" element={<Navigate to="/about" replace />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/connect" element={<Navigate to="/contact" replace />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          {Ui && <Route path="/__ui" element={<Ui />} />}
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="/admin" element={<Suspense fallback={<Loading />}><Admin /></Suspense>} />
      </Routes>
      <Toaster />
    </>
  );
};

export default App;
