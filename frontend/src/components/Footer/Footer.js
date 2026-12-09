import { Link } from 'react-router-dom';
import Logo from '../Logo';
import { NAV_LINKS } from '../Nav';
import usePortfolio from '../../hooks/usePortfolio';
import useSecretAdminEntry from '../../hooks/useSecretAdminEntry';
import { useCopy } from '../../content/copy/store';
import { supportOf } from '../../content/records';
import { Heart } from '../SupportButton';
import SocialIcon from '../SocialIcon';
import styles from './Footer.module.css';

const Out = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5" /></svg>
);

// The glass footer: every page, the profiles from the record, and the policies.
const Footer = () => {
  const t = useCopy('shell');
  const site = useCopy('site');
  const words = useCopy('a11y');
  const { data } = usePortfolio();
  const support = supportOf(data?.donation);
  const tap = useSecretAdminEntry();
  const name = data?.personal?.name ?? '';
  const profiles = (data?.social ?? []).filter(p => /^https:\/\//.test(p?.url ?? ''));

  return (
    <footer className={`page-column ${styles.wrap}`} data-print-hide>
      <div className={`glass-card ${styles.card}`}>
        <div className={styles.lead}>
          <Logo size={34} />
          <p className={styles.name}>{name}</p>
          <p className={styles.line}>{t.footerLead}</p>
          {support && (
            <a className={styles.support} href={support.link} target="_blank" rel="noopener noreferrer">
              <Heart className={styles.heart} />{support.title}<span className="sr-only"> ({words.newTab})</span><Out />
            </a>
          )}
        </div>

        <nav className={styles.col} aria-label={words.pagesNav}>
          <h2 className={styles.heading}>{t.footerPages}</h2>
          <ul>{NAV_LINKS.map(l => <li key={l.to}><Link to={l.to}>{t[l.key]}</Link></li>)}</ul>
        </nav>

        {profiles.length > 0 && (
          <div className={styles.col}>
            <h2 className={styles.heading}>{t.footerProfiles}</h2>
            <ul>
              {profiles.map(p => (
                <li key={p.url}><a className={styles.profile} href={p.url} target="_blank" rel="noopener noreferrer"><SocialIcon name={p.key} url={p.url} className={styles.mark} />{p.platform || p.key}<span className="sr-only"> ({words.newTab})</span><Out /></a></li>
              ))}
            </ul>
          </div>
        )}

        <nav className={styles.col} aria-label={words.legalNav}>
          <h2 className={styles.heading}>{t.footerLegal}</h2>
          <ul>
            <li><Link to="/privacy">{site.privacyLink}</Link></li>
            <li><Link to="/terms">{site.termsLink}</Link></li>
          </ul>
        </nav>

        {/* Five quick taps on this line open the admin sign-in. */}
        <p className={styles.rights} onClick={tap}>&copy; {new Date().getFullYear()} {name}{name ? '. ' : ''}{t.footerRights}</p>
      </div>
    </footer>
  );
};

export default Footer;
