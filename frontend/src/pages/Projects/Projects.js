import { Component, lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { getStudioSites, hasLiveSite } from '../../firebase/studio';
import { getGitHubProjects } from '../../firebase/github';
import { useCopy } from '../../content/copy/store';
import PageIntro from '../../components/PageIntro';
import Button from '../../components/Button';
import Segmented from '../../components/Segmented';
import Modal from '../../components/Modal';
import Skeleton, { Bone } from '../../components/Skeleton';
import DiagramWindow from '../../components/DiagramWindow';
import { deployScene } from '../../particles/scenes/deploy';
import useList from './useList';
import SiteCard, { SiteCardSkeleton } from './SiteCard';
import RepoCard, { RepoCardSkeleton } from './RepoCard';
import styles from './Projects.module.css';

// The markdown reader is a big piece, so it only loads when a README is opened.
const Readme = lazy(() => import('./Readme'));

const fill = (text, count) => text.replace('{count}', count);

// A README that cannot be shown must not take the page down with it.
class ReadmeGuard extends Component {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  render() { return this.state.broken ? <p role="alert">{this.props.message}</p> : this.props.children; }
}

const Failed = ({ message, retry, label }) => (
  <div className={`glass-card ${styles.failed}`} role="alert">
    <p>{message}</p>
    <Button variant="primary" size="sm" onClick={retry}>{label}</Button>
  </div>
);

const Projects = () => {
  const titles = useCopy('pages');
  const t = useCopy('projects');
  const words = useCopy('a11y');
  const [filter, setFilter] = useState('all');
  const [reading, setReading] = useState(null);

  const sites = useList(getStudioSites);
  const repos = useList(getGitHubProjects);
  const liveSites = useMemo(() => (sites.items ?? []).filter(hasLiveSite), [sites.items]);
  const repoList = repos.items ?? [];

  // The scenes are built from names only, so they rebuild when the names change and not on every render.
  const siteKey = liveSites.map(s => s.name || s.repo || '').filter(Boolean).join('|');
  const plan = useCallback((narrow) => deployScene(siteKey ? siteKey.split('|') : [], narrow), [siteKey]);
  const drawnSites = Math.min(liveSites.length, 8);

  const options = [
    { value: 'all', label: t.filterAll },
    { value: 'sites', label: t.filterSites },
    { value: 'repos', label: t.filterRepos },
  ];
  const close = useCallback(() => setReading(null), []);

  return (
    <>
      <PageIntro title={titles.projectsTitle}><p>{t.intro}</p></PageIntro>
      <div className={`page-column ${styles.filter}`}>
        <Segmented options={options} value={filter} onChange={setFilter} label={t.filterLabel} />
      </div>

      {filter !== 'repos' && (
        <section id="client-sites" className={`page-column ${styles.section}`} aria-labelledby="client-sites-title">
          <div className={styles.lead}>
            <div className={styles.words}>
              <h2 id="client-sites-title" className={styles.heading}>{t.sitesHeading}</h2>
              <p>{t.sitesText}</p>
            </div>
            {sites.loading && <Bone className={styles.windowBone} h="auto" r="var(--r-card)" />}
            {drawnSites > 0 && (
              <DiagramWindow title={t.planWindow} label={t.planAlt} scene={plan} className={styles.window}>
                <p className={styles.note}>{t.planNote}</p>
                <p className={styles.term}>
                  <span>{fill(t.planLine, drawnSites)}</span>
                  <span className={styles.applied} style={{ '--at': 0.8 }}>{fill(t.applyLine, drawnSites)}</span>
                </p>
              </DiagramWindow>
            )}
          </div>

          {sites.failed ? <Failed message={t.sitesFailed} retry={sites.retry} label={t.retry} />
            : sites.loading ? (
              <Skeleton label={words.loadingSites}><ul className={styles.sites}><li><SiteCardSkeleton /></li><li><SiteCardSkeleton /></li></ul></Skeleton>
            ) : liveSites.length === 0 ? <p className={styles.empty}>{t.sitesEmpty}</p>
              : <ul className={styles.sites}>{liveSites.map(site => <li key={site.id}><SiteCard site={site} labels={t} /></li>)}</ul>}
        </section>
      )}

      {filter !== 'sites' && (
        <section id="own-projects" className={`page-column ${styles.section}`} aria-labelledby="own-projects-title">
          <div className={`${styles.lead} ${styles.solo}`}>
            <div className={styles.words}>
              <h2 id="own-projects-title" className={styles.heading}>{t.reposHeading}</h2>
              <p>{t.reposText}</p>
            </div>
          </div>

          {repos.failed ? <Failed message={t.reposFailed} retry={repos.retry} label={t.retry} />
            : repos.loading ? (
              <Skeleton label={words.loadingRepos}><ul className={styles.repos}><li><RepoCardSkeleton /></li><li><RepoCardSkeleton /></li><li><RepoCardSkeleton /></li></ul></Skeleton>
            ) : repoList.length === 0 ? <p className={styles.empty}>{t.reposEmpty}</p>
              : <ul className={styles.repos}>{repoList.map(repo => <li key={repo.id}><RepoCard repo={repo} labels={t} onReadme={setReading} /></li>)}</ul>}
        </section>
      )}

      <Modal open={Boolean(reading)} onClose={close} title={reading?.name} size="lg">
        {reading && (
          <ReadmeGuard key={reading.id} message={t.readmeFailed}>
            <Suspense fallback={<Skeleton label={t.readmeLoading} className={styles.reading}><Bone w="50%" h="1.8rem" /><Bone /><Bone /><Bone w="80%" /><Bone h="7rem" /><Bone /><Bone w="65%" /></Skeleton>}>
              <Readme repo={reading} />
            </Suspense>
          </ReadmeGuard>
        )}
      </Modal>
    </>
  );
};

export default Projects;
