import formStyles from '../../AdminForms.module.css';

// A label with its input under it.
const Field = ({ label, id, hint, wide, children }) => (
  <div className={formStyles.field} data-wide={wide ? '' : undefined}>
    <label htmlFor={id}>{label}</label>
    {children}
    {hint && <p className={formStyles.fieldHint}>{hint}</p>}
  </div>
);

// A tick box with its label and an optional line of help beside it.
export const Toggle = ({ label, hint, checked, onChange, id }) => (
  <label className={formStyles.toggleRow}>
    <input id={id} type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
    <span>
      <strong>{label}</strong>
      {hint && <span className={formStyles.toggleHint}>{hint}</span>}
    </span>
  </label>
);

export default Field;
