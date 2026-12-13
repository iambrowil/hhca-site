import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import type { SiteConfig } from '../types/cms';
import { safeUrl, withBase } from '../utils/media';

interface HeroSectionProps {
  siteConfig: SiteConfig;
}

const QUICK_JUMP = [
  { num: '01', label: 'About the School', href: '#about' },
  { num: '02', label: 'Academic Programs', href: '#academics' },
  { num: '03', label: 'Admissions Guide', href: '#admissions' },
  { num: '04', label: 'News & Gallery', href: '#gallery' },
];

export function HeroSection({ siteConfig }: HeroSectionProps) {
  const heroBg = withBase(safeUrl(siteConfig.heroImageUrl) || '/assets/hero-lobby.webp');
  const primaryHref = safeUrl(siteConfig.heroPrimaryCtaTarget) || '#about';
  const secondaryHref = safeUrl(siteConfig.heroSecondaryCtaTarget) || '#admissions';

  return (
    <>
      <section
        id="home"
        className="relative min-h-[580px] lg:min-h-[640px] flex flex-col justify-center overflow-hidden bg-[#65071d] text-white"
      >
        <img
          src={heroBg}
          alt={`${siteConfig.schoolName} campus`}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />

        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(100% 85% at 50% 50%, rgba(20, 3, 9, 0.14) 0%, rgba(30, 4, 12, 0.52) 58%, rgba(16, 2, 6, 0.9) 100%), linear-gradient(90deg, rgba(28, 4, 12, 0.82) 0%, rgba(40, 4, 16, 0.45) 52%, rgba(40, 4, 16, 0.12) 100%)',
          }}
        />

        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(680px,92vw)] aspect-square rounded-full border border-white/20"
        >
          <div className="absolute inset-14 rounded-full border border-white/15" />
          <div className="absolute inset-28 rounded-full border border-white/15" />
        </motion.div>

        <div className="relative z-10 max-w-6xl w-full mx-auto px-6 py-20 lg:py-28">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl"
          >
            <p className="text-xs font-semibold tracking-[0.22em] text-[#f0cbd4] uppercase">
              {siteConfig.heroTagline}
            </p>
            <h1 className="mt-5 font-serif font-semibold text-4xl sm:text-5xl lg:text-7xl leading-[1.06] tracking-tight text-white">
              {siteConfig.heroHeadline}{' '}
              <em className="italic text-[#f0cbd4] font-semibold">
                {siteConfig.heroEmphasis}
              </em>
            </h1>
            <p className="mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-[#f7ecee]">
              {siteConfig.heroDescription}
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-6">
              <a
                href={primaryHref}
                className="inline-flex items-center gap-3 px-6 py-3.5 bg-white text-[#880a27] text-sm font-semibold hover:bg-[#f6f0ed] transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap"
              >
                <span>{siteConfig.heroPrimaryCtaLabel}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href={secondaryHref}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-white underline underline-offset-4 decoration-white/60 hover:decoration-white transition-colors whitespace-nowrap"
              >
                <span>{siteConfig.heroSecondaryCtaLabel}</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </motion.div>
        </div>

        <div className="relative z-10 max-w-6xl w-full mx-auto px-6 pb-5 flex items-center gap-4 text-[11px] tracking-[0.18em] text-[#f0dbe1] uppercase">
          <span className="whitespace-nowrap">{siteConfig.schoolName}</span>
          <span className="flex-1 h-px bg-white/25" aria-hidden="true" />
          <span className="whitespace-nowrap">Tondo, Manila</span>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#e9e0dd]">
          {QUICK_JUMP.map((item) => (
            <a
              key={item.num}
              href={item.href}
              className="group flex flex-col justify-between gap-4 p-6 border-r border-b border-[#e9e0dd] bg-[#fffdfc] hover:bg-[#880a27] transition-colors duration-200"
            >
              <span className="font-mono text-xs font-semibold tracking-widest text-[#880a27] group-hover:text-[#f0cbd4] tabular-nums">
                {item.num}
              </span>
              <span className="font-serif text-lg font-semibold text-[#201d1e] group-hover:text-white">
                {item.label}
              </span>
              <ArrowRight
                className="w-4 h-4 text-[#880a27] group-hover:text-[#f0cbd4] group-hover:translate-x-1 transition-transform duration-150"
                aria-hidden="true"
              />
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
