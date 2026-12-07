import { useState } from 'react';
import { MdAdd, MdDeleteOutline } from 'react-icons/md';
import { subscribeSocial, updateSocial } from '../../../../firebase/admin';
import { PLATFORMS } from '../../../../content/platforms';
import { toast } from '../../../../components/Toast';
import KebabMenu from '../../../../components/KebabMenu';
import Button from '../../../../components/Button';
import useAsyncAction from '../../../../hooks/useAsyncAction';
import useDraft from '../../hooks/useDraft';
import { SortableList, DragHandle, withIds, stripIds, moveItems } from '../../parts/Sortable';
import Field, { Toggle } from '../../parts/Field';
import SaveBar from '../../parts/SaveBar';
import { ListSkeleton, LoadFailed } from '../../parts/Skeletons';
import formStyles from '../../AdminForms.module.css';

const labelOfKey = (key) => PLATFORMS.find(p => p.key === key)?.label ?? key;

const PlatformSelect = ({ id, value, onChange }) => (
  <select id={id} value={value} onChange={e => onChange(e.target.value)}>
    {!PLATFORMS.some(p => p.key === value) && <option value={value}>{value}</option>}
    {PLATFORMS.map(p => <option key={p.key} value={p.key}>{p.label}</option>)}
  </select>
);

const SocialsSection = () => {
  const { form: links, change, loaded, failed, dirty, saved, discard } = useDraft(subscribeSocial, withIds, 'profile links');
  const [newKey, setNewKey] = useState('github');
  const [newUrl, setNewUrl] = useState('');

  const set = (i, patch) => change(prev => prev.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));

  const add = () => {
    const url = newUrl.trim();
    if (!url) { toast.warning('Paste the link first.'); return; }
    change(prev => [...prev, ...withIds([{ key: newKey, platform: labelOfKey(newKey), url }])]);
    setNewUrl('');
  };

  const remove = (i) => {
    if (!window.confirm('Delete this link?')) return;
    change(prev => prev.filter((_, idx) => idx !== i));
  };

  const save = useAsyncAction(async () => {
    try {
      await updateSocial(stripIds(links.filter(p => p.url?.trim())));
      saved();
      toast.success('Profile links saved');
    } catch (err) {
      toast.error('Failed to save the links');
      throw err;
    }
  });

  if (failed) return <LoadFailed />;
  if (!loaded) return <ListSkeleton />;

  return (
    <div>
      {links.length > 1 && <p className={formStyles.hint}>Drag to change the order they appear in.</p>}

      <SortableList items={links} getId={p => p._id} onReorder={next => change(() => next)} itemClassName={formStyles.card}>
        {(p, i, handle) => (
          <>
            <div className={formStyles.cardHeader}>
              <DragHandle {...handle} label={`Move ${p.platform || p.key}`} />
              <strong className={formStyles.cardTitle}>{p.platform || p.key}</strong>
              <KebabMenu
                ariaLabel={`More actions for ${p.platform || p.key}`}
                items={[
                  ...moveItems(links, i, next => change(() => next)),
                  { label: 'Delete', icon: <MdDeleteOutline />, danger: true, onSelect: () => remove(i) },
                ]}
              />
            </div>
            <div className={formStyles.row}>
              <Field id={`social-key-${p._id}`} label="Platform">
                <PlatformSelect id={`social-key-${p._id}`} value={p.key} onChange={key => set(i, { key, platform: labelOfKey(key) })} />
              </Field>
              <Field id={`social-url-${p._id}`} label="Link">
                <input id={`social-url-${p._id}`} type="url" value={p.url ?? ''} onChange={e => set(i, { url: e.target.value })} />
              </Field>
            </div>
            <Toggle label="Show on the CV" checked={p.showOnCv !== false} onChange={v => set(i, { showOnCv: v })} />
          </>
        )}
      </SortableList>

      <div className={formStyles.inlineAdd}>
        <p className={formStyles.cardTitle}>Add a link</p>
        <div className={formStyles.row}>
          <Field id="social-new-key" label="Platform">
            <PlatformSelect id="social-new-key" value={newKey} onChange={setNewKey} />
          </Field>
          <Field id="social-new-url" label="Link">
            <input id="social-new-url" type="url" placeholder="https://" value={newUrl} onChange={e => setNewUrl(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
          </Field>
          <Button variant="primary" icon={<MdAdd />} onClick={add}>Add</Button>
        </div>
      </div>

      <SaveBar save={save} dirty={dirty} onCancel={discard} label="Save profile links" />
    </div>
  );
};

export default SocialsSection;
