import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { MotionConfig } from 'framer-motion';
import { Check, Lock, Share2, Upload } from 'lucide-react';
import { auth, googleProvider } from './firebase';
import {
  addRemoteAlbumPhoto,
  deleteRemoteAlbumPhoto,
  fetchAlbumMeta,
  fetchRemoteAlbumPhotos,
  saveAlbumMeta,
  updateRemoteAlbumPhoto,
} from './services/albumService';
import {
  clearLocalMetaOverride,
  getHiddenCuratedIds,
  getLocalMetaOverride,
  getLocalPhotos,
  putLocalPhoto,
  removeLocalPhoto,
  setHiddenCuratedIds,
  setLocalMetaOverride,
} from './services/localPhotoStore';
import {
  ADMIN_EMAIL,
  ALBUM_ID,
  AlbumMeta,
  AlbumPhoto,
  CURATED_ALBUM_PHOTOS,
  DEFAULT_ALBUM_META,
  isVideoItem,
  MediaType,
  PhotoAspect,
  SAFE_IMAGE_URL_PATTERN,
} from './types/album';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import { AlbumCoverHero } from './components/AlbumCoverHero';
import { FeaturedHoldingBand } from './components/FeaturedHoldingBand';
import { PhotoGallerySection } from './components/PhotoGallerySection';
import { AlbumLightbox } from './components/AlbumLightbox';
import { OwnerPinModal } from './components/OwnerPinModal';
import {
  AlbumManagerDrawer,
  ManagerTab,
} from './components/AlbumManagerDrawer';

const OWNER_SESSION_KEY = 'nethmi_album_owner_unlocked_v1';

