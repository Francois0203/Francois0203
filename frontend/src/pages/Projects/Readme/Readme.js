// Shows a repository's README. The markdown and any HTML in it are parsed into a tree, cleaned against an allow-list
// and only then turned into React elements, so nothing in a README can run script or load a frame.
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import styles from './Readme.module.css';

// vAlign is dropped only because React has no such prop and warns about it.
const SCHEMA = {
  ...defaultSchema,
  tagNames: defaultSchema.tagNames.filter(tag => !['input', 'source'].includes(tag)),
  attributes: Object.fromEntries(Object.entries(defaultSchema.attributes).map(([tag, list]) => [tag, list.filter(item => item !== 'vAlign')])),
  protocols: { ...defaultSchema.protocols, href: ['http', 'https', 'mailto'], src: ['http', 'https'] },
};

// Status badges say nothing here, and each one is a request to another company's server.
const BADGE = /shields\.io|badgen\.net|badge\.fury|forthebadge|travis-ci|circleci|coveralls|sonarcloud|codecov|snyk\.io|capsule-render|readme-typing-svg|skillicons\.dev|github-readme-stats|streak-stats|demolab\.com|wakatime|visitor-badge|komarev\.com|hits\.seeyoufarm|\/workflows\/.*badge|\/actions\/workflows\//i;

// The table of contents links to places inside the README, which do not work in a dialog.
const stripToc = (markdown) => {
  const toc = /^#{1,4}\s+(table[\s-]+of[\s-]+contents|contents|toc|index)\s*$/i;
  const heading = /^#{1,4}\s+/;
  let skipping = false;
  return markdown.split('\n').filter((line) => {
    if (toc.test(line.trim())) { skipping = true; return false; }
    if (skipping && heading.test(line)) skipping = false;
    return !skipping;
  }).join('\n');
};

const absolute = (url) => /^(https?:)?\/\//i.test(url) || /^mailto:/i.test(url);

// Links and pictures written relative to the repository only work for a public one.
const resolver = (repo) => {
  const open = !repo.isPrivate && repo.owner && repo.repo;
  const from = (root) => (url) => {
    if (!url) return null;
    if (absolute(url)) return url.startsWith('//') ? `https:${url}` : url;
    if (!open || url.startsWith('#')) return null;
    try { return new URL(url.replace(/^\/+/, ''), root).href; } catch { return null; }
  };
  return {
    file: from(`https://raw.githubusercontent.com/${repo.owner}/${repo.repo}/HEAD/`),
    page: from(`https://github.com/${repo.owner}/${repo.repo}/blob/HEAD/`),
  };
};

// Headings step down, so the dialog's own title stays the top one.
const heading = (Tag) => ({ node, ...rest }) => <Tag {...rest} />;

const Readme = ({ repo }) => {
  const { file, page } = resolver(repo);
  const components = {
    h1: heading('h3'), h2: heading('h4'), h3: heading('h5'), h4: heading('h6'), h5: heading('h6'), h6: heading('h6'),
    a({ node, href, children, ...rest }) {
      const to = page(href);
      if (!to) return <span>{children}</span>;
      return <a {...rest} href={to} target="_blank" rel="noopener noreferrer">{children}</a>;
    },
    img({ node, src, alt = '', width }) {
      const from = file(src);
      if (!from || BADGE.test(from)) return null;
      // A picture that fails to load is hidden, so a dead link never leaves a broken frame.
      return <img src={from} alt={alt} width={/^\d+$/.test(String(width ?? '')) ? width : undefined} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.hidden = true; }} />;
    },
    picture: ({ children }) => <>{children}</>,
    table: ({ node, ...rest }) => <div className={styles.scroll} tabIndex={0}><table {...rest} /></div>,
  };

  return (
    <div className={styles.readme}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw, [rehypeSanitize, SCHEMA]]} components={components}>
        {stripToc(repo.readme ?? '')}
      </ReactMarkdown>
    </div>
  );
};

export default Readme;
