import { useEffect, useRef } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Play,
  Share2,
  Star,
  X,
} from 'lucide-react';
import { AlbumPhoto, isVideoItem } from '../types/album';

interface AlbumLightboxProps {
  photos: AlbumPhoto[];
  currentIndex: number | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
  onShare: () => Promise<void>;
  copiedLink: boolean;
  isOwner: boolean;
  onSetCover: (photo: AlbumPhoto) => void;
  currentCoverUrl: string;
}

export function AlbumLightbox({
  photos,
  currentIndex,
  onClose,
  onNavigate,
  onShare,
  copiedLink,
  isOwner,
  onSetCover,
  currentCoverUrl,
}: AlbumLightboxProps) {
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const isOpen = currentIndex !== null && photos[currentIndex] !== undefined;
  const activePhoto = isOpen ? photos[currentIndex] : null;
  const total = photos.length;

  useEffect(() => {
    if (!isOpen || currentIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onNavigate((currentIndex + 1) % total);
      if (e.key === 'ArrowLeft') onNavigate((currentIndex - 1 + total) % total);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, currentIndex, total, onClose, onNavigate]);

  if (!isOpen || currentIndex === null || !activePhoto) return null;

  const idx = currentIndex;
  const video = isVideoItem(activePhoto);
  const isCover = !video && activePhoto.imageUrl === currentCoverUrl;

  function goPrev() {
    onNavigate((idx - 1 + total) % total);
  }

  function goNext() {
    onNavigate((idx + 1) % total);
  }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext();
      else goPrev();
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${video ? 'Video' : 'Photo'} viewer: ${activePhoto.title}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="fixed inset-0 z-50 flex flex-col bg-[#161412]/96 text-[#f6f5f2] backdrop-blur-xs select-none"
    >
      {/* Top Toolbar */}
      <div className="flex items-center justify-between gap-4 px-4 sm:px-8 h-16 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3 text-xs sm:text-sm min-w-0">
          <span className="tabular-nums font-medium text-[#e8dcc5] shrink-0">
            {idx + 1} / {total}
          </span>
          <span aria-hidden="true" className="text-white/30">
            ·
          </span>
          <span className="truncate text-white/80">
            {video ? `Video · ${activePhoto.chapter}` : activePhoto.chapter}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isOwner && !video && (
            <button
              type="button"
              onClick={() => onSetCover(activePhoto)}
              disabled={isCover}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap ${
                isCover
                  ? 'border-[#c68308]/60 text-[#e8c67c] cursor-default'
                  : 'border-white/20 text-white/85 hover:border-[#c68308] hover:text-white cursor-pointer'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              {isCover ? 'Current Cover' : 'Set as Cover'}
            </button>
          )}

          <button
            type="button"
            onClick={onShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-white/20 text-white/90 hover:border-[#c68308] transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#e8c67c]" />
                Copied
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Share</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close viewer"
            className="w-10 h-10 inline-flex items-center justify-center bg-[#f6f5f2] text-[#1e1c1a] hover:bg-[#c68308] hover:text-[#fcfbf8] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Photo / Video Stage */}
      <div
        className="relative flex-1 min-h-0 flex items-center justify-center px-3 sm:px-16 py-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {total > 1 && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous item"
            className="absolute left-2 sm:left-5 z-10 w-11 h-11 inline-flex items-center justify-center bg-[#1e1c1a]/80 border border-white/20 text-[#f6f5f2] hover:bg-[#c68308] hover:border-[#c68308] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        {video ? (
          <video
            key={activePhoto.id}
            src={activePhoto.imageUrl}
            controls
            autoPlay
            playsInline
            className="max-h-full max-w-full block shadow-2xl bg-black"
          />
        ) : (
          <img
            key={activePhoto.id}
            src={activePhoto.imageUrl}
            alt={activePhoto.title}
            referrerPolicy="no-referrer"
            className="max-h-full max-w-full object-contain block shadow-2xl"
          />
        )}

        {total > 1 && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Next item"
            className="absolute right-2 sm:right-5 z-10 w-11 h-11 inline-flex items-center justify-center bg-[#1e1c1a]/80 border border-white/20 text-[#f6f5f2] hover:bg-[#c68308] hover:border-[#c68308] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Caption & Thumbnail Filmstrip */}
      <div className="border-t border-white/10 px-5 sm:px-8 py-4 shrink-0 bg-[#141210]/90">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-3">
          <div className="min-w-0">
            <h3 className="font-editorial text-2xl font-medium text-[#fcfbf8] leading-snug">
              {activePhoto.title}
            </h3>
            {activePhoto.caption && (
              <p className="text-xs sm:text-sm text-white/70 leading-relaxed mt-0.5 max-w-[68ch]">
                {activePhoto.caption}
              </p>
            )}
          </div>
          {activePhoto.dateLabel && (
            <span className="text-xs text-[#e8dcc5] whitespace-nowrap shrink-0 tabular-nums">
              {activePhoto.dateLabel}
            </span>
          )}
        </div>

        {total > 1 && (
          <div className="hidden sm:flex items-center justify-center gap-2 overflow-x-auto pt-1 pb-0.5 max-w-4xl mx-auto">
            {photos.map((thumb, i) => {
              const thumbVideo = isVideoItem(thumb);
              return (
                <button
                  key={thumb.id}
                  type="button"
                  onClick={() => onNavigate(i)}
                  aria-label={`View ${thumbVideo ? 'video' : 'photo'} ${i + 1}: ${thumb.title}`}
                  className={`relative w-12 h-12 shrink-0 overflow-hidden border transition-all cursor-pointer ${
                    i === idx
                      ? 'border-[#e8c67c] opacity-100 scale-105'
                      : 'border-white/15 opacity-50 hover:opacity-85'
                  }`}
                >
                  {thumbVideo ? (
                    <div className="w-full h-full bg-[#2a2724] flex items-center justify-center text-[#f6f5f2]">
                      <Play className="w-4 h-4 fill-current" />
                    </div>
                  ) : (
                    <img
                      src={thumb.imageUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top block"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
