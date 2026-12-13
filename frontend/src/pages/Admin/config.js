import { FaGithub } from 'react-icons/fa';
import {
  MdPerson, MdEditNote, MdBuild, MdWork, MdSchool, MdFavorite, MdShare,
  MdVolunteerActivism, MdMailOutline, MdVerified, MdPublic, MdPhotoLibrary,
} from 'react-icons/md';

import { SCENE_OPTIONS } from '../../components/Scene';

// The key of a story picture. Empty means the entry has none.
const SCENE_FIELD = { key: 'scene', label: 'Scene', type: 'select', options: SCENE_OPTIONS, placeholder: 'None', hint: 'A small picture shown beside this entry on Experience. Use each one once.' };

const CV_TOGGLE = { key: 'showOnCv', label: 'Show on the CV', type: 'toggle', default: true, hint: 'Turn off to keep it on the site but leave it off the PDF.' };

export const EXPERIENCE_FIELDS = [
  { key: 'company', label: 'Company', type: 'text', required: true },
  { key: 'role', label: 'Role', type: 'text', required: true },
  { key: 'type', label: 'Type', type: 'text' },
  { key: 'location', label: 'Location', type: 'text' },
  { key: 'start', label: 'Start', type: 'text', hint: 'For example January 2025' },
  { key: 'end', label: 'End', type: 'text', hint: 'Leave empty if this is your current role' },
  { key: 'description', label: 'Description', type: 'textarea' },
  { key: 'tags', label: 'Tech tags', type: 'tags' },
  SCENE_FIELD,
  CV_TOGGLE,
];

export const EDUCATION_FIELDS = [
  { key: 'institution', label: 'Institution', type: 'text', required: true },
  { key: 'degree', label: 'Degree', type: 'text' },
  { key: 'field', label: 'Field', type: 'text' },
  { key: 'start', label: 'Start', type: 'text', hint: 'For example 2021' },
  { key: 'end', label: 'End', type: 'text', hint: 'Leave empty if you are still studying' },
  { key: 'description', label: 'Description', type: 'textarea' },
  { key: 'tags', label: 'Tags', type: 'tags' },
  SCENE_FIELD,
  CV_TOGGLE,
];

export const CERTIFICATION_FIELDS = [
  { key: 'credential', label: 'Credential', type: 'text', required: true },
  { key: 'issuer', label: 'Issuer', type: 'text', required: true },
  { key: 'code', label: 'Exam code', type: 'text', hint: 'Optional, for example CLF-C02' },
  { key: 'status', label: 'Status', type: 'select', options: ['planned', 'studying', 'booked', 'earned'] },
  { key: 'start', label: 'Date', type: 'text', hint: 'Issued if earned, the exam date if booked' },
  { key: 'badgeUrl', label: 'Badge image URL', type: 'text', placeholder: 'https://images.credly.com/size/340x340/images/<id>/image.png' },
  { key: 'verifyUrl', label: 'Verify URL', type: 'text', hint: 'Shown once earned', placeholder: 'https://www.credly.com/badges/<id>/public_url' },
  { key: 'description', label: 'Description', type: 'textarea' },
  SCENE_FIELD,
  CV_TOGGLE,
];

export const GROUPS = ['You', 'Record', 'Site', 'Projects', 'Inbox'];

// Each section has its own colour, so it is easy to tell where you are. Green and red are kept for Save and Cancel.
// `note` marks a section whose content the site does not show (none at the moment).
export const SECTIONS = [
  { id: 'personal', group: 'You', tone: 'marigold', title: 'Personal details', desc: 'Name, title, summary, photo, availability and how people reach you.', icon: <MdPerson /> },
  { id: 'socials', group: 'You', tone: 'lake', title: 'Profile links', desc: 'Your profiles on other sites, shown in the footer, on Contact and on the CV.', icon: <MdShare /> },
  { id: 'experience', group: 'Record', tone: 'heather', title: 'Experience', desc: 'Jobs. The site and the CV list them newest first.', icon: <MdWork /> },
  { id: 'education', group: 'Record', tone: 'lichen', title: 'Education', desc: 'Degrees and schooling.', icon: <MdSchool /> },
  { id: 'certifications', group: 'Record', tone: 'lake', title: 'Certifications', desc: 'Certificates, earned and on the way.', icon: <MdVerified /> },
  { id: 'skills', group: 'Record', tone: 'moss', title: 'Skills', desc: 'Skill groups shown on Home, About and the CV.', icon: <MdBuild /> },
  { id: 'interests', group: 'Record', tone: 'marigold', title: 'Interests', desc: 'Things you do outside work, shown on About.', icon: <MdFavorite /> },
  { id: 'copy', group: 'Site', tone: 'lichen', title: 'Site copy', desc: 'Every heading, button and label on the site.', icon: <MdEditNote /> },
  { id: 'photos', group: 'Site', tone: 'heather', title: 'Photos', desc: 'Your photo library, shown on the About page.', icon: <MdPhotoLibrary /> },
  { id: 'studio', group: 'Projects', tone: 'lake', title: 'Client sites', desc: 'Live client sites, synced from GitHub and shown on the Projects page.', icon: <MdPublic /> },
  { id: 'github', group: 'Projects', tone: 'moss', title: 'GitHub projects', desc: 'Your repositories, shown on the Projects page in this order.', icon: <FaGithub /> },
  { id: 'donation', group: 'Projects', tone: 'lichen', title: 'Support link', desc: 'The "support my studies" card on About and the small link in the footer.', icon: <MdVolunteerActivism /> },
  { id: 'messages', group: 'Inbox', tone: 'marigold', title: 'Messages', desc: 'Letters sent through the contact form.', icon: <MdMailOutline /> },
];
