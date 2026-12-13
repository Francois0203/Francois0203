import { useState } from 'react';
import { toast } from '../../../../components/Toast';
import Button from '../../../../components/Button';
import useAsyncAction from '../../../../hooks/useAsyncAction';
import { labelOf } from '../../../../content/records';
import TagInput from '../TagInput';
import Field, { Toggle, Input, Textarea, Select } from '../Field';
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
  const [missing, setMissing] = useState([]);

  const set = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setMissing(prev => prev.filter(k => k !== key));
  };

  const save = useAsyncAction(async () => {
    const empty = fields.filter(f => f.required && !String(form[f.key] ?? '').trim()).map(f => f.key);
    setMissing(empty);
    if (empty.length) {
      toast.warning('Fill in the marked fields first.');
      document.querySelector(`[data-record-field="${empty[0]}"]`)?.focus();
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
          if (f.type === 'toggle') return <div key={f.key} className={formStyles.span}><Toggle label={f.label} hint={f.hint} checked={Boolean(form[f.key])} onChange={v => set(f.key, v)} /></div>;
          const shared = { value: form[f.key], 'data-record-field': f.key };
          return (
            <Field key={f.key} label={f.label} hint={f.hint} required={f.required} error={missing.includes(f.key) ? 'This is needed.' : undefined} wide={f.type === 'textarea' || f.type === 'tags'}>
              {f.type === 'select' ? (
                <Select {...shared} options={f.options} placeholder={f.placeholder ?? 'Not set'} onChange={e => set(f.key, e.target.value)} />
              ) : f.type === 'textarea' ? (
                <Textarea {...shared} onChange={e => set(f.key, e.target.value)} rows={5} />
              ) : f.type === 'tags' ? (
                <TagInput value={form[f.key]} onChange={v => set(f.key, v)} placeholder={f.placeholder ?? 'Add a tag, e.g. Terraform'} hint={false} />
              ) : (
                <Input {...shared} type="text" onChange={e => set(f.key, e.target.value)} placeholder={f.placeholder} />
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
