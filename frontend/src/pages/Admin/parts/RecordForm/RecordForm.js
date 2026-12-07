import { useState } from 'react';
import { toast } from '../../../../components/Toast';
import Button from '../../../../components/Button';
import useAsyncAction from '../../../../hooks/useAsyncAction';
import { labelOf } from '../../../../content/records';
import TagInput from '../TagInput';
import Field, { Toggle } from '../Field';
import formStyles from '../../AdminForms.module.css';

const SHOW_CHECK_MS = 650;

// Add and edit form for records. onSave must reject when the save fails.
const RecordForm = ({ fields, initial = {}, onSave, onCancel, onSaved }) => {
  const [form, setForm] = useState(() => {
    const f = {};
    fields.forEach(({ key, type, default: fallback }) => {
      if (type === 'toggle') f[key] = initial[key] ?? fallback ?? false;
      else if (type === 'tags') f[key] = (initial[key] ?? []).map(labelOf).filter(Boolean);
      else f[key] = String(initial[key] ?? '');
    });
    return f;
  });

  const set = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const save = useAsyncAction(async () => {
    const missing = fields.find(f => f.required && !String(form[f.key] ?? '').trim());
    if (missing) {
      toast.warning(`"${missing.label}" is required.`);
      document.getElementById(`rf-${missing.key}`)?.focus();
      return false;
    }
    await onSave({ ...form });
    return true;
  });

  const submit = async () => {
    if (await save.run() === true) setTimeout(() => onSaved?.(), SHOW_CHECK_MS);
  };

  return (
    <div>
      <div className={formStyles.grid}>
        {fields.map((f) => {
          const id = `rf-${f.key}`;
          if (f.type === 'toggle') return <div key={f.key} className={formStyles.span}><Toggle id={id} label={f.label} hint={f.hint} checked={Boolean(form[f.key])} onChange={v => set(f.key, v)} /></div>;
          return (
            <Field key={f.key} id={id} label={f.label} wide={f.type === 'textarea' || f.type === 'tags'}>
              {f.type === 'select' ? (
                <select id={id} value={form[f.key]} onChange={e => set(f.key, e.target.value)}>
                  <option value="">Not set</option>
                  {f.options.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea id={id} value={form[f.key]} onChange={e => set(f.key, e.target.value)} rows={5} />
              ) : f.type === 'tags' ? (
                <TagInput id={id} value={form[f.key]} onChange={v => set(f.key, v)} placeholder={f.placeholder ?? 'Add a tag, e.g. React'} hint={false} />
              ) : (
                <input id={id} type="text" value={form[f.key]} onChange={e => set(f.key, e.target.value)} placeholder={f.placeholder} />
              )}
            </Field>
          );
        })}
      </div>

      <div className={formStyles.actions}>
        <Button variant="danger" onClick={onCancel} disabled={save.busy}>Cancel</Button>
        <Button variant="save" status={save.status} onClick={submit}>Save</Button>
      </div>
    </div>
  );
};

export default RecordForm;
