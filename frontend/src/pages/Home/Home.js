import { useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import usePortfolio from '../../hooks/usePortfolio';
import { useCopy } from '../../content/copy/store';
import { area, isCurrent, newestFirst } from '../../content/records';
import Button from '../../components/Button';
import CvButton from '../../components/CvButton';
import Chip from '../../components/Chip';
import Skeleton, { Bone } from '../../components/Skeleton';
import CircuitTree from '../../components/CircuitTree';
import DiagramWindow from '../../components/DiagramWindow';
import { pipelineScene } from '../../particles/scenes/pipeline';
import Scene from '../../components/Scene';
import styles from './Home.module.css';

// The opening sentence of the summary, for when the record has no one-line pitch.
const firstSentence = (text = '') => {
  const clean = String(text).trim().split(/\n/)[0];
  const end = clean.search(/[.!?](\s|$)/);
  return end < 0 ? clean : clean.slice(0, end + 1);
};

const Arrow = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 10h12M11.5 5.5 16 10l-4.5 4.5" /></svg>
);

// A plain link onward: the work itself is shown on the page it points to, not repeated here.
const More = ({ to, children }) => (
  <Link to={to} className={styles.more}>{children}<Arrow /></Link>
);

// One thing he does, beside its picture. flip puts the picture first on wide screens.
const Help = ({ scene, title, text, to, link, flip = false }) => (
  <div className={`${styles.block} ${flip ? styles.flip : ''}`}>
    <div className={styles.blockWords}>
      <h3 className={styles.blockTitle}>{title}</h3>
      <p>{text}</p>
      <More to={to}>{link}</More>
    </div>
    <Scene name={scene} className={styles.art} />
  </div>
);

const Home = () => {
  const { data, loading, failed, retry } = usePortfolio();
  const t = useCopy('home');
  const personal = data?.personal ?? {};
  // Availability lives on the contact record; only an open status earns the chip.
  const avail = data?.contact?.availability;
  const availability = avail?.status === 'open' ? avail.message : '';
  const job = newestFirst(data?.experience ?? []).find(isCurrent);
  const town = area(data?.contact?.location);
  const pitch = personal.description || firstSentence(personal.summary);

  // Each step keeps its own picture, whatever it is renamed to.
  const stageKey = [['commit', t.stageCommit], ['build', t.stageBuild], ['test', t.stageTest], ['scan', t.stageScan], ['deploy', t.stageDeploy]]
    .filter(([, name]) => name).map(pair => pair.join(':')).join('|');
  const stages = useMemo(() => stageKey.split('|').map((pair) => { const cut = pair.indexOf(':'); return { kind: pair.slice(0, cut), name: pair.slice(cut + 1) }; }), [stageKey]);
  const pipeline = useCallback((narrow) => pipelineScene(stages, narrow, t.pipelineLive), [stages, t.pipelineLive]);

  return (
    <>
      <section className={`page-column ${styles.hero}`}>
        <div className={styles.words}>
          <div className={styles.lead}>
          {failed ? (
            <div className={styles.failed} role="alert">
              <p>{t.failed}</p>
              <Button variant="primary" onClick={retry}>{t.retry}</Button>
            </div>
          ) : loading ? (
            <Skeleton className={styles.waiting}>
              <Bone w="6rem" h="6rem" r="var(--r-card)" />
              <Bone w="min(26rem, 90%)" h="3.4rem" />
              <Bone w="14rem" h="1.5rem" />
              <Bone w="100%" h="1.1rem" />
              <Bone w="72%" h="1.1rem" />
            </Skeleton>
          ) : (
            <>
              <div className={styles.who}>
                <ul className={styles.facts}>
                  {availability && <li><Chip tone="ok">{availability}</Chip></li>}
                  {job?.company && <li><Chip tone="pop">{t.nowAt} {job.company}</Chip></li>}
                  {town && <li><Chip tone="second">{t.basedIn} {town}</Chip></li>}
                </ul>
              </div>
              <h1 className={styles.name}>{personal.name}</h1>
              {personal.title && <p className={styles.role}>{personal.title}</p>}
              {pitch && <p className={styles.intro}>{pitch}</p>}
            </>
          )}
          </div>

          <div className={styles.actions}>
            <Button variant="primary" size="lg" to="/experience" iconEnd={<Arrow />}>{t.viewExperience}</Button>
            <Button variant="glass" size="lg" to="/contact">{t.contact}</Button>
            <CvButton data={data} size="lg" />
          </div>
        </div>

        <CircuitTree className={styles.tree} label={t.heroLabel} />
      </section>

      <section className={`page-column ${styles.section}`} aria-labelledby="help-heading">
        <h2 id="help-heading" className={styles.heading}>{t.helpHeading}</h2>

        <Help flip scene="cloud-move" title={t.moveHeading} text={t.moveText} to="/experience" link={t.moveLink} />

        <div className={`${styles.block} ${styles.wide}`}>
          <div className={styles.blockWords}>
            <h3 className={styles.blockTitle}>{t.deployHeading}</h3>
            <p>{t.deployText}</p>
            <More to="/projects#own-projects">{t.deployLink}</More>
          </div>
          <DiagramWindow title={t.pipelineWindow} label={t.pipelineAlt} scene={pipeline} className={styles.window}>
            <ol className={styles.steps}>
              {stages.map(stage => <li key={stage.kind}>{stage.name}</li>)}
              <li>{t.pipelineLive}</li>
            </ol>
          </DiagramWindow>
        </div>

        <Help flip scene="guard" title={t.guardHeading} text={t.guardText} to="/projects#own-projects" link={t.guardLink} />
        <Help scene="uptime" title={t.uptimeHeading} text={t.uptimeText} to="/projects#client-sites" link={t.uptimeLink} />
      </section>

      <section className={`page-column ${styles.section}`} aria-labelledby="work-heading">
        <h2 id="work-heading" className={styles.heading}>{t.workHeading}</h2>
        <ul className={styles.rules}>
          {[[t.work1Heading, t.work1Text], [t.work2Heading, t.work2Text], [t.work3Heading, t.work3Text]].filter(([title]) => title).map(([title, text]) => (
            <li key={title}>
              <h3 className={styles.ruleTitle}>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={`page-column ${styles.close}`} aria-labelledby="close-heading">
        <Scene name="wave" className={styles.closeArt} />
        <div className={styles.blockWords}>
          <h2 id="close-heading" className={styles.blockTitle}>{t.closeHeading}</h2>
          <p>{t.closeText}</p>
          <Button variant="primary" size="lg" to="/contact" iconEnd={<Arrow />}>{t.closeButton}</Button>
        </div>
      </section>
    </>
  );
};

export default Home;
