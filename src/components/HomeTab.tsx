import React, { useEffect, useRef, useState } from 'react';
import {
  Heart,
  Plane,
  Sun,
  Moon,
  Sparkles,
  Send,
  Link2,
  Gamepad2,
  StickyNote,
  Camera,
  ChevronRight,
  Settings2,
  GripVertical,
  RotateCcw,
  Share2,
  Smartphone,
} from 'lucide-react';
import type { Couple, PingType, TabId, ThinkingPing, UserProfile } from '../types';
import { MOOD_OPTIONS, TIMEZONE_OPTIONS } from '../data/prompts';
import {
  generateCountdownStoryCard,
  generateLastHugStoryCard,
  type StoryCardResult,
} from '../lib/storyCard';
import { ShareStoryModal } from './ShareStoryModal';
import { detectInstallContext } from './InstallAppModal';
import {
  formatDayInZone,
  formatRelativeTime,
  formatShortDate,
  formatTimeInZone,
  getCountdownParts,
  getDaysSince,
  getElapsedParts,
  getHourInZone,
  isDaytime,
} from '../lib/time';

type HomeCardId = 'reunion' | 'lastHug' | 'clocks' | 'pings' | 'quickJump';

interface CardSnapshot {
  id: HomeCardId;
  top: number;
  height: number;
  mid: number;
}

interface DragState {
  id: HomeCardId;
  startIdx: number;
  targetIdx: number;
  offsetY: number;
  draggedHeight: number;
  gap: number;
  startPointerDocY: number;
  snapshots: CardSnapshot[];
}

const DEFAULT_CARD_ORDER: HomeCardId[] = ['reunion', 'lastHug', 'clocks', 'pings', 'quickJump'];
const CARD_ORDER_KEY = 'closer_home_card_order_v1';

