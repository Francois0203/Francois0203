import { useCallback, useEffect, useState } from 'react';

// Loads one list from the database and tracks loading, failure and a retry.
const useList = (load) => {
  const [state, setState] = useState({ items: null, failed: false });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    setState({ items: null, failed: false });
    load().then(
      (items) => { if (live) setState({ items, failed: false }); },
      () => { if (live) setState({ items: null, failed: true }); },
    );
    return () => { live = false; };
  }, [load, attempt]);

  const retry = useCallback(() => setAttempt(n => n + 1), []);
  return { items: state.items, failed: state.failed, loading: !state.items && !state.failed, retry };
};

export default useList;
