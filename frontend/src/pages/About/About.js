import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import usePortfolio from '../../hooks/usePortfolio';
import { useCopy } from '../../content/copy/store';
import { githubAvatar } from '../../content/avatar';
import { area, namesOf, periodOf, skillGroups, supportOf } from '../../content/records';
import { paragraphs, sentences } from '../../content/text';
import { sound } from '../../audio';
import Button from '../../components/Button';
import CvButton from '../../components/CvButton';
import SupportButton from '../../components/SupportButton';
import Chip from '../../components/Chip';
import Modal from '../../components/Modal';
import Skeleton, { Bone } from '../../components/Skeleton';
import DiagramWindow from '../../components/DiagramWindow';
import ParticleTree from '../../components/ParticleTree';
import { correlatorScene } from '../../particles/scenes/correlator';
import styles from './About.module.css';

const Arrow = ({ back = false }) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={back ? { transform: 'scaleX(-1)' } : undefined}><path d="M4 10h12M11.5 5.5 16 10l-4.5 4.5" /></svg>
);

// A long summary reads better as an opening line and short paragraphs. Text the writer already split is left alone.
const summaryOf = (text) => {
  const blocks = paragraphs(text);
  if (blocks.length !== 1) return blocks;
  const all = sentences(blocks[0]);
  const out = all.slice(0, 1);
  for (let i = 1; i < all.length; i += 2) out.push(all.slice(i, i + 2).join(' '));
  return out;
};

// The page in the shape it will have, shown while the record loads.
const Waiting = ({ label }) => (
  <Skeleton label={label} className={`page-column ${styles.hero}`}>
    <div className={styles.waitLines}>
      <Bone w="min(16rem, 70%)" h="4rem" />
      {[100, 92, 97, 95, 99, 60].map((w, i) => <Bone key={i} w={`${w}%`} h="1.1rem" />)}
      <Bone w="13rem" h="3.25rem" r="16px" />
    </div>
    <Bone h="30rem" r="var(--r-card)" />
  </Skeleton>
);

