import { subscribeInterests, updateInterests, subscribePersonal, updatePersonal } from '../../../../firebase/admin';
import { toast } from '../../../../components/Toast';
import useAsyncAction from '../../../../hooks/useAsyncAction';
import useDraft from '../../hooks/useDraft';
import Field, { Toggle } from '../../parts/Field';
import TagInput, { TAG_HINT } from '../../parts/TagInput';
import SaveBar from '../../parts/SaveBar';
import { FormSkeleton, LoadFailed } from '../../parts/Skeletons';

// The list has its own document; the CV switch is stored with the personal details, as cvInterests.
const subscribe = (cb, onErr) => {
  let items;
  let personal;
  const emit = () => { if (items && personal) cb({ items, onCv: personal.cvInterests !== false }); };
  const a = subscribeInterests((d) => { items = d; emit(); }, onErr);
  const b = subscribePersonal((d) => { personal = d; emit(); }, onErr);
  return () => { a(); b(); };
};

const toForm = (d) => ({ items: d?.items ?? [], onCv: d?.onCv ?? true });

const InterestsSection = () => {
  const { form, change, loaded, failed, dirty, saved, discard } = useDraft(subscribe, toForm, 'interests');

  const save = useAsyncAction(async () => {
    try {
      await Promise.all([updateInterests(form.items), updatePersonal({ cvInterests: form.onCv })]);
      saved();
      toast.success('Interests saved');
    } catch (err) {
      toast.error('Failed to save interests');
      throw err;
    }
  });

  if (failed) return <LoadFailed why={failed} />;
  if (!loaded) return <FormSkeleton fields={2} />;

  return (
    <div>
      <Field label="Interests" hint={TAG_HINT}>
        <TagInput value={form.items} onChange={items => change(prev => ({ ...prev, items }))} placeholder="Add an interest, e.g. Hiking" hint={false} />
      </Field>
      <Toggle label="Show interests on the CV" checked={form.onCv} onChange={onCv => change(prev => ({ ...prev, onCv }))} />
      <SaveBar save={save} dirty={dirty} onCancel={discard} label="Save interests" />
    </div>
  );
};

export default InterestsSection;
