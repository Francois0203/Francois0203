// One repository: what it is, what it is written in, and a way to read its README or open it on GitHub.
import Button from '../../../components/Button';
import Chip from '../../../components/Chip';
import { Bone } from '../../../components/Skeleton';
import styles from './RepoCard.module.css';

const pretty = (topic) => String(topic).split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

const Star = () => <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 .9 10.2 5.4l5 .7-3.6 3.5.9 5L8 12.3l-4.5 2.3.9-5L.8 6.1l5-.7Z" /></svg>;
const Fork = () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><circle cx="4.5" cy="3.5" r="1.6" /><circle cx="11.5" cy="3.5" r="1.6" /><circle cx="8" cy="12.5" r="1.6" /><path d="M4.5 5.1v1.4c0 1 .8 1.8 1.8 1.8h3.4c1 0 1.8-.8 1.8-1.8V5.1M8 8.3v2.6" /></svg>;
const Out = () => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5" /></svg>;

const RepoCard = ({ repo, labels, onReadme }) => {
  const topics = Array.isArray(repo.topics) ? repo.topics.slice(0, 5) : [];
  const link = !repo.isPrivate && /^https:\/\/github\.com\//.test(repo.url ?? '') ? repo.url : null;
  const hasReadme = typeof repo.readme === 'string' && repo.readme.trim().length > 0;

  return (
    <article className={`glass-card ${styles.card}`}>
      <header className={styles.head}>
        <h3 className={styles.name}>{repo.name}</h3>
        {repo.isPrivate && <Chip tone="second">{labels.privateRepo}</Chip>}
      </header>

      {repo.description && <p className={styles.about}>{repo.description}</p>}

      <ul className={styles.meta}>
        {repo.language && <li><Chip tone="accent">{repo.language}</Chip></li>}
        {topics.map(topic => <li key={topic}><Chip>{pretty(topic)}</Chip></li>)}
        {repo.stars > 0 && <li className={styles.count}><Star />{repo.stars}<span className="sr-only"> {labels.stars}</span></li>}
        {repo.forks > 0 && <li className={styles.count}><Fork />{repo.forks}<span className="sr-only"> {labels.forks}</span></li>}
      </ul>

      <div className={styles.foot}>
        {hasReadme && (
          <Button variant="glass" size="sm" aria-haspopup="dialog" onClick={() => onReadme(repo)}>
            {labels.readme}<span className="sr-only">: {repo.name}</span>
          </Button>
        )}
        {link && (
          <Button variant="quiet" size="sm" href={link} target="_blank" rel="noopener noreferrer" iconEnd={<Out />}>
            {labels.onGithub}<span className="sr-only">: {repo.name}</span>
          </Button>
        )}
      </div>
    </article>
  );
};

export const RepoCardSkeleton = () => (
  <div className={`glass-card ${styles.card}`}>
    <Bone w="60%" h="1.5rem" />
    <div className={styles.lines}><Bone h="0.9rem" /><Bone h="0.9rem" /><Bone h="0.9rem" /><Bone w="55%" h="0.9rem" /></div>
    <Bone w="6rem" h="1.85rem" r="999px" />
    <div className={styles.foot}><Bone w="6.5rem" h="2.25rem" r="var(--r-field)" /></div>
  </div>
);

export default RepoCard;
