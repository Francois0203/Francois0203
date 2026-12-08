import { useMemo, useRef, useState, useEffect } from 'react';
import { MdRefresh, MdSearch, MdClose } from 'react-icons/md';
import { subscribeCopy, updateCopy } from '../../../../firebase/admin';
import { COPY_SCHEMA, COPY_AREAS } from '../../../../content/copy';
import { setCopyOverrides } from '../../../../content/copy/store';
import { toast } from '../../../../components/Toast';
import useAsyncAction from '../../../../hooks/useAsyncAction';
import useDraft from '../../hooks/useDraft';
import { Select } from '../../parts/Field';
import SaveBar from '../../parts/SaveBar';
import { FormSkeleton, LoadFailed } from '../../parts/Skeletons';
import formStyles from '../../AdminForms.module.css';
import styles from './SiteCopySection.module.css';

// Every field shows its saved wording, or the original when nothing is saved.
const toDraft = (saved = {}) => Object.fromEntries(COPY_SCHEMA.map(group => [
  group.key,
  Object.fromEntries(group.fields.map((f) => {
    const ov = saved?.[group.key]?.[f.key];
    return [f.key, typeof ov === 'string' && ov !== '' ? ov : f.default];
  })),
]));

// Only wording that differs from the original is stored.
const toOverrides = (draft) => {
  const out = {};
  for (const group of COPY_SCHEMA) {
    const changed = group.fields.filter((f) => {
      const val = draft[group.key]?.[f.key] ?? '';
      return val.trim() !== '' && val !== f.default;
    });
    if (changed.length) out[group.key] = Object.fromEntries(changed.map(f => [f.key, draft[group.key][f.key]]));
  }
  return out;
};

// "Form - heading" becomes the part "Form" and the field name "Heading".
const splitLabel = (label) => {
  const at = label.indexOf(' - ');
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  return at > 0 ? [label.slice(0, at), cap(label.slice(at + 3))] : ['General', label];
};

// The fields of one group, gathered into parts by the start of their label.
const partsOf = (fields) => {
  const parts = [];
  fields.forEach((f) => {
    const [part, name] = splitLabel(f.label);
    let p = parts.find(x => x.name === part);
    if (!p) parts.push(p = { name: part, fields: [] });
    p.fields.push({ ...f, name });
  });
  return parts;
};

