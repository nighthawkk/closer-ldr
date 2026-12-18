import React, { useEffect, useState } from 'react';
import {
  Lock,
  Sparkles,
  CalendarHeart,
  Plane,
  Heart,
  Star,
  Plus,
  Check,
  Trash2,
  Film,
  Coffee,
  MapPin,
  Send,
} from 'lucide-react';
import type { BucketCategory, BucketItem, Couple, DailyPrompt, Milestone, MilestoneIcon } from '../types';
import { getDailyPromptForDate, getTodayDateKey } from '../data/prompts';
import { getDaysSince } from '../lib/time';

interface UsTabProps {
  currentUid: string;
  partnerName: string;
  couple: Couple | null;
  dailyPrompts: DailyPrompt[];
  milestones: Milestone[];
  bucketItems: BucketItem[];
  onSubmitDailyAnswer: (dateKey: string, answer: string) => Promise<void>;
  onUpdateCoupleDates: (updates: {
    reunionTitle?: string;
    reunionDate?: string;
    anniversaryDate?: string;
    lastHugDate?: string;
    lastHugNote?: string;
  }) => Promise<void>;
  onAddMilestone: (title: string, date: string, icon: MilestoneIcon, note: string) => Promise<void>;
  onDeleteMilestone: (id: string) => Promise<void>;
  onAddBucketItem: (title: string, category: BucketCategory) => Promise<void>;
  onToggleBucketItem: (item: BucketItem) => Promise<void>;
  onDeleteBucketItem: (id: string) => Promise<void>;
}

const BUCKET_CATS: { id: BucketCategory | 'all'; label: string; emoji: string }[] = [
  { id: 'all', label: 'All', emoji: '✨' },
  { id: 'watch', label: 'Watch', emoji: '🎬' },
  { id: 'date', label: 'Dates', emoji: '💌' },
  { id: 'meetup', label: 'Meetup', emoji: '✈️' },
  { id: 'food', label: 'Food', emoji: '🍰' },
];

const MILESTONE_ICONS: { id: MilestoneIcon; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'heart', label: 'Heart', icon: Heart },
  { id: 'plane', label: 'Trip', icon: Plane },
  { id: 'calendar', label: 'Date', icon: CalendarHeart },
  { id: 'sparkles', label: 'Magic', icon: Sparkles },
  { id: 'star', label: 'Star', icon: Star },
];

