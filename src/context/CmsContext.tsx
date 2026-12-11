import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_GALLERY_ITEMS,
  DEFAULT_NEWS_ITEMS,
  DEFAULT_SECTIONS,
  DEFAULT_SITE_CONFIG,
} from '../data/defaultContent';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, db, googleProvider } from '../firebase';
import { fetchPublicCmsData } from '../services/cmsService';
import type { GalleryItem, NewsItem, PageSection, SiteConfig } from '../types/cms';

interface CmsContextValue {
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  hasRemoteConfig: boolean;
  siteConfig: SiteConfig;
  sections: PageSection[];
  gallery: GalleryItem[];
  news: NewsItem[];
  refreshData: (includeHidden?: boolean) => Promise<void>;
  signIn: () => Promise<void>;
  logout: () => Promise<void>;
}

const CmsContext = createContext<CmsContextValue | null>(null);

export function CmsProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [hasRemoteConfig, setHasRemoteConfig] = useState(false);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [sections, setSections] = useState<PageSection[]>(DEFAULT_SECTIONS);
  const [gallery, setGallery] = useState<GalleryItem[]>(DEFAULT_GALLERY_ITEMS);
  const [news, setNews] = useState<NewsItem[]>(DEFAULT_NEWS_ITEMS);

  const checkAdminRole = useCallback(async (u: User | null): Promise<boolean> => {
    if (!u || !u.emailVerified) return false;
    if ((u.email || '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) return true;
    try {
      const adminSnap = await getDoc(doc(db, 'admins', u.uid));
      return adminSnap.exists();
    } catch {
      return false;
    }
  }, []);

  const refreshData = useCallback(async (includeHidden = false) => {
    setLoading(true);
    try {
      const data = await fetchPublicCmsData(includeHidden);
      setSiteConfig(data.siteConfig);
      setSections(data.sections);
      setGallery(data.gallery);
      setNews(data.news);
      setHasRemoteConfig(data.hasRemoteConfig);
    } catch (err) {
      console.error('Failed to load CMS data, showing defaults:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      const adminStatus = await checkAdminRole(nextUser);
      setIsAdmin(adminStatus);
      setAuthReady(true);
      await refreshData(adminStatus);
    });
    return unsubscribe;
  }, [checkAdminRole, refreshData]);

  const signIn = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  return (
    <CmsContext.Provider
      value={{
        authReady,
        user,
        isAdmin,
        loading,
        hasRemoteConfig,
        siteConfig,
        sections,
        gallery,
        news,
        refreshData,
        signIn,
        logout,
      }}
    >
      {children}
    </CmsContext.Provider>
  );
}

export function useCms(): CmsContextValue {
  const ctx = useContext(CmsContext);
  if (!ctx) throw new Error('useCms must be used inside CmsProvider');
  return ctx;
}
