import { ShieldCheck } from 'lucide-react';
import type { SiteConfig } from '../types/cms';
import { safeUrl, withBase } from '../utils/media';

interface SiteFooterProps {
  siteConfig: SiteConfig;
  onOpenAdmin: () => void;
}

export function SiteFooter({ siteConfig, onOpenAdmin }: SiteFooterProps) {
  const logoSrc = withBase(safeUrl(siteConfig.logoUrl) || '/assets/hhca-logo.webp');
  const fbUrl = safeUrl(siteConfig.facebookUrl) || 'https://www.facebook.com/hhca.sc';
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#65071d] text-white py-10">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-wrap items-center justify-between gap-6 pb-8 border-b border-white/15">
          <a href="#home" className="flex items-center gap-3">
            <img
              src={logoSrc}
              alt=""
              className="w-12 h-12 rounded-full bg-white object-contain p-1"
            />
            <span className="text-xs tracking-[0.1em] leading-snug uppercase">
              Holy Heart
              <br />
              <strong className="font-semibold">Christian Academy</strong>
            </span>
          </a>

          <div>
            <p className="font-serif text-lg font-semibold">{siteConfig.motto}</p>
            <p className="text-[11px] tracking-[0.16em] text-[#f0cbd4] uppercase">
              {siteConfig.emblemCaption}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-[#efd9de]">
            <a href="#about" className="hover:text-white">
              About
            </a>
            <a href="#academics" className="hover:text-white">
              Academics
            </a>
            <a href="#admissions" className="hover:text-white">
              Admissions
            </a>
            <a href="#contact" className="hover:text-white">
              Contact
            </a>
            <a
              href={fbUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
            >
              Facebook ↗
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-white/30 text-white hover:bg-white hover:text-[#65071d] transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Console</span>
            </button>
          </div>
        </div>

        <div className="pt-5 flex flex-col sm:flex-row justify-between gap-2 text-xs text-[#e3cbd1]">
          <span>
            © {year} {siteConfig.schoolName}.
          </span>
          <span>Tondo, Manila, Philippines</span>
        </div>
      </div>
    </footer>
  );
}
