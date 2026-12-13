// The story so far: one card per record that points at a picture, oldest first, in a row that scrolls sideways.
// Records without a picture are left out, and with none at all the whole section is.
import { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { entryId, isCurrent, startKey, yearOf } from '../../../content/records';
import Button from '../../../components/Button';
import Scene, { SCENES } from '../../../components/Scene';
import styles from './Story.module.css';

const Chevron = ({ back = false }) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={back ? { transform: 'scaleX(-1)' } : undefined}><path d="m8 5 5 5-5 5" /></svg>
);

const storyOf = (data) => [
  ...(data?.experience ?? []).map(r => ({ record: r, title: r.role, place: r.company })),
  ...(data?.education ?? []).map(r => ({ record: r, title: [r.degree, r.field].filter(Boolean).join(', ') || r.institution, place: r.degree || r.field ? r.institution : '' })),
  ...(data?.certifications ?? []).map(r => ({ record: r, title: r.credential, place: r.issuer, once: true })),
].filter(e => e.title && SCENES[e.record.scene] && startKey(e.record) !== null)
  .sort((a, b) => startKey(a.record) - startKey(b.record));

const Story = ({ data, t }) => {
  const row = useRef(null);
  const cards = useMemo(() => storyOf(data), [data]);
  if (!cards.length) return null;

  const years = ({ record, once }) => {
    const from = yearOf(record.start);
    const until = once ? from : isCurrent(record) ? t.storyNow : yearOf(record.end);
    return from && until && from !== until ? `${from} ${t.storyTo} ${until}` : from || until;
  };

  // Moves by one card. The browser does the gliding, so nothing here runs per frame.
  const step = (way) => {
    const el = row.current;
    const card = el?.firstElementChild;
    if (!card) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.noAnimations === 'true';
    el.scrollBy({ left: way * (card.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap || 0)), behavior: calm ? 'auto' : 'smooth' });
  };

  return (
    <section className={`page-column ${styles.story}`} aria-labelledby="story-heading">
      <div className={styles.head}>
        <div>
          <h2 id="story-heading" className={styles.title}>{t.storyHeading}</h2>
          <p className={styles.intro}>{t.storyText}</p>
        </div>
        {cards.length > 1 && (
          <div className={styles.steps}>
            <Button round variant="glass" icon={<Chevron back />} aria-label={t.storyPrev} onClick={() => step(-1)} />
            <Button round variant="glass" icon={<Chevron />} aria-label={t.storyNext} onClick={() => step(1)} />
          </div>
        )}
      </div>
      <ol ref={row} className={styles.row} tabIndex={0} aria-labelledby="story-heading">
        {cards.map(card => (
          <li key={card.record.id} className={styles.item}>
            <Link to={`/experience#${entryId(card.record.id)}`} className={`glass-card ${styles.card}`}>
              <Scene name={card.record.scene} />
              <span className={styles.when}>{years(card)}</span>
              <span className={styles.what}>{card.title}</span>
              {card.place && <span className={styles.where}>{card.place}</span>}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
};

export default Story;
