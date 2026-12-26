import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  ALBUM_ID,
  ALBUM_LIMITS,
  AlbumMeta,
  AlbumPhoto,
  DEFAULT_ALBUM_META,
  DEFAULT_CHAPTERS,
  PhotoAspect,
  SAFE_IMAGE_URL_PATTERN,
} from '../types/album';

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function clamp(text: string, max: number): string {
  return text.trim().slice(0, max);
}

function sanitizeChapters(chapters: string[]): string[] {
  const cleaned = chapters
    .map((c) => clamp(c, ALBUM_LIMITS.chapterNameMax))
    .filter((c) => c.length > 0)
    .slice(0, ALBUM_LIMITS.chaptersMax);
  return cleaned.length > 0 ? Array.from(new Set(cleaned)) : DEFAULT_CHAPTERS;
}

export async function fetchAlbumMeta(): Promise<AlbumMeta | null> {
  const path = `albums/${ALBUM_ID}`;
  try {
    const snap = await getDoc(doc(db, 'albums', ALBUM_ID));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      title:
        typeof data.title === 'string' ? data.title : DEFAULT_ALBUM_META.title,
      subtitle:
        typeof data.subtitle === 'string'
          ? data.subtitle
          : DEFAULT_ALBUM_META.subtitle,
      dateLabel:
        typeof data.dateLabel === 'string'
          ? data.dateLabel
          : DEFAULT_ALBUM_META.dateLabel,
      description:
        typeof data.description === 'string'
          ? data.description
          : DEFAULT_ALBUM_META.description,
      coverImageUrl:
        typeof data.coverImageUrl === 'string' &&
        SAFE_IMAGE_URL_PATTERN.test(data.coverImageUrl)
          ? data.coverImageUrl
          : DEFAULT_ALBUM_META.coverImageUrl,
      chapters: Array.isArray(data.chapters)
        ? sanitizeChapters(
            data.chapters.filter((c): c is string => typeof c === 'string'),
          )
        : DEFAULT_CHAPTERS,
      updatedByUid:
        typeof data.updatedByUid === 'string' ? data.updatedByUid : undefined,
      updatedAt: toDate(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveAlbumMeta(meta: AlbumMeta): Promise<AlbumMeta> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in as the host to save changes live.');
  }

  const trimmedCover = meta.coverImageUrl.trim();
  const coverImageUrl = SAFE_IMAGE_URL_PATTERN.test(trimmedCover)
    ? trimmedCover.slice(0, ALBUM_LIMITS.coverImageUrlMax)
    : DEFAULT_ALBUM_META.coverImageUrl;

  const payload = {
    title: clamp(meta.title, ALBUM_LIMITS.title.max) || DEFAULT_ALBUM_META.title,
    subtitle:
      clamp(meta.subtitle, ALBUM_LIMITS.subtitle.max) ||
      DEFAULT_ALBUM_META.subtitle,
    dateLabel:
      clamp(meta.dateLabel, ALBUM_LIMITS.dateLabel.max) ||
      DEFAULT_ALBUM_META.dateLabel,
    description:
      clamp(meta.description, ALBUM_LIMITS.description.max) ||
      DEFAULT_ALBUM_META.description,
    coverImageUrl,
    chapters: sanitizeChapters(meta.chapters),
    updatedByUid: user.uid,
    updatedAt: serverTimestamp(),
  };

  const path = `albums/${ALBUM_ID}`;
  try {
    await setDoc(doc(db, 'albums', ALBUM_ID), payload);
    return {
      ...payload,
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchRemoteAlbumPhotos(): Promise<AlbumPhoto[]> {
  const path = 'albumPhotos';
  try {
    const q = query(
      collection(db, path),
      where('albumId', '==', ALBUM_ID),
      limit(60),
    );
    const snapshot = await getDocs(q);
    const rows: AlbumPhoto[] = snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      const aspectRaw = data.aspect;
      const aspect: PhotoAspect =
        aspectRaw === 'landscape' ||
        aspectRaw === 'square' ||
        aspectRaw === 'tall'
          ? aspectRaw
          : 'portrait';

      return {
        id: docSnap.id,
        albumId: ALBUM_ID,
        title: typeof data.title === 'string' ? data.title : 'Untitled Moment',
        caption: typeof data.caption === 'string' ? data.caption : '',
        dateLabel: typeof data.dateLabel === 'string' ? data.dateLabel : '',
        chapter:
          typeof data.chapter === 'string' ? data.chapter : DEFAULT_CHAPTERS[0],
        imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
        mediaType: data.mediaType === 'video' ? 'video' : 'photo',
        aspect,
        featured: Boolean(data.featured),
        orderIndex:
          typeof data.orderIndex === 'number' && Number.isFinite(data.orderIndex)
            ? data.orderIndex
            : 100,
        source: 'remote',
        createdAt: toDate(data.createdAt),
      };
    });

    rows.sort((a, b) => a.orderIndex - b.orderIndex);
    return rows.filter((p) => SAFE_IMAGE_URL_PATTERN.test(p.imageUrl));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addRemoteAlbumPhoto(input: {
  title: string;
  caption: string;
  dateLabel: string;
  chapter: string;
  imageUrl: string;
  mediaType?: 'photo' | 'video';
  aspect: PhotoAspect;
  featured: boolean;
  orderIndex: number;
}): Promise<AlbumPhoto> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in as the host to save hosted media URLs live.');
  }

  const cleanUrl = clamp(input.imageUrl, ALBUM_LIMITS.photoUrlMax);
  if (!SAFE_IMAGE_URL_PATTERN.test(cleanUrl)) {
    throw new Error('Media URL must begin with https:// or /assets/.');
  }

  const mediaType: 'photo' | 'video' =
    input.mediaType === 'video' ? 'video' : 'photo';

  const payload = {
    albumId: ALBUM_ID,
    title: clamp(input.title, ALBUM_LIMITS.photoTitleMax) || 'Album Moment',
    caption: clamp(input.caption, ALBUM_LIMITS.photoCaptionMax),
    dateLabel: clamp(input.dateLabel, ALBUM_LIMITS.photoDateMax),
    chapter:
      clamp(input.chapter, ALBUM_LIMITS.chapterNameMax) || DEFAULT_CHAPTERS[0],
    imageUrl: cleanUrl,
    mediaType,
    aspect: input.aspect,
    featured: Boolean(input.featured),
    orderIndex: Math.min(
      ALBUM_LIMITS.orderIndexMax,
      Math.max(0, Math.round(input.orderIndex)),
    ),
    createdByUid: user.uid,
    createdAt: serverTimestamp(),
  };

  const path = 'albumPhotos';
  try {
    const ref = await addDoc(collection(db, path), payload);
    return {
      id: ref.id,
      ...payload,
      source: 'remote',
      createdAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRemoteAlbumPhoto(
  photo: AlbumPhoto,
): Promise<void> {
  const path = `albumPhotos/${photo.id}`;
  try {
    await updateDoc(doc(db, 'albumPhotos', photo.id), {
      title: clamp(photo.title, ALBUM_LIMITS.photoTitleMax) || 'Album Moment',
      caption: clamp(photo.caption, ALBUM_LIMITS.photoCaptionMax),
      dateLabel: clamp(photo.dateLabel, ALBUM_LIMITS.photoDateMax),
      chapter:
        clamp(photo.chapter, ALBUM_LIMITS.chapterNameMax) || DEFAULT_CHAPTERS[0],
      imageUrl: clamp(photo.imageUrl, ALBUM_LIMITS.photoUrlMax),
      mediaType: photo.mediaType === 'video' ? 'video' : 'photo',
      aspect: photo.aspect,
      featured: Boolean(photo.featured),
      orderIndex: Math.min(
        ALBUM_LIMITS.orderIndexMax,
        Math.max(0, Math.round(photo.orderIndex)),
      ),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRemoteAlbumPhoto(photoId: string): Promise<void> {
  const path = `albumPhotos/${photoId}`;
  try {
    await deleteDoc(doc(db, 'albumPhotos', photoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
