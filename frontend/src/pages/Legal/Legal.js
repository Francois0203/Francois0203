import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import usePortfolio from '../../hooks/usePortfolio';
import { LEGAL_FALLBACK_EMAIL } from '../../content/legal';
import { parseLegal } from '../../content/copy/legal';
import { useCopy } from '../../content/copy/store';
import styles from './Legal.module.css';

const LINK = /\[([^\]]+)\]\(([^)]+)\)/g;

// Plain text with [text](url) links. Site paths stay in the app, the rest open as normal links.
const Inline = ({ text }) => {
  const parts = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    parts.push(text.slice(last, m.index));
    const [, label, href] = m;
    // Only site paths, web links and mail links become links; anything else stays plain text.
    parts.push(/^\/(?!\/)/.test(href)
      ? <Link key={m.index} to={href}>{label}</Link>
      : /^(https?:\/\/|mailto:)/i.test(href)
        ? <a key={m.index} href={href} {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{label}</a>
        : label);
    last = m.index + m[0].length;
  }
  parts.push(text.slice(last));
  return parts.map((p, i) => <Fragment key={i}>{p}</Fragment>);
};

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// The privacy or terms page, worded from the admin's Privacy and terms copy.
const Legal = ({ kind, otherTo }) => {
  const { data } = usePortfolio();
  const t = useCopy('legal');
  // The fallback keeps the page useful while the record loads or if it fails.
  const email = data?.contact?.email || LEGAL_FALLBACK_EMAIL;
  const sections = parseLegal(t[`${kind}Body`], email).filter(s => s.heading);

  return (
    <article className={`page-column ${styles.page}`}>
      <header className={styles.head}>
        <h1 className={styles.title}>{t[`${kind}Title`]}</h1>
        <p className={styles.updated}>{t.updatedLabel} {t.updated}</p>
        <p className={styles.intro}>{t[`${kind}Intro`].replaceAll('{email}', email)}</p>
      </header>

      <div className={styles.layout}>
        <nav className={`glass-card ${styles.toc}`} aria-label={t.contents}>
          <p className={styles.tocTitle}>{t.contents}</p>
          <ol>
            {sections.map(s => <li key={s.heading}><a href={`#${slug(s.heading)}`}>{s.heading}</a></li>)}
          </ol>
        </nav>

        <div className={`glass-card ${styles.sheet}`}>
          {sections.map(s => (
            <section key={s.heading} id={slug(s.heading)} className={styles.section}>
              <h2 className={styles.heading}>{s.heading}</h2>
              {s.blocks.map((b, j) => (Array.isArray(b)
                ? <ul key={j}>{b.map(item => <li key={item}><Inline text={item} /></li>)}</ul>
                : <p key={j}><Inline text={b} /></p>))}
            </section>
          ))}
          <p className={styles.other}>{t.seeAlso} <Link to={otherTo}>{t[`${kind}Other`]}</Link>.</p>
        </div>
      </div>
    </article>
  );
};

export const Privacy = () => <Legal kind="privacy" otherTo="/terms" />;
export const Terms = () => <Legal kind="terms" otherTo="/privacy" />;
