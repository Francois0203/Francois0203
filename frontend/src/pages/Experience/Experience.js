import { useCallback, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import usePortfolio from '../../hooks/usePortfolio';
import { useCopy } from '../../content/copy/store';
import { area, credentialsOf, entryId, isCurrent, monthsOf, periodOf, startKey, yearOf } from '../../content/records';
import { leadAndPoints } from '../../content/text';
import { scrollToElement } from '../../scroll/smooth';
import PageIntro from '../../components/PageIntro';
import Button from '../../components/Button';
import Chip from '../../components/Chip';
import Skeleton, { Bone } from '../../components/Skeleton';
import DiagramWindow from '../../components/DiagramWindow';
import Scene from '../../components/Scene';
import { riverScene } from '../../particles/scenes/river';
import { orgScene } from '../../particles/scenes/org';
import { clusterScene } from '../../particles/scenes/cluster';
import styles from './Experience.module.css';

// Names of common data stores, so a role's own tags can label the picture. The first list is drawn as the database.
const DATABASES = ['postgresql', 'mysql', 'mariadb', 'mongodb', 'sql server', 'dynamodb', 'sqlite'];
const STORES = ['redis', 'minio', 's3', 'rabbitmq', 'kafka', 'elasticsearch', 'memcached'];

const list = (text) => String(text).split(',').map(x => x.trim()).filter(Boolean);
const hasTag = (record, tag) => Boolean(tag) && (record.tags ?? []).some(x => x.trim().toLowerCase() === tag.trim().toLowerCase());

// "Workloads: Dev / Staging / Prod" becomes a group with three accounts in it.
const accountsOf = (text) => list(text).map((part) => {
  const cut = part.indexOf(':');
  if (cut < 0) return { name: part, children: [] };
  return { name: part.slice(0, cut).trim(), children: part.slice(cut + 1).split('/').map(x => x.trim()).filter(Boolean) };
}).filter(node => node.name);

const Arrow = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 10h12M11.5 5.5 16 10l-4.5 4.5" /></svg>
);

const Body = ({ text }) => {
  const { blocks, points } = leadAndPoints(text);
  return (
    <>
      {blocks.map((block, i) => <p key={i} className={i === 0 && points.length ? styles.lead : undefined}>{block}</p>)}
      {points.length > 0 && <ul className={styles.points}>{points.map((point, i) => <li key={i}>{point}</li>)}</ul>}
    </>
  );
};

const Tags = ({ tags }) => (tags?.length > 0 ? (
  <ul className={styles.tags}>{tags.map(tag => <li key={tag}><Chip>{tag}</Chip></li>)}</ul>
) : null);

// The page in the shape it will have, shown while the record loads.
const Waiting = ({ label }) => (
  <Skeleton label={label} className={`page-column ${styles.waiting}`}>
    {[0, 1].map(i => (
      <div key={i} className={styles.row}>
        <div className={styles.waitLines}>
          <Bone w="min(20rem, 80%)" h="2rem" />
          <Bone w="14rem" h="1.1rem" />
          {[100, 96, 98, 90, 64].map((w, j) => <Bone key={j} w={`${w}%`} h="1rem" />)}
        </div>
        <Bone h="20rem" r="var(--r-card)" />
      </div>
    ))}
  </Skeleton>
);

