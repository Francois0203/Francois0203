import Button from '../../../../components/Button';
import styles from './SaveBar.module.css';

// The foot of a section. It stays in view and says whether there are edits to save: a green Save, a red Cancel.
const SaveBar = ({ save, dirty, onCancel, label = 'Save' }) => (
  <div className={`glass-nav ${styles.bar}`} data-dirty={dirty ? '' : undefined}>
    <span className={styles.state} role="status">
      <span className={styles.dot} aria-hidden="true" />
      {dirty ? 'Unsaved changes' : 'Everything is saved'}
    </span>
    {dirty && onCancel && <Button variant="danger" onClick={onCancel} disabled={save.busy}>Cancel</Button>}
    {/* Stays lit while it shows the tick, even though nothing is left to save. */}
    <Button variant="save" status={save.status} onClick={() => save.run()} disabled={!dirty && save.status === 'idle'} aria-label={label}>
      <span className={styles.long}>{label}</span>
      <span className={styles.short}>Save</span>
    </Button>
  </div>
);

export default SaveBar;
