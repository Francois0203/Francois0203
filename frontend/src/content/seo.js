// The title, description and share card for each page.
export const SITE_URL = 'https://francois-portfolio.web.app';
export const SITE_NAME = 'Francois Meiring';
export const SITE_IMAGE = '/logo.png';

export const SHARE_IMAGE = '/og/home.jpg';
export const SHARE_ALT = 'Francois Meiring, platform engineer';

export const PAGE_META = [
  {
    path: '/',
    file: 'index.html',
    title: 'Francois Meiring | Platform Engineer',
    description: 'Platform, cloud and DevOps engineer: AWS, Terraform, Kubernetes and CI/CD, with the work and the record behind it.',
  },
  {
    path: '/experience',
    file: 'experience.html',
    title: 'Experience | Francois Meiring',
    description: 'Roles, qualifications and certifications in platform, cloud and DevOps engineering.',
    image: '/og/experience.jpg',
  },
  {
    path: '/projects',
    file: 'projects.html',
    title: 'Projects | Francois Meiring',
    description: 'Platform and software projects, with the tools and the decisions behind them.',
    image: '/og/projects.jpg',
  },
  {
    path: '/about',
    file: 'about.html',
    title: 'About | Francois Meiring',
    description: 'Background, skills and interests, with a downloadable CV.',
    image: '/og/about.jpg',
  },
  {
    path: '/contact',
    file: 'contact.html',
    title: 'Contact | Francois Meiring',
    description: 'Get in touch about platform, cloud and DevOps work.',
  },
  {
    path: '/privacy',
    file: 'privacy.html',
    title: 'Privacy policy | Francois Meiring',
    description: 'What this site collects, why, how long it is kept, and your rights under POPIA and the GDPR.',
  },
  {
    path: '/terms',
    file: 'terms.html',
    title: 'Terms of use | Francois Meiring',
    description: 'The terms for using this site: ownership, trademarks, acceptable use, liability and governing law.',
  },
];

export const NOT_FOUND_META = { file: '404.html', title: 'Not found | Francois Meiring', noindex: true };

// Used in the browser only once an admin is signed in. It has no file, so the server answers /admin with the 404.
export const ADMIN_META = { path: '/admin', title: 'Admin | Francois Meiring', noindex: true };

export const metaFor = (pathname) =>
  PAGE_META.find(p => p.path === pathname) ?? NOT_FOUND_META;

export const absoluteUrl = (path) => new URL(path, SITE_URL).href;

export const PERSON_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: SITE_NAME,
  url: SITE_URL,
  image: absoluteUrl(SITE_IMAGE),
  jobTitle: 'Platform Engineer',
  address: { '@type': 'PostalAddress', addressLocality: 'Centurion', addressCountry: 'ZA' },
  sameAs: [
    'https://github.com/Francois0203',
    'https://www.linkedin.com/in/francois-meiring',
    'https://orcid.org/0009-0004-7605-0618',
  ],
};
