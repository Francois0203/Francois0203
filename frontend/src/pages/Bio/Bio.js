import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import usePortfolio from '../../hooks/usePortfolio';
import useSecretAdminEntry from '../../hooks/useSecretAdminEntry';
import { useCopy } from '../../content/copy/store';
import { githubAvatar } from '../../content/avatar';
import { periodOf, newestFirst, area, namesOf, skillGroups, credentialsOf } from '../../content/records';
import Skeleton, { Bone } from '../../components/Skeleton';
import Button from '../../components/Button';
import CvButton from '../../components/CvButton';
import ThemeToggle from '../../components/ThemeToggle';
import { MAST_BOX, SPOT_BOX, SPOTS, mastBack, mastFront } from './art';
import styles from './Bio.module.css';

const paragraphs = (text = '') => String(text).split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

const BackArrow = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M16 10H4M8.5 5.5 4 10l4.5 4.5" />
  </svg>
);

const BACK = { __html: mastBack };
const FRONT = { __html: mastFront };
// How far each layer of the header picture leans toward the pointer, in pixels.
const LEAN = [-5, 9];

const Section = ({ id, title, spot, children }) => (
  <section className={styles.section} aria-labelledby={id}>
    <div className={styles.side}>
      <h2 id={id} className={styles.heading}>{title}</h2>
      {spot && <svg className={styles.spot} viewBox={SPOT_BOX} width="160" height="110" aria-hidden="true" dangerouslySetInnerHTML={{ __html: SPOTS[spot] }} />}
    </div>
    <div className={styles.content}>{children}</div>
  </section>
);

const Entry = ({ title, when, org, text, tags }) => (
  <article className={styles.entry}>
    <header className={styles.entryHead}>
      <h3 className={styles.entryTitle}>{title}</h3>
      {when && <p className={styles.when}>{when}</p>}
    </header>
    {org && <p className={styles.org}>{org}</p>}
    {paragraphs(text).map((p, i) => <p key={i} className={styles.text}>{p}</p>)}
    {tags?.length > 0 && (
      <ul className={styles.tags}>
        {tags.map(tag => <li key={tag}>{tag}</li>)}
      </ul>
    )}
  </article>
);

// The page in the shape it will have, shown while the record loads.
const Waiting = ({ label }) => (
  <Skeleton label={label} className={styles.waiting}>
    <div className={styles.waitMast}>
      <Bone w="9.5rem" h="11.875rem" r="var(--r-card)" />
      <div className={styles.waitLines}>
        <Bone w="min(22rem, 80%)" h="3rem" />
        <Bone w="12rem" h="1.2rem" />
        <Bone w="16rem" h="1rem" />
      </div>
    </div>
    {[0, 1, 2].map(i => (
      <div key={i} className={styles.section}>
        <Bone w="7rem" h="1.4rem" />
        <div className={styles.waitLines}>
          {[100, 96, 98, 62].map((w, j) => <Bone key={j} w={`${w}%`} h="1rem" />)}
        </div>
      </div>
    ))}
  </Skeleton>
);

