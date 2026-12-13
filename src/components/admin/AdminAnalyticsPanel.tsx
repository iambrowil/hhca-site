import {
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Eye,
  FileText,
  Inbox,
  Users,
} from 'lucide-react';
import { useMemo } from 'react';
import { getManilaDateKey } from '../../services/cmsService';
import type {
  GalleryItem,
  InquiryItem,
  NewsItem,
  PageSection,
  SiteAnalyticsDay,
  SiteConfig,
} from '../../types/cms';

interface AdminAnalyticsPanelProps {
  siteConfig: SiteConfig;
  sections: PageSection[];
  gallery: GalleryItem[];
  news: NewsItem[];
  inquiries: InquiryItem[];
  trafficDays: SiteAnalyticsDay[];
  onOpenIntegrations: () => void;
}

export function AdminAnalyticsPanel({
  siteConfig,
  sections,
  gallery,
  news,
  inquiries,
  trafficDays,
  onOpenIntegrations,
}: AdminAnalyticsPanelProps) {
  const stats = useMemo(() => {
    const total = inquiries.length;
    const byStatus = {
      new: inquiries.filter((i) => i.status === 'new').length,
      contacted: inquiries.filter((i) => i.status === 'contacted').length,
      enrolled: inquiries.filter((i) => i.status === 'enrolled').length,
      archived: inquiries.filter((i) => i.status === 'archived').length,
    };

    const conversionRate = total > 0 ? Math.round((byStatus.enrolled / total) * 100) : 0;
    const activePipeline = byStatus.new + byStatus.contacted;

    const gradeMap = new Map<string, number>();
    for (const inq of inquiries) {
      const grade = inq.gradeLevel || 'Unspecified';
      gradeMap.set(grade, (gradeMap.get(grade) || 0) + 1);
    }
    const byGrade = Array.from(gradeMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    // Build 14-day Manila calendar buckets
    const todayManila = getManilaDateKey();
    const baseUtc = new Date(`${todayManila}T00:00:00Z`);
    const dayBuckets: {
      label: string;
      key: string;
      inquiries: number;
      visits: number;
    }[] = [];

    for (let i = 13; i >= 0; i--) {
      const d = new Date(baseUtc);
      d.setUTCDate(baseUtc.getUTCDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      });
      dayBuckets.push({ label, key, inquiries: 0, visits: 0 });
    }
    const bucketIdx = new Map(dayBuckets.map((b, idx) => [b.key, idx]));

    for (const inq of inquiries) {
      const sec = (inq.createdAt as { seconds?: number } | undefined)?.seconds;
      if (typeof sec === 'number') {
        const key = getManilaDateKey(new Date(sec * 1000));
        const idx = bucketIdx.get(key);
        if (idx !== undefined) dayBuckets[idx].inquiries += 1;
      }
    }

    const trafficByDate = new Map(trafficDays.map((d) => [d.date, d]));
    let totalRecordedVisits = 0;
    let totalHomeViews = 0;
    let totalAboutViews = 0;
    let totalAcademicsViews = 0;
    let totalAdmissionsViews = 0;
    let totalCampusViews = 0;
    let totalNewsViews = 0;
    let totalContactViews = 0;

    for (const day of trafficDays) {
      totalRecordedVisits += day.visits || 0;
      totalHomeViews += day.homeViews || 0;
      totalAboutViews += day.aboutViews || 0;
      totalAcademicsViews += day.academicsViews || 0;
      totalAdmissionsViews += day.admissionsViews || 0;
      totalCampusViews += day.campusViews || 0;
      totalNewsViews += day.newsViews || 0;
      totalContactViews += day.contactViews || 0;

      const idx = bucketIdx.get(day.date);
      if (idx !== undefined) {
        dayBuckets[idx].visits = day.visits || 0;
      }
    }

    const visits14d = dayBuckets.reduce((sum, b) => sum + b.visits, 0);
    const todayVisits = trafficByDate.get(todayManila)?.visits || 0;
    const maxDailyVisits = Math.max(1, ...dayBuckets.map((b) => b.visits));
    const maxDailyInquiries = Math.max(1, ...dayBuckets.map((b) => b.inquiries));

    const sectionInterest = [
      { key: 'home', label: 'Hero & Home Welcome', views: totalHomeViews },
      { key: 'about', label: 'About HHCA', views: totalAboutViews },
      { key: 'academics', label: 'Academics & Programs', views: totalAcademicsViews },
      { key: 'admissions', label: 'Admissions Information', views: totalAdmissionsViews },
      { key: 'campus', label: 'Campus Life & Gallery', views: totalCampusViews },
      { key: 'news', label: 'News & Announcements', views: totalNewsViews },
      { key: 'contact', label: 'Contact & Inquiry Form', views: totalContactViews },
    ].sort((a, b) => b.views - a.views);

    const maxSectionViews = Math.max(1, ...sectionInterest.map((s) => s.views));

    const visibleSections = sections.filter((s) => s.visible).length;
    const videoGalleryCount = gallery.filter((g) => Boolean(g.videoUrl)).length;
    const pinnedNewsCount = news.filter((n) => n.pinned).length;

    return {
      total,
      byStatus,
      conversionRate,
      activePipeline,
      byGrade,
      dayBuckets,
      maxDailyInquiries,
      maxDailyVisits,
      visits14d,
      todayVisits,
      totalRecordedVisits,
      sectionInterest,
      maxSectionViews,
      visibleSections,
      videoGalleryCount,
      pinnedNewsCount,
    };
  }, [inquiries, sections, gallery, news, trafficDays]);

  const hasGa4 = /^G-[A-Z0-9]{6,20}$/.test((siteConfig.gaMeasurementId || '').trim());
  const hasCloudinary = Boolean(
    siteConfig.cloudinaryCloudName?.trim() && siteConfig.cloudinaryUploadPreset?.trim()
  );

  return (
    <div className="space-y-6">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 p-5">
          <div className="flex items-center justify-between text-xs text-[#6f6869] dark:text-neutral-400">
            <span>Site Visitors (14d)</span>
            <Users className="w-4 h-4 text-[#880a27] dark:text-rose-400" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums">{stats.visits14d}</p>
          <p className="mt-1 text-[11px] text-[#6f6869] dark:text-neutral-400 tabular-nums">
            {stats.todayVisits} today · {stats.totalRecordedVisits} recorded total
          </p>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 p-5">
          <div className="flex items-center justify-between text-xs text-[#6f6869] dark:text-neutral-400">
            <span>Total Inquiries</span>
            <Inbox className="w-4 h-4 text-[#880a27] dark:text-rose-400" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums">{stats.total}</p>
          <p className="mt-1 text-[11px] text-[#6f6869] dark:text-neutral-400 tabular-nums">
            {stats.activePipeline} active in pipeline
          </p>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 p-5">
          <div className="flex items-center justify-between text-xs text-[#6f6869] dark:text-neutral-400">
            <span>Enrollment Rate</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums">
            {stats.conversionRate}%
          </p>
          <p className="mt-1 text-[11px] text-[#6f6869] dark:text-neutral-400 tabular-nums">
            {stats.byStatus.enrolled} enrolled families
          </p>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 p-5">
          <div className="flex items-center justify-between text-xs text-[#6f6869] dark:text-neutral-400">
            <span>Published Content</span>
            <FileText className="w-4 h-4 text-[#880a27] dark:text-rose-400" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold tabular-nums">
            {stats.visibleSections + gallery.length + news.length}
          </p>
          <p className="mt-1 text-[11px] text-[#6f6869] dark:text-neutral-400 tabular-nums">
            {stats.visibleSections} sections · {gallery.length} gallery · {news.length} news
          </p>
        </div>
      </div>

      {/* Built-in Visitor Traffic & Popular Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-[#e9e0dd] dark:border-neutral-800 pb-3">
            <div>
              <h3 className="font-serif text-lg font-semibold">Daily Website Visitors</h3>
              <p className="text-xs text-[#6f6869] dark:text-neutral-400">
                Unique visitor sessions on the public website (last 14 days, Manila time).
              </p>
            </div>
            <Users className="w-4 h-4 text-[#880a27] dark:text-rose-400" />
          </div>

          {stats.visits14d === 0 ? (
            <div className="py-10 text-center text-xs text-[#6f6869] dark:text-neutral-400">
              No visitor sessions recorded yet. Visit the public site to record your first session.
            </div>
          ) : (
            <div>
              <div className="h-36 flex items-end gap-1.5 pt-4">
                {stats.dayBuckets.map((b) => {
                  const heightPct =
                    b.visits > 0
                      ? Math.max(12, Math.round((b.visits / stats.maxDailyVisits) * 100))
                      : 4;
                  return (
                    <div
                      key={b.key}
                      className="flex-1 flex flex-col items-center justify-end gap-1 h-full group"
                      title={`${b.label}: ${b.visits} ${b.visits === 1 ? 'visit' : 'visits'}`}
                    >
                      <span className="text-[10px] font-mono tabular-nums text-[#6f6869] dark:text-neutral-400 opacity-0 group-hover:opacity-100 transition-opacity">
                        {b.visits}
                      </span>
                      <div
                        className={`w-full transition-all ${
                          b.visits > 0
                            ? 'bg-[#880a27] dark:bg-rose-500'
                            : 'bg-[#e9e0dd] dark:bg-neutral-800'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex justify-between text-[10px] font-mono text-[#6f6869] dark:text-neutral-500 tabular-nums">
                <span>{stats.dayBuckets[0]?.label}</span>
                <span>{stats.dayBuckets[7]?.label}</span>
                <span>{stats.dayBuckets[13]?.label}</span>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#e9e0dd] dark:border-neutral-800 pb-3">
            <div>
              <h3 className="font-serif text-lg font-semibold">Most Viewed Page Sections</h3>
              <p className="text-xs text-[#6f6869] dark:text-neutral-400">
                Which areas of the school website families scroll to and read most.
              </p>
            </div>
            <Eye className="w-4 h-4 text-[#880a27] dark:text-rose-400" />
          </div>

          {stats.totalRecordedVisits === 0 ? (
            <div className="py-10 text-center text-xs text-[#6f6869] dark:text-neutral-400">
              Section view counts will appear automatically as visitors browse the website.
            </div>
          ) : (
            <div className="space-y-3">
              {stats.sectionInterest.map((item) => {
                const pct = Math.round((item.views / stats.maxSectionViews) * 100);
                return (
                  <div key={item.key} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium">{item.label}</span>
                      <span className="font-mono tabular-nums text-[#6f6869] dark:text-neutral-400">
                        {item.views}
                      </span>
                    </div>
                    <div className="h-1.5 bg-[#f6f0ed] dark:bg-neutral-800 overflow-hidden">
                      <div
                        className="h-full bg-[#880a27] dark:bg-rose-500 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Admissions Funnel & Inquiry Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#e9e0dd] dark:border-neutral-800 pb-3">
            <div>
              <h3 className="font-serif text-lg font-semibold">Admissions Conversion Funnel</h3>
              <p className="text-xs text-[#6f6869] dark:text-neutral-400">
                Real-time breakdown across inquiry lifecycle stages.
              </p>
            </div>
            <BarChart3 className="w-4 h-4 text-[#880a27] dark:text-rose-400" />
          </div>

          <div className="space-y-3.5 pt-1">
            {(
              [
                { key: 'new', label: 'New Inquiries', color: 'bg-[#880a27] dark:bg-rose-500' },
                { key: 'contacted', label: 'Contacted', color: 'bg-amber-600 dark:bg-amber-500' },
                { key: 'enrolled', label: 'Enrolled', color: 'bg-emerald-600 dark:bg-emerald-500' },
                { key: 'archived', label: 'Archived', color: 'bg-neutral-400 dark:bg-neutral-600' },
              ] as const
            ).map((stage) => {
              const count = stats.byStatus[stage.key];
              const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
              return (
                <div key={stage.key} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium">{stage.label}</span>
                    <span className="font-mono tabular-nums text-[#6f6869] dark:text-neutral-400">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-[#f6f0ed] dark:bg-neutral-800 overflow-hidden">
                    <div
                      className={`h-full ${stage.color} transition-all duration-300`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 p-6 flex flex-col justify-between space-y-4">
          <div className="border-b border-[#e9e0dd] dark:border-neutral-800 pb-3">
            <h3 className="font-serif text-lg font-semibold">14-Day Inquiry Activity</h3>
            <p className="text-xs text-[#6f6869] dark:text-neutral-400">
              Daily parent submissions over the past two weeks.
            </p>
          </div>

          {stats.total === 0 ? (
            <div className="py-10 text-center text-xs text-[#6f6869] dark:text-neutral-400">
              No admissions inquiries submitted yet. Activity bars will appear as families submit
              the online inquiry form.
            </div>
          ) : (
            <div>
              <div className="h-36 flex items-end gap-1.5 pt-4">
                {stats.dayBuckets.map((b) => {
                  const heightPct =
                    b.inquiries > 0
                      ? Math.max(12, Math.round((b.inquiries / stats.maxDailyInquiries) * 100))
                      : 4;
                  return (
                    <div
                      key={b.key}
                      className="flex-1 flex flex-col items-center justify-end gap-1 h-full group"
                      title={`${b.label}: ${b.inquiries}`}
                    >
                      <span className="text-[10px] font-mono tabular-nums text-[#6f6869] dark:text-neutral-400 opacity-0 group-hover:opacity-100 transition-opacity">
                        {b.inquiries}
                      </span>
                      <div
                        className={`w-full transition-all ${
                          b.inquiries > 0
                            ? 'bg-[#880a27] dark:bg-rose-500'
                            : 'bg-[#e9e0dd] dark:bg-neutral-800'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex justify-between text-[10px] font-mono text-[#6f6869] dark:text-neutral-500 tabular-nums">
                <span>{stats.dayBuckets[0]?.label}</span>
                <span>{stats.dayBuckets[7]?.label}</span>
                <span>{stats.dayBuckets[13]?.label}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 p-6 space-y-3">
          <h3 className="font-serif text-lg font-semibold border-b border-[#e9e0dd] dark:border-neutral-800 pb-3">
            Inquiries by Grade Level
          </h3>
          {stats.byGrade.length === 0 ? (
            <p className="text-xs text-[#6f6869] dark:text-neutral-400 py-4">
              No grade-level data yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {stats.byGrade.map(([grade, count]) => (
                <div key={grade} className="flex items-center justify-between text-xs">
                  <span className="truncate pr-3">{grade}</span>
                  <span className="font-mono font-semibold tabular-nums text-[#880a27] dark:text-rose-400">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 p-6 space-y-3">
          <h3 className="font-serif text-lg font-semibold border-b border-[#e9e0dd] dark:border-neutral-800 pb-3">
            CMS Content Health
          </h3>
          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#6f6869] dark:text-neutral-400">Visible Sections</span>
              <span className="font-mono font-semibold tabular-nums">
                {stats.visibleSections} / {sections.length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6f6869] dark:text-neutral-400">Featured News Posts</span>
              <span className="font-mono font-semibold tabular-nums">{stats.pinnedNewsCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6f6869] dark:text-neutral-400">Gallery Video Items</span>
              <span className="font-mono font-semibold tabular-nums">
                {stats.videoGalleryCount}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6f6869] dark:text-neutral-400">Cloud Photo Uploads</span>
              <span
                className={`font-semibold ${
                  hasCloudinary
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {hasCloudinary ? 'Cloudinary Active' : 'URL / Library Mode'}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 p-6 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="font-serif text-lg font-semibold border-b border-[#e9e0dd] dark:border-neutral-800 pb-3">
              External Google Analytics (Optional)
            </h3>
            <p className="mt-3 text-xs text-[#6f6869] dark:text-neutral-400 leading-relaxed">
              {hasGa4
                ? `Google Analytics 4 (${siteConfig.gaMeasurementId}) is also linked for detailed geography and device reports.`
                : 'Built-in visitor and section tracking is already active right here. Add an optional GA4 ID (G-...) in Site Settings only if you also want visitor country and device reports.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {hasGa4 && (
              <a
                href="https://analytics.google.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] whitespace-nowrap"
              >
                <span>Open Google Analytics</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={onOpenIntegrations}
              className="px-3.5 py-2 border border-[#e9e0dd] dark:border-neutral-700 text-xs font-semibold hover:border-[#880a27] cursor-pointer whitespace-nowrap"
            >
              {hasGa4 ? 'Configure Settings' : 'Optional GA4 Setup'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
