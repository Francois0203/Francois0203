import { useEffect, useState } from 'react';
import { subscribeStudioSites } from '../../../../firebase/admin';
import { toast } from '../../../../components/Toast';
import { ListSkeleton, LoadFailed } from '../../parts/Skeletons';
import formStyles from '../../AdminForms.module.css';

const SOURCE_LABEL = {
  'showcase.json': '.showcase.json',
  homepage: 'GitHub homepage field',
  firebaserc: '.firebaserc (derived)',
  none: 'nothing found',
};

// Read-only: these come from each client repo and are written by the sync script.
const StudioSection = () => {
  const [sites, setSites] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => subscribeStudioSites(
    (rows) => { setSites(rows); setLoaded(true); },
    (err) => { setFailed(err?.code || true); toast.error('Failed to load client sites'); },
  ), []);

  if (failed) return <LoadFailed why={failed} />;
  if (!loaded) return <ListSkeleton />;

  return (
    <div>
      <p className={formStyles.hint}>
        Read-only. These are the cards on the Projects page. To change a site, edit its repo's <code>.showcase.json</code>, then run the "Sync GitHub Projects to Firestore" workflow on GitHub.
      </p>

      {sites.length === 0 && <p className={`glass-well ${formStyles.empty}`}>Nothing synced yet. Run the sync workflow.</p>}

      <div className={formStyles.list}>
        {sites.map((s) => {
          const urls = s.sites ?? [];
          return (
            <div key={s.id} className={`glass-card ${formStyles.listRow}`}>
              <div className={formStyles.listRowContent}>
                <span className={formStyles.rowTitle}>{s.name}</span>
                <span className={formStyles.rowMeta}>
                  {[s.client, s.featured && 'featured', SOURCE_LABEL[s.source] ?? s.source, s.isPrivate && 'private repo'].filter(Boolean).join(', ')}
                </span>
                {urls.length === 0 && <span className={formStyles.rowMeta}>No live address found. Add a .showcase.json, or set the repo's Website field on GitHub.</span>}
                {urls.map(u => (
                  <span key={u.url} className={formStyles.rowMeta}>
                    {u.label}: <a href={u.url} target="_blank" rel="noopener noreferrer">{u.url}</a> ({u.reachable === false ? 'not responding' : 'online'})
                  </span>
                ))}
                {s.manifestError && <span className={formStyles.rowMeta}>Manifest problem: {s.manifestError}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default StudioSection;
