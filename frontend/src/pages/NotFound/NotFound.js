import { useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useCopy } from '../../content/copy/store';
import Button from '../../components/Button';
import Chip from '../../components/Chip';
import Compass from '../../components/Compass';
import Scene from '../../components/Scene';
import styles from './NotFound.module.css';

// A wrong address, said the way a server would say it, with a way home and a way to get in touch.
const NotFound = () => {
  const t = useCopy('notFound');
  const { pathname } = useLocation();
  // Long addresses are cut short so the readout stays on one line.
  const path = pathname.length > 38 ? `${pathname.slice(0, 37)}...` : pathname;
  // The lost needle settles on the way home: the first button.
  const actions = useRef(null);
  const home = useCallback(() => actions.current?.firstElementChild, []);

  return (
    <section className={`page-column ${styles.page}`}>
      <div className={`glass-panel ${styles.panel}`}>
        <Scene name="lost" className={styles.scene} />
        <Chip tone="danger">{t.chip}</Chip>
        <h1 className={styles.title}>{t.title}</h1>
        <p className={styles.text}>{t.text}</p>
        <p className={`glass-well ${styles.readout}`}>
          <span><span className={styles.verb}>{t.request}</span> {path}</span>
          <span className={styles.answer}>{t.answer}</span>
        </p>
        <div ref={actions} className={styles.actions}>
          <Button variant="primary" size="lg" to="/">{t.primary}</Button>
          <Button variant="glass" size="lg" to="/contact">{t.secondary}</Button>
        </div>
      </div>
      <Compass mode="lost" toward={home} className={styles.compass} label={t.compassLabel} />
    </section>
  );
};

export default NotFound;
