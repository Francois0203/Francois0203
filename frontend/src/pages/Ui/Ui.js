// The component kit on one page, for looking at every piece and state. Development only; never built into the site.
import { useState } from 'react';
import {
  Button, SplitButton, Segmented, Chip, Glass, Field, Input, Textarea, Select, Checkbox, Switch,
  Modal, Skeleton, Bone, DiagramWindow, ParticleTree, toast,
} from '../../components';
import PageIntro from '../../components/PageIntro';
import styles from './Ui.module.css';

import { pipelineScene, skillsScene } from '../../particles';

// Sample words only: this page is a workbench and is never built into the live site.
const demoPipeline = (narrow) => pipelineScene(['Commit', 'Build', 'Test', 'Scan', 'Deploy'], narrow);
const demoSkills = (narrow) => skillsScene(['Terraform', 'Kubernetes', 'Docker', 'Linux', 'Networking', 'Monitoring'], narrow);

const wait = (ms, ok = true) => new Promise((resolve, reject) => setTimeout(ok ? resolve : reject, ms));

const Plus = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M10 4v12M4 10h12" /></svg>
);
const Down = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3v10M5.5 9 10 13.5 14.5 9M4 16.5h12" /></svg>
);

const VARIANTS = ['primary', 'secondary', 'glass', 'outline', 'quiet', 'danger', 'save'];

const Block = ({ title, children }) => (
  <section className={styles.block}>
    <h2 className={styles.blockTitle}>{title}</h2>
    {children}
  </section>
);

