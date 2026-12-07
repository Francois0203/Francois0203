import { MdAdd } from 'react-icons/md';
import Button from '../../../../components/Button';
import { SortableList, DragHandle } from '../Sortable';
import styles from './LinesInput.module.css';

let seq = 0;
// Lines are plain strings when stored. While edited each gets an id, so a drag keeps its box.
export const toLines = (list = []) => list.map(text => ({ id: `l${(seq += 1)}`, text }));
export const fromLines = (lines) => lines.map(l => l.text.trim()).filter(Boolean);

// A list of sentences: one box each, drag to reorder, a red cross to remove.
const LinesInput = ({ value, onChange, label = 'line' }) => {
  const set = (id, text) => onChange(value.map(l => (l.id === id ? { ...l, text } : l)));
  return (
    <div>
      <SortableList items={value} getId={l => l.id} onReorder={onChange} className={styles.list} itemClassName={styles.row}>
        {(line, i, handle) => (
          <>
            <DragHandle {...handle} label={`Move ${label} ${i + 1}`} />
            <textarea rows={2} value={line.text} onChange={e => set(line.id, e.target.value)} aria-label={`${label} ${i + 1}`} />
            <button type="button" className={styles.remove} onClick={() => onChange(value.filter(l => l.id !== line.id))} aria-label={`Remove ${label} ${i + 1}`}>×</button>
          </>
        )}
      </SortableList>
      <Button size="sm" icon={<MdAdd />} onClick={() => onChange([...value, ...toLines([''])])}>Add a {label}</Button>
    </div>
  );
};

export default LinesInput;
