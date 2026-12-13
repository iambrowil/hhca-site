import { History, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ActivityLogCategory, ActivityLogRecord } from '../../types/cms';

interface AdminActivityLogPanelProps {
  logs: ActivityLogRecord[];
  prunedCount: number;
  busy: boolean;
  onRefresh: () => Promise<void>;
}

const CATEGORY_LABELS: Record<ActivityLogCategory, string> = {
  settings: 'Settings',
  content: 'Page Sections',
  gallery: 'Gallery',
  news: 'News',
  inquiries: 'Inquiries',
  team: 'Team',
};

const DAY_MS = 24 * 60 * 60 * 1000;

function formatLogTimestamp(ts: unknown): string {
  const sec = (ts as { seconds?: number } | undefined)?.seconds;
  if (typeof sec !== 'number') return 'Just now';
  return new Date(sec * 1000).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Manila',
  });
}

function getDaysRemaining(expiresAt: unknown, createdAt: unknown): number {
  const expSec = (expiresAt as { seconds?: number } | undefined)?.seconds;
  const createdSec = (createdAt as { seconds?: number } | undefined)?.seconds;
  const expMs =
    typeof expSec === 'number'
      ? expSec * 1000
      : typeof createdSec === 'number'
        ? createdSec * 1000 + 30 * DAY_MS
        : Date.now() + 30 * DAY_MS;
  return Math.max(1, Math.ceil((expMs - Date.now()) / DAY_MS));
}

export function AdminActivityLogPanel({
  logs,
  prunedCount,
  busy,
  onRefresh,
}: AdminActivityLogPanelProps) {
  const [filter, setFilter] = useState<'all' | ActivityLogCategory>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return logs;
    return logs.filter((l) => l.category === filter);
  }, [logs, filter]);

  return (
    <div className="bg-white dark:bg-neutral-900 border border-[#e9e0dd] dark:border-neutral-800 p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e9e0dd] dark:border-neutral-800 pb-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold">Activity History Log</h2>
          <p className="text-xs text-[#6f6869] dark:text-neutral-400">
            Recent staff changes across content, inquiries, and team access. Entries are
            automatically deleted after 30 days.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => void onRefresh()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#e9e0dd] dark:border-neutral-700 text-xs font-semibold hover:border-[#880a27] disabled:opacity-60 cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Log</span>
        </button>
      </div>

      {prunedCount > 0 && (
        <div className="p-3 border border-emerald-600/30 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-800 dark:text-emerald-300">
          Automatically removed {prunedCount} expired{' '}
          {prunedCount === 1 ? 'entry' : 'entries'} older than 30 days.
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'settings', label: 'Settings' },
            { id: 'content', label: 'Page Sections' },
            { id: 'gallery', label: 'Gallery' },
            { id: 'news', label: 'News' },
            { id: 'inquiries', label: 'Inquiries' },
            { id: 'team', label: 'Team' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              filter === tab.id
                ? 'bg-[#880a27] text-white border-[#880a27]'
                : 'border-[#e9e0dd] dark:border-neutral-700 text-[#4d4547] dark:text-neutral-300 hover:border-[#880a27]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="py-10 text-center space-y-2">
          <History className="w-6 h-6 mx-auto text-[#6f6869] dark:text-neutral-500" />
          <p className="text-xs text-[#6f6869] dark:text-neutral-400">
            No activity recorded in this category over the last 30 days.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#e9e0dd] dark:divide-neutral-800">
          {filtered.map((entry) => {
            const daysLeft = getDaysRemaining(entry.expiresAt, entry.createdAt);
            return (
              <div
                key={entry.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-[#201d1e] dark:text-neutral-100">
                      {entry.actorName}
                    </span>
                    <span className="text-[11px] text-[#6f6869] dark:text-neutral-400">
                      ({entry.actorRole === 'admin' ? 'Admin' : 'Moderator'})
                    </span>
                    <span className="text-[#4d4547] dark:text-neutral-300">— {entry.action}</span>
                    {entry.target && (
                      <span className="font-semibold text-[#880a27] dark:text-rose-400 truncate max-w-[280px]">
                        · {entry.target}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#6f6869] dark:text-neutral-500">
                    {CATEGORY_LABELS[entry.category]}
                  </div>
                </div>

                <div className="shrink-0 sm:text-right text-[11px] text-[#6f6869] dark:text-neutral-400 font-mono tabular-nums">
                  <div>{formatLogTimestamp(entry.createdAt)}</div>
                  <div className="text-[10px] text-[#6f6869] dark:text-neutral-500">
                    Expires in {daysLeft}d
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
