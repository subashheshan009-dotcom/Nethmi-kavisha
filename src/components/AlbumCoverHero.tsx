import { useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, Check, Maximize2, Pencil, Share2 } from 'lucide-react';
import { AlbumMeta } from '../types/album';

interface AlbumCoverHeroProps {
  meta: AlbumMeta;
  photoCount: number;
  chapterCount: number;
  videoCount: number;
  onShare: () => Promise<void>;
  copiedLink: boolean;
  onOpenCoverLightbox: () => void;
  isOwner: boolean;
  onOpenCustomize: () => void;
}

const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const;

export function AlbumCoverHero({
  meta,
  photoCount,
  chapterCount,
  videoCount,
  onShare,
  copiedLink,
  onOpenCoverLightbox,
  isOwner,
  onOpenCustomize,
}: AlbumCoverHeroProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const frameY = useTransform(scrollYProgress, [0, 1], [0, 38]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -18]);
  const backingY = useTransform(scrollYProgress, [0, 1], [12, 54]);

  return (
    <section
      ref={sectionRef}
      id="cover"
      className="relative w-full pt-8 pb-16 sm:pt-12 sm:pb-24 lg:pt-14 lg:pb-28 overflow-x-clip border-b border-[#dfd9cf]"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left column: Editorial Album Cover Title Block */}
          <motion.div
            style={{ y: copyY }}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: EASE_EDITORIAL }}
            className="lg:col-span-6 order-2 lg:order-1 flex flex-col justify-center"
          >
            <p className="text-xs sm:text-[13px] font-medium tracking-[0.2em] uppercase text-[#8f5c04] mb-5">
              Digital Memory Album
              <span aria-hidden="true" className="mx-2 text-[#c68308]">
                ·
              </span>
              {meta.dateLabel}
            </p>

            <h1
              className="leading-[1.02] tracking-tight mb-5"
              style={{ textWrap: 'balance' }}
            >
              <span className="block text-[clamp(2.4rem,4.8vw,4.25rem)] font-semibold tracking-[0.02em] text-[#1e1c1a]">
                {meta.title}
              </span>
              <span className="block font-editorial italic font-medium text-[clamp(2.65rem,5.2vw,4.6rem)] text-[#8f5c04] mt-1">
                {meta.subtitle}
              </span>
            </h1>

            <div className="w-16 h-px bg-[#c68308]/65 mb-6" aria-hidden="true" />

            <p className="text-[15px] sm:text-base text-[#5c574f] leading-[1.7] max-w-[46ch] mb-7">
              {meta.description}
            </p>

            <p className="text-sm text-[#1e1c1a] mb-9 tabular-nums">
              <span className="font-semibold">
                {photoCount} {photoCount === 1 ? 'moment' : 'moments'}
              </span>
              {videoCount > 0 && (
                <>
                  <span aria-hidden="true" className="mx-2 text-[#c68308]">
                    ·
                  </span>
                  <span className="text-[#5c574f]">
                    {videoCount} {videoCount === 1 ? 'video' : 'videos'}
                  </span>
                </>
              )}
              <span aria-hidden="true" className="mx-2 text-[#c68308]">
                ·
              </span>
              <span className="text-[#5c574f]">
                {chapterCount} {chapterCount === 1 ? 'chapter' : 'chapters'}
              </span>
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#featured"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-7 py-3 text-sm font-semibold bg-[#1e1c1a] text-[#fcfbf8] hover:bg-[#8f5c04] transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8f5c04] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f6f5f2]"
              >
                Explore Album
                <ArrowDown className="w-4 h-4" />
              </a>

              <button
                type="button"
                onClick={onShare}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-3 text-sm font-medium text-[#1e1c1a] border border-[#d6cec0] bg-[#fcfbf8] hover:border-[#8f5c04] hover:text-[#8f5c04] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8f5c04] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f6f5f2]"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-4 h-4 text-[#8f5c04]" />
                    Link Copied
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" />
                    Share Album
                  </>
                )}
              </button>
            </div>

            {isOwner && (
              <div className="mt-6">
                <button
                  type="button"
                  onClick={onOpenCustomize}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8f5c04] hover:text-[#1e1c1a] transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit cover title, date & image
                </button>
              </div>
            )}
          </motion.div>

          {/* Right column: Ambient Holding Cover Portrait Collage with Gentle Parallax */}
          <motion.div
            style={{ y: frameY }}
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.85, delay: 0.08, ease: EASE_EDITORIAL }}
            className="lg:col-span-6 order-1 lg:order-2 flex justify-center lg:justify-end"
          >
            <div className="relative w-full max-w-[430px] lg:max-w-[465px]">
              {/* Torn-paper layered backing plate drifting slightly slower for depth */}
              <motion.div
                style={{ y: backingY }}
                aria-hidden="true"
                className="hidden sm:block absolute -inset-2 translate-x-3 bg-[#ece7de] torn-edge-card"
              />

              <button
                type="button"
                onClick={onOpenCoverLightbox}
                aria-label={`Open full cover portrait for ${meta.title}`}
                className="group relative block w-full bg-[#f5f5f5] border border-[#dfd9cf] overflow-hidden cursor-pointer shadow-[0_20px_50px_-24px_rgba(30,28,26,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8f5c04] focus-visible:ring-offset-4 focus-visible:ring-offset-[#f6f5f2]"
              >
                {imageFailed ? (
                  <div className="aspect-[4/5] w-full flex flex-col items-center justify-center bg-gradient-to-b from-[#fcfbf8] to-[#ece7de] p-10 text-center">
                    <span className="text-xs tracking-[0.22em] uppercase text-[#8f5c04] mb-3">
                      Memory Album
                    </span>
                    <span className="font-editorial italic text-5xl text-[#8f5c04] mb-3">
                      {meta.title}
                    </span>
                    <span className="text-sm text-[#5c574f]">
                      {meta.dateLabel}
                    </span>
                  </div>
                ) : (
                  <div className="overflow-hidden">
                    <img
                      src={meta.coverImageUrl}
                      alt={`${meta.title} — ${meta.subtitle} cover portrait collage`}
                      referrerPolicy="no-referrer"
                      onError={() => setImageFailed(true)}
                      className="w-full max-h-[580px] object-contain mx-auto block mix-blend-multiply ambient-ken-burns"
                    />
                  </div>
                )}

                <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1e1c1a]/82 text-[#fcfbf8] opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200 backdrop-blur-xs">
                  <Maximize2 className="w-3.5 h-3.5" />
                  Inspect Cover
                </span>
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
