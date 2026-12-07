import { useRef, useState, useEffect } from 'react';
import { MdUpload, MdRestartAlt } from 'react-icons/md';
import { subscribePersonal, updatePersonal, subscribeContact, updateContact, subscribeSocial } from '../../../../firebase/admin';
import { githubAvatar } from '../../../../content/avatar';
import { namesOf } from '../../../../content/records';
import { toast } from '../../../../components/Toast';
import Button from '../../../../components/Button';
import useAsyncAction from '../../../../hooks/useAsyncAction';
import useDraft from '../../hooks/useDraft';
import Field, { Toggle } from '../../parts/Field';
import TagInput from '../../parts/TagInput';
import SaveBar from '../../parts/SaveBar';
import { FormSkeleton, LoadFailed } from '../../parts/Skeletons';
import formStyles from '../../AdminForms.module.css';
import styles from './PersonalSection.module.css';

// Stored in portfolio/personal.
const ABOUT = [
  { key: 'name', label: 'Name' },
  { key: 'title', label: 'Title' },
  { key: 'summary', label: 'Summary', textarea: true, hint: 'The opening paragraph on the site and the CV. Its first sentence opens the home page.' },
];

// Stored in portfolio/contact.
const CONTACT = [
  { key: 'email', label: 'Email' },
  { key: 'location', label: 'Location', hint: 'Only the town and country are shown.' },
  { key: 'phone', label: 'Phone', hint: 'Kept private. Never shown on the site or the CV.' },
];

// Kept for your own records. None of these appear on the site or the CV.
const PRIVATE = [
  { key: 'tagline', label: 'Tagline' },
  { key: 'description', label: 'Short description', textarea: true },
  { key: 'dateOfBirth', label: 'Date of birth' },
  { key: 'gender', label: 'Gender' },
  { key: 'driversLicense', label: "Driver's license" },
  { key: 'faith', label: 'Faith' },
];

const PERSONAL_KEYS = [...ABOUT, ...PRIVATE].map(f => f.key);
const CONTACT_KEYS = CONTACT.map(f => f.key);

// Both documents arrive as one value, once each has answered.
const subscribe = (cb, onErr) => {
  let personal;
  let contact;
  const emit = () => { if (personal && contact) cb({ personal, contact }); };
  const a = subscribePersonal((d) => { personal = d; emit(); }, onErr);
  const b = subscribeContact((d) => { contact = d; emit(); }, onErr);
  return () => { a(); b(); };
};

const toForm = ({ personal = {}, contact = {} } = {}) => ({
  ...Object.fromEntries(PERSONAL_KEYS.map(k => [k, personal[k] ?? ''])),
  ...Object.fromEntries(CONTACT_KEYS.map(k => [k, contact[k] ?? ''])),
  languages: namesOf(personal.languages),
  cvLanguages: personal.cvLanguages !== false,
  cvPhoto: personal.cvPhoto !== false,
});

const PHOTO_SIZE = 512;

// Crops the picture to a centred square and shrinks it, so it fits in the database.
const toSquarePhoto = async (file) => {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const side = Math.min(img.width, img.height);
  const canvas = document.createElement('canvas');
  canvas.width = PHOTO_SIZE;
  canvas.height = PHOTO_SIZE;
  canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
  img.close?.();
  let quality = 0.86;
  let data = canvas.toDataURL('image/jpeg', quality);
  while (data.length > 300000 && quality > 0.4) {
    quality -= 0.1;
    data = canvas.toDataURL('image/jpeg', quality);
  }
  return data;
};

