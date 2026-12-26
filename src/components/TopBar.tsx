import { useEffect, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { Check, Menu, Share2, X } from 'lucide-react';

interface TopBarProps {
  albumTitle: string;
  chapters: string[];
  onSelectChapter: (chapter: string) => void;
  onShare: () => Promise<void>;
  copiedLink: boolean;
}

export function TopBar({
  albumTitle,
  chapters,
  onSelectChapter,
  onShare,
  copiedLink,
}: TopBarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navChapters = chapters.slice(0, 3);

  function handleChapterJump(chapter: string) {
    onSelectChapter(chapter);
    setMobileMenuOpen(false);
    const el = document.getElementById('gallery');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-colors duration-200 ${
        scrolled
          ? 'bg-[#f6f5f2]/95 backdrop-blur-sm border-b border-[#dfd9cf]'
          : 'bg-[#f6f5f2] border-b border-transparent'
      }`}
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#cover"
          onClick={() => onSelectChapter('All')}
          className="font-editorial text-2xl font-medium tracking-tight text-[#1e1c1a] whitespace-nowrap shrink-0 truncate max-w-[190px] sm:max-w-[260px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8f5c04] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f6f5f2]"
        >
          {albumTitle}
        </a>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav
          aria-label="Album navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5c574f]"
        >
          <a
            href="#cover"
            className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#c68308] hover:text-[#1e1c1a] transition-colors duration-200"
          >
            Cover
          </a>
          {navChapters.map((chapter) => (
            <button
              key={chapter}
              type="button"
              onClick={() => handleChapterJump(chapter)}
              className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#c68308] hover:text-[#1e1c1a] transition-colors duration-200 cursor-pointer"
            >
              {chapter}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action (Guest-safe Share Album) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onShare}
            className="hidden sm:inline-flex items-center justify-center gap-1.5 px-5 py-2 text-xs font-semibold tracking-wide bg-[#1e1c1a] text-[#fcfbf8] hover:bg-[#8f5c04] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8f5c04] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f6f5f2]"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Copied
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                Share Album
              </>
            )}
          </button>
          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#1e1c1a] hover:text-[#8f5c04] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Hairline scroll-anchored reading progress rail */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="h-[2px] w-full bg-[#c68308] origin-left"
      />

      {/* Mobile slide-down menu */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile album navigation"
          className="md:hidden bg-[#fcfbf8] border-b border-[#dfd9cf] px-5 py-4 flex flex-col gap-1"
        >
          <a
            href="#cover"
            onClick={() => setMobileMenuOpen(false)}
            className="py-3 text-sm font-medium text-[#1e1c1a] border-b border-[#ece7de]"
          >
            Cover
          </a>
          <button
            type="button"
            onClick={() => handleChapterJump('All')}
            className="py-3 text-left text-sm font-medium text-[#1e1c1a] border-b border-[#ece7de] cursor-pointer"
          >
            All Moments
          </button>
          {chapters.map((chapter) => (
            <button
              key={chapter}
              type="button"
              onClick={() => handleChapterJump(chapter)}
              className="py-3 text-left text-sm font-medium text-[#1e1c1a] border-b border-[#ece7de] last:border-b-0 cursor-pointer"
            >
              {chapter}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              void onShare();
            }}
            className="mt-3 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold bg-[#1e1c1a] text-[#fcfbf8] hover:bg-[#8f5c04] transition-colors cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4" />
                Link Copied
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                Share Album
              </>
            )}
          </button>
        </nav>
      )}
    </header>
  );
}
