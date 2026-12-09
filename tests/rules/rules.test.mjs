// Run with `npm test` in this folder. It starts the local emulators, so nothing here touches the live project.
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { addDoc, collection, deleteDoc, deleteField, doc, getDoc, getDocs, limit, query, setDoc, updateDoc } from 'firebase/firestore';
import { deleteObject, getBytes, listAll, ref, uploadBytes } from 'firebase/storage';

const ADMIN = 'francoismeiring0203@gmail.com';
const root = new URL('../../', import.meta.url);

let env;
const visitor = () => env.unauthenticatedContext();
const signedIn = (email, verified = true) => env.authenticatedContext('user', { email, email_verified: verified });
const admin = () => signedIn(ADMIN);

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-portfolio-rules',
    firestore: { rules: readFileSync(new URL('firestore.rules', root), 'utf8') },
    storage: { rules: readFileSync(new URL('storage.rules', root), 'utf8') },
  });
});

after(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.clearStorage();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'portfolio/personal'), { name: 'Test Person', dateOfBirth: '1 January 2000' });
    await setDoc(doc(db, 'portfolio/contact'), { email: 'person@example.com' });
    await setDoc(doc(db, 'portfolio/githubConfig'), { repos: [] });
    await setDoc(doc(db, 'portfolio/unlisted'), { title: 'Not a known record' });
    await setDoc(doc(db, 'private/personal'), { faith: 'Private' });
    await setDoc(doc(db, 'experience/one'), { role: 'Engineer', order: 0 });
    await setDoc(doc(db, 'githubProjects/repo'), { name: 'repo', readme: 'Hello', order: 0 });
    await setDoc(doc(db, 'studioSites/site'), { name: 'site', order: 0 });
    await setDoc(doc(db, 'unknown/one'), { title: 'Any other collection' });
    await setDoc(doc(db, 'contacts/letter'), { name: 'Sender', email: 'sender@example.com', message: 'Hi' });
    await setDoc(doc(db, 'rateLimits/s-abc'), { times: [1] });
    await uploadBytes(ref(ctx.storage(), 'photos/seed.webp'), new Uint8Array(10), { contentType: 'image/webp' });
  });
});

describe('visitors', () => {
  test('can open the records the pages show', async () => {
    const db = visitor().firestore();
    await assertSucceeds(getDoc(doc(db, 'portfolio/personal')));
    await assertSucceeds(getDoc(doc(db, 'portfolio/contact')));
    await assertSucceeds(getDoc(doc(db, 'experience/one')));
    await assertSucceeds(getDoc(doc(db, 'githubProjects/repo')));
  });

  test('cannot open private, config, unknown, letters or rate limit records', async () => {
    const db = visitor().firestore();
    await assertFails(getDoc(doc(db, 'private/personal')));
    await assertFails(getDoc(doc(db, 'portfolio/githubConfig')));
    await assertFails(getDoc(doc(db, 'portfolio/unlisted')));
    await assertFails(getDoc(doc(db, 'unknown/one')));
    await assertFails(getDoc(doc(db, 'contacts/letter')));
    await assertFails(getDoc(doc(db, 'rateLimits/s-abc')));
    await assertFails(getDocs(query(collection(db, 'portfolio'), limit(10))));
    await assertFails(getDocs(query(collection(db, 'contacts'), limit(10))));
  });

  test('must ask for a list limit of 200 or less', async () => {
    const db = visitor().firestore();
    await assertSucceeds(getDocs(query(collection(db, 'experience'), limit(200))));
    await assertFails(getDocs(query(collection(db, 'experience'), limit(201))));
    await assertFails(getDocs(collection(db, 'experience')));
  });

  test('cannot write anything', async () => {
    const db = visitor().firestore();
    await assertFails(setDoc(doc(db, 'portfolio/personal'), { name: 'Defaced' }));
    await assertFails(addDoc(collection(db, 'experience'), { role: 'Fake' }));
    await assertFails(addDoc(collection(db, 'contacts'), { name: 'x', email: 'x@example.com', message: 'direct' }));
    await assertFails(setDoc(doc(db, 'rateLimits/s-abc'), { times: [] }));
    await assertFails(deleteDoc(doc(db, 'experience/one')));
    await assertFails(setDoc(doc(db, 'anything/else'), { a: 1 }));
  });
});

