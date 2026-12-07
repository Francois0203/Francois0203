import { useEffect } from 'react';
import useAsyncAction from './useAsyncAction';
import { useCopy } from '../content/copy/store';
import { githubAvatar } from '../content/avatar';
import { namesOf, skillGroups } from '../content/records';
import { toast } from '../components/Toast';

const save = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};

// Builds the CV PDF from the loaded portfolio and downloads it. Use with a Button's status.
const useCvDownload = (data) => {
  const t = useCopy('bio');
  const badges = useCopy('credentials');

  // Fetch the large PDF engine while the visitor reads, but not on weak machines.
  useEffect(() => {
    if (!data || document.documentElement.dataset.tier === 'low') return undefined;
    const warm = () => { import('../cv'); };
    if ('requestIdleCallback' in window) {
      const handle = requestIdleCallback(warm, { timeout: 8000 });
      return () => cancelIdleCallback(handle);
    }
    const timer = setTimeout(warm, 4000);
    return () => clearTimeout(timer);
  }, [data]);

  const action = useAsyncAction(async () => {
    // Photos are not on the CV, so a failed photo read does not block it.
    const missing = (data?.failed ?? []).filter(k => k !== 'photos' && k !== 'donation');
    if (!data || missing.length) {
      toast.error(`${t.cvIncomplete}${missing.length ? ` (${missing.join(', ')})` : ''}`);
      throw new Error('incomplete');
    }
    const personal = data.personal ?? {};
    const social = data.social ?? [];
    try {
      const { renderCv } = await import('../cv');
      const blob = await renderCv({
        name: personal.name ?? '',
        photo: personal.photoUrl || githubAvatar(social),
        personal,
        contact: data.contact ?? {},
        social,
        experience: data.experience ?? [],
        education: data.education ?? [],
        certifications: data.certifications ?? [],
        skills: skillGroups(data.skills),
        interests: namesOf(data.interests),
        languages: namesOf(personal.languages),
        summary: personal.summary ?? '',
        t,
        badges,
      });
      save(blob, `${personal.name || 'CV'} CV.pdf`);
      toast.success(t.cvReady);
    } catch (err) {
      console.error(err);
      toast.error(t.cvFailed);
      throw err;
    }
  });

  return { ...action, ready: Boolean(data), label: t.printLabel };
};

export default useCvDownload;
