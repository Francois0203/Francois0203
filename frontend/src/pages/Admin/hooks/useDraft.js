import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from '../../../components/Toast';
import useUnsaved from './useUnsaved';

// An editable copy of live data. While it has unsaved edits, incoming updates never overwrite it.
// `subscribe` and `toForm` must be stable (defined outside the component). `failed` holds the error code when there is one.
const useDraft = (subscribe, toForm, what) => {
  const [form, setForm] = useState(() => toForm(undefined));
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [dirty, setDirty] = useState(false);
  const dirtyRef = useRef(false);
  const latest = useRef(undefined);
  useUnsaved(dirty);

  useEffect(() => subscribe(
    (data) => {
      latest.current = data;
      if (!dirtyRef.current) setForm(toForm(data));
      setLoaded(true);
    },
    // A failed load never becomes an empty form: saving that would wipe what is stored.
    (err) => { setFailed(err?.code || true); toast.error(`Failed to load ${what}`); },
  ), [subscribe, toForm, what]);

  const change = useCallback((updater) => {
    dirtyRef.current = true;
    setDirty(true);
    setForm(updater);
  }, []);

  const saved = useCallback(() => { dirtyRef.current = false; setDirty(false); }, []);

  // Throws the edits away and shows what is stored.
  const discard = useCallback(() => {
    dirtyRef.current = false;
    setDirty(false);
    setForm(toForm(latest.current));
  }, [toForm]);

  return { form, change, loaded, failed, dirty, saved, discard };
};

export default useDraft;
