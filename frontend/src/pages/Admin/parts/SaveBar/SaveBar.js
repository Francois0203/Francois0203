import Button from '../../../../components/Button';
import styles from './SaveBar.module.css';

// The bottom of a section: a green Save, and a red Cancel once something has changed.
const SaveBar = ({ save, dirty, onCancel, label = 'Save' }) => (
  <div className={styles.bar}>
    <Button variant="save" status={save.status} onClick={() => save.run()} disabled={!dirty}>{label}</Button>
    {dirty && onCancel && <Button variant="danger" onClick={onCancel} disabled={save.busy}>Cancel</Button>}
    {dirty && (
      <span className={styles.unsaved} role="status">
        <span className={styles.dot} aria-hidden="true" />
        Unsaved changes
      </span>
    )}
  </div>
);

export default SaveBar;