const Photos = ({ photos, t }) => {
  const [open, setOpen] = useState(null);
  const photo = open === null ? null : photos[open];
  const step = useCallback((by) => {
    sound.play(by > 0 ? 'next' : 'prev');
    setOpen(at => (at === null ? at : (at + by + photos.length) % photos.length));
  }, [photos.length]);

  useEffect(() => {
    if (open === null) return undefined;
    const onKey = (e) => { if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, step]);

  const nameOf = (p, i) => p.caption || p.where || `${t.photoPlain} ${i + 1}`;

  return (
    <>
      <ul className={styles.wall}>
        {photos.map((p, i) => (
          <li key={p.id ?? i}>
            <button type="button" className={`glass-card glass-press ${styles.tile}`} onClick={() => setOpen(i)} aria-label={`${t.photoOpen} ${nameOf(p, i)}`}>
              <span className={styles.frame} style={{ backgroundColor: p.tint || undefined }}>
                <img src={p.thumb || p.src} alt="" loading="lazy" decoding="async" />
              </span>
              <span className={styles.caption}>
                <strong>{nameOf(p, i)}</strong>
                {(p.caption ? [p.where, p.when] : [p.when]).filter(Boolean).length > 0 && <small>{(p.caption ? [p.where, p.when] : [p.when]).filter(Boolean).join(', ')}</small>}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Modal open={Boolean(photo)} onClose={() => setOpen(null)} title={photo ? nameOf(photo, open) : ''} size="lg">
        {photo && (
          <figure className={styles.viewer}>
            <img key={photo.id} src={photo.src || photo.thumb} alt={[photo.caption, photo.where].filter(Boolean).join(', ')} style={{ '--ratio': photo.w && photo.h ? (photo.w / photo.h).toFixed(4) : undefined, backgroundImage: photo.thumb ? `url("${photo.thumb}")` : undefined }} />
            <figcaption className={styles.viewerBar}>
              <span>{[photo.where, photo.when].filter(Boolean).join(', ')}{photo.note ? `. ${photo.note}` : ''}</span>
              {photos.length > 1 && (
                <span className={styles.viewerNav}>
                  <Button variant="glass" size="sm" round mute icon={<Arrow back />} aria-label={t.photoPrev} onClick={() => step(-1)} />
                  <span aria-live="polite">{open + 1} {t.photoOf} {photos.length}</span>
                  <Button variant="glass" size="sm" round mute icon={<Arrow />} aria-label={t.photoNext} onClick={() => step(1)} />
                </span>
              )}
            </figcaption>
          </figure>
        )}
      </Modal>
    </>
  );
};

const About = () => {
  const { data, loading, failed, retry } = usePortfolio();
  const pages = useCopy('pages');
  const t = useCopy('about');
  const bio = useCopy('bio');

  const view = useMemo(() => {
    if (!data) return null;
    const personal = data.personal ?? {};
    const match = t.studyMatch.trim().toLowerCase();
    return {
      personal,
      photo: personal.photoUrl || githubAvatar(data.social ?? []),
      summary: summaryOf(personal.summary || personal.description || ''),
      // Town and country only. The street stays private.
      location: area(data.contact?.location),
      languages: namesOf(personal.languages),
      availability: data.contact?.availability?.message || '',
      open: data.contact?.availability?.status === 'open',
      skills: skillGroups(data.skills).filter(g => g.items.length),
      interests: namesOf(data.interests),
      study: match ? (data.education ?? []).find(e => String(e.description ?? '').toLowerCase().includes(match)) : null,
      photos: (data.photos ?? []).filter(p => p.src || p.thumb),
      support: supportOf(data.donation),
    };
  }, [data, t.studyMatch]);

  const words = useMemo(() => ({ dishes: t.studyDishes, correlator: t.studyCorrelator, beam: t.studyBeam }), [t.studyDishes, t.studyCorrelator, t.studyBeam]);
  const picture = useCallback((narrow) => correlatorScene(words, narrow), [words]);

  return (
    <>
      {failed && (
        <div className={`page-column ${styles.failed}`} role="alert">
          <h1>{pages.aboutTitle}</h1>
          <p>{bio.failed}</p>
          <Button variant="primary" onClick={retry}>{bio.retry}</Button>
        </div>
      )}

      {loading && <Waiting label={t.loading} />}

      {view && (
        <>
          <header className={`page-column ${styles.hero}`}>
            <div className={styles.words}>
              <h1 className={styles.title}>{pages.aboutTitle}</h1>
              {view.summary.map((block, i) => <p key={i} className={i === 0 && view.summary.length > 1 ? styles.lead : styles.text}>{block}</p>)}
              <div className={styles.actions}>
                <CvButton data={data} size="lg" variant="primary" />
                <Button variant="glass" size="lg" to="/experience" iconEnd={<Arrow />}>{t.experienceLink}</Button>
              </div>
            </div>

            <aside className={`glass-card ${styles.card}`} aria-label={t.factsHeading}>
              {view.photo && (
                <div className={styles.portrait}>
                  <img src={view.photo} alt={`${t.photoAlt} ${view.personal.name ?? ''}`.trim()} width="480" height="480" decoding="async" fetchPriority="high" />
                </div>
              )}
              <div className={styles.who}>
                <p className={styles.name}>{view.personal.name}</p>
                {view.personal.title && <p className={styles.role}>{view.personal.title}</p>}
              </div>
              <dl className={styles.facts}>
                {view.location && <div><dt>{t.basedLabel}</dt><dd>{view.location}</dd></div>}
                {view.languages.length > 0 && <div><dt>{t.languagesLabel}</dt><dd>{view.languages.join(', ')}</dd></div>}
                {view.availability && <div><dt>{t.availabilityLabel}</dt><dd>{view.open ? <Chip tone="ok" className={styles.open}>{view.availability}</Chip> : view.availability}</dd></div>}
              </dl>
            </aside>
          </header>

          {view.skills.length > 0 && (
            <section className={`page-column ${styles.section}`} aria-labelledby="skills-heading">
              <h2 id="skills-heading" className={styles.heading}>{bio.skillsHeading}</h2>
              <p className={styles.sub}>{t.skillsText}</p>
              <ul className={styles.groups}>
                {view.skills.map((group, i) => (
                  <li key={group.name || i} className={`glass-card ${styles.group}`}>
                    <h3 className={styles.groupTitle}>{group.name || bio.skillsOther}</h3>
                    <ul className={styles.chips}>
                      {group.items.map(item => <li key={item}><Chip>{item}</Chip></li>)}
                    </ul>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {view.study && (
            <section className={`page-column ${styles.section} ${styles.study}`} aria-labelledby="study-heading">
              <DiagramWindow title={view.study.degree || t.studyHeading} label={t.studyAlt} scene={picture} className={styles.window}>
                <p>{t.studyNote}</p>
              </DiagramWindow>
              <div className={styles.studyWords}>
                <h2 id="study-heading" className={styles.heading}>{t.studyHeading}</h2>
                <h3 className={styles.groupTitle}>{[view.study.degree, view.study.field].filter(Boolean).join(', ')}</h3>
                <p className={styles.meta}>{[view.study.institution, periodOf(view.study, bio.presentLabel)].filter(Boolean).join(', ')}</p>
                {paragraphs(view.study.description).map((block, i) => <p key={i} className={styles.text}>{block}</p>)}
                <Button variant="glass" to="/experience#education" iconEnd={<Arrow />}>{t.studyLink}</Button>
              </div>
            </section>
          )}

          {view.support && (
            <section className={`page-column ${styles.supportRow}`} aria-labelledby="support-heading">
              <div className={`glass-card ${styles.support}`}>
                <div className={styles.supportWords}>
                  <h2 id="support-heading" className={styles.groupTitle}>{view.support.title}</h2>
                  {view.support.text && <p className={styles.supportText}>{view.support.text}</p>}
                  <p className={styles.fine}>{t.supportFine} <Link to="/terms">{t.supportTerms}</Link>.</p>
                </div>
                <SupportButton href={view.support.link} note={t.supportNewTab} className={styles.supportButton}>{view.support.button}</SupportButton>
              </div>
            </section>
          )}

          {view.interests.length > 0 && (
            <section className={`page-column ${styles.section}`} aria-labelledby="interests-heading">
              <h2 id="interests-heading" className={styles.heading}>{bio.interestsHeading}</h2>
              <ul className={`${styles.chips} ${styles.loose}`}>
                {view.interests.map((item, i) => <li key={item}><Chip tone={i % 2 ? 'second' : 'accent'}>{item}</Chip></li>)}
              </ul>
            </section>
          )}

          {view.photos.length > 0 && (
            <section className={`page-column ${styles.section}`} aria-labelledby="photos-heading">
              <h2 id="photos-heading" className={styles.heading}>{t.photosHeading}</h2>
              <Photos photos={view.photos} t={t} />
            </section>
          )}

          <section className={`page-column ${styles.section} ${styles.last}`} aria-labelledby="cv-heading">
            <div className={`glass-panel ${styles.band}`}>
              <ParticleTree size="sapling" className={styles.sapling} label={t.treeLabel} />
              <div className={styles.bandWords}>
                <h2 id="cv-heading" className={styles.heading}>{t.cvHeading}</h2>
                <p className={styles.text}>{t.cvText}</p>
                <CvButton data={data} size="cta" variant="primary" />
              </div>
            </div>
          </section>
        </>
      )}
    </>
  );
};

export default About;
