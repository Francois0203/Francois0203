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
      // The site only ever shows an https address, so anything else is stopped here with a reason.
      if (form.enabled && !/^https:\/\/\S+$/i.test(form.link.trim())) { toast.warning('The link must start with https:// before the card can be shown.'); return false; }
      if (form.enabled && !form.buttonText.trim() && !form.title.trim()) { toast.warning('Give the card a title or button text.'); return false; }
      await updateDonation({ ...form, link: form.link.trim() });
      saved();
      toast.success('Support link saved');
      return true;
    } catch (err) {
      toast.error('Failed to save the donation settings');
      throw err;
    }
  });

  if (failed) return <LoadFailed why={failed} />;
  if (!loaded) return <FormSkeleton fields={4} />;

  return (
    <div>
      <p className={formStyles.hint}>Shown as a card on the About page, under your studies, and as a small link in the footer. All of its words come from here. The terms page already covers gifts.</p>
      <Toggle label="Show the support link on the site" hint="Off: the card and the footer link are both hidden." checked={form.enabled} onChange={v => set('enabled', v)} />
      <div className={formStyles.grid}>
        {FIELDS.map(f => (
          <Field key={f.key} label={f.label} wide={f.textarea}>
            {f.textarea
              ? <Textarea rows={3} value={form[f.key]} placeholder={f.placeholder} onChange={e => set(f.key, e.target.value)} />
              : <Input type="text" value={form[f.key]} placeholder={f.placeholder} onChange={e => set(f.key, e.target.value)} />}
          </Field>
        ))}
      </div>
      <SaveBar save={save} dirty={dirty} onCancel={discard} label="Save support link" />
    </div>
  );
};

export default DonationSection;
