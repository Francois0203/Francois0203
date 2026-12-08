// Form fields in glass wells. Field wraps any control with its label, hint and error; Input, Textarea and Select are the controls.
// <Field label="Email" error={msg} hint="..."><Input type="email" ... /></Field>
import { cloneElement, useEffect, useId } from 'react';
import { sound } from '../../audio';
import styles from './Field.module.css';

const Warn = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2" /><path d="M8 4.8v3.7M8 11v.2" /></svg>
);

const Tick = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 5" /></svg>
);

const Field = ({ label, hint, error, valid, required, className = '', children }) => {
  const id = useId();
  const noteId = `${id}-note`;
  const state = error ? 'error' : valid ? 'valid' : undefined;
  const wrong = Boolean(error);

  // A new error knocks once. It waits a beat, so a failed send's own sound comes first and stands in for it.
  useEffect(() => {
    if (!wrong) return undefined;
    const timer = setTimeout(() => sound.play('invalid'), 40);
    return () => clearTimeout(timer);
  }, [wrong]);
  return (
    <div className={`${styles.field} ${className}`} data-state={state}>
      {label && <label htmlFor={id} className={styles.label}>{label}{required && <span className={styles.need} aria-hidden="true"> *</span>}</label>}
      <div className={styles.control}>
        {cloneElement(children, { id, required, 'aria-invalid': error ? true : undefined, 'aria-describedby': error || hint ? noteId : undefined })}
        {state && <span className={styles.badge} aria-hidden="true">{error ? <Warn /> : <Tick />}</span>}
      </div>
      {/* The line is always there, so a message appearing never pushes the form down. */}
      <p id={noteId} className={styles.note} role={error ? 'alert' : undefined}>{error || hint || ' '}</p>
    </div>
  );
};

export const Input = (props) => <input className={styles.input} {...props} />;
export const Textarea = (props) => <textarea className={styles.input} {...props} />;

export const Select = ({ options = [], placeholder, ...rest }) => (
  <span className={styles.selectWrap}>
    <select className={`${styles.input} ${styles.select}`} {...rest}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map(o => (typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
    </select>
    <svg className={styles.caret} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5.5 8 4.5 4.5L14.5 8" /></svg>
  </span>
);

export default Field;
