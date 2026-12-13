import { Menu, ShieldCheck, X } from 'lucide-react';
import { motion, useScroll, useSpring } from 'motion/react';
import { useEffect, useState } from 'react';
import type { SiteConfig } from '../types/cms';
import { safeUrl, withBase } from '../utils/media';

interface SiteHeaderProps {
  siteConfig: SiteConfig;
  isAdmin: boolean;
  onOpenAdmin: () => void;
}

const NAV_LINKS = [
  { href: '#about', label: 'About' },
  { href: '#academics', label: 'Academics' },
  { href: '#admissions', label: 'Admissions' },
  { href: '#gallery', label: 'Gallery' },
  { href: '#news', label: 'News' },
];

export function SiteHeader({ siteConfig, isAdmin, onOpenAdmin }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState('home');

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
      const marker = window.scrollY + 140;
      let current = 'home';
      for (const link of NAV_LINKS) {
        const el = document.getElementById(link.href.slice(1));
        if (el && el.offsetTop <= marker) {
          current = link.href.slice(1);
        }
      }
      setActiveId(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const logoSrc = withBase(safeUrl(siteConfig.logoUrl) || '/assets/hhca-logo.webp');
  const fbUrl = safeUrl(siteConfig.facebookUrl) || 'https://www.facebook.com/hhca.sc';

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-white focus:text-[#880a27] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:border focus:border-[#880a27]"
      >
        Skip to content
      </a>

      <div className="bg-[#65071d] text-[#f0dbe1] text-xs">
        <div className="max-w-6xl mx-auto px-6 py-2 flex items-center justify-between gap-4">
          <span className="truncate">{siteConfig.address}</span>
          <div className="flex items-center gap-5 shrink-0">
            <a
              href={fbUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors whitespace-nowrap"
            >
              Facebook ↗
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer whitespace-nowrap font-medium"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isAdmin ? 'Admin Console' : 'Admin'}</span>
            </button>
          </div>
        </div>
      </div>

      <header
        className={`sticky top-0 z-30 bg-[#fffdfc]/95 backdrop-blur-md border-b border-[#880a27]/10 transition-shadow duration-200 ${
          scrolled ? 'shadow-sm' : ''
        }`}
      >
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between gap-8">
          <a
            href="#home"
            className="flex items-center gap-3 shrink-0 group"
            aria-label={`${siteConfig.schoolName} home`}
          >
            <img
              src={logoSrc}
              alt={`${siteConfig.schoolName} emblem`}
              className="w-11 h-11 object-contain transition-transform duration-200 group-hover:scale-105"
            />
            <span className="font-serif text-base sm:text-lg font-semibold tracking-tight text-[#201d1e] whitespace-nowrap">
              {siteConfig.schoolName}
            </span>
          </a>

          <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
            {NAV_LINKS.map((link) => {
              const isActive = activeId === link.href.slice(1);
              return (
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'location' : undefined}
                  className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-200 ${
                    isActive
                      ? 'text-[#880a27]'
                      : 'text-[#4d4547] hover:text-[#880a27]'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-underline"
                      className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#880a27]"
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    />
                  )}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#inquiry-form"
              className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 bg-[#880a27] text-white text-xs font-semibold tracking-wide hover:bg-[#65071d] transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              Inquire Now
            </a>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label="Toggle navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 border border-[#e9e0dd] bg-white text-[#880a27] cursor-pointer"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <motion.div
          className="h-[2px] bg-[#880a27] origin-left"
          style={{ scaleX }}
          aria-hidden="true"
        />

        {menuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-[#e9e0dd] bg-[#fffdfc] px-6 py-4 flex flex-col gap-1"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="py-3 text-base font-medium text-[#201d1e] hover:text-[#880a27] border-b border-[#e9e0dd]/60 last:border-b-0"
              >
                {link.label}
              </a>
            ))}
            <a
              href="#inquiry-form"
              onClick={() => setMenuOpen(false)}
              className="mt-3 py-3 text-center bg-[#880a27] text-white text-sm font-semibold"
            >
              Inquire Now
            </a>
          </nav>
        )}
      </header>
    </>
  );
}
