import { motion } from 'framer-motion';
import { AlbumPhoto } from '../types/album';

interface FeaturedHoldingBandProps {
  featuredPhotos: AlbumPhoto[];
  anchorPhoto: AlbumPhoto | undefined;
  onOpenPhoto: (photo: AlbumPhoto) => void;
}

const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const;

export function FeaturedHoldingBand({
  featuredPhotos,
  anchorPhoto,
  onOpenPhoto,
}: FeaturedHoldingBandProps) {
  if (featuredPhotos.length === 0) return null;

  return (
    <section
      id="featured"
      className="w-full py-16 sm:py-24 bg-[#fcfbf8] border-b border-[#dfd9cf]"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          {/* Sticky / Holding Editorial Anchor Column */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 self-start">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, ease: EASE_EDITORIAL }}
            >
              <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#8f5c04] mb-3">
                Featured Keepsakes
              </p>
              <h2
                className="font-editorial text-3xl sm:text-4xl lg:text-[42px] font-medium text-[#1e1c1a] leading-[1.1] mb-4"
                style={{ textWrap: 'balance' }}
              >
                Moments Held in Quiet Light
              </h2>
              <p className="text-sm sm:text-[15px] text-[#5c574f] leading-[1.7] max-w-[40ch] mb-8">
                A layered portrait essay balancing timeless monochrome poise with warm pearl and ivory color plates—curated to linger softly as you scroll through each chapter.
              </p>

              {anchorPhoto && (
                <button
                  type="button"
                  onClick={() => onOpenPhoto(anchorPhoto)}
                  aria-label={`Inspect featured portrait: ${anchorPhoto.title}`}
                  className="hidden lg:block group relative w-56 bg-[#f6f5f2] torn-edge-card p-2 border border-[#dfd9cf] cursor-pointer ambient-drift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8f5c04]"
                >
                  <div className="aspect-[3/4] w-full overflow-hidden bg-[#ece7de]">
                    <img
                      src={anchorPhoto.imageUrl}
                      alt={anchorPhoto.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top block transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                  </div>
                  <p className="text-[11px] text-[#5c574f] pt-2 pb-1 text-center font-editorial italic">
                    {anchorPhoto.title}
                  </p>
                </button>
              )}
            </motion.div>
          </div>

          {/* Scrolling Layered Collage Showcase */}
          <div className="lg:col-span-7 space-y-12">
            {featuredPhotos.map((plate, index) => (
              <motion.figure
                key={plate.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.18 }}
                transition={{ duration: 0.75, ease: EASE_EDITORIAL }}
                className="group"
              >
                <button
                  type="button"
                  onClick={() => onOpenPhoto(plate)}
                  aria-label={`Open full view: ${plate.title}`}
                  className={`relative block w-full overflow-hidden bg-[#f6f5f2] border border-[#dfd9cf] cursor-pointer shadow-[0_18px_42px_-26px_rgba(30,28,26,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8f5c04] focus-visible:ring-offset-4 focus-visible:ring-offset-[#fcfbf8] ${
                    index % 2 === 0 ? 'aspect-[16/13]' : 'aspect-[16/12]'
                  }`}
                >
                  <img
                    src={plate.imageUrl}
                    alt={plate.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover object-top block ${
                      index % 2 === 0
                        ? 'ambient-ken-burns'
                        : 'ambient-ken-burns-delayed'
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[#1e1c1a]/0 group-hover:bg-[#1e1c1a]/8 transition-colors duration-300"
                  />
                </button>

                <figcaption className="pt-4 flex items-baseline justify-between gap-4 border-b border-[#ece7de] pb-4">
                  <div className="min-w-0">
                    <h3 className="font-editorial text-2xl sm:text-[26px] font-medium text-[#1e1c1a] leading-snug">
                      {plate.title}
                    </h3>
                    {plate.caption && (
                      <p className="text-xs sm:text-sm text-[#5c574f] mt-1 leading-relaxed max-w-[58ch]">
                        {plate.caption}
                      </p>
                    )}
                  </div>
                  <span className="text-xs text-[#8f5c04] whitespace-nowrap shrink-0 tabular-nums">
                    Plate {String(index + 1).padStart(2, '0')}
                  </span>
                </figcaption>
              </motion.figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
