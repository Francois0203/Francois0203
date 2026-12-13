import { HOME_FIELDS }      from './home';
import { PAGES_FIELDS }     from './pages';
import { PROJECTS_FIELDS }  from './projects';
import { CONTACT_FIELDS }   from './contact';
import { EXPERIENCE_FIELDS } from './experience';
import { ABOUT_FIELDS }     from './about';
import { BIO_FIELDS }       from './bio';
import { CREDENTIALS_FIELDS } from './credentials';
import { SHELL_FIELDS }     from './shell';
import { SITE_FIELDS }      from './site';
import { NOT_FOUND_FIELDS } from './notFound';
import { LEGAL_FIELDS }     from './legal';
import { A11Y_FIELDS }      from './a11y';

// area groups the list in the admin, tone colours it, hint says where the words appear.
export const COPY_SCHEMA = [
  { key: 'home',     label: 'Home',     area: 'Pages', tone: 'moss', hint: 'The first page: the hero, what I can help with, how I work and the closing line', fields: HOME_FIELDS },
  { key: 'pages',    label: 'Other pages', area: 'Pages', tone: 'marigold', hint: 'The titles of Experience, Projects, About and Contact', fields: PAGES_FIELDS },
  { key: 'projects', label: 'Projects', area: 'Pages', tone: 'lichen', hint: 'Client sites, repositories and the two diagram windows', fields: PROJECTS_FIELDS },
  { key: 'experience', label: 'Experience', area: 'Pages', tone: 'moss', hint: 'The roles page and its three diagram windows', fields: EXPERIENCE_FIELDS },
  { key: 'about',    label: 'About',    area: 'Pages', tone: 'heather', hint: 'Quick facts, the study window, photos and the CV band', fields: ABOUT_FIELDS },
  { key: 'contact',  label: 'Contact',  area: 'Pages', tone: 'lake', hint: 'The contact form, its messages and the details beside it', fields: CONTACT_FIELDS },
  { key: 'bio',      label: 'Record and CV', area: 'Pages', tone: 'lake', hint: 'Headings on Experience and About, and every word in the CV PDF', fields: BIO_FIELDS },
  { key: 'notFound', label: 'Page not found', area: 'Pages', tone: 'heather', hint: 'Shown for a wrong address', fields: NOT_FOUND_FIELDS },
  { key: 'legal',    label: 'Privacy and terms', area: 'Pages', tone: 'lake', hint: 'The two policy pages', fields: LEGAL_FIELDS },
  { key: 'shell',    label: 'Menu and footer', area: 'Shared', tone: 'moss', hint: 'The bar at the top and the footer of every page', fields: SHELL_FIELDS },
  { key: 'site',     label: 'Site-wide', area: 'Shared', tone: 'heather', hint: 'Admin sign-in, loading and the policy links', fields: SITE_FIELDS },
  { key: 'credentials', label: 'Certifications', area: 'Shared', tone: 'lichen', hint: 'Status words on the Experience page and the CV', fields: CREDENTIALS_FIELDS },
  { key: 'a11y',     label: 'Screen readers', area: 'Accessibility', tone: 'marigold', hint: 'Words only screen readers hear', fields: A11Y_FIELDS },
];

export const COPY_AREAS = ['Pages', 'Shared', 'Accessibility'];

export { resolveGroup } from './resolve';