export const UsTab: React.FC<UsTabProps> = ({
  currentUid,
  partnerName,
  couple,
  dailyPrompts,
  milestones,
  bucketItems,
  onSubmitDailyAnswer,
  onUpdateCoupleDates,
  onAddMilestone,
  onDeleteMilestone,
  onAddBucketItem,
  onToggleBucketItem,
  onDeleteBucketItem,
}) => {
  const todayKey = getTodayDateKey();
  const todayDoc = dailyPrompts.find((p) => p.dateKey === todayKey) || null;
  const todayQuestion = todayDoc?.promptText || getDailyPromptForDate(todayKey);
  const myAnswer = todayDoc?.answers?.[currentUid] || '';
  const partnerEntry = Object.entries(todayDoc?.answers || {}).find(([uid]) => uid !== currentUid);
  const partnerAnswer = partnerEntry?.[1] || '';

  const [answerDraft, setAnswerDraft] = useState('');
  const [savingPrompt, setSavingPrompt] = useState(false);

  // Dates editor
  const [editingDates, setEditingDates] = useState(false);
  const [reunionTitle, setReunionTitle] = useState(couple?.reunionTitle || 'Our Next Hug');
  const [reunionDate, setReunionDate] = useState(couple?.reunionDate ?? '');
  const [annivDate, setAnnivDate] = useState(couple?.anniversaryDate || '2025-02-14');
  const [lastHugDate, setLastHugDate] = useState(
    couple?.lastHugDate || new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10)
  );
  const [lastHugNote, setLastHugNote] = useState(
    couple?.lastHugNote ?? 'Holding onto that warm hug'
  );

  useEffect(() => {
    if (!couple) return;
    setReunionTitle(couple.reunionTitle || 'Our Next Hug');
    setReunionDate(couple.reunionDate ?? '');
    setAnnivDate(couple.anniversaryDate || '2025-02-14');
    if (couple.lastHugDate) setLastHugDate(couple.lastHugDate);
    if (couple.lastHugNote !== undefined) setLastHugNote(couple.lastHugNote);
  }, [couple]);

  // Milestone form
  const [showMsForm, setShowMsForm] = useState(false);
  const [msTitle, setMsTitle] = useState('');
  const [msDate, setMsDate] = useState(todayKey);
  const [msIcon, setMsIcon] = useState<MilestoneIcon>('heart');
  const [msNote, setMsNote] = useState('');

  // Bucket list
  const [bucketFilter, setBucketFilter] = useState<BucketCategory | 'all'>('all');
  const [bucketTitle, setBucketTitle] = useState('');
  const [bucketCat, setBucketCat] = useState<BucketCategory>('date');

  const handleDailySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerDraft.trim()) return;
    setSavingPrompt(true);
    try {
      await onSubmitDailyAnswer(todayKey, answerDraft.trim());
      setAnswerDraft('');
    } finally {
      setSavingPrompt(false);
    }
  };

  const handleDatesSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateCoupleDates({
      reunionTitle: reunionTitle.trim() || 'Our Next Hug',
      reunionDate,
      anniversaryDate: annivDate,
      lastHugDate,
      lastHugNote: lastHugNote.trim().slice(0, 80),
    });
    setEditingDates(false);
  };

  const handleMsAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim()) return;
    await onAddMilestone(msTitle.trim(), msDate, msIcon, msNote.trim());
    setMsTitle('');
    setMsNote('');
    setShowMsForm(false);
  };

  const handleBucketAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bucketTitle.trim()) return;
    await onAddBucketItem(bucketTitle.trim(), bucketCat);
    setBucketTitle('');
  };

  const filteredBucket =
    bucketFilter === 'all' ? bucketItems : bucketItems.filter((b) => b.category === bucketFilter);
  const doneCount = bucketItems.filter((b) => b.completed).length;
  const archive = dailyPrompts.filter((p) => p.dateKey !== todayKey).slice(0, 3);
  const daysTogether = getDaysSince(couple?.anniversaryDate || '2025-02-14');

  const catIcon = (c: BucketCategory) =>
    c === 'watch' ? <Film className="h-3.5 w-3.5" /> :
    c === 'food' ? <Coffee className="h-3.5 w-3.5" /> :
    c === 'meetup' ? <MapPin className="h-3.5 w-3.5" /> :
    <Heart className="h-3.5 w-3.5" />;

  return (
    <div className="animate-fade-in space-y-4 pb-6">
      {/* Daily Couple Prompt */}
      <div className="closer-card overflow-hidden rounded-[30px] p-5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EEFF] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7D64C4]">
            <Sparkles className="h-3 w-3" /> Daily Prompt
          </span>
          <span className="text-[11px] font-medium text-[#9B7A8B]">{todayKey}</span>
        </div>

        <h3 className="mt-3 font-serif-display text-xl font-semibold leading-snug text-[#34222E]">
          {todayQuestion}
        </h3>

        <div className="mt-4 space-y-2.5">
          {myAnswer ? (
            <div className="rounded-2xl bg-[#FFF0F4] p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#C94D6E]">Your answer</p>
              <p className="mt-1 text-sm text-[#34222E]">{myAnswer}</p>
            </div>
          ) : (
            <form onSubmit={handleDailySubmit} className="space-y-2">
              <textarea
                value={answerDraft}
                onChange={(e) => setAnswerDraft(e.target.value)}
                rows={2}
                maxLength={500}
                placeholder="Write your answer to unlock your partner's…"
                className="w-full resize-none rounded-2xl border border-[#F2D6DE] bg-[#FFF9FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#E56B8A]"
              />
              <button
                type="submit"
                disabled={savingPrompt || !answerDraft.trim()}
                className="closer-gradient inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" /> Save & Reveal
              </button>
            </form>
          )}

          {/* Partner Answer with Blur Lock */}
          <div className="relative overflow-hidden rounded-2xl bg-[#F4F0FF] p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A63C2]">
              {partnerName.split(' ')[0]}&apos;s answer
            </p>
            {myAnswer ? (
              <p className="mt-1 text-sm text-[#34222E]">
                {partnerAnswer || `Waiting for ${partnerName.split(' ')[0]} to answer today's prompt 💌`}
              </p>
            ) : (
              <div className="relative mt-1">
                <p className="select-none text-sm text-[#34222E] blur-[6px]">
                  This secret little answer unlocks the moment you share yours!
                </p>
                <span className="absolute inset-0 flex items-center justify-center gap-1.5 text-xs font-bold text-[#6F58B8]">
                  <Lock className="h-3.5 w-3.5" /> Answer first to unlock
                </span>
              </div>
            )}
          </div>
        </div>

        {archive.length > 0 && (
          <div className="mt-4 border-t border-[#F7E5EA] pt-3">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#9B7A8B]">
              Past Unlocked
            </p>
            <div className="space-y-2">
              {archive.map((item) => (
                <div key={item.id} className="rounded-2xl bg-[#FFF9FA] p-2.5 text-xs">
                  <p className="font-semibold text-[#583D4D]">{item.promptText}</p>
                  <p className="mt-0.5 text-[11px] text-[#8A6D7C]">{item.dateKey}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Countdown & Milestones */}
      <div className="closer-card rounded-[30px] p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif-display text-lg font-semibold text-[#34222E]">
              Our Milestones
            </h3>
            <p className="text-[11px] text-[#7C6372]">{daysTogether} days since we started</p>
          </div>
          <div className="flex gap-1.5">
            <button
              onClick={() => setEditingDates((v) => !v)}
              className="rounded-full bg-[#FCEEF2] px-3 py-1.5 text-[11px] font-bold text-[#C94D6E]"
            >
              Dates
            </button>
            <button
              onClick={() => setShowMsForm((v) => !v)}
              className="closer-gradient inline-flex h-8 w-8 items-center justify-center rounded-full text-white"
              aria-label="Add milestone"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {editingDates && (
          <form onSubmit={handleDatesSave} className="mt-3 space-y-2 rounded-2xl bg-[#FFF6F8] p-3">
            <input
              value={reunionTitle}
              onChange={(e) => setReunionTitle(e.target.value)}
              maxLength={80}
              placeholder="Next reunion label"
              className="w-full rounded-xl border border-[#F2D6DE] bg-white px-3 py-2 text-xs outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="mb-0.5 flex items-center justify-between">
                  <label className="text-[10px] font-bold text-[#8B6F7E]">Next meetup</label>
                  {reunionDate && (
                    <button
                      type="button"
                      onClick={() => setReunionDate('')}
                      className="text-[10px] font-bold text-[#C94D6E] underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  type="date"
                  value={reunionDate}
                  onChange={(e) => setReunionDate(e.target.value)}
                  className="w-full rounded-xl border border-[#F2D6DE] bg-white px-2.5 py-1.5 text-xs outline-none"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-bold text-[#8B6F7E]">Anniversary</label>
                <input
                  type="date"
                  value={annivDate}
                  onChange={(e) => setAnnivDate(e.target.value)}
                  className="w-full rounded-xl border border-[#F2D6DE] bg-white px-2.5 py-1.5 text-xs outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-0.5 block text-[10px] font-bold text-[#8B6F7E]">Our last hug</label>
                <input
                  type="date"
                  value={lastHugDate}
                  onChange={(e) => setLastHugDate(e.target.value)}
                  max={todayKey}
                  className="w-full rounded-xl border border-[#F2D6DE] bg-white px-2.5 py-1.5 text-xs outline-none"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[10px] font-bold text-[#8B6F7E]">Last hug note</label>
                <input
                  value={lastHugNote}
                  onChange={(e) => setLastHugNote(e.target.value)}
                  maxLength={80}
                  placeholder="Airport hug"
                  className="w-full rounded-xl border border-[#F2D6DE] bg-white px-2.5 py-1.5 text-xs outline-none"
                />
              </div>
            </div>
            <button type="submit" className="closer-gradient w-full rounded-xl py-2 text-xs font-bold text-white">
              Save Dates
            </button>
          </form>
        )}

        {showMsForm && (
          <form onSubmit={handleMsAdd} className="mt-3 space-y-2 rounded-2xl bg-[#F6F2FF] p-3">
            <input
              value={msTitle}
              onChange={(e) => setMsTitle(e.target.value)}
              maxLength={80}
              placeholder="Milestone title (e.g. First trip together)"
              className="w-full rounded-xl border border-[#DDD3FA] bg-white px-3 py-2 text-xs outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={msDate}
                onChange={(e) => setMsDate(e.target.value)}
                className="rounded-xl border border-[#DDD3FA] bg-white px-2.5 py-1.5 text-xs outline-none"
              />
              <select
                value={msIcon}
                onChange={(e) => setMsIcon(e.target.value as MilestoneIcon)}
                className="rounded-xl border border-[#DDD3FA] bg-white px-2.5 py-1.5 text-xs outline-none"
              >
                {MILESTONE_ICONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <input
              value={msNote}
              onChange={(e) => setMsNote(e.target.value)}
              maxLength={240}
              placeholder="Sweet little note (optional)"
              className="w-full rounded-xl border border-[#DDD3FA] bg-white px-3 py-2 text-xs outline-none"
            />
            <button type="submit" className="closer-lavender-grad w-full rounded-xl py-2 text-xs font-bold text-white">
              Add Milestone
            </button>
          </form>
        )}

        <div className="mt-4 space-y-2.5">
          {milestones.map((ms) => {
            const IconComp =
              MILESTONE_ICONS.find((i) => i.id === ms.icon)?.icon || Heart;
            return (
              <div
                key={ms.id}
                className="flex items-start gap-3 rounded-2xl bg-[#FFF9FA] p-3"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#FFE8EF] text-[#E56B8A]">
                  <IconComp className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#34222E]">{ms.title}</p>
                  <p className="text-[11px] font-medium text-[#9B7A8B]">{ms.date}</p>
                  {ms.note && <p className="mt-0.5 text-xs text-[#694E5D]">{ms.note}</p>}
                </div>
                {ms.createdBy === currentUid && (
                  <button
                    onClick={() => onDeleteMilestone(ms.id)}
                    className="rounded-full p-1.5 text-[#B496A5] hover:text-[#C94D6E]"
                    aria-label="Delete milestone"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Shared Bucket List & Watchlist */}
      <div className="closer-card rounded-[30px] p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif-display text-lg font-semibold text-[#34222E]">
              Bucket List &amp; Watchlist
            </h3>
            <p className="text-[11px] text-[#7C6372]">Little adventures saved for us</p>
          </div>
          <span className="rounded-full bg-[#FFF0F4] px-3 py-1 text-[11px] font-bold text-[#C94D6E]">
            {doneCount}/{bucketItems.length}
          </span>
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {BUCKET_CATS.map((c) => (
            <button
              key={c.id}
              onClick={() => setBucketFilter(c.id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                bucketFilter === c.id
                  ? 'closer-gradient text-white shadow-sm'
                  : 'bg-[#FFF3F6] text-[#7C6372]'
              }`}
            >
              {c.emoji} {c.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleBucketAdd} className="mt-3 flex gap-2">
          <input
            value={bucketTitle}
            onChange={(e) => setBucketTitle(e.target.value)}
            maxLength={120}
            placeholder="Add movie, date idea, or cafe…"
            className="min-w-0 flex-1 rounded-2xl border border-[#F2D6DE] bg-[#FFF9FA] px-3.5 py-2 text-xs outline-none focus:border-[#E56B8A]"
          />
          <select
            value={bucketCat}
            onChange={(e) => setBucketCat(e.target.value as BucketCategory)}
            className="rounded-2xl border border-[#F2D6DE] bg-white px-2 py-2 text-xs outline-none"
          >
            <option value="watch">Watch</option>
            <option value="date">Date</option>
            <option value="meetup">Meetup</option>
            <option value="food">Food</option>
          </select>
          <button
            type="submit"
            disabled={!bucketTitle.trim()}
            className="closer-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-white disabled:opacity-50"
            aria-label="Add bucket list item"
          >
            <Plus className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-3 space-y-2">
          {filteredBucket.map((item) => (
            <div
              key={item.id}
              className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 transition ${
                item.completed ? 'bg-[#F2FBF7]' : 'bg-[#FFF9FA]'
              }`}
            >
              <button
                onClick={() => onToggleBucketItem(item)}
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
                  item.completed
                    ? 'border-[#5AB594] bg-[#5AB594] text-white'
                    : 'border-[#E5B8C6] bg-white'
                }`}
                aria-label="Toggle completed"
              >
                {item.completed && <Check className="h-3.5 w-3.5" />}
              </button>
              <div className="min-w-0 flex-1">
                <p
                  className={`text-xs font-semibold ${
                    item.completed ? 'text-[#6A8E80] line-through' : 'text-[#34222E]'
                  }`}
                >
                  {item.title}
                </p>
              </div>
              <span className="text-[#9B7A8B]">{catIcon(item.category)}</span>
              <button
                onClick={() => onDeleteBucketItem(item.id)}
                className="p-1 text-[#C2A5B4] hover:text-[#C94D6E]"
                aria-label="Delete item"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
