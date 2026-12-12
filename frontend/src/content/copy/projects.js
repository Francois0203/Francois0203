// Words on the Projects page. {count} is filled in from the lists themselves.
export const PROJECTS_FIELDS = [
  { key: 'intro', label: 'Intro under the title', type: 'textarea', default: 'Client websites that are live today, and my own software projects.' },
  { key: 'filterLabel', label: 'Filter - name for screen readers', type: 'text', default: 'Show' },
  { key: 'filterAll', label: 'Filter - everything', type: 'text', default: 'All' },
  { key: 'filterSites', label: 'Filter - client sites', type: 'text', default: 'Client sites' },
  { key: 'filterRepos', label: 'Filter - own projects', type: 'text', default: 'Own projects' },

  { key: 'sitesHeading', label: 'Client sites - heading', type: 'text', default: 'Client sites' },
  { key: 'sitesText', label: 'Client sites - text', type: 'textarea', default: 'Live websites built for real clients. On a computer, hover a card to see the site as it is right now.' },
  { key: 'visit', label: 'Client sites - button', type: 'text', default: 'Visit site' },
  { key: 'sourceLink', label: 'Client sites - link to the code', type: 'text', default: 'Source' },
  { key: 'builtWith', label: 'Client sites - before the stack', type: 'text', default: 'Built with' },
  { key: 'shotAlt', label: 'Client sites - screenshot description, before the name', type: 'text', default: 'Screenshot of' },
  { key: 'sitesEmpty', label: 'Client sites - nothing to show', type: 'text', default: 'No client sites to show yet.' },
  { key: 'sitesFailed', label: 'Client sites - could not load', type: 'text', default: 'The client sites could not be loaded.' },

  { key: 'planWindow', label: 'Deploy window - title', type: 'text', default: 'firebase deploy' },
  { key: 'planAlt', label: 'Deploy window - description for screen readers', type: 'text', default: 'Particles form one block per client site. Each block is built, then goes live on Firebase Hosting.' },
  { key: 'planNote', label: 'Deploy window - what the picture means', type: 'textarea', default: 'An illustration: each client site below is built in GitHub Actions and deployed to Firebase Hosting.' },
  { key: 'planLine', label: 'Deploy window - build summary', type: 'text', default: '{count} sites built' },
  { key: 'applyLine', label: 'Deploy window - deploy summary', type: 'text', default: 'Deploy complete. {count} sites live.' },

  { key: 'reposHeading', label: 'Own projects - heading', type: 'text', default: 'Own projects' },
  { key: 'reposText', label: 'Own projects - text', type: 'textarea', default: 'Things I built for study and for fun. Open one to read its README without leaving the page.' },
  { key: 'readme', label: 'Own projects - button that opens the README', type: 'text', default: 'Read more' },
  { key: 'onGithub', label: 'Own projects - link to GitHub', type: 'text', default: 'View on GitHub' },
  { key: 'privateRepo', label: 'Own projects - private repository mark', type: 'text', default: 'Private' },
  { key: 'stars', label: 'Own projects - stars, for screen readers', type: 'text', default: 'stars' },
  { key: 'forks', label: 'Own projects - forks, for screen readers', type: 'text', default: 'forks' },
  { key: 'reposEmpty', label: 'Own projects - nothing to show', type: 'text', default: 'No repositories to show yet.' },
  { key: 'reposFailed', label: 'Own projects - could not load', type: 'text', default: 'The repositories could not be loaded.' },
  { key: 'readmeLoading', label: 'README - while loading', type: 'text', default: 'Loading the README' },
  { key: 'readmeFailed', label: 'README - could not load', type: 'text', default: 'The README could not be shown.' },

  { key: 'retry', label: 'Try again button', type: 'text', default: 'Try again' },
];
