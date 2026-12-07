import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MdMenu, MdHome, MdLogout, MdSearch } from 'react-icons/md';
import useAuth from '../../hooks/useAuth';
import { signOutUser } from '../../firebase/auth';
import { sweepPhotos } from '../../firebase/photos';
import { sweepProfilePhotos } from '../../firebase/profile';
import {
  subscribeExperience, createExperience, updateExperience, deleteExperience,
  subscribeEducation, createEducation, updateEducation, deleteEducation,
  subscribeCertifications, createCertification, updateCertification, deleteCertification,
  reorderCollection,
} from '../../firebase/admin';
import { periodOf } from '../../content/records';
import { toast } from '../../components/Toast';
import Backdrop from '../../components/Backdrop';
import Button from '../../components/Button';
import Chip from '../../components/Chip';
import Logo from '../../components/Logo';
import ThemeToggle from '../../components/ThemeToggle';
import SoundToggle from '../../components/SoundToggle';
import Loading from '../Loading';
import SignIn from './parts/SignIn';
import PersonalSection from './sections/PersonalSection';
import SocialsSection from './sections/SocialsSection';
import RecordSection from './sections/RecordSection';
import SkillsSection from './sections/SkillsSection';
import InterestsSection from './sections/InterestsSection';
import SiteCopySection from './sections/SiteCopySection';
import PhotosSection from './sections/PhotosSection';
import StudioSection from './sections/StudioSection';
import GitHubSection from './sections/GitHubSection';
import DonationSection from './sections/DonationSection';
import MessagesSection from './sections/MessagesSection';
import { hasUnsaved } from './hooks/useUnsaved';
import { EXPERIENCE_FIELDS, EDUCATION_FIELDS, CERTIFICATION_FIELDS, GROUPS, SECTIONS } from './config';
import styles from './Admin.module.css';
import formStyles from './AdminForms.module.css';

const meta = (...parts) => parts.filter(Boolean).join(', ');
const reorder = (col) => (ids) => reorderCollection(col, ids);

// Defined once, so a section's live subscription is not restarted on every render.
const RECORDS = {
  experience: {
    title: 'Experience', fields: EXPERIENCE_FIELDS,
    subscribe: subscribeExperience, onCreate: createExperience, onUpdate: updateExperience, onDelete: deleteExperience,
    onReorder: reorder('experience'),
    titleOf: r => r.role, metaOf: r => meta(r.company, periodOf(r)),
  },
  education: {
    title: 'Education', fields: EDUCATION_FIELDS,
    subscribe: subscribeEducation, onCreate: createEducation, onUpdate: updateEducation, onDelete: deleteEducation,
    onReorder: reorder('education'),
    titleOf: r => r.institution, metaOf: r => meta(r.degree, r.field, periodOf(r)),
  },
  certifications: {
    title: 'Certifications', fields: CERTIFICATION_FIELDS,
    subscribe: subscribeCertifications, onCreate: createCertification, onUpdate: updateCertification, onDelete: deleteCertification,
    onReorder: reorder('certifications'),
    titleOf: r => r.credential, metaOf: r => meta(r.issuer, r.code, r.status),
  },
};

const VIEWS = {
  personal: PersonalSection,
  socials: SocialsSection,
  skills: SkillsSection,
  interests: InterestsSection,
  copy: SiteCopySection,
  photos: PhotosSection,
  studio: StudioSection,
  github: GitHubSection,
  donation: DonationSection,
  messages: MessagesSection,
};

let swept = false;

// Leaving a section drops its edits, so ask first when there are any.
const mayLeave = () => !hasUnsaved() || window.confirm('You have unsaved changes here. Leave and lose them?');

