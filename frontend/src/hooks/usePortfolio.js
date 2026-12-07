import { useEffect, useSyncExternalStore } from 'react';
import { setCopyOverrides } from '../content/copy/store';

// The public record is read once and shared, so the nav, the footer and the page all show the same data.
let state = { data: null, failed: false };
let started = false;
const listeners = new Set();

const set = (next) => { state = next; listeners.forEach(fn => fn()); };

const load = () => {
  started = true;
  // The database code is fetched here, after the first paint, so the page shell never waits for it.
  import('../firebase/firestore').then(({ getPortfolio, getCopy }) => {
    // The admin's own wording replaces the defaults as soon as it arrives.
    getCopy().then(setCopyOverrides).catch(() => {});
    return getPortfolio();
  }).then(
    d => set(d.failed.includes('personal') ? { data: null, failed: true } : { data: d, failed: false }),
    () => set({ data: null, failed: true }),
  );
};

const retry = () => { set({ data: null, failed: false }); load(); };
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const snapshot = () => state;

// `failed` is true when the main profile could not be read.
const usePortfolio = () => {
  const { data, failed } = useSyncExternalStore(subscribe, snapshot, snapshot);
  useEffect(() => { if (!started) load(); }, []);
  return { data, loading: !data && !failed, failed, retry };
};

export default usePortfolio;
