import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeApp, applicationDefault, getApps, deleteApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';


const HERE = path.dirname(fileURLToPath(import.meta.url));

export function projectId() {
  const fromEnv = process.env.FIREBASE_PROJECT
    || process.env.GOOGLE_CLOUD_PROJECT
    || process.env.GCLOUD_PROJECT;
  if (fromEnv) return fromEnv;

  try {
    const rc = JSON.parse(fs.readFileSync(path.join(HERE, '..', '..', '.firebaserc'), 'utf-8'));
    return rc?.projects?.default ?? null;
  } catch {
    return null;
  }
}

// Uses Application Default Credentials: keyless sign-in in CI, `gcloud auth application-default login` locally.
export async function initFirestore() {
  const project = projectId();
  if (!project) {
    throw new Error('No project id. Set FIREBASE_PROJECT (no .firebaserc default could be read).');
  }

  const app = initializeApp({
    credential: applicationDefault(),
    projectId:  project,
  });

  try {
    await app.options.credential.getAccessToken();
  } catch (err) {
    throw new Error(
      `No usable Google credentials (${err.message}).\n` +
      'Run `gcloud auth application-default login` once, then try again.',
    );
  }

  console.log(`Auth: application-default credentials, project ${project}`);
  return getFirestore(app);
}

export async function closeFirestore() {
  try {
    await Promise.all(getApps().map(deleteApp));
  } catch {
    // Nothing useful to do if teardown itself fails.
  }
}

export { Timestamp };
