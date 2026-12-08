import {
  collection, doc,
  onSnapshot, setDoc, addDoc, updateDoc, deleteDoc, getDoc, runTransaction,
  query, orderBy, serverTimestamp, writeBatch, deleteField,
} from 'firebase/firestore';
import { db } from './index';

const blank = (v) => v === '' || v === null || v === undefined || (Array.isArray(v) && v.length === 0);

// Cleared fields are removed from the document instead of being stored empty.
const pruneEmpty = (data) => Object.fromEntries(Object.entries(data).map(([k, v]) => [k, blank(v) ? deleteField() : v]));

// For new documents, empty fields are simply left out.
const dropEmpty = (data) => Object.fromEntries(Object.entries(data).filter(([, v]) => !blank(v)));

const SYSTEM = ['order', 'createdAt', 'updatedAt'];

// Saves a record and removes any field the form no longer has, so old data never lingers.
const saveRecord = async (col, id, data) => {
  const ref = doc(db, col, id);
  const current = (await getDoc(ref)).data() ?? {};
  const stale = Object.keys(current).filter(k => !(k in data) && !SYSTEM.includes(k));
  await updateDoc(ref, {
    ...pruneEmpty(data),
    ...Object.fromEntries(stale.map(k => [k, deleteField()])),
    updatedAt: serverTimestamp(),
  });
};

const portfolioRef  = (id) => doc(db, 'portfolio', id);

// Saves the new order after a drag.
export const reorderCollection = (col, ids) => {
  const batch = writeBatch(db);
  ids.forEach((id, i) => batch.update(doc(db, col, id), { order: i }));
  return batch.commit();
};
const portfolioSnap = (id, cb, onErr) =>
  onSnapshot(portfolioRef(id), snap => cb(snap.data() ?? {}), onErr);

// Facts kept for the admin's own records. Everyone can read portfolio/, so these live in private/, which only an admin can open.
export const PRIVATE_KEYS = { personal: ['dateOfBirth', 'gender', 'driversLicense', 'faith'], contact: ['phone'] };
const privateRef = (id) => doc(db, 'private', id);

// Set when the database refuses private/, which it does until the newest rules are deployed. The public half still works.
let privateShut = false;
const shutListeners = new Set();
export const privateAccess = {
  isShut: () => privateShut,
  subscribe: (fn) => { shutListeners.add(fn); return () => shutListeners.delete(fn); },
};
const shut = () => { if (!privateShut) { privateShut = true; shutListeners.forEach(fn => fn()); } };

// The public and private halves load separately and are handed on as one record, once both are in.
const splitSnap = (id, cb, onErr) => {
  let open;
  let closed;
  let moving = false;
  const emit = () => {
    if (!open || !closed) return;
    // Private facts saved publicly before private/ existed move over on their own, so nobody has to remember a save.
    const stray = PRIVATE_KEYS[id].filter(k => k in open);
    if (stray.length && !privateShut && !moving) {
      moving = true;
      const batch = writeBatch(db);
      batch.set(privateRef(id), Object.fromEntries(stray.map(k => [k, open[k]])), { merge: true });
      batch.update(portfolioRef(id), Object.fromEntries(stray.map(k => [k, deleteField()])));
      batch.commit().catch(() => {}).finally(() => { moving = false; });
    }
    cb({ ...open, ...closed });
  };
  const stopOpen = onSnapshot(portfolioRef(id), (snap) => { open = snap.data() ?? {}; emit(); }, onErr);
  const stopClosed = onSnapshot(privateRef(id), (snap) => { closed = snap.data() ?? {}; emit(); }, (err) => {
    // A refused private half must not take the public half down with it.
    if (err?.code !== 'permission-denied') { onErr?.(err); return; }
    shut();
    closed = {};
    emit();
  });
  return () => { stopOpen(); stopClosed(); };
};

// A private field is saved to the private record and deleted from the public one in the same step, which also moves any that were saved there before.
const splitSave = (id, data) => {
  const hidden = (key) => PRIVATE_KEYS[id].includes(key);
  const open = Object.fromEntries(Object.entries(data).filter(([k]) => !hidden(k)));
  const closed = Object.fromEntries(Object.entries(data).filter(([k]) => hidden(k)));
  // While private/ is refused, only the public half is saved and the private facts are left exactly where they are.
  if (privateShut) return setDoc(portfolioRef(id), { ...pruneEmpty(open), updatedAt: serverTimestamp() }, { merge: true });
  const batch = writeBatch(db);
  batch.set(portfolioRef(id), {
    ...pruneEmpty(open),
    ...Object.fromEntries(Object.keys(closed).map(k => [k, deleteField()])),
    updatedAt: serverTimestamp(),
  }, { merge: true });
  if (Object.keys(closed).length) batch.set(privateRef(id), { ...pruneEmpty(closed), updatedAt: serverTimestamp() }, { merge: true });
  return batch.commit();
};

export const subscribePersonal = (cb, onErr) => splitSnap('personal', cb, onErr);

export const updatePersonal = (data) => splitSave('personal', data);

