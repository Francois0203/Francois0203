import KitField, { Input, Textarea, Select } from '../../../../components/Field';
import Switch from '../../../../components/Switch';
import formStyles from '../../AdminForms.module.css';

// The site's Field, placed on the admin form grid. `wide` takes the whole row.
const Field = ({ wide, className = '', ...rest }) => (
  <KitField className={[formStyles.field, wide ? formStyles.wide : '', className].filter(Boolean).join(' ')} {...rest} />
);

// A switch with its label and an optional line of help, in a well.
export const Toggle = ({ label, hint, checked, onChange }) => (
  <div className={`glass-well ${formStyles.toggleRow}`}>
    <Switch checked={checked} onChange={v => onChange(v)} className={formStyles.toggle}>
      <span className={formStyles.toggleText}>
        <strong>{label}</strong>
        {hint && <span className={formStyles.toggleHint}>{hint}</span>}
      </span>
    </Switch>
  </div>
);

export { Input, Textarea, Select };
export default Field;
