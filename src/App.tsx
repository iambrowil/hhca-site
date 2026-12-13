import { MotionConfig } from 'motion/react';
import { Suspense, lazy, useEffect, useState } from 'react';
import { DynamicSectionRenderer } from './components/DynamicSectionRenderer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GallerySection } from './components/GallerySection';
import { HeroSection } from './components/HeroSection';
import { NewsSection } from './components/NewsSection';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { CmsProvider, useCms } from './context/CmsContext';
import { getManilaDateKey, recordSiteAnalyticsDelta } from './services/cmsService';
import type { AnalyticsSectionKey } from './types/cms';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const AdminConsole = lazy(() =>
  import('./components/admin/AdminConsole').then((m) => ({ default: m.AdminConsole }))
);

const SECTION_DOM_MAP: Record<string, AnalyticsSectionKey> = {
  home: 'home',
  about: 'about',
  academics: 'academics',
  admissions: 'admissions',
  'student-life': 'campus',
  gallery: 'campus',
  news: 'news',
  announcements: 'news',
  contact: 'contact',
};

function HhcaWebsiteApp() {
  const { isStaff, siteConfig, sections, gallery, news } = useCms();
  const [adminView, setAdminView] = useState<boolean>(() => {
    return window.location.hash === '#/admin' || window.location.pathname === '/admin';
  });

  useEffect(() => {
    const onHashOrPop = () => {
      const isAdm =
        window.location.hash === '#/admin' || window.location.pathname === '/admin';
      setAdminView(isAdm);
    };
    window.addEventListener('hashchange', onHashOrPop);
    window.addEventListener('popstate', onHashOrPop);
    return () => {
      window.removeEventListener('hashchange', onHashOrPop);
      window.removeEventListener('popstate', onHashOrPop);
    };
  }, []);

  // Load Google Analytics 4 only when a strictly valid Measurement ID is configured
  useEffect(() => {
    const id = (siteConfig.gaMeasurementId || '').trim();
    if (!/^G-[A-Z0-9]{6,20}$/.test(id)) return;

    const scriptId = `ga4-script-${id}`;
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
      document.head.appendChild(script);
    }

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag('js', new Date());
    window.gtag('config', id, { anonymize_ip: true });
  }, [siteConfig.gaMeasurementId]);

  // Session-batched visitor & section tracking on the public website
  useEffect(() => {
    if (adminView) return;

    const dateKey = getManilaDateKey();
    const storageKey = `hhca_analytics_v1_${dateKey}`;

    const readSeen = (): Set<string> => {
      try {
        const raw = window.sessionStorage.getItem(storageKey);
        const parsed = raw ? JSON.parse(raw) : [];
        return new Set(Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []);
      } catch {
        return new Set();
      }
    };

    const writeSeen = (seen: Set<string>) => {
      try {
        window.sessionStorage.setItem(storageKey, JSON.stringify(Array.from(seen)));
      } catch {
        // ignore storage errors
      }
    };

    const seen = readSeen();
    const pending = new Set<'visits' | AnalyticsSectionKey>();
    let timerId: number | null = null;

    const flush = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      if (pending.size === 0) return;

      const delta: Partial<Record<'visits' | AnalyticsSectionKey, boolean>> = {};
      for (const key of pending) {
        if (!seen.has(key)) {
          delta[key] = true;
          seen.add(key);
        }
      }
      pending.clear();
      writeSeen(seen);

      if (Object.keys(delta).length > 0) {
        void recordSiteAnalyticsDelta(dateKey, delta);
      }
    };

    const enqueue = (key: 'visits' | AnalyticsSectionKey, delayMs = 2000) => {
      if (seen.has(key) || pending.has(key)) return;
      pending.add(key);
      if (timerId === null) {
        timerId = window.setTimeout(flush, delayMs);
      }
    };

    if (!seen.has('visits')) {
      enqueue('visits', 1200);
      enqueue('home', 1200);
    }

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const mapped = SECTION_DOM_MAP[entry.target.id];
            if (mapped) {
              enqueue(mapped, 2000);
            }
          }
        },
        { threshold: 0.3 }
      );

      for (const domId of Object.keys(SECTION_DOM_MAP)) {
        const el = document.getElementById(domId);
        if (el) observer.observe(el);
      }
    }

    const onPageHide = () => flush();
    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.removeEventListener('pagehide', onPageHide);
      if (observer) observer.disconnect();
      flush();
    };
  }, [adminView, sections.length]);

  const openAdmin = () => {
    window.location.hash = '#/admin';
    setAdminView(true);
    window.scrollTo({ top: 0 });
  };

  const exitAdmin = () => {
    if (window.location.pathname === '/admin') {
      const base = import.meta.env.BASE_URL || '/';
      window.history.pushState({}, '', base);
    }
    window.location.hash = '';
    setAdminView(false);
    window.scrollTo({ top: 0 });
  };

  if (adminView) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#f6f4ef] text-[#352620] text-sm font-medium">
            Loading Staff Portal...
          </div>
        }
      >
        <AdminConsole onExitAdmin={exitAdmin} />
      </Suspense>
    );
  }

  const orderedSections = [...sections].sort((a, b) => a.order - b.order);
  const beforeGallery = orderedSections.filter((s) => s.order < 55);
  const afterGallery = orderedSections.filter((s) => s.order >= 55);

  return (
    <div className="min-h-screen flex flex-col bg-[#fffdfc]">
      <SiteHeader siteConfig={siteConfig} />

      <main id="main" className="flex-1">
        <HeroSection siteConfig={siteConfig} />

        {beforeGallery.map((section) => (
          <DynamicSectionRenderer
            key={section.id}
            section={section}
            siteConfig={siteConfig}
          />
        ))}

        <GallerySection items={gallery} />

        {afterGallery.map((section) => {
          if (section.sectionKey === 'contact') {
            return (
              <div key={section.id}>
                <NewsSection items={news} facebookUrl={siteConfig.facebookUrl} />
                <DynamicSectionRenderer section={section} siteConfig={siteConfig} />
              </div>
            );
          }
          return (
            <DynamicSectionRenderer
              key={section.id}
              section={section}
              siteConfig={siteConfig}
            />
          );
        })}

        {!afterGallery.some((s) => s.sectionKey === 'contact') && (
          <NewsSection items={news} facebookUrl={siteConfig.facebookUrl} />
        )}
      </main>

      <SiteFooter siteConfig={siteConfig} isStaff={isStaff} onOpenAdmin={openAdmin} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <CmsProvider>
          <HhcaWebsiteApp />
        </CmsProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
