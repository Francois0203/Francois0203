import { useState, useEffect } from 'react';
import { MdAdd, MdEdit, MdDeleteOutline } from 'react-icons/md';
import Modal from '../../../../components/Modal';
import KebabMenu from '../../../../components/KebabMenu';
import Button from '../../../../components/Button';
import { toast } from '../../../../components/Toast';
import RecordForm from '../../parts/RecordForm';
import { SortableList, DragHandle, moveItems } from '../../parts/Sortable';
import { ListSkeleton, LoadFailed } from '../../parts/Skeletons';
import formStyles from '../../AdminForms.module.css';

// A drag-ordered list of records, with the add and edit form in a window.
const RecordSection = ({ title, tone, fields, subscribe, onCreate, onUpdate, onDelete, onReorder, titleOf, metaOf }) => {
  const [records, setRecords] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [modal, setModal] = useState(null);
  const name = title.toLowerCase();

  useEffect(() => subscribe(
    (rows) => { setRecords(rows); setLoaded(true); },
    (err) => { setFailed(err?.code || true); toast.error(`Failed to load ${name}`); },
  ), [subscribe, name]);

  const close = () => setModal(null);

  // Throws on failure so the form's Save button can show it.
  const handleSave = async (data) => {
    try {
      if (modal.record) await onUpdate(modal.record.id, data);
      else await onCreate({ ...data, order: records.length });
      toast.success(`${title} entry saved`);
    } catch (err) {
      toast.error(`Failed to save the ${name} entry`);
      throw err;
    }
  };

  // The new order shows at once and is saved on the drop.
  const handleReorder = async (next) => {
    const before = records;
    setRecords(next);
    try {
      await onReorder(next.map(r => r.id));
    } catch {
      setRecords(before);
      toast.error(`Failed to save the ${name} order`);
    }
  };

  const handleDelete = async (record) => {
    if (!window.confirm(`Delete "${titleOf(record) || 'this entry'}"?`)) return;
    try {
      await onDelete(record.id);
      toast.success(`${title} entry removed`);
    } catch {
      toast.error(`Failed to delete the ${name} entry`);
    }
  };

  if (failed) return <LoadFailed why={failed} />;
  if (!loaded) return <ListSkeleton />;

  return (
    <div>
      <div className={formStyles.listHead}>
        <p className={formStyles.hint}>
          {records.length > 1 ? 'Click an entry to edit it. Drag the handle to reorder.' : `${records.length} ${records.length === 1 ? 'entry' : 'entries'}`}
        </p>
        <Button variant="primary" size="sm" icon={<MdAdd />} onClick={() => setModal({})}>Add</Button>
      </div>

      {records.length === 0 && <p className={`glass-well ${formStyles.empty}`}>No {name} entries yet.</p>}

      <SortableList className={formStyles.list} items={records} getId={r => r.id} onReorder={handleReorder} itemClassName={`glass-card ${formStyles.listRow}`}>
        {(rec, i, handle) => (
          <>
            <DragHandle {...handle} label={`Move ${name} entry ${i + 1}`} />
            <button type="button" className={formStyles.listRowContent} onClick={() => setModal({ record: rec })}>
              <span className={formStyles.rowTitle}>{titleOf(rec)}</span>
              <span className={formStyles.rowMeta}>{metaOf(rec)}</span>
              {rec.showOnCv === false && <span className={`glass-chip ${formStyles.flag}`}>not on the CV</span>}
            </button>
            <KebabMenu
              ariaLabel={`More actions for ${titleOf(rec) || `${name} entry ${i + 1}`}`}
              items={[
                { label: 'Edit', icon: <MdEdit />, onSelect: () => setModal({ record: rec }) },
                ...moveItems(records, i, handleReorder),
                { label: 'Delete', icon: <MdDeleteOutline />, danger: true, onSelect: () => handleDelete(rec) },
              ]}
            />
          </>
        )}
      </SortableList>

      <Modal open={!!modal} onClose={close} title={modal?.record ? `Edit ${name}` : `Add ${name}`} size="lg" tone={tone} className={formStyles.ui}>
        {modal && <RecordForm fields={fields} initial={modal.record ?? {}} onSave={handleSave} onCancel={close} onSaved={close} />}
      </Modal>
    </div>
  );
};

export default RecordSection;
