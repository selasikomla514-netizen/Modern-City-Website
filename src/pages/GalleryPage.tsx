import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import type { GalleryCategory, GalleryItem } from '../types/hotel';
import { ResilientImage } from '../components/ResilientImage';
import { EASE_EDITORIAL, HeroReveal } from '../components/MotionPrimitives';

interface GalleryPageProps {
  gallery: GalleryItem[];
}

const CATEGORIES: Array<'All' | GalleryCategory> = [
  'All',
  'Hotel Exterior',
  'Reception & Lobby',
  'Rooms & Suites',
  'Swimming Pool',
  'Restaurant & Dining',
  'Executive Bar',
  'Conference Halls',
  'Events & Celebrations',
  'Pool & Outdoor',
  'Exterior & Grounds',
  'Interior & Corridors',
];

export function GalleryPage({ gallery }: GalleryPageProps) {
  const [activeCategory, setActiveCategory] = useState<'All' | GalleryCategory>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filtered =
    activeCategory === 'All'
      ? gallery
      : gallery.filter((item) => item.category === activeCategory);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % filtered.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + filtered.length) % filtered.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, filtered.length]);

  const currentItem = lightboxIndex !== null ? filtered[lightboxIndex] : null;

  return (
    <div>
      {/* Header */}
      <section className="py-16 sm:py-20 bg-[#1A1A1A] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <HeroReveal delay={0.04} duration={0.55}>
            <p className="text-xs uppercase tracking-[0.22em] text-[#C9A45C] font-semibold">
              Visual Tour
            </p>
          </HeroReveal>
          <HeroReveal delay={0.12} duration={0.7}>
            <h1 className="font-serif text-4xl sm:text-5xl text-white">HOTEL GALLERY</h1>
          </HeroReveal>
          <HeroReveal delay={0.2} duration={0.7}>
            <p className="text-base text-white/85 max-w-2xl">
              Explore our accommodation categories, reception lounge, swimming pool, The Savannah
              Restaurant, Executive Bar, and conference spaces.
            </p>
          </HeroReveal>
        </div>
      </section>

      {/* Filter & Grid */}
      <section className="py-14 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-wrap gap-2 border-b border-[#E8C9A0] pb-5">
            {CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => {
                    setActiveCategory(category);
                    setLightboxIndex(null);
                  }}
                  className={`px-4 py-2 text-xs font-medium transition-all duration-300 active:scale-[0.98] whitespace-nowrap ${
                    active
                      ? 'bg-[#1A2E4A] text-white'
                      : 'bg-[#F5E6C8] text-[#1A1A1A]/80 hover:text-[#1A1A1A] hover:bg-[#E8C9A0]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {filtered.length === 0 ? (
            <div className="py-16 text-center bg-[#F5E6C8] border border-[#A67C2E]/40 p-8">
              <p className="font-serif text-xl text-[#1A1A1A]">
                No photographs currently listed in this category.
              </p>
              <p className="text-sm text-[#555555] mt-2">
                Select another category above or view all Modern City Hotel photographs.
              </p>
            </div>
          ) : (
            <motion.div
              key={activeCategory}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.35, ease: EASE_EDITORIAL }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {filtered.map((item, idx) => (
                <motion.button
                  key={item.id}
                  type="button"
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.55,
                    delay: Math.min(idx * 0.05, 0.35),
                    ease: EASE_EDITORIAL,
                  }}
                  onClick={() => setLightboxIndex(idx)}
                  className="group text-left border border-[#E8C9A0] bg-white overflow-hidden transition-all duration-[450ms] hover:-translate-y-1 hover:border-[#A67C2E] hover:shadow-[0_12px_28px_-14px_rgba(26,26,26,0.14)]"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#F5E6C8]">
                    <ResilientImage
                      src={item.imageUrl}
                      alt={item.alt}
                      className="w-full h-full object-cover transition-transform duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
                    />
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between gap-3">
                    <span className="font-serif text-base text-[#1A1A1A] truncate">
                      {item.title}
                    </span>
                    <span className="text-xs text-[#555555] whitespace-nowrap shrink-0">
                      {item.category}
                    </span>
                  </div>
                </motion.button>
              ))}
            </motion.div>
          )}
        </div>
      </section>

      {/* Lightbox */}
      <AnimatePresence>
        {currentItem && (
          <motion.div
            key="gallery-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
            className="fixed inset-0 z-50 bg-[#1A1A1A]/95 flex items-center justify-center p-4 sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-label={currentItem.title}
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="absolute top-4 right-4 p-2.5 text-white/85 hover:text-[#C9A45C] bg-[#1A1A1A]/80 border border-[#C9A45C]/40 transition-colors duration-250"
              aria-label="Close lightbox"
            >
              <X className="w-6 h-6" />
            </button>

            {filtered.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((prev) =>
                    prev === null ? 0 : (prev - 1 + filtered.length) % filtered.length
                  )
                }
                className="absolute left-3 sm:left-6 p-3 text-white/85 hover:text-[#C9A45C] bg-[#1A1A1A]/80 border border-[#C9A45C]/40 transition-colors duration-250"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <motion.div
              key={currentItem.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
              className="max-w-4xl w-full space-y-3"
            >
              <div className="aspect-[16/10] bg-black/50 border border-[#A67C2E]/40 overflow-hidden">
                <ResilientImage
                  src={currentItem.imageUrl}
                  alt={currentItem.alt}
                  loading="eager"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex items-center justify-between text-white text-sm px-1">
                <span className="font-serif text-lg">{currentItem.title}</span>
                <span className="text-xs text-[#C9A45C]">{currentItem.category}</span>
              </div>
            </motion.div>

            {filtered.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((prev) =>
                    prev === null ? 0 : (prev + 1) % filtered.length
                  )
                }
                className="absolute right-3 sm:right-6 p-3 text-white/85 hover:text-[#C9A45C] bg-[#1A1A1A]/80 border border-[#C9A45C]/40 transition-colors duration-250"
                aria-label="Next image"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
