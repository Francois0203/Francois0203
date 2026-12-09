import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import usePortfolio from '../../hooks/usePortfolio';
import useAsyncAction from '../../hooks/useAsyncAction';
import { submitContactForm } from '../../firebase/contact';
import { useCopy } from '../../content/copy/store';
import { area } from '../../content/records';
import PageIntro from '../../components/PageIntro';
import Button from '../../components/Button';
import Chip from '../../components/Chip';
import SocialIcon from '../../components/SocialIcon';
import Field, { Input, Textarea } from '../../components/Field';
import Skeleton, { Bone } from '../../components/Skeleton';
import Particles from '../../components/Particles';
import { toast } from '../../components/Toast';
import { talkScene } from '../../particles/scenes/talk';
import styles from './Contact.module.css';

// The same limits the server enforces, so nobody types a letter that will be refused.
const MAX = { name: 100, email: 254, message: 5000 };
const MIN_MESSAGE = 10;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// The server quietly drops anything sent sooner than 3 seconds after the form opened.
const MIN_FILL = 3200;
const EMPTY = { name: '', email: '', message: '' };
const TONES = { open: 'ok', available: 'ok', limited: 'warn', busy: 'warn', closed: 'danger', unavailable: 'danger' };

const wait = (ms) => new Promise(r => setTimeout(r, ms));
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.noAnimations === 'true';

const check = (v, t) => {
  const name = v.name.trim(), email = v.email.trim(), message = v.message.trim();
  return {
    name: !name ? t.needName : name.length > MAX.name ? t.tooLong : '',
    email: !email ? t.needEmail : (!EMAIL.test(email) || email.length > MAX.email) ? t.badEmail : '',
    message: !message ? t.needMessage : message.length < MIN_MESSAGE ? t.shortMessage : message.length > MAX.message ? t.tooLong : '',
  };
};

const CopyIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="7" y="7" width="9.5" height="9.5" rx="2" /><path d="M13 7V5.5a2 2 0 0 0-2-2H5.5a2 2 0 0 0-2 2V11a2 2 0 0 0 2 2H7" /></svg>
);
const SendIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17 3 9 11M17 3l-5 14-3-6-6-3 14-5Z" /></svg>
);
const Out = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5" /></svg>
);

