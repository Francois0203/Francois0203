import PageIntro from '../PageIntro';
import Button from '../Button';
import { useCopy } from '../../content/copy/store';
import styles from './ComingSoon.module.css';

// Stands in for a page that is not built yet. Delete it once every page has its content.
const ComingSoon = ({ title }) => {
  const t = useCopy('pages');
  return (
    <>
      <PageIntro title={title}><p>{t.building}</p></PageIntro>
      <div className={`page-column ${styles.actions}`}>
        <Button variant="glass" to="/">{t.backHome}</Button>
      </div>
    </>
  );
};

export default ComingSoon;