const Panel = ({ user }) => {
  const navigate = useNavigate();
  const [view, setView] = useState(SECTIONS[0].id);
  const [find, setFind] = useState('');
  const [navOpen, setNavOpen] = useState(false);

  const open = (id) => {
    if (id !== view && !mayLeave()) return;
    setView(id);
    setNavOpen(false);
  };

  // Once per visit, quietly remove image files that nothing uses any more.
  useEffect(() => {
    if (swept) return;
    swept = true;
    Promise.all([sweepPhotos(), sweepProfilePhotos()])
      .then(([photos, profile]) => {
        const files = photos + profile;
        if (files) toast.info(`Tidied up ${files} unused file${files === 1 ? '' : 's'}.`, { title: 'Storage cleaned' });
      })
      .catch(() => { swept = false; });
  }, []);

  // Escape closes the phone drawer.
  useEffect(() => {
    if (!navOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setNavOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navOpen]);

  const signOut = async () => {
    if (!mayLeave()) return;
    try { await signOutUser(); } catch { toast.error('Sign-out failed'); }
  };

  const active = SECTIONS.find(s => s.id === view) ?? SECTIONS[0];
  const View = VIEWS[active.id];
  const q = find.trim().toLowerCase();
  const shown = q ? SECTIONS.filter(s => `${s.title} ${s.desc}`.toLowerCase().includes(q)) : SECTIONS;

  return (
    <div className={`${styles.page} ${formStyles.ui}`} data-tone={active.tone}>
      <Backdrop />

      <header className={`glass-nav ${styles.topbar}`}>
        <Button variant="quiet" size="sm" round icon={<MdMenu />} className={styles.menuBtn} onClick={() => setNavOpen(true)} aria-label="Open the sections menu" aria-expanded={navOpen} />
        <span className={styles.brand}><Logo size={26} /> Admin</span>
        <span className={styles.here} aria-hidden="true">{active.title}</span>
        <span className={styles.email}>{user.email}</span>
        <SoundToggle size="sm" />
        <ThemeToggle size="sm" />
        <Button variant="primary" size="sm" icon={<MdHome />} onClick={() => { if (mayLeave()) navigate('/'); }} aria-label="View site">
          <span className={styles.hideNarrow}>View site</span>
        </Button>
        <Button variant="danger" size="sm" icon={<MdLogout />} onClick={signOut} aria-label="Sign out">
          <span className={styles.hideNarrow}>Sign out</span>
        </Button>
      </header>

      {navOpen && <div className={styles.navScrim} onClick={() => setNavOpen(false)} aria-hidden="true" />}
      <nav className={`glass-panel ${styles.nav}`} data-open={navOpen ? '' : undefined} aria-label="Sections">
        <div className={styles.navScroll}>
          <label className={styles.find}>
            <MdSearch aria-hidden="true" />
            <input
              type="search"
              placeholder="Find a section"
              aria-label="Find a section"
              value={find}
              onChange={e => setFind(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setFind('');
                if (e.key === 'Enter' && shown[0]) { open(shown[0].id); setFind(''); }
              }}
            />
          </label>
          {shown.length === 0 && <p className={styles.findEmpty}>No section matches.</p>}
          {GROUPS.filter(group => shown.some(s => s.group === group)).map(group => (
            <div key={group} className={styles.navGroup}>
              <p className={styles.navGroupLabel}>{group}</p>
              {shown.filter(s => s.group === group).map(s => (
                <button key={s.id} type="button" className={styles.navItem} data-tone={s.tone} onClick={() => open(s.id)} aria-current={s.id === view ? 'page' : undefined}>
                  <span className={styles.navIcon} aria-hidden="true">{s.icon}</span>
                  <span className={styles.navText}>{s.title}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </nav>

      <main className={styles.content}>
        <div className={styles.contentInner}>
          <header className={styles.sectionHead}>
            <span className={styles.sectionIcon} aria-hidden="true">{active.icon}</span>
            <div className={styles.sectionText}>
              <h1 className={styles.sectionTitle}>{active.title}</h1>
              <p className={styles.sectionDesc}>{active.desc}</p>
              {active.note && <Chip tone="warn" className={styles.sectionNote}>{active.note}</Chip>}
            </div>
          </header>
          <section key={active.id} className={`glass-card ${styles.sectionBody}`}>
            {RECORDS[active.id] ? <RecordSection {...RECORDS[active.id]} tone={active.tone} /> : <View tone={active.tone} />}
          </section>
        </div>
      </main>
    </div>
  );
};

// The editor for everything on the site. Anyone who is not a signed-in admin sees only the sign-in.
const Admin = () => {
  const { user, isAdmin, loading } = useAuth();
  if (loading) return <Loading />;
  if (!isAdmin) return <SignIn />;
  return <Panel user={user} />;
};

export default Admin;
