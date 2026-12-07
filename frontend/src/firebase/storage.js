import { getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { app } from './index';

// Admin only. The public site reads image links from Firestore and never loads Storage.
export const storage = getStorage(app);

// Uploads one file and answers with its public link.
export const putFile = (path, blob, onProgress) => new Promise((resolve, reject) => {
  const task = uploadBytesResumable(ref(storage, path), blob, {
    contentType: blob.type,
    cacheControl: 'public, max-age=31536000, immutable',
  });
  task.on('state_changed',
    s => onProgress?.(s.bytesTransferred / Math.max(1, s.totalBytes)),
    reject,
    () => getDownloadURL(task.snapshot.ref).then(resolve, reject));
});

// A file that is already gone counts as removed.
export const removeFile = (path) => (path
  ? deleteObject(ref(storage, path)).catch((e) => { if (e?.code !== 'storage/object-not-found') throw e; })
  : Promise.resolve());
