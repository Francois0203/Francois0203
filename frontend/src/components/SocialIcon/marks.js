import {
  SiGithub, SiGitlab, SiOrcid, SiHackerrank, SiCodewars, SiLeetcode, SiKaggle, SiStackoverflow, SiCredly, SiGooglescholar, SiMedium, SiDevdotto, SiNpm, SiDocker, SiInstagram, SiX, SiYoutube,
} from 'react-icons/si';
// The brand set no longer carries LinkedIn, so its mark comes from this one.
import { FaLinkedin } from 'react-icons/fa6';

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' };
export const Globe = (props) => <svg viewBox="0 0 24 24" {...stroke} {...props}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.5 3.9 5.5 3.9 9s-1.3 6.5-3.9 9c-2.6-2.5-3.9-5.5-3.9-9S9.4 5.5 12 3Z" /></svg>;
export const Mail = (props) => <svg viewBox="0 0 24 24" {...stroke} {...props}><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7.5 8 6 8-6" /></svg>;

// Kept in its own file so the brand drawings load after the page, not inside the first script.
// Only the platforms a developer profile is likely to link; any other link shows the globe. The hosts let a link with an unknown key still find its mark.
export const MARKS = {
  github: [SiGithub, 'github.com'],
  linkedin: [FaLinkedin, 'linkedin.com'],
  gitlab: [SiGitlab, 'gitlab.com'],
  orcid: [SiOrcid, 'orcid.org'],
  hackerrank: [SiHackerrank, 'hackerrank.com'],
  codewars: [SiCodewars, 'codewars.com'],
  leetcode: [SiLeetcode, 'leetcode.com'],
  kaggle: [SiKaggle, 'kaggle.com'],
  stackoverflow: [SiStackoverflow, 'stackoverflow.com'],
  credly: [SiCredly, 'credly.com'],
  scholar: [SiGooglescholar, 'scholar.google.com'],
  medium: [SiMedium, 'medium.com'],
  devto: [SiDevdotto, 'dev.to'],
  npm: [SiNpm, 'npmjs.com'],
  dockerhub: [SiDocker, 'hub.docker.com', 'docker.com'],
  instagram: [SiInstagram, 'instagram.com'],
  twitter: [SiX, 'x.com', 'twitter.com'],
  youtube: [SiYoutube, 'youtube.com', 'youtu.be'],
  email: [Mail],
  website: [Globe],
};
