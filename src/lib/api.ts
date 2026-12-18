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