const Ui = () => {
  const [view, setView] = useState('week');
  const [tags, setTags] = useState({ aws: true, terraform: false, kubernetes: true });
  const [bold, setBold] = useState(false);
  const [agree, setAgree] = useState(true);
  const [alerts, setAlerts] = useState(false);
  const [email, setEmail] = useState('not-an-email');
  const [open, setOpen] = useState(false);

  return (
    <>
      <PageIntro title="Component kit"><p>Every shared piece in one place. Press things: they answer with movement and sound.</p></PageIntro>
      <div className={`page-column ${styles.kit}`}>
        <Block title="Buttons">
          <div className={styles.row}>{VARIANTS.map(v => <Button key={v} variant={v}>{v}</Button>)}</div>
          <div className={styles.row}>
            <Button variant="primary" size="sm">Small</Button>
            <Button variant="primary" size="md" icon={<Plus />}>Medium</Button>
            <Button variant="primary" size="lg">Large, leans to the pointer</Button>
            <Button variant="glass" size="lg" iconEnd={<Plus />}>Glass large</Button>
            <Button variant="primary" disabled>Disabled</Button>
          </div>
          <div className={styles.row}>
            <Button variant="primary" data-demo="ok" onClick={() => wait(1400)}>Save (works)</Button>
            <Button variant="glass" data-demo="fail" onClick={() => wait(1400, false)}>Send (fails)</Button>
            <Button variant="secondary" size="lg" onClick={() => wait(900)}>Deploy</Button>
            <Button variant="outline" status="loading">Loading</Button>
            <Button variant="outline" status="success">Done</Button>
            <Button variant="outline" status="error">Failed</Button>
          </div>
          <div className={styles.row}>
            <Button variant="primary" size="cta" ring icon={<Down />} data-demo="cta" onClick={() => wait(3200)}>Download CV</Button>
            <Button variant="secondary" size="cta" onClick={() => wait(1200, false)}>Big action that fails</Button>
          </div>
          <div className={styles.row}>
            {VARIANTS.slice(0, 5).map(v => <Button key={v} variant={v} round icon={<Plus />} aria-label={`Add (${v})`} />)}
            <Button variant="glass" size="lg" round icon={<Plus />} aria-label="Add (large)" />
            <Button variant="glass" pressed={bold} onClick={() => setBold(b => !b)}>Toggle button</Button>
          </div>
          <div className={styles.row}>
            <SplitButton menuLabel="More ways to deploy" icon={<Plus />} onClick={() => wait(1000)} items={[
              { label: 'Deploy to staging', onSelect: () => toast.info('Staging picked') },
              { label: 'Deploy to production', onSelect: () => toast.warning('Production picked') },
              { label: 'Roll back', onSelect: () => toast.error('Rolled back') },
            ]}>Deploy</SplitButton>
            <Segmented label="Range" value={view} onChange={setView} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }, { value: 'year', label: 'All time' }]} />
          </div>
        </Block>

        <Block title="Chips">
          <div className={styles.row}>
            <Chip>Plain</Chip>
            <Chip tone="accent">Accent</Chip>
            <Chip tone="earth">Earth</Chip>
            <Chip tone="info">Info</Chip>
            <Chip tone="warn">Warning</Chip>
            <Chip tone="ok">Success</Chip>
            <Chip tone="danger">Danger</Chip>
          </div>
          <div className={styles.row}>
            {Object.keys(tags).map(k => <Chip key={k} pressed={tags[k]} onToggle={v => setTags(s => ({ ...s, [k]: v }))}>{k}</Chip>)}
          </div>
        </Block>

        <Block title="Glass">
          <div className={styles.panes}>
            <Glass variant="panel" className={styles.pane}><h3>Panel</h3><p>Blurs what is behind it. A few per screen.</p></Glass>
            <Glass variant="card" press className={styles.pane}><h3>Card</h3><p>Tint only, so a page can hold many. This one can be pressed.</p></Glass>
            <Glass variant="well" className={styles.pane}><h3>Well</h3><p>Pressed in: fields, bones and readouts.</p></Glass>
          </div>
        </Block>

        <Block title="Fields">
          <Glass variant="panel" className={styles.form}>
            <Field label="Name" hint="As you would like to be addressed." required><Input placeholder="Your name" /></Field>
            <Field label="Email" error={/^\S+@\S+\.\S+$/.test(email) ? undefined : 'That does not look like an email address.'} valid={/^\S+@\S+\.\S+$/.test(email)}>
              <Input type="email" value={email} onChange={e => setEmail(e.target.value)} />
            </Field>
            <Field label="Topic"><Select placeholder="Pick one" options={['Platform work', 'Cloud migration', 'Something else']} /></Field>
            <Field label="Message" hint="A few lines is plenty."><Textarea rows={4} placeholder="What do you need?" /></Field>
            <div className={styles.row}>
              <Checkbox checked={agree} onChange={setAgree}>I have read the privacy policy</Checkbox>
              <Switch checked={alerts} onChange={setAlerts}>Email me a copy</Switch>
            </div>
          </Glass>
        </Block>

        <Block title="Messages">
          <div className={styles.row}>
            <Button onClick={() => toast.success('Saved to the record.', { title: 'Saved' })}>Success toast</Button>
            <Button onClick={() => toast.error('The server did not answer. Try again.')}>Error toast</Button>
            <Button onClick={() => toast.warning('This will replace the old file.')}>Warning toast</Button>
            <Button onClick={() => toast.info('Three new messages.')}>Info toast</Button>
            <Button onClick={() => { toast.promise(wait(1800), { loading: 'Uploading', success: 'Uploaded', error: 'Upload failed' }); }}>Promise toast</Button>
            <Button variant="primary" onClick={() => setOpen(true)}>Open dialog</Button>
          </div>
          <Modal open={open} onClose={() => setOpen(false)} title="A glass dialog">
            <p>Escape, the dark area and the close button all close it. Tab stays inside.</p>
            <div className={styles.row}>
              <Button variant="danger" onClick={() => setOpen(false)}>Cancel</Button>
              <Button variant="save" onClick={() => wait(900).then(() => setOpen(false))}>Save</Button>
            </div>
          </Modal>
        </Block>

        <Block title="Loading shapes">
          <Skeleton className={styles.bones}>
            <Bone w="4rem" h="4rem" r="16px" />
            <div className={styles.lines}><Bone w="60%" h="1.4rem" /><Bone w="90%" /><Bone w="75%" /></div>
          </Skeleton>
        </Block>

        <Block title="Diagram window (scroll to play it)">
          <DiagramWindow title="Deploy pipeline" scene={demoPipeline}>Sample steps: Commit, Build, Test, Scan, Deploy.</DiagramWindow>
          <DiagramWindow title="Sample skills" scene={demoSkills}>Sample words, not real records.</DiagramWindow>
        </Block>

        <Block title="Sapling">
          <ParticleTree size="sapling" className={styles.sapling} label="A small tree made of points of light" />
        </Block>
      </div>
    </>
  );
};

export default Ui;
