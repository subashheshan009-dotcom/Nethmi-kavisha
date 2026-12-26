import { ChangeEvent, DragEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  ALBUM_LIMITS,
  AlbumMeta,
  AlbumPhoto,
  DEFAULT_ALBUM_META,
  isVideoItem,
  MediaType,
  PhotoAspect,
  SAFE_IMAGE_URL_PATTERN,
} from '../types/album';
import { compressImageFile, readVideoFile } from '../services/localPhotoStore';

export type ManagerTab = 'upload' | 'manage' | 'cover';

interface AlbumManagerDrawerProps {
  open: boolean;
  initialTab: ManagerTab;
  initialChapter: string;
  onClose: () => void;
  onLockOwner: () => void;
  meta: AlbumMeta;
  photos: AlbumPhoto[];
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onAddLocalMedia: (item: {
    title: string;
    caption: string;
    dateLabel: string;
    chapter: string;
    imageUrl: string;
    mediaType: MediaType;
    aspect: PhotoAspect;
  }) => Promise<void>;
  onAddRemoteMedia: (item: {
    title: string;
    caption: string;
    dateLabel: string;
    chapter: string;
    imageUrl: string;
    mediaType: MediaType;
    aspect: PhotoAspect;
  }) => Promise<void>;
  onSwapPhotoImage: (
    photo: AlbumPhoto,
    newImageUrl: string,
    newAspect: PhotoAspect,
    mediaType: MediaType,
  ) => Promise<void>;
  onDeletePhoto: (photo: AlbumPhoto) => Promise<void>;
  onUpdatePhotoDetails: (photo: AlbumPhoto) => Promise<void>;
  onSetCoverImage: (imageUrl: string) => Promise<void>;
  onSaveMeta: (meta: AlbumMeta) => Promise<void>;
  onResetAlbum: () => Promise<void>;
}

