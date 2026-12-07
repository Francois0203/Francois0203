import styles from './PageIntro.module.css';

// The top of a page: its title and one short paragraph. Pages put their content after it.
const PageIntro = ({ title, children }) => (
  <header className={`page-column ${styles.intro}`}>
    <h1 className={styles.title}>{title}</h1>
    {children && <div className={styles.text}>{children}</div>}
  </header>
);

export default PageIntro;
