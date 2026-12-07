import { subscribeDonation, updateDonation } from '../../../../firebase/admin';
import { toast } from '../../../../components/Toast';
import useAsyncAction from '../../../../hooks/useAsyncAction';
import useDraft from '../../hooks/useDraft';
import Field, { Toggle, Input, Textarea } from '../../parts/Field';
import SaveBar from '../../parts/SaveBar';
import { FormSkeleton, LoadFailed } from '../../parts/Skeletons';
import formStyles from '../../AdminForms.module.css';

// Stored in portfolio/donation.
const FIELDS = [
  { key: 'title', label: 'Title', placeholder: 'Support my work' },
  { key: 'buttonText', label: 'Button text', placeholder: 'Buy me a coffee' },
  { key: 'link', label: 'Donation link', placeholder: 'https://' },
  { key: 'message', label: 'Message', textarea: true, placeholder: 'A short line to go with the support link' },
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
      <p className={formStyles.hint}>No page shows the support link yet. What you save here is kept, ready for when one does.</p>
      <Toggle label="Support link is on" hint="Has no effect on the site yet." checked={form.enabled} onChange={v => set('enabled', v)} />
      <div className={formStyles.grid}>
        {FIELDS.map(f => (
          <Field key={f.key} label={f.label} wide={f.textarea}>
            {f.textarea
              ? <Textarea rows={3} value={form[f.key]} placeholder={f.placeholder} onChange={e => set(f.key, e.target.value)} />
              : <Input type="text" value={form[f.key]} placeholder={f.placeholder} onChange={e => set(f.key, e.target.value)} />}
          </Field>
        ))}
      </div>
      <SaveBar save={save} dirty={dirty} onCancel={discard} label="Save donation" />
    </div>
  );
};

export default DonationSection;