function loadCardOrder(): HomeCardId[] {
  try {
    const raw = window.localStorage.getItem(CARD_ORDER_KEY);
    if (!raw) return DEFAULT_CARD_ORDER;
    const parsed = JSON.parse(raw);
    if (
      Array.isArray(parsed) &&
      parsed.length === DEFAULT_CARD_ORDER.length &&
      DEFAULT_CARD_ORDER.every((id) => parsed.includes(id)) &&
      new Set(parsed).size === DEFAULT_CARD_ORDER.length
    ) {
      return parsed as HomeCardId[];
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_CARD_ORDER;
}

interface HomeTabProps {
  signedIn: boolean;
  couple: Couple | null;
  me: UserProfile;
  partner: UserProfile | null;
  pings: ThinkingPing[];
  onOpenPairing: () => void;
  onOpenInstall: (platform?: 'ios' | 'android') => void;
  onNavigate: (tab: TabId) => void;
  onSendPing: (type: PingType, message: string) => Promise<void>;
  onUpdateMood: (mood: string) => Promise<void>;
  onUpdateProfileLocation: (city: string, timezone: string) => Promise<void>;
  onUpdateLastHug: (lastHugDate: string, lastHugNote: string) => Promise<void>;
}

const PING_ACTIONS: { type: PingType; emoji: string; label: string; defaultMsg: string; bg: string }[] = [
  { type: 'heartbeat', emoji: '💗', label: 'Miss You', defaultMsg: 'Sending you a giant heartbeat!', bg: 'bg-[#FFF0F4] text-[#C94D6E]' },
  { type: 'kiss', emoji: '😘', label: 'Kiss', defaultMsg: 'A sweet forehead kiss from miles away.', bg: 'bg-[#FFF4EC] text-[#C86649]' },
  { type: 'hug', emoji: '🫂', label: 'Warm Hug', defaultMsg: 'Wrapping you in the tightest virtual hug.', bg: 'bg-[#F3EEFF] text-[#6D56B3]' },
  { type: 'goodnight', emoji: '🌙', label: 'Goodnight', defaultMsg: 'Same moon, sweetest dreams my love.', bg: 'bg-[#EEF6F4] text-[#3F7A70]' },
];

export const HomeTab: React.FC<HomeTabProps> = ({
  signedIn,
  couple,
  me,
  partner,
  pings,
  onOpenPairing,
  onOpenInstall,
  onNavigate,
  onSendPing,
  onUpdateMood,
  onUpdateProfileLocation,
  onUpdateLastHug,
}) => {
  const installCtx = detectInstallContext();
  const [now, setNow] = useState(() => new Date());
  const [customPing, setCustomPing] = useState('');
  const [sending, setSending] = useState<PingType | null>(null);
  const [editingLoc, setEditingLoc] = useState(false);
  const [cityDraft, setCityDraft] = useState(me.city);
  const [tzDraft, setTzDraft] = useState(me.timezone);

  const defaultLastHugDate = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
  const lastHugDate = couple?.lastHugDate || defaultLastHugDate;
  const lastHugNote = couple?.lastHugNote ?? 'Holding onto that warm hug';
  const [editingLastHug, setEditingLastHug] = useState(false);
  const [lastHugDateDraft, setLastHugDateDraft] = useState(lastHugDate);
  const [lastHugNoteDraft, setLastHugNoteDraft] = useState(lastHugNote);
  const [savingLastHug, setSavingLastHug] = useState(false);
  const [shareCard, setShareCard] = useState<StoryCardResult | null>(null);
  const [shareTitle, setShareTitle] = useState('Share Story Card');

  // Draggable card order state (snapshot-based GPU transform reorder)
  const [cardOrder, setCardOrder] = useState<HomeCardId[]>(() => loadCardOrder());
  const [dragState, setDragState] = useState<DragState | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    try {
      window.localStorage.setItem(CARD_ORDER_KEY, JSON.stringify(cardOrder));
    } catch {
      // ignore storage errors
    }
  }, [cardOrder]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setCityDraft(me.city);
    setTzDraft(me.timezone);
  }, [me.city, me.timezone]);

  useEffect(() => {
    setLastHugDateDraft(lastHugDate);
    setLastHugNoteDraft(lastHugNote);
  }, [lastHugDate, lastHugNote]);

  const myHour = getHourInZone(now, me.timezone);
  const myDay = isDaytime(myHour);
  const partnerTz = partner?.timezone || 'Europe/London';
  const partnerHour = getHourInZone(now, partnerTz);
  const partnerDay = isDaytime(partnerHour);

  const hasReunionDate = couple ? Boolean(couple.reunionDate) : true;
  const reunionDate = couple
    ? couple.reunionDate
    : new Date(Date.now() + 28 * 86400000).toISOString().slice(0, 10);
  const reunionTitle = couple?.reunionTitle || 'Our Next Hug';
  const anniversaryDate = couple?.anniversaryDate || '2025-02-14';
  const countdown = getCountdownParts(reunionDate, now.getTime());
  const elapsed = getElapsedParts(lastHugDate, now.getTime());
  const daysTogether = getDaysSince(anniversaryDate);
  const progressPct = hasReunionDate
    ? Math.min(96, Math.max(12, 100 - Math.min(90, countdown.days) * 0.92))
    : 50;

  const isCustomOrder = cardOrder.some((id, idx) => id !== DEFAULT_CARD_ORDER[idx]);

  const handleDragStart = (id: HomeCardId, e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const startIdx = cardOrder.indexOf(id);
    if (startIdx === -1) return;

    const snapshots: CardSnapshot[] = cardOrder.map((cid) => {
      const el = cardRefs.current[cid];
      const r = el ? el.getBoundingClientRect() : { top: 0, height: 0 };
      const top = r.top + window.scrollY;
      return { id: cid, top, height: r.height, mid: top + r.height / 2 };
    });

    const gap =
      snapshots.length >= 2
        ? Math.max(0, snapshots[1].top - (snapshots[0].top + snapshots[0].height))
        : 16;

    const next: DragState = {
      id,
      startIdx,
      targetIdx: startIdx,
      offsetY: 0,
      draggedHeight: snapshots[startIdx].height,
      gap,
      startPointerDocY: e.clientY + window.scrollY,
      snapshots,
    };

    dragStateRef.current = next;
    setDragState(next);
    e.currentTarget.setPointerCapture(e.pointerId);
    navigator.vibrate?.(15);
  };

  const handleDragMove = (id: HomeCardId, e: React.PointerEvent<HTMLButtonElement>) => {
    const ds = dragStateRef.current;
    if (!ds || ds.id !== id) return;

    const first = ds.snapshots[0];
    const last = ds.snapshots[ds.snapshots.length - 1];
    const curr = ds.snapshots[ds.startIdx];
    const rawOffsetY = e.clientY + window.scrollY - ds.startPointerDocY;
    const minOffset = first.top - curr.top - 24;
    const maxOffset = last.top + last.height - (curr.top + curr.height) + 24;
    const offsetY = Math.max(minOffset, Math.min(maxOffset, rawOffsetY));
    const draggedMid = curr.mid + offsetY;

    let targetIdx = ds.startIdx;
    if (offsetY < 0) {
      for (let i = ds.startIdx - 1; i >= 0; i--) {
        if (draggedMid < ds.snapshots[i].mid) targetIdx = i;
        else break;
      }
    } else if (offsetY > 0) {
      for (let i = ds.startIdx + 1; i < ds.snapshots.length; i++) {
        if (draggedMid > ds.snapshots[i].mid) targetIdx = i;
        else break;
      }
    }

    if (targetIdx !== ds.targetIdx) {
      navigator.vibrate?.(8);
    }

    const updated: DragState = { ...ds, offsetY, targetIdx };
    dragStateRef.current = updated;
    setDragState(updated);
  };

  const handleDragEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const ds = dragStateRef.current;
    dragStateRef.current = null;
    setDragState(null);

    if (ds && ds.targetIdx !== ds.startIdx) {
      setCardOrder((prev) => {
        const next = [...prev];
        const [moved] = next.splice(ds.startIdx, 1);
        next.splice(ds.targetIdx, 0, moved);
        return next;
      });
    }
  };

  const renderHandle = (id: HomeCardId, tone: 'light' | 'blush') => (
    <button
      type="button"
      onPointerDown={(e) => handleDragStart(id, e)}
      onPointerMove={(e) => handleDragMove(id, e)}
      onPointerUp={handleDragEnd}
      onPointerCancel={handleDragEnd}
      aria-label="Drag to reorder"
      title="Drag to reorder"
      className={`touch-none select-none cursor-grab active:cursor-grabbing flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
        tone === 'light'
          ? 'bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm'
          : 'bg-[#FCEEF2] text-[#A27C8E] hover:bg-[#F7DCE4]'
      }`}
    >
      <GripVertical className="h-4 w-4" />
    </button>
  );

  const handleSaveLastHug = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLastHug(true);
    try {
      await onUpdateLastHug(lastHugDateDraft, lastHugNoteDraft.trim().slice(0, 80));
      setEditingLastHug(false);
    } finally {
      setSavingLastHug(false);
    }
  };

  const handleHuggedToday = async () => {
    setSavingLastHug(true);
    const todayIso = new Date().toISOString().slice(0, 10);
    try {
      await onUpdateLastHug(todayIso, lastHugNoteDraft.trim().slice(0, 80) || 'Fresh warm hug today!');
      setEditingLastHug(false);
    } finally {
      setSavingLastHug(false);
    }
  };

  const handlePing = async (type: PingType, fallback: string) => {
    setSending(type);
    try {
      await onSendPing(type, customPing.trim() || fallback);
      setCustomPing('');
    } finally {
      setSending(null);
    }
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateProfileLocation(cityDraft.trim() || me.city, tzDraft);
    setEditingLoc(false);
  };

  const myMoodObj = MOOD_OPTIONS.find((m) => m.id === me.mood) || MOOD_OPTIONS[0];
  const partnerMoodObj = MOOD_OPTIONS.find((m) => m.id === (partner?.mood || 'Cozy')) || MOOD_OPTIONS[1];

  const renderCardContent = (id: HomeCardId) => {
    switch (id) {
      case 'reunion':
        return (
          <div className="relative overflow-hidden rounded-[32px] p-5 text-white shadow-[0_18px_40px_-14px_rgba(229,107,138,0.45)] closer-gradient">
            <div className="pointer-events-none absolute -top-10 -right-8 h-36 w-36 rounded-full bg-white/15 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-[#FFE2C6]/25 blur-2xl" />

            <div className="relative flex items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold backdrop-blur-sm">
                  <Sparkles className="h-3 w-3" /> {daysTogether} days together
                </span>
                <h2 className="mt-3 font-serif-display text-2xl font-semibold leading-tight">
                  {reunionTitle}
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    const card = await generateCountdownStoryCard({
                      title: reunionTitle,
                      daysTogether,
                      hasDate: hasReunionDate,
                      days: countdown.days,
                      hours: countdown.hours,
                      minutes: countdown.minutes,
                      cityA: me.city,
                      cityB: partner?.city || 'My Love',
                    });
                    setShareTitle('Share Countdown Story');
                    setShareCard(card);
                  }}
                  aria-label="Share countdown story"
                  title="Share to Story"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition hover:bg-white/30"
                >
                  <Share2 className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => onNavigate('us')}
                  className="rounded-full bg-white/20 px-3 py-1.5 text-[11px] font-semibold backdrop-blur-sm transition hover:bg-white/30"
                >
                  {hasReunionDate ? 'Edit' : 'Set Date'}
                </button>
                {renderHandle('reunion', 'light')}
              </div>
            </div>

            {hasReunionDate ? (
              <div className="relative mt-4 grid grid-cols-4 gap-2 text-center">
                {[
                  { val: countdown.days, label: 'DAYS' },
                  { val: String(countdown.hours).padStart(2, '0'), label: 'HRS' },
                  { val: String(countdown.minutes).padStart(2, '0'), label: 'MIN' },
                  { val: String(countdown.seconds).padStart(2, '0'), label: 'SEC' },
                ].map((b) => (
                  <div key={b.label} className="rounded-2xl bg-white/20 px-2 py-2.5 backdrop-blur-md">
                    <p className="font-serif-display text-2xl font-bold leading-none">{b.val}</p>
                    <p className="mt-1 text-[9px] font-bold tracking-[0.16em] text-white/85">{b.label}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="relative mt-4 rounded-2xl bg-white/20 px-4 py-3.5 text-center backdrop-blur-md">
                <p className="font-hand text-2xl leading-snug text-white">
                  Next meetup not booked yet — soon, my love ✨
                </p>
                <p className="mt-0.5 text-[11px] text-white/85">
                  Tap &ldquo;Set Date&rdquo; whenever tickets are ready!
                </p>
              </div>
            )}

            {/* Cute flight arc progress */}
            <div className="relative mt-4 flex items-center gap-2 text-[11px] font-medium text-white/95">
              <span className="max-w-[76px] truncate">{me.city}</span>
              <div className="relative h-1.5 flex-1 rounded-full bg-white/25">
                <div
                  className="h-full rounded-full bg-white/90 transition-all duration-700"
                  style={{ width: `${progressPct}%` }}
                />
                <span
                  className="absolute -top-2.5 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-white text-[#E56B8A] shadow-sm"
                  style={{ left: `${progressPct}%` }}
                >
                  <Plane className="h-3 w-3 rotate-45" />
                </span>
              </div>
              <span className="max-w-[76px] truncate">{partner?.city || 'Your Love'}</span>
            </div>
          </div>
        );

      case 'lastHug':
        return (
          <div className="closer-card closer-soft-grad rounded-[28px] p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7D64C4] shadow-xs">
                  🫂 Our Last Hug
                </span>
                <p className="mt-1.5 text-[11px] font-medium text-[#7C6372]">
                  {elapsed.valid ? `Since ${formatShortDate(lastHugDate)}` : 'Set the date of your last meetup'}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    const card = await generateLastHugStoryCard({
                      days: elapsed.days,
                      hours: elapsed.hours,
                      minutes: elapsed.minutes,
                      dateFormatted: elapsed.valid ? formatShortDate(lastHugDate) : '',
                      note: lastHugNote,
                      cityA: me.city,
                      cityB: partner?.city || 'My Love',
                      spaceName: couple?.name || 'Closer',
                    });
                    setShareTitle('Share Last Hug Story');
                    setShareCard(card);
                  }}
                  aria-label="Share last hug story"
                  title="Share to Story"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[#7D64C4] shadow-xs transition hover:bg-white"
                >
                  <Share2 className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setEditingLastHug((v) => !v)}
                  className="rounded-full bg-white/85 px-3 py-1 text-[11px] font-bold text-[#C94D6E] shadow-xs transition hover:bg-white"
                >
                  {editingLastHug ? 'Close' : 'Edit'}
                </button>
                {renderHandle('lastHug', 'blush')}
              </div>
            </div>

            {elapsed.valid ? (
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[
                  { val: elapsed.days, label: elapsed.days === 1 ? 'DAY AGO' : 'DAYS AGO' },
                  { val: String(elapsed.hours).padStart(2, '0'), label: 'HRS' },
                  { val: String(elapsed.minutes).padStart(2, '0'), label: 'MIN' },
                ].map((b) => (
                  <div key={b.label} className="rounded-2xl border border-[#F3DCE4] bg-white/75 px-2 py-2.5">
                    <p className="font-serif-display text-2xl font-bold leading-none text-[#34222E]">
                      {b.val}
                    </p>
                    <p className="mt-1 text-[9px] font-bold tracking-[0.14em] text-[#9B7A8B]">
                      {b.label}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}

            {lastHugNote && !editingLastHug && (
              <p className="font-hand mt-2.5 text-center text-xl leading-snug text-[#5D4151]">
                &ldquo;{lastHugNote}&rdquo;
              </p>
            )}

            {editingLastHug && (
              <form onSubmit={handleSaveLastHug} className="mt-3 space-y-2 rounded-2xl border border-[#F2D6DE] bg-white/90 p-3">
                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#8B6F7E]">
                    Last hug date
                  </label>
                  <input
                    type="date"
                    value={lastHugDateDraft}
                    onChange={(e) => setLastHugDateDraft(e.target.value)}
                    max={new Date().toISOString().slice(0, 10)}
                    className="w-full rounded-xl border border-[#F2D6DE] bg-[#FFFDFC] px-3 py-1.5 text-xs outline-none focus:border-[#E56B8A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#8B6F7E]">
                    Sweet memory note
                  </label>
                  <input
                    value={lastHugNoteDraft}
                    onChange={(e) => setLastHugNoteDraft(e.target.value)}
                    maxLength={80}
                    placeholder="e.g. Airport gate hug in the rain"
                    className="w-full rounded-xl border border-[#F2D6DE] bg-[#FFFDFC] px-3 py-1.5 text-xs outline-none focus:border-[#E56B8A]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={savingLastHug}
                    onClick={handleHuggedToday}
                    className="rounded-xl border border-[#E5C9F4] bg-[#F4F0FF] py-2 text-[11px] font-bold text-[#6D56B3] transition active:scale-95 disabled:opacity-60"
                  >
                    Hugged Today! 🫂
                  </button>
                  <button
                    type="submit"
                    disabled={savingLastHug}
                    className="closer-gradient rounded-xl py-2 text-[11px] font-bold text-white transition active:scale-95 disabled:opacity-60"
                  >
                    {savingLastHug ? 'Saving…' : 'Save'}
                  </button>
                </div>
              </form>
            )}
          </div>
        );

      case 'clocks':
        return (
          <div className="closer-card rounded-[28px] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9B7A8B]">
                Under the Same Sky
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setEditingLoc((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#FCEEF2] px-2.5 py-1 text-[11px] font-semibold text-[#C94D6E]"
                >
                  <Settings2 className="h-3 w-3" /> City
                </button>
                {renderHandle('clocks', 'blush')}
              </div>
            </div>

            {editingLoc && (
              <form onSubmit={handleSaveLocation} className="mb-3 grid grid-cols-1 gap-2 rounded-2xl bg-[#FFF6F8] p-3 sm:grid-cols-3">
                <input
                  value={cityDraft}
                  onChange={(e) => setCityDraft(e.target.value)}
                  maxLength={80}
                  placeholder="Your city"
                  className="rounded-xl border border-[#F2D6DE] bg-white px-3 py-1.5 text-xs outline-none"
                />
                <select
                  value={tzDraft}
                  onChange={(e) => setTzDraft(e.target.value)}
                  className="rounded-xl border border-[#F2D6DE] bg-white px-2 py-1.5 text-xs outline-none"
                >
                  {!TIMEZONE_OPTIONS.some((t) => t.tz === tzDraft) && (
                    <option value={tzDraft}>{tzDraft}</option>
                  )}
                  {TIMEZONE_OPTIONS.map((t) => (
                    <option key={t.tz} value={t.tz}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <button type="submit" className="closer-gradient rounded-xl py-1.5 text-xs font-bold text-white">
                  Save
                </button>
              </form>
            )}

            <div className="grid grid-cols-2 gap-3">
              {/* Me */}
              <div className={`rounded-2xl p-3.5 ${myDay ? 'bg-[#FFF5EC]' : 'bg-[#F2EEFF]'}`}>
                <div className="flex items-center justify-between">
                  <span className="truncate text-xs font-bold text-[#34222E]">
                    {me.displayName.split(' ')[0]}
                  </span>
                  {myDay ? (
                    <Sun className="h-4 w-4 text-[#EA9B4B]" />
                  ) : (
                    <Moon className="h-4 w-4 text-[#7F6AC9]" />
                  )}
                </div>
                <p className="mt-1.5 font-serif-display text-2xl font-bold text-[#34222E]">
                  {formatTimeInZone(now, me.timezone)}
                </p>
                <p className="text-[10px] text-[#7C6372]">
                  {me.city} · {formatDayInZone(now, me.timezone)}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-semibold text-[#583D4D]">
                  {myMoodObj.emoji} {myMoodObj.label}
                </span>
              </div>

              {/* Partner */}
              <div className={`rounded-2xl p-3.5 ${partnerDay ? 'bg-[#FFF0F4]' : 'bg-[#ECE9FF]'}`}>
                <div className="flex items-center justify-between">
                  <span className="truncate text-xs font-bold text-[#34222E]">
                    {partner ? partner.displayName.split(' ')[0] : 'My Love'}
                  </span>
                  {partnerDay ? (
                    <Sun className="h-4 w-4 text-[#E56B8A]" />
                  ) : (
                    <Moon className="h-4 w-4 text-[#7F6AC9]" />
                  )}
                </div>
                <p className="mt-1.5 font-serif-display text-2xl font-bold text-[#34222E]">
                  {formatTimeInZone(now, partnerTz)}
                </p>
                <p className="text-[10px] text-[#7C6372]">
                  {partner?.city || 'Waiting to pair'} · {formatDayInZone(now, partnerTz)}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-semibold text-[#583D4D]">
                  {partnerMoodObj.emoji} {partnerMoodObj.label}
                </span>
              </div>
            </div>

            {/* My mood selector */}
            <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {MOOD_OPTIONS.map((m) => {
                const active = me.mood === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => onUpdateMood(m.id)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                      active
                        ? 'closer-gradient text-white shadow-sm'
                        : 'bg-[#FFF3F6] text-[#6D5160] hover:bg-[#FDE5EC]'
                    }`}
                  >
                    {m.emoji} {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 'pings':
        return (
          <div className="closer-card rounded-[28px] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="font-serif-display text-lg font-semibold text-[#34222E]">
                  Thinking of You
                </h3>
                <p className="text-[11px] text-[#7C6372]">Tap to send an instant cute nudge</p>
              </div>
              <div className="flex items-center gap-2">
                <Heart className="h-5 w-5 animate-soft-pulse fill-[#E56B8A] text-[#E56B8A]" />
                {renderHandle('pings', 'blush')}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {PING_ACTIONS.map((p) => (
                <button
                  key={p.type}
                  disabled={sending !== null}
                  onClick={() => handlePing(p.type, p.defaultMsg)}
                  className={`${p.bg} flex flex-col items-center justify-center rounded-2xl py-3 transition hover:scale-[1.03] active:scale-95 disabled:opacity-60`}
                >
                  <span className="text-2xl leading-none">{p.emoji}</span>
                  <span className="mt-1.5 text-[10px] font-bold">{p.label}</span>
                </button>
              ))}
            </div>

            <div className="mt-3 flex items-center gap-2">
              <input
                value={customPing}
                onChange={(e) => setCustomPing(e.target.value)}
                maxLength={140}
                placeholder="Add a sweet little whisper…"
                className="flex-1 rounded-2xl border border-[#F2D6DE] bg-[#FFF9FA] px-3.5 py-2.5 text-xs outline-none focus:border-[#E56B8A]"
              />
              <button
                onClick={() => handlePing('missyou', 'Just wanted to say I miss you so much!')}
                disabled={sending !== null}
                className="closer-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm transition active:scale-95"
                aria-label="Send love nudge"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>

            {pings.length > 0 && (
              <div className="mt-3 space-y-2 border-t border-[#F7E5EA] pt-3">
                {pings.slice(0, 3).map((ping) => {
                  const emoji =
                    ping.type === 'kiss' ? '😘' : ping.type === 'hug' ? '🫂' : ping.type === 'goodnight' ? '🌙' : '💗';
                  return (
                    <div key={ping.id} className="flex items-start gap-2.5 rounded-2xl bg-[#FFF8FA] px-3 py-2">
                      <span className="text-base leading-none mt-0.5">{emoji}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-[#34222E]">
                          <span className="font-bold">{ping.senderName.split(' ')[0]}</span>{' '}
                          <span className="text-[#694E5D]">{ping.message}</span>
                        </p>
                      </div>
                      <span className="shrink-0 text-[10px] text-[#9B7A8B]">
                        {formatRelativeTime(ping.createdAt)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );

      case 'quickJump':
        return (
          <div className="closer-card rounded-[28px] p-3.5">
            <div className="mb-2.5 flex items-center justify-between px-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9B7A8B]">
                Quick Jump
              </p>
              {renderHandle('quickJump', 'blush')}
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                onClick={() => onNavigate('notes')}
                className="flex flex-col items-center rounded-2xl bg-[#FFF9FA] p-3 text-center transition active:scale-95"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF0F4] text-[#E56B8A]">
                  <StickyNote className="h-5 w-5" />
                </span>
                <span className="mt-2 text-xs font-bold text-[#34222E]">Live Notes</span>
                <span className="text-[10px] text-[#8B6F7E]">& Doodle</span>
              </button>

              <button
                onClick={() => onNavigate('games')}
                className="flex flex-col items-center rounded-2xl bg-[#FAF8FF] p-3 text-center transition active:scale-95"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F3EEFF] text-[#8A73CF]">
                  <Gamepad2 className="h-5 w-5" />
                </span>
                <span className="mt-2 text-xs font-bold text-[#34222E]">Mini-Games</span>
                <span className="text-[10px] text-[#8B6F7E]">Play Live</span>
              </button>

              <button
                onClick={() => onNavigate('memories')}
                className="flex flex-col items-center rounded-2xl bg-[#FFFAF4] p-3 text-center transition active:scale-95"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF4E8] text-[#D9825B]">
                  <Camera className="h-5 w-5" />
                </span>
                <span className="mt-2 text-xs font-bold text-[#34222E]">Polaroids</span>
                <span className="text-[10px] text-[#8B6F7E]">Memory Jar</span>
              </button>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="animate-fade-in space-y-4 pb-6">
      {/* Smart Install Card (iPhone Add to Home Screen + Android APK, hidden in standalone mode) */}
      {!installCtx.isStandalone && (
        <button
          type="button"
          onClick={() => onOpenInstall()}
          className="closer-card flex w-full items-center justify-between rounded-3xl px-4 py-3 text-left transition active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0F4] text-[#E56B8A]">
              <Smartphone className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-[#34222E]">
                {installCtx.isIOS
                  ? 'Add Closer to iPhone Home Screen'
                  : 'Get Closer on Android & iPhone'}
              </p>
              <p className="text-[10px] text-[#7C6372]">
                {installCtx.isIOS
                  ? '3 quick taps in Safari · Opens fullscreen like an app'
                  : 'Android .apk + widget, or iPhone Home Screen'}
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-[#B694A6]" />
        </button>
      )}

      {/* Pairing prompt strip */}
      {(!signedIn || !couple || couple.memberIds.length < 2) && (
        <button
          onClick={onOpenPairing}
          className="closer-card flex w-full items-center justify-between rounded-3xl px-4 py-3 text-left transition active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <span className="closer-lavender-grad flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white">
              <Link2 className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-[#34222E]">
                {!signedIn
                  ? 'Preview mode — Sign in to save & sync live'
                  : !couple
                    ? 'Create or join your couple space'
                    : `Invite code: ${couple.inviteCode} (waiting for partner)`}
              </p>
              <p className="text-[11px] text-[#7C6372]">
                {!signedIn
                  ? 'Tap to sign in with Google and connect two phones'
                  : !couple
                    ? 'Pair with a cute 6-character code'
                    : 'Tap to copy & send to your favorite person'}
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-[#B694A6]" />
        </button>
      )}

      {/* Draggable Home Cards */}
      <div className="space-y-4">
        {cardOrder.map((id, idx) => {
          const isDragging = dragState?.id === id;
          let shiftY = 0;
          if (dragState && !isDragging) {
            if (dragState.startIdx < idx && idx <= dragState.targetIdx) {
              shiftY = -(dragState.draggedHeight + dragState.gap);
            } else if (dragState.targetIdx <= idx && idx < dragState.startIdx) {
              shiftY = dragState.draggedHeight + dragState.gap;
            }
          }
          return (
            <div
              key={id}
              ref={(el) => {
                cardRefs.current[id] = el;
              }}
              className={
                isDragging
                  ? 'relative z-30 select-none rounded-[32px] ring-2 ring-[#E56B8A]/50 shadow-2xl'
                  : 'relative'
              }
              style={
                isDragging
                  ? {
                      transform: `translate3d(0, ${dragState.offsetY}px, 0) scale(1.02)`,
                      willChange: 'transform',
                    }
                  : dragState
                    ? {
                        transform: `translate3d(0, ${shiftY}px, 0)`,
                        transition: 'transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1)',
                      }
                    : undefined
              }
            >
              {renderCardContent(id)}
            </div>
          );
        })}
      </div>

      {isCustomOrder && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setCardOrder(DEFAULT_CARD_ORDER)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-[11px] font-semibold text-[#8C6D7E] shadow-xs transition hover:bg-white hover:text-[#C94D6E]"
          >
            <RotateCcw className="h-3 w-3" /> Reset card order
          </button>
        </div>
      )}

      <ShareStoryModal
        card={shareCard}
        title={shareTitle}
        onClose={() => setShareCard(null)}
      />
    </div>
  );
};