describe('signed-in accounts that are not the admin', () => {
  test('another Google account is treated as a visitor', async () => {
    const db = signedIn('someone@example.com').firestore();
    await assertSucceeds(getDoc(doc(db, 'portfolio/personal')));
    await assertFails(getDoc(doc(db, 'private/personal')));
    await assertFails(getDoc(doc(db, 'contacts/letter')));
    await assertFails(updateDoc(doc(db, 'portfolio/personal'), { name: 'Defaced' }));
  });

  test('the admin address without a verified email is refused', async () => {
    const db = signedIn(ADMIN, false).firestore();
    await assertFails(getDoc(doc(db, 'contacts/letter')));
    await assertFails(updateDoc(doc(db, 'portfolio/personal'), { name: 'Defaced' }));
  });

  test('a look-alike address is refused', async () => {
    const db = signedIn(`x${ADMIN}`).firestore();
    await assertFails(updateDoc(doc(db, 'portfolio/personal'), { name: 'Defaced' }));
  });
});

describe('the admin', () => {
  test('is recognised whatever the letter case of the address', async () => {
    const db = signedIn(ADMIN.toUpperCase()).firestore();
    await assertSucceeds(getDoc(doc(db, 'contacts/letter')));
  });

  test('can read and delete letters but not write them', async () => {
    const db = admin().firestore();
    await assertSucceeds(getDocs(collection(db, 'contacts')));
    await assertFails(updateDoc(doc(db, 'contacts/letter'), { message: 'changed' }));
    await assertFails(addDoc(collection(db, 'contacts'), { name: 'x' }));
    await assertSucceeds(deleteDoc(doc(db, 'contacts/letter')));
  });

  test('can save well-formed records', async () => {
    const db = admin().firestore();
    await assertSucceeds(addDoc(collection(db, 'experience'), { company: 'Acme', role: 'Engineer', tags: ['aws'], showOnCv: true }));
    await assertSucceeds(updateDoc(doc(db, 'experience/one'), { description: 'Did things', order: 2 }));
    await assertSucceeds(setDoc(doc(db, 'portfolio/social'), { platforms: [{ key: 'github', url: 'https://github.com/x' }] }));
    await assertSucceeds(setDoc(doc(db, 'portfolio/copy'), { home: { title: 'Hello' } }));
    await assertSucceeds(addDoc(collection(db, 'photos'), { src: 'https://example.com/a.webp', w: 100, h: 80, order: 0 }));
  });

  test('cannot save oversized or wrongly typed records', async () => {
    const db = admin().firestore();
    await assertFails(addDoc(collection(db, 'experience'), { role: 'x'.repeat(201) }));
    await assertFails(addDoc(collection(db, 'experience'), { role: 'Engineer', description: 'x'.repeat(8001) }));
    await assertFails(addDoc(collection(db, 'experience'), { role: 'Engineer', tags: 'not a list' }));
    await assertFails(updateDoc(doc(db, 'experience/one'), { order: 'first' }));
    await assertFails(setDoc(doc(db, 'portfolio/social'), { platforms: 'not a list' }));
    await assertFails(addDoc(collection(db, 'photos'), { src: 'https://example.com/a.webp', w: 'wide' }));
    await assertFails(setDoc(doc(db, 'portfolio/newRecord'), { a: 1 }));
  });

  test('cannot put private facts in a public record, but can move them out', async () => {
    const db = admin().firestore();
    await assertFails(updateDoc(doc(db, 'portfolio/personal'), { faith: 'Now public' }));
    await assertFails(updateDoc(doc(db, 'portfolio/personal'), { dateOfBirth: '2 February 2001' }));
    await assertFails(updateDoc(doc(db, 'portfolio/contact'), { phone: '012 345 6789' }));
    // An older record that still holds one can be saved for other reasons, and can drop it.
    await assertSucceeds(updateDoc(doc(db, 'portfolio/personal'), { name: 'New Name' }));
    await assertSucceeds(updateDoc(doc(db, 'portfolio/personal'), { dateOfBirth: deleteField() }));
    await assertSucceeds(setDoc(doc(db, 'private/personal'), { dateOfBirth: '1 January 2000', faith: 'Private' }));
    await assertSucceeds(setDoc(doc(db, 'private/contact'), { phone: '012 345 6789' }));
    await assertFails(setDoc(doc(db, 'private/other'), { a: 1 }));
  });

  test('may only reorder or remove synced projects and sites', async () => {
    const db = admin().firestore();
    await assertSucceeds(updateDoc(doc(db, 'githubProjects/repo'), { order: 3 }));
    await assertFails(updateDoc(doc(db, 'githubProjects/repo'), { readme: 'Rewritten' }));
    await assertFails(setDoc(doc(db, 'githubProjects/made-up'), { name: 'fake', order: 1 }));
    await assertSucceeds(updateDoc(doc(db, 'studioSites/site'), { order: 1 }));
    await assertFails(updateDoc(doc(db, 'studioSites/site'), { name: 'Renamed' }));
    await assertSucceeds(deleteDoc(doc(db, 'githubProjects/repo')));
  });

  test('cannot reach rate limit records', async () => {
    const db = admin().firestore();
    await assertFails(getDoc(doc(db, 'rateLimits/s-abc')));
    await assertFails(setDoc(doc(db, 'rateLimits/s-abc'), { times: [] }));
  });
});

