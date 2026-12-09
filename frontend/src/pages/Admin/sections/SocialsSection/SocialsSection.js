import { useState } from 'react';
import { MdAdd, MdDeleteOutline } from 'react-icons/md';
import { subscribeSocial, updateSocial } from '../../../../firebase/admin';
import { PLATFORMS } from '../../../../content/platforms';
import { toast } from '../../../../components/Toast';
import KebabMenu from '../../../../components/KebabMenu';
import Button from '../../../../components/Button';
import SocialIcon from '../../../../components/SocialIcon';
import useAsyncAction from '../../../../hooks/useAsyncAction';
import useDraft from '../../hooks/useDraft';
import { SortableList, DragHandle, withIds, stripIds, moveItems } from '../../parts/Sortable';
import Field, { Toggle, Input, Select } from '../../parts/Field';
import SaveBar from '../../parts/SaveBar';
import { ListSkeleton, LoadFailed } from '../../parts/Skeletons';
import formStyles from '../../AdminForms.module.css';

const labelOfKey = (key) => PLATFORMS.find(p => p.key === key)?.label ?? key;

const OPTIONS = PLATFORMS.map(p => ({ value: p.key, label: p.label }));

// A stored platform that is not on the list still shows, so opening the form never changes it.
const PlatformSelect = ({ value, onChange, ...rest }) => (
  <Select {...rest} value={value} onChange={e => onChange(e.target.value)} options={PLATFORMS.some(p => p.key === value) ? OPTIONS : [{ value, label: value }, ...OPTIONS]} />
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

  if (failed) return <LoadFailed why={failed} />;
  if (!loaded) return <ListSkeleton />;

  return (
    <div>
      {links.length > 1 && <p className={formStyles.hint}>Drag to change the order they appear in.</p>}

      <SortableList items={links} getId={p => p._id} onReorder={next => change(() => next)} itemClassName={`glass-card ${formStyles.card}`}>
        {(p, i, handle) => (
          <>
            <div className={formStyles.cardHeader}>
              <DragHandle {...handle} label={`Move ${p.platform || p.key}`} />
              <SocialIcon name={p.key} url={p.url} />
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
              <Field label="Platform">
                <PlatformSelect value={p.key} onChange={key => set(i, { key, platform: labelOfKey(key) })} />
              </Field>
              <Field label="Link">
                <Input type="url" value={p.url ?? ''} onChange={e => set(i, { url: e.target.value })} />
              </Field>
            </div>
            <Toggle label="Show on the CV" checked={p.showOnCv !== false} onChange={v => set(i, { showOnCv: v })} />
          </>
        )}
      </SortableList>

      <div className={`glass-well ${formStyles.inlineAdd}`}>
        <p className={formStyles.cardTitle}>Add a link</p>
        <div className={formStyles.row}>
          <Field label="Platform">
            <PlatformSelect value={newKey} onChange={setNewKey} />
          </Field>
          <Field label="Link">
            <Input type="url" placeholder="https://" value={newUrl} onChange={e => setNewUrl(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
          </Field>
          <Button variant="primary" icon={<MdAdd />} onClick={add} className={formStyles.rowButton}>Add</Button>
        </div>
      </div>

      <SaveBar save={save} dirty={dirty} onCancel={discard} label="Save profile links" />
    </div>
  );
};

export default SocialsSection;
