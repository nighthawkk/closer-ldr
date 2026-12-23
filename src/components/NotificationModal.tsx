import React, { useState } from 'react';
import {
  X,
  Bell,
  BellRing,
  BellOff,
  CheckCircle2,
  Smartphone,
  Sparkles,
  Send,
  AlertCircle,
} from 'lucide-react';
import {
  getPushSupportStatus,
  subscribeToPush,
  unsubscribeFromPush,
} from '../lib/push';
import { sendTestPush } from '../lib/api';

interface NotificationModalProps {
  open: boolean;
  onClose: () => void;
  signedIn: boolean;
  isPaired: boolean;
  partnerName?: string;
  pushEnabled: boolean;
  onPushEnabledChange: (enabled: boolean) => void;
  onOpenSignIn: () => void;
  onOpenPairing: () => void;
  onOpenInstallIOS: () => void;
  onToast: (msg: string) => void;
}

export const NotificationModal: React.FC<NotificationModalProps> = ({
  open,
  onClose,
  signedIn,
  isPaired,
  partnerName,
  pushEnabled,
  onPushEnabledChange,
  onOpenSignIn,
  onOpenPairing,
  onOpenInstallIOS,
  onToast,
}) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const status = getPushSupportStatus();

  const handleEnable = async () => {
    setError('');
    setBusy(true);
    try {
      const ok = await subscribeToPush();
      if (ok) {
        onPushEnabledChange(true);
        onToast('Notifications turned on! 🔔');
      } else {
        setError('Notification permission was not granted.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not enable notifications.');
    } finally {
      setBusy(false);
    }
  };

  const handleTest = async () => {
    setError('');
    setBusy(true);
    try {
      const res = await sendTestPush();
      if (res.sent > 0) {
        onToast('Test alert sent — check your banner!');
      } else {
        setError('No active device subscription found. Try turning notifications off and back on.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send test alert.');
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async () => {
    setError('');
    setBusy(true);
    try {
      await unsubscribeFromPush();
      onPushEnabledChange(false);
      onToast('Notifications turned off');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not turn off notifications.');
    } finally {
      setBusy(false);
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
              {pushEnabled ? <BellRing className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
            </span>
            <div>
              <h2 className="font-serif-display text-xl font-semibold text-[#34222E]">
                Notifications
              </h2>
              <p className="text-xs text-[#7C6372]">Works on iPhone Home Screen, Android &amp; desktop</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FCECEF] text-[#7C6372] transition hover:bg-[#F7DCE2]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-2xl bg-[#FFE9ED] px-3.5 py-2.5 text-xs font-medium text-[#B23656]">
            {error}
          </div>
        )}

        {!signedIn ? (
          <div className="space-y-3">
            <div className="closer-soft-grad rounded-3xl p-4 text-center">
              <Sparkles className="mx-auto mb-2 h-6 w-6 text-[#E56B8A]" />
              <p className="text-sm text-[#583D4D]">
                Sign in first so we can deliver private alerts when your partner sends pings, notes, games, or Polaroids.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSignIn();
              }}
              className="closer-gradient w-full rounded-2xl py-3 text-sm font-bold text-white shadow-md transition active:scale-[0.98]"
            >
              Sign in to Enable Alerts
            </button>
          </div>
        ) : status === 'ios-needs-homescreen' ? (
          <div className="space-y-3">
            <div className="closer-soft-grad rounded-3xl p-4 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#7D64C4] shadow-xs">
                <Smartphone className="h-6 w-6" />
              </span>
              <h3 className="mt-3 font-serif-display text-lg font-semibold text-[#34222E]">
                Add to Home Screen First
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#6D5160]">
                On iPhone (iOS 16.4+), Apple requires opening <strong>Closer</strong> from your Home Screen icon to enable push notifications. Once added, tap this Bell icon again!
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenInstallIOS();
              }}
              className="closer-gradient w-full rounded-2xl py-3 text-xs font-bold text-white shadow-md transition active:scale-[0.98]"
            >
              Show iPhone Home Screen Steps
            </button>
          </div>
        ) : status === 'unsupported' ? (
          <div className="space-y-3">
            <div className="rounded-3xl bg-[#FFF6F8] p-4 text-center">
              <BellOff className="mx-auto mb-2 h-7 w-7 text-[#9B7A8B]" />
              <p className="text-sm font-semibold text-[#34222E]">
                Push alerts aren&apos;t supported in this browser
              </p>
              <p className="mt-1 text-xs text-[#7C6372]">
                On iPhone, open in Safari and Add to Home Screen (iOS 16.4+). On Android or desktop, try Chrome, Edge, or Firefox.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-2xl border border-[#F2D6DE] bg-white py-2.5 text-xs font-bold text-[#583D4D]"
            >
              Got it
            </button>
          </div>
        ) : status === 'denied' ? (
          <div className="space-y-3">
            <div className="rounded-3xl bg-[#FFF2F5] p-4 text-center">
              <AlertCircle className="mx-auto mb-2 h-7 w-7 text-[#C94D6E]" />
              <p className="text-sm font-semibold text-[#34222E]">Notifications are blocked</p>
              <p className="mt-1 text-xs leading-relaxed text-[#7C6372]">
                Open your browser or phone Settings for <strong>Closer</strong>, switch Notifications to <strong>Allow</strong>, then reopen this menu.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-2xl border border-[#F2D6DE] bg-white py-2.5 text-xs font-bold text-[#583D4D]"
            >
              Close
            </button>
          </div>
        ) : pushEnabled ? (
          <div className="space-y-3">
            <div className="rounded-3xl bg-[#ECFAF4] p-4 text-center">
              <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-[#3F7A70]" />
              <p className="font-serif-display text-lg font-semibold text-[#34222E]">
                {isPaired ? 'Alerts are turned on!' : 'Alerts ready for this device'}
              </p>
              <p className="mt-1 text-xs text-[#6D5160]">
                {isPaired
                  ? `You'll get instant notifications when ${partnerName || 'your partner'} writes while Closer is closed.`
                  : 'Pair with your partner first — once connected, you can send a test notification and receive live alerts.'}
              </p>
            </div>
            {isPaired ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleTest()}
                className="closer-gradient inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-xs font-bold text-white shadow-md transition active:scale-[0.98] disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {busy ? 'Sending…' : 'Send Test Notification'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPairing();
                }}
                className="closer-gradient inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-xs font-bold text-white shadow-md transition active:scale-[0.98]"
              >
                Pair with Your Partner First
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleDisable()}
              className="w-full rounded-2xl border border-[#F2D6DE] bg-white py-2.5 text-xs font-bold text-[#C94D6E] transition hover:bg-[#FFF9FA] disabled:opacity-60"
            >
              Turn Off Notifications
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="closer-soft-grad space-y-2 rounded-3xl p-4 text-xs text-[#583D4D]">
              <p className="font-bold text-[#34222E]">Get notified when your partner sends:</p>
              <ul className="space-y-1.5 pl-1">
                <li>💓 Thinking-of-you pings (Hug, Kiss, Heartbeat)</li>
                <li>📝 New sticky notes pinned to your board</li>
                <li>🎮 Mini-game turns &amp; Would You Rather reveals</li>
                <li>💌 Daily prompt answers waiting to unlock</li>
                <li>📸 New Polaroids added to your Memory Jar</li>
              </ul>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleEnable()}
              className="closer-gradient inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-white shadow-md transition active:scale-[0.98] disabled:opacity-60"
            >
              <BellRing className="h-4 w-4" />
              {busy ? 'Enabling…' : 'Enable Notifications'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
