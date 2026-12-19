import { auth } from './firebase';

async function authedPost<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in first.');
  const token = await user.getIdToken();
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Something went wrong. Please try again.');
  }
  return data as T;
}

export function createCoupleSpace(payload: {
  name: string;
  displayName: string;
  reunionTitle: string;
  reunionDate: string;
  anniversaryDate: string;
  lastHugDate?: string;
  lastHugNote?: string;
  timezone: string;
  city: string;
}) {
  return authedPost<{ coupleId: string; inviteCode?: string }>('/api/couples/create', payload);
}

export function joinCoupleSpace(payload: {
  inviteCode: string;
  displayName: string;
  timezone: string;
  city: string;
}) {
  return authedPost<{ coupleId: string; joined?: boolean; alreadyMember?: boolean }>(
    '/api/couples/join',
    payload
  );
}

export function createGame(coupleId: string, gameType: 'tictactoe' | 'connect4' | 'wyr', promptIndex?: number) {
  return authedPost<{ id: string }>(`/api/couples/${coupleId}/games`, {
    gameType,
    promptIndex,
  });
}

export function submitGameMove(
  coupleId: string,
  gameId: string,
  payload: { index?: number; col?: number; choice?: 'A' | 'B' }
) {
  return authedPost<{ id: string; status: string; winner: string; turn: string }>(
    `/api/couples/${coupleId}/games/${gameId}/move`,
    payload
  );
}

export function submitDailyPrompt(coupleId: string, dateKey: string, answer: string) {
  return authedPost<{ ok: boolean; dateKey: string; promptText: string }>(
    `/api/couples/${coupleId}/daily-prompt`,
    { dateKey, answer }
  );
}

export interface ApiError extends Error {
  status?: number;
}

async function authedGet<T>(url: string): Promise<T> {
  const user = auth.currentUser;
  if (!user) {
    const err = new Error('Please sign in first.') as ApiError;
    err.status = 401;
    throw err;
  }
  const token = await user.getIdToken();
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || 'Something went wrong. Please try again.') as ApiError;
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export interface AdminStatsResponse {
  generatedAt: string;
  users: {
    total: number;
    profiles: number | null;
    new24h: number;
    new7d: number;
    active24h: number;
    active7d: number;
  };
  couples: {
    total: number;
    paired: number;
    waiting: number;
    pairingRate: number;
    new24h: number;
    new7d: number;
    active24h: number;
    active7d: number;
  };
  engagement: {
    notes: number | null;
    games: number | null;
    memories: number | null;
    dailyPrompts: number | null;
    pings: number | null;
    bucketItems: number | null;
    milestones: number | null;
    doodles: number | null;
  };
  downloads: {
    apkTotal: number;
    lastApkDownloadAt: string | null;
  };
  dailySeries: {
    date: string;
    label: string;
    newUsers: number;
    newCouples: number;
  }[];
  console: {
    projectId: string;
    databaseId: string;
  };
}

export function fetchAdminStats() {
  return authedGet<AdminStatsResponse>('/api/admin/stats');
}

export async function fetchVapidPublicKey(): Promise<string> {
  const res = await fetch('/api/push/vapid-public-key');
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.publicKey) {
    throw new Error(data?.error || 'Notifications are unavailable right now.');
  }
  return data.publicKey as string;
}

export function savePushSubscription(subscription: PushSubscriptionJSON) {
  return authedPost<{ ok: boolean }>('/api/push/subscribe', {
    endpoint: subscription.endpoint,
    keys: subscription.keys,
  });
}

export function removePushSubscription(endpoint: string) {
  return authedPost<{ ok: boolean }>('/api/push/unsubscribe', { endpoint });
}

export function sendTestPush() {
  return authedPost<{ ok: boolean; sent: number }>('/api/push/test', {});
}

export function notifyPartner(
  coupleId: string,
  payload:
    | { kind: 'ping'; pingType: string; message: string }
    | { kind: 'note'; preview: string }
    | { kind: 'memory'; preview: string }
) {
  return authedPost<{ ok: boolean }>(`/api/couples/${coupleId}/notify`, payload);
}

export async function reportForegroundPresence(visible: boolean): Promise<void> {
  try {
    const user = auth.currentUser;
    if (!user) return;
    const token = await user.getIdToken();
    await fetch('/api/push/presence', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ visible }),
      keepalive: true,
    });
  } catch {
    // ignore transient presence errors
  }
}
