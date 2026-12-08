import { useEffect } from 'react';
import { sound } from '../audio';

const CHECK_MS = 70;
const FAST = 0.9;

// Leaves rustle, very softly, when the mouse sweeps fast through the crown of the tree with this class name.
// It listens from outside, so the particle canvas itself stays untouched. The sound engine spaces the rustles out.
const useRustle = (className) => {
  useEffect(() => {
    let at = 0, x = 0, y = 0;
    const onMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      const now = performance.now();
      const dt = now - at;
      if (dt < CHECK_MS) return;
      const speed = Math.hypot(e.clientX - x, e.clientY - y) / dt;
      at = now; x = e.clientX; y = e.clientY;
      if (speed < FAST || dt > 400) return;
      const box = document.querySelector(`.${CSS.escape(className)}`)?.getBoundingClientRect();
      if (!box) return;
      // The crown is the upper part of the picture; the trunk and the ground stay silent.
      const inCrown = x > box.left + box.width * 0.12 && x < box.right - box.width * 0.12 && y > box.top + box.height * 0.06 && y < box.top + box.height * 0.68;
      if (inCrown) sound.play('rustle');
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [className]);
};

export default useRustle;
