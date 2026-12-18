import React, { useState } from 'react';
import { X, Download, Share2, Check } from 'lucide-react';
import type { StoryCardResult } from '../lib/storyCard';

interface ShareStoryModalProps {
  card: StoryCardResult | null;
  title: string;
  onClose: () => void;
}

export const ShareStoryModal: React.FC<ShareStoryModalProps> = ({ card, title, onClose }) => {
  const [status, setStatus] = useState<'idle' | 'shared' | 'saved'>('idle');

  if (!card) return null;

  const downloadPng = () => {
    const a = document.createElement('a');
    a.href = card.dataUrl;
    a.download = card.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setStatus('saved');
    setTimeout(() => setStatus('idle'), 2000);
  };

  const handleShare = async () => {
    try {
      const file = new File([card.blob], card.filename, { type: 'image/png' });
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
        await nav.share({
          files: [file],
          title: 'Closer',
          text: 'Made on closer-ldr-app.cloud.run 💗',
        });
        setStatus('shared');
        setTimeout(() => setStatus('idle'), 2000);
        return;
      }
    } catch {
      // user canceled or share sheet unavailable — fall back to PNG download
    }
    downloadPng();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#34222E]/45 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-fade-in w-full max-w-sm rounded-[30px] bg-[#FFFDFC] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="font-serif-display text-lg font-semibold text-[#34222E]">{title}</h3>
            <p className="text-[11px] text-[#8C6D7E]">Ready for Instagram Story &amp; WhatsApp Status</p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FCEEF2] text-[#7C6372]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mx-auto max-w-[240px] overflow-hidden rounded-3xl border border-[#F2D6DE] bg-[#FFF8F5] shadow-md">
          <img
            src={card.dataUrl}
            alt={title}
            className="aspect-[9/16] w-full object-cover"
          />
        </div>

        <div className="mt-4 space-y-2">
          <button
            onClick={handleShare}
            className="closer-gradient flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-xs font-bold text-white shadow-md transition active:scale-[0.98]"
          >
            {status === 'shared' ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
            {status === 'shared' ? 'Shared!' : 'Share to Story / WhatsApp'}
          </button>
          <button
            onClick={downloadPng}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#F2D6DE] bg-white py-2.5 text-xs font-bold text-[#C94D6E] transition active:scale-[0.98]"
          >
            {status === 'saved' ? <Check className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
            {status === 'saved' ? 'Saved PNG!' : 'Save PNG'}
          </button>
        </div>
      </div>
    </div>
  );
};
