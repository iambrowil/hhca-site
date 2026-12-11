import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Database,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Inbox,
  LayoutList,
  LogOut,
  Newspaper,
  Plus,
  Save,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useCms } from '../../context/CmsContext';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../../firebase';
import {
  addAdminUser,
  fetchAdminUsers,
  fetchInquiries,
  initializeDefaultCmsInFirestore,
  removeAdminUser,
  removeGalleryItem,
  removeInquiry,
  removeNewsItem,
  removeSection,
  saveSiteConfig,
  updateInquiry,
  upsertGalleryItem,
  upsertNewsItem,
  upsertSection,
} from '../../services/cmsService';
import type {
  AdminUserRecord,
  GalleryItem,
  InquiryItem,
  InquiryStatus,
  NewsItem,
  PageSection,
  SectionLayoutType,
  SectionSubItem,
  SiteConfig,
} from '../../types/cms';
import { ResilientImage } from '../ResilientImage';
import { ImagePickerField } from './ImagePickerField';

type AdminTab = 'overview' | 'identity' | 'sections' | 'gallery' | 'news' | 'admins';

interface AdminConsoleProps {
  onExitAdmin: () => void;
}

export function AdminConsole({ onExitAdmin }: AdminConsoleProps) {
  const {
    authReady,
    user,
    isAdmin,
    hasRemoteConfig,
    siteConfig,
    sections,
    gallery,
    news,
    refreshData,
    signIn,
    logout,
  } = useCms();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Draft SiteConfig
  const [configDraft, setConfigDraft] = useState<SiteConfig>(siteConfig);
  useEffect(() => {
    setConfigDraft(siteConfig);
  }, [siteConfig]);

  // Inquiries & Admins
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [inquiryFilter, setInquiryFilter] = useState<'all' | InquiryStatus>('all');
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');

  // Section Editor
  const [editingSection, setEditingSection] = useState<PageSection | null>(null);
  const [isNewSection, setIsNewSection] = useState(false);

  // Gallery Editor
  const [editingGallery, setEditingGallery] = useState<GalleryItem | null>(null);

  // News Editor
  const [editingNews, setEditingNews] = useState<NewsItem | null>(null);

  const notify = (msg: string) => {
    setErrorMsg(null);
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3500);
  };

  const loadAdminOnlyCollections = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [inqList, admList] = await Promise.all([fetchInquiries(), fetchAdminUsers()]);
      setInquiries(inqList);
      setAdminUsers(admList);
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
      await refreshData(true);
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
      await refreshData(true);
      notify('Site identity, hero, and banners saved.');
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
      await refreshData(true);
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
      await refreshData(true);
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
      await refreshData(true);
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
    setBusy(true);
    try {
      await removeSection(secId);
      await refreshData(true);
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
      await refreshData(true);
      setEditingGallery(null);
      notify('Gallery item saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save gallery item.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteGallery = async (id: string) => {
    setBusy(true);
    try {
      await removeGalleryItem(id);
      await refreshData(true);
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
      await refreshData(true);
      setEditingNews(null);
      notify('News post saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save news post.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteNews = async (id: string) => {
    setBusy(true);
    try {
      await removeNewsItem(id);
      await refreshData(true);
      notify('News post deleted.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete news post.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateInquiry = async (id: string, status: InquiryStatus, adminNotes: string) => {
    setBusy(true);
    try {
      await updateInquiry(id, status, adminNotes);
      await loadAdminOnlyCollections();
      notify('Inquiry status updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update inquiry.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    setBusy(true);
    try {
      await removeInquiry(id);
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
    setBusy(true);
    try {
      await addAdminUser(newAdminUid.trim(), newAdminEmail.trim(), newAdminName.trim());
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      await loadAdminOnlyCollections();
      notify('Administrator added.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add administrator.');
    } finally {
      setBusy(false);
    }
  };

  const filteredInquiries = useMemo(() => {
    if (inquiryFilter === 'all') return inquiries;
    return inquiries.filter((i) => i.status === inquiryFilter);
  }, [inquiries, inquiryFilter]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f6f0ed] flex items-center justify-center p-6">
        <p className="text-sm text-[#6f6869]">Checking authentication...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#f6f0ed] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#e9e0dd] p-8">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#880a27] uppercase">
            HHCA Content Management
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[#201d1e]">
            Admin Console
          </h1>
          <p className="mt-3 text-sm text-[#6f6869] leading-relaxed">
            Sign in with your authorized administrator Google account to edit sections,
            upload campus pictures, publish news, and review admissions inquiries.
          </p>
          <div className="mt-7 flex flex-col gap-3">
            <button
              type="button"
              onClick={signIn}
              className="w-full py-3 px-4 bg-[#880a27] text-white text-sm font-semibold hover:bg-[#65071d] transition-colors cursor-pointer"
            >
              Sign in with Google
            </button>
            <button
              type="button"
              onClick={onExitAdmin}
              className="w-full py-2.5 px-4 border border-[#e9e0dd] bg-white text-sm font-medium text-[#4d4547] hover:border-[#880a27] cursor-pointer"
            >
              Return to Public Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#f6f0ed] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#e9e0dd] p-8">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#880a27] uppercase">
            Access Restricted
          </p>
          <h1 className="mt-2 font-serif text-2xl font-semibold text-[#201d1e]">
            Administrator Account Required
          </h1>
          <p className="mt-3 text-sm text-[#6f6869] leading-relaxed">
            Signed in as <strong className="text-[#201d1e]">{user.email}</strong>, which
            does not have website administrator permissions.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2.5 bg-[#880a27] text-white text-xs font-semibold cursor-pointer"
            >
              Sign out
            </button>
            <button
              type="button"
              onClick={onExitAdmin}
              className="px-4 py-2.5 border border-[#e9e0dd] text-xs font-semibold text-[#201d1e] cursor-pointer"
            >
              Return to Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  const NAV_ITEMS: { id: AdminTab; label: string; icon: typeof Inbox }[] = [
    { id: 'overview', label: 'Overview & Inquiries', icon: Inbox },
    { id: 'identity', label: 'Site Identity & Hero', icon: FileText },
    { id: 'sections', label: 'Page Sections', icon: LayoutList },
    { id: 'gallery', label: 'Pictures & Gallery', icon: ImageIcon },
    { id: 'news', label: 'News & Updates', icon: Newspaper },
    { id: 'admins', label: 'Admin Access', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-[#f8f5f4] flex flex-col lg:flex-row text-[#201d1e]">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-[#e9e0dd] shrink-0 flex flex-col justify-between">
        <div>
          <div className="p-5 border-b border-[#e9e0dd] flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[#880a27] uppercase">
                HHCA CMS
              </p>
              <h1 className="font-serif text-lg font-semibold text-[#201d1e]">
                Admin Console
              </h1>
            </div>
            <button
              type="button"
              onClick={onExitAdmin}
              className="lg:hidden inline-flex items-center gap-1 text-xs font-semibold text-[#880a27]"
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
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#880a27] text-white'
                      : 'text-[#4d4547] hover:bg-[#f6f0ed] hover:text-[#201d1e]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-[#e9e0dd] space-y-3">
          <div className="text-xs text-[#6f6869] truncate">{user.email}</div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onExitAdmin}
              className="w-full py-2 px-3 border border-[#e9e0dd] bg-white text-xs font-semibold text-[#201d1e] hover:border-[#880a27] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>View Live Website</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="w-full py-2 px-3 text-xs font-medium text-[#6f6869] hover:text-[#880a27] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-[#e9e0dd] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-[#6f6869]">
            <span>HHCA Website</span>
            <span className="mx-2">/</span>
            <span className="font-semibold text-[#201d1e]">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {statusMsg && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <Check className="w-4 h-4" />
                <span>{statusMsg}</span>
              </span>
            )}
            <button
              type="button"
              onClick={onExitAdmin}
              className="px-4 py-2 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] cursor-pointer whitespace-nowrap"
            >
              Preview Website
            </button>
          </div>
        </header>

        <main className="p-6 max-w-5xl w-full space-y-6">
          {errorMsg && (
            <div className="p-4 border border-[#880a27] bg-[#fff5f7] text-xs text-[#880a27]" role="alert">
              {errorMsg}
            </div>
          )}

          {!hasRemoteConfig && (
            <div className="p-5 border border-[#880a27]/40 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#880a27] uppercase tracking-wider">
                  First-Time Database Setup
                </p>
                <p className="mt-1 text-sm text-[#4d4547]">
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
                <div className="bg-white border border-[#e9e0dd] p-5">
                  <p className="text-xs text-[#6f6869]">Active Sections</p>
                  <p className="mt-2 font-serif text-3xl font-semibold tabular-nums">
                    {sections.filter((s) => s.visible).length}
                  </p>
                </div>
                <div className="bg-white border border-[#e9e0dd] p-5">
                  <p className="text-xs text-[#6f6869]">Gallery Entries</p>
                  <p className="mt-2 font-serif text-3xl font-semibold tabular-nums">
                    {gallery.length}
                  </p>
                </div>
                <div className="bg-white border border-[#e9e0dd] p-5">
                  <p className="text-xs text-[#6f6869]">News Posts</p>
                  <p className="mt-2 font-serif text-3xl font-semibold tabular-nums">
                    {news.length}
                  </p>
                </div>
                <div className="bg-white border border-[#e9e0dd] p-5">
                  <p className="text-xs text-[#6f6869]">New Inquiries</p>
                  <p className="mt-2 font-serif text-3xl font-semibold text-[#880a27] tabular-nums">
                    {inquiries.filter((i) => i.status === 'new').length}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#e9e0dd] p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#e9e0dd]">
                  <div>
                    <h2 className="font-serif text-xl font-semibold">
                      Admissions & Contact Inquiries
                    </h2>
                    <p className="text-xs text-[#6f6869]">
                      Messages submitted through the online inquiry form.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1 bg-[#f6f0ed] p-1 border border-[#e9e0dd]">
                    {(['all', 'new', 'contacted', 'enrolled', 'archived'] as const).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setInquiryFilter(st)}
                          className={`px-3 py-1 text-xs font-semibold capitalize cursor-pointer ${
                            inquiryFilter === st
                              ? 'bg-[#880a27] text-white'
                              : 'text-[#4d4547]'
                          }`}
                        >
                          {st}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {filteredInquiries.length === 0 ? (
                  <p className="py-10 text-center text-sm text-[#6f6869]">
                    No inquiries in this view yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#e9e0dd]">
                    {filteredInquiries.map((inq) => (
                      <div key={inq.id} className="py-5 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 text-xs text-[#6f6869]">
                              <span className="font-semibold text-[#880a27]">
                                {inq.inquiryType}
                              </span>
                              <span>·</span>
                              <span>{inq.gradeLevel}</span>
                            </div>
                            <h3 className="mt-1 font-serif text-lg font-semibold">
                              {inq.parentName}{' '}
                              {inq.studentName && (
                                <span className="text-sm font-sans font-normal text-[#6f6869]">
                                  (Student: {inq.studentName})
                                </span>
                              )}
                            </h3>
                            <p className="text-xs text-[#6f6869] font-mono">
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
                              className="px-2.5 py-1.5 text-xs font-semibold border border-[#e9e0dd] bg-[#fffdfc]"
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
                              className="p-2 text-[#6f6869] hover:text-[#880a27] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <p className="text-sm text-[#4d4547] bg-[#f6f0ed]/60 p-3 border border-[#e9e0dd]">
                          {inq.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SITE IDENTITY & HERO */}
          {activeTab === 'identity' && (
            <form onSubmit={handleSaveConfig} className="bg-white border border-[#e9e0dd] p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-[#e9e0dd] pb-4">
                <div>
                  <h2 className="font-serif text-2xl font-semibold">Site Identity & Hero</h2>
                  <p className="text-xs text-[#6f6869]">
                    Modify school branding, hero headline, background photo, and announcement banner.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] disabled:opacity-60 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{busy ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                    School Name
                  </label>
                  <input
                    type="text"
                    required
                    value={configDraft.schoolName}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, schoolName: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                    School Motto
                  </label>
                  <input
                    type="text"
                    required
                    value={configDraft.motto}
                    onChange={(e) => setConfigDraft({ ...configDraft, motto: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                    Short Address (Top Bar)
                  </label>
                  <input
                    type="text"
                    required
                    value={configDraft.address}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, address: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                    Full Postal Address
                  </label>
                  <input
                    type="text"
                    required
                    value={configDraft.postalAddress}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, postalAddress: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                    Facebook Page URL
                  </label>
                  <input
                    type="url"
                    value={configDraft.facebookUrl}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, facebookUrl: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                    Facebook Handle
                  </label>
                  <input
                    type="text"
                    value={configDraft.facebookHandle}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, facebookHandle: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                  />
                </div>
              </div>

              <div className="border-t border-[#e9e0dd] pt-5 space-y-4">
                <h3 className="font-serif text-lg font-semibold">Hero Section</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Eyebrow Tagline
                    </label>
                    <input
                      type="text"
                      value={configDraft.heroTagline}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, heroTagline: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Headline
                    </label>
                    <input
                      type="text"
                      value={configDraft.heroHeadline}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, heroHeadline: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Italic Emphasis Word
                    </label>
                    <input
                      type="text"
                      value={configDraft.heroEmphasis}
                      onChange={(e) =>
                        setConfigDraft({ ...configDraft, heroEmphasis: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                    Hero Description
                  </label>
                  <textarea
                    rows={2}
                    value={configDraft.heroDescription}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, heroDescription: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Primary CTA Label
                    </label>
                    <input
                      type="text"
                      value={configDraft.heroPrimaryCtaLabel}
                      onChange={(e) =>
                        setConfigDraft({
                          ...configDraft,
                          heroPrimaryCtaLabel: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Secondary CTA Label
                    </label>
                    <input
                      type="text"
                      value={configDraft.heroSecondaryCtaLabel}
                      onChange={(e) =>
                        setConfigDraft({
                          ...configDraft,
                          heroSecondaryCtaLabel: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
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

              <div className="border-t border-[#e9e0dd] pt-5 space-y-4">
                <h3 className="font-serif text-lg font-semibold">
                  Announcements Banner & Student Life Picture
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Announcement Kicker
                    </label>
                    <input
                      type="text"
                      value={configDraft.announcementKicker}
                      onChange={(e) =>
                        setConfigDraft({
                          ...configDraft,
                          announcementKicker: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Announcement Title
                    </label>
                    <input
                      type="text"
                      value={configDraft.announcementTitle}
                      onChange={(e) =>
                        setConfigDraft({
                          ...configDraft,
                          announcementTitle: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                    Announcement Body
                  </label>
                  <textarea
                    rows={2}
                    value={configDraft.announcementBody}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, announcementBody: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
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
            </form>
          )}

          {/* PAGE SECTIONS MANAGER */}
          {activeTab === 'sections' && (
            <div className="space-y-6">
              {!editingSection ? (
                <div className="bg-white border border-[#e9e0dd] p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e9e0dd] pb-4">
                    <div>
                      <h2 className="font-serif text-2xl font-semibold">Page Sections</h2>
                      <p className="text-xs text-[#6f6869]">
                        Edit text and pictures in any section, reorder sections, hide/show them, or
                        add brand-new custom sections.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleCreateCustomSection('custom-text-image')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Text + Photo Section</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCreateCustomSection('custom-cards')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#e9e0dd] bg-white text-xs font-semibold hover:border-[#880a27] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Cards Section</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCreateCustomSection('custom-faq')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#e9e0dd] bg-white text-xs font-semibold hover:border-[#880a27] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add FAQ Section</span>
                      </button>
                    </div>
                  </div>

                  <div className="divide-y divide-[#e9e0dd]">
                    {sections.map((sec, idx) => (
                      <div
                        key={sec.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-[#6f6869]">
                            <span className="font-mono font-semibold text-[#880a27] tabular-nums">
                              #{idx + 1}
                            </span>
                            <span>·</span>
                            <span className="font-mono">{sec.layoutType}</span>
                            {!sec.visible && (
                              <>
                                <span>·</span>
                                <span className="font-semibold text-[#880a27]">Hidden</span>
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
                            className="p-2 border border-[#e9e0dd] disabled:opacity-30 hover:border-[#880a27] cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === sections.length - 1 || busy}
                            onClick={() => handleMoveSection(idx, 1)}
                            aria-label="Move section down"
                            className="p-2 border border-[#e9e0dd] disabled:opacity-30 hover:border-[#880a27] cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleToggleSectionVisible(sec)}
                            title={sec.visible ? 'Hide section' : 'Show section'}
                            className="p-2 border border-[#e9e0dd] hover:border-[#880a27] cursor-pointer"
                          >
                            {sec.visible ? (
                              <Eye className="w-3.5 h-3.5 text-emerald-700" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5 text-[#6f6869]" />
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
                              className="p-2 border border-[#e9e0dd] text-[#6f6869] hover:text-[#880a27] cursor-pointer"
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
                <form
                  onSubmit={handleSaveSection}
                  className="bg-white border border-[#e9e0dd] p-6 space-y-5"
                >
                  <div className="flex items-center justify-between border-b border-[#e9e0dd] pb-4">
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
                        className="px-4 py-2 border border-[#e9e0dd] text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={busy}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{busy ? 'Saving...' : 'Save Section'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                        Section Kicker
                      </label>
                      <input
                        type="text"
                        value={editingSection.kicker}
                        onChange={(e) =>
                          setEditingSection({ ...editingSection, kicker: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                        Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={editingSection.title}
                        onChange={(e) =>
                          setEditingSection({ ...editingSection, title: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                        Italic Emphasis Phrase
                      </label>
                      <input
                        type="text"
                        value={editingSection.titleEmphasis}
                        onChange={(e) =>
                          setEditingSection({
                            ...editingSection,
                            titleEmphasis: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Lead Text
                    </label>
                    <textarea
                      rows={2}
                      value={editingSection.leadText}
                      onChange={(e) =>
                        setEditingSection({ ...editingSection, leadText: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Body Copy
                    </label>
                    <textarea
                      rows={3}
                      value={editingSection.bodyText}
                      onChange={(e) =>
                        setEditingSection({ ...editingSection, bodyText: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                        Button Label
                      </label>
                      <input
                        type="text"
                        value={editingSection.ctaLabel}
                        onChange={(e) =>
                          setEditingSection({ ...editingSection, ctaLabel: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                        Button Target (#section or https://...)
                      </label>
                      <input
                        type="text"
                        value={editingSection.ctaHref}
                        onChange={(e) =>
                          setEditingSection({ ...editingSection, ctaHref: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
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
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Image Caption
                    </label>
                    <input
                      type="text"
                      value={editingSection.imageCaption}
                      onChange={(e) =>
                        setEditingSection({
                          ...editingSection,
                          imageCaption: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                    />
                  </div>

                  {/* Sub-items Editor */}
                  <div className="border-t border-[#e9e0dd] pt-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-serif text-lg font-semibold">
                          Cards / Stats / Accordion Panels ({editingSection.items.length}/12)
                        </h3>
                        <p className="text-xs text-[#6f6869]">
                          Edit Mission/Vision/History, At-a-Glance numbers, Academic pillars, or FAQ
                          entries.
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
                          className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#e9e0dd] text-xs font-semibold hover:border-[#880a27] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Item</span>
                        </button>
                      )}
                    </div>

                    {editingSection.items.map((sub, subIdx) => (
                      <div
                        key={sub.id}
                        className="p-4 border border-[#e9e0dd] bg-[#f6f0ed]/50 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-semibold text-[#880a27]">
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
                            className="text-xs text-[#6f6869] hover:text-[#880a27] cursor-pointer"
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
                            className="px-3 py-2 text-xs border border-[#e9e0dd] bg-white"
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
                            className="px-3 py-2 text-xs border border-[#e9e0dd] bg-white"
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
                            className="px-3 py-2 text-xs border border-[#e9e0dd] bg-white"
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
                          className="w-full px-3 py-2 text-xs border border-[#e9e0dd] bg-white"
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
                <div className="bg-white border border-[#e9e0dd] p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-[#e9e0dd] pb-4">
                    <div>
                      <h2 className="font-serif text-2xl font-semibold">Pictures & Gallery</h2>
                      <p className="text-xs text-[#6f6869]">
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
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Photo / Video</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {gallery.map((item) => (
                      <div key={item.id} className="border border-[#e9e0dd] bg-[#fffdfc] flex flex-col">
                        <div className="aspect-[4/3] bg-[#f6f0ed] overflow-hidden">
                          <ResilientImage
                            src={item.imageUrl}
                            alt={item.alt || item.caption}
                          />
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div>
                            <div className="text-[11px] font-semibold text-[#880a27] tabular-nums">
                              {item.category} · {item.date}
                            </div>
                            <p className="mt-1 text-xs text-[#201d1e] line-clamp-2">
                              {item.caption}
                            </p>
                          </div>
                          <div className="flex items-center justify-between pt-2 border-t border-[#e9e0dd]">
                            <button
                              type="button"
                              onClick={() => setEditingGallery(item)}
                              className="text-xs font-semibold text-[#880a27] hover:underline cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteGallery(item.id)}
                              className="text-xs text-[#6f6869] hover:text-[#880a27] cursor-pointer"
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
                <form
                  onSubmit={handleSaveGallery}
                  className="bg-white border border-[#e9e0dd] p-6 space-y-5"
                >
                  <div className="flex items-center justify-between border-b border-[#e9e0dd] pb-4">
                    <h2 className="font-serif text-2xl font-semibold">Edit Gallery Item</h2>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingGallery(null)}
                        className="px-4 py-2 border border-[#e9e0dd] text-xs font-semibold cursor-pointer"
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
                      <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                        Date (YYYY-MM-DD)
                      </label>
                      <input
                        type="date"
                        required
                        value={editingGallery.date}
                        onChange={(e) =>
                          setEditingGallery({ ...editingGallery, date: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                        Category
                      </label>
                      <input
                        type="text"
                        required
                        value={editingGallery.category}
                        onChange={(e) =>
                          setEditingGallery({ ...editingGallery, category: e.target.value })
                        }
                        placeholder="Campus, Academics, Events, Chapel"
                        className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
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
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Caption *
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={editingGallery.caption}
                      onChange={(e) =>
                        setEditingGallery({ ...editingGallery, caption: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                        Accessibility Description (alt text)
                      </label>
                      <input
                        type="text"
                        value={editingGallery.alt}
                        onChange={(e) =>
                          setEditingGallery({ ...editingGallery, alt: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                        Optional Video URL (YouTube or Facebook)
                      </label>
                      <input
                        type="url"
                        value={editingGallery.videoUrl}
                        onChange={(e) =>
                          setEditingGallery({ ...editingGallery, videoUrl: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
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
                <div className="bg-white border border-[#e9e0dd] p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-[#e9e0dd] pb-4">
                    <div>
                      <h2 className="font-serif text-2xl font-semibold">News & Updates</h2>
                      <p className="text-xs text-[#6f6869]">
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
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add News Post</span>
                    </button>
                  </div>

                  <div className="divide-y divide-[#e9e0dd]">
                    {news.map((post) => (
                      <div
                        key={post.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-20 h-14 bg-[#f6f0ed] border border-[#e9e0dd] shrink-0 overflow-hidden">
                            <ResilientImage
                              src={post.imageUrl}
                              alt={post.alt || post.title}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-[#880a27] tabular-nums">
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
                            className="p-2 border border-[#e9e0dd] text-[#6f6869] hover:text-[#880a27] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSaveNews}
                  className="bg-white border border-[#e9e0dd] p-6 space-y-5"
                >
                  <div className="flex items-center justify-between border-b border-[#e9e0dd] pb-4">
                    <h2 className="font-serif text-2xl font-semibold">Edit News Post</h2>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingNews(null)}
                        className="px-4 py-2 border border-[#e9e0dd] text-xs font-semibold cursor-pointer"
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
                      <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                        Date (YYYY-MM-DD)
                      </label>
                      <input
                        type="date"
                        required
                        value={editingNews.date}
                        onChange={(e) =>
                          setEditingNews({ ...editingNews, date: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                        Category
                      </label>
                      <input
                        type="text"
                        required
                        value={editingNews.category}
                        onChange={(e) =>
                          setEditingNews({ ...editingNews, category: e.target.value })
                        }
                        placeholder="Announcement, Admissions, Events"
                        className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                      />
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#201d1e] cursor-pointer">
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
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Headline *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingNews.title}
                      onChange={(e) =>
                        setEditingNews({ ...editingNews, title: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Article Content *
                    </label>
                    <textarea
                      required
                      rows={5}
                      value={editingNews.caption}
                      onChange={(e) =>
                        setEditingNews({ ...editingNews, caption: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                    />
                  </div>

                  <ImagePickerField
                    label="Cover Photo"
                    value={editingNews.imageUrl}
                    onChange={(url) => setEditingNews({ ...editingNews, imageUrl: url })}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                        Optional Facebook Post URL
                      </label>
                      <input
                        type="url"
                        value={editingNews.facebookUrl}
                        onChange={(e) =>
                          setEditingNews({ ...editingNews, facebookUrl: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                        Optional Video URL (YouTube / Facebook)
                      </label>
                      <input
                        type="url"
                        value={editingNews.videoUrl}
                        onChange={(e) =>
                          setEditingNews({ ...editingNews, videoUrl: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#e9e0dd]"
                      />
                    </div>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ADMIN ACCESS */}
          {activeTab === 'admins' && (
            <div className="bg-white border border-[#e9e0dd] p-6 space-y-6">
              <div>
                <h2 className="font-serif text-2xl font-semibold">Administrator Access</h2>
                <p className="text-xs text-[#6f6869]">
                  Primary administrator and authorized Firebase UIDs permitted to manage HHCA content.
                </p>
              </div>

              <div className="p-4 border border-[#e9e0dd] bg-[#f6f0ed]/60 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Shield className="w-4 h-4 text-[#880a27]" />
                  <div>
                    <p className="text-sm font-semibold">{BOOTSTRAPPED_ADMIN_EMAIL}</p>
                    <p className="text-xs text-[#6f6869]">Primary Owner (Bootstrapped)</p>
                  </div>
                </div>
                <span className="font-mono text-xs text-[#6f6869]">Your UID: {user.uid}</span>
              </div>

              <form onSubmit={handleAddAdmin} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={newAdminUid}
                  onChange={(e) => setNewAdminUid(e.target.value)}
                  placeholder="Firebase User UID"
                  className="px-3 py-2 text-xs border border-[#e9e0dd]"
                />
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="Admin Email"
                  className="px-3 py-2 text-xs border border-[#e9e0dd]"
                />
                <input
                  type="text"
                  required
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="Display Name"
                  className="px-3 py-2 text-xs border border-[#e9e0dd]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] cursor-pointer"
                >
                  Grant Admin
                </button>
              </form>

              {adminUsers.length > 0 && (
                <div className="divide-y divide-[#e9e0dd] border-t border-[#e9e0dd]">
                  {adminUsers.map((adm) => (
                    <div key={adm.id} className="py-3 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-[#201d1e]">{adm.displayName}</span>
                        <span className="mx-2 text-[#6f6869]">·</span>
                        <span className="font-mono text-[#6f6869]">{adm.email}</span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await removeAdminUser(adm.id);
                          await loadAdminOnlyCollections();
                        }}
                        className="text-[#880a27] hover:underline cursor-pointer"
                      >
                        Revoke
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