const SiteCopySection = () => {
  const { form: draft, change, loaded, failed, dirty, saved, discard } = useDraft(subscribeCopy, toDraft, 'the site copy');
  const [activeKey, setActiveKey] = useState(COPY_SCHEMA[0].key);
  const [query, setQuery] = useState('');
  const mainRef = useRef(null);

  const set = (groupKey, fieldKey, value) => change(prev => ({ ...prev, [groupKey]: { ...prev[groupKey], [fieldKey]: value } }));

  const save = useAsyncAction(async () => {
    try {
      const next = toOverrides(draft);
      await updateCopy(next);
      setCopyOverrides(next);
      saved();
      toast.success('Site copy saved');
    } catch (err) {
      toast.error('Failed to save the site copy');
      throw err;
    }
  });

  // How many fields in each group differ from the original wording.
  const edited = useMemo(() => Object.fromEntries(COPY_SCHEMA.map(g => [
    g.key, g.fields.filter(f => (draft[g.key]?.[f.key] ?? '') !== f.default).length,
  ])), [draft]);

  // Searching looks through every group's labels and current wording.
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return COPY_SCHEMA.map(g => ({
      group: g,
      fields: g.fields.filter(f => `${f.label} ${draft[g.key]?.[f.key] ?? ''}`.toLowerCase().includes(q)),
    })).filter(r => r.fields.length);
  }, [query, draft]);

  // A new area or search starts the fields from the top.
  useEffect(() => { mainRef.current?.scrollIntoView({ block: 'nearest' }); }, [activeKey, query]);

  if (failed) return <LoadFailed why={failed} />;
  if (!loaded) return <FormSkeleton />;

  const active = COPY_SCHEMA.find(g => g.key === activeKey) ?? COPY_SCHEMA[0];
  const pick = (key) => { setActiveKey(key); setQuery(''); };

  const renderParts = (group, fields, prefix = '') => partsOf(fields).map(part => (
    <section key={`${group.key}-${part.name}`} className={`glass-card ${styles.part}`} data-tone={group.tone}>
      <h3 className={styles.partTitle}>{prefix}{part.name}</h3>
      {part.fields.map((f) => {
        const id = `copy-${group.key}-${f.key}`;
        const value = draft[group.key]?.[f.key] ?? '';
        return (
          <div key={f.key} className={styles.field} data-modified={value !== f.default ? '' : undefined}>
            <div className={styles.fieldHead}>
              <label htmlFor={id}>{f.name}</label>
              {value !== f.default && (
                <button type="button" className={styles.reset} onClick={() => set(group.key, f.key, f.default)} title="Back to the original wording">
                  <MdRefresh aria-hidden="true" /> Reset
                </button>
              )}
            </div>
            {f.type === 'textarea'
              ? <textarea id={id} value={value} onChange={e => set(group.key, f.key, e.target.value)} rows={f.rows ?? 3} />
              : <input id={id} type="text" value={value} onChange={e => set(group.key, f.key, e.target.value)} />}
          </div>
        );
      })}
    </section>
  ));

  return (
    <div className={styles.layout}>
      <aside className={styles.side}>
        <label className={styles.search}>
          <MdSearch aria-hidden="true" />
          <input type="search" placeholder="Search all wording" aria-label="Search all wording" value={query} onChange={e => setQuery(e.target.value)} />
          {query && <button type="button" className={styles.clear} onClick={() => setQuery('')} aria-label="Clear search"><MdClose aria-hidden="true" /></button>}
        </label>

        {/* Phones get a dropdown in place of the list. */}
        <div className={styles.picker}>
          <Select value={activeKey} onChange={e => pick(e.target.value)} aria-label="Area of the site" options={COPY_SCHEMA.map(g => ({ value: g.key, label: `${g.area}: ${g.label}` }))} />
        </div>

        <nav className={styles.list} aria-label="Areas of the site">
          {COPY_AREAS.map(area => (
            <div key={area}>
              <p className={styles.areaLabel}>{area}</p>
              {COPY_SCHEMA.filter(g => g.area === area).map(g => (
                <button key={g.key} type="button" className={styles.item} data-tone={g.tone} aria-current={!results && g.key === activeKey ? 'true' : undefined} onClick={() => pick(g.key)}>
                  <span className={styles.dot} aria-hidden="true" />
                  <span className={styles.itemText}>
                    <span className={styles.itemName}>{g.label}</span>
                    <span className={styles.itemHint}>{g.hint}</span>
                  </span>
                  {edited[g.key] > 0 && <span className={styles.badge} title={`${edited[g.key]} changed`}>{edited[g.key]}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div ref={mainRef} className={styles.main}>
        {results ? (
          <>
            <h2 className={styles.title}>{results.reduce((n, r) => n + r.fields.length, 0)} matches</h2>
            <p className={formStyles.hint}>Everything that mentions "{query.trim()}", in every area.</p>
            {results.length === 0
              ? <p className={`glass-well ${formStyles.empty}`}>Nothing matches. Try another word.</p>
              : results.map(r => renderParts(r.group, r.fields, `${r.group.label}: `))}
          </>
        ) : (
          <>
            <h2 className={styles.title}>{active.label}</h2>
            <p className={formStyles.hint}>{active.hint}. Edit any wording, then save. Reset brings back the original.</p>
            {renderParts(active, active.fields)}
          </>
        )}

        <SaveBar save={save} dirty={dirty} onCancel={discard} label="Save site copy" />
      </div>
    </div>
  );
};

export default SiteCopySection;
