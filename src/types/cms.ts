export interface SiteConfig {
  schoolName: string;
  shortName: string;
  address: string;
  postalAddress: string;
  facebookUrl: string;
  facebookHandle: string;
  mapsUrl: string;
  motto: string;
  emblemCaption: string;
  logoUrl: string;
  heroTagline: string;
  heroHeadline: string;
  heroEmphasis: string;
  heroDescription: string;
  heroPrimaryCtaLabel: string;
  heroPrimaryCtaTarget: string;
  heroSecondaryCtaLabel: string;
  heroSecondaryCtaTarget: string;
  heroImageUrl: string;
  announcementKicker: string;
  announcementTitle: string;
  announcementBody: string;
  announcementCtaLabel: string;
  announcementCtaUrl: string;
  studentLifeImageUrl: string;
  studentLifeCaption: string;
  gaMeasurementId: string;
  cloudinaryCloudName: string;
  cloudinaryUploadPreset: string;
}

export type SectionLayoutType =
  | 'editorial-about'
  | 'stats-band'
  | 'feature-cards'
  | 'split-panel'
  | 'dark-showcase'
  | 'announcement-banner'
  | 'contact-grid'
  | 'custom-text-image'
  | 'custom-cards'
  | 'custom-faq';

export interface SectionSubItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  value: string;
  label: string;
}

export interface PageSection {
  id: string;
  sectionKey: string;
  layoutType: SectionLayoutType;
  order: number;
  visible: boolean;
  isCustom: boolean;
  kicker: string;
  title: string;
  titleEmphasis: string;
  leadText: string;
  bodyText: string;
  noteText: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  imageUrl: string;
  imageCaption: string;
  items: SectionSubItem[];
}

export interface GalleryItem {
  id: string;
  date: string;
  category: string;
  caption: string;
  alt: string;
  imageUrl: string;
  videoUrl: string;
  featured: boolean;
}

export interface NewsItem {
  id: string;
  date: string;
  category: string;
  title: string;
  caption: string;
  alt: string;
  imageUrl: string;
  facebookUrl: string;
  videoUrl: string;
  pinned: boolean;
}

export type InquiryStatus = 'new' | 'contacted' | 'enrolled' | 'archived';

export interface InquiryItem {
  id: string;
  parentName: string;
  studentName: string;
  email: string;
  phone: string;
  gradeLevel: string;
  inquiryType: 'Admissions' | 'General' | 'Campus Visit';
  message: string;
  status: InquiryStatus;
  adminNotes: string;
  createdAt?: unknown;
}

export type StaffRole = 'admin' | 'moderator';

export interface AdminUserRecord {
  id: string;
  email: string;
  displayName: string;
  role: StaffRole;
  addedBy: string;
  createdAt?: unknown;
}

export type AccessRequestStatus = 'pending' | 'approved' | 'declined';

export interface AccessRequestRecord {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  requestedRole: StaffRole;
  note: string;
  status: AccessRequestStatus;
  reviewedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AnalyticsSectionKey =
  | 'home'
  | 'about'
  | 'academics'
  | 'admissions'
  | 'campus'
  | 'news'
  | 'contact';

export interface SiteAnalyticsDay {
  date: string;
  visits: number;
  homeViews: number;
  aboutViews: number;
  academicsViews: number;
  admissionsViews: number;
  campusViews: number;
  newsViews: number;
  contactViews: number;
  updatedAt?: unknown;
}

export type ActivityLogCategory =
  | 'settings'
  | 'content'
  | 'gallery'
  | 'news'
  | 'inquiries'
  | 'team';

export interface ActivityLogRecord {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: StaffRole;
  category: ActivityLogCategory;
  action: string;
  target: string;
  expiresAt?: unknown;
  createdAt?: unknown;
}
