import { useLocation } from 'react-router-dom';
import { useCopy } from '../../content/copy/store';
import Button from '../../components/Button';
import Chip from '../../components/Chip';
import ParticleTree from '../../components/ParticleTree';
import styles from './NotFound.module.css';

// A wrong address, said the way a server would say it, with a way home and a way to get in touch.
const NotFound = () => {
  const t = useCopy('notFound');
  const home = useCopy('home');
  const { pathname } = useLocation();
  // Long addresses are cut short so the readout stays on one line.
  const path = pathname.length > 38 ? `${pathname.slice(0, 37)}...` : pathname;

  return (
    <section className={`page-column ${styles.page}`}>
      <div className={`glass-panel ${styles.panel}`}>
        <Chip tone="danger">{t.chip}</Chip>
        <h1 className={styles.title}>{t.title}</h1>
        <p className={styles.text}>{t.text}</p>
        <p className={`glass-well ${styles.readout}`}>
          <span><span className={styles.verb}>{t.request}</span> {path}</span>
          <span className={styles.answer}>{t.answer}</span>
        </p>
        <div className={styles.actions}>
          <Button variant="primary" size="lg" to="/">{t.primary}</Button>
          <Button variant="glass" size="lg" to="/contact">{t.secondary}</Button>
        </div>
      </div>
      <ParticleTree size="sapling" className={styles.sapling} label={home.treeLabel} />
    </section>
  );
};

export default NotFound;
