import { subscribeDonation, updateDonation } from '../../../../firebase/admin';
import { toast } from '../../../../components/Toast';
import useAsyncAction from '../../../../hooks/useAsyncAction';
import useDraft from '../../hooks/useDraft';
import Field, { Toggle } from '../../parts/Field';
import SaveBar from '../../parts/SaveBar';
import { FormSkeleton, LoadFailed } from '../../parts/Skeletons';
import formStyles from '../../AdminForms.module.css';

// Stored in portfolio/donation.
const FIELDS = [
  { key: 'title', label: 'Title', placeholder: 'Support my work' },
  { key: 'buttonText', label: 'Button text', placeholder: 'Buy me a coffee' },
  { key: 'link', label: 'Donation link', placeholder: 'https://' },
  { key: 'message', label: 'Message', textarea: true, placeholder: 'A short line shown with the support link' },
];

const toForm = (d = {}) => ({ enabled: Boolean(d.enabled), ...Object.fromEntries(FIELDS.map(f => [f.key, d[f.key] ?? ''])) });

const DonationSection = () => {
  const { form, change, loaded, failed, dirty, saved, discard } = useDraft(subscribeDonation, toForm, 'the donation settings');
  const set = (key, value) => change(prev => ({ ...prev, [key]: value }));

  const save = useAsyncAction(async () => {
    try {
      await updateDonation(form);
      saved();
      toast.success('Donation settings saved');
    } catch (err) {
      toast.error('Failed to save the donation settings');
      throw err;
    }
  });

  if (failed) return <LoadFailed />;
  if (!loaded) return <FormSkeleton fields={4} />;

  return (
    <div>
      <Toggle label="Show the support link" hint="When off, the link is hidden wherever the site shows it." checked={form.enabled} onChange={v => set('enabled', v)} />
      <div className={formStyles.grid}>
        {FIELDS.map(f => (
          <Field key={f.key} id={`d-${f.key}`} label={f.label} wide={f.textarea}>
            {f.textarea
              ? <textarea id={`d-${f.key}`} rows={3} value={form[f.key]} placeholder={f.placeholder} onChange={e => set(f.key, e.target.value)} />
              : <input id={`d-${f.key}`} type="text" value={form[f.key]} placeholder={f.placeholder} onChange={e => set(f.key, e.target.value)} />}
          </Field>
        ))}
      </div>
      <SaveBar save={save} dirty={dirty} onCancel={discard} label="Save donation" />
    </div>
  );
};

export default DonationSection;
