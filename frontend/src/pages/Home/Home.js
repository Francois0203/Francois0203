import { useCallback, useMemo, useRef } from 'react';
import usePortfolio from '../../hooks/usePortfolio';
import useRustle from '../../hooks/useRustle';
import { useCopy } from '../../content/copy/store';
import { githubAvatar } from '../../content/avatar';
import { area, isCurrent, newestFirst, skillGroups } from '../../content/records';
import Button from '../../components/Button';
import CvButton from '../../components/CvButton';
import Chip from '../../components/Chip';
import Skeleton, { Bone } from '../../components/Skeleton';
import ParticleTree from '../../components/ParticleTree';
import DiagramWindow from '../../components/DiagramWindow';
import { pipelineScene } from '../../particles/scenes/pipeline';
import { skillsScene } from '../../particles/scenes/skills';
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

const Home = () => {
  const { data, loading, failed, retry } = usePortfolio();
  const t = useCopy('home');
  useRustle(styles.tree);
  const personal = data?.personal ?? {};
  // Availability lives on the contact record; only an open status earns the chip.
  const avail = data?.contact?.availability;
  const availability = avail?.status === 'open' ? avail.message : '';
  const photo = personal.photoUrl || githubAvatar(data?.social);
  const job = newestFirst(data?.experience ?? []).find(isCurrent);
  const town = area(data?.contact?.location);
  const pitch = personal.description || firstSentence(personal.summary);

  // The skills picture is drawn from one group of the record: the one named in the copy, or else the first.
  const groups = skillGroups(data?.skills);
  const core = groups.find(g => g.name.trim().toLowerCase() === t.skillsGroup.trim().toLowerCase()) ?? groups[0];
  const skillKey = (core?.items ?? []).join('|');
  const skills = useMemo(() => (skillKey ? skillKey.split('|') : []), [skillKey]);
  // Each step keeps its own picture, whatever it is renamed to.
  const stageKey = [['commit', t.stageCommit], ['build', t.stageBuild], ['test', t.stageTest], ['scan', t.stageScan], ['deploy', t.stageDeploy]]
    .filter(([, name]) => name).map(pair => pair.join(':')).join('|');
  const stages = useMemo(() => stageKey.split('|').map((pair) => { const cut = pair.indexOf(':'); return { kind: pair.slice(0, cut), name: pair.slice(cut + 1) }; }), [stageKey]);
  const pipeline = useCallback((narrow) => pipelineScene(stages, narrow, t.pipelineLive), [stages, t.pipelineLive]);
  // The picture writes one name at a time, and the same name is marked in the list under it.
  const tags = useRef(null);
  const mark = useCallback((now) => {
    [...(tags.current?.children ?? [])].forEach((item, i) => { if (i === now) item.dataset.on = ''; else delete item.dataset.on; });
  }, []);
  const graph = useCallback((narrow) => skillsScene(skills, narrow, mark), [skills, mark]);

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
                {photo && (
                  <span className={`glass-card ${styles.frame}`}>
                    <img src={photo} alt={`${t.photoAlt} ${personal.name ?? ''}`.trim()} width="96" height="96" decoding="async" />
                  </span>
                )}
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

        <ParticleTree className={styles.tree} label={t.treeLabel} />
      </section>

      <section className={`page-column ${styles.flow}`}>
        <div className={styles.flowWords}>
          <h2 className={styles.flowTitle}>{t.pipelineHeading}</h2>
          <p>{t.pipelineText}</p>
        </div>
        <DiagramWindow title={t.pipelineWindow} label={t.pipelineAlt} scene={pipeline} className={styles.window}>
          <ol className={styles.steps}>
            {stages.map(stage => <li key={stage.kind}>{stage.name}</li>)}
            <li>{t.pipelineLive}</li>
          </ol>
        </DiagramWindow>
      </section>

      {skills.length > 0 && (
        <section className={`page-column ${styles.flow} ${styles.flip}`}>
          <DiagramWindow title={core.name || t.skillsWindow} label={`${t.skillsAlt} ${skills.join(', ')}.`} scene={graph} to={0.16} className={styles.window}>
            <ul ref={tags} className={styles.tags} data-skills>
              {skills.map(skill => <li key={skill}><Chip>{skill}</Chip></li>)}
            </ul>
          </DiagramWindow>
          <div className={styles.flowWords}>
            <h2 className={styles.flowTitle}>{t.skillsHeading}</h2>
            <p>{t.skillsText}</p>
          </div>
        </section>
      )}
    </>
  );
};

export default Home;
