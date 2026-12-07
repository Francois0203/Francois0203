import { useEffect, useRef, useState } from 'react';
import { MdEdit, MdDeleteOutline, MdAddPhotoAlternate, MdSwapHoriz } from 'react-icons/md';
import { subscribePhotos, uploadPhoto, updatePhoto, deletePhoto, replacePhotoImage } from '../../../../firebase/photos';
import { subscribeExperience, subscribeEducation, reorderCollection } from '../../../../firebase/admin';
import { toast } from '../../../../components/Toast';
import Modal from '../../../../components/Modal';
import KebabMenu from '../../../../components/KebabMenu';
import Button from '../../../../components/Button';
import useAsyncAction from '../../../../hooks/useAsyncAction';
import { SortableList, DragHandle, moveItems } from '../../parts/Sortable';
import Field from '../../parts/Field';
import { ListSkeleton, LoadFailed } from '../../parts/Skeletons';
import formStyles from '../../AdminForms.module.css';
import styles from './PhotosSection.module.css';

const MAX_MB = 40;
const SHOW_CHECK_MS = 650;

// The caption form in the edit window. onSave must reject when the save fails.
const PhotoForm = ({ photo, records, onSave, onClose }) => {
  const [form, setForm] = useState(() => ({
    caption: photo.caption ?? '',
    where: photo.where ?? '',
    when: photo.when ?? '',
    note: photo.note ?? '',
    chapter: photo.chapter ?? '',
  }));
  const set = (key, value) => setForm(prev => ({ ...prev, [key]: value }));
  const save = useAsyncAction(async () => { await onSave(form); return true; });
  const submit = async () => {
    if (await save.run() === true) setTimeout(onClose, SHOW_CHECK_MS);
  };

  return (
    <div>
      <figure className={styles.formPreview} style={{ '--tint': photo.tint }}>
        <img src={photo.thumb || photo.src} alt="" />
      </figure>
      <div className={formStyles.grid}>
        <Field id="ph-caption" label="Caption" wide>
          <input id="ph-caption" type="text" maxLength={80} value={form.caption} onChange={e => set('caption', e.target.value)} />
        </Field>
        <Field id="ph-where" label="Where">
          <input id="ph-where" type="text" maxLength={60} value={form.where} onChange={e => set('where', e.target.value)} />
        </Field>
        <Field id="ph-when" label="When">
          <input id="ph-when" type="text" maxLength={30} value={form.when} onChange={e => set('when', e.target.value)} />
        </Field>
        <Field id="ph-note" label="A line about it (optional)" wide>
          <textarea id="ph-note" rows={3} maxLength={280} value={form.note} onChange={e => set('note', e.target.value)} />
        </Field>
        <Field id="ph-chapter" label="Belongs with" wide>
          <select id="ph-chapter" value={form.chapter} onChange={e => set('chapter', e.target.value)}>
            <option value="">Nothing, it is a life photo</option>
            {records.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
        </Field>
      </div>
      <div className={formStyles.actions}>
        <Button variant="danger" onClick={onClose} disabled={save.busy}>Cancel</Button>
        <Button variant="save" status={save.status} onClick={submit}>Save photo</Button>
      </div>
    </div>
  );
};

const PhotosSection = ({ tone }) => {
  const [photos, setPhotos] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [uploads, setUploads] = useState([]);
  const [editing, setEditing] = useState(null);
  const [over, setOver] = useState(false);
  const [experience, setExperience] = useState([]);
  const [education, setEducation] = useState([]);
  const inputRef = useRef(null);
  const countRef = useRef(0);
  const swapRef = useRef(null);
  const swapping = useRef(null);

  useEffect(() => subscribePhotos(
    (rows) => { setPhotos(rows); countRef.current = rows.length; setLoaded(true); },
    () => { setFailed(true); toast.error('Failed to load photos'); },
  ), []);

  useEffect(() => {
    const a = subscribeExperience(setExperience, () => {});
    const b = subscribeEducation(setEducation, () => {});
    return () => { a(); b(); };
  }, []);

  const records = [
    ...experience.map(e => ({ id: `exp-${e.id}`, label: [e.company, e.role].filter(Boolean).join(', ') })),
    ...education.map(e => ({ id: `edu-${e.id}`, label: [e.institution, e.degree].filter(Boolean).join(', ') })),
  ];

  const addFiles = async (fileList) => {
    const files = [...fileList].filter(f => f.type.startsWith('image/'));
    if (!files.length) { toast.warning('Pick image files (JPEG, PNG or WebP).'); return; }
    const ok = files.filter(f => f.size <= MAX_MB * 1024 * 1024);
    if (ok.length < files.length) toast.warning(`${files.length - ok.length} file(s) over ${MAX_MB} MB were skipped.`);

    const jobs = ok.map((file, i) => ({ key: `${Date.now()}-${i}`, name: file.name, preview: URL.createObjectURL(file), progress: 0, file }));
    setUploads(prev => [...prev, ...jobs]);

    let done = 0;
    for (const job of jobs) {
      try {
        await uploadPhoto(job.file, { order: countRef.current + done }, (p) => {
          setUploads(prev => prev.map(u => (u.key === job.key ? { ...u, progress: p } : u)));
        });
        done += 1;
      } catch (err) {
        console.error(err);
        toast.error(`Could not upload ${job.name}. ${err?.code === 'storage/unauthorized' ? 'Storage refused it; check that the storage rules are deployed.' : 'Try again, or export it as a JPEG first.'}`);
      } finally {
        URL.revokeObjectURL(job.preview);
        setUploads(prev => prev.filter(u => u.key !== job.key));
      }
    }
    if (done) toast.success(`${done} photo${done === 1 ? '' : 's'} added. Click one to give it a caption.`);
  };

  const handleReorder = async (next) => {
    const before = photos;
    setPhotos(next);
    try {
      await reorderCollection('photos', next.map(p => p.id));
    } catch {
      setPhotos(before);
      toast.error('Failed to save the photo order');
    }
  };

  // Throws on failure so the Save button can show it.
  const handleSave = async (data) => {
    try {
      await updatePhoto(editing.id, data);
      toast.success('Photo saved');
    } catch (err) {
      toast.error('Failed to save the photo');
      throw err;
    }
  };

  const handleDelete = async (photo) => {
    if (!window.confirm('Delete this photo? It is removed from the site and from storage.')) return;
    try {
      await deletePhoto(photo);
      toast.success('Photo and its files deleted');
    } catch {
      toast.error('Failed to delete the photo');
    }
  };

  const handleReplace = (e) => {
    const file = e.target.files?.[0];
    const photo = swapping.current;
    e.target.value = '';
    if (!file || !photo) return;
    // The old files are deleted once the new ones are in use.
    toast.promise(replacePhotoImage(photo, file), {
      loading: 'Replacing the photo',
      success: 'Photo replaced, the old file was deleted',
      error: 'Could not replace the photo',
    }).catch(() => {});
  };

  if (failed) return <LoadFailed />;
  if (!loaded) return <ListSkeleton />;

  return (
    <div>
      <div
        className={styles.drop}
        data-over={over ? '' : undefined}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files); }}
      >
        <MdAddPhotoAlternate className={styles.dropIcon} aria-hidden="true" />
        <p className={styles.dropTitle}>Drop photos here</p>
        <p className={formStyles.hint}>They are resized in your browser before upload, so big phone photos are fine.</p>
        <Button variant="primary" status={uploads.length ? 'loading' : 'idle'} onClick={() => inputRef.current?.click()}>Choose photos</Button>
        <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
      </div>

      {uploads.length > 0 && (
        <div className={styles.uploads} aria-live="polite">
          {uploads.map(u => (
            <div key={u.key} className={styles.upload}>
              <img src={u.preview} alt="" />
              <span className={styles.uploadBar} style={{ '--p': u.progress }} />
              <span className={styles.uploadText}>{u.progress > 0 ? `${Math.round(u.progress * 100)}%` : 'Preparing'}</span>
            </div>
          ))}
        </div>
      )}

      <p className={formStyles.hint}>
        {photos.length > 1 ? 'Click a photo to caption it. Drag the handle to change the order.' : `${photos.length} photo${photos.length === 1 ? '' : 's'}`}
      </p>

      {photos.length === 0 && uploads.length === 0 && <p className={formStyles.empty}>No photos yet.</p>}

      <SortableList items={photos} getId={p => p.id} onReorder={handleReorder} layout="wrap" className={styles.grid} itemClassName={styles.tile}>
        {(photo, i, handle) => (
          <>
            <button type="button" className={styles.tileImage} style={{ '--tint': photo.tint }} onClick={() => setEditing(photo)} aria-label={`Edit photo ${i + 1}${photo.caption ? `: ${photo.caption}` : ''}`}>
              <img src={photo.thumb || photo.src} alt="" loading="lazy" />
            </button>
            <div className={styles.tileBar}>
              <DragHandle {...handle} label={`Move photo ${i + 1}`} />
              <div className={styles.tileText}>
                <span className={styles.tileCaption}>{photo.caption || 'No caption yet'}</span>
                <span className={formStyles.rowMeta}>{[photo.where, photo.when].filter(Boolean).join(', ')}</span>
              </div>
              <KebabMenu
                ariaLabel={`More actions for ${photo.caption || `photo ${i + 1}`}`}
                items={[
                  { label: 'Edit', icon: <MdEdit />, onSelect: () => setEditing(photo) },
                  ...moveItems(photos, i, handleReorder),
                  { label: 'Replace image', icon: <MdSwapHoriz />, onSelect: () => { swapping.current = photo; swapRef.current?.click(); } },
                  { label: 'Delete', icon: <MdDeleteOutline />, danger: true, onSelect: () => handleDelete(photo) },
                ]}
              />
            </div>
          </>
        )}
      </SortableList>

      <input ref={swapRef} type="file" accept="image/*" hidden onChange={handleReplace} />

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit photo" size="lg" tone={tone} className={formStyles.ui}>
        {editing && <PhotoForm photo={editing} records={records} onSave={handleSave} onClose={() => setEditing(null)} />}
      </Modal>
    </div>
  );
};

export default PhotosSection;
