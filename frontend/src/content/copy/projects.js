// Words on the Projects page. {count} is filled in from the lists themselves.
export const PROJECTS_FIELDS = [
  { key: 'intro', label: 'Intro under the title', type: 'textarea', default: 'Client websites that are live today, and the engineering work in my repositories.' },
  { key: 'filterLabel', label: 'Filter - name for screen readers', type: 'text', default: 'Show' },
  { key: 'filterAll', label: 'Filter - everything', type: 'text', default: 'All' },
  { key: 'filterSites', label: 'Filter - client sites', type: 'text', default: 'Client sites' },
  { key: 'filterRepos', label: 'Filter - engineering', type: 'text', default: 'Engineering' },

  { key: 'sitesHeading', label: 'Client sites - heading', type: 'text', default: 'Client sites' },
  { key: 'sitesText', label: 'Client sites - text', type: 'textarea', default: 'Live websites built for real clients. On a computer, hover a card to see the site as it is right now.' },
  { key: 'visit', label: 'Client sites - button', type: 'text', default: 'Visit site' },
  { key: 'sourceLink', label: 'Client sites - link to the code', type: 'text', default: 'Source' },
  { key: 'builtWith', label: 'Client sites - before the stack', type: 'text', default: 'Built with' },
  { key: 'shotAlt', label: 'Client sites - screenshot description, before the name', type: 'text', default: 'Screenshot of' },
  { key: 'sitesEmpty', label: 'Client sites - nothing to show', type: 'text', default: 'No client sites to show yet.' },
  { key: 'sitesFailed', label: 'Client sites - could not load', type: 'text', default: 'The client sites could not be loaded.' },

  { key: 'planWindow', label: 'Plan window - title', type: 'text', default: 'terraform apply' },
  { key: 'planAlt', label: 'Plan window - description for screen readers', type: 'text', default: 'Particles form one block per client site. Each block starts as a faint outline, as planned, then fills in, as created.' },
  { key: 'planNote', label: 'Plan window - what the picture means', type: 'textarea', default: 'An illustration: one resource block for each client site below, first planned, then created.' },
  { key: 'planLine', label: 'Plan window - plan summary', type: 'text', default: 'Plan: {count} to add, 0 to change, 0 to destroy' },
  { key: 'applyLine', label: 'Plan window - apply summary', type: 'text', default: 'Apply complete. {count} added.' },

  { key: 'reposHeading', label: 'Engineering - heading', type: 'text', default: 'Engineering work' },
  { key: 'reposText', label: 'Engineering - text', type: 'textarea', default: 'Repositories from my GitHub. Open one to read its README without leaving the page.' },
  { key: 'readme', label: 'Engineering - button that opens the README', type: 'text', default: 'Read more' },
  { key: 'onGithub', label: 'Engineering - link to GitHub', type: 'text', default: 'View on GitHub' },
  { key: 'privateRepo', label: 'Engineering - private repository mark', type: 'text', default: 'Private' },
  { key: 'stars', label: 'Engineering - stars, for screen readers', type: 'text', default: 'stars' },
  { key: 'forks', label: 'Engineering - forks, for screen readers', type: 'text', default: 'forks' },
  { key: 'reposEmpty', label: 'Engineering - nothing to show', type: 'text', default: 'No repositories to show yet.' },
  { key: 'reposFailed', label: 'Engineering - could not load', type: 'text', default: 'The repositories could not be loaded.' },
  { key: 'readmeLoading', label: 'README - while loading', type: 'text', default: 'Loading the README' },
  { key: 'readmeFailed', label: 'README - could not load', type: 'text', default: 'The README could not be shown.' },

  { key: 'scaleWindow', label: 'Scale window - title', type: 'text', default: 'kubectl scale' },
  { key: 'scaleAlt', label: 'Scale window - description for screen readers', type: 'text', default: 'Particles show one pod per repository, each splitting into three as the service scales out.' },
  { key: 'scaleNote', label: 'Scale window - what the picture means', type: 'textarea', default: 'An illustration: each row is one repository below, scaling from one pod to three.' },
  { key: 'scaleLine', label: 'Scale window - summary', type: 'text', default: '{count} pods ready' },

  { key: 'retry', label: 'Try again button', type: 'text', default: 'Try again' },
];
