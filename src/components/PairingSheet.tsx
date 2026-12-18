import React, { useState } from 'react';
import { X, Copy, Check, Heart, Sparkles, ExternalLink, LogIn } from 'lucide-react';
import type { Couple } from '../types';
import { getStandaloneUrl, isEmbeddedFrame } from '../lib/firebase';
import { guessBrowserTimezone, shortCityFromTz } from '../lib/time';
import { TIMEZONE_OPTIONS } from '../data/prompts';

interface PairingSheetProps {
  open: boolean;
  onClose: () => void;
  signedIn: boolean;
  userName: string;
  couple: Couple | null;
  authNotice: { message: string; needsExternalBrowser?: boolean } | null;
  onGoogleSignIn: () => Promise<void>;
  onCreateSpace: (payload: {
    name: string;
    displayName: string;
    reunionTitle: string;
    reunionDate: string;
    anniversaryDate: string;
    lastHugDate?: string;
    lastHugNote?: string;
    timezone: string;
    city: string;
  }) => Promise<void>;
  onOpenInstall?: (platform: 'ios' | 'android') => void;
  onJoinSpace: (payload: {
    inviteCode: string;
    displayName: string;
    timezone: string;
    city: string;
  }) => Promise<void>;
}

export const PairingSheet: React.FC<PairingSheetProps> = ({
  open,
  onClose,
  signedIn,
  userName,
  couple,
  authNotice,
  onGoogleSignIn,
  onCreateSpace,
  onOpenInstall,
  onJoinSpace,
}) => {
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [spaceName, setSpaceName] = useState('');
  const [displayName, setDisplayName] = useState(userName || '');
  const [reunionTitle, setReunionTitle] = useState('Our Next Hug');
  const [reunionDate, setReunionDate] = useState('');
  const [anniversaryDate, setAnniversaryDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [lastHugDate, setLastHugDate] = useState(() =>
    new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10)
  );
  const [timezone, setTimezone] = useState(() => guessBrowserTimezone());
  const [city, setCity] = useState(() => shortCityFromTz(guessBrowserTimezone()));
  const [inviteCode, setInviteCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopy = async () => {
    if (!couple?.inviteCode) return;
    try {
      await navigator.clipboard.writeText(couple.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onCreateSpace({
        name: spaceName.trim() || 'Our Cozy Little World',
        displayName: displayName.trim() || userName || 'Me',
        reunionTitle: reunionTitle.trim() || 'Our Next Hug',
        reunionDate,
        anniversaryDate,
        lastHugDate,
        lastHugNote: 'Holding onto that warm hug',
        timezone,
        city: city.trim() || shortCityFromTz(timezone),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create space.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onJoinSpace({
        inviteCode: inviteCode.trim().toUpperCase(),
        displayName: displayName.trim() || userName || 'Partner',
        timezone,
        city: city.trim() || shortCityFromTz(timezone),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join space.');
    } finally {
      setBusy(false);
    }
  };

  const embedded = isEmbeddedFrame();

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#34222E]/35 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="animate-fade-in max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-[30px] bg-[#FFFDFC] p-6 shadow-2xl sm:rounded-[30px]">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="closer-gradient flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-sm">
              <Heart className="h-5 w-5 fill-white" />
            </span>
            <div>
              <h2 className="font-serif-display text-xl font-semibold text-[#34222E]">
                {couple ? 'Our Couple Code' : signedIn ? 'Pair with Your Person' : 'Sign in to Closer'}
              </h2>
              <p className="text-xs text-[#7C6372]">Together across the miles</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FCECEF] text-[#7C6372] transition hover:bg-[#F7DCE2]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {authNotice && (
          <div className="mb-4 rounded-2xl border border-[#F3CCD6] bg-[#FFF2F5] p-3 text-xs text-[#8D3B53]">
            <p className="font-medium">{authNotice.message}</p>
            {(authNotice.needsExternalBrowser || embedded) && (
              <a
                href={getStandaloneUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 font-semibold text-[#C94D6E] underline"
              >
                Open in Browser to Sign In <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}

        {!signedIn ? (
          <div className="space-y-4">
            <div className="closer-soft-grad rounded-3xl p-4 text-center">
              <Sparkles className="mx-auto mb-2 h-6 w-6 text-[#E56B8A]" />
              <p className="text-sm leading-relaxed text-[#583D4D]">
                Sign in to save your live notes, doodles, games, daily answers, countdown, and Polaroid memories with your partner.
              </p>
            </div>
            <button
              onClick={onGoogleSignIn}
              className="closer-gradient flex w-full items-center justify-center gap-2.5 rounded-2xl py-3.5 text-sm font-bold text-white shadow-md transition active:scale-[0.98]"
            >
              <LogIn className="h-4 w-4" />
              Sign in with Google
            </button>
            {embedded && (
              <a
                href={getStandaloneUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-[#F2D6DE] bg-white py-2.5 text-xs font-semibold text-[#C94D6E]"
              >
                Open in Browser to Sign In <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        ) : couple ? (
          <div className="space-y-4">
            <div className="closer-soft-grad rounded-3xl p-5 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9B7A8B]">
                Invite Code
              </p>
              <p className="mt-2 font-serif-display text-4xl font-bold tracking-[0.18em] text-[#C94D6E]">
                {couple.inviteCode}
              </p>
              <p className="mt-2 text-xs text-[#7C6372]">
                {couple.memberIds.length >= 2
                  ? 'Both hearts are connected and synced live 💕'
                  : 'Send this code to your partner so they can join your space!'}
              </p>
              <button
                onClick={handleCopy}
                className="closer-gradient mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-95"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied!' : 'Copy Invite Code'}
              </button>
            </div>
            <button
              onClick={onClose}
              className="w-full rounded-2xl border border-[#F2D6DE] bg-white py-3 text-sm font-semibold text-[#583D4D]"
            >
              Back to Closer
            </button>
          </div>
        ) : (
          <div>
            <div className="mb-4 grid grid-cols-2 rounded-2xl bg-[#FCEEF2] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('create');
                  setError('');
                }}
                className={`rounded-xl py-2 text-xs font-bold transition ${
                  mode === 'create' ? 'bg-white text-[#C94D6E] shadow-sm' : 'text-[#8C6D7E]'
                }`}
              >
                Create Space
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('join');
                  setError('');
                }}
                className={`rounded-xl py-2 text-xs font-bold transition ${
                  mode === 'join' ? 'bg-white text-[#C94D6E] shadow-sm' : 'text-[#8C6D7E]'
                }`}
              >
                Join Partner
              </button>
            </div>

            {error && (
              <div className="mb-3 rounded-xl bg-[#FFE9ED] px-3 py-2 text-xs font-medium text-[#B23656]">
                {error}
              </div>
            )}

            {mode === 'create' ? (
              <form onSubmit={handleCreate} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#7C6372]">Your nickname</label>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={80}
                    placeholder="e.g. Aman"
                    className="w-full rounded-2xl border border-[#F2D6DE] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#E56B8A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#7C6372]">Couple space name</label>
                  <input
                    value={spaceName}
                    onChange={(e) => setSpaceName(e.target.value)}
                    maxLength={80}
                    placeholder="e.g. Our Little World"
                    className="w-full rounded-2xl border border-[#F2D6DE] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#E56B8A]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#7C6372]">Your city</label>
                    <input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      maxLength={80}
                      placeholder="Mumbai"
                      className="w-full rounded-2xl border border-[#F2D6DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#E56B8A]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#7C6372]">Timezone</label>
                    <select
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="w-full rounded-2xl border border-[#F2D6DE] bg-white px-2.5 py-2.5 text-xs outline-none focus:border-[#E56B8A]"
                    >
                      {!TIMEZONE_OPTIONS.some((t) => t.tz === timezone) && (
                        <option value={timezone}>{timezone}</option>
                      )}
                      {TIMEZONE_OPTIONS.map((t) => (
                        <option key={t.tz} value={t.tz}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#7C6372]">Next meetup (optional)</label>
                    <input
                      type="date"
                      value={reunionDate}
                      onChange={(e) => setReunionDate(e.target.value)}
                      className="w-full rounded-2xl border border-[#F2D6DE] bg-white px-3 py-2 text-xs outline-none focus:border-[#E56B8A]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#7C6372]">Last hug date</label>
                    <input
                      type="date"
                      value={lastHugDate}
                      onChange={(e) => setLastHugDate(e.target.value)}
                      max={new Date().toISOString().slice(0, 10)}
                      className="w-full rounded-2xl border border-[#F2D6DE] bg-white px-3 py-2 text-xs outline-none focus:border-[#E56B8A]"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#7C6372]">Anniversary</label>
                  <input
                    type="date"
                    value={anniversaryDate}
                    onChange={(e) => setAnniversaryDate(e.target.value)}
                    className="w-full rounded-2xl border border-[#F2D6DE] bg-white px-3 py-2 text-xs outline-none focus:border-[#E56B8A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#7C6372]">Countdown label</label>
                  <input
                    value={reunionTitle}
                    onChange={(e) => setReunionTitle(e.target.value)}
                    maxLength={80}
                    placeholder="Our Next Hug"
                    className="w-full rounded-2xl border border-[#F2D6DE] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#E56B8A]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="closer-gradient mt-2 w-full rounded-2xl py-3 text-sm font-bold text-white shadow-md transition active:scale-[0.98] disabled:opacity-60"
                >
                  {busy ? 'Creating your cozy space…' : 'Create Our Space 💕'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleJoin} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#7C6372]">6-character invite code</label>
                  <input
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    maxLength={12}
                    placeholder="ABC123"
                    className="w-full rounded-2xl border border-[#F2D6DE] bg-white px-4 py-3 text-center font-serif-display text-2xl font-bold tracking-[0.2em] text-[#C94D6E] uppercase outline-none focus:border-[#E56B8A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#7C6372]">Your nickname</label>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={80}
                    placeholder="Your sweet name"
                    className="w-full rounded-2xl border border-[#F2D6DE] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#E56B8A]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#7C6372]">Your city</label>
                    <input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      maxLength={80}
                      className="w-full rounded-2xl border border-[#F2D6DE] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#E56B8A]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#7C6372]">Timezone</label>
                    <select
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="w-full rounded-2xl border border-[#F2D6DE] bg-white px-2.5 py-2.5 text-xs outline-none focus:border-[#E56B8A]"
                    >
                      {!TIMEZONE_OPTIONS.some((t) => t.tz === timezone) && (
                        <option value={timezone}>{timezone}</option>
                      )}
                      {TIMEZONE_OPTIONS.map((t) => (
                        <option key={t.tz} value={t.tz}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={busy || inviteCode.trim().length < 6}
                  className="closer-gradient mt-2 w-full rounded-2xl py-3 text-sm font-bold text-white shadow-md transition active:scale-[0.98] disabled:opacity-60"
                >
                  {busy ? 'Connecting hearts…' : 'Join Partner Space 💗'}
                </button>
              </form>
            )}
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-[#F7E5EA] pt-3 text-center">
          <button
            type="button"
            onClick={() => onOpenInstall?.('ios')}
            className="text-[11px] font-semibold text-[#9B7A8B] underline decoration-[#E5B8C6] underline-offset-2 transition hover:text-[#C94D6E]"
          >
            iPhone: Add to Home Screen
          </button>
          <span className="text-[#E5CBD5]">·</span>
          <a
            href="/download/closer-ldr.apk"
            download="Closer-Android.apk"
            className="text-[11px] font-semibold text-[#9B7A8B] underline decoration-[#E5B8C6] underline-offset-2 transition hover:text-[#C94D6E]"
          >
            Android App (.apk)
          </a>
        </div>
      </div>
    </div>
  );
};