export const subscribeContact = (cb, onErr) => splitSnap('contact', cb, onErr);

export const updateContact = (data) => splitSave('contact', data);

export const subscribeDonation = (cb, onErr) =>
  portfolioSnap('donation', cb, onErr);

export const updateDonation = (data) =>
  setDoc(portfolioRef('donation'), { ...pruneEmpty(data), updatedAt: serverTimestamp() }, { merge: true });


export const subscribeCopy = (cb, onErr) =>
  portfolioSnap('copy', cb, onErr);

export const updateCopy = (data) =>
  setDoc(portfolioRef('copy'), { ...data, updatedAt: serverTimestamp() });

const normalizeSkills = (data) => {
  if (!data) return { categories: [] };
  if (Array.isArray(data.categories)) return data;
  // Flat items array → single "Skills" category
  if (Array.isArray(data.items)) return { categories: [{ name: 'Skills', items: data.items }] };
  // Object with array values → each key becomes a category
  const cats = Object.entries(data)
    .filter(([k, v]) => k !== 'updatedAt' && Array.isArray(v))
    .map(([name, items]) => ({ name, items }));
  return { categories: cats };
};

export const subscribeSkills = (cb, onErr) =>
  onSnapshot(portfolioRef('skills'), snap => cb(normalizeSkills(snap.data())), onErr);

export const updateSkills = (categories) =>
  setDoc(portfolioRef('skills'), { categories, updatedAt: serverTimestamp() });

export const subscribeInterests = (cb, onErr) =>
  onSnapshot(portfolioRef('interests'), snap => cb(snap.data()?.items ?? []), onErr);

export const updateInterests = (items) =>
  setDoc(portfolioRef('interests'), { items: items.map(i => i.trim()).filter(Boolean), updatedAt: serverTimestamp() });

export const subscribeSocial = (cb, onErr) =>
  onSnapshot(portfolioRef('social'), snap => cb(snap.data()?.platforms ?? []), onErr);

export const updateSocial = (platforms) =>
  setDoc(portfolioRef('social'), { platforms, updatedAt: serverTimestamp() });

export const subscribeExperience = (cb, onErr) =>
  onSnapshot(
    collection(db, 'experience'),
    snap => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      docs.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
      cb(docs);
    },
    onErr,
  );

export const createExperience = (data) =>
  addDoc(collection(db, 'experience'), { ...dropEmpty(data), createdAt: serverTimestamp(), updatedAt: serverTimestamp() });

export const updateExperience = (id, data) => saveRecord('experience', id, data);

export const deleteExperience = (id) =>
  deleteDoc(doc(db, 'experience', id));

export const subscribeEducation = (cb, onErr) =>
  onSnapshot(
    collection(db, 'education'),
    snap => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      docs.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
      cb(docs);
    },
    onErr,
  );

export const createEducation = (data) =>
  addDoc(collection(db, 'education'), { ...dropEmpty(data), createdAt: serverTimestamp(), updatedAt: serverTimestamp() });

export const updateEducation = (id, data) => saveRecord('education', id, data);

export const deleteEducation = (id) =>
  deleteDoc(doc(db, 'education', id));

export const subscribeCertifications = (cb, onErr) =>
  onSnapshot(
    collection(db, 'certifications'),
    snap => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      docs.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
      cb(docs);
    },
    onErr,
  );

export const createCertification = (data) =>
  addDoc(collection(db, 'certifications'), { ...dropEmpty(data), createdAt: serverTimestamp(), updatedAt: serverTimestamp() });

export const updateCertification = (id, data) => saveRecord('certifications', id, data);

export const deleteCertification = (id) =>
  deleteDoc(doc(db, 'certifications', id));

export const subscribeGitHubProjects = (cb, onErr) =>
  onSnapshot(
    query(collection(db, 'githubProjects'), orderBy('order')),
    snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
    onErr,
  );


export const subscribeStudioSites = (cb, onErr) =>
  onSnapshot(
    query(collection(db, 'studioSites'), orderBy('order')),
    snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
    onErr,
  );


const repoId = (owner, repo) => `${owner}_${repo}`.toLowerCase().replace(/[^a-z0-9]/g, '_');

// Removes the project and takes it off the sync list, so the next sync does not bring it back.
export const deleteGitHubProject = async (id) => {
  await runTransaction(db, async (tx) => {
    const configRef = portfolioRef('githubConfig');
    const config = await tx.get(configRef);
    const repos = config.data()?.repos;
    if (Array.isArray(repos)) {
      const kept = repos.filter(r => repoId(r?.owner ?? '', r?.repo ?? '') !== id);
      if (kept.length !== repos.length) tx.update(configRef, { repos: kept, updatedAt: serverTimestamp() });
    }
    tx.delete(doc(db, 'githubProjects', id));
  });
};

export const subscribeMessages = (cb, onErr) =>
  onSnapshot(
    query(collection(db, 'contacts'), orderBy('createdAt', 'desc')),
    snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() }))),
    onErr,
  );

export const deleteMessage = (id) =>
  deleteDoc(doc(db, 'contacts', id));
