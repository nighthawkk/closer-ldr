import React, { useEffect, useRef, useState } from 'react';
import { Heart, Pin, Trash2, Plus, Undo2, Eraser, Palette, StickyNote, Share2 } from 'lucide-react';
import type { DoodleStroke, LoveNote, NoteColor } from '../types';
import { formatRelativeTime } from '../lib/time';
import { generateDoodleStoryCard, type StoryCardResult } from '../lib/storyCard';
import { ShareStoryModal } from './ShareStoryModal';

interface NotesTabProps {
  currentUid: string;
  spaceName: string;
  pairingState: 'demo' | 'waiting' | 'paired';
  partnerName?: string;
  notes: LoveNote[];
  strokes: DoodleStroke[];
  darkMode?: boolean;
  onOpenPairing: () => void;
  onAddNote: (text: string, color: NoteColor) => Promise<void>;
  onTogglePin: (note: LoveNote) => Promise<void>;
  onToggleLove: (note: LoveNote) => Promise<void>;
  onDeleteNote: (note: LoveNote) => Promise<void>;
  onSaveDoodle: (strokes: DoodleStroke[]) => Promise<void>;
}

const NOTE_PALETTE: { id: NoteColor; bg: string; border: string; dot: string }[] = [
  { id: 'blush', bg: 'bg-[#FFF0F4]', border: 'border-[#F7CCD8]', dot: '#F4A3B8' },
  { id: 'butter', bg: 'bg-[#FFF9E3]', border: 'border-[#F5E1A4]', dot: '#F4D06F' },
  { id: 'lavender', bg: 'bg-[#F4F0FF]', border: 'border-[#D9CEFA]', dot: '#B6A4F0' },
  { id: 'mint', bg: 'bg-[#ECFAF4]', border: 'border-[#BDE8D6]', dot: '#86D4B4' },
  { id: 'peach', bg: 'bg-[#FFF2E8]', border: 'border-[#F7D1B7]', dot: '#F5B084' },
];

const INK_COLORS = ['#E56B8A', '#9B89D9', '#F28C82', '#4E9E8B', '#E5B24C', '#34222E'];

