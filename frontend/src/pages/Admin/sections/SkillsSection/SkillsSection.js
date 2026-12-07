import { useState } from 'react';
import { MdAdd, MdDeleteOutline } from 'react-icons/md';
import { subscribeSkills, updateSkills } from '../../../../firebase/admin';
import { labelOf } from '../../../../content/records';
import { toast } from '../../../../components/Toast';
import KebabMenu from '../../../../components/KebabMenu';
import Button from '../../../../components/Button';
import useAsyncAction from '../../../../hooks/useAsyncAction';
import useDraft from '../../hooks/useDraft';
import { SortableList, DragHandle, withIds, stripIds, moveItems } from '../../parts/Sortable';
import Field, { Toggle } from '../../parts/Field';
import TagInput from '../../parts/TagInput';
import SaveBar from '../../parts/SaveBar';
import { ListSkeleton, LoadFailed } from '../../parts/Skeletons';
import formStyles from '../../AdminForms.module.css';

// Keeps any extra fields on an item whose name did not change.
const fromNames = (names, existing = []) => names.map(n => existing.find(it => labelOf(it) === n) ?? n);

const toForm = (data) => withIds(data?.categories ?? []);

const SkillsSection = () => {
  const { form: groups, change, loaded, failed, dirty, saved, discard } = useDraft(subscribeSkills, toForm, 'skills');
  const [newName, setNewName] = useState('');
  const [newItems, setNewItems] = useState([]);

  const setGroup = (i, patch) => change(prev => prev.map((g, idx) => (idx === i ? { ...g, ...patch } : g)));

  const save = useAsyncAction(async () => {
    if (groups.some(g => !String(g.name ?? '').trim())) { toast.warning('Every group needs a name.'); return false; }
    try {
      await updateSkills(stripIds(groups.map(g => ({ ...g, name: g.name.trim() }))));
      saved();
      toast.success('Skills saved');
    } catch (err) {
      toast.error('Failed to save skills');
      throw err;
    }
    return true;
  });

  const addGroup = () => {
    const name = newName.trim();
    if (!name) { toast.warning('Give the new group a name.'); return; }
    change(prev => [...prev, ...withIds([{ name, items: newItems }])]);
    setNewName('');
    setNewItems([]);
  };

  const removeGroup = (i) => {
    if (!window.confirm('Delete this group and all its skills?')) return;
    change(prev => prev.filter((_, idx) => idx !== i));
  };

  if (failed) return <LoadFailed />;
  if (!loaded) return <ListSkeleton />;

  return (
    <div>
      <SortableList items={groups} getId={g => g._id} onReorder={next => change(() => next)} itemClassName={formStyles.card}>
        {(group, i, handle) => (
          <>
            <div className={formStyles.cardHeader}>
              <DragHandle {...handle} label={`Move group ${group.name}`} />
              <input className={formStyles.titleInput} value={group.name ?? ''} onChange={e => setGroup(i, { name: e.target.value })} aria-label="Group name" placeholder="Group name" />
              <KebabMenu
                ariaLabel={`More actions for ${group.name || 'this group'}`}
                items={[
                  ...moveItems(groups, i, next => change(() => next)),
                  { label: 'Delete', icon: <MdDeleteOutline />, danger: true, onSelect: () => removeGroup(i) },
                ]}
              />
            </div>
            <Field id={`skills-${group._id}`} label="Skills">
              <TagInput
                id={`skills-${group._id}`}
                value={(group.items ?? []).map(labelOf)}
                onChange={names => setGroup(i, { items: fromNames(names, group.items) })}
                placeholder="Add a skill, e.g. Docker"
                hint={i === 0}
              />
            </Field>
            <Toggle label="Show this group on the CV" checked={group.showOnCv !== false} onChange={v => setGroup(i, { showOnCv: v })} />
          </>
        )}
      </SortableList>

      <div className={formStyles.inlineAdd}>
        <p className={formStyles.cardTitle}>Add a group</p>
        <Field id="skills-new-name" label="Group name">
          <input id="skills-new-name" type="text" placeholder="e.g. Cloud" value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === 'Enter' && addGroup()} />
        </Field>
        <Field id="skills-new-items" label="Skills in it (optional)">
          <TagInput id="skills-new-items" value={newItems} onChange={setNewItems} placeholder="e.g. AWS, Terraform" hint={false} />
        </Field>
        <Button variant="primary" size="sm" icon={<MdAdd />} onClick={addGroup}>Add group</Button>
      </div>

      <SaveBar save={save} dirty={dirty} onCancel={discard} label="Save skills" />
    </div>
  );
};

export default SkillsSection;