describe('storage', () => {
  const image = (bytes = 10) => new Uint8Array(bytes);

  test('visitors can open a photo by its path but cannot list, add or delete', async () => {
    const storage = visitor().storage();
    await assertSucceeds(getBytes(ref(storage, 'photos/seed.webp')));
    await assertFails(listAll(ref(storage, 'photos')));
    await assertFails(listAll(ref(storage, 'profile')));
    await assertFails(uploadBytes(ref(storage, 'photos/new.webp'), image(), { contentType: 'image/webp' }));
    await assertFails(deleteObject(ref(storage, 'photos/seed.webp')));
  });

  test('another account cannot upload', async () => {
    const storage = signedIn('someone@example.com').storage();
    await assertFails(uploadBytes(ref(storage, 'photos/new.webp'), image(), { contentType: 'image/webp' }));
    await assertFails(uploadBytes(ref(storage, 'profile/photo.webp'), image(), { contentType: 'image/webp' }));
  });

  test('the admin can upload pictures only, within the size limit, in the known folders', async () => {
    const storage = admin().storage();
    await assertSucceeds(uploadBytes(ref(storage, 'photos/new.webp'), image(), { contentType: 'image/webp' }));
    await assertSucceeds(uploadBytes(ref(storage, 'profile/photo.jpg'), image(), { contentType: 'image/jpeg' }));
    await assertSucceeds(listAll(ref(storage, 'photos')));
    await assertFails(uploadBytes(ref(storage, 'photos/page.html'), image(), { contentType: 'text/html' }));
    await assertFails(uploadBytes(ref(storage, 'photos/drawing.svg'), image(), { contentType: 'image/svg+xml' }));
    await assertFails(uploadBytes(ref(storage, 'profile/huge.webp'), image(5 * 1024 * 1024 + 1), { contentType: 'image/webp' }));
    await assertFails(uploadBytes(ref(storage, 'elsewhere/file.webp'), image(), { contentType: 'image/webp' }));
    await assertFails(uploadBytes(ref(storage, 'photos/nested/file.webp'), image(), { contentType: 'image/webp' }));
    await assertSucceeds(deleteObject(ref(storage, 'photos/seed.webp')));
  });
});
