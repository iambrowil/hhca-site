import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  Check,
  ChevronDown,
  Database,
  Eye,
  EyeOff,
  FileText,
  History,
  Image as ImageIcon,
  Inbox,
  LayoutList,
  LogOut,
  Moon,
  Newspaper,
  Plus,
  Save,
  Settings,
  Sun,
  Trash2,
  UserCheck,
  UserCircle2,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useCms } from '../../context/CmsContext';
import {
  addAdminUser,
  fetchAccessRequests,
  fetchAdminUsers,
  fetchAndPruneActivityLogs,
  fetchInquiries,
  fetchSiteAnalyticsDays,
  initializeDefaultCmsInFirestore,
  recordActivityLog,
  removeAdminUser,
  removeGalleryItem,
  removeInquiry,
  removeNewsItem,
  removeSection,
  reviewAccessRequest,
  saveSiteConfig,
  updateInquiry,
  updateStaffMemberRole,
  upsertGalleryItem,
  upsertNewsItem,
  upsertSection,
} from '../../services/cmsService';
import type {
  AccessRequestRecord,
  ActivityLogCategory,
  ActivityLogRecord,
  AdminUserRecord,
  GalleryItem,
  InquiryItem,
  InquiryStatus,
  NewsItem,
  PageSection,
  SectionLayoutType,
  SectionSubItem,
  SiteAnalyticsDay,
  SiteConfig,
  StaffRole,
} from '../../types/cms';
import { ResilientImage } from '../ResilientImage';
import { AdminActivityLogPanel } from './AdminActivityLogPanel';
import { AdminAnalyticsPanel } from './AdminAnalyticsPanel';
import { AdminAuthGate } from './AdminAuthGate';
import { AdminProfilePanel } from './AdminProfilePanel';
import { ImagePickerField } from './ImagePickerField';

type AdminTab =
  | 'overview'
  | 'analytics'
  | 'identity'
  | 'sections'
  | 'gallery'
  | 'news'
  | 'admins'
  | 'history'
  | 'profile';

interface AdminConsoleProps {
  onExitAdmin: () => void;
}

