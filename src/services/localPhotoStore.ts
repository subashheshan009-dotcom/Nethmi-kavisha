import { AlbumMeta, AlbumPhoto, PhotoAspect } from '../types/album';

const DB_NAME = 'nethmi_memory_album_v1';
const DB_VERSION = 1;
const STORE_PHOTOS = 'local_photos';
const STORE_OVERRIDES = 'meta_overrides';

function openAlbumDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PHOTOS)) {
        db.createObjectStore(STORE_PHOTOS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_OVERRIDES)) {
        db.createObjectStore(STORE_OVERRIDES, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getLocalPhotos(): Promise<AlbumPhoto[]> {
  try {
    const db = await openAlbumDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PHOTOS, 'readonly');
      const store = tx.objectStore(STORE_PHOTOS);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result as AlbumPhoto[]) || [];
        list.sort((a, b) => a.orderIndex - b.orderIndex);
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function putLocalPhoto(photo: AlbumPhoto): Promise<void> {
  const db = await openAlbumDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PHOTOS, 'readwrite');
    tx.objectStore(STORE_PHOTOS).put(photo);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function removeLocalPhoto(id: string): Promise<void> {
  const db = await openAlbumDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PHOTOS, 'readwrite');
    tx.objectStore(STORE_PHOTOS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getLocalMetaOverride(): Promise<AlbumMeta | null> {
  try {
    const db = await openAlbumDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_OVERRIDES, 'readonly');
      const req = tx.objectStore(STORE_OVERRIDES).get('album_meta');
      req.onsuccess = () => {
        const row = req.result as { key: string; value: AlbumMeta } | undefined;
        resolve(row ? row.value : null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function setLocalMetaOverride(meta: AlbumMeta): Promise<void> {
  const db = await openAlbumDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_OVERRIDES, 'readwrite');
    tx.objectStore(STORE_OVERRIDES).put({ key: 'album_meta', value: meta });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearLocalMetaOverride(): Promise<void> {
  try {
    const db = await openAlbumDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_OVERRIDES, 'readwrite');
      tx.objectStore(STORE_OVERRIDES).delete('album_meta');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage cleanup errors
  }
}

export async function getHiddenCuratedIds(): Promise<string[]> {
  try {
    const db = await openAlbumDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_OVERRIDES, 'readonly');
      const req = tx.objectStore(STORE_OVERRIDES).get('hidden_curated');
      req.onsuccess = () => {
        const row = req.result as { key: string; value: string[] } | undefined;
        resolve(row?.value ?? []);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function setHiddenCuratedIds(ids: string[]): Promise<void> {
  const db = await openAlbumDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_OVERRIDES, 'readwrite');
    tx.objectStore(STORE_OVERRIDES).put({ key: 'hidden_curated', value: ids });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function inferAspectRatio(width: number, height: number): PhotoAspect {
  if (!width || !height) return 'portrait';
  const ratio = width / height;
  if (ratio > 1.18) return 'landscape';
  if (ratio < 0.68) return 'tall';
  if (ratio >= 0.88 && ratio <= 1.12) return 'square';
  return 'portrait';
}

export async function compressImageFile(
  file: File,
  maxEdge = 1500,
  quality = 0.84,
): Promise<{ dataUrl: string; aspect: PhotoAspect }> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode selected image.'));
    el.src = rawUrl;
  });

  const { naturalWidth, naturalHeight } = img;
  const aspect = inferAspectRatio(naturalWidth, naturalHeight);
  const scale = Math.min(1, maxEdge / Math.max(naturalWidth, naturalHeight));
  const targetW = Math.max(1, Math.round(naturalWidth * scale));
  const targetH = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { dataUrl: rawUrl, aspect };
  }
  ctx.drawImage(img, 0, 0, targetW, targetH);
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  return { dataUrl, aspect };
}

export async function readVideoFile(
  file: File,
): Promise<{ dataUrl: string; aspect: PhotoAspect }> {
  const maxBytes = 15 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('Video files added locally must be 15 MB or smaller. Use an HTTPS video link for larger clips.');
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  return { dataUrl, aspect: 'landscape' };
}
