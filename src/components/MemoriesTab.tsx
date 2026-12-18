import React, { useRef, useState } from 'react';
import { Camera, Plus, Trash2, MapPin, Sparkles, X, Share2 } from 'lucide-react';
import type { FrameColor, MemoryCard } from '../types';
import { compressImageFile } from '../lib/time';
import { generateMemoryStoryCard, type StoryCardResult } from '../lib/storyCard';
import { ShareStoryModal } from './ShareStoryModal';

interface MemoriesTabProps {
  currentUid: string;
  spaceName: string;
  memories: MemoryCard[];
  onAddMemory: (payload: {
    caption: string;
    dateLabel: string;
    location: string;
    mood: string;
    frameColor: FrameColor;
    imageData: string;
    sticker: string;
  }) => Promise<void>;
  onDeleteMemory: (id: string) => Promise<void>;
}

const FRAME_STYLES: Record<FrameColor, { bg: string; cover: string; dot: string }> = {
  cream: { bg: 'bg-[#FFFDF9]', cover: 'from-[#FFE5EC] via-[#FFF4EA] to-[#ECE7FF]', dot: '#F4DFD0' },
  blush: { bg: 'bg-[#FFF2F5]', cover: 'from-[#FFD4E0] via-[#FFE8EE] to-[#FFF6F2]', dot: '#F5B5C7' },
  lavender: { bg: 'bg-[#F5F1FF]', cover: 'from-[#DFD6FF] via-[#F2EDFF] to-[#FFE8F1]', dot: '#C4B5F4' },
  peach: { bg: 'bg-[#FFF5EC]', cover: 'from-[#FFE0CA] via-[#FFF0E2] to-[#FFE4EC]', dot: '#F6C2A1' },
  mint: { bg: 'bg-[#EFFBF6]', cover: 'from-[#CCF1E2] via-[#E9FBF3] to-[#F4F0FF]', dot: '#A4E0C8' },
};

const STICKERS = ['💗', '🌸', '✨', '🌙', '☕', '✈️', '🧸', '📸'];

