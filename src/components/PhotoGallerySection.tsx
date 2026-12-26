import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, ImagePlus, Play, Share2, Upload } from 'lucide-react';
import { AlbumPhoto, isVideoItem } from '../types/album';

interface PhotoGallerySectionProps {
  chapters: string[];
  photos: AlbumPhoto[];
  activeChapter: string;
  onSelectChapter: (chapter: string) => void;
  onOpenPhoto: (photo: AlbumPhoto) => void;
  isOwner: boolean;
  onOpenUpload: (defaultChapter?: string) => void;
  onShare: () => Promise<void>;
  copiedLink: boolean;
}

const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const;

const CHAPTER_DESCRIPTIONS: Record<string, string> = {
  Highlights:
    'Signature portraits and layered collage editions defining the collection.',
  'Portrait Moments':
    'Intimate close-ups pairing warm color tones with timeless monochrome plates.',
  Celebrations:
    'Evening lights, chandeliers, and unguarded smiles from the gathering.',
};

function MediaPlate({
  photo,
  onOpen,
  index,
  wideFeature = false,
}: {
  photo: AlbumPhoto;
  onOpen: (photo: AlbumPhoto) => void;
  index: number;
  wideFeature?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const video = isVideoItem(photo);

  const aspectClass = wideFeature
    ? 'aspect-[16/10]'
    : photo.aspect === 'landscape'
      ? 'aspect-[4/3]'
      : photo.aspect === 'square'
        ? 'aspect-square'
        : photo.aspect === 'tall'
          ? 'aspect-[3/4]'
          : 'aspect-[4/5]';

  return (
    <motion.figure
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{
        duration: 0.65,
        delay: Math.min(index * 0.05, 0.2),
        ease: EASE_EDITORIAL,
      }}
      className={`group flex flex-col ${wideFeature ? 'sm:col-span-2' : ''}`}
    >
      <button
        type="button"
        onClick={() => onOpen(photo)}
        aria-label={`Open ${video ? 'video' : 'photo'}: ${photo.title}`}
        className={`relative w-full ${aspectClass} overflow-hidden bg-[#ece7de]/60 border border-[#dfd9cf] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8f5c04] focus-visible:ring-offset-4 focus-visible:ring-offset-[#f6f5f2]`}
      >
        {video ? (
          <div className="relative w-full h-full bg-[#1e1c1a] flex items-center justify-center">
            <video
              src={photo.imageUrl}
              muted
              playsInline
              preload="metadata"
              className="w-full h-full object-cover opacity-85 transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <span className="absolute inset-0 flex items-center justify-center bg-[#1e1c1a]/25 group-hover:bg-[#1e1c1a]/15 transition-colors">
              <span className="w-12 h-12 rounded-full bg-[#fcfbf8]/92 text-[#1e1c1a] inline-flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-105">
                <Play className="w-5 h-5 ml-0.5 fill-current" />
              </span>
            </span>
          </div>
        ) : failed ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#fcfbf8] to-[#ece7de]">
            <span className="font-editorial italic text-2xl text-[#8f5c04] mb-1">
              {photo.title}
            </span>
            <span className="text-xs text-[#5c574f]">{photo.chapter}</span>
          </div>
        ) : (
          <img
            src={photo.imageUrl}
            alt={photo.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={`w-full h-full object-cover object-top block transition-transform duration-700 ease-out group-hover:scale-[1.035] ${
              index % 3 === 0 ? 'ambient-ken-burns-delayed' : ''
            }`}
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#1e1c1a]/0 group-hover:bg-[#1e1c1a]/8 transition-colors duration-300"
        />
      </button>

      <figcaption className="pt-3.5 flex items-baseline justify-between gap-4">
        <div className="min-w-0">
          <h4 className="font-editorial text-xl sm:text-[22px] font-medium text-[#1e1c1a] leading-snug truncate">
            {photo.title}
          </h4>
          {photo.caption && (
            <p className="text-xs sm:text-[13px] text-[#5c574f] leading-relaxed line-clamp-2 mt-0.5 max-w-[54ch]">
              {photo.caption}
            </p>
          )}
        </div>
        <span className="text-[11px] sm:text-xs text-[#5c574f] whitespace-nowrap shrink-0 tabular-nums">
          {video ? `Video · ${photo.dateLabel || photo.chapter}` : photo.dateLabel}
        </span>
      </figcaption>
    </motion.figure>
  );
}

export function PhotoGallerySection({
  chapters,
  photos,
  activeChapter,
  onSelectChapter,
  onOpenPhoto,
  isOwner,
  onOpenUpload,
  onShare,
  copiedLink,
}: PhotoGallerySectionProps) {
  const visibleChapters =
    activeChapter === 'All'
      ? chapters.filter((ch) => photos.some((p) => p.chapter === ch))
      : [activeChapter];

  const allCount = photos.length;

  return (
    <section id="gallery" className="w-full py-16 sm:py-24 bg-[#f6f5f2]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        {/* Sticky Chapter Filter Bar */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#dfd9cf]">
          <div>
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#8f5c04] mb-3">
              Curated Collection
            </p>
            <h2
              className="font-editorial text-3xl sm:text-4xl lg:text-[42px] font-medium text-[#1e1c1a] leading-tight"
              style={{ textWrap: 'balance' }}
            >
              Gallery & Moments
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter album by chapter"
            className="flex items-center gap-1 p-1 bg-[#ece7de] overflow-x-auto max-w-full"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeChapter === 'All'}
              onClick={() => onSelectChapter('All')}
              className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                activeChapter === 'All'
                  ? 'bg-[#fcfbf8] text-[#1e1c1a] shadow-xs'
                  : 'text-[#5c574f] hover:text-[#1e1c1a]'
              }`}
            >
              All ({allCount})
            </button>
            {chapters.map((chapter) => {
              const count = photos.filter((p) => p.chapter === chapter).length;
              const isSelected = activeChapter === chapter;
              return (
                <button
                  key={chapter}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectChapter(chapter)}
                  className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                    isSelected
                      ? 'bg-[#fcfbf8] text-[#1e1c1a] shadow-xs'
                      : 'text-[#5c574f] hover:text-[#1e1c1a]'
                  }`}
                >
                  {chapter} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Holding / Sticky Chapter Columns */}
        <div className="divide-y divide-[#dfd9cf]">
          {visibleChapters.length === 0 ? (
            <div className="py-20 text-center">
              <p className="font-editorial italic text-2xl text-[#5c574f] mb-4">
                No moments in this chapter yet.
              </p>
              {isOwner && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenUpload(activeChapter === 'All' ? chapters[0] : activeChapter)
                  }
                  className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 text-sm font-semibold bg-[#1e1c1a] text-[#fcfbf8] hover:bg-[#8f5c04] transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Add First Moment
                </button>
              )}
            </div>
          ) : (
            visibleChapters.map((chapter, chapterIdx) => {
              const chapterPhotos = photos.filter((p) => p.chapter === chapter);
              const chapterNum = String(
                chapters.indexOf(chapter) >= 0
                  ? chapters.indexOf(chapter) + 1
                  : chapterIdx + 1,
              ).padStart(2, '0');
              const description = CHAPTER_DESCRIPTIONS[chapter];

              return (
                <div
                  key={chapter}
                  className="py-14 sm:py-20 first:pt-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start"
                >
                  {/* Sticky / Anchored Chapter Header Rail */}
                  <div className="lg:col-span-4 lg:sticky lg:top-24 self-start">
                    <p className="text-xs text-[#8f5c04] font-medium tracking-[0.18em] uppercase mb-2.5 tabular-nums">
                      {chapterNum}. Chapter
                      <span aria-hidden="true" className="mx-2 text-[#c68308]">
                        ·
                      </span>
                      {chapterPhotos.length}{' '}
                      {chapterPhotos.length === 1 ? 'item' : 'items'}
                    </p>
                    <h3 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1e1c1a] leading-tight mb-3">
                      {chapter}
                    </h3>
                    {description && (
                      <p className="text-sm text-[#5c574f] leading-[1.7] max-w-[34ch]">
                        {description}
                      </p>
                    )}

                    <div className="w-10 h-px bg-[#c68308]/60 my-6" aria-hidden="true" />

                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => onOpenUpload(chapter)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8f5c04] hover:text-[#1e1c1a] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <ImagePlus className="w-4 h-4" />
                        Add photo or video to {chapter}
                      </button>
                    )}
                  </div>

                  {/* Scrolling Gallery Plates */}
                  <div className="lg:col-span-8">
                    {chapterPhotos.length === 0 ? (
                      <div className="py-14 border border-dashed border-[#d6cec0] bg-[#fcfbf8] text-center px-6">
                        <p className="text-sm text-[#5c574f]">
                          No moments added to this chapter yet.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-7 gap-y-12 items-start">
                        {chapterPhotos.map((photo, idx) => (
                          <MediaPlate
                            key={photo.id}
                            photo={photo}
                            onOpen={onOpenPhoto}
                            index={idx}
                            wideFeature={
                              idx === 0 &&
                              photo.aspect === 'landscape' &&
                              chapterPhotos.length >= 2 &&
                              !isVideoItem(photo)
                            }
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Guest-Safe Share Keepsake Strip */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
          className="mt-6 bg-[#fcfbf8] torn-edge-card px-7 sm:px-12 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-[#dfd9cf]"
        >
          <div>
            <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#8f5c04] mb-2">
              Share This Keepsake
            </p>
            <h3 className="font-editorial text-2xl sm:text-3xl font-medium text-[#1e1c1a] leading-snug mb-1.5">
              Pass these memories along
            </h3>
            <p className="text-sm text-[#5c574f] max-w-[52ch] leading-relaxed">
              Send the album link to family and friends so they can browse every chapter and portrait full-screen on any phone, tablet, or desktop.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onShare}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 text-sm font-semibold bg-[#1e1c1a] text-[#fcfbf8] hover:bg-[#8f5c04] transition-colors whitespace-nowrap cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4" />
                  Link Copied
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" />
                  Share Album Link
                </>
              )}
            </button>
            {isOwner && (
              <button
                type="button"
                onClick={() =>
                  onOpenUpload(activeChapter === 'All' ? chapters[0] : activeChapter)
                }
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-medium text-[#1e1c1a] border border-[#d6cec0] bg-[#f6f5f2] hover:border-[#8f5c04] hover:text-[#8f5c04] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Upload Media
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
