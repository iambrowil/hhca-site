import { MotionConfig } from 'motion/react';
import { useEffect, useState } from 'react';
import { AdminConsole } from './components/admin/AdminConsole';
import { DynamicSectionRenderer } from './components/DynamicSectionRenderer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GallerySection } from './components/GallerySection';
import { HeroSection } from './components/HeroSection';
import { NewsSection } from './components/NewsSection';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { CmsProvider, useCms } from './context/CmsContext';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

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
    return <AdminConsole onExitAdmin={exitAdmin} />;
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