export const MemoriesTab: React.FC<MemoriesTabProps> = ({
  currentUid,
  spaceName,
  memories,
  onAddMemory,
  onDeleteMemory,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [caption, setCaption] = useState('');
  const [dateLabel, setDateLabel] = useState(() =>
    new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  );
  const [location, setLocation] = useState('');
  const [mood, setMood] = useState('Pure Magic');
  const [frameColor, setFrameColor] = useState<FrameColor>('cream');
  const [sticker, setSticker] = useState('💗');
  const [imageData, setImageData] = useState('');
  const [saving, setSaving] = useState(false);
  const [shareCard, setShareCard] = useState<StoryCardResult | null>(null);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const compressed = await compressImageFile(file);
      setImageData(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not use that image.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caption.trim()) return;
    setSaving(true);
    setError('');
    try {
      await onAddMemory({
        caption: caption.trim(),
        dateLabel: dateLabel.trim() || 'Forever',
        location: location.trim() || 'Together in spirit',
        mood: mood.trim() || 'Sweet',
        frameColor,
        imageData,
        sticker,
      });
      setCaption('');
      setLocation('');
      setImageData('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save Polaroid.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-fade-in space-y-4 pb-6">
      {/* Header banner */}
      <div className="closer-card flex items-center justify-between rounded-[28px] p-4">
        <div>
          <h2 className="font-serif-display text-xl font-semibold text-[#34222E]">
            Polaroid Memory Jar
          </h2>
          <p className="text-[11px] text-[#7C6372]">
            {memories.length} sweet moment{memories.length === 1 ? '' : 's'} kept safe
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="closer-gradient inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white shadow-sm transition active:scale-95"
        >
          {showForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {showForm ? 'Close' : 'Add Polaroid'}
        </button>
      </div>

      {/* Add Polaroid composer */}
      {showForm && (
        <form onSubmit={handleSubmit} className="closer-card space-y-3 rounded-[28px] p-5">
          {error && (
            <div className="rounded-xl bg-[#FFE9ED] px-3 py-2 text-xs text-[#B23656]">{error}</div>
          )}

          {/* Photo picker / preview */}
          <div className="relative">
            {imageData ? (
              <div className="relative overflow-hidden rounded-2xl">
                <img src={imageData} alt="Preview" className="h-44 w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setImageData('')}
                  className="absolute top-2 right-2 rounded-full bg-white/90 p-1.5 text-[#34222E] shadow-sm"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className={`flex h-32 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#EFC7D4] bg-gradient-to-br ${FRAME_STYLES[frameColor].cover} text-[#7C6372] transition hover:opacity-90`}
              >
                <span className="text-3xl mb-1">{sticker}</span>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  <Camera className="h-3.5 w-3.5" /> Tap to add photo (or keep sticker art)
                </span>
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
          </div>

          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={200}
            placeholder="Handwritten Polaroid caption…"
            className="font-hand w-full rounded-2xl border border-[#F2D6DE] bg-[#FFF9FA] px-3.5 py-2.5 text-xl outline-none focus:border-[#E56B8A]"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              value={dateLabel}
              onChange={(e) => setDateLabel(e.target.value)}
              maxLength={30}
              placeholder="Date label"
              className="rounded-xl border border-[#F2D6DE] bg-white px-3 py-2 text-xs outline-none"
            />
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={60}
              placeholder="City or FaceTime"
              className="rounded-xl border border-[#F2D6DE] bg-white px-3 py-2 text-xs outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {(Object.keys(FRAME_STYLES) as FrameColor[]).map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setFrameColor(c)}
                  className={`h-6 w-6 rounded-full border-2 ${
                    frameColor === c ? 'border-[#34222E] scale-110' : 'border-white shadow-sm'
                  }`}
                  style={{ backgroundColor: FRAME_STYLES[c].dot }}
                  aria-label={`Frame ${c}`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1">
              {STICKERS.map((st) => (
                <button
                  type="button"
                  key={st}
                  onClick={() => setSticker(st)}
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-sm transition ${
                    sticker === st ? 'bg-[#FFE5EC] scale-110' : 'hover:bg-[#FFF3F6]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <input
            value={mood}
            onChange={(e) => setMood(e.target.value)}
            maxLength={30}
            placeholder="Mood tag (e.g. Cozy Night)"
            className="w-full rounded-xl border border-[#F2D6DE] bg-white px-3 py-2 text-xs outline-none"
          />

          <button
            type="submit"
            disabled={saving || !caption.trim()}
            className="closer-gradient w-full rounded-2xl py-3 text-xs font-bold text-white shadow-md transition active:scale-[0.98] disabled:opacity-50"
          >
            {saving ? 'Tucking into our jar…' : 'Save Polaroid Memory ✨'}
          </button>
        </form>
      )}

      {/* Polaroid Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {memories.map((mem, idx) => {
          const style = FRAME_STYLES[mem.frameColor] || FRAME_STYLES.cream;
          const tilt = idx % 2 === 0 ? '-rotate-[1.2deg]' : 'rotate-[1.2deg]';
          return (
            <div
              key={mem.id}
              className={`${style.bg} ${tilt} relative rounded-2xl border border-[#F2E2E6] p-3 pb-4 shadow-[0_14px_30px_-14px_rgba(140,86,104,0.28)] transition hover:rotate-0 hover:scale-[1.01]`}
            >
              {/* Cute washi tape accent */}
              <div className="pointer-events-none absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 -rotate-2 rounded-sm bg-[#F8D9E2]/80 backdrop-blur-xs" />

              <div className="relative overflow-hidden rounded-xl">
                {mem.imageData ? (
                  <img
                    src={mem.imageData}
                    alt={mem.caption}
                    className="aspect-[4/3] w-full object-cover"
                  />
                ) : (
                  <div
                    className={`flex aspect-[4/3] w-full flex-col items-center justify-center bg-gradient-to-br ${style.cover}`}
                  >
                    <span className="text-5xl drop-shadow-sm">{mem.sticker || '💗'}</span>
                    <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/75 px-3 py-0.5 text-[10px] font-bold text-[#7C6372]">
                      <Sparkles className="h-3 w-3 text-[#E56B8A]" /> {mem.mood}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    const card = await generateMemoryStoryCard({
                      caption: mem.caption,
                      dateLabel: mem.dateLabel,
                      location: mem.location,
                      mood: mem.mood,
                      frameColor: mem.frameColor,
                      imageData: mem.imageData,
                      sticker: mem.sticker,
                      spaceName,
                    });
                    setShareCard(card);
                  }}
                  className="absolute top-2 left-2 rounded-full bg-white/85 p-1.5 text-[#7D64C4] shadow-sm transition hover:bg-white"
                  aria-label="Share Polaroid story"
                  title="Share to Story"
                >
                  <Share2 className="h-3.5 w-3.5" />
                </button>
                {mem.createdBy === currentUid && (
                  <button
                    onClick={() => onDeleteMemory(mem.id)}
                    className="absolute top-2 right-2 rounded-full bg-white/85 p-1.5 text-[#8E7180] shadow-sm hover:text-[#C94D6E]"
                    aria-label="Delete memory"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="mt-3 px-1">
                <p className="font-hand text-2xl leading-tight text-[#34222E]">{mem.caption}</p>
                <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold text-[#917484]">
                  <span>{mem.dateLabel}</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {mem.location}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <ShareStoryModal
        card={shareCard}
        title="Share Polaroid Story"
        onClose={() => setShareCard(null)}
      />
    </div>
  );
};
