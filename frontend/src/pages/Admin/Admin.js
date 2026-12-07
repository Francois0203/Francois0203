import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MdMenu, MdHome, MdLogout, MdSearch } from 'react-icons/md';
import useAuth from '../../hooks/useAuth';
import { signOutUser } from '../../firebase/auth';
import { sweepPhotos } from '../../firebase/photos';
import {
  subscribeExperience, createExperience, updateExperience, deleteExperience,
  subscribeEducation, createEducation, updateEducation, deleteEducation,
  subscribeCertifications, createCertification, updateCertification, deleteCertification,
  reorderCollection,
} from '../../firebase/admin';
import { periodOf } from '../../content/records';
import { toast } from '../../components/Toast';
import Button from '../../components/Button';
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

const Panel = ({ user }) => {
  const navigate = useNavigate();
  const [view, setView] = useState(SECTIONS[0].id);
  const [find, setFind] = useState('');
  const [navOpen, setNavOpen] = useState(false);

  const open = (id) => { setView(id); setNavOpen(false); };

  // Once per visit, quietly remove photo files and links that nothing uses any more.
  useEffect(() => {
    if (swept) return;
    swept = true;
    sweepPhotos()
      .then(({ files, links }) => {
        const parts = [files && `${files} unused file${files === 1 ? '' : 's'}`, links && `${links} broken link${links === 1 ? '' : 's'}`].filter(Boolean);
        if (parts.length) toast.info(`Tidied up ${parts.join(' and ')}.`, { title: 'Storage cleaned' });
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
    try { await signOutUser(); } catch { toast.error('Sign-out failed'); }
  };

  const active = SECTIONS.find(s => s.id === view) ?? SECTIONS[0];
  const View = VIEWS[active.id];
  const q = find.trim().toLowerCase();
  const shown = q ? SECTIONS.filter(s => `${s.title} ${s.desc}`.toLowerCase().includes(q)) : SECTIONS;

  return (
    <div className={`${styles.page} ${formStyles.ui}`} data-tone={active.tone}>
      <header className={styles.topbar}>
        <button type="button" className={styles.menuBtn} onClick={() => setNavOpen(true)} aria-label="Open the sections menu">
          <MdMenu aria-hidden="true" />
        </button>
        <span className={styles.brand}>Admin</span>
        <span className={styles.email}>{user.email}</span>
        <Button variant="primary" size="sm" icon={<MdHome />} onClick={() => navigate('/')}>
          <span className={styles.hideNarrow}>View site</span>
        </Button>
        <Button variant="danger" size="sm" icon={<MdLogout />} onClick={signOut}>
          <span className={styles.hideNarrow}>Sign out</span>
        </Button>
      </header>

      <div className={styles.shell}>
        {navOpen && <div className={styles.navBackdrop} onClick={() => setNavOpen(false)} aria-hidden="true" />}
        <nav className={styles.nav} data-open={navOpen ? '' : undefined} aria-label="Sections">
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
                  {s.title}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <main className={styles.content}>
          <div className={styles.contentInner}>
            <header className={styles.sectionHead}>
              <span className={styles.sectionIcon} aria-hidden="true">{active.icon}</span>
              <div>
                <h1 className={styles.sectionTitle}>{active.title}</h1>
                <p className={styles.sectionDesc}>{active.desc}</p>
              </div>
            </header>
            <section key={active.id} className={styles.sectionBody}>
              {RECORDS[active.id] ? <RecordSection {...RECORDS[active.id]} tone={active.tone} /> : <View tone={active.tone} />}
            </section>
          </div>
        </main>
      </div>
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