// The plain page: everything about him in reading order, with the CV to download. All of it comes from the database.
const Bio = () => {
  const { data, loading, failed, retry } = usePortfolio();
  const t = useCopy('bio');
  const badges = useCopy('credentials');
  const a11y = useCopy('a11y');
  const secret = useSecretAdminEntry();
  const site = useCopy('site');

  const view = useMemo(() => {
    if (!data) return null;
    const personal = data.personal ?? {};
    const contact = data.contact ?? {};
    const social = (data.social ?? []).filter(x => x.url);
    return {
      personal,
      social,
      email: contact.email,
      // Town and country only. The phone number and street stay private.
      location: area(contact.location),
      photo: personal.photoUrl || githubAvatar(social),
      experience: newestFirst(data.experience ?? []),
      education: newestFirst(data.education ?? []),
      credentials: credentialsOf(data.certifications ?? []),
      skills: skillGroups(data.skills).filter(g => g.items.length),
      interests: namesOf(data.interests),
      languages: namesOf(personal.languages),
    };
  }, [data]);

  // The header picture leans a little toward the pointer. Only with a mouse, and never when motion is turned down.
  const mast = useRef(null);
  const loaded = Boolean(view);
  useEffect(() => {
    const el = mast.current;
    if (!el || !window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const layers = el.querySelectorAll('[data-lean]');
    let frame = 0, x = 0, y = 0;
    const paint = () => {
      frame = 0;
      layers.forEach((layer, i) => { layer.style.transform = `translate3d(${(x * LEAN[i]).toFixed(1)}px, ${(y * LEAN[i] * 0.4).toFixed(1)}px, 0)`; });
    };
    const move = (e) => {
      const box = el.getBoundingClientRect();
      x = ((e.clientX - box.left) / box.width) * 2 - 1;
      y = ((e.clientY - box.top) / box.height) * 2 - 1;
      frame ||= requestAnimationFrame(paint);
    };
    const leave = () => { x = 0; y = 0; frame ||= requestAnimationFrame(paint); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { cancelAnimationFrame(frame); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
  }, [loaded]);

  const statusOf = (c) => {
    if (c.status === 'earned') return [c.issuer, c.date].filter(Boolean).join(', ');
    const label = { booked: badges.statusBooked, studying: badges.statusStudying, planned: badges.statusPlanned }[c.status];
    return [c.issuer, c.status === 'booked' && c.date ? `${label} ${c.date}` : label].filter(Boolean).join(', ');
  };

  return (
    <div className={styles.page}>
      <nav className={styles.bar} data-print-hide>
        <Link to="/" className={styles.back}><BackArrow />{t.storyLink}</Link>
        <div className={styles.barEnd}>
          <ThemeToggle />
          <CvButton data={data} />
        </div>
      </nav>

      <main className={styles.sheet}>
        {failed && (
          <div className={styles.failed}>
            <p role="alert">{t.failed}</p>
            <Button variant="primary" onClick={retry}>{t.retry}</Button>
          </div>
        )}

        {loading && <Waiting label={a11y.loadingCv} />}

        {view && (
          <>
            <header className={styles.mast} ref={mast}>
              <svg className={styles.far} data-lean viewBox={MAST_BOX} preserveAspectRatio="xMaxYMax slice" aria-hidden="true" dangerouslySetInnerHTML={BACK} />
              {view.photo && (
                <div className={styles.frame}>
                  <img src={view.photo} alt="" width="304" height="380" fetchPriority="high" />
                </div>
              )}
              <svg className={styles.near} data-lean viewBox={MAST_BOX} preserveAspectRatio="xMaxYMax slice" aria-hidden="true" dangerouslySetInnerHTML={FRONT} />
              <div className={styles.who}>
                <h1 className={styles.name}>{view.personal.name}</h1>
                {view.personal.title && <p className={styles.role}>{view.personal.title}</p>}
                <ul className={styles.facts}>
                  {view.location && <li>{view.location}</li>}
                  {view.email && <li><a href={`mailto:${view.email}`}>{view.email}</a></li>}
                </ul>
              </div>
            </header>

            {view.personal.summary && (
              <Section id="bio-profile" title={t.profileHeading}>
                {paragraphs(view.personal.summary).map((p, i) => <p key={i} className={styles.summary}>{p}</p>)}
              </Section>
            )}

            {view.experience.length > 0 && (
              <Section id="bio-experience" spot="experience" title={t.experienceHeading}>
                {view.experience.map(e => (
                  <Entry
                    key={e.id}
                    title={e.role}
                    when={periodOf(e, t.presentLabel)}
                    org={[e.company, area(e.location)].filter(Boolean).join(', ')}
                    text={e.description}
                    tags={e.tags}
                  />
                ))}
              </Section>
            )}

            {view.education.length > 0 && (
              <Section id="bio-education" spot="education" title={t.educationHeading}>
                {view.education.map(e => (
                  <Entry
                    key={e.id}
                    title={[e.degree, e.field].filter(Boolean).join(', ') || e.institution}
                    when={periodOf(e, t.presentLabel)}
                    org={e.degree || e.field ? e.institution : ''}
                    text={e.description}
                    tags={e.tags}
                  />
                ))}
              </Section>
            )}

            {view.credentials.length > 0 && (
              <Section id="bio-certifications" spot="certifications" title={t.certificationsHeading}>
                {view.credentials.map(c => (
                  <article key={c.id} className={styles.entry}>
                    <h3 className={styles.entryTitle}>{c.name}</h3>
                    <p className={styles.org}>{statusOf(c)}</p>
                    {c.note && <p className={styles.text}>{c.note}</p>}
                    {c.verifyUrl && <p className={styles.text}><a href={c.verifyUrl} target="_blank" rel="noopener noreferrer">{badges.verifyLabel}</a></p>}
                  </article>
                ))}
              </Section>
            )}

            {view.skills.length > 0 && (
              <Section id="bio-skills" title={t.skillsHeading}>
                <dl className={styles.groups}>
                  {view.skills.map((g, i) => (
                    <div key={g.name || i} className={styles.group}>
                      <dt>{g.name || t.skillsOther}</dt>
                      <dd>
                        <ul className={styles.tags}>
                          {g.items.map(item => <li key={item}>{item}</li>)}
                        </ul>
                      </dd>
                    </div>
                  ))}
                </dl>
              </Section>
            )}

            {(view.interests.length > 0 || view.languages.length > 0) && (
              <Section id="bio-outside" spot="outside" title={t.interestsHeading}>
                {view.interests.length > 0 && <p className={styles.summary}>{view.interests.join(', ')}</p>}
                {view.languages.length > 0 && (
                  <p className={styles.text}><span className={styles.key}>{t.cvLanguagesHeading}</span> {view.languages.join(', ')}</p>
                )}
              </Section>
            )}

            {(view.email || view.social.length > 0) && (
              <Section id="bio-contact" spot="contact" title={t.contactHeading}>
                <ul className={styles.links}>
                  {view.email && <li><a href={`mailto:${view.email}`}>{view.email}</a></li>}
                  {view.social.map(x => (
                    <li key={x.key ?? x.url}><a href={x.url} target="_blank" rel="noopener noreferrer me">{x.platform || x.key}</a></li>
                  ))}
                </ul>
              </Section>
            )}

            <footer className={styles.foot}>
              <div className={styles.footActions} data-print-hide>
                <CvButton data={data} variant="quiet" />
                <Link to="/" className={styles.back}><BackArrow />{t.storyLink}</Link>
              </div>
              {/* Five quick taps here open the admin sign-in. */}
              <div className={styles.fineRow}>
                <p className={styles.fine} onClick={secret}>&copy; {new Date().getFullYear()} {view.personal.name}</p>
                <Link to="/privacy" className={styles.fineLink}>{site.privacyLink}</Link>
                <Link to="/terms" className={styles.fineLink}>{site.termsLink}</Link>
              </div>
            </footer>
          </>
        )}
      </main>
    </div>
  );
};

export default Bio;