const Experience = () => {
  const { data, loading, failed, retry } = usePortfolio();
  const pages = useCopy('pages');
  const t = useCopy('experience');
  const bio = useCopy('bio');
  const badges = useCopy('credentials');

  const view = useMemo(() => {
    if (!data) return null;
    const jobs = data.experience ?? [];
    const main = jobs.filter(job => job.showOnCv !== false);
    const study = data.education ?? [];
    return {
      main,
      earlier: jobs.filter(job => job.showOnCv === false),
      // Degrees on the CV first, then the rest, each in the order set in the admin.
      education: [...study.filter(e => e.showOnCv !== false), ...study.filter(e => e.showOnCv === false)],
      credentials: credentialsOf(data.certifications ?? []).map(c => ({ ...c, badge: (data.certifications ?? []).find(raw => raw.id === c.id)?.badgeUrl })),
    };
  }, [data]);

  // A link to one part of this page can arrive before the record has, so the jump waits for it.
  const { hash } = useLocation();
  const ready = Boolean(view);
  useEffect(() => {
    if (!ready || !hash) return undefined;
    // Two frames later the new page has its full height, so the jump lands on the right spot.
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => scrollToElement(document.getElementById(decodeURIComponent(hash.slice(1))))); });
    return () => cancelAnimationFrame(frame);
  }, [ready, hash]);

  const length = (record) => {
    const months = monthsOf(record);
    if (!months) return '';
    const years = Math.floor(months / 12), rest = months % 12;
    return [years && `${years} ${years === 1 ? t.yr : t.yrs}`, rest && `${rest} ${rest === 1 ? t.mo : t.mos}`].filter(Boolean).join(' ');
  };

  // The river: every role and degree on the CV, oldest first.
  const river = useMemo(() => {
    if (!view) return [];
    const years = (r) => {
      const from = yearOf(r.start), until = isCurrent(r) ? t.now : yearOf(r.end);
      return from && until && from !== until ? `${from} ${t.to} ${until}` : from || until;
    };
    return [
      ...view.main.map(r => ({ title: r.role, org: r.company, kind: 'work', record: r })),
      ...view.education.filter(e => e.showOnCv !== false).map(r => ({ title: r.degree || r.institution, org: r.institution, kind: 'study', record: r })),
    ].filter(e => e.title && startKey(e.record) !== null)
      .map(e => ({ title: e.title, org: e.org, kind: e.kind, sub: years(e.record), months: monthsOf(e.record), current: isCurrent(e.record), key: startKey(e.record) }))
      .sort((a, b) => a.key - b.key);
  }, [view, t.now, t.to]);
  const riverKey = JSON.stringify(river);
  const riverPicture = useCallback((narrow) => riverScene(JSON.parse(riverKey), narrow), [riverKey]);

  const accounts = useMemo(() => accountsOf(t.orgAccounts), [t.orgAccounts]);
  const orgPicture = useCallback((narrow) => orgScene(t.orgRoot, accounts, narrow), [t.orgRoot, accounts]);
  const orgRole = view?.main.find(job => hasTag(job, t.orgTag));
  const clusterRole = view?.main.find(job => job !== orgRole && hasTag(job, t.clusterTag));

  // The stores come from the role's own tags; the service names are wording, set in the admin.
  const tagKey = (clusterRole?.tags ?? []).join('|');
  const parts = useMemo(() => {
    const tags = tagKey ? tagKey.split('|') : [];
    const pick = (names) => tags.filter(tag => names.includes(tag.trim().toLowerCase()));
    return {
      cluster: tags.find(tag => tag.trim().toLowerCase() === t.clusterTag.trim().toLowerCase()) ?? '',
      services: list(t.clusterServices),
      api: t.clusterApi,
      stores: [pick(DATABASES)[0] ?? t.clusterDatabase, ...pick(STORES).slice(0, 2)],
    };
  }, [tagKey, t.clusterTag, t.clusterServices, t.clusterApi, t.clusterDatabase]);
  const clusterPicture = useCallback((narrow) => clusterScene(parts, narrow), [parts]);

  const windowFor = (job) => {
    if (job === orgRole && accounts.length) {
      return (
        <DiagramWindow title={t.orgWindow} label={t.orgAlt} scene={orgPicture} className={styles.window}>
          <p>{t.orgNote}</p>
          <p className={styles.said}>{t.orgRoot}: {accounts.map(node => (node.children.length ? `${node.name} (${node.children.join(', ')})` : node.name)).join(', ')}.</p>
        </DiagramWindow>
      );
    }
    if (job === clusterRole && parts.services.length) {
      return (
        <DiagramWindow title={t.clusterWindow} label={t.clusterAlt} scene={clusterPicture} className={styles.window}>
          <p>{t.clusterNote}</p>
          <p className={styles.said}>{t.servicesLabel}: {parts.services.join(', ')}. {t.dataLabel}: {parts.stores.join(', ')}.</p>
        </DiagramWindow>
      );
    }
    return null;
  };

  const statusOf = (c) => {
    if (c.status === 'earned') return c.date;
    const label = { booked: badges.statusBooked, studying: badges.statusStudying, planned: badges.statusPlanned }[c.status];
    return c.status === 'booked' && c.date ? `${label} ${c.date}` : label;
  };

  const jumps = view ? [
    view.main.length + view.earlier.length > 0 && ['roles', t.rolesHeading],
    view.education.length > 0 && ['education', bio.educationHeading],
    view.credentials.length > 0 && ['certifications', bio.certificationsHeading],
  ].filter(Boolean) : [];

  return (
    <>
      <PageIntro title={pages.experienceTitle}>
        <p>{t.intro}</p>
        {jumps.length > 1 && (
          <nav className={styles.jump} aria-label={t.jumpLabel}>
            {jumps.map(([id, label]) => <Button key={id} variant="glass" size="sm" href={`#${id}`}>{label}</Button>)}
          </nav>
        )}
      </PageIntro>

      {failed && (
        <div className={`page-column ${styles.failed}`} role="alert">
          <p>{bio.failed}</p>
          <Button variant="primary" onClick={retry}>{bio.retry}</Button>
        </div>
      )}

      {loading && <Waiting label={t.loading} />}

      {view && (
        <>
          <section id="roles" className={`page-column ${styles.section}`} aria-labelledby="roles-heading">
            <h2 id="roles-heading" className={styles.heading}>{t.rolesHeading}</h2>

            {view.main.map((job) => {
              const picture = windowFor(job);
              return (
                <div key={job.id} id={entryId(job.id)} className={styles.row}>
                  <article className={styles.role}>
                    <Scene name={job.scene} className={styles.scene} />
                    <header className={styles.roleHead}>
                      <h3 className={styles.roleTitle}>{job.role}</h3>
                      <p className={styles.org}>{[job.company, area(job.location)].filter(Boolean).join(', ')}</p>
                      <p className={styles.when}>
                        <span>{periodOf(job, bio.presentLabel)}</span>
                        {length(job) && <span className={styles.length}>{length(job)}</span>}
                        {isCurrent(job) && <Chip tone="ok">{t.nowLabel}</Chip>}
                      </p>
                    </header>
                    <Body text={job.description} />
                    <Tags tags={job.tags} />
                  </article>
                  {picture && <div className={styles.aside}><div className={styles.stick}>{picture}</div></div>}
                </div>
              );
            })}

            {view.earlier.length > 0 && (
              <div className={styles.earlier}>
                <h3 className={styles.subheading}>{t.earlierHeading}</h3>
                <ul className={styles.compact}>
                  {view.earlier.map(job => (
                    <li key={job.id} id={entryId(job.id)}>
                      <span className={styles.compactTitle}>{job.role}</span>
                      <span>{[job.company, area(job.location)].filter(Boolean).join(', ')}</span>
                      <span className={styles.compactWhen}>{periodOf(job, bio.presentLabel)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {view.education.length > 0 && (
            <section id="education" className={`page-column ${styles.section}`} aria-labelledby="education-heading">
              <h2 id="education-heading" className={styles.heading}>{bio.educationHeading}</h2>
              <div className={styles.row}>
                <ul className={styles.school}>
                  {view.education.map(e => (
                    <li key={e.id} id={entryId(e.id)}>
                      <Scene name={e.scene} className={styles.scene} />
                      <h3 className={styles.cardTitle}>{[e.degree, e.field].filter(Boolean).join(', ') || e.institution}</h3>
                      <p className={styles.org}>{e.degree || e.field ? e.institution : ''}</p>
                      <p className={styles.when}>
                        <span>{periodOf(e, bio.presentLabel)}</span>
                        {isCurrent(e) && <Chip tone="ok">{t.studyNow}</Chip>}
                      </p>
                      {e.description && <p className={styles.cardText}>{e.description}</p>}
                    </li>
                  ))}
                </ul>
                {river.length > 1 && (
                  <div className={styles.aside}>
                    <div className={styles.stick}>
                      <DiagramWindow title={t.riverWindow} label={t.riverAlt} scene={riverPicture} from={0.85} to={0.12} className={styles.window}>
                        <p>{t.riverNote}</p>
                        <ol className="sr-only">
                          {river.map((e, n) => <li key={n}>{e.kind === 'study' ? t.riverStudy : t.riverWork}: {e.title}, {e.sub}</li>)}
                        </ol>
                      </DiagramWindow>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {view.credentials.length > 0 && (
            <section id="certifications" className={`page-column ${styles.section}`} aria-labelledby="certifications-heading">
              <h2 id="certifications-heading" className={styles.heading}>{bio.certificationsHeading}</h2>
              <ul className={styles.cards}>
                {view.credentials.map(c => (
                  <li key={c.id} id={entryId(c.id)} className={`glass-card ${styles.card} ${styles.cert}`}>
                    <Scene name={c.scene} className={styles.certScene} />
                    {c.status === 'earned' && c.badge
                      ? <img className={styles.badge} src={c.badge} alt="" width="88" height="88" loading="lazy" decoding="async" />
                      : <span className={`glass-well ${styles.badge} ${styles.blank}`} aria-hidden="true">{c.code}</span>}
                    <div>
                      <h3 className={styles.cardTitle}>{c.name}</h3>
                      {c.issuer && <p className={styles.org}>{c.issuer}</p>}
                      <p className={styles.when}>
                        <Chip tone={c.status === 'earned' ? 'ok' : c.status === 'planned' ? undefined : 'warn'} dot><span className={styles.status}>{c.status === 'earned' ? badges.statusEarned : statusOf(c)}</span></Chip>
                        {c.status === 'earned' && c.date && <span>{c.date}</span>}
                      </p>
                      {c.note && <p className={styles.cardText}>{c.note}</p>}
                      {c.verifyUrl && <p className={styles.cardText}><a href={c.verifyUrl} target="_blank" rel="noopener noreferrer">{badges.verifyLabel}</a></p>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className={`page-column ${styles.onward}`}>
            <Button variant="glass" size="lg" to="/about" iconEnd={<Arrow />}>{t.aboutLink}</Button>
          </div>
        </>
      )}
    </>
  );
};

export default Experience;