export function AdminConsole({ onExitAdmin }: AdminConsoleProps) {
  const {
    authReady,
    user,
    staffRole,
    staffProfile,
    isAdmin,
    isStaff,
    hasRemoteConfig,
    siteConfig,
    sections,
    gallery,
    news,
    refreshData,
    logout,
  } = useCms();

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('hhca_admin_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('hhca_admin_theme', next ? 'dark' : 'light');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Draft SiteConfig
  const [configDraft, setConfigDraft] = useState<SiteConfig>(siteConfig);
  useEffect(() => {
    setConfigDraft(siteConfig);
  }, [siteConfig]);

  // Admin-only collections: Inquiries, Traffic Analytics, Team Roster, Access Requests & 30d Activity Logs
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [trafficDays, setTrafficDays] = useState<SiteAnalyticsDay[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogRecord[]>([]);
  const [prunedLogsCount, setPrunedLogsCount] = useState(0);
  const [inquiryFilter, setInquiryFilter] = useState<'all' | InquiryStatus>('all');
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [accessRequests, setAccessRequests] = useState<AccessRequestRecord[]>([]);
  const [pendingRoleDrafts, setPendingRoleDrafts] = useState<Record<string, StaffRole>>({});
  const [showManualAdd, setShowManualAdd] = useState(false);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<StaffRole>('moderator');

  // Section, Gallery & News editors
  const [editingSection, setEditingSection] = useState<PageSection | null>(null);
  const [isNewSection, setIsNewSection] = useState(false);
  const [editingGallery, setEditingGallery] = useState<GalleryItem | null>(null);
  const [editingNews, setEditingNews] = useState<NewsItem | null>(null);

  // Close profile dropdown on outside click or Escape
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  // Ensure moderators cannot stay on admin-only tabs
  useEffect(() => {
    if (!isAdmin && ['analytics', 'identity', 'sections', 'admins', 'history'].includes(activeTab)) {
      setActiveTab('overview');
    }
  }, [isAdmin, activeTab]);

  const notify = (msg: string) => {
    setErrorMsg(null);
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3500);
  };

  const logAction = useCallback(
    (category: ActivityLogCategory, action: string, target = '') => {
      const actorName =
        staffProfile?.displayName ||
        user?.displayName ||
        user?.email?.split('@')[0] ||
        'Staff Member';
      const actorRole: StaffRole = staffRole === 'admin' ? 'admin' : 'moderator';
      void recordActivityLog({ actorName, actorRole, category, action, target });
    },
    [staffProfile?.displayName, staffRole, user?.displayName, user?.email]
  );

  const loadAdminOnlyCollections = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [inqList, admList, reqList, analyticsList, logResult] = await Promise.all([
        fetchInquiries(),
        fetchAdminUsers(),
        fetchAccessRequests(),
        fetchSiteAnalyticsDays(),
        fetchAndPruneActivityLogs(),
      ]);
      setInquiries(inqList);
      setAdminUsers(admList);
      setAccessRequests(reqList);
      setTrafficDays(analyticsList);
      setActivityLogs(logResult.logs);
      setPrunedLogsCount(logResult.prunedCount);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load admin records.');
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady && isAdmin) {
      loadAdminOnlyCollections();
    }
  }, [authReady, isAdmin, loadAdminOnlyCollections]);

  const handleInitDatabase = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await initializeDefaultCmsInFirestore();
      logAction('settings', 'Initialized default site content', 'HHCA Live Site');
      await Promise.all([refreshData(isAdmin), loadAdminOnlyCollections()]);
      notify('Live database initialized with HHCA content.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Initialization failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      await saveSiteConfig(configDraft);
      logAction('settings', 'Updated site settings', configDraft.schoolName);
      await Promise.all([refreshData(isAdmin), loadAdminOnlyCollections()]);
      notify('Site identity and integration settings saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save site configuration.');
    } finally {
      setBusy(false);
    }
  };

  const handleMoveSection = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= sections.length) return;
    setBusy(true);
    try {
      const a = sections[index];
      const b = sections[target];
      await Promise.all([
        upsertSection({ ...a, order: b.order }, false),
        upsertSection({ ...b, order: a.order }, false),
      ]);
      logAction('content', 'Reordered page sections', `${a.title} ↔ ${b.title}`);
      await Promise.all([refreshData(isAdmin), loadAdminOnlyCollections()]);
      notify('Section order updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not reorder sections.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSectionVisible = async (sec: PageSection) => {
    setBusy(true);
    try {
      await upsertSection({ ...sec, visible: !sec.visible }, false);
      logAction('content', sec.visible ? 'Hid section' : 'Published section', sec.title);
      await Promise.all([refreshData(isAdmin), loadAdminOnlyCollections()]);
      notify(`${sec.title} is now ${!sec.visible ? 'visible' : 'hidden'}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update visibility.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCustomSection = (layoutType: SectionLayoutType) => {
    const maxOrder = sections.reduce((max, s) => Math.max(max, s.order), 0);
    const id = `custom_${Date.now()}`;
    setIsNewSection(true);
    setEditingSection({
      id,
      sectionKey: id,
      layoutType,
      order: maxOrder + 10,
      visible: true,
      isCustom: true,
      kicker: 'Campus Highlight',
      title: 'New Section Title',
      titleEmphasis: 'at HHCA.',
      leadText: 'Add a short introduction for this section.',
      bodyText: 'Add detailed information, schedules, or highlights here.',
      noteText: '',
      ctaLabel: 'Learn More',
      ctaHref: '#contact',
      secondaryCtaLabel: '',
      secondaryCtaHref: '',
      imageUrl: '/src/assets/images/campus_library_study_1797024988447.jpg',
      imageCaption: 'Holy Heart Christian Academy',
      items:
        layoutType === 'custom-cards' || layoutType === 'custom-faq'
          ? [
              {
                id: 'item_1',
                title: layoutType === 'custom-faq' ? 'Sample Question' : 'Highlight One',
                subtitle: layoutType === 'custom-cards' ? 'Program Detail' : '',
                description: 'Describe this highlight or answer the question clearly.',
                value: '01',
                label: 'Item 1',
              },
            ]
          : [],
    });
  };

  const handleSaveSection = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingSection) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await upsertSection(editingSection, isNewSection);
      logAction(
        'content',
        isNewSection ? 'Created page section' : 'Updated page section',
        editingSection.title
      );
      await Promise.all([refreshData(isAdmin), loadAdminOnlyCollections()]);
      setEditingSection(null);
      setIsNewSection(false);
      notify('Section saved to live website.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save section.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSection = async (secId: string) => {
    const targetTitle = sections.find((s) => s.id === secId)?.title || secId;
    setBusy(true);
    try {
      await removeSection(secId);
      logAction('content', 'Deleted custom section', targetTitle);
      await Promise.all([refreshData(isAdmin), loadAdminOnlyCollections()]);
      notify('Custom section deleted.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete section.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveGallery = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingGallery) return;
    setBusy(true);
    try {
      await upsertGalleryItem(editingGallery);
      logAction('gallery', 'Saved gallery item', editingGallery.caption);
      await Promise.all([refreshData(isAdmin), loadAdminOnlyCollections()]);
      setEditingGallery(null);
      notify('Gallery item saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save gallery item.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteGallery = async (id: string) => {
    const targetCaption = gallery.find((g) => g.id === id)?.caption || id;
    setBusy(true);
    try {
      await removeGalleryItem(id);
      logAction('gallery', 'Removed gallery item', targetCaption);
      await Promise.all([refreshData(isAdmin), loadAdminOnlyCollections()]);
      notify('Gallery item removed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to remove gallery item.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNews = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingNews) return;
    setBusy(true);
    try {
      await upsertNewsItem(editingNews);
      logAction('news', 'Saved news post', editingNews.title);
      await Promise.all([refreshData(isAdmin), loadAdminOnlyCollections()]);
      setEditingNews(null);
      notify('News post saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save news post.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteNews = async (id: string) => {
    const targetTitle = news.find((n) => n.id === id)?.title || id;
    setBusy(true);
    try {
      await removeNewsItem(id);
      logAction('news', 'Deleted news post', targetTitle);
      await Promise.all([refreshData(isAdmin), loadAdminOnlyCollections()]);
      notify('News post deleted.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete news post.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateInquiry = async (id: string, status: InquiryStatus, adminNotes: string) => {
    const parentName = inquiries.find((i) => i.id === id)?.parentName || id;
    setBusy(true);
    try {
      await updateInquiry(id, status, adminNotes);
      logAction('inquiries', `Marked inquiry as ${status}`, parentName);
      await loadAdminOnlyCollections();
      notify('Inquiry status updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update inquiry.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    const parentName = inquiries.find((i) => i.id === id)?.parentName || id;
    setBusy(true);
    try {
      await removeInquiry(id);
      logAction('inquiries', 'Deleted inquiry', parentName);
      await loadAdminOnlyCollections();
      notify('Inquiry deleted.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete inquiry.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
    const label = newAdminName.trim() || newAdminEmail.trim();
    setBusy(true);
    try {
      await addAdminUser(
        newAdminUid.trim(),
        newAdminEmail.trim(),
        newAdminName.trim(),
        newAdminRole
      );
      logAction('team', `Granted ${newAdminRole} access`, label);
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      setShowManualAdd(false);
      await loadAdminOnlyCollections();
      notify('Staff access granted.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to grant access.');
    } finally {
      setBusy(false);
    }
  };

  const handleReviewRequest = async (
    req: AccessRequestRecord,
    decision: 'approved' | 'declined'
  ) => {
    const finalRole = pendingRoleDrafts[req.id] || req.requestedRole;
    setBusy(true);
    try {
      await reviewAccessRequest(req, decision, finalRole);
      logAction(
        'team',
        decision === 'approved' ? `Approved staff as ${finalRole}` : 'Declined access request',
        req.displayName
      );
      await loadAdminOnlyCollections();
      notify(
        decision === 'approved'
          ? `Approved ${req.displayName} as ${finalRole}.`
          : `Declined access request from ${req.displayName}.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not process request.');
    } finally {
      setBusy(false);
    }
  };

  const handleChangeMemberRole = async (uid: string, nextRole: StaffRole) => {
    const memberName = adminUsers.find((a) => a.id === uid)?.displayName || uid;
    setBusy(true);
    try {
      await updateStaffMemberRole(uid, nextRole);
      logAction('team', `Changed staff role to ${nextRole}`, memberName);
      await loadAdminOnlyCollections();
      notify('Staff role updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update role.');
    } finally {
      setBusy(false);
    }
  };

  const filteredInquiries = useMemo(() => {
    if (inquiryFilter === 'all') return inquiries;
    return inquiries.filter((i) => i.status === inquiryFilter);
  }, [inquiries, inquiryFilter]);

  const pendingRequests = useMemo(
    () => accessRequests.filter((r) => r.status === 'pending'),
    [accessRequests]
  );

  if (!authReady) {
    return (
      <div className={darkMode ? 'dark' : ''}>
        <div className="min-h-screen bg-[#f6f0ed] dark:bg-neutral-950 flex items-center justify-center p-6">
          <p className="text-sm text-[#6f6869] dark:text-neutral-400">
            Checking authentication...
          </p>
        </div>
      </div>
    );
  }

  if (!user || !isStaff) {
    return (
      <AdminAuthGate
        darkMode={darkMode}
        onToggleDark={toggleDarkMode}
        onExitAdmin={onExitAdmin}
      />
    );
  }

  const staffDisplayName =
    staffProfile?.displayName ||
    user.displayName ||
    user.email?.split('@')[0] ||
    'Staff Member';
  const roleLabel = staffRole === 'admin' ? 'Administrator' : 'Moderator';
  const initials = staffDisplayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const ALL_NAV_ITEMS: {
    id: AdminTab;
    label: string;
    icon: typeof Inbox;
    adminOnly?: boolean;
    badgeCount?: number;
  }[] = [
    {
      id: 'overview',
      label: isAdmin ? 'Overview & Inquiries' : 'Overview',
      icon: Inbox,
    },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, adminOnly: true },
    { id: 'identity', label: 'Site Identity & Settings', icon: FileText, adminOnly: true },
    { id: 'sections', label: 'Page Sections', icon: LayoutList, adminOnly: true },
    { id: 'gallery', label: 'Pictures & Gallery', icon: ImageIcon },
    { id: 'news', label: 'News & Updates', icon: Newspaper },
    {
      id: 'admins',
      label: 'Team & Access',
      icon: Users,
      adminOnly: true,
      badgeCount: pendingRequests.length,
    },
    { id: 'history', label: 'Activity Log', icon: History, adminOnly: true },
  ];
  const NAV_ITEMS = ALL_NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  const inputCls =
    'w-full px-3 py-2 text-sm border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950 text-[#201d1e] dark:text-neutral-100';
  const labelCls = 'block text-xs font-semibold text-[#4d4547] dark:text-neutral-300 mb-1';
  const cardCls =
    'bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800';

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-[#f8f5f4] dark:bg-neutral-950 flex flex-col lg:flex-row text-[#201d1e] dark:text-neutral-100 transition-colors">
        {/* Sidebar */}
        <aside className="w-full lg:w-64 bg-white dark:bg-neutral-900 border-b lg:border-b-0 lg:border-r border-[#e9e0dd] dark:border-neutral-800 shrink-0 flex flex-col justify-between">
          <div>
            <div className="p-5 border-b border-[#e9e0dd] dark:border-neutral-800 flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-[0.16em] text-[#880a27] dark:text-rose-400 uppercase">
                  HHCA CMS
                </p>
                <h1 className="font-serif text-lg font-semibold truncate">{staffDisplayName}</h1>
                <p className="text-xs text-[#6f6869] dark:text-neutral-400">{roleLabel}</p>
              </div>
              <button
                type="button"
                onClick={onExitAdmin}
                className="lg:hidden inline-flex items-center gap-1 text-xs font-semibold text-[#880a27] dark:text-rose-400 whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Site</span>
              </button>
            </div>

            <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto" aria-label="Admin sections">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#880a27] text-white'
                        : 'text-[#4d4547] dark:text-neutral-300 hover:bg-[#f6f0ed] dark:hover:bg-neutral-800 hover:text-[#201d1e] dark:hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          active ? 'text-white/90' : 'text-[#880a27] dark:text-rose-400'
                        }`}
                      >
                        {item.badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="hidden lg:block p-4 border-t border-[#e9e0dd] dark:border-neutral-800 space-y-2">
            <button
              type="button"
              onClick={onExitAdmin}
              className="w-full py-2 px-3 border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold hover:border-[#880a27] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>View Live Website</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="w-full py-2 px-3 text-xs font-medium text-[#6f6869] dark:text-neutral-400 hover:text-[#880a27] dark:hover:text-rose-400 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="bg-white dark:bg-neutral-900 border-b border-[#e9e0dd] dark:border-neutral-800 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[#6f6869] dark:text-neutral-400">
              <span>HHCA Website</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-[#201d1e] dark:text-neutral-100">
                {activeTab === 'profile'
                  ? 'Profile & Account Settings'
                  : NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              {statusMsg && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <Check className="w-4 h-4" />
                  <span>{statusMsg}</span>
                </span>
              )}

              <button
                type="button"
                onClick={toggleDarkMode}
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold text-[#4d4547] dark:text-neutral-200 hover:border-[#880a27] cursor-pointer whitespace-nowrap"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{darkMode ? 'Light' : 'Dark'}</span>
              </button>

              {/* Profile & Account Menu */}
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  aria-expanded={profileMenuOpen}
                  className="inline-flex items-center gap-2 px-3 py-1.5 border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-900 hover:border-[#880a27] cursor-pointer whitespace-nowrap"
                >
                  <span className="w-6 h-6 bg-[#880a27] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                    {initials || 'A'}
                  </span>
                  <span className="hidden sm:inline text-xs font-semibold max-w-[130px] truncate">
                    {staffDisplayName}
                  </span>
                  <span className="hidden md:inline text-[11px] text-[#6f6869] dark:text-neutral-400">
                    · {roleLabel}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#6f6869] dark:text-neutral-400" />
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-60 bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 shadow-lg z-40 py-1.5">
                    <div className="px-4 py-2.5 border-b border-[#e9e0dd] dark:border-neutral-800">
                      <p className="text-xs font-semibold truncate">{staffDisplayName}</p>
                      <p className="text-[11px] text-[#6f6869] dark:text-neutral-400 truncate">
                        {user.email} · {roleLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('profile');
                        setProfileMenuOpen(false);
                      }}
                      className="w-full px-4 py-2 text-left text-xs font-medium hover:bg-[#f6f0ed] dark:hover:bg-neutral-800 flex items-center gap-2 cursor-pointer"
                    >
                      <UserCircle2 className="w-3.5 h-3.5 text-[#880a27] dark:text-rose-400" />
                      <span>Admin Profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('profile');
                        setProfileMenuOpen(false);
                      }}
                      className="w-full px-4 py-2 text-left text-xs font-medium hover:bg-[#f6f0ed] dark:hover:bg-neutral-800 flex items-center gap-2 cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5 text-[#880a27] dark:text-rose-400" />
                      <span>Account Settings</span>
                    </button>
                    <div className="my-1 border-t border-[#e9e0dd] dark:border-neutral-800" />
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        logout();
                      }}
                      className="w-full px-4 py-2 text-left text-xs font-semibold text-[#880a27] dark:text-rose-400 hover:bg-[#fff5f7] dark:hover:bg-rose-950/30 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onExitAdmin}
                className="px-4 py-2 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] cursor-pointer whitespace-nowrap"
              >
                Preview Site
              </button>
            </div>
          </header>

          <main className="p-6 max-w-5xl w-full space-y-6">
            {errorMsg && (
              <div
                className="p-4 border border-[#880a27] dark:border-rose-500/50 bg-[#fff5f7] dark:bg-rose-950/30 text-xs text-[#880a27] dark:text-rose-300"
                role="alert"
              >
                {errorMsg}
              </div>
            )}

            {isAdmin && !hasRemoteConfig && (
              <div
                className={`${cardCls} p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
              >
                <div>
                  <p className="text-xs font-semibold text-[#880a27] dark:text-rose-400 uppercase tracking-wider">
                    First-Time Database Setup
                  </p>
                  <p className="mt-1 text-sm text-[#4d4547] dark:text-neutral-300">
                    Your site is currently displaying starter defaults. Initialize Firestore so all
                    sections, photos, and news are stored in your live database.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleInitDatabase}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Database className="w-4 h-4" />
                  <span>{busy ? 'Initializing...' : 'Initialize Live Database'}</span>
                </button>
              </div>
            )}

            {/* OVERVIEW & INQUIRIES */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className={`${cardCls} p-5`}>
                    <p className="text-xs text-[#6f6869] dark:text-neutral-400">Active Sections</p>
                    <p className="mt-2 font-serif text-3xl font-semibold tabular-nums">
                      {sections.filter((s) => s.visible).length}
                    </p>
                  </div>
                  <div className={`${cardCls} p-5`}>
                    <p className="text-xs text-[#6f6869] dark:text-neutral-400">Gallery Entries</p>
                    <p className="mt-2 font-serif text-3xl font-semibold tabular-nums">
                      {gallery.length}
                    </p>
                  </div>
                  <div className={`${cardCls} p-5`}>
                    <p className="text-xs text-[#6f6869] dark:text-neutral-400">News Posts</p>
                    <p className="mt-2 font-serif text-3xl font-semibold tabular-nums">
                      {news.length}
                    </p>
                  </div>
                  {isAdmin ? (
                    <div className={`${cardCls} p-5`}>
                      <p className="text-xs text-[#6f6869] dark:text-neutral-400">New Inquiries</p>
                      <p className="mt-2 font-serif text-3xl font-semibold text-[#880a27] dark:text-rose-400 tabular-nums">
                        {inquiries.filter((i) => i.status === 'new').length}
                      </p>
                    </div>
                  ) : (
                    <div className={`${cardCls} p-5`}>
                      <p className="text-xs text-[#6f6869] dark:text-neutral-400">Your Role</p>
                      <p className="mt-2 font-serif text-2xl font-semibold text-[#880a27] dark:text-rose-400">
                        Moderator
                      </p>
                    </div>
                  )}
                </div>

                {isAdmin ? (
                  <div className={`${cardCls} p-6`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e9e0dd] dark:border-neutral-800">
                      <div>
                        <h2 className="font-serif text-xl font-semibold">
                          Admissions & Contact Inquiries
                        </h2>
                        <p className="text-xs text-[#6f6869] dark:text-neutral-400">
                          Messages submitted through the online inquiry form.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1 bg-[#f6f0ed] dark:bg-neutral-800 p-1 border border-[#e9e0dd] dark:border-neutral-700">
                        {(['all', 'new', 'contacted', 'enrolled', 'archived'] as const).map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setInquiryFilter(st)}
                              className={`px-3 py-1 text-xs font-semibold capitalize cursor-pointer whitespace-nowrap ${
                                inquiryFilter === st
                                  ? 'bg-[#880a27] text-white'
                                  : 'text-[#4d4547] dark:text-neutral-300'
                              }`}
                            >
                              {st}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {filteredInquiries.length === 0 ? (
                      <p className="py-10 text-center text-sm text-[#6f6869] dark:text-neutral-400">
                        No inquiries in this view yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#e9e0dd] dark:divide-neutral-800">
                        {filteredInquiries.map((inq) => (
                          <div key={inq.id} className="py-5 space-y-3">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-2 text-xs text-[#6f6869] dark:text-neutral-400">
                                  <span className="font-semibold text-[#880a27] dark:text-rose-400">
                                    {inq.inquiryType}
                                  </span>
                                  <span>·</span>
                                  <span>{inq.gradeLevel}</span>
                                </div>
                                <h3 className="mt-1 font-serif text-lg font-semibold">
                                  {inq.parentName}{' '}
                                  {inq.studentName && (
                                    <span className="text-sm font-sans font-normal text-[#6f6869] dark:text-neutral-400">
                                      (Student: {inq.studentName})
                                    </span>
                                  )}
                                </h3>
                                <p className="text-xs text-[#6f6869] dark:text-neutral-400 font-mono">
                                  {inq.email} {inq.phone ? `· ${inq.phone}` : ''}
                                </p>
                              </div>

                              <div className="flex items-center gap-2">
                                <select
                                  value={inq.status}
                                  onChange={(e) =>
                                    handleUpdateInquiry(
                                      inq.id,
                                      e.target.value as InquiryStatus,
                                      inq.adminNotes
                                    )
                                  }
                                  aria-label="Update inquiry status"
                                  className="px-2.5 py-1.5 text-xs font-semibold border border-[#e9e0dd] dark:border-neutral-700 bg-[#fffdfc] dark:bg-neutral-950"
                                >
                                  <option value="new">New</option>
                                  <option value="contacted">Contacted</option>
                                  <option value="enrolled">Enrolled</option>
                                  <option value="archived">Archived</option>
                                </select>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteInquiry(inq.id)}
                                  aria-label="Delete inquiry"
                                  className="p-2 text-[#6f6869] dark:text-neutral-400 hover:text-[#880a27] dark:hover:text-rose-400 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                            <p className="text-sm text-[#4d4547] dark:text-neutral-300 bg-[#f6f0ed]/60 dark:bg-neutral-800/50 p-3 border border-[#e9e0dd] dark:border-neutral-800">
                              {inq.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className={`${cardCls} p-6 space-y-4`}>
                    <h2 className="font-serif text-xl font-semibold">
                      Welcome, {staffDisplayName}
                    </h2>
                    <p className="text-sm text-[#6f6869] dark:text-neutral-400 leading-relaxed">
                      As a Moderator, you can publish news posts, update school announcements, and
                      manage campus photos and videos in the gallery.
                    </p>
                    <div className="flex flex-wrap gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setActiveTab('gallery')}
                        className="px-4 py-2.5 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] cursor-pointer whitespace-nowrap"
                      >
                        Manage Pictures & Gallery
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('news')}
                        className="px-4 py-2.5 border border-[#e9e0dd] dark:border-neutral-700 text-xs font-semibold hover:border-[#880a27] cursor-pointer whitespace-nowrap"
                      >
                        Manage News & Updates
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ANALYTICS */}
            {activeTab === 'analytics' && isAdmin && (
              <AdminAnalyticsPanel
                siteConfig={siteConfig}
                sections={sections}
                gallery={gallery}
                news={news}
                inquiries={inquiries}
                trafficDays={trafficDays}
                onOpenIntegrations={() => setActiveTab('identity')}
              />
            )}

            {/* SITE IDENTITY & INTEGRATIONS */}
            {activeTab === 'identity' && isAdmin && (
              <form onSubmit={handleSaveConfig} className={`${cardCls} p-6 space-y-6`}>
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e9e0dd] dark:border-neutral-800 pb-4">
                  <div>
                    <h2 className="font-serif text-2xl font-semibold">
                      Site Identity & Integrations
                    </h2>
                    <p className="text-xs text-[#6f6869] dark:text-neutral-400">
                      Modify school branding, hero headline, banners, Cloudinary uploads, and GA4
                      tracking.
                    </p>
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    <Save className="w-4 h-4" />
                    <span>{busy ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>School Name</label>
                    <input
                      type="text"
                      required
                      value={configDraft.schoolName}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, schoolName: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>School Motto</label>
                    <input
                      type="text"
                      required
                      value={configDraft.motto}
                      onChange={(e) => setConfigDraft({ ...configDraft, motto: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Short Address (Top Bar)</label>
                    <input
                      type="text"
                      required
                      value={configDraft.address}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, address: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Full Postal Address</label>
                    <input
                      type="text"
                      required
                      value={configDraft.postalAddress}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, postalAddress: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Facebook Page URL</label>
                    <input
                      type="url"
                      value={configDraft.facebookUrl}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, facebookUrl: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Facebook Handle</label>
                    <input
                      type="text"
                      value={configDraft.facebookHandle}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, facebookHandle: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                </div>

                <div className="border-t border-[#e9e0dd] dark:border-neutral-800 pt-5 space-y-4">
                  <h3 className="font-serif text-lg font-semibold">Hero Section</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className={labelCls}>Eyebrow Tagline</label>
                      <input
                        type="text"
                        value={configDraft.heroTagline}
                        onChange={(e) =>
                          setConfigDraft({ ...configDraft, heroTagline: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Headline</label>
                      <input
                        type="text"
                        value={configDraft.heroHeadline}
                        onChange={(e) =>
                          setConfigDraft({ ...configDraft, heroHeadline: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Italic Emphasis Word</label>
                      <input
                        type="text"
                        value={configDraft.heroEmphasis}
                        onChange={(e) =>
                          setConfigDraft({ ...configDraft, heroEmphasis: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelCls}>Hero Description</label>
                    <textarea
                      rows={2}
                      value={configDraft.heroDescription}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, heroDescription: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Primary CTA Label</label>
                      <input
                        type="text"
                        value={configDraft.heroPrimaryCtaLabel}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            heroPrimaryCtaLabel: e.target.value,
                          })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Secondary CTA Label</label>
                      <input
                        type="text"
                        value={configDraft.heroSecondaryCtaLabel}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            heroSecondaryCtaLabel: e.target.value,
                          })
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <ImagePickerField
                    label="Hero Background Picture"
                    value={configDraft.heroImageUrl}
                    onChange={(url) => setConfigDraft({ ...configDraft, heroImageUrl: url })}
                  />

                  <ImagePickerField
                    label="School Emblem / Logo"
                    value={configDraft.logoUrl}
                    onChange={(url) => setConfigDraft({ ...configDraft, logoUrl: url })}
                  />
                </div>

                <div className="border-t border-[#e9e0dd] dark:border-neutral-800 pt-5 space-y-4">
                  <h3 className="font-serif text-lg font-semibold">
                    Announcements Banner & Student Life Picture
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Announcement Kicker</label>
                      <input
                        type="text"
                        value={configDraft.announcementKicker}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            announcementKicker: e.target.value,
                          })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Announcement Title</label>
                      <input
                        type="text"
                        value={configDraft.announcementTitle}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            announcementTitle: e.target.value,
                          })
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Announcement Body</label>
                    <textarea
                      rows={2}
                      value={configDraft.announcementBody}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, announcementBody: e.target.value })
                      }
                      className={inputCls}
                    />
                  </div>
                  <ImagePickerField
                    label="Student Life Showcase Picture"
                    value={configDraft.studentLifeImageUrl}
                    onChange={(url) =>
                      setConfigDraft({ ...configDraft, studentLifeImageUrl: url })
                    }
                  />
                </div>

                {/* Integrations: Cloudinary & Google Analytics */}
                <div className="border-t border-[#e9e0dd] dark:border-neutral-800 pt-5 space-y-4">
                  <div>
                    <h3 className="font-serif text-lg font-semibold">
                      Cloud Uploads & Analytics Integrations
                    </h3>
                    <p className="text-xs text-[#6f6869] dark:text-neutral-400">
                      Configure free Cloudinary browser uploads (required for uploading new photos
                      on GitHub Pages) and Google Analytics 4.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className={labelCls}>Cloudinary Cloud Name</label>
                      <input
                        type="text"
                        value={configDraft.cloudinaryCloudName}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            cloudinaryCloudName: e.target.value,
                          })
                        }
                        placeholder="e.g. hhca-media"
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Cloudinary Unsigned Preset</label>
                      <input
                        type="text"
                        value={configDraft.cloudinaryUploadPreset}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            cloudinaryUploadPreset: e.target.value,
                          })
                        }
                        placeholder="e.g. hhca_public_upload"
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Google Analytics 4 ID</label>
                      <input
                        type="text"
                        value={configDraft.gaMeasurementId}
                        onChange={(e) =>
                          setConfigDraft({
                            ...configDraft,
                            gaMeasurementId: e.target.value,
                          })
                        }
                        placeholder="G-XXXXXXXXXX"
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                  </div>
                </div>
              </form>
            )}

            {/* PAGE SECTIONS MANAGER */}
            {activeTab === 'sections' && isAdmin && (
              <div className="space-y-6">
                {!editingSection ? (
                  <div className={`${cardCls} p-6 space-y-5`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e9e0dd] dark:border-neutral-800 pb-4">
                      <div>
                        <h2 className="font-serif text-2xl font-semibold">Page Sections</h2>
                        <p className="text-xs text-[#6f6869] dark:text-neutral-400">
                          Edit text and pictures in any section, reorder sections, hide/show them,
                          or add brand-new custom sections.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleCreateCustomSection('custom-text-image')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Text + Photo</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCreateCustomSection('custom-cards')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#e9e0dd] dark:border-neutral-700 text-xs font-semibold hover:border-[#880a27] cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Cards</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCreateCustomSection('custom-faq')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#e9e0dd] dark:border-neutral-700 text-xs font-semibold hover:border-[#880a27] cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add FAQ</span>
                        </button>
                      </div>
                    </div>

                    <div className="divide-y divide-[#e9e0dd] dark:divide-neutral-800">
                      {sections.map((sec, idx) => (
                        <div
                          key={sec.id}
                          className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs text-[#6f6869] dark:text-neutral-400">
                              <span className="font-mono font-semibold text-[#880a27] dark:text-rose-400 tabular-nums">
                                #{idx + 1}
                              </span>
                              <span>·</span>
                              <span className="font-mono">{sec.layoutType}</span>
                              {!sec.visible && (
                                <>
                                  <span>·</span>
                                  <span className="font-semibold text-[#880a27] dark:text-rose-400">
                                    Hidden
                                  </span>
                                </>
                              )}
                            </div>
                            <h3 className="mt-1 font-serif text-lg font-semibold truncate">
                              {sec.title} {sec.titleEmphasis}
                            </h3>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0 || busy}
                              onClick={() => handleMoveSection(idx, -1)}
                              aria-label="Move section up"
                              className="p-2 border border-[#e9e0dd] dark:border-neutral-700 disabled:opacity-30 hover:border-[#880a27] cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === sections.length - 1 || busy}
                              onClick={() => handleMoveSection(idx, 1)}
                              aria-label="Move section down"
                              className="p-2 border border-[#e9e0dd] dark:border-neutral-700 disabled:opacity-30 hover:border-[#880a27] cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleToggleSectionVisible(sec)}
                              title={sec.visible ? 'Hide section' : 'Show section'}
                              className="p-2 border border-[#e9e0dd] dark:border-neutral-700 hover:border-[#880a27] cursor-pointer"
                            >
                              {sec.visible ? (
                                <Eye className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5 text-[#6f6869] dark:text-neutral-500" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIsNewSection(false);
                                setEditingSection(sec);
                              }}
                              className="px-3.5 py-2 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] cursor-pointer"
                            >
                              Edit
                            </button>
                            {sec.isCustom && (
                              <button
                                type="button"
                                onClick={() => handleDeleteSection(sec.id)}
                                aria-label="Delete custom section"
                                className="p-2 border border-[#e9e0dd] dark:border-neutral-700 text-[#6f6869] dark:text-neutral-400 hover:text-[#880a27] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSaveSection} className={`${cardCls} p-6 space-y-5`}>
                    <div className="flex items-center justify-between border-b border-[#e9e0dd] dark:border-neutral-800 pb-4">
                      <h2 className="font-serif text-2xl font-semibold">
                        {isNewSection ? 'Create New Section' : `Edit: ${editingSection.title}`}
                      </h2>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSection(null);
                            setIsNewSection(false);
                          }}
                          className="px-4 py-2 border border-[#e9e0dd] dark:border-neutral-700 text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={busy}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] cursor-pointer whitespace-nowrap"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{busy ? 'Saving...' : 'Save Section'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className={labelCls}>Section Kicker</label>
                        <input
                          type="text"
                          value={editingSection.kicker}
                          onChange={(e) =>
                            setEditingSection({ ...editingSection, kicker: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Title *</label>
                        <input
                          type="text"
                          required
                          value={editingSection.title}
                          onChange={(e) =>
                            setEditingSection({ ...editingSection, title: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Italic Emphasis Phrase</label>
                        <input
                          type="text"
                          value={editingSection.titleEmphasis}
                          onChange={(e) =>
                            setEditingSection({
                              ...editingSection,
                              titleEmphasis: e.target.value,
                            })
                          }
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelCls}>Lead Text</label>
                      <textarea
                        rows={2}
                        value={editingSection.leadText}
                        onChange={(e) =>
                          setEditingSection({ ...editingSection, leadText: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>

                    <div>
                      <label className={labelCls}>Body Copy</label>
                      <textarea
                        rows={3}
                        value={editingSection.bodyText}
                        onChange={(e) =>
                          setEditingSection({ ...editingSection, bodyText: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>Button Label</label>
                        <input
                          type="text"
                          value={editingSection.ctaLabel}
                          onChange={(e) =>
                            setEditingSection({ ...editingSection, ctaLabel: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Button Target (#section or https://...)</label>
                        <input
                          type="text"
                          value={editingSection.ctaHref}
                          onChange={(e) =>
                            setEditingSection({ ...editingSection, ctaHref: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <ImagePickerField
                      label="Section Picture"
                      value={editingSection.imageUrl}
                      onChange={(url) =>
                        setEditingSection({ ...editingSection, imageUrl: url })
                      }
                    />

                    <div>
                      <label className={labelCls}>Image Caption</label>
                      <input
                        type="text"
                        value={editingSection.imageCaption}
                        onChange={(e) =>
                          setEditingSection({
                            ...editingSection,
                            imageCaption: e.target.value,
                          })
                        }
                        className={inputCls}
                      />
                    </div>

                    {/* Sub-items Editor */}
                    <div className="border-t border-[#e9e0dd] dark:border-neutral-800 pt-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-serif text-lg font-semibold">
                            Cards / Stats / Accordion Panels ({editingSection.items.length}/12)
                          </h3>
                          <p className="text-xs text-[#6f6869] dark:text-neutral-400">
                            Edit Mission/Vision/History, At-a-Glance numbers, Academic pillars, or
                            FAQ entries.
                          </p>
                        </div>
                        {editingSection.items.length < 12 && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextItem: SectionSubItem = {
                                id: `sub_${Date.now()}`,
                                title: 'New Item',
                                subtitle: '',
                                description: '',
                                value: '',
                                label: '',
                              };
                              setEditingSection({
                                ...editingSection,
                                items: [...editingSection.items, nextItem],
                              });
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#e9e0dd] dark:border-neutral-700 text-xs font-semibold hover:border-[#880a27] cursor-pointer whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Item</span>
                          </button>
                        )}
                      </div>

                      {editingSection.items.map((sub, subIdx) => (
                        <div
                          key={sub.id}
                          className="p-4 border border-[#e9e0dd] dark:border-neutral-800 bg-[#f6f0ed]/50 dark:bg-neutral-800/40 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-semibold text-[#880a27] dark:text-rose-400 tabular-nums">
                              Item 0{subIdx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setEditingSection({
                                  ...editingSection,
                                  items: editingSection.items.filter((_, i) => i !== subIdx),
                                })
                              }
                              className="text-xs text-[#6f6869] dark:text-neutral-400 hover:text-[#880a27] cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              type="text"
                              placeholder="Title"
                              value={sub.title}
                              onChange={(e) => {
                                const next = [...editingSection.items];
                                next[subIdx] = { ...sub, title: e.target.value };
                                setEditingSection({ ...editingSection, items: next });
                              }}
                              className={inputCls}
                            />
                            <input
                              type="text"
                              placeholder="Value or Subtitle (e.g. 25:1 or Step 01)"
                              value={
                                editingSection.layoutType === 'stats-band'
                                  ? sub.value
                                  : sub.subtitle
                              }
                              onChange={(e) => {
                                const next = [...editingSection.items];
                                next[subIdx] =
                                  editingSection.layoutType === 'stats-band'
                                    ? { ...sub, value: e.target.value }
                                    : { ...sub, subtitle: e.target.value };
                                setEditingSection({ ...editingSection, items: next });
                              }}
                              className={inputCls}
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              type="text"
                              placeholder="Short Label"
                              value={sub.label}
                              onChange={(e) => {
                                const next = [...editingSection.items];
                                next[subIdx] = { ...sub, label: e.target.value };
                                setEditingSection({ ...editingSection, items: next });
                              }}
                              className={inputCls}
                            />
                          </div>

                          <textarea
                            rows={2}
                            placeholder="Description"
                            value={sub.description}
                            onChange={(e) => {
                              const next = [...editingSection.items];
                              next[subIdx] = { ...sub, description: e.target.value };
                              setEditingSection({ ...editingSection, items: next });
                            }}
                            className={inputCls}
                          />
                        </div>
                      ))}
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* GALLERY MANAGER */}
            {activeTab === 'gallery' && (
              <div className="space-y-6">
                {!editingGallery ? (
                  <div className={`${cardCls} p-6 space-y-5`}>
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e9e0dd] dark:border-neutral-800 pb-4">
                      <div>
                        <h2 className="font-serif text-2xl font-semibold">Pictures & Gallery</h2>
                        <p className="text-xs text-[#6f6869] dark:text-neutral-400">
                          Upload school photos or add YouTube/Facebook video moments.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingGallery({
                            id: `gal_${Date.now()}`,
                            date: new Date().toISOString().slice(0, 10),
                            category: 'Campus',
                            caption: '',
                            alt: '',
                            imageUrl: '',
                            videoUrl: '',
                            featured: false,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Photo / Video</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {gallery.map((item) => (
                        <div
                          key={item.id}
                          className="border border-[#e9e0dd] dark:border-neutral-800 bg-[#fffdfc] dark:bg-neutral-950 flex flex-col"
                        >
                          <div className="aspect-[4/3] bg-[#f6f0ed] dark:bg-neutral-800 overflow-hidden">
                            <ResilientImage
                              src={item.imageUrl}
                              alt={item.alt || item.caption}
                            />
                          </div>
                          <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                            <div>
                              <div className="text-[11px] font-semibold text-[#880a27] dark:text-rose-400 tabular-nums">
                                {item.category} · {item.date}
                              </div>
                              <p className="mt-1 text-xs line-clamp-2">{item.caption}</p>
                            </div>
                            <div className="flex items-center justify-between pt-2 border-t border-[#e9e0dd] dark:border-neutral-800">
                              <button
                                type="button"
                                onClick={() => setEditingGallery(item)}
                                className="text-xs font-semibold text-[#880a27] dark:text-rose-400 hover:underline cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteGallery(item.id)}
                                className="text-xs text-[#6f6869] dark:text-neutral-400 hover:text-[#880a27] cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSaveGallery} className={`${cardCls} p-6 space-y-5`}>
                    <div className="flex items-center justify-between border-b border-[#e9e0dd] dark:border-neutral-800 pb-4">
                      <h2 className="font-serif text-2xl font-semibold">Edit Gallery Item</h2>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingGallery(null)}
                          className="px-4 py-2 border border-[#e9e0dd] dark:border-neutral-700 text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={busy}
                          className="px-4 py-2 bg-[#880a27] text-white text-xs font-semibold cursor-pointer"
                        >
                          {busy ? 'Saving...' : 'Save Item'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>Date (YYYY-MM-DD)</label>
                        <input
                          type="date"
                          required
                          value={editingGallery.date}
                          onChange={(e) =>
                            setEditingGallery({ ...editingGallery, date: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Category</label>
                        <input
                          type="text"
                          required
                          value={editingGallery.category}
                          onChange={(e) =>
                            setEditingGallery({ ...editingGallery, category: e.target.value })
                          }
                          placeholder="Campus, Academics, Events, Chapel"
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <ImagePickerField
                      label="Gallery Photo"
                      value={editingGallery.imageUrl}
                      onChange={(url) =>
                        setEditingGallery({ ...editingGallery, imageUrl: url })
                      }
                    />

                    <div>
                      <label className={labelCls}>Caption *</label>
                      <textarea
                        required
                        rows={2}
                        value={editingGallery.caption}
                        onChange={(e) =>
                          setEditingGallery({ ...editingGallery, caption: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>Accessibility Description (alt text)</label>
                        <input
                          type="text"
                          value={editingGallery.alt}
                          onChange={(e) =>
                            setEditingGallery({ ...editingGallery, alt: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Optional Video URL (YouTube or Facebook)</label>
                        <input
                          type="url"
                          value={editingGallery.videoUrl}
                          onChange={(e) =>
                            setEditingGallery({ ...editingGallery, videoUrl: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* NEWS MANAGER */}
            {activeTab === 'news' && (
              <div className="space-y-6">
                {!editingNews ? (
                  <div className={`${cardCls} p-6 space-y-5`}>
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e9e0dd] dark:border-neutral-800 pb-4">
                      <div>
                        <h2 className="font-serif text-2xl font-semibold">News & Updates</h2>
                        <p className="text-xs text-[#6f6869] dark:text-neutral-400">
                          Publish school announcements, event recaps, and academic updates.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingNews({
                            id: `news_${Date.now()}`,
                            date: new Date().toISOString().slice(0, 10),
                            category: 'Announcement',
                            title: '',
                            caption: '',
                            alt: '',
                            imageUrl: '',
                            facebookUrl: siteConfig.facebookUrl,
                            videoUrl: '',
                            pinned: false,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add News Post</span>
                      </button>
                    </div>

                    <div className="divide-y divide-[#e9e0dd] dark:divide-neutral-800">
                      {news.map((post) => (
                        <div
                          key={post.id}
                          className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <div className="w-20 h-14 bg-[#f6f0ed] dark:bg-neutral-800 border border-[#e9e0dd] dark:border-neutral-700 shrink-0 overflow-hidden">
                              <ResilientImage
                                src={post.imageUrl}
                                alt={post.alt || post.title}
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-[#880a27] dark:text-rose-400 tabular-nums">
                                {post.category} · {post.date}
                                {post.pinned ? ' · Featured' : ''}
                              </div>
                              <h3 className="font-serif text-base font-semibold truncate">
                                {post.title}
                              </h3>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setEditingNews(post)}
                              className="px-3.5 py-2 bg-[#880a27] text-white text-xs font-semibold cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteNews(post.id)}
                              aria-label="Delete news post"
                              className="p-2 border border-[#e9e0dd] dark:border-neutral-700 text-[#6f6869] dark:text-neutral-400 hover:text-[#880a27] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSaveNews} className={`${cardCls} p-6 space-y-5`}>
                    <div className="flex items-center justify-between border-b border-[#e9e0dd] dark:border-neutral-800 pb-4">
                      <h2 className="font-serif text-2xl font-semibold">Edit News Post</h2>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingNews(null)}
                          className="px-4 py-2 border border-[#e9e0dd] dark:border-neutral-700 text-xs font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={busy}
                          className="px-4 py-2 bg-[#880a27] text-white text-xs font-semibold cursor-pointer"
                        >
                          {busy ? 'Publishing...' : 'Save Post'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className={labelCls}>Date (YYYY-MM-DD)</label>
                        <input
                          type="date"
                          required
                          value={editingNews.date}
                          onChange={(e) =>
                            setEditingNews({ ...editingNews, date: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Category</label>
                        <input
                          type="text"
                          required
                          value={editingNews.category}
                          onChange={(e) =>
                            setEditingNews({ ...editingNews, category: e.target.value })
                          }
                          placeholder="Announcement, Admissions, Events"
                          className={inputCls}
                        />
                      </div>
                      <div className="flex items-end pb-2">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editingNews.pinned}
                            onChange={(e) =>
                              setEditingNews({ ...editingNews, pinned: e.target.checked })
                            }
                          />
                          <span>Pin as Featured Post</span>
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className={labelCls}>Headline *</label>
                      <input
                        type="text"
                        required
                        value={editingNews.title}
                        onChange={(e) =>
                          setEditingNews({ ...editingNews, title: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>

                    <div>
                      <label className={labelCls}>Article Content *</label>
                      <textarea
                        required
                        rows={5}
                        value={editingNews.caption}
                        onChange={(e) =>
                          setEditingNews({ ...editingNews, caption: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>

                    <ImagePickerField
                      label="Cover Photo"
                      value={editingNews.imageUrl}
                      onChange={(url) => setEditingNews({ ...editingNews, imageUrl: url })}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>Optional Facebook Post URL</label>
                        <input
                          type="url"
                          value={editingNews.facebookUrl}
                          onChange={(e) =>
                            setEditingNews({ ...editingNews, facebookUrl: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Optional Video URL (YouTube / Facebook)</label>
                        <input
                          type="url"
                          value={editingNews.videoUrl}
                          onChange={(e) =>
                            setEditingNews({ ...editingNews, videoUrl: e.target.value })
                          }
                          className={inputCls}
                        />
                      </div>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* TEAM & ACCESS APPROVALS */}
            {activeTab === 'admins' && isAdmin && (
              <div className="space-y-6">
                {/* Pending Registration Requests */}
                <div className={`${cardCls} p-6 space-y-4`}>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9e0dd] dark:border-neutral-800 pb-4">
                    <div>
                      <h2 className="font-serif text-2xl font-semibold">Access Requests</h2>
                      <p className="text-xs text-[#6f6869] dark:text-neutral-400">
                        Approve or decline staff who registered through the portal.
                      </p>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-[#880a27] dark:text-rose-400 font-semibold">
                      {pendingRequests.length} Pending
                    </span>
                  </div>

                  {pendingRequests.length === 0 ? (
                    <p className="py-4 text-xs text-[#6f6869] dark:text-neutral-400">
                      No pending access requests right now. New staff registrations appear here
                      automatically.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#e9e0dd] dark:divide-neutral-800">
                      {pendingRequests.map((req) => (
                        <div
                          key={req.id}
                          className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-serif text-base font-semibold">
                                {req.displayName}
                              </h3>
                              <span className="text-xs font-mono text-[#6f6869] dark:text-neutral-400">
                                · {req.email}
                              </span>
                            </div>
                            {req.note && (
                              <p className="mt-1 text-xs text-[#4d4547] dark:text-neutral-300">
                                {req.note}
                              </p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <select
                              aria-label="Select approved role"
                              value={pendingRoleDrafts[req.id] || req.requestedRole}
                              onChange={(e) =>
                                setPendingRoleDrafts({
                                  ...pendingRoleDrafts,
                                  [req.id]: e.target.value as StaffRole,
                                })
                              }
                              className="px-2.5 py-2 text-xs font-semibold border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950"
                            >
                              <option value="moderator">Moderator</option>
                              <option value="admin">Administrator</option>
                            </select>

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleReviewRequest(req, 'approved')}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] cursor-pointer whitespace-nowrap"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleReviewRequest(req, 'declined')}
                              className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#e9e0dd] dark:border-neutral-700 text-xs font-semibold hover:border-[#880a27] cursor-pointer whitespace-nowrap"
                            >
                              <UserX className="w-3.5 h-3.5" />
                              <span>Decline</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Active Team Members */}
                <div className={`${cardCls} p-6 space-y-5`}>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9e0dd] dark:border-neutral-800 pb-4">
                    <div>
                      <h2 className="font-serif text-xl font-semibold">
                        Active Admins & Moderators
                      </h2>
                      <p className="text-xs text-[#6f6869] dark:text-neutral-400">
                        Manage permissions for authorized HHCA staff accounts.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowManualAdd((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#e9e0dd] dark:border-neutral-700 text-xs font-semibold hover:border-[#880a27] cursor-pointer whitespace-nowrap"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{showManualAdd ? 'Hide Manual Add' : 'Add by UID'}</span>
                    </button>
                  </div>

                  {showManualAdd && (
                    <form
                      onSubmit={handleAddAdmin}
                      className="p-4 border border-[#e9e0dd] dark:border-neutral-800 bg-[#f6f0ed]/50 dark:bg-neutral-800/40 grid grid-cols-1 sm:grid-cols-5 gap-3"
                    >
                      <input
                        type="text"
                        required
                        value={newAdminUid}
                        onChange={(e) => setNewAdminUid(e.target.value)}
                        placeholder="Firebase User UID"
                        className="px-3 py-2 text-xs border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950 font-mono"
                      />
                      <input
                        type="email"
                        required
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        placeholder="Staff Email"
                        className="px-3 py-2 text-xs border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950"
                      />
                      <input
                        type="text"
                        required
                        value={newAdminName}
                        onChange={(e) => setNewAdminName(e.target.value)}
                        placeholder="Display Name"
                        className="px-3 py-2 text-xs border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950"
                      />
                      <select
                        value={newAdminRole}
                        onChange={(e) => setNewAdminRole(e.target.value as StaffRole)}
                        className="px-3 py-2 text-xs border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950"
                      >
                        <option value="moderator">Moderator</option>
                        <option value="admin">Administrator</option>
                      </select>
                      <button
                        type="submit"
                        disabled={busy}
                        className="px-4 py-2 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] cursor-pointer whitespace-nowrap"
                      >
                        Grant Access
                      </button>
                    </form>
                  )}

                  {adminUsers.length === 0 ? (
                    <p className="py-4 text-xs text-[#6f6869] dark:text-neutral-400">
                      No additional staff records have been added yet. Approved admins and
                      moderators will be listed here with their names and roles.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#e9e0dd] dark:divide-neutral-800">
                      {adminUsers.map((adm) => {
                        const isSelf = adm.id === user.uid;
                        return (
                          <div
                            key={adm.id}
                            className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-semibold text-sm">{adm.displayName}</span>
                              {isSelf && (
                                <span className="ml-2 text-[11px] text-[#880a27] dark:text-rose-400 font-semibold">
                                  (You)
                                </span>
                              )}
                              <div className="mt-0.5 text-[#6f6869] dark:text-neutral-400 font-mono">
                                {adm.email}
                              </div>
                            </div>

                            <div className="flex items-center gap-2.5">
                              <select
                                aria-label={`Role for ${adm.displayName}`}
                                disabled={busy || isSelf}
                                value={adm.role}
                                onChange={(e) =>
                                  handleChangeMemberRole(adm.id, e.target.value as StaffRole)
                                }
                                className="px-2.5 py-1.5 text-xs font-semibold border border-[#e9e0dd] dark:border-neutral-700 bg-white dark:bg-neutral-950 disabled:opacity-60"
                              >
                                <option value="admin">Administrator</option>
                                <option value="moderator">Moderator</option>
                              </select>

                              {!isSelf && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={async () => {
                                    await removeAdminUser(adm.id);
                                    logAction('team', 'Revoked staff access', adm.displayName);
                                    await loadAdminOnlyCollections();
                                    notify('Access revoked.');
                                  }}
                                  className="text-xs font-semibold text-[#880a27] dark:text-rose-400 hover:underline cursor-pointer"
                                >
                                  Revoke
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 30-DAY ACTIVITY HISTORY LOG */}
            {activeTab === 'history' && isAdmin && (
              <AdminActivityLogPanel
                logs={activityLogs}
                prunedCount={prunedLogsCount}
                busy={busy}
                onRefresh={loadAdminOnlyCollections}
              />
            )}

            {/* PROFILE & ACCOUNT SETTINGS */}
            {activeTab === 'profile' && (
              <AdminProfilePanel
                darkMode={darkMode}
                onToggleDark={toggleDarkMode}
                onNotify={notify}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
