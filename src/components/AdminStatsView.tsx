import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Camera,
  CheckSquare,
  Download,
  ExternalLink,
  Gamepad2,
  Heart,
  Lock,
  Palette,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  StickyNote,
  CalendarHeart,
  Users,
  Send,
} from 'lucide-react';
import { fetchAdminStats, type AdminStatsResponse, type ApiError } from '../lib/api';

interface AdminStatsViewProps {
  signedIn: boolean;
  authReady: boolean;
  onGoogleSignIn: () => Promise<void>;
  onExitAdmin: () => void;
}

function formatNumber(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return value.toLocaleString();
}

function formatAgo(iso: string | null): string {
  if (!iso) return 'No downloads recorded yet';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Last download just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Last download ${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Last download ${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `Last download ${diffDays}d ago`;
}

export const AdminStatsView: React.FC<AdminStatsViewProps> = ({
  signedIn,
  authReady,
  onGoogleSignIn,
  onExitAdmin,
}) => {
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; status?: number } | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const loadStats = useCallback(async () => {
    if (!signedIn) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminStats();
      setStats(data);
    } catch (err) {
      const apiErr = err as ApiError;
      setStats(null);
      setError({
        message: apiErr?.message || 'Could not load app stats.',
        status: apiErr?.status,
      });
    } finally {
      setLoading(false);
    }
  }, [signedIn]);

  useEffect(() => {
    if (authReady && signedIn) {
      void loadStats();
    } else if (authReady && !signedIn) {
      setStats(null);
      setError(null);
    }
  }, [authReady, signedIn, loadStats]);

  const handleSignInClick = async () => {
    setSigningIn(true);
    try {
      await onGoogleSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  if (!authReady) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-center">
        <Heart className="h-8 w-8 animate-soft-pulse fill-[#E56B8A] text-[#E56B8A]" />
        <p className="font-hand text-2xl text-[#8C6D7E]">Checking owner access…</p>
      </div>
    );
  }

  if (!signedIn) {
    return (
      <div className="animate-fade-in closer-card rounded-[30px] p-6 text-center">
        <span className="closer-lavender-grad mx-auto flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-sm">
          <Lock className="h-5 w-5" />
        </span>
        <h2 className="mt-4 font-serif-display text-2xl font-semibold text-[#34222E]">
          Closer Pulse
        </h2>
        <p className="mt-1.5 text-xs text-[#7C6372]">
          Private owner analytics. Sign in with the owner Google account to view aggregate counts.
        </p>
        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            disabled={signingIn}
            onClick={handleSignInClick}
            className="closer-gradient inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-xs font-bold text-white shadow-md transition active:scale-[0.98] disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {signingIn ? 'Opening Google Sign-In…' : 'Sign in with Google'}
          </button>
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl border border-[#F2D6DE] bg-white py-2.5 text-xs font-bold text-[#8C6D7E] transition hover:bg-[#FFF9FA]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Closer
          </button>
        </div>
      </div>
    );
  }

  if (error?.status === 403) {
    return (
      <div className="animate-fade-in closer-card rounded-[30px] p-6 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFE9ED] text-[#C94D6E]">
          <Lock className="h-5 w-5" />
        </span>
        <h2 className="mt-4 font-serif-display text-2xl font-semibold text-[#34222E]">
          Restricted Area
        </h2>
        <p className="mt-1.5 text-xs text-[#7C6372]">
          This dashboard is restricted to the app owner account.
        </p>
        <button
          type="button"
          onClick={onExitAdmin}
          className="closer-gradient mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-2xl py-3 text-xs font-bold text-white shadow-sm transition active:scale-[0.98]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Closer
        </button>
      </div>
    );
  }

  const maxDaily = stats
    ? Math.max(
        1,
        ...stats.dailySeries.map((d) => Math.max(d.newUsers, d.newCouples))
      )
    : 1;

  const engagementItems = stats
    ? [
        { label: 'Love Notes', value: stats.engagement.notes, icon: StickyNote, tint: 'bg-[#FFF0F4] text-[#C94D6E]' },
        { label: 'Mini-Games', value: stats.engagement.games, icon: Gamepad2, tint: 'bg-[#F3EEFF] text-[#7D64C4]' },
        { label: 'Sweet Pings', value: stats.engagement.pings, icon: Send, tint: 'bg-[#FFF4EC] text-[#C86649]' },
        { label: 'Polaroids', value: stats.engagement.memories, icon: Camera, tint: 'bg-[#FFF5EC] text-[#D9825B]' },
        { label: 'Daily Prompts', value: stats.engagement.dailyPrompts, icon: Sparkles, tint: 'bg-[#F4F0FF] text-[#7A63C2]' },
        { label: 'Shared Doodles', value: stats.engagement.doodles, icon: Palette, tint: 'bg-[#FCEEF2] text-[#C94D6E]' },
        { label: 'Bucket List', value: stats.engagement.bucketItems, icon: CheckSquare, tint: 'bg-[#ECFAF4] text-[#3F7A70]' },
        { label: 'Milestones', value: stats.engagement.milestones, icon: CalendarHeart, tint: 'bg-[#FFE8EF] text-[#B23656]' },
      ]
    : [];

  return (
    <div className="animate-fade-in space-y-4 pb-8">
      {/* Top Bar */}
      <div className="closer-card flex items-center justify-between rounded-[28px] p-4">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F3EEFF] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7D64C4]">
            <ShieldCheck className="h-3 w-3" /> Owner Only
          </span>
          <h2 className="mt-1 font-serif-display text-2xl font-semibold text-[#34222E]">
            Closer Pulse
          </h2>
          {stats && (
            <p className="text-[10px] text-[#8C6D7E]">
              Updated {new Date(stats.generatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void loadStats()}
            disabled={loading}
            className="closer-card flex h-9 w-9 items-center justify-center rounded-full text-[#C94D6E] transition active:scale-95 disabled:opacity-50"
            aria-label="Refresh stats"
            title="Refresh stats"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FCEEF2] px-3 py-2 text-[11px] font-bold text-[#C94D6E] transition active:scale-95"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to App
          </button>
        </div>
      </div>

      {error && (
        <div className="closer-card rounded-3xl border border-[#F2D6DE] bg-[#FFE9ED] p-4 text-center">
          <p className="text-xs font-semibold text-[#B23656]">{error.message}</p>
          <button
            type="button"
            onClick={() => void loadStats()}
            className="mt-2 rounded-full bg-white px-4 py-1.5 text-[11px] font-bold text-[#C94D6E] shadow-xs"
          >
            Try Again
          </button>
        </div>
      )}

      {loading && !stats && (
        <div className="closer-card flex h-44 flex-col items-center justify-center gap-2 rounded-[30px]">
          <Heart className="h-7 w-7 animate-soft-pulse fill-[#E56B8A] text-[#E56B8A]" />
          <p className="text-xs font-medium text-[#8C6D7E]">Counting hearts &amp; activity…</p>
        </div>
      )}

      {stats && (
        <>
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="closer-card rounded-[26px] p-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFF0F4] text-[#C94D6E]">
                <Users className="h-4 w-4" />
              </span>
              <p className="mt-2.5 text-[10px] font-bold uppercase tracking-wider text-[#8C6D7E]">
                Total Users
              </p>
              <p className="mt-0.5 font-serif-display text-2xl font-bold text-[#34222E]">
                {formatNumber(stats.users.total)}
              </p>
              <p className="mt-1 text-[10px] font-medium text-[#7C6372]">
                +{formatNumber(stats.users.new24h)} today · +{formatNumber(stats.users.new7d)} 7d
              </p>
            </div>

            <div className="closer-card rounded-[26px] p-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#ECFAF4] text-[#3F7A70]">
                <Activity className="h-4 w-4" />
              </span>
              <p className="mt-2.5 text-[10px] font-bold uppercase tracking-wider text-[#8C6D7E]">
                Active (24h)
              </p>
              <p className="mt-0.5 font-serif-display text-2xl font-bold text-[#34222E]">
                {formatNumber(stats.users.active24h)}
              </p>
              <p className="mt-1 text-[10px] font-medium text-[#7C6372]">
                {formatNumber(stats.users.active7d)} active in 7d
              </p>
            </div>

            <div className="closer-card rounded-[26px] p-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F3EEFF] text-[#7D64C4]">
                <Heart className="h-4 w-4 fill-current" />
              </span>
              <p className="mt-2.5 text-[10px] font-bold uppercase tracking-wider text-[#8C6D7E]">
                Paired Couples
              </p>
              <p className="mt-0.5 font-serif-display text-2xl font-bold text-[#34222E]">
                {formatNumber(stats.couples.paired)}
                <span className="text-sm font-semibold text-[#8C6D7E]">
                  {' '}/ {formatNumber(stats.couples.total)}
                </span>
              </p>
              <p className="mt-1 text-[10px] font-medium text-[#7C6372]">
                {stats.couples.pairingRate}% paired · {formatNumber(stats.couples.waiting)} waiting
              </p>
            </div>

            <div className="closer-card rounded-[26px] p-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFF4EC] text-[#C86649]">
                <Download className="h-4 w-4" />
              </span>
              <p className="mt-2.5 text-[10px] font-bold uppercase tracking-wider text-[#8C6D7E]">
                APK Downloads
              </p>
              <p className="mt-0.5 font-serif-display text-2xl font-bold text-[#34222E]">
                {formatNumber(stats.downloads.apkTotal)}
              </p>
              <p className="mt-1 text-[10px] font-medium text-[#7C6372]">
                {formatAgo(stats.downloads.lastApkDownloadAt)}
              </p>
            </div>
          </div>

          {/* Last 7 Days Activity */}
          <div className="closer-card rounded-[30px] p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-lg font-semibold text-[#34222E]">
                Last 7 Days Activity
              </h3>
              <div className="flex items-center gap-3 text-[10px] font-semibold text-[#7C6372]">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#E56B8A]" /> Users
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#9B89D9]" /> Couples
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-7 items-end gap-2">
              {stats.dailySeries.map((day) => {
                const userPct = day.newUsers > 0 ? Math.max(12, Math.round((day.newUsers / maxDaily) * 100)) : 4;
                const couplePct = day.newCouples > 0 ? Math.max(12, Math.round((day.newCouples / maxDaily) * 100)) : 4;
                return (
                  <div key={day.date} className="flex flex-col items-center">
                    <div className="flex h-24 w-full items-end justify-center gap-1 rounded-2xl bg-[#FFF9FA] px-1 pt-2 pb-1">
                      <div
                        className="closer-gradient w-2 rounded-t-full transition-all"
                        style={{ height: `${userPct}%`, opacity: day.newUsers > 0 ? 1 : 0.25 }}
                        title={`${day.label}: ${day.newUsers} new user${day.newUsers === 1 ? '' : 's'}`}
                      />
                      <div
                        className="w-2 rounded-t-full bg-[#9B89D9] transition-all"
                        style={{ height: `${couplePct}%`, opacity: day.newCouples > 0 ? 1 : 0.25 }}
                        title={`${day.label}: ${day.newCouples} new couple${day.newCouples === 1 ? '' : 's'}`}
                      />
                    </div>
                    <span className="mt-1.5 text-[9px] font-bold text-[#8C6D7E]">
                      {day.label.split(' ')[1]}
                    </span>
                    <span className="text-[9px] text-[#9B7A8B]">
                      {day.label.split(' ')[0]}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-[#F7E5EA] pt-2.5 text-[10px] text-[#7C6372]">
              <span>Active spaces (24h): <strong className="text-[#34222E]">{formatNumber(stats.couples.active24h)}</strong></span>
              <span>Active spaces (7d): <strong className="text-[#34222E]">{formatNumber(stats.couples.active7d)}</strong></span>
            </div>
          </div>

          {/* Feature Usage */}
          <div className="closer-card rounded-[30px] p-5">
            <h3 className="font-serif-display text-lg font-semibold text-[#34222E]">
              Feature Usage
            </h3>
            <p className="text-[11px] text-[#7C6372]">
              Live collection totals across all couple spaces
            </p>
            <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {engagementItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="rounded-2xl bg-[#FFF9FA] p-3">
                    <span className={`inline-flex h-7 w-7 items-center justify-center rounded-xl ${item.tint}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <p className="mt-2 font-serif-display text-xl font-bold text-[#34222E]">
                      {formatNumber(item.value)}
                    </p>
                    <p className="text-[10px] font-semibold text-[#8C6D7E]">{item.label}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Consoles */}
          <div className="closer-card rounded-[30px] p-5">
            <h3 className="font-serif-display text-lg font-semibold text-[#34222E]">
              Quick Consoles
            </h3>
            <div className="mt-3 space-y-2">
              <a
                href={`https://console.firebase.google.com/project/${stats.console.projectId}/authentication/users`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-2xl bg-[#FFF9FA] px-3.5 py-2.5 text-xs font-bold text-[#34222E] transition hover:bg-[#FFF0F4]"
              >
                <span>Firebase Auth Users</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#C94D6E]" />
              </a>
              <a
                href={`https://console.firebase.google.com/project/${stats.console.projectId}/firestore/databases/${stats.console.databaseId}/usage`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-2xl bg-[#FFF9FA] px-3.5 py-2.5 text-xs font-bold text-[#34222E] transition hover:bg-[#FFF0F4]"
              >
                <span>Firestore Usage ({stats.console.databaseId})</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#7D64C4]" />
              </a>
              <a
                href={`https://console.cloud.google.com/run/detail/asia-east1/closer-ldr/metrics?project=${stats.console.projectId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-2xl bg-[#FFF9FA] px-3.5 py-2.5 text-xs font-bold text-[#34222E] transition hover:bg-[#FFF0F4]"
              >
                <span>Cloud Run Metrics &amp; Logs</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#3F7A70]" />
              </a>
            </div>
          </div>

          <p className="px-2 text-center text-[10px] text-[#9B7A8B]">
            Aggregate counts only · Zero private notes, prompts, or photos are accessed.
          </p>
        </>
      )}
    </div>
  );
};
