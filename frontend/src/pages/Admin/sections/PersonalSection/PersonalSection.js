import { useRef, useState, useEffect, useSyncExternalStore } from 'react';
import { MdUpload, MdRestartAlt } from 'react-icons/md';
import { subscribePersonal, updatePersonal, subscribeContact, updateContact, subscribeSocial, privateAccess, PRIVATE_KEYS } from '../../../../firebase/admin';
import { uploadProfilePhoto, removeProfilePhoto } from '../../../../firebase/profile';
import { githubAvatar } from '../../../../content/avatar';
import { namesOf } from '../../../../content/records';
import { toast } from '../../../../components/Toast';
import Button from '../../../../components/Button';
import useAsyncAction from '../../../../hooks/useAsyncAction';
import useDraft from '../../hooks/useDraft';
import Field, { Toggle, Input, Textarea } from '../../parts/Field';
import TagInput from '../../parts/TagInput';
import SaveBar from '../../parts/SaveBar';
import { FormSkeleton, LoadFailed, Notice } from '../../parts/Skeletons';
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
const MAX_MB = 30;
const LOCKED = [...PRIVATE_KEYS.personal, ...PRIVATE_KEYS.contact];
const LOCKED_NOTE = 'Private fields need the latest rules deployed. Everything else here can be edited and saved; the greyed-out fields are left untouched.';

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
  // The site reads contact.availability as { status, message } and shows it only while status is 'open'.
  // A status the switch does not know is kept until the switch is used.
  status: contact.availability?.status ?? '',
  availability: contact.availability?.message ?? '',
  languages: namesOf(personal.languages),
  cvLanguages: personal.cvLanguages !== false,
  cvPhoto: personal.cvPhoto !== false,
});

const PersonalSection = () => {
  const { form, change, loaded, failed, dirty, saved, discard } = useDraft(subscribe, toForm, 'your details');
  const [photo, setPhoto] = useState({ url: '', path: '' });
  const [github, setGithub] = useState(null);
  // True when the database refused the private half; those fields are then shown but cannot be changed.
  const shut = useSyncExternalStore(privateAccess.subscribe, privateAccess.isShut, privateAccess.isShut);
  const fileRef = useRef(null);

  // The photo saves on its own, so it is read apart from the form.
  useEffect(() => {
    const a = subscribePersonal(d => setPhoto({ url: d.photoUrl ?? '', path: d.photoPath ?? '' }), () => {});
    const b = subscribeSocial(list => setGithub(githubAvatar(list)), () => {});
    return () => { a(); b(); };
  }, []);

  const set = (key, value) => change(prev => ({ ...prev, [key]: value }));

  const save = useAsyncAction(async () => {
    try {
      const pick = (keys) => Object.fromEntries(keys.map(k => [k, typeof form[k] === 'string' ? form[k].trim() : form[k]]));
      await Promise.all([
        updatePersonal(pick([...PERSONAL_KEYS, 'languages', 'cvLanguages', 'cvPhoto'])),
        updateContact({ ...pick(CONTACT_KEYS), availability: { status: form.status || 'closed', message: form.availability.trim() } }),
      ]);
      saved();
      toast.success('Personal details saved');
    } catch (err) {
      toast.error('Failed to save your details');
      throw err;
    }
  });

  const upload = useAsyncAction(async (file) => {
    try {
      await uploadProfilePhoto(file, photo.path);
      toast.success('Photo saved');
    } catch (err) {
      console.error(err);
      toast.error(err?.code === 'storage/unauthorized'
        ? 'Storage refused the photo. Check that the storage rules are deployed.'
        : 'The photo could not be saved. Try a JPG or PNG.');
      throw err;
    }
  });

  const pickPhoto = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.warning('Pick an image file.'); return; }
    if (file.size > MAX_MB * 1024 * 1024) { toast.warning(`That file is over ${MAX_MB} MB.`); return; }
    upload.run(file);
  };

  const resetPhoto = async () => {
    if (!window.confirm('Remove your photo and use your GitHub picture instead?')) return;
    try {
      await removeProfilePhoto(photo.path);
      toast.success('Using your GitHub picture');
    } catch {
      toast.error('Failed to remove the photo');
    }
  };

  if (failed) return <LoadFailed why={failed} />;
  if (!loaded) return <FormSkeleton />;

  const shown = photo.url || github;

  const fieldsOf = list => list.map(f => (
    <Field key={f.key} label={f.label} hint={f.hint} wide={f.textarea}>
      {f.textarea
        ? <Textarea rows={5} value={form[f.key]} onChange={e => set(f.key, e.target.value)} />
        : <Input type="text" value={form[f.key]} disabled={shut && LOCKED.includes(f.key)} onChange={e => set(f.key, e.target.value)} />}
    </Field>
  ));

  return (
    <div>
      {shut && <Notice>{LOCKED_NOTE}</Notice>}
      <div className={`glass-well ${styles.photoRow}`}>
        <div className={styles.photo} data-busy={upload.busy ? '' : undefined}>
          {shown && <img key={shown} src={shown} alt="" />}
        </div>
        <div className={styles.photoText}>
          <strong>Profile photo</strong>
          <span className={formStyles.toggleHint}>
            {photo.url ? 'Your uploaded photo. A new one is cropped to a square, shrunk and saved straight away.' : 'Showing your GitHub picture. Upload a photo to use your own.'}
          </span>
          <div className={styles.photoActions}>
            <Button variant="primary" size="sm" icon={<MdUpload />} status={upload.status} onClick={() => fileRef.current?.click()}>Upload photo</Button>
            {photo.url && <Button variant="danger" size="sm" icon={<MdRestartAlt />} onClick={resetPhoto} disabled={upload.busy}>Remove photo</Button>}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickPhoto} />
          </div>
        </div>
      </div>
      <Toggle label="Show my photo on the CV" checked={form.cvPhoto} onChange={v => set('cvPhoto', v)} />

      <h2 className={formStyles.group}>About you</h2>
      <div className={formStyles.grid}>{fieldsOf(ABOUT)}</div>

      <h2 className={formStyles.group}>Availability</h2>
      <Toggle label="Open to work" hint="On: the message shows as a green badge on Home, About and Contact. Off: Home hides it and Contact shows it in red." checked={form.status === 'open'} onChange={v => set('status', v ? 'open' : 'closed')} />
      <Field label="Availability message" hint="A few words, for example what kind of role you are open to.">
        <Input type="text" maxLength={80} value={form.availability} onChange={e => set('availability', e.target.value)} />
      </Field>

      <h2 className={formStyles.group}>Contact</h2>
      <div className={formStyles.grid}>{fieldsOf(CONTACT)}</div>

      <h2 className={formStyles.group}>Languages</h2>
      <Field label="Languages you speak">
        <TagInput value={form.languages} onChange={v => set('languages', v)} placeholder="Add a language, e.g. Afrikaans" hint={false} />
      </Field>
      <Toggle label="Show languages on the CV" checked={form.cvLanguages} onChange={v => set('cvLanguages', v)} />

      <h2 className={formStyles.group}>Private notes</h2>
      <p className={formStyles.hint}>Kept for your own records. None of these appear on the site or the CV.</p>
      <div className={formStyles.grid}>{fieldsOf(PRIVATE)}</div>

      <SaveBar save={save} dirty={dirty} onCancel={discard} label="Save personal details" />
    </div>
  );
};

export default PersonalSection;