function PhotoAlbumApp() {
  const [meta, setMeta] = useState<AlbumMeta>(DEFAULT_ALBUM_META);
  const [remotePhotos, setRemotePhotos] = useState<AlbumPhoto[]>([]);
  const [localPhotos, setLocalPhotos] = useState<AlbumPhoto[]>([]);
  const [hiddenCuratedIds, setHiddenCuratedIdsState] = useState<string[]>([]);
  const [activeChapter, setActiveChapter] = useState<string>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [lightboxList, setLightboxList] = useState<AlbumPhoto[]>([]);

  // Strict Guest View-Only vs Owner-Only access (passcode protected)
  const [isOwner, setIsOwner] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(OWNER_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [pinModalOpen, setPinModalOpen] = useState(false);

  const [managerOpen, setManagerOpen] = useState(false);
  const [managerTab, setManagerTab] = useState<ManagerTab>('upload');
  const [managerChapter, setManagerChapter] = useState<string>(
    DEFAULT_ALBUM_META.chapters[0],
  );

  const [user, setUser] = useState<User | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase(),
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      const [localOverride, storedLocalPhotos, storedHidden] =
        await Promise.all([
          getLocalMetaOverride(),
          getLocalPhotos(),
          getHiddenCuratedIds(),
        ]);

      if (!active) return;
      if (localOverride) {
        setMeta(localOverride);
      }
      setLocalPhotos(storedLocalPhotos);
      setHiddenCuratedIdsState(storedHidden);

      try {
        const remoteMeta = await fetchAlbumMeta();
        if (active && remoteMeta && !localOverride) {
          setMeta(remoteMeta);
        }
      } catch {
        // Fallback smoothly to default/local cover metadata
      }

      try {
        const fetchedRemote = await fetchRemoteAlbumPhotos();
        if (active) {
          setRemotePhotos(fetchedRemote);
        }
      } catch {
        // Curated & local items remain available offline
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const allPhotos = useMemo(() => {
    const localIds = new Set(localPhotos.map((p) => p.id));
    const hiddenSet = new Set(hiddenCuratedIds);

    const curatedFiltered = CURATED_ALBUM_PHOTOS.filter(
      (p) => !hiddenSet.has(p.id) && !localIds.has(p.id),
    );

    const combined = [...curatedFiltered, ...remotePhotos, ...localPhotos];
    combined.sort((a, b) => a.orderIndex - b.orderIndex);
    return combined;
  }, [localPhotos, remotePhotos, hiddenCuratedIds]);

  const featuredPhotos = useMemo(() => {
    const explicit = allPhotos.filter((p) => p.featured && !isVideoItem(p));
    return explicit.length > 0 ? explicit.slice(0, 2) : allPhotos.slice(0, 2);
  }, [allPhotos]);

  const anchorPortrait = useMemo(
    () =>
      allPhotos.find((p) => p.id === 'curated-bw-hands') ||
      allPhotos.find((p) => p.id === 'curated-triptych-center') ||
      allPhotos[0],
    [allPhotos],
  );

  const displayedPhotos = useMemo(() => {
    if (activeChapter === 'All') return allPhotos;
    return allPhotos.filter((p) => p.chapter === activeChapter);
  }, [allPhotos, activeChapter]);

  const videoCount = useMemo(
    () => allPhotos.filter((p) => isVideoItem(p)).length,
    [allPhotos],
  );

  const handleUnlockOwner = useCallback(() => {
    setIsOwner(true);
    try {
      window.sessionStorage.setItem(OWNER_SESSION_KEY, 'true');
    } catch {
      // ignore storage errors
    }
    setManagerTab('upload');
    setManagerOpen(true);
  }, []);

  const handleLockOwner = useCallback(() => {
    setIsOwner(false);
    setManagerOpen(false);
    try {
      window.sessionStorage.removeItem(OWNER_SESSION_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleShare = useCallback(async () => {
    const shareUrl = window.location.href;
    const shareTitle = `${meta.title} — ${meta.subtitle}`;
    const shareText = `Browse ${meta.title}'s digital photo album (${meta.dateLabel}).`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.setAttribute('readonly', 'true');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2600);
  }, [meta.title, meta.subtitle, meta.dateLabel]);

  const openManager = useCallback(
    (tab: ManagerTab, defaultChapter?: string) => {
      if (!isOwner) {
        setPinModalOpen(true);
        return;
      }
      setManagerTab(tab);
      setManagerChapter(
        defaultChapter && meta.chapters.includes(defaultChapter)
          ? defaultChapter
          : meta.chapters[0],
      );
      setManagerOpen(true);
    },
    [isOwner, meta.chapters],
  );

  const handleOpenPhoto = useCallback(
    (photo: AlbumPhoto) => {
      const list = displayedPhotos.some((p) => p.id === photo.id)
        ? displayedPhotos
        : allPhotos;
      const idx = list.findIndex((p) => p.id === photo.id);
      setLightboxList(list);
      setLightboxIndex(idx >= 0 ? idx : 0);
    },
    [displayedPhotos, allPhotos],
  );

  const handleOpenCoverLightbox = useCallback(() => {
    const coverEntry: AlbumPhoto = {
      id: 'cover-preview',
      albumId: ALBUM_ID,
      title: `${meta.title} — ${meta.subtitle}`,
      caption: meta.description,
      dateLabel: meta.dateLabel,
      chapter: 'Album Cover',
      imageUrl: meta.coverImageUrl,
      mediaType: 'photo',
      aspect: 'portrait',
      featured: true,
      orderIndex: -1,
      source: 'curated',
    };
    const matchIdx = allPhotos.findIndex((p) => p.imageUrl === meta.coverImageUrl);
    if (matchIdx >= 0) {
      setLightboxList(allPhotos);
      setLightboxIndex(matchIdx);
    } else {
      setLightboxList([coverEntry, ...allPhotos]);
      setLightboxIndex(0);
    }
  }, [meta, allPhotos]);

  const handleAddLocalMedia = useCallback(
    async (input: {
      title: string;
      caption: string;
      dateLabel: string;
      chapter: string;
      imageUrl: string;
      mediaType: MediaType;
      aspect: PhotoAspect;
    }) => {
      if (!isOwner) return;
      const maxOrder = allPhotos.reduce(
        (max, p) => Math.max(max, p.orderIndex),
        0,
      );
      const photo: AlbumPhoto = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        albumId: ALBUM_ID,
        title: input.title,
        caption: input.caption,
        dateLabel: input.dateLabel,
        chapter: input.chapter,
        imageUrl: input.imageUrl,
        mediaType: input.mediaType,
        aspect: input.aspect,
        featured: false,
        orderIndex: maxOrder + 1,
        source: 'local',
        createdAt: new Date(),
      };
      await putLocalPhoto(photo);
      setLocalPhotos((prev) => [...prev, photo]);
    },
    [isOwner, allPhotos],
  );

  const handleAddRemoteMedia = useCallback(
    async (input: {
      title: string;
      caption: string;
      dateLabel: string;
      chapter: string;
      imageUrl: string;
      mediaType: MediaType;
      aspect: PhotoAspect;
    }) => {
      if (!isOwner) return;
      const maxOrder = allPhotos.reduce(
        (max, p) => Math.max(max, p.orderIndex),
        0,
      );
      const created = await addRemoteAlbumPhoto({
        ...input,
        featured: false,
        orderIndex: maxOrder + 1,
      });
      setRemotePhotos((prev) => [...prev, created]);
    },
    [isOwner, allPhotos],
  );

  const handleSwapPhotoImage = useCallback(
    async (
      photo: AlbumPhoto,
      newImageUrl: string,
      newAspect: PhotoAspect,
      mediaType: MediaType,
    ) => {
      if (!isOwner) return;
      const updated: AlbumPhoto = {
        ...photo,
        imageUrl: newImageUrl,
        aspect: newAspect,
        mediaType,
        source: 'local',
      };
      await putLocalPhoto(updated);
      setLocalPhotos((prev) => {
        const exists = prev.some((p) => p.id === updated.id);
        return exists
          ? prev.map((p) => (p.id === updated.id ? updated : p))
          : [...prev, updated];
      });
    },
    [isOwner],
  );

  const handleUpdatePhotoDetails = useCallback(
    async (updated: AlbumPhoto) => {
      if (!isOwner) return;
      if (updated.source === 'remote' && isAdmin) {
        await updateRemoteAlbumPhoto(updated);
        setRemotePhotos((prev) =>
          prev.map((p) => (p.id === updated.id ? updated : p)),
        );
        return;
      }

      const localCopy: AlbumPhoto = {
        ...updated,
        source: updated.source === 'remote' ? 'remote' : 'local',
      };
      await putLocalPhoto(localCopy);
      setLocalPhotos((prev) => {
        const exists = prev.some((p) => p.id === localCopy.id);
        return exists
          ? prev.map((p) => (p.id === localCopy.id ? localCopy : p))
          : [...prev, localCopy];
      });
    },
    [isOwner, isAdmin],
  );

  const handleDeletePhoto = useCallback(
    async (photo: AlbumPhoto) => {
      if (!isOwner) return;
      if (photo.source === 'remote' && isAdmin) {
        await deleteRemoteAlbumPhoto(photo.id);
        setRemotePhotos((prev) => prev.filter((p) => p.id !== photo.id));
        return;
      }

      if (photo.source === 'curated') {
        const nextHidden = Array.from(new Set([...hiddenCuratedIds, photo.id]));
        setHiddenCuratedIdsState(nextHidden);
        await setHiddenCuratedIds(nextHidden);
        return;
      }

      await removeLocalPhoto(photo.id);
      setLocalPhotos((prev) => prev.filter((p) => p.id !== photo.id));
    },
    [isOwner, isAdmin, hiddenCuratedIds],
  );

  const handleSaveMeta = useCallback(
    async (nextMeta: AlbumMeta) => {
      if (!isOwner) return;
      setMeta(nextMeta);
      await setLocalMetaOverride(nextMeta);

      if (isAdmin && SAFE_IMAGE_URL_PATTERN.test(nextMeta.coverImageUrl)) {
        try {
          const saved = await saveAlbumMeta(nextMeta);
          setMeta(saved);
          await clearLocalMetaOverride();
        } catch {
          // Local override remains intact smoothly
        }
      }
    },
    [isOwner, isAdmin],
  );

  const handleSetCoverImage = useCallback(
    async (imageUrl: string) => {
      if (!isOwner) return;
      await handleSaveMeta({ ...meta, coverImageUrl: imageUrl });
    },
    [isOwner, meta, handleSaveMeta],
  );

  const handleResetAlbum = useCallback(async () => {
    if (!isOwner) return;
    setHiddenCuratedIdsState([]);
    await setHiddenCuratedIds([]);
    await clearLocalMetaOverride();
    setMeta(DEFAULT_ALBUM_META);
    for (const lp of localPhotos) {
      await removeLocalPhoto(lp.id);
    }
    setLocalPhotos([]);
    setActiveChapter('All');
  }, [isOwner, localPhotos]);

  const handleSignIn = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  const activeChapterCount = meta.chapters.filter((ch) =>
    allPhotos.some((p) => p.chapter === ch),
  ).length;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#f6f5f2] text-[#1e1c1a]">
        <TopBar
          albumTitle={meta.title}
          chapters={meta.chapters}
          onSelectChapter={setActiveChapter}
          onShare={handleShare}
          copiedLink={copiedLink}
        />

        {/* Quiet Owner-Only Bar (completely invisible to regular guests) */}
        {isOwner && (
          <div className="w-full bg-[#1e1c1a] text-[#f6f5f2] border-b border-[#3a3632]">
            <div className="max-w-6xl mx-auto px-5 sm:px-8 h-11 flex items-center justify-between gap-4 text-xs">
              <span className="font-medium text-[#e8dcc5] truncate">
                Owner Mode unlocked — upload and edit controls enabled
              </span>
              <div className="flex items-center gap-4 shrink-0">
                <button
                  type="button"
                  onClick={() => openManager('upload')}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#fcfbf8] hover:text-[#e8c67c] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Open Studio
                </button>
                <button
                  type="button"
                  onClick={handleLockOwner}
                  className="inline-flex items-center gap-1 text-[#dfd9cf] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Lock
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1">
          <AlbumCoverHero
            meta={meta}
            photoCount={allPhotos.length}
            chapterCount={Math.max(1, activeChapterCount)}
            videoCount={videoCount}
            onShare={handleShare}
            copiedLink={copiedLink}
            onOpenCoverLightbox={handleOpenCoverLightbox}
            isOwner={isOwner}
            onOpenCustomize={() => openManager('cover')}
          />

          <FeaturedHoldingBand
            featuredPhotos={featuredPhotos}
            anchorPhoto={anchorPortrait}
            onOpenPhoto={handleOpenPhoto}
          />

          <PhotoGallerySection
            chapters={meta.chapters}
            photos={allPhotos}
            activeChapter={activeChapter}
            onSelectChapter={setActiveChapter}
            onOpenPhoto={handleOpenPhoto}
            isOwner={isOwner}
            onOpenUpload={(chapter) => openManager('upload', chapter)}
            onShare={handleShare}
            copiedLink={copiedLink}
          />
        </main>

        <footer className="bg-[#f6f5f2] border-t border-[#dfd9cf] py-12">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="text-center sm:text-left">
              <p className="font-editorial italic text-2xl text-[#8f5c04]">
                {meta.title}
              </p>
              <p className="text-xs text-[#5c574f] mt-1 tabular-nums">
                {meta.subtitle}
                <span aria-hidden="true" className="mx-1.5 text-[#c68308]">
                  ·
                </span>
                {meta.dateLabel}
                <span aria-hidden="true" className="mx-1.5 text-[#c68308]">
                  ·
                </span>
                {allPhotos.length} {allPhotos.length === 1 ? 'moment' : 'moments'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-[#5c574f]">
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 text-[#1e1c1a] hover:text-[#8f5c04] transition-colors cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#8f5c04]" />
                    Link Copied
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" />
                    Share Album
                  </>
                )}
              </button>

              {isOwner ? (
                <>
                  <button
                    type="button"
                    onClick={() => openManager('upload')}
                    className="inline-flex items-center gap-1.5 hover:text-[#1e1c1a] transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Studio
                  </button>
                  <button
                    type="button"
                    onClick={handleLockOwner}
                    className="inline-flex items-center gap-1 text-[#8f5c04] hover:text-[#1e1c1a] transition-colors cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Lock Owner Mode
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setPinModalOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[#7a7368] hover:text-[#1e1c1a] transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Owner Mode
                </button>
              )}
            </div>
          </div>
        </footer>

        <AlbumLightbox
          photos={lightboxList}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigate={setLightboxIndex}
          onShare={handleShare}
          copiedLink={copiedLink}
          isOwner={isOwner}
          onSetCover={(photo) => void handleSetCoverImage(photo.imageUrl)}
          currentCoverUrl={meta.coverImageUrl}
        />

        <OwnerPinModal
          open={pinModalOpen}
          onClose={() => setPinModalOpen(false)}
          onUnlock={handleUnlockOwner}
        />

        {isOwner && (
          <AlbumManagerDrawer
            open={managerOpen}
            initialTab={managerTab}
            initialChapter={managerChapter}
            onClose={() => setManagerOpen(false)}
            onLockOwner={handleLockOwner}
            meta={meta}
            photos={allPhotos}
            user={user}
            isAdmin={isAdmin}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onAddLocalMedia={handleAddLocalMedia}
            onAddRemoteMedia={handleAddRemoteMedia}
            onSwapPhotoImage={handleSwapPhotoImage}
            onDeletePhoto={handleDeletePhoto}
            onUpdatePhotoDetails={handleUpdatePhotoDetails}
            onSetCoverImage={handleSetCoverImage}
            onSaveMeta={handleSaveMeta}
            onResetAlbum={handleResetAlbum}
          />
        )}
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PhotoAlbumApp />
    </ErrorBoundary>
  );
}
