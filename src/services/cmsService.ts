import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_GALLERY_ITEMS,
  DEFAULT_NEWS_ITEMS,
  DEFAULT_SECTIONS,
  DEFAULT_SITE_CONFIG,
} from '../data/defaultContent';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AccessRequestRecord,
  ActivityLogCategory,
  ActivityLogRecord,
  AdminUserRecord,
  AnalyticsSectionKey,
  GalleryItem,
  InquiryItem,
  InquiryStatus,
  NewsItem,
  PageSection,
  SiteAnalyticsDay,
  SiteConfig,
  StaffRole,
} from '../types/cms';

function clampStr(value: unknown, maxLen: number, fallback = ''): string {
  const str = typeof value === 'string' ? value.trim() : fallback;
  return str.slice(0, maxLen);
}

function clampId(id: string): string {
  const clean = id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return clean || `item_${Date.now()}`;
}

function clampDate(value: unknown): string {
  const str = typeof value === 'string' ? value.trim() : '';
  return /^\d{4}-\d{2}-\d{2}$/.test(str) ? str : new Date().toISOString().slice(0, 10);
}

function sanitizeGaId(value: unknown): string {
  const str = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return /^G-[A-Z0-9]{6,20}$/.test(str) ? str : '';
}

function sanitizeSlugToken(value: unknown, maxLen = 80): string {
  const str = typeof value === 'string' ? value.trim() : '';
  return /^[a-zA-Z0-9_-]+$/.test(str) ? str.slice(0, maxLen) : '';
}