const PersonalSection = () => {
  const { form, change, loaded, failed, dirty, saved, discard } = useDraft(subscribe, toForm, 'your details');
  const [photoUrl, setPhotoUrl] = useState('');
  const [github, setGithub] = useState(null);
  const fileRef = useRef(null);

  // The photo saves on its own, so it is read apart from the form.
  useEffect(() => {
    const a = subscribePersonal(d => setPhotoUrl(d.photoUrl ?? ''), () => {});
    const b = subscribeSocial(list => setGithub(githubAvatar(list)), () => {});
    return () => { a(); b(); };
  }, []);

  const set = (key, value) => change(prev => ({ ...prev, [key]: value }));

  const save = useAsyncAction(async () => {
    try {
      const pick = (keys) => Object.fromEntries(keys.map(k => [k, typeof form[k] === 'string' ? form[k].trim() : form[k]]));
      await Promise.all([
        updatePersonal(pick([...PERSONAL_KEYS, 'languages', 'cvLanguages', 'cvPhoto'])),
        updateContact(pick(CONTACT_KEYS)),
      ]);
      saved();
      toast.success('Personal details saved');
    } catch (err) {
      toast.error('Failed to save your details');
      throw err;
    }
  });

  const upload = useAsyncAction(async (file) => {
    let next;
    try {
      next = await toSquarePhoto(file);
    } catch {
      toast.error('Could not read that picture. Try a JPG or PNG.');
      return false;
    }
    try {
      await updatePersonal({ photoUrl: next });
      toast.success('Photo saved');
    } catch (err) {
      toast.error('Failed to save the photo');
      throw err;
    }
    return true;
  });

  const pickPhoto = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) upload.run(file);
  };

  const resetPhoto = async () => {
    if (!window.confirm('Remove your photo and use your GitHub picture instead?')) return;
    try {
      await updatePersonal({ photoUrl: '' });
      toast.success('Using your GitHub picture');
    } catch {
      toast.error('Failed to remove the photo');
    }
  };

  if (failed) return <LoadFailed />;
  if (!loaded) return <FormSkeleton />;

  const shown = photoUrl || github;

  const fieldsOf = (list, prefix) => list.map(f => (
    <Field key={f.key} id={`${prefix}-${f.key}`} label={f.label} hint={f.hint} wide={f.textarea}>
      {f.textarea
        ? <textarea id={`${prefix}-${f.key}`} rows={5} value={form[f.key]} onChange={e => set(f.key, e.target.value)} />
        : <input id={`${prefix}-${f.key}`} type="text" value={form[f.key]} onChange={e => set(f.key, e.target.value)} />}
    </Field>
  ));

  return (
    <div>
      <div className={styles.photoRow}>
        <div className={styles.photo} data-busy={upload.busy ? '' : undefined}>
          {shown && <img key={shown} src={shown} alt="" />}
        </div>
        <div className={styles.photoText}>
          <strong>Profile photo</strong>
          <span className={formStyles.toggleHint}>
            {photoUrl ? 'Your uploaded photo. It is cropped to a square and saved straight away.' : 'Showing your GitHub picture. Upload a photo to use your own.'}
          </span>
          <div className={styles.photoActions}>
            <Button variant="primary" size="sm" icon={<MdUpload />} status={upload.status} onClick={() => fileRef.current?.click()}>Upload photo</Button>
            {photoUrl && <Button variant="danger" size="sm" icon={<MdRestartAlt />} onClick={resetPhoto} disabled={upload.busy}>Remove photo</Button>}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickPhoto} />
          </div>
        </div>
      </div>
      <Toggle label="Show my photo on the CV" checked={form.cvPhoto} onChange={v => set('cvPhoto', v)} />

      <h2 className={formStyles.group}>About you</h2>
      <div className={formStyles.grid}>{fieldsOf(ABOUT, 'p')}</div>

      <h2 className={formStyles.group}>Contact</h2>
      <div className={formStyles.grid}>{fieldsOf(CONTACT, 'c')}</div>

      <h2 className={formStyles.group}>Languages</h2>
      <Field id="p-languages" label="Languages you speak">
        <TagInput id="p-languages" value={form.languages} onChange={v => set('languages', v)} placeholder="Add a language, e.g. Afrikaans" hint={false} />
      </Field>
      <Toggle label="Show languages on the CV" checked={form.cvLanguages} onChange={v => set('cvLanguages', v)} />

      <h2 className={formStyles.group}>Private notes</h2>
      <p className={formStyles.hint}>Kept for your own records. None of these appear on the site or the CV.</p>
      <div className={formStyles.grid}>{fieldsOf(PRIVATE, 'x')}</div>

      <SaveBar save={save} dirty={dirty} onCancel={discard} label="Save personal details" />
    </div>
  );
};

export default PersonalSection;
