import { ExternalLink, Play, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import type { NewsItem } from '../types/cms';
import { parseVideo, safeUrl } from '../utils/media';
import { ResilientImage } from './ResilientImage';

interface NewsSectionProps {
  items: NewsItem[];
  facebookUrl: string;
}

export function NewsSection({ items, facebookUrl }: NewsSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeArticle, setActiveArticle] = useState<NewsItem | null>(null);
  const [playVideo, setPlayVideo] = useState(false);

  const sortedItems = useMemo(
    () =>
      [...items].sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.date.localeCompare(a.date);
      }),
    [items]
  );

  const categories = useMemo(() => {
    const set = new Set(sortedItems.map((i) => i.category).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [sortedItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedItems.filter((item) => {
      const catOk = selectedCategory === 'All' || item.category === selectedCategory;
      const textOk =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.caption.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [sortedItems, selectedCategory, searchQuery]);

  useEffect(() => {
    setPlayVideo(false);
  }, [activeArticle]);

  useEffect(() => {
    if (!activeArticle) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveArticle(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeArticle]);

  const activeVideo = activeArticle ? parseVideo(activeArticle.videoUrl) : null;
  const safeFb = safeUrl(facebookUrl) || 'https://www.facebook.com/hhca.sc';

  return (
    <section id="news" className="py-24 max-w-6xl mx-auto px-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-[#880a27] uppercase">
            05. News & Activities
          </p>
          <h2 className="mt-3 font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-[#201d1e]">
            What&apos;s happening <em className="italic text-[#880a27]">at HHCA?</em>
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#6f6869] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search news..."
              aria-label="Search school news"
              className="pl-9 pr-3 py-2 text-sm border border-[#e9e0dd] bg-white text-[#201d1e] w-full sm:w-52"
            />
          </div>
          <a
            href={safeFb}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#880a27] border-b border-[#cda5b0] pb-1 whitespace-nowrap self-start sm:self-auto"
          >
            <span>Follow updates</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-1 p-1 bg-[#f6f0ed] border border-[#e9e0dd] w-fit">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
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

      {filteredItems.length === 0 ? (
        <div className="mt-10 border border-[#e9e0dd] bg-[#f6f0ed]/50 p-10 text-center text-sm text-[#6f6869]">
          No matching school news entries found.
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item, idx) => {
            const video = parseVideo(item.videoUrl);
            const cover = item.imageUrl || video?.thumbnail || '';
            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: Math.min(idx * 0.06, 0.25) }}
                className="group border border-[#e9e0dd] bg-white flex flex-col"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[#f6f0ed]">
                  <ResilientImage
                    src={cover}
                    alt={item.alt || item.title}
                    fallbackLabel={item.category}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {video && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/25 pointer-events-none">
                      <span className="w-12 h-12 rounded-full bg-[#880a27]/90 text-white flex items-center justify-center">
                        <Play className="w-5 h-5 ml-0.5 fill-current" />
                      </span>
                    </span>
                  )}
                </div>

                <div className="p-6 flex flex-col flex-1">
                  <div className="flex items-center gap-2 text-xs text-[#6f6869] tabular-nums">
                    <span className="font-semibold text-[#880a27]">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={item.date}>{item.date}</time>
                    {item.pinned && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#201d1e]">Featured</span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-semibold text-[#201d1e] leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm text-[#6f6869] leading-relaxed line-clamp-3 flex-1">
                    {item.caption}
                  </p>
                  <div className="mt-5 pt-4 border-t border-[#e9e0dd] flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setActiveArticle(item)}
                      className="text-xs font-semibold text-[#880a27] hover:underline cursor-pointer"
                    >
                      Read full update →
                    </button>
                    {safeUrl(item.facebookUrl) && (
                      <a
                        href={safeUrl(item.facebookUrl)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-[#6f6869] hover:text-[#201d1e]"
                      >
                        Facebook ↗
                      </a>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {activeArticle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setActiveArticle(null)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={activeArticle.title}
          >
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-2xl w-full max-h-[90vh] overflow-y-auto bg-[#fffdfc] border border-[#e9e0dd]"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-[#e9e0dd] sticky top-0 bg-[#fffdfc] z-10">
                <div className="flex items-center gap-2 text-xs text-[#6f6869] tabular-nums">
                  <span className="font-semibold text-[#880a27]">{activeArticle.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeArticle.date}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  aria-label="Close article"
                  className="p-1.5 text-[#4d4547] hover:text-[#880a27] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {(activeArticle.imageUrl || activeVideo) && (
                <div className="relative aspect-[16/9] bg-[#f6f0ed]">
                  {activeVideo && playVideo ? (
                    <iframe
                      src={
                        activeVideo.provider === 'YouTube'
                          ? `${activeVideo.embed}?autoplay=1&rel=0`
                          : `${activeVideo.embed}&autoplay=true`
                      }
                      title={activeArticle.title}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  ) : (
                    <>
                      <ResilientImage
                        src={activeArticle.imageUrl || activeVideo?.thumbnail || ''}
                        alt={activeArticle.alt || activeArticle.title}
                        className="w-full h-full object-cover"
                      />
                      {activeVideo && (
                        <button
                          type="button"
                          onClick={() => setPlayVideo(true)}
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
                </div>
              )}

              <div className="p-6 sm:p-8">
                <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#201d1e] leading-snug">
                  {activeArticle.title}
                </h3>
                <p className="mt-4 text-base text-[#4d4547] leading-relaxed whitespace-pre-line">
                  {activeArticle.caption}
                </p>
                {safeUrl(activeArticle.facebookUrl) && (
                  <div className="mt-6 pt-5 border-t border-[#e9e0dd]">
                    <a
                      href={safeUrl(activeArticle.facebookUrl)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d]"
                    >
                      <span>View original post on Facebook</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