export async function fetchPublicCmsData(includeHiddenSections = false): Promise<{
  siteConfig: SiteConfig;
  sections: PageSection[];
  gallery: GalleryItem[];
  news: NewsItem[];
  hasRemoteConfig: boolean;
}> {
  let siteConfig = DEFAULT_SITE_CONFIG;
  let hasRemoteConfig = false;

  try {
    const configSnap = await getDoc(doc(db, 'site_config', 'main'));
    if (configSnap.exists()) {
      hasRemoteConfig = true;
      const d = configSnap.data();
      siteConfig = {
        ...DEFAULT_SITE_CONFIG,
        ...d,
      } as SiteConfig;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'site_config/main');
  }

  let sections: PageSection[] = [];
  try {
    const secRef = collection(db, 'sections');
    const secQuery = includeHiddenSections
      ? query(secRef, limit(50))
      : query(secRef, where('visible', '==', true), limit(50));
    const secSnap = await getDocs(secQuery);
    sections = secSnap.docs
      .map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<PageSection, 'id'>),
      }))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'sections');
  }

  let gallery: GalleryItem[] = [];
  try {
    const galQuery = query(
      collection(db, 'gallery'),
      where('date', '>=', '1900-01-01'),
      orderBy('date', 'desc'),
      limit(60)
    );
    const galSnap = await getDocs(galQuery);
    gallery = galSnap.docs.map((docSnap) => ({
      id: docSnap.id,
      ...(docSnap.data() as Omit<GalleryItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'gallery');
  }

  let news: NewsItem[] = [];
  try {
    const newsQuery = query(
      collection(db, 'news'),
      where('date', '>=', '1900-01-01'),
      orderBy('date', 'desc'),
      limit(60)
    );
    const newsSnap = await getDocs(newsQuery);
    news = newsSnap.docs.map((docSnap) => ({
      id: docSnap.id,
      ...(docSnap.data() as Omit<NewsItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'news');
  }

  return {
    siteConfig,
    sections: sections.length > 0 || hasRemoteConfig ? sections : DEFAULT_SECTIONS,
    gallery: gallery.length > 0 || hasRemoteConfig ? gallery : DEFAULT_GALLERY_ITEMS,
    news: news.length > 0 || hasRemoteConfig ? news : DEFAULT_NEWS_ITEMS,
    hasRemoteConfig,
  };
}

export async function initializeDefaultCmsInFirestore(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');

  const batch = writeBatch(db);
  batch.set(doc(db, 'site_config', 'main'), {
    ...DEFAULT_SITE_CONFIG,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });

  for (const sec of DEFAULT_SECTIONS) {
    const { id, ...rest } = sec;
    batch.set(doc(db, 'sections', clampId(id)), {
      ...rest,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  }

  for (const item of DEFAULT_GALLERY_ITEMS) {
    const { id, ...rest } = item;
    batch.set(doc(db, 'gallery', clampId(id)), {
      ...rest,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  }

  for (const item of DEFAULT_NEWS_ITEMS) {
    const { id, ...rest } = item;
    batch.set(doc(db, 'news', clampId(id)), {
      ...rest,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_config/main');
  }
}

export async function saveSiteConfig(config: SiteConfig): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');

  const payload = {
    schoolName: clampStr(config.schoolName, 120, DEFAULT_SITE_CONFIG.schoolName),
    shortName: clampStr(config.shortName, 40, DEFAULT_SITE_CONFIG.shortName),
    address: clampStr(config.address, 200, DEFAULT_SITE_CONFIG.address),
    postalAddress: clampStr(config.postalAddress, 200, DEFAULT_SITE_CONFIG.postalAddress),
    facebookUrl: clampStr(config.facebookUrl, 300),
    facebookHandle: clampStr(config.facebookHandle, 80),
    mapsUrl: clampStr(config.mapsUrl, 400),
    motto: clampStr(config.motto, 120, DEFAULT_SITE_CONFIG.motto),
    emblemCaption: clampStr(config.emblemCaption, 120, DEFAULT_SITE_CONFIG.emblemCaption),
    logoUrl: clampStr(config.logoUrl, 500, DEFAULT_SITE_CONFIG.logoUrl),
    heroTagline: clampStr(config.heroTagline, 120, DEFAULT_SITE_CONFIG.heroTagline),
    heroHeadline: clampStr(config.heroHeadline, 120, DEFAULT_SITE_CONFIG.heroHeadline),
    heroEmphasis: clampStr(config.heroEmphasis, 80, DEFAULT_SITE_CONFIG.heroEmphasis),
    heroDescription: clampStr(config.heroDescription, 500, DEFAULT_SITE_CONFIG.heroDescription),
    heroPrimaryCtaLabel: clampStr(config.heroPrimaryCtaLabel, 60, 'Discover HHCA'),
    heroPrimaryCtaTarget: clampStr(config.heroPrimaryCtaTarget, 200, '#about'),
    heroSecondaryCtaLabel: clampStr(config.heroSecondaryCtaLabel, 60, 'Admissions'),
    heroSecondaryCtaTarget: clampStr(config.heroSecondaryCtaTarget, 200, '#admissions'),
    heroImageUrl: clampStr(config.heroImageUrl, 500, DEFAULT_SITE_CONFIG.heroImageUrl),
    announcementKicker: clampStr(config.announcementKicker, 120, 'OFFICIAL SCHOOL ANNOUNCEMENTS'),
    announcementTitle: clampStr(config.announcementTitle, 160, 'Important updates from HHCA'),
    announcementBody: clampStr(config.announcementBody, 600, DEFAULT_SITE_CONFIG.announcementBody),
    announcementCtaLabel: clampStr(config.announcementCtaLabel, 60, 'View announcements'),
    announcementCtaUrl: clampStr(config.announcementCtaUrl, 300, DEFAULT_SITE_CONFIG.facebookUrl),
    studentLifeImageUrl: clampStr(config.studentLifeImageUrl, 500),
    studentLifeCaption: clampStr(config.studentLifeCaption, 200),
    gaMeasurementId: sanitizeGaId(config.gaMeasurementId),
    cloudinaryCloudName: sanitizeSlugToken(config.cloudinaryCloudName, 80),
    cloudinaryUploadPreset: sanitizeSlugToken(config.cloudinaryUploadPreset, 80),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  try {
    await setDoc(doc(db, 'site_config', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site_config/main');
  }
}

export async function upsertSection(section: PageSection, isNew: boolean): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');

  const safeId = clampId(section.id);
  const items = Array.isArray(section.items)
    ? section.items.slice(0, 12).map((item, idx) => ({
        id: clampStr(item.id, 64, `item_${idx + 1}`),
        title: clampStr(item.title, 160),
        subtitle: clampStr(item.subtitle, 160),
        description: clampStr(item.description, 1200),
        value: clampStr(item.value, 40),
        label: clampStr(item.label, 80),
      }))
    : [];

  const basePayload = {
    sectionKey: clampId(section.sectionKey || safeId).slice(0, 64),
    layoutType: section.layoutType,
    order: Math.max(0, Math.min(1000, Number(section.order) || 0)),
    visible: Boolean(section.visible),
    isCustom: Boolean(section.isCustom),
    kicker: clampStr(section.kicker, 120),
    title: clampStr(section.title, 160, 'Untitled Section'),
    titleEmphasis: clampStr(section.titleEmphasis, 100),
    leadText: clampStr(section.leadText, 600),
    bodyText: clampStr(section.bodyText, 3000),
    noteText: clampStr(section.noteText, 500),
    ctaLabel: clampStr(section.ctaLabel, 80),
    ctaHref: clampStr(section.ctaHref, 400),
    secondaryCtaLabel: clampStr(section.secondaryCtaLabel, 80),
    secondaryCtaHref: clampStr(section.secondaryCtaHref, 400),
    imageUrl: clampStr(section.imageUrl, 500),
    imageCaption: clampStr(section.imageCaption, 200),
    items,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  try {
    const ref = doc(db, 'sections', safeId);
    const snap = await getDoc(ref);
    if (!snap.exists() || isNew) {
      await setDoc(ref, {
        ...basePayload,
        createdAt: snap.exists() ? snap.data().createdAt : serverTimestamp(),
      });
    } else {
      await updateDoc(ref, basePayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `sections/${safeId}`);
  }
}

export async function removeSection(sectionId: string): Promise<void> {
  const safeId = clampId(sectionId);
  try {
    await deleteDoc(doc(db, 'sections', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `sections/${safeId}`);
  }
}

export async function upsertGalleryItem(item: GalleryItem): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');
  const safeId = clampId(item.id);
  const payload = {
    date: clampDate(item.date),
    category: clampStr(item.category, 50, 'Campus'),
    caption: clampStr(item.caption, 400, 'Campus photo'),
    alt: clampStr(item.alt, 240),
    imageUrl: clampStr(item.imageUrl, 500),
    videoUrl: clampStr(item.videoUrl, 500),
    featured: Boolean(item.featured),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  try {
    const ref = doc(db, 'gallery', safeId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `gallery/${safeId}`);
  }
}

export async function removeGalleryItem(itemId: string): Promise<void> {
  const safeId = clampId(itemId);
  try {
    await deleteDoc(doc(db, 'gallery', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gallery/${safeId}`);
  }
}

export async function upsertNewsItem(item: NewsItem): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required.');
  const safeId = clampId(item.id);
  const payload = {
    date: clampDate(item.date),
    category: clampStr(item.category, 50, 'Announcement'),
    title: clampStr(item.title, 180, 'School Update'),
    caption: clampStr(item.caption, 1500, 'Details coming soon.'),
    alt: clampStr(item.alt, 240),
    imageUrl: clampStr(item.imageUrl, 500),
    facebookUrl: clampStr(item.facebookUrl, 500),
    videoUrl: clampStr(item.videoUrl, 500),
    pinned: Boolean(item.pinned),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  try {
    const ref = doc(db, 'news', safeId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `news/${safeId}`);
  }
}

export async function removeNewsItem(itemId: string): Promise<void> {
  const safeId = clampId(itemId);
  try {
    await deleteDoc(doc(db, 'news', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `news/${safeId}`);
  }
}

export async function submitPublicInquiry(input: {
  parentName: string;
  studentName: string;
  email: string;
  phone: string;
  gradeLevel: string;
  inquiryType: 'Admissions' | 'General' | 'Campus Visit';
  message: string;
}): Promise<string> {
  const id = `inq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const payload = {
    parentName: clampStr(input.parentName, 120),
    studentName: clampStr(input.studentName, 120),
    email: clampStr(input.email, 160),
    phone: clampStr(input.phone, 40),
    gradeLevel: clampStr(input.gradeLevel, 60, 'Undecided'),
    inquiryType: input.inquiryType,
    message: clampStr(input.message, 1500),
    status: 'new',
    adminNotes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'inquiries', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `inquiries/${id}`);
  }
}

export async function fetchInquiries(): Promise<InquiryItem[]> {
  try {
    const q = query(
      collection(db, 'inquiries'),
      where('status', 'in', ['new', 'contacted', 'enrolled', 'archived']),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<InquiryItem, 'id'>),
      }))
      .sort((a, b) => {
        const ta = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        const tb = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        return tb - ta;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inquiries');
  }
}

export async function updateInquiry(
  inquiryId: string,
  status: InquiryStatus,
  adminNotes: string
): Promise<void> {
  const safeId = clampId(inquiryId);
  try {
    await updateDoc(doc(db, 'inquiries', safeId), {
      status,
      adminNotes: clampStr(adminNotes, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${safeId}`);
  }
}

export async function removeInquiry(inquiryId: string): Promise<void> {
  const safeId = clampId(inquiryId);
  try {
    await deleteDoc(doc(db, 'inquiries', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `inquiries/${safeId}`);
  }
}

export async function fetchAdminUsers(): Promise<AdminUserRecord[]> {
  try {
    const q = query(
      collection(db, 'admins'),
      where('role', 'in', ['admin', 'moderator']),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => ({
      id: docSnap.id,
      ...(docSnap.data() as Omit<AdminUserRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export async function addAdminUser(
  uid: string,
  email: string,
  displayName: string,
  role: StaffRole = 'admin'
): Promise<void> {
  const currentUid = auth.currentUser?.uid;
  if (!currentUid) throw new Error('Authentication required.');
  const safeUid = clampId(uid);
  try {
    await setDoc(doc(db, 'admins', safeUid), {
      email: clampStr(email, 160),
      displayName: clampStr(displayName, 120, email),
      role,
      addedBy: currentUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `admins/${safeUid}`);
  }
}

export async function updateStaffMemberRole(uid: string, role: StaffRole): Promise<void> {
  const safeUid = clampId(uid);
  try {
    await updateDoc(doc(db, 'admins', safeUid), { role });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `admins/${safeUid}`);
  }
}

export async function updateOwnStaffDisplayName(
  uid: string,
  displayName: string,
  email: string,
  createIfAdminMissing = false
): Promise<void> {
  const safeUid = clampId(uid);
  const cleanName = clampStr(displayName, 120);
  if (!cleanName) throw new Error('Display name cannot be empty.');
  const ref = doc(db, 'admins', safeUid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, { displayName: cleanName });
    } else if (createIfAdminMissing) {
      await setDoc(ref, {
        email: clampStr(email, 160),
        displayName: cleanName,
        role: 'admin',
        addedBy: safeUid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `admins/${safeUid}`);
  }
}

export async function removeAdminUser(uid: string): Promise<void> {
  const safeUid = clampId(uid);
  try {
    await deleteDoc(doc(db, 'admins', safeUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${safeUid}`);
  }
}

export async function fetchMyAccessRequest(uid: string): Promise<AccessRequestRecord | null> {
  const safeUid = clampId(uid);
  try {
    const snap = await getDoc(doc(db, 'access_requests', safeUid));
    if (!snap.exists()) return null;
    return {
      id: snap.id,
      ...(snap.data() as Omit<AccessRequestRecord, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `access_requests/${safeUid}`);
  }
}

export async function fetchAccessRequests(): Promise<AccessRequestRecord[]> {
  try {
    const q = query(
      collection(db, 'access_requests'),
      where('status', 'in', ['pending', 'approved', 'declined']),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<AccessRequestRecord, 'id'>),
      }))
      .sort((a, b) => {
        const ta = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        const tb = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        return tb - ta;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'access_requests');
  }
}

export async function submitAccessRequest(input: {
  displayName: string;
  requestedRole: StaffRole;
  note: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Signed-in user email is required to request access.');
  }
  const safeUid = clampId(user.uid);
  const ref = doc(db, 'access_requests', safeUid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists() && snap.data().status === 'declined') {
      await updateDoc(ref, {
        displayName: clampStr(input.displayName, 120, user.email),
        requestedRole: input.requestedRole,
        note: clampStr(input.note, 300),
        status: 'pending',
        reviewedBy: '',
        updatedAt: serverTimestamp(),
      });
    } else if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email: clampStr(user.email, 160),
        displayName: clampStr(input.displayName, 120, user.email),
        requestedRole: input.requestedRole,
        note: clampStr(input.note, 300),
        status: 'pending',
        reviewedBy: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `access_requests/${safeUid}`);
  }
}

export async function reviewAccessRequest(
  req: AccessRequestRecord,
  decision: 'approved' | 'declined',
  finalRole: StaffRole
): Promise<void> {
  const currentUid = auth.currentUser?.uid;
  if (!currentUid) throw new Error('Authentication required.');
  const safeUid = clampId(req.uid || req.id);
  const reqRef = doc(db, 'access_requests', safeUid);
  const adminRef = doc(db, 'admins', safeUid);

  try {
    const batch = writeBatch(db);
    if (decision === 'approved') {
      const existingAdmin = await getDoc(adminRef);
      if (existingAdmin.exists()) {
        batch.update(adminRef, {
          displayName: clampStr(req.displayName, 120, req.email),
          role: finalRole,
        });
      } else {
        batch.set(adminRef, {
          email: clampStr(req.email, 160),
          displayName: clampStr(req.displayName, 120, req.email),
          role: finalRole,
          addedBy: currentUid,
          createdAt: serverTimestamp(),
        });
      }
      batch.update(reqRef, {
        status: 'approved',
        requestedRole: finalRole,
        reviewedBy: currentUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(reqRef, {
        status: 'declined',
        reviewedBy: currentUid,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `access_requests/${safeUid}`);
  }
}

export function getManilaDateKey(date = new Date()): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
    if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) return formatted;
  } catch {
    // fallback below
  }
  return date.toISOString().slice(0, 10);
}

export async function recordSiteAnalyticsDelta(
  dateKey: string,
  delta: Partial<Record<'visits' | AnalyticsSectionKey, boolean>>
): Promise<void> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
  const hasAny = Object.values(delta).some(Boolean);
  if (!hasAny) return;

  try {
    await setDoc(
      doc(db, 'site_analytics', dateKey),
      {
        date: dateKey,
        visits: increment(delta.visits ? 1 : 0),
        homeViews: increment(delta.home ? 1 : 0),
        aboutViews: increment(delta.about ? 1 : 0),
        academicsViews: increment(delta.academics ? 1 : 0),
        admissionsViews: increment(delta.admissions ? 1 : 0),
        campusViews: increment(delta.campus ? 1 : 0),
        newsViews: increment(delta.news ? 1 : 0),
        contactViews: increment(delta.contact ? 1 : 0),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Never interrupt public visitor browsing if offline or blocked by browser extensions
  }
}

export async function fetchSiteAnalyticsDays(): Promise<SiteAnalyticsDay[]> {
  try {
    const q = query(
      collection(db, 'site_analytics'),
      where('visits', '>=', 0),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => docSnap.data() as SiteAnalyticsDay)
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.date))
      .sort((a, b) => a.date.localeCompare(b.date));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'site_analytics');
  }
}

const LOG_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export async function recordActivityLog(input: {
  actorName: string;
  actorRole: StaffRole;
  category: ActivityLogCategory;
  action: string;
  target?: string;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  try {
    await setDoc(doc(db, 'activity_logs', logId), {
      actorUid: uid,
      actorName: clampStr(input.actorName, 120, 'Staff Member'),
      actorRole: input.actorRole,
      category: input.category,
      action: clampStr(input.action, 80, 'Updated content'),
      target: clampStr(input.target ?? '', 160),
      expiresAt: Timestamp.fromMillis(Date.now() + LOG_TTL_MS),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Activity log skipped:', err);
  }
}

export async function fetchAndPruneActivityLogs(): Promise<{
  logs: ActivityLogRecord[];
  prunedCount: number;
}> {
  try {
    const q = query(
      collection(db, 'activity_logs'),
      where('category', 'in', ['settings', 'content', 'gallery', 'news', 'inquiries', 'team']),
      limit(100)
    );
    const snap = await getDocs(q);
    const nowMs = Date.now();
    const active: ActivityLogRecord[] = [];
    const expiredIds: string[] = [];

    for (const docSnap of snap.docs) {
      const data = docSnap.data() as Omit<ActivityLogRecord, 'id'>;
      const expSec = (data.expiresAt as { seconds?: number } | undefined)?.seconds;
      const createdSec = (data.createdAt as { seconds?: number } | undefined)?.seconds;
      const expMs =
        typeof expSec === 'number'
          ? expSec * 1000
          : typeof createdSec === 'number'
            ? createdSec * 1000 + LOG_TTL_MS
            : nowMs + LOG_TTL_MS;

      if (expMs <= nowMs) {
        expiredIds.push(docSnap.id);
      } else {
        active.push({ id: docSnap.id, ...data });
      }
    }

    if (expiredIds.length > 0) {
      const batch = writeBatch(db);
      for (const id of expiredIds.slice(0, 50)) {
        batch.delete(doc(db, 'activity_logs', id));
      }
      await batch.commit();
    }

    active.sort((a, b) => {
      const ta = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
      const tb = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
      return tb - ta;
    });

    return { logs: active, prunedCount: expiredIds.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'activity_logs');
  }
}