const Contact = () => {
  const titles = useCopy('pages');
  const t = useCopy('contact');
  const words = useCopy('a11y');
  const { data, loading, failed, retry } = usePortfolio();

  const [values, setValues] = useState(EMPTY);
  const [touched, setTouched] = useState({});
  const [note, setNote] = useState({ text: '', kind: '' });
  const [sent, setSent] = useState(false);
  const form = useRef(null);
  const trap = useRef(null);
  const opened = useRef(0);
  const field = useRef(null);
  const shape = useRef(0);
  const timers = useRef([]);

  const errors = check(values, t);
  const shown = (key) => (touched[key] ? errors[key] : '');

  // The particles: 1 is the written line, 2 a burst, 3 the envelope. The springs do the moving.
  const scene = useMemo(() => talkScene(t.particleLine, { sent }), [t.particleLine, sent]);
  const morph = useCallback((to) => { shape.current = to; field.current?.progress(to); }, []);
  const later = useCallback((fn, ms) => { timers.current.push(setTimeout(fn, ms)); }, []);

  useEffect(() => {
    opened.current = performance.now();
    // The line gathers out of loose dust a moment after the page opens.
    later(() => morph(1), 450);
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, [later, morph]);

  const send = useAsyncAction(async () => {
    const early = MIN_FILL - (performance.now() - opened.current);
    if (early > 0) await wait(early);
    await submitContactForm({ ...values, company: trap.current?.value ?? '', elapsed: Math.round(performance.now() - opened.current) });
  }, { rethrow: true, successFor: 2200, errorFor: 1500 });

  const change = (key) => (e) => {
    setValues(v => ({ ...v, [key]: e.target.value }));
    // Writing again after a sent letter puts the line back.
    if (sent) setSent(false);
    if (shape.current === 3) morph(1);
    if (note.kind === 'ok') setNote({ text: '', kind: '' });
  };
  const blur = (key) => () => setTouched(s => (s[key] ? s : { ...s, [key]: true }));

  const refuse = (text) => {
    setNote({ text, kind: 'bad' });
    send.fail();
    morph(2);
    later(() => morph(1), 380);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (send.status !== 'idle') return;
    const bad = Object.keys(EMPTY).find(key => errors[key]);
    if (bad) {
      setTouched({ name: true, email: true, message: true });
      refuse(t.fixFields);
      form.current?.elements[bad]?.focus();
      return;
    }
    if (navigator.onLine === false) { refuse(t.offline); toast.error(t.offline); return; }

    setNote({ text: '', kind: '' });
    morph(2);
    try {
      await send.run();
      setValues(EMPTY);
      setTouched({});
      opened.current = performance.now();
      setNote({ text: t.sent, kind: 'ok' });
      toast.success(t.sent);
      if (calm()) setSent(true);
      else morph(3);
    } catch (err) {
      const text = err?.limit === 'everyone' ? t.limitEveryone : err?.limit === 'sender' ? t.limitSender : t.failed;
      setNote({ text, kind: 'bad' });
      toast.error(text);
      morph(1);
    }
  };

  const contact = data?.contact ?? {};
  const email = EMAIL.test(contact.email ?? '') ? contact.email : '';
  const town = area(contact.location);
  const open = typeof contact.availability === 'object' ? contact.availability : { message: data?.personal?.availability };
  const profiles = (data?.social ?? []).filter(p => /^https:\/\//.test(p?.url ?? ''));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      toast.success(t.copied);
      return true;
    } catch {
      toast.error(t.copyFailed);
      return false;
    }
  };

  return (
    <>
      <PageIntro title={titles.contactTitle}><p>{t.intro}</p></PageIntro>

      <div className={`page-column ${styles.layout}`}>
        <Particles ref={field} scene={scene} label={`${t.particleAlt} ${t.particleLine}`} className={styles.talk} />

        <section className={`glass-panel ${styles.panel}`} aria-labelledby="contact-form-title">
          <h2 id="contact-form-title" className={styles.heading}>{t.formHeading}</h2>
          <form ref={form} className={styles.form} onSubmit={submit} noValidate>
            <div className={styles.pair}>
              <Field label={t.nameLabel} required error={shown('name')} valid={touched.name && !errors.name}>
                <Input name="name" type="text" autoComplete="name" maxLength={MAX.name} value={values.name} onChange={change('name')} onBlur={blur('name')} />
              </Field>
              <Field label={t.emailLabel} required error={shown('email')} valid={touched.email && !errors.email} hint={t.emailHint}>
                <Input name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="off" spellCheck={false} maxLength={MAX.email} value={values.email} onChange={change('email')} onBlur={blur('email')} />
              </Field>
            </div>
            <Field label={t.messageLabel} required error={shown('message')} valid={touched.message && !errors.message} hint={`${values.message.length} / ${MAX.message}`}>
              <Textarea name="message" rows={7} maxLength={MAX.message} value={values.message} onChange={change('message')} onBlur={blur('message')} />
            </Field>

            {/* A trap for bots: people never see or reach it. Its name is dull on purpose, so browsers do not autofill it. */}
            <div className={styles.trap} aria-hidden="true">
              <label>{words.trapLabel}<input ref={trap} type="text" name="reference_note" tabIndex={-1} autoComplete="off" defaultValue="" /></label>
            </div>

            <div className={styles.actions}>
              <Button type="submit" variant="primary" size="lg" status={send.status} iconEnd={<SendIcon />}>{t.send}</Button>
              <p className={styles.note} data-kind={note.kind || undefined}>{note.text}</p>
            </div>
            <p className={styles.privacy}>{t.privacyNote} <Link to="/privacy">{t.privacyLink}</Link>.</p>
          </form>
        </section>

        <aside className={`glass-card ${styles.details}`} aria-labelledby="contact-details-title">
          <h2 id="contact-details-title" className={styles.heading}>{t.detailsHeading}</h2>
          {failed ? (
            <div className={styles.failed} role="alert">
              <p>{t.detailsFailed}</p>
              <Button variant="glass" size="sm" onClick={retry}>{t.retry}</Button>
            </div>
          ) : loading ? (
            <Skeleton label={words.loadingContact} className={styles.waiting}>
              <Bone w="5rem" h="0.8rem" /><Bone w="85%" h="1.85rem" r="999px" />
              <Bone w="3rem" h="0.8rem" /><Bone h="2.75rem" r="var(--r-control)" />
              <Bone w="4rem" h="0.8rem" /><Bone w="60%" h="1.1rem" />
              <Bone w="4rem" h="0.8rem" /><Bone h="4.4rem" />
            </Skeleton>
          ) : (
            <dl className={styles.list}>
              {open?.message && (
                <div>
                  <dt>{t.availability}</dt>
                  <dd><Chip tone={TONES[String(open.status ?? '').toLowerCase()] ?? 'accent'}>{open.message}</Chip></dd>
                </div>
              )}
              {email && (
                <div>
                  <dt>{t.emailHeading}</dt>
                  <dd className={styles.email}>
                    <Button variant="glass" className={styles.copy} onClick={copy} done="copy" iconEnd={<CopyIcon />}>
                      <span className="sr-only">{t.copyEmail}: </span><span className={styles.address}>{email}</span>
                    </Button>
                    <a className={styles.link} href={`mailto:${email}`}><SocialIcon name="email" className={styles.mark} />{t.mailApp}</a>
                  </dd>
                </div>
              )}
              {town && (
                <div>
                  <dt>{t.location}</dt>
                  <dd>{town}</dd>
                </div>
              )}
              {profiles.length > 0 && (
                <div>
                  <dt>{t.profiles}</dt>
                  <dd>
                    <ul className={styles.profiles}>
                      {profiles.map(p => (
                        <li key={p.url}><a className={`glass-chip ${styles.profile}`} href={p.url} target="_blank" rel="noopener noreferrer"><SocialIcon name={p.key} url={p.url} className={styles.mark} />{p.platform || p.key}<Out /></a></li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
            </dl>
          )}
        </aside>
      </div>
    </>
  );
};

export default Contact;
