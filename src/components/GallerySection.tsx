import { ChevronLeft, ChevronRight, ExternalLink, Grid, Layers, Play, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GalleryItem } from '../types/cms';
import { parseVideo, safeUrl } from '../utils/media';
import { ResilientImage } from './ResilientImage';

interface GallerySectionProps {
  items: GalleryItem[];
}

export function GallerySection({ items }: GallerySectionProps) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [viewMode, setViewMode] = useState<'slider' | 'grid'>('slider');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [playingEmbed, setPlayingEmbed] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  const sortedItems = useMemo(
    () => [...items].sort((a, b) => b.date.localeCompare(a.date)),
    [items]
  );

  const categories = useMemo(() => {
    const set = new Set(sortedItems.map((i) => i.category).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [sortedItems]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return sortedItems;
    return sortedItems.filter((i) => i.category === selectedCategory);
  }, [sortedItems, selectedCategory]);

  const activeLightboxItem =
    lightboxIndex !== null ? filteredItems[lightboxIndex] ?? null : null;
  const activeVideo = activeLightboxItem ? parseVideo(activeLightboxItem.videoUrl) : null;

  useEffect(() => {
    setPlayingEmbed(false);
  }, [lightboxIndex]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredItems.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + filteredItems.length) % filteredItems.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, filteredItems.length]);

  const slideBy = (dir: number) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({
      left: dir * Math.max(track.clientWidth * 0.8, 280),
      behavior: 'smooth',
    });
  };

  return (
    <section id="gallery" className="py-24 max-w-6xl mx-auto px-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-[#880a27] uppercase">
            Campus Life / Photo Gallery
          </p>
          <h2 className="mt-3 font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-[#201d1e]">
            Life at <em className="italic text-[#880a27]">HHCA.</em>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex items-center p-1 bg-[#f6f0ed] border border-[#e9e0dd]"
            role="tablist"
            aria-label="Gallery category filter"
          >
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-[#880a27] text-white'
                    : 'text-[#4d4547] hover:text-[#201d1e]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center p-1 bg-[#f6f0ed] border border-[#e9e0dd]">
            <button
              type="button"
              onClick={() => setViewMode('slider')}
              aria-label="Carousel view"
              className={`p-1.5 cursor-pointer ${
                viewMode === 'slider' ? 'bg-white text-[#880a27]' : 'text-[#6f6869]'
              }`}
            >
              <Layers className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-1.5 cursor-pointer ${
                viewMode === 'grid' ? 'bg-white text-[#880a27]' : 'text-[#6f6869]'
              }`}
            >
              <Grid className="w-4 h-4" />
            </button>
          </div>

          {viewMode === 'slider' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => slideBy(-1)}
                aria-label="Previous gallery photos"
                className="w-10 h-10 rounded-full border border-[#d8c7c5] bg-white text-[#880a27] flex items-center justify-center hover:bg-[#880a27] hover:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => slideBy(1)}
                aria-label="Next gallery photos"
                className="w-10 h-10 rounded-full border border-[#d8c7c5] bg-white text-[#880a27] flex items-center justify-center hover:bg-[#880a27] hover:text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="mt-10 border border-[#e9e0dd] bg-[#f6f0ed]/50 p-10 text-center text-sm text-[#6f6869]">
          Photos for this category will appear here once added in the Admin Console.
        </div>
      ) : (
        <div
          ref={trackRef}
          className={
            viewMode === 'slider'
              ? 'mt-8 flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory no-scrollbar'
              : 'mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
          }
        >
          {filteredItems.map((item, idx) => {
            const video = parseVideo(item.videoUrl);
            const coverSrc = item.imageUrl || video?.thumbnail || '';
            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.25) }}
                className={`${
                  viewMode === 'slider' ? 'flex-[0_0_min(82vw,340px)] snap-start' : ''
                } group border border-[#e9e0dd] bg-white flex flex-col`}
              >
                <button
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="relative aspect-[4/3] w-full overflow-hidden bg-[#f6f0ed] cursor-pointer text-left"
                  aria-label={`Open gallery item: ${item.caption}`}
                >
                  <ResilientImage
                    src={coverSrc}
                    alt={item.alt || item.caption}
                    fallbackLabel={video ? `${video.provider} Video` : item.category}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {video && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                      <span className="w-14 h-14 rounded-full bg-[#880a27]/90 text-white flex items-center justify-center shadow-lg transition-transform group-hover:scale-110">
                        <Play className="w-6 h-6 ml-0.5 fill-current" />
                      </span>
                    </span>
                  )}
                </button>
                <div className="p-5 flex flex-col gap-2 flex-1">
                  <div className="flex items-center gap-2 text-xs text-[#6f6869] tabular-nums">
                    <span className="font-semibold text-[#880a27]">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={item.date}>{item.date}</time>
                    {idx === 0 && selectedCategory === 'All' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#201d1e]">Latest</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm text-[#201d1e] leading-relaxed line-clamp-3">
                    {item.caption}
                  </p>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {activeLightboxItem && lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
            onClick={() => setLightboxIndex(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Gallery media viewer"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-[#fffdfc] border border-[#e9e0dd] overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-3 border-b border-[#e9e0dd]">
                <div className="flex items-center gap-2 text-xs text-[#6f6869] tabular-nums">
                  <span className="font-semibold text-[#880a27]">
                    {activeLightboxItem.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeLightboxItem.date}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {lightboxIndex + 1} / {filteredItems.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  aria-label="Close lightbox"
                  className="p-2 text-[#4d4547] hover:text-[#880a27] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="relative aspect-[16/10] bg-[#160b0e] flex items-center justify-center">
                {activeVideo && playingEmbed ? (
                  <iframe
                    src={
                      activeVideo.provider === 'YouTube'
                        ? `${activeVideo.embed}?autoplay=1&rel=0`
                        : `${activeVideo.embed}&autoplay=true`
                    }
                    title={activeLightboxItem.caption}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                ) : (
                  <>
                    <ResilientImage
                      src={activeLightboxItem.imageUrl || activeVideo?.thumbnail || ''}
                      alt={activeLightboxItem.alt || activeLightboxItem.caption}
                      className="w-full h-full object-contain"
                    />
                    {activeVideo && (
                      <button
                        type="button"
                        onClick={() => setPlayingEmbed(true)}
                        className="absolute inset-0 flex items-center justify-center bg-black/30 cursor-pointer"
                        aria-label="Play video"
                      >
                        <span className="w-16 h-16 rounded-full bg-[#880a27] text-white flex items-center justify-center shadow-xl">
                          <Play className="w-7 h-7 ml-0.5 fill-current" />
                        </span>
                      </button>
                    )}
                  </>
                )}

                {filteredItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIndex(
                          (lightboxIndex - 1 + filteredItems.length) % filteredItems.length
                        )
                      }
                      aria-label="Previous photo"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[#201d1e] flex items-center justify-center hover:bg-white cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIndex((lightboxIndex + 1) % filteredItems.length)
                      }
                      aria-label="Next photo"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[#201d1e] flex items-center justify-center hover:bg-white cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-sm text-[#201d1e] leading-relaxed">
                  {activeLightboxItem.caption}
                </p>
                {activeVideo && safeUrl(activeVideo.watch) && (
                  <a
                    href={safeUrl(activeVideo.watch)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#880a27] hover:underline shrink-0"
                  >
                    <span>Watch on {activeVideo.provider}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
