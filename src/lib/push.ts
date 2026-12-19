import { detectInstallContext } from '../components/InstallAppModal';
import {
  fetchVapidPublicKey,
  removePushSubscription,
  savePushSubscription,
} from './api';

export type PushSupportStatus = 'ios-needs-homescreen' | 'unsupported' | 'denied' | 'ready';

export function getPushSupportStatus(): PushSupportStatus {
  if (typeof window === 'undefined') return 'unsupported';
  const ctx = detectInstallContext();
  if (ctx.isIOS && !ctx.isStandalone) {
    return 'ios-needs-homescreen';
  }
  if (
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    !('Notification' in window)
  ) {
    return 'unsupported';
  }
  if (Notification.permission === 'denied') {
    return 'denied';
  }
  return 'ready';
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration> {
  const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  await navigator.serviceWorker.ready;
  return reg;
}

export async function getCurrentSubscription(): Promise<PushSubscription | null> {
  if (getPushSupportStatus() !== 'ready') return null;
  const reg = await navigator.serviceWorker.getRegistration('/');
  if (!reg) return null;
  return reg.pushManager.getSubscription();
}

export async function subscribeToPush(): Promise<boolean> {
  const status = getPushSupportStatus();
  if (status !== 'ready') {
    throw new Error(
      status === 'ios-needs-homescreen'
        ? 'Add Closer to your iPhone Home Screen first to turn on notifications.'
        : status === 'denied'
          ? 'Notifications are blocked in your browser settings.'
          : 'This browser does not support Web Push notifications.'
    );
  }

  // Must run directly inside a user gesture on iOS 16.4+
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return false;
  }

  const reg = await registerServiceWorker();
  const publicKey = await fetchVapidPublicKey();

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
    });
  }

  await savePushSubscription(sub.toJSON());
  return true;
}

export async function unsubscribeFromPush(): Promise<void> {
  const sub = await getCurrentSubscription();
  if (!sub) return;
  const endpoint = sub.endpoint;
  await removePushSubscription(endpoint).catch(() => {});
  await sub.unsubscribe().catch(() => {});
}

export async function syncExistingSubscriptionIfGranted(): Promise<boolean> {
  try {
    if (getPushSupportStatus() !== 'ready') return false;
    if (Notification.permission !== 'granted') return false;
    const reg = await registerServiceWorker();
    reg.update().catch(() => {});
    const sub = await reg.pushManager.getSubscription();
    if (!sub) return false;
    await savePushSubscription(sub.toJSON());
    return true;
  } catch {
    return false;
  }
}