export const NotesTab: React.FC<NotesTabProps> = ({
  currentUid,
  spaceName,
  pairingState,
  partnerName,
  notes,
  strokes,
  darkMode = false,
  onOpenPairing,
  onAddNote,
  onTogglePin,
  onToggleLove,
  onDeleteNote,
  onSaveDoodle,
}) => {
  const [view, setView] = useState<'notes' | 'doodle'>('notes');
  const [noteText, setNoteText] = useState('');
  const [noteColor, setNoteColor] = useState<NoteColor>('blush');
  const [savingNote, setSavingNote] = useState(false);
  const [shareCard, setShareCard] = useState<StoryCardResult | null>(null);

  // Doodle state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inkColor, setInkColor] = useState(INK_COLORS[0]);
  const [brushSize, setBrushSize] = useState(5);
  const [localStrokes, setLocalStrokes] = useState<DoodleStroke[]>(strokes);
  const activeStrokeRef = useRef<DoodleStroke | null>(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    if (!drawingRef.current) {
      setLocalStrokes(strokes);
    }
  }, [strokes]);

  useEffect(() => {
    if (view !== 'doodle') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = darkMode ? '#221624' : '#FFFDF9';
    ctx.fillRect(0, 0, w, h);

    // Subtle dot grid
    ctx.fillStyle = darkMode ? '#3D2A3F' : '#F2DCE3';
    for (let x = 20; x < w; x += 28) {
      for (let y = 20; y < h; y += 28) {
        ctx.beginPath();
        ctx.arc(x, y, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const drawStroke = (s: DoodleStroke) => {
      if (!s.points || s.points.length === 0) return;
      ctx.strokeStyle =
        darkMode && s.color.toUpperCase() === '#34222E' ? '#F8ECF1' : s.color;
      ctx.lineWidth = s.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(s.points[0].x * w, s.points[0].y * h);
      if (s.points.length === 1) {
        ctx.lineTo(s.points[0].x * w + 0.5, s.points[0].y * h + 0.5);
      } else {
        for (let i = 1; i < s.points.length; i++) {
          ctx.lineTo(s.points[i].x * w, s.points[i].y * h);
        }
      }
      ctx.stroke();
    };

    localStrokes.forEach(drawStroke);
    if (activeStrokeRef.current) drawStroke(activeStrokeRef.current);
  }, [localStrokes, view, darkMode]);

  const getNormPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Number(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)).toFixed(4)),
      y: Number(Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)).toFixed(4)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getNormPoint(e);
    activeStrokeRef.current = { color: inkColor, size: brushSize, points: [pt] };
    setLocalStrokes((prev) => [...prev]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !activeStrokeRef.current) return;
    const pt = getNormPoint(e);
    const pts = activeStrokeRef.current.points;
    const last = pts[pts.length - 1];
    if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 0.008) {
      pts.push(pt);
      setLocalStrokes((prev) => [...prev]);
    }
  };

  const commitStroke = async () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    if (!finished) return;
    const next = [...localStrokes, finished].slice(-60);
    setLocalStrokes(next);
    await onSaveDoodle(next);
  };

  const handleUndo = async () => {
    const next = localStrokes.slice(0, -1);
    setLocalStrokes(next);
    await onSaveDoodle(next);
  };

  const handleClear = async () => {
    setLocalStrokes([]);
    await onSaveDoodle([]);
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSavingNote(true);
    try {
      await onAddNote(noteText.trim(), noteColor);
      setNoteText('');
    } finally {
      setSavingNote(false);
    }
  };

  const sortedNotes = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned));

  return (
    <div className="animate-fade-in space-y-4 pb-6">
      {/* Segmented header toggle */}
      <div className="closer-card grid grid-cols-2 rounded-3xl p-1.5">
        <button
          onClick={() => setView('notes')}
          className={`flex items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-bold transition ${
            view === 'notes' ? 'closer-gradient text-white shadow-sm' : 'text-[#7C6372]'
          }`}
        >
          <StickyNote className="h-4 w-4" /> Sticky Notes
        </button>
        <button
          onClick={() => setView('doodle')}
          className={`flex items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-bold transition ${
            view === 'doodle' ? 'closer-gradient text-white shadow-sm' : 'text-[#7C6372]'
          }`}
        >
          <Palette className="h-4 w-4" /> Live Doodle
        </button>
      </div>

      {view === 'notes' ? (
        <>
          {/* Composer */}
          <form onSubmit={handleAddNote} className="closer-card rounded-[28px] p-4">
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              maxLength={600}
              rows={3}
              placeholder="Write a sweet sticky note for your person…"
              className="font-hand w-full resize-none rounded-2xl bg-[#FFF9FA] p-3 text-xl leading-snug text-[#34222E] placeholder:text-[#B597A6] outline-none"
            />
            <div className="mt-2.5 flex items-center justify-between gap-2 px-0.5">
              {pairingState === 'paired' ? (
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#3F7A70]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#3F7A70]" />
                  Sending live to {partnerName?.trim().split(' ')[0] || 'your partner'}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={onOpenPairing}
                  className="inline-flex items-center gap-1.5 text-left text-[11px] font-semibold text-[#C94D6E] underline decoration-[#E5B8C6] underline-offset-2"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#E56B8A]" />
                  {pairingState === 'waiting'
                    ? 'Waiting for partner — tap to share invite'
                    : 'Demo mode — sign in & pair to send'}
                </button>
              )}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {NOTE_PALETTE.map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => setNoteColor(c.id)}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      noteColor === c.id ? 'scale-110 border-[#34222E]' : 'border-white shadow-sm'
                    }`}
                    style={{ backgroundColor: c.dot }}
                    aria-label={`Select ${c.id} note color`}
                  />
                ))}
              </div>
              <button
                type="submit"
                disabled={savingNote || !noteText.trim()}
                className="closer-gradient inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" /> Stick Note
              </button>
            </div>
          </form>

          {/* Notes Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {sortedNotes.map((note, idx) => {
              const palette = NOTE_PALETTE.find((p) => p.id === note.color) || NOTE_PALETTE[0];
              const loved = note.lovedBy.includes(currentUid);
              const tilt = idx % 3 === 0 ? '-rotate-[0.8deg]' : idx % 3 === 1 ? 'rotate-[0.8deg]' : '';
              return (
                <div
                  key={note.id}
                  className={`${palette.bg} ${palette.border} ${tilt} relative rounded-3xl border p-4 shadow-sm transition hover:rotate-0`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#7A5D6C]">
                      {note.authorName.split(' ')[0]} · {formatRelativeTime(note.createdAt)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onTogglePin(note)}
                        className={`rounded-full p-1.5 transition ${
                          note.pinned ? 'bg-[#E56B8A] text-white' : 'bg-white/70 text-[#8F7382]'
                        }`}
                        aria-label="Pin note"
                      >
                        <Pin className="h-3 w-3" />
                      </button>
                      {note.authorId === currentUid && (
                        <button
                          onClick={() => onDeleteNote(note)}
                          className="rounded-full bg-white/70 p-1.5 text-[#9B7A8B] hover:text-[#C94D6E]"
                          aria-label="Delete note"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="font-hand text-2xl leading-snug text-[#34222E] whitespace-pre-wrap">
                    {note.text}
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <button
                      onClick={() => onToggleLove(note)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition active:scale-90 ${
                        loved ? 'bg-[#E56B8A] text-white' : 'bg-white/80 text-[#9B5E72]'
                      }`}
                    >
                      <Heart className={`h-3 w-3 ${loved ? 'fill-white' : ''}`} />
                      {note.lovedBy.length > 0 ? note.lovedBy.length : 'Love'}
                    </button>
                    {note.pinned && (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#C94D6E]">
                        Pinned
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="closer-card rounded-[28px] p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-serif-display text-lg font-semibold text-[#34222E]">
                Live Shared Canvas
              </h3>
              <p className="text-[11px] text-[#7C6372]">Draw something cute — it appears live on both phones</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={async () => {
                  const card = await generateDoodleStoryCard({
                    strokes: localStrokes,
                    spaceName,
                  });
                  setShareCard(card);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F4F0FF] text-[#7D64C4] transition hover:bg-[#EAE3FF]"
                aria-label="Share doodle story"
                title="Share doodle to Story"
              >
                <Share2 className="h-4 w-4" />
              </button>
              <button
                onClick={handleUndo}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FCEEF2] text-[#7C6372]"
                aria-label="Undo stroke"
              >
                <Undo2 className="h-4 w-4" />
              </button>
              <button
                onClick={handleClear}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FCEEF2] text-[#C94D6E]"
                aria-label="Clear canvas"
              >
                <Eraser className="h-4 w-4" />
              </button>
            </div>
          </div>

          <canvas
            ref={canvasRef}
            width={600}
            height={600}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={commitStroke}
            onPointerCancel={commitStroke}
            className="aspect-square w-full touch-none rounded-3xl border border-[#F2D6DE] bg-[#FFFDF9] shadow-inner cursor-crosshair"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {INK_COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => setInkColor(color)}
                  className={`h-7 w-7 rounded-full border-2 transition ${
                    inkColor === color ? 'scale-110 border-[#34222E]' : 'border-white shadow-sm'
                  }`}
                  style={{ backgroundColor: darkMode && color === '#34222E' ? '#F8ECF1' : color }}
                  aria-label={`Ink color ${color}`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1.5 rounded-full bg-[#FCEEF2] px-2.5 py-1">
              {[3, 6, 10].map((size) => (
                <button
                  key={size}
                  onClick={() => setBrushSize(size)}
                  className={`flex h-6 w-6 items-center justify-center rounded-full transition ${
                    brushSize === size ? 'bg-white shadow-sm' : ''
                  }`}
                  aria-label={`Brush size ${size}`}
                >
                  <span
                    className="rounded-full bg-[#34222E] dark:bg-[#F8ECF1]"
                    style={{ width: size + 2, height: size + 2 }}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      <ShareStoryModal
        card={shareCard}
        title="Share Doodle Story"
        onClose={() => setShareCard(null)}
      />
    </div>
  );
};
