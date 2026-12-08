import { useState, useEffect } from 'react';
import { MdDeleteOutline, MdReply } from 'react-icons/md';
import { subscribeMessages, deleteMessage } from '../../../../firebase/admin';
import { toast } from '../../../../components/Toast';
import KebabMenu from '../../../../components/KebabMenu';
import { ListSkeleton, LoadFailed } from '../../parts/Skeletons';
import formStyles from '../../AdminForms.module.css';
import styles from './MessagesSection.module.css';

const when = (ts) => {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleString();
};

const MessagesSection = () => {
  const [messages, setMessages] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => subscribeMessages(
    (rows) => { setMessages(rows); setLoaded(true); },
    (err) => { setFailed(err?.code || true); toast.error('Failed to load messages'); },
  ), []);

  const remove = async (id) => {
    if (!window.confirm('Delete this message?')) return;
    try {
      await deleteMessage(id);
      toast.success('Message removed');
    } catch {
      toast.error('Failed to delete the message');
    }
  };

  if (failed) return <LoadFailed why={failed} />;
  if (!loaded) return <ListSkeleton />;
  if (messages.length === 0) return <p className={`glass-well ${formStyles.empty}`}>No messages yet.</p>;

  return (
    <div className={formStyles.list}>
      {messages.map(m => (
        <article key={m.id} className={`glass-card ${styles.message}`}>
          <header className={styles.head}>
            <div className={styles.from}>
              <span className={formStyles.rowTitle}>{m.name}</span>
              <a href={`mailto:${m.email}`} className={formStyles.rowMeta}>{m.email}</a>
              <span className={formStyles.rowMeta}>{when(m.createdAt)}</span>
            </div>
            <KebabMenu
              ariaLabel={`More actions for the message from ${m.name}`}
              items={[
                { label: 'Reply by email', icon: <MdReply />, onSelect: () => { window.location.href = `mailto:${m.email}`; } },
                { label: 'Delete', icon: <MdDeleteOutline />, danger: true, onSelect: () => remove(m.id) },
              ]}
            />
          </header>
          <p className={styles.body}>{m.message}</p>
        </article>
      ))}
    </div>
  );
};

export default MessagesSection;
