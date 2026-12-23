import React, { useState } from 'react';
import { X, Share, PlusSquare, Check, Copy, Smartphone, Download, ExternalLink, Heart } from 'lucide-react';

export interface InstallContext {
  isIOS: boolean;
  isAndroid: boolean;
  isStandalone: boolean;
  isSafari: boolean;
  isInAppBrowser: boolean;
}

const IN_APP_BROWSER_RE =
  /Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Snapchat|Line\/|Reddit|Twitter|TikTok|BytedanceWebview|Musical\.ly|MicroMessenger|Telegram|; wv\)/i;

export function detectInstallContext(): InstallContext {
  if (typeof window === 'undefined') {
    return { isIOS: false, isAndroid: false, isStandalone: false, isSafari: false, isInAppBrowser: false };
  }
  const ua = window.navigator.userAgent || '';
  const isIPadOS = window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || isIPadOS;
  const isAndroid = /Android/i.test(ua);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  const isInAppBrowser = IN_APP_BROWSER_RE.test(ua);
  const isSafari =
    isIOS &&
    /Safari/i.test(ua) &&
    !/CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua) &&
    !isInAppBrowser;
  return { isIOS, isAndroid, isStandalone, isSafari, isInAppBrowser };
}

export function buildAppUrl(inviteCode?: string): string {
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://closer-ldr-app.cloud.run';
  const cleanCode = (inviteCode || '').trim().toUpperCase();
  if (cleanCode) {
    return `${origin}/?join=${encodeURIComponent(cleanCode)}`;
  }
  return origin;
}

interface InstallAppModalProps {
  open: boolean;
  initialPlatform?: 'ios' | 'android';
  pendingJoinCode?: string;
  onClose: () => void;
}

export const InstallAppModal: React.FC<InstallAppModalProps> = ({
  open,
  initialPlatform,
  pendingJoinCode,
  onClose,
}) => {
  const ctx = detectInstallContext();
  const [tab, setTab] = useState<'ios' | 'android'>(
    initialPlatform || (ctx.isIOS ? 'ios' : 'android')
  );
  const [copied, setCopied] = useState(false);

  React.useEffect(() => {
    if (open) {
      setTab(initialPlatform || (ctx.isIOS ? 'ios' : 'android'));
    }
  }, [open, initialPlatform, ctx.isIOS]);

  if (!open) return null;

  const appUrl = buildAppUrl(pendingJoinCode);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#34222E]/40 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-fade-in w-full max-w-md rounded-t-[30px] bg-[#FFFDFC] p-6 shadow-2xl sm:rounded-[30px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="closer-gradient flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-sm">
              <Heart className="h-5 w-5 fill-white" />
            </span>
            <div>
              <h2 className="font-serif-display text-xl font-semibold text-[#34222E]">
                Get Closer on Your Phone
              </h2>
              <p className="text-xs text-[#7C6372]">Works seamlessly on iPhone &amp; Android</p>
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

        {/* Platform Toggle */}
        <div className="mb-4 grid grid-cols-2 rounded-2xl bg-[#FCEEF2] p-1">
          <button
            type="button"
            onClick={() => setTab('ios')}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              tab === 'ios' ? 'bg-white text-[#C94D6E] shadow-sm' : 'text-[#8C6D7E]'
            }`}
          >
            iPhone (iOS)
          </button>
          <button
            type="button"
            onClick={() => setTab('android')}
            className={`rounded-xl py-2 text-xs font-bold transition ${
              tab === 'android' ? 'bg-white text-[#C94D6E] shadow-sm' : 'text-[#8C6D7E]'
            }`}
          >
            Android
          </button>
        </div>

        {tab === 'ios' ? (
          <div className="space-y-3">
            {ctx.isIOS && !ctx.isSafari && (
              <div className="rounded-2xl border border-[#E5D7FA] bg-[#F5F0FF] p-3 text-xs text-[#5B459E]">
                <p className="flex items-center gap-1.5 font-bold">
                  <ExternalLink className="h-3.5 w-3.5" /> Open in Safari to add to Home Screen
                </p>
                <p className="mt-1 text-[11px] text-[#6F5AA8]">
                  In-app browsers and Chrome on iOS can&apos;t install Home Screen apps directly. Copy the link below and open it in Safari.
                </p>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#6D56B3] shadow-xs"
                >
                  {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copied ? 'Link Copied!' : 'Copy App Link'}
                </button>
              </div>
            )}

            <div className="closer-soft-grad space-y-3 rounded-3xl p-4">
              <div className="flex items-start gap-3">
                <span className="closer-gradient flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white">
                  1
                </span>
                <div className="text-xs text-[#34222E]">
                  <p className="font-bold">Tap the Share button</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6D5160]">
                    Look for <Share className="inline h-3.5 w-3.5 text-[#E56B8A]" /> at the bottom bar of Safari.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="closer-gradient flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white">
                  2
                </span>
                <div className="text-xs text-[#34222E]">
                  <p className="font-bold">Tap &ldquo;Add to Home Screen&rdquo;</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6D5160]">
                    Scroll down and pick <PlusSquare className="inline h-3.5 w-3.5 text-[#7D64C4]" /> Add to Home Screen.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="closer-gradient flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white">
                  3
                </span>
                <div className="text-xs text-[#34222E]">
                  <p className="font-bold">Tap &ldquo;Add&rdquo; in the top right</p>
                  <p className="mt-0.5 text-[11px] text-[#6D5160]">
                    <strong>Closer</strong> appears right on your Home Screen and opens fullscreen like a native app!
                  </p>
                </div>
              </div>
            </div>

            {!ctx.isIOS && (
              <button
                type="button"
                onClick={handleCopy}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#F2D6DE] bg-white py-2.5 text-xs font-bold text-[#C94D6E]"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Link Copied for Your Partner!' : 'Copy Link to Send to an iPhone Partner'}
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="closer-soft-grad rounded-3xl p-4 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#E56B8A] shadow-xs">
                <Smartphone className="h-6 w-6" />
              </span>
              <h3 className="mt-2.5 font-serif-display text-lg font-semibold text-[#34222E]">
                Closer Android App
              </h3>
              <p className="mt-1 text-xs text-[#6D5160]">
                Includes the native hub screen, quick-jump feature tiles, and the rotating <strong>Closer Love Note</strong> home screen widget.
              </p>
              <a
                href="/download/closer-ldr.apk"
                download="Closer-Android.apk"
                className="closer-gradient mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-xs font-bold text-white shadow-md transition active:scale-[0.98]"
              >
                <Download className="h-4 w-4" /> Download Android App (.apk)
              </a>
            </div>
            <div className="rounded-2xl border border-[#F2D6DE] bg-white p-3 text-center text-[11px] text-[#7C6372]">
              Prefer no APK install? Tap Chrome <strong>⋮ → Add to Home screen</strong> for an instant lightweight app.
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
