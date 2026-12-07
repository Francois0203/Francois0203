import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { startSmoothScroll, jumpToTop, scrollToElement } from '../scroll/smooth';

// Momentum scroll for the public pages. A new page opens at the top, or at its #anchor when the link has one.
export const useSmoothScroll = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => startSmoothScroll(), []);

  useEffect(() => {
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (target) scrollToElement(target);
    else jumpToTop();
  }, [pathname, hash]);
};
