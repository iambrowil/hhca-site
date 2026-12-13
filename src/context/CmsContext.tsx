import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_GALLERY_ITEMS,
  DEFAULT_NEWS_ITEMS,
  DEFAULT_SECTIONS,
  DEFAULT_SITE_CONFIG,
} from '../data/defaultContent';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, db, googleProvider } from '../firebase';
import {
  fetchMyAccessRequest,
  fetchPublicCmsData,
  submitAccessRequest,
  updateOwnStaffDisplayName,
} from '../services/cmsService';
import type {
  AccessRequestRecord,
  AdminUserRecord,
  GalleryItem,
  NewsItem,
  PageSection,
  SiteConfig,
  StaffRole,
} from '../types/cms';

interface CmsContextValue {
  authReady: boolean;
  user: User | null;
  staffRole: StaffRole | null;
  staffProfile: AdminUserRecord | null;
  accessRequest: AccessRequestRecord | null;
  isAdmin: boolean;
  isModerator: boolean;
  isStaff: boolean;
  loading: boolean;
  hasRemoteConfig: boolean;
  siteConfig: SiteConfig;
  sections: PageSection[];
  gallery: GalleryItem[];
  news: NewsItem[];
  refreshData: (includeHidden?: boolean) => Promise<void>;
  signIn: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (input: {
    displayName: string;
    email: string;
    password: string;
    requestedRole: StaffRole;
    note: string;
  }) => Promise<void>;
  submitStaffRequest: (input: {
    displayName: string;
    requestedRole: StaffRole;
    note: string;
  }) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  reloadAuthUser: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updateMyDisplayName: (displayName: string) => Promise<void>;
  changeMyPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
}

const CmsContext = createContext<CmsContextValue | null>(null);

export function CmsProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [staffRole, setStaffRole] = useState<StaffRole | null>(null);
  const [staffProfile, setStaffProfile] = useState<AdminUserRecord | null>(null);
  const [accessRequest, setAccessRequest] = useState<AccessRequestRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasRemoteConfig, setHasRemoteConfig] = useState(false);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [sections, setSections] = useState<PageSection[]>(DEFAULT_SECTIONS);
  const [gallery, setGallery] = useState<GalleryItem[]>(DEFAULT_GALLERY_ITEMS);
  const [news, setNews] = useState<NewsItem[]>(DEFAULT_NEWS_ITEMS);

  const resolveStaffState = useCallback(
    async (
      u: User | null
    ): Promise<{
      role: StaffRole | null;
      profile: AdminUserRecord | null;
      request: AccessRequestRecord | null;
    }> => {
      if (!u) {
        return { role: null, profile: null, request: null };
      }

      let profile: AdminUserRecord | null = null;
      let role: StaffRole | null = null;

      if (u.emailVerified) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', u.uid));
          if (adminSnap.exists()) {
            const data = adminSnap.data() as Omit<AdminUserRecord, 'id'>;
            profile = { id: adminSnap.id, ...data };
            role = data.role === 'moderator' ? 'moderator' : 'admin';
          }
        } catch {
          // Non-staff or restricted
        }

        if (!role && (u.email || '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
          role = 'admin';
          profile = {
            id: u.uid,
            email: u.email || '',
            displayName: u.displayName || 'Administrator',
            role: 'admin',
            addedBy: u.uid,
          };
        }
      }

      let request: AccessRequestRecord | null = null;
      if (!role) {
        try {
          request = await fetchMyAccessRequest(u.uid);
        } catch {
          request = null;
        }
      }

      return { role, profile, request };
    },
    []
  );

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

  const syncUserSession = useCallback(
    async (nextUser: User | null) => {
      setUser(nextUser);
      const resolved = await resolveStaffState(nextUser);
      setStaffRole(resolved.role);
      setStaffProfile(resolved.profile);
      setAccessRequest(resolved.request);
      setAuthReady(true);
      await refreshData(resolved.role === 'admin');
    },
    [refreshData, resolveStaffState]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      await syncUserSession(nextUser);
    });
    return unsubscribe;
  }, [syncUserSession]);

  const signIn = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const registerWithEmail = useCallback(
    async (input: {
      displayName: string;
      email: string;
      password: string;
      requestedRole: StaffRole;
      note: string;
    }) => {
      const cred = await createUserWithEmailAndPassword(
        auth,
        input.email.trim(),
        input.password
      );
      await updateProfile(cred.user, { displayName: input.displayName.trim() });
      await submitAccessRequest({
        displayName: input.displayName.trim(),
        requestedRole: input.requestedRole,
        note: input.note.trim(),
      });
      await sendEmailVerification(cred.user);
      await syncUserSession(cred.user);
    },
    [syncUserSession]
  );

  const submitStaffRequest = useCallback(
    async (input: { displayName: string; requestedRole: StaffRole; note: string }) => {
      await submitAccessRequest(input);
      if (auth.currentUser) {
        await syncUserSession(auth.currentUser);
      }
    },
    [syncUserSession]
  );

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Not signed in.');
    await sendEmailVerification(auth.currentUser);
  }, []);

  const reloadAuthUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    await syncUserSession(auth.currentUser);
  }, [syncUserSession]);

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const updateMyDisplayName = useCallback(
    async (displayName: string) => {
      const current = auth.currentUser;
      if (!current) throw new Error('Authentication required.');
      const cleanName = displayName.trim();
      if (!cleanName) throw new Error('Display name cannot be empty.');
      await updateProfile(current, { displayName: cleanName });
      await updateOwnStaffDisplayName(
        current.uid,
        cleanName,
        current.email || '',
        staffRole === 'admin'
      );
      await syncUserSession(current);
    },
    [staffRole, syncUserSession]
  );

  const changeMyPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const current = auth.currentUser;
      if (!current || !current.email) throw new Error('Authentication required.');
      const cred = EmailAuthProvider.credential(current.email, currentPassword);
      await reauthenticateWithCredential(current, cred);
      await updatePassword(current, newPassword);
    },
    []
  );

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const isAdmin = staffRole === 'admin';
  const isModerator = staffRole === 'moderator';
  const isStaff = isAdmin || isModerator;

  return (
    <CmsContext.Provider
      value={{
        authReady,
        user,
        staffRole,
        staffProfile,
        accessRequest,
        isAdmin,
        isModerator,
        isStaff,
        loading,
        hasRemoteConfig,
        siteConfig,
        sections,
        gallery,
        news,
        refreshData,
        signIn,
        signInWithEmail,
        registerWithEmail,
        submitStaffRequest,
        resendVerificationEmail,
        reloadAuthUser,
        sendPasswordReset,
        updateMyDisplayName,
        changeMyPassword,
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
