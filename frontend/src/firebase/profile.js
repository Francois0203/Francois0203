import { doc, getDoc } from 'firebase/firestore';
import { ref, listAll, getMetadata } from 'firebase/storage';
import { db } from './index';
import { storage, putFile, removeFile } from './storage';
import { updatePersonal } from './admin';

const SIDE = 800;
const HOUR = 60 * 60 * 1000;

// Some browsers cannot write WebP and quietly hand back a PNG, so those get a JPEG instead.
const encode = (canvas, quality) => new Promise((resolve, reject) => {
  canvas.toBlob((blob) => {
    if (blob?.type === 'image/webp') { resolve(blob); return; }
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('The picture could not be saved'))), 'image/jpeg', quality);
  }, 'image/webp', quality);
});

// A centred square, never enlarged, so the site and the CV can frame it the same way.
export const prepareProfilePhoto = async (file) => {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const crop = Math.min(bitmap.width, bitmap.height);
    const side = Math.min(SIDE, crop);
    const canvas = document.createElement('canvas');
    canvas.width = side;
    canvas.height = side;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, (bitmap.width - crop) / 2, (bitmap.height - crop) / 2, crop, crop, 0, 0, side, side);
    return await encode(canvas, 0.86);
  } finally {
    bitmap.close?.();
  }
};

// Uploads the new picture, points the record at it, and only then deletes the one it replaced.
export const uploadProfilePhoto = async (file, previousPath) => {
  const blob = await prepareProfilePhoto(file);
  const path = `profile/photo-${Date.now()}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`;
  const url = await putFile(path, blob);
  try {
    await updatePersonal({ photoUrl: url, photoPath: path });
  } catch (err) {
    await removeFile(path).catch(() => {});
    throw err;
  }
  if (previousPath && previousPath !== path) await removeFile(previousPath).catch(() => {});
  return { url, path };
};

// The record is cleared first, so the site never points at a missing file.
export const removeProfilePhoto = async (previousPath) => {
  await updatePersonal({ photoUrl: '', photoPath: '' });
  if (previousPath) await removeFile(previousPath).catch(() => {});
};

// Deletes profile pictures that a failed clean-up left behind. Nothing is touched unless the record names its file.
export const sweepProfilePhotos = async () => {
  const personal = (await getDoc(doc(db, 'portfolio', 'personal'))).data() ?? {};
  if (!personal.photoPath) return 0;
  const listing = await listAll(ref(storage, 'profile'));
  let files = 0;
  for (const item of listing.items) {
    if (item.fullPath === personal.photoPath || String(personal.photoUrl ?? '').includes(encodeURIComponent(item.fullPath))) continue;
    const meta = await getMetadata(item).catch(() => null);
    if (meta && Date.now() - new Date(meta.timeCreated).getTime() > HOUR) {
      await removeFile(item.fullPath);
      files += 1;
    }
  }
  return files;
};
