// The lite client: plain reads with no live connection, a fraction of the full one's size.
import { collection, doc, getDoc, getDocs, getFirestore, limit, orderBy, query } from 'firebase/firestore/lite';
import { app, PUBLIC_LIST_LIMIT } from './app';

const db = getFirestore(app);

// Portfolio document reads (semi-static sections)

const portfolioDoc = (id) => getDoc(doc(db, 'portfolio', id)).then(s => s.data() ?? null);

const getPersonal  = ()  => portfolioDoc('personal');
const getContact   = ()  => portfolioDoc('contact');
// The support link is only ever an https address; anything else is dropped here, before a page can use it.
const getDonation  = ()  => portfolioDoc('donation').then(d => (d ? { ...d, link: typeof d.link === 'string' && /^https:\/\/[^\s]+$/i.test(d.link.trim()) ? d.link.trim() : '' } : null));
export const getCopy      = ()  => portfolioDoc('copy').then(d => d ?? {});
const getSkills    = ()  => portfolioDoc('skills');
const getSocial    = ()  => portfolioDoc('social').then(d => d?.platforms ?? []);
const getInterests = ()  => portfolioDoc('interests').then(d => d?.items ?? []);

const orderedCollection = async (col) => {
  try {
    const snap = await getDocs(query(collection(db, col), orderBy('order'), limit(PUBLIC_LIST_LIMIT)));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch {
    // Without an index, sort in the browser instead
    const snap = await getDocs(query(collection(db, col), limit(PUBLIC_LIST_LIMIT)));
    const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    return docs.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
  }
};

// A list kept in the admin's order, for the project and client site pages.
export const listOrdered = async (col) => {
  const snap = await getDocs(query(collection(db, col), orderBy('order'), limit(PUBLIC_LIST_LIMIT)));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};

const getExperience     = () => orderedCollection('experience');
const getEducation      = () => orderedCollection('education');
// Only a web link leaves this layer, so a bad stored value can never become a script link.
const link = (url) => (typeof url === 'string' && /^https?:\/\//i.test(url.trim()) ? url.trim() : '');
const getCertifications = () => orderedCollection('certifications').then(list => list.map(c => ({ ...c, verifyUrl: link(c.verifyUrl) })));
const getPhotos         = () => orderedCollection('photos');


export const getPortfolio = () =>
  Promise.allSettled([
    getPersonal(), getContact(), getSocial(), getDonation(),
    getSkills(), getInterests(), getExperience(), getEducation(),
    getCertifications(), getPhotos(),
  ]).then(results => {
    const keys = ['personal', 'contact', 'social', 'donation', 'skills', 'interests', 'experience', 'education', 'certifications', 'photos'];
    const data = Object.fromEntries(keys.map((k, i) => [k, results[i].status === 'fulfilled' ? results[i].value : null]));
    // Lists the parts that failed to load, so the CV can refuse to print half a record.
    data.failed = keys.filter((_, i) => results[i].status === 'rejected');
    return data;
  });