export function AlbumManagerDrawer({
  open,
  initialTab,
  initialChapter,
  onClose,
  onLockOwner,
  meta,
  photos,
  user,
  isAdmin,
  onSignIn,
  onSignOut,
  onAddLocalMedia,
  onAddRemoteMedia,
  onSwapPhotoImage,
  onDeletePhoto,
  onUpdatePhotoDetails,
  onSetCoverImage,
  onSaveMeta,
  onResetAlbum,
}: AlbumManagerDrawerProps) {
  const [tab, setTab] = useState<ManagerTab>(initialTab);
  const [chapter, setChapter] = useState<string>(initialChapter);
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoDate, setPhotoDate] = useState(meta.dateLabel);
  const [remoteUrl, setRemoteUrl] = useState('');
  const [remoteMediaType, setRemoteMediaType] = useState<MediaType>('photo');
  const [remoteAspect, setRemoteAspect] = useState<PhotoAspect>('portrait');
  const [isDragging, setIsDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [swapTarget, setSwapTarget] = useState<AlbumPhoto | null>(null);

  const [draftMeta, setDraftMeta] = useState<AlbumMeta>(meta);
  const [newChapterInput, setNewChapterInput] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const swapInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setChapter(
        meta.chapters.includes(initialChapter)
          ? initialChapter
          : meta.chapters[0],
      );
      setPhotoDate(meta.dateLabel);
      setDraftMeta(meta);
      setStatus(null);
      setError(null);
    }
  }, [open, initialTab, initialChapter, meta]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function processUploadedFiles(files: FileList | File[]) {
    const mediaFiles = Array.from(files).filter(
      (f) => f.type.startsWith('image/') || f.type.startsWith('video/'),
    );
    if (mediaFiles.length === 0) {
      setError('Please select image (JPG, PNG, WebP) or video (MP4, WebM) files.');
      return;
    }

    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      for (const file of mediaFiles) {
        const isVid = file.type.startsWith('video/');
        const processed = isVid
          ? await readVideoFile(file)
          : await compressImageFile(file);

        const derivedName =
          photoTitle.trim() && mediaFiles.length === 1
            ? photoTitle.trim()
            : file.name
                .replace(/\.[^/.]+$/, '')
                .replace(/[-_]+/g, ' ')
                .trim() || (isVid ? 'Album Video' : 'New Memory');

        await onAddLocalMedia({
          title: derivedName.slice(0, ALBUM_LIMITS.photoTitleMax),
          caption: photoCaption.trim().slice(0, ALBUM_LIMITS.photoCaptionMax),
          dateLabel:
            photoDate.trim().slice(0, ALBUM_LIMITS.photoDateMax) ||
            meta.dateLabel,
          chapter,
          imageUrl: processed.dataUrl,
          mediaType: isVid ? 'video' : 'photo',
          aspect: processed.aspect,
        });
      }
      setPhotoTitle('');
      setPhotoCaption('');
      setStatus(
        mediaFiles.length === 1
          ? `Added 1 item to ${chapter} (saved on this device).`
          : `Added ${mediaFiles.length} items to ${chapter} (saved on this device).`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not process one of the selected files.',
      );
    } finally {
      setBusy(false);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      void processUploadedFiles(e.dataTransfer.files);
    }
  }

  async function handleRemoteUrlSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus(null);
    const trimmed = remoteUrl.trim();
    if (!SAFE_IMAGE_URL_PATTERN.test(trimmed)) {
      setError('Please provide an HTTPS URL starting with https://');
      return;
    }

    setBusy(true);
    try {
      if (isAdmin) {
        await onAddRemoteMedia({
          title:
            photoTitle.trim() ||
            (remoteMediaType === 'video' ? 'Album Video' : 'Album Moment'),
          caption: photoCaption.trim(),
          dateLabel: photoDate.trim() || meta.dateLabel,
          chapter,
          imageUrl: trimmed,
          mediaType: remoteMediaType,
          aspect: remoteMediaType === 'video' ? 'landscape' : remoteAspect,
        });
        setStatus(`Saved ${remoteMediaType} URL to ${chapter} live for all guests.`);
      } else {
        await onAddLocalMedia({
          title:
            photoTitle.trim() ||
            (remoteMediaType === 'video' ? 'Album Video' : 'Album Moment'),
          caption: photoCaption.trim(),
          dateLabel: photoDate.trim() || meta.dateLabel,
          chapter,
          imageUrl: trimmed,
          mediaType: remoteMediaType,
          aspect: remoteMediaType === 'video' ? 'landscape' : remoteAspect,
        });
        setStatus(
          `Added ${remoteMediaType} URL to ${chapter} on this device. Sign in as host to sync live across devices.`,
        );
      }
      setRemoteUrl('');
      setPhotoTitle('');
      setPhotoCaption('');
    } catch {
      setError('Could not add that URL. Please verify the link and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSwapFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !swapTarget) return;

    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const isVid = file.type.startsWith('video/');
      const processed = isVid
        ? await readVideoFile(file)
        : await compressImageFile(file);
      await onSwapPhotoImage(
        swapTarget,
        processed.dataUrl,
        processed.aspect,
        isVid ? 'video' : 'photo',
      );
      setStatus(`Replaced media for "${swapTarget.title}".`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not replace that media item.',
      );
    } finally {
      setSwapTarget(null);
      setBusy(false);
    }
  }

  async function handleCoverFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBusy(true);
    setError(null);
    try {
      const { dataUrl } = await compressImageFile(file, 1400, 0.85);
      setDraftMeta((prev) => ({ ...prev, coverImageUrl: dataUrl }));
      setStatus('New cover image loaded — click Save Cover Changes below.');
    } catch {
      setError('Could not decode the cover image file.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCoverSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setStatus(null);

    setBusy(true);
    try {
      await onSaveMeta({
        ...draftMeta,
        title: draftMeta.title.trim() || DEFAULT_ALBUM_META.title,
        subtitle: draftMeta.subtitle.trim() || DEFAULT_ALBUM_META.subtitle,
        dateLabel: draftMeta.dateLabel.trim() || DEFAULT_ALBUM_META.dateLabel,
        description:
          draftMeta.description.trim() || DEFAULT_ALBUM_META.description,
      });
      setStatus(
        isAdmin && SAFE_IMAGE_URL_PATTERN.test(draftMeta.coverImageUrl)
          ? 'Album cover saved live for everyone opening the shared link.'
          : 'Album cover saved on this device.',
      );
    } catch {
      setError('Could not save album cover details right now.');
    } finally {
      setBusy(false);
    }
  }

  function addChapter() {
    const name = newChapterInput.trim().slice(0, ALBUM_LIMITS.chapterNameMax);
    if (!name || draftMeta.chapters.includes(name)) return;
    if (draftMeta.chapters.length >= ALBUM_LIMITS.chaptersMax) return;
    setDraftMeta((prev) => ({ ...prev, chapters: [...prev.chapters, name] }));
    setNewChapterInput('');
  }

  function removeChapter(name: string) {
    if (draftMeta.chapters.length <= 1) return;
    setDraftMeta((prev) => ({
      ...prev,
      chapters: prev.chapters.filter((c) => c !== name),
    }));
  }

  async function handleAuth() {
    setAuthBusy(true);
    setError(null);
    try {
      await onSignIn();
    } catch {
      setError('Google sign-in was cancelled or could not complete.');
    } finally {
      setAuthBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Owner album studio"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex justify-end bg-[#1e1c1a]/48 backdrop-blur-[2px]"
    >
      <input
        ref={swapInputRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={handleSwapFileChange}
      />
      <input
        ref={coverInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleCoverFileChange}
      />

      <div className="relative w-full max-w-xl h-full bg-[#fcfbf8] border-l border-[#dfd9cf] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#dfd9cf] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="font-editorial text-2xl font-medium text-[#1e1c1a] leading-tight">
              Owner Album Studio
            </h2>
            <p className="text-xs text-[#5c574f] mt-0.5">
              Upload photos & videos, swap frames, or customize the cover.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onLockOwner();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#d6cec0] text-[#1e1c1a] hover:border-[#8f5c04] hover:text-[#8f5c04] cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              Lock
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close album studio"
              className="w-10 h-10 inline-flex items-center justify-center text-[#1e1c1a] hover:text-[#8f5c04] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs & Cloud Sync Auth */}
        <div className="px-6 py-3 bg-[#f6f5f2] border-b border-[#dfd9cf] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-[#ece7de]">
            {(
              [
                ['upload', 'Add Media'],
                ['manage', `Items (${photos.length})`],
                ['cover', 'Cover'],
              ] as [ManagerTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setTab(key);
                  setStatus(null);
                  setError(null);
                }}
                className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  tab === key
                    ? 'bg-[#fcfbf8] text-[#1e1c1a]'
                    : 'text-[#5c574f] hover:text-[#1e1c1a]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {user ? (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#5c574f] truncate max-w-[120px]">
                {isAdmin ? 'Cloud synced' : 'Signed in'}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1 text-[#1e1c1a] font-medium hover:text-[#8f5c04] cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAuth}
              disabled={authBusy}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8f5c04] hover:text-[#1e1c1a] cursor-pointer whitespace-nowrap"
            >
              {authBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LogIn className="w-3.5 h-3.5" />
              )}
              Cloud Sync Login
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {error && (
            <p className="mb-5 text-xs font-medium text-[#8a2d1b] bg-[#faece9] border border-[#e3b9b0] px-3.5 py-2.5">
              {error}
            </p>
          )}
          {status && (
            <p className="mb-5 text-xs text-[#1e1c1a] bg-[#f5ebd6] border border-[#dcc38f] px-3.5 py-2.5 flex items-start gap-2">
              <Check className="w-4 h-4 text-[#8f5c04] shrink-0 mt-0.5" />
              <span>{status}</span>
            </p>
          )}

          {tab === 'upload' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#1e1c1a] mb-1.5">
                    Chapter
                  </label>
                  <select
                    value={chapter}
                    onChange={(e) => setChapter(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#f6f5f2] border border-[#d6cec0] text-[#1e1c1a] focus:outline-none focus:border-[#8f5c04]"
                  >
                    {meta.chapters.map((ch) => (
                      <option key={ch} value={ch}>
                        {ch}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#1e1c1a] mb-1.5">
                    Date Label
                  </label>
                  <input
                    type="text"
                    maxLength={ALBUM_LIMITS.photoDateMax}
                    value={photoDate}
                    onChange={(e) => setPhotoDate(e.target.value)}
                    placeholder="17 March 2027"
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#f6f5f2] border border-[#d6cec0] text-[#1e1c1a] focus:outline-none focus:border-[#8f5c04]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#1e1c1a] mb-1.5">
                    Title (optional)
                  </label>
                  <input
                    type="text"
                    maxLength={ALBUM_LIMITS.photoTitleMax}
                    value={photoTitle}
                    onChange={(e) => setPhotoTitle(e.target.value)}
                    placeholder="e.g. Evening Toast"
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#f6f5f2] border border-[#d6cec0] text-[#1e1c1a] focus:outline-none focus:border-[#8f5c04]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#1e1c1a] mb-1.5">
                    Caption / Note (optional)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={ALBUM_LIMITS.photoCaptionMax}
                    value={photoCaption}
                    onChange={(e) => setPhotoCaption(e.target.value)}
                    placeholder="Add a short memory note..."
                    className="w-full px-3 py-2 text-sm bg-[#f6f5f2] border border-[#d6cec0] text-[#1e1c1a] focus:outline-none focus:border-[#8f5c04]"
                  />
                </div>
              </div>

              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`border border-dashed px-6 py-10 text-center transition-colors ${
                  isDragging
                    ? 'border-[#8f5c04] bg-[#f5ebd6]/50'
                    : 'border-[#cbc3b4] bg-[#f6f5f2]'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      void processUploadedFiles(e.target.files);
                    }
                    e.target.value = '';
                  }}
                />
                <Upload className="w-6 h-6 text-[#8f5c04] mx-auto mb-3" />
                <p className="font-editorial text-2xl text-[#1e1c1a] mb-1">
                  Drop photos or short videos
                </p>
                <p className="text-xs text-[#5c574f] mb-5 max-w-[40ch] mx-auto leading-relaxed">
                  Select JPG, PNG, WebP images (compressed automatically) or MP4/WebM clips up to 15 MB.
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 min-h-[42px] px-6 py-2 text-xs font-semibold bg-[#1e1c1a] text-[#fcfbf8] hover:bg-[#8f5c04] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Choose Files
                </button>
              </div>

              {/* Hosted Photo / Video URL */}
              <form
                onSubmit={handleRemoteUrlSubmit}
                className="pt-5 border-t border-[#dfd9cf] space-y-3"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#1e1c1a]">
                  Or Add By Hosted HTTPS URL
                </p>
                <div className="flex items-center gap-1 p-1 bg-[#ece7de] w-fit">
                  {(['photo', 'video'] as MediaType[]).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setRemoteMediaType(type)}
                      className={`px-3 py-1 text-xs font-medium capitalize cursor-pointer ${
                        remoteMediaType === type
                          ? 'bg-[#fcfbf8] text-[#1e1c1a]'
                          : 'text-[#5c574f] hover:text-[#1e1c1a]'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    maxLength={ALBUM_LIMITS.photoUrlMax}
                    value={remoteUrl}
                    onChange={(e) => setRemoteUrl(e.target.value)}
                    placeholder={
                      remoteMediaType === 'video'
                        ? 'https://example.com/clip.mp4'
                        : 'https://example.com/photo.jpg'
                    }
                    className="flex-1 min-h-[42px] px-3 py-2 text-sm bg-[#f6f5f2] border border-[#d6cec0] text-[#1e1c1a] focus:outline-none focus:border-[#8f5c04]"
                  />
                  {remoteMediaType === 'photo' && (
                    <select
                      value={remoteAspect}
                      onChange={(e) =>
                        setRemoteAspect(e.target.value as PhotoAspect)
                      }
                      className="sm:w-32 min-h-[42px] px-2.5 py-2 text-xs bg-[#f6f5f2] border border-[#d6cec0] text-[#1e1c1a]"
                    >
                      <option value="portrait">Portrait</option>
                      <option value="tall">Tall</option>
                      <option value="landscape">Landscape</option>
                      <option value="square">Square</option>
                    </select>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={busy || !remoteUrl.trim()}
                  className="inline-flex items-center gap-2 min-h-[40px] px-5 py-2 text-xs font-semibold border border-[#d6cec0] bg-[#fcfbf8] text-[#1e1c1a] hover:border-[#8f5c04] hover:text-[#8f5c04] disabled:opacity-45 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isAdmin ? 'Add & Sync URL' : 'Add URL Locally'}
                </button>
              </form>
            </div>
          )}

          {tab === 'manage' && (
            <div className="space-y-4">
              {photos.length === 0 ? (
                <p className="py-10 text-sm text-[#5c574f] text-center">
                  No media items in the album yet.
                </p>
              ) : (
                <ul className="divide-y divide-[#dfd9cf]">
                  {photos.map((photo) => {
                    const video = isVideoItem(photo);
                    const isCover = !video && photo.imageUrl === meta.coverImageUrl;
                    return (
                      <li key={photo.id} className="py-4 flex items-start gap-4">
                        <div className="w-16 h-20 shrink-0 bg-[#ece7de] border border-[#dfd9cf] overflow-hidden flex items-center justify-center">
                          {video ? (
                            <div className="w-full h-full bg-[#1e1c1a] text-[#fcfbf8] flex items-center justify-center">
                              <Play className="w-5 h-5 fill-current" />
                            </div>
                          ) : (
                            <img
                              src={photo.imageUrl}
                              alt={photo.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover object-top block"
                            />
                          )}
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <input
                            type="text"
                            value={photo.title}
                            maxLength={ALBUM_LIMITS.photoTitleMax}
                            onChange={(e) =>
                              void onUpdatePhotoDetails({
                                ...photo,
                                title: e.target.value,
                              })
                            }
                            aria-label="Edit item title"
                            className="w-full px-2 py-1 text-sm font-semibold text-[#1e1c1a] bg-transparent border-b border-transparent hover:border-[#dfd9cf] focus:border-[#8f5c04] focus:outline-none"
                          />

                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <select
                              value={photo.chapter}
                              onChange={(e) =>
                                void onUpdatePhotoDetails({
                                  ...photo,
                                  chapter: e.target.value,
                                })
                              }
                              aria-label="Move item to chapter"
                              className="px-2 py-1 text-xs bg-[#f6f5f2] border border-[#d6cec0] text-[#1e1c1a]"
                            >
                              {meta.chapters.map((ch) => (
                                <option key={ch} value={ch}>
                                  {ch}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              onClick={() => {
                                setSwapTarget(photo);
                                swapInputRef.current?.click();
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs text-[#1e1c1a] border border-[#d6cec0] bg-[#fcfbf8] hover:border-[#8f5c04] hover:text-[#8f5c04] cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              Swap
                            </button>

                            {!video && (
                              <button
                                type="button"
                                onClick={() => void onSetCoverImage(photo.imageUrl)}
                                disabled={isCover}
                                className={`inline-flex items-center gap-1 px-2 py-1 text-xs border ${
                                  isCover
                                    ? 'border-[#c68308] text-[#8f5c04] bg-[#f5ebd6]/60 cursor-default'
                                    : 'border-[#d6cec0] text-[#1e1c1a] hover:border-[#8f5c04] hover:text-[#8f5c04] cursor-pointer'
                                }`}
                              >
                                <Star className="w-3 h-3" />
                                {isCover ? 'Cover' : 'Set Cover'}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => void onDeletePhoto(photo)}
                              aria-label={`Remove ${photo.title}`}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs text-[#8a2d1b] hover:underline cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              Remove
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="pt-4 border-t border-[#dfd9cf] flex justify-end">
                <button
                  type="button"
                  onClick={() => void onResetAlbum()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5c574f] hover:text-[#1e1c1a] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restore Default Album
                </button>
              </div>
            </div>
          )}

          {tab === 'cover' && (
            <form onSubmit={handleCoverSave} className="space-y-5">
              {!isAdmin && (
                <p className="text-xs text-[#5c574f] bg-[#f6f5f2] border border-[#dfd9cf] px-4 py-3 leading-relaxed">
                  Cover updates save on this device. Sign in via Cloud Sync Login ({ADMIN_EMAIL}) to publish changes live for all guests.
                </p>
              )}

              <div className="flex items-center gap-4 pb-4 border-b border-[#dfd9cf]">
                <div className="w-20 h-24 bg-[#f5f5f5] border border-[#dfd9cf] overflow-hidden shrink-0">
                  <img
                    src={draftMeta.coverImageUrl}
                    alt="Album cover preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain block"
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#1e1c1a]">
                    Cover Portrait
                  </p>
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-[#d6cec0] bg-[#f6f5f2] text-[#1e1c1a] hover:border-[#8f5c04] hover:text-[#8f5c04] cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Upload New Cover
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#1e1c1a] mb-1.5">
                  Album Title
                </label>
                <input
                  type="text"
                  maxLength={ALBUM_LIMITS.title.max}
                  value={draftMeta.title}
                  onChange={(e) =>
                    setDraftMeta((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#f6f5f2] border border-[#d6cec0] text-[#1e1c1a] focus:outline-none focus:border-[#8f5c04]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#1e1c1a] mb-1.5">
                    Subtitle
                  </label>
                  <input
                    type="text"
                    maxLength={ALBUM_LIMITS.subtitle.max}
                    value={draftMeta.subtitle}
                    onChange={(e) =>
                      setDraftMeta((prev) => ({
                        ...prev,
                        subtitle: e.target.value,
                      }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#f6f5f2] border border-[#d6cec0] text-[#1e1c1a] focus:outline-none focus:border-[#8f5c04]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#1e1c1a] mb-1.5">
                    Date
                  </label>
                  <input
                    type="text"
                    maxLength={ALBUM_LIMITS.dateLabel.max}
                    value={draftMeta.dateLabel}
                    onChange={(e) =>
                      setDraftMeta((prev) => ({
                        ...prev,
                        dateLabel: e.target.value,
                      }))
                    }
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#f6f5f2] border border-[#d6cec0] text-[#1e1c1a] focus:outline-none focus:border-[#8f5c04]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#1e1c1a] mb-1.5">
                  Introductory Note
                </label>
                <textarea
                  rows={3}
                  maxLength={ALBUM_LIMITS.description.max}
                  value={draftMeta.description}
                  onChange={(e) =>
                    setDraftMeta((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 text-sm bg-[#f6f5f2] border border-[#d6cec0] text-[#1e1c1a] leading-relaxed focus:outline-none focus:border-[#8f5c04]"
                />
              </div>

              <div className="pt-2 border-t border-[#dfd9cf]">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#1e1c1a] mb-3">
                  Chapters ({draftMeta.chapters.length}/{ALBUM_LIMITS.chaptersMax})
                </p>
                <div className="space-y-2 mb-3">
                  {draftMeta.chapters.map((ch) => (
                    <div
                      key={ch}
                      className="flex items-center justify-between px-3 py-2 bg-[#f6f5f2] border border-[#dfd9cf] text-sm text-[#1e1c1a]"
                    >
                      <span>{ch}</span>
                      {draftMeta.chapters.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeChapter(ch)}
                          aria-label={`Remove chapter ${ch}`}
                          className="text-[#5c574f] hover:text-[#8a2d1b] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {draftMeta.chapters.length < ALBUM_LIMITS.chaptersMax && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={ALBUM_LIMITS.chapterNameMax}
                      value={newChapterInput}
                      onChange={(e) => setNewChapterInput(e.target.value)}
                      placeholder="New chapter name..."
                      className="flex-1 min-h-[40px] px-3 py-1.5 text-sm bg-[#f6f5f2] border border-[#d6cec0] text-[#1e1c1a] focus:outline-none focus:border-[#8f5c04]"
                    />
                    <button
                      type="button"
                      onClick={addChapter}
                      className="px-4 py-2 text-xs font-semibold border border-[#d6cec0] bg-[#fcfbf8] text-[#1e1c1a] hover:border-[#8f5c04] cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#dfd9cf] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setDraftMeta(DEFAULT_ALBUM_META)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5c574f] hover:text-[#1e1c1a] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Cover
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 min-h-[42px] px-6 py-2 text-xs font-semibold bg-[#1e1c1a] text-[#fcfbf8] hover:bg-[#8f5c04] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Cover Changes
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
