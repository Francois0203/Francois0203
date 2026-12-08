import { useState, useEffect } from 'react';
import { MdDeleteOutline, MdOpenInNew } from 'react-icons/md';
import { subscribeGitHubProjects, deleteGitHubProject, reorderCollection } from '../../../../firebase/admin';
import { toast } from '../../../../components/Toast';
import KebabMenu from '../../../../components/KebabMenu';
import { SortableList, DragHandle, moveItems } from '../../parts/Sortable';
import { ListSkeleton, LoadFailed } from '../../parts/Skeletons';
import formStyles from '../../AdminForms.module.css';

const GitHubSection = () => {
  const [projects, setProjects] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => subscribeGitHubProjects(
    (rows) => { setProjects(rows); setLoaded(true); },
    (err) => { setFailed(err?.code || true); toast.error('Failed to load GitHub projects'); },
  ), []);

  const handleReorder = async (next) => {
    const before = projects;
    setProjects(next);
    try {
      await reorderCollection('githubProjects', next.map(p => p.id));
    } catch {
      setProjects(before);
      toast.error('Failed to save the project order');
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}" from the portfolio?`)) return;
    try {
      await deleteGitHubProject(p.id);
      toast.success(`${p.name} removed`);
    } catch {
      toast.error('Failed to remove the project');
    }
  };

  if (failed) return <LoadFailed why={failed} />;
  if (!loaded) return <ListSkeleton />;

  return (
    <div>
      <p className={formStyles.hint}>
        These are synced from GitHub and shown on the Projects page in this order. Drag the handle to reorder: it saves as you drop and survives the next sync. Delete an entry to take it off the sync list.
      </p>

      {projects.length === 0 && <p className={`glass-well ${formStyles.empty}`}>No GitHub projects found.</p>}

      <SortableList items={projects} getId={p => p.id} onReorder={handleReorder} className={formStyles.list} itemClassName={`glass-card ${formStyles.listRow}`}>
        {(p, i, handle) => (
          <>
            <DragHandle {...handle} label={`Move ${p.name}, position ${i + 1}`} />
            <div className={formStyles.listRowContent}>
              <span className={formStyles.rowTitle}>{p.name}</span>
              <span className={formStyles.rowMeta}>{[p.language, p.stars != null ? `${p.stars} stars` : null].filter(Boolean).join(', ')}</span>
            </div>
            <KebabMenu
              ariaLabel={`More actions for ${p.name}`}
              items={[
                ...moveItems(projects, i, handleReorder),
                p.url && { label: 'Open on GitHub', icon: <MdOpenInNew />, onSelect: () => window.open(p.url, '_blank', 'noopener') },
                { label: 'Delete', icon: <MdDeleteOutline />, danger: true, onSelect: () => remove(p) },
              ]}
            />
          </>
        )}
      </SortableList>
    </div>
  );
};

export default GitHubSection;
