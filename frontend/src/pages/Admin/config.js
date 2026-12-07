import { FaGithub } from 'react-icons/fa';
import {
  MdPerson, MdEditNote, MdBuild, MdWork, MdSchool, MdFavorite, MdShare,
  MdVolunteerActivism, MdMailOutline, MdVerified, MdPublic, MdPhotoLibrary,
} from 'react-icons/md';

const CV_TOGGLE = { key: 'showOnCv', label: 'Show on the CV', type: 'toggle', default: true, hint: 'Untick to keep it on the site but leave it off the PDF.' };

export const EXPERIENCE_FIELDS = [
  { key: 'company', label: 'Company', type: 'text', required: true },
  { key: 'role', label: 'Role', type: 'text', required: true },
  { key: 'type', label: 'Type', type: 'text' },
  { key: 'location', label: 'Location', type: 'text' },
  { key: 'start', label: 'Start (e.g. January 2025)', type: 'text' },
  { key: 'end', label: 'End (leave empty if current)', type: 'text' },
  { key: 'description', label: 'Description', type: 'textarea' },
  { key: 'tags', label: 'Tech tags', type: 'tags' },
  CV_TOGGLE,
];

export const EDUCATION_FIELDS = [
  { key: 'institution', label: 'Institution', type: 'text', required: true },
  { key: 'degree', label: 'Degree', type: 'text' },
  { key: 'field', label: 'Field', type: 'text' },
  { key: 'start', label: 'Start (e.g. 2021)', type: 'text' },
  { key: 'end', label: 'End (leave empty if current)', type: 'text' },
  { key: 'description', label: 'Description', type: 'textarea' },
  { key: 'tags', label: 'Tags', type: 'tags' },
  CV_TOGGLE,
];

export const CERTIFICATION_FIELDS = [
  { key: 'credential', label: 'Credential', type: 'text', required: true },
  { key: 'issuer', label: 'Issuer', type: 'text', required: true },
  { key: 'code', label: 'Exam code (optional, e.g. CLF-C02)', type: 'text' },
  { key: 'status', label: 'Status', type: 'select', options: ['planned', 'studying', 'booked', 'earned'] },
  { key: 'start', label: 'Date (issued if earned, exam date if booked)', type: 'text' },
  { key: 'badgeUrl', label: 'Badge image URL', type: 'text', placeholder: 'https://images.credly.com/size/340x340/images/<id>/image.png' },
  { key: 'verifyUrl', label: 'Verify URL (shown once earned)', type: 'text', placeholder: 'https://www.credly.com/badges/<id>/public_url' },
  { key: 'description', label: 'Description', type: 'textarea' },
  CV_TOGGLE,
];

export const GROUPS = ['You', 'Record', 'Site', 'Projects', 'Inbox'];

// Each section has its own colour, so it is easy to tell where you are. Green and red are kept for Save and Cancel.
export const SECTIONS = [
  { id: 'personal', group: 'You', tone: 'clay', title: 'Personal details', desc: 'Name, title, summary, photo and how people reach you.', icon: <MdPerson /> },
  { id: 'socials', group: 'You', tone: 'lake', title: 'Profile links', desc: 'Your profiles on other sites, shown on the site and the CV.', icon: <MdShare /> },
  { id: 'experience', group: 'Record', tone: 'heather', title: 'Experience', desc: 'Jobs. The site and the CV list them newest first.', icon: <MdWork /> },
  { id: 'education', group: 'Record', tone: 'lichen', title: 'Education', desc: 'Degrees and schooling.', icon: <MdSchool /> },
  { id: 'certifications', group: 'Record', tone: 'lake', title: 'Certifications', desc: 'Certificates, earned and on the way.', icon: <MdVerified /> },
  { id: 'skills', group: 'Record', tone: 'moss', title: 'Skills', desc: 'Skill groups shown on the site and the CV.', icon: <MdBuild /> },
  { id: 'interests', group: 'Record', tone: 'clay', title: 'Interests', desc: 'Things you do outside work.', icon: <MdFavorite /> },
  { id: 'copy', group: 'Site', tone: 'lichen', title: 'Site copy', desc: 'Every heading, button and label on the site.', icon: <MdEditNote /> },
  { id: 'photos', group: 'Site', tone: 'heather', title: 'Photos', desc: 'Your photo library. The new site does not show these yet.', icon: <MdPhotoLibrary /> },
  { id: 'studio', group: 'Projects', tone: 'lake', title: 'Client sites', desc: 'Live client sites, synced from GitHub. The new site does not show these yet.', icon: <MdPublic /> },
  { id: 'github', group: 'Projects', tone: 'moss', title: 'GitHub projects', desc: 'Your repositories, in display order. The new site does not show these yet.', icon: <FaGithub /> },
  { id: 'donation', group: 'Projects', tone: 'lichen', title: 'Donation', desc: 'The support link. The new site does not show it yet.', icon: <MdVolunteerActivism /> },
  { id: 'messages', group: 'Inbox', tone: 'clay', title: 'Messages', desc: 'Letters sent through the contact form.', icon: <MdMailOutline /> },
];
