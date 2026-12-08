import { useEffect } from 'react';

let open = 0;

// True while any section holds edits that are not saved, so leaving it can ask first.
export const hasUnsaved = () => open > 0;

// Asks before the tab closes or reloads while a section has edits that are not saved.
const useUnsaved = (dirty) => {
  useEffect(() => {
    if (!dirty) return undefined;
    open += 1;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => { open -= 1; window.removeEventListener('beforeunload', warn); };
  }, [dirty]);
};

export default useUnsaved;
