import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Home,
  StickyNote,
  Gamepad2,
  Heart,
  Camera,
  Sparkles,
  LogOut,
  Users,
  Moon,
  Sun,
  Bell,
  BellRing,
  ExternalLink,
  Copy,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
import {
  createCoupleSpace,
  createGame,
  joinCoupleSpace,
  notifyPartner,
  reportForegroundPresence,
  submitDailyPrompt,
  submitGameMove,
} from './lib/api';
import { syncExistingSubscriptionIfGranted } from './lib/push';
import { guessBrowserTimezone, shortCityFromTz } from './lib/time';
import { getDailyPromptForDate, getTodayDateKey } from './data/prompts';
import type {
  BucketCategory,
  BucketItem,
  Couple,
  CoupleGame,
  DailyPrompt,
  DoodleStroke,
  FrameColor,
  GameType,
  LoveNote,
  MemoryCard,
  Milestone,
  MilestoneIcon,
  NoteColor,
  PingType,
  TabId,
  ThinkingPing,
  UserProfile,
} from './types';
import { HomeTab } from './components/HomeTab';
import { NotesTab } from './components/NotesTab';
import { GamesTab } from './components/GamesTab';
import { UsTab } from './components/UsTab';
import { MemoriesTab } from './components/MemoriesTab';
import { PairingSheet } from './components/PairingSheet';
import { buildAppUrl, detectInstallContext, InstallAppModal } from './components/InstallAppModal';
import { NotificationModal } from './components/NotificationModal';
import { AdminStatsView } from './components/AdminStatsView';
import { FloatingHearts, type HeartBurstItem } from './components/FloatingHearts';

const PREVIEW_ME: UserProfile = {
  uid: 'preview-me',
  displayName: 'You',
  photoURL: '',
  timezone: guessBrowserTimezone(),
  city: shortCityFromTz(guessBrowserTimezone()),
  mood: 'Missing you',
};

const PREVIEW_PARTNER: UserProfile = {
  uid: 'preview-partner',
  displayName: 'Partner',
  photoURL: '',
  timezone: 'Europe/London',
  city: 'London',
  mood: 'Cozy',
};

const PREVIEW_NOTES: LoveNote[] = [
  {
    id: 'p1',
    authorId: 'preview-partner',
    authorName: 'Partner',
    text: 'Counting down every sunrise until I finally get to steal your hoodie again 💕',
    color: 'blush',
    pinned: true,
    lovedBy: ['preview-me'],
  },
  {
    id: 'p2',
    authorId: 'preview-me',
    authorName: 'You',
    text: 'Movie night at 9 PM tonight? I promise not to fall asleep before the ending!',
    color: 'butter',
    pinned: false,
    lovedBy: ['preview-partner'],
  },
  {
    id: 'p3',
    authorId: 'preview-partner',
    authorName: 'Partner',
    text: 'Sending you a giant hug and a virtual iced latte right through this screen.',
    color: 'lavender',
    pinned: false,
    lovedBy: [],
  },
];

const PREVIEW_MILESTONES: Milestone[] = [
  {
    id: 'm1',
    title: 'First late-night call',
    date: '2025-02-14',
    icon: 'heart',
    note: 'We talked until both of our phones hit 2% battery.',
    createdBy: 'preview-me',
  },
  {
    id: 'm2',
    title: 'Our next airport hug',
    date: new Date(Date.now() + 28 * 86400000).toISOString().slice(0, 10),
    icon: 'plane',
    note: 'Counting every single day down together.',
    createdBy: 'preview-me',
  },
];

const PREVIEW_BUCKET: BucketItem[] = [
  { id: 'b1', title: 'Studio Ghibli marathon on video call', category: 'watch', completed: false, createdBy: 'preview-me' },
  { id: 'b2', title: 'Cook the same pasta recipe together', category: 'date', completed: true, createdBy: 'preview-partner' },
  { id: 'b3', title: 'Golden-hour coffee walk on our next meetup', category: 'meetup', completed: false, createdBy: 'preview-me' },
  { id: 'b4', title: 'Try strawberry matcha & pastries together', category: 'food', completed: false, createdBy: 'preview-partner' },
];

const PREVIEW_MEMORIES: MemoryCard[] = [
  {
    id: 'mem1',
    caption: 'Rainy Sunday FaceTime with matching mugs',
    dateLabel: 'Last Sunday',
    location: 'On video call',
    mood: 'Cozy Night',
    frameColor: 'blush',
    imageData: '',
    sticker: '☕',
    createdBy: 'preview-me',
  },
  {
    id: 'mem2',
    caption: 'Same glowing moon, two different cities',
    dateLabel: 'Oct 18',
    location: 'Under the stars',
    mood: 'Dreamy',
    frameColor: 'lavender',
    imageData: '',
    sticker: '🌙',
    createdBy: 'preview-partner',
  },
];

const PREVIEW_DAILY: DailyPrompt[] = [
  {
    id: getTodayDateKey(),
    dateKey: getTodayDateKey(),
    promptText: getDailyPromptForDate(getTodayDateKey()),
    answers: {},
  },
];

const PENDING_JOIN_KEY = 'closer_pending_join_code';

function initialJoinCodeFromUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const raw = (new URLSearchParams(window.location.search).get('join') || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 12);
    if (raw.length >= 4) {
      window.localStorage.setItem(PENDING_JOIN_KEY, raw);
      return raw;
    }
    const saved = (window.localStorage.getItem(PENDING_JOIN_KEY) || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 12);
    return saved.length >= 4 ? saved : '';
  } catch {
    return '';
  }
}

function clearPendingJoinCode() {
  try {
    window.localStorage.removeItem(PENDING_JOIN_KEY);
    const u = new URL(window.location.href);
    if (u.searchParams.has('join')) {
      u.searchParams.delete('join');
      window.history.replaceState({}, '', u.pathname + u.search + u.hash);
    }
  } catch {
    // ignore URL/storage errors
  }
}

function initialTabFromUrl(): TabId {
  const param = new URLSearchParams(window.location.search).get('tab');
  if (param === 'notes' || param === 'games' || param === 'us' || param === 'memories') {
    return param;
  }
  return 'home';
}

function isAdminRouteFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname === '/admin' ||
    new URLSearchParams(window.location.search).get('admin') === '1'
  );
}

export default function App() {
  const [tab, setTab] = useState<TabId>(initialTabFromUrl);
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(isAdminRouteFromUrl);
  const [pendingJoinCode, setPendingJoinCode] = useState<string>(initialJoinCodeFromUrl);
  const [inAppDismissed, setInAppDismissed] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [partner, setPartner] = useState<UserProfile | null>(null);
  const [couple, setCouple] = useState<Couple | null>(null);

  const [notes, setNotes] = useState<LoveNote[]>([]);
  const [strokes, setStrokes] = useState<DoodleStroke[]>([]);
  const [pings, setPings] = useState<ThinkingPing[]>([]);
  const [games, setGames] = useState<CoupleGame[]>([]);
  const [dailyPrompts, setDailyPrompts] = useState<DailyPrompt[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [bucketItems, setBucketItems] = useState<BucketItem[]>([]);
  const [memories, setMemories] = useState<MemoryCard[]>([]);

  const [pairingOpen, setPairingOpen] = useState(false);
  const [installModal, setInstallModal] = useState<{ open: boolean; platform?: 'ios' | 'android' }>({
    open: false,
  });
  const [notifOpen, setNotifOpen] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);

  useEffect(() => {
    if (!fbUser) {
      setPushEnabled(false);
      return;
    }
    let cancelled = false;
    syncExistingSubscriptionIfGranted().then((active) => {
      if (!cancelled) setPushEnabled(active);
    });
    return () => {
      cancelled = true;
    };
  }, [fbUser]);

  // Report foreground visibility so partner pushes are suppressed while Closer is open on screen
  useEffect(() => {
    if (!fbUser) return;
    const sendVisible = () => {
      void reportForegroundPresence(document.visibilityState === 'visible');
    };
    const onFocus = () => {
      void reportForegroundPresence(true);
    };
    const onPageHide = () => {
      void reportForegroundPresence(false);
    };

    sendVisible();
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void reportForegroundPresence(true);
      }
    }, 25_000);

    document.addEventListener('visibilitychange', sendVisible);
    window.addEventListener('focus', onFocus);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', sendVisible);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('pagehide', onPageHide);
      void reportForegroundPresence(false);
    };
  }, [fbUser]);
  const [authNotice, setAuthNotice] = useState<{ message: string; needsExternalBrowser?: boolean } | null>(null);
  const [toast, setToast] = useState('');
  const [hearts, setHearts] = useState<HeartBurstItem[]>([]);
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  const toggleTheme = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        window.localStorage.setItem('closer-theme', next ? 'dark' : 'light');
      } catch {
        // ignore storage errors
      }
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', next ? '#150E15' : '#FFF8F5');
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setIsAdminRoute(isAdminRouteFromUrl());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const exitAdminRoute = useCallback(() => {
    window.history.pushState({}, '', '/');
    setIsAdminRoute(false);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 2400);
  }, []);

  const triggerHeartBurst = useCallback((emoji = '💗') => {
    const batch: HeartBurstItem[] = Array.from({ length: 8 }).map((_, i) => ({
      id: `${Date.now()}-${i}`,
      emoji: i % 3 === 0 ? '✨' : emoji,
      left: 16 + Math.random() * 68,
      size: 20 + Math.random() * 18,
      delay: i * 90,
    }));
    setHearts((prev) => [...prev, ...batch]);
    if (navigator.vibrate) {
      try {
        navigator.vibrate([30, 40, 30]);
      } catch {
        // ignore unsupported vibrate
      }
    }
    window.setTimeout(() => {
      setHearts((prev) => prev.filter((item) => !batch.some((b) => b.id === item.id)));
    }, 2800);
  }, []);

  // Auth listener & user profile listener
  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      unsubProfile?.();
      unsubProfile = null;
      setFbUser(user);
      setAuthReady(true);

      if (!user) {
        setProfile(null);
        setPartner(null);
        setCouple(null);
        setNotes([]);
        setStrokes([]);
        setPings([]);
        setGames([]);
        setDailyPrompts([]);
        setMilestones([]);
        setBucketItems([]);
        setMemories([]);
        return;
      }

      const userRef = doc(db, 'users', user.uid);
      unsubProfile = onSnapshot(
        userRef,
        (snap) => {
          if (snap.exists()) {
            setProfile(snap.data() as UserProfile);
          } else {
            const tz = guessBrowserTimezone();
            const initial: UserProfile = {
              uid: user.uid,
              displayName: (user.displayName || 'Me').slice(0, 80),
              photoURL: (user.photoURL || '').slice(0, 500),
              timezone: tz,
              city: shortCityFromTz(tz),
              mood: 'Missing you',
            };
            setDoc(userRef, { ...initial, updatedAt: serverTimestamp() }).catch((err) =>
              handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`)
            );
            setProfile(initial);
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, `users/${user.uid}`)
      );
    });

    return () => {
      unsubAuth();
      unsubProfile?.();
    };
  }, []);

  const coupleId = profile?.coupleId || '';

  // Couple space & all real-time listeners (strictly gated on auth + coupleId)
  useEffect(() => {
    if (!fbUser || !coupleId) return;

    const unsubs: (() => void)[] = [];
    const cRef = doc(db, 'couples', coupleId);

    unsubs.push(
      onSnapshot(
        cRef,
        (snap) => {
          if (snap.exists()) setCouple(snap.data() as Couple);
        },
        (err) => handleFirestoreError(err, OperationType.GET, `couples/${coupleId}`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'couples', coupleId, 'notes'), orderBy('createdAt', 'desc'), limit(50)),
        (snap) => setNotes(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LoveNote, 'id'>) }))),
        (err) => handleFirestoreError(err, OperationType.LIST, `couples/${coupleId}/notes`)
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'couples', coupleId, 'doodles', 'main'),
        (snap) => {
          if (!snap.exists()) return;
          try {
            const parsed = JSON.parse(String(snap.data().strokesJson || '[]'));
            if (Array.isArray(parsed)) setStrokes(parsed);
          } catch {
            setStrokes([]);
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, `couples/${coupleId}/doodles/main`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'couples', coupleId, 'pings'), orderBy('createdAt', 'desc'), limit(12)),
        (snap) => setPings(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ThinkingPing, 'id'>) }))),
        (err) => handleFirestoreError(err, OperationType.LIST, `couples/${coupleId}/pings`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'couples', coupleId, 'games'), orderBy('createdAt', 'desc'), limit(100)),
        (snap) => setGames(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CoupleGame, 'id'>) }))),
        (err) => handleFirestoreError(err, OperationType.LIST, `couples/${coupleId}/games`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'couples', coupleId, 'daily_prompts'), orderBy('dateKey', 'desc'), limit(10)),
        (snap) =>
          setDailyPrompts(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DailyPrompt, 'id'>) }))),
        (err) => handleFirestoreError(err, OperationType.LIST, `couples/${coupleId}/daily_prompts`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'couples', coupleId, 'milestones'), orderBy('date', 'asc'), limit(40)),
        (snap) =>
          setMilestones(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Milestone, 'id'>) }))),
        (err) => handleFirestoreError(err, OperationType.LIST, `couples/${coupleId}/milestones`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'couples', coupleId, 'bucket_items'), orderBy('createdAt', 'desc'), limit(60)),
        (snap) =>
          setBucketItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BucketItem, 'id'>) }))),
        (err) => handleFirestoreError(err, OperationType.LIST, `couples/${coupleId}/bucket_items`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'couples', coupleId, 'memories'), orderBy('createdAt', 'desc'), limit(40)),
        (snap) =>
          setMemories(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MemoryCard, 'id'>) }))),
        (err) => handleFirestoreError(err, OperationType.LIST, `couples/${coupleId}/memories`)
      )
    );

    // Query partner profile using exact coupleId filter matching rules
    unsubs.push(
      onSnapshot(
        query(collection(db, 'users'), where('coupleId', '==', coupleId), limit(2)),
        (snap) => {
          const other = snap.docs
            .map((d) => d.data() as UserProfile)
            .find((u) => u.uid !== fbUser.uid);
          setPartner(other || null);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'users')
      )
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [fbUser, coupleId]);

  const handleGoogleSignIn = async () => {
    setAuthNotice(null);
    const result = await signInWithGoogle();
    if (result.errorMessage) {
      setAuthNotice({
        message: result.errorMessage,
        needsExternalBrowser: result.needsExternalBrowser,
      });
    } else if (result.user) {
      showToast(`Welcome home, ${(result.user.displayName || 'love').split(' ')[0]}!`);
    }
  };

  const requireSpace = (): string | null => {
    if (!fbUser) {
      setPairingOpen(true);
      return null;
    }
    if (!coupleId) {
      setPairingOpen(true);
      return null;
    }
    return coupleId;
  };

  const activeMe = profile || PREVIEW_ME;
  const activePartner = fbUser ? partner : PREVIEW_PARTNER;
  const activeNotes = fbUser && coupleId ? notes : PREVIEW_NOTES;
  const activeMilestones = fbUser && coupleId ? milestones : PREVIEW_MILESTONES;
  const activeBucket = fbUser && coupleId ? bucketItems : PREVIEW_BUCKET;
  const activeMemories = fbUser && coupleId ? memories : PREVIEW_MEMORIES;
  const activeDaily = fbUser && coupleId ? dailyPrompts : PREVIEW_DAILY;

  const handleSendPing = async (type: PingType, message: string) => {
    const emoji = type === 'kiss' ? '😘' : type === 'hug' ? '🫂' : type === 'goodnight' ? '🌙' : '💗';
    const cid = requireSpace();
    if (!cid || !fbUser) return;
    try {
      await addDoc(collection(db, 'couples', cid, 'pings'), {
        senderId: fbUser.uid,
        senderName: activeMe.displayName.slice(0, 80),
        type,
        message: message.slice(0, 140),
        createdAt: serverTimestamp(),
      });
      void notifyPartner(cid, {
        kind: 'ping',
        pingType: type,
        message: message.slice(0, 120),
      }).catch(() => {});
      triggerHeartBurst(emoji);
      showToast('Sent with love!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `couples/${cid}/pings`);
    }
  };

  const handleUpdateMood = async (mood: string) => {
    if (!fbUser) {
      setPairingOpen(true);
      return;
    }
    try {
      await updateDoc(doc(db, 'users', fbUser.uid), {
        mood: mood.slice(0, 40),
        updatedAt: serverTimestamp(),
      });
      showToast(`Mood set to ${mood}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${fbUser.uid}`);
    }
  };

  const handleUpdateProfileLocation = async (city: string, timezone: string) => {
    if (!fbUser) {
      setPairingOpen(true);
      return;
    }
    try {
      await updateDoc(doc(db, 'users', fbUser.uid), {
        city: city.slice(0, 80),
        timezone: timezone.slice(0, 64),
        updatedAt: serverTimestamp(),
      });
      showToast('City updated!');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${fbUser.uid}`);
    }
  };

  const handleAddNote = async (text: string, color: NoteColor) => {
    const cid = requireSpace();
    if (!cid || !fbUser) return;
    try {
      await addDoc(collection(db, 'couples', cid, 'notes'), {
        authorId: fbUser.uid,
        authorName: activeMe.displayName.slice(0, 80),
        text: text.slice(0, 600),
        color,
        pinned: false,
        lovedBy: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      void notifyPartner(cid, {
        kind: 'note',
        preview: text.slice(0, 90),
      }).catch(() => {});
      showToast('Sticky note pinned!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `couples/${cid}/notes`);
    }
  };

  const handleTogglePin = async (note: LoveNote) => {
    const cid = requireSpace();
    if (!cid || !fbUser) return;
    try {
      await updateDoc(doc(db, 'couples', cid, 'notes', note.id), {
        pinned: !note.pinned,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `couples/${cid}/notes/${note.id}`);
    }
  };

  const handleToggleLove = async (note: LoveNote) => {
    const cid = requireSpace();
    if (!cid || !fbUser) return;
    const loved = note.lovedBy.includes(fbUser.uid);
    try {
      await updateDoc(doc(db, 'couples', cid, 'notes', note.id), {
        lovedBy: loved ? arrayRemove(fbUser.uid) : arrayUnion(fbUser.uid),
        updatedAt: serverTimestamp(),
      });
      if (!loved) triggerHeartBurst('💗');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `couples/${cid}/notes/${note.id}`);
    }
  };

  const handleDeleteNote = async (note: LoveNote) => {
    const cid = requireSpace();
    if (!cid || !fbUser) return;
    try {
      await deleteDoc(doc(db, 'couples', cid, 'notes', note.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `couples/${cid}/notes/${note.id}`);
    }
  };

  const handleSaveDoodle = async (nextStrokes: DoodleStroke[]) => {
    const cid = requireSpace();
    if (!cid || !fbUser) return;
    const json = JSON.stringify(nextStrokes);
    if (json.length > 118000) {
      showToast('Canvas is full — clear to draw more!');
      return;
    }
    try {
      await setDoc(doc(db, 'couples', cid, 'doodles', 'main'), {
        strokesJson: json,
        lastEditedBy: fbUser.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `couples/${cid}/doodles/main`);
    }
  };

  const handleStartGame = async (gameType: GameType, promptIndex?: number) => {
    const cid = requireSpace();
    if (!cid) return;
    await createGame(cid, gameType, promptIndex);
  };

  const handlePlayMove = async (
    gameId: string,
    payload: { index?: number; col?: number; choice?: 'A' | 'B' }
  ) => {
    const cid = requireSpace();
    if (!cid) return;
    const res = await submitGameMove(cid, gameId, payload);
    if (res.status === 'completed') {
      triggerHeartBurst(res.winner === 'match' || res.winner === fbUser?.uid ? '🎉' : '💕');
    }
  };

  const handleSubmitDailyAnswer = async (dateKey: string, answer: string) => {
    const cid = requireSpace();
    if (!cid) return;
    await submitDailyPrompt(cid, dateKey, answer);
    triggerHeartBurst('💌');
    showToast('Answer saved!');
  };

  const handleUpdateCoupleDates = async (updates: {
    reunionTitle?: string;
    reunionDate?: string;
    anniversaryDate?: string;
    lastHugDate?: string;
    lastHugNote?: string;
  }) => {
    const cid = requireSpace();
    if (!cid) return;
    const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.reunionTitle !== undefined) {
      patch.reunionTitle = (updates.reunionTitle.trim() || 'Our Next Hug').slice(0, 80);
    }
    if (updates.reunionDate !== undefined) {
      patch.reunionDate = updates.reunionDate.trim().slice(0, 40);
    }
    if (updates.anniversaryDate !== undefined) {
      patch.anniversaryDate = updates.anniversaryDate.trim().slice(0, 40);
    }
    if (updates.lastHugDate !== undefined) {
      patch.lastHugDate = updates.lastHugDate.trim().slice(0, 40);
    }
    if (updates.lastHugNote !== undefined) {
      patch.lastHugNote = updates.lastHugNote.trim().slice(0, 80);
    }
    try {
      await updateDoc(doc(db, 'couples', cid), patch);
      showToast(updates.lastHugDate !== undefined && updates.reunionDate === undefined ? 'Last hug saved 🫂' : 'Dates saved!');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `couples/${cid}`);
    }
  };

  const handleUpdateSpaceAndProfile = async (payload: {
    displayName: string;
    city: string;
    timezone: string;
    spaceName: string;
    reunionTitle: string;
    reunionDate: string;
    anniversaryDate: string;
    lastHugDate: string;
    lastHugNote: string;
  }) => {
    if (!fbUser) {
      setPairingOpen(true);
      return;
    }
    const cid = requireSpace();
    if (!cid) return;
    const toOptionalIso = (val: string) => {
      const trimmed = val.trim();
      return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : '';
    };
    const userPatch = {
      displayName: (payload.displayName.trim() || activeMe.displayName || 'Me').slice(0, 80),
      city: (payload.city.trim() || activeMe.city || 'Here').slice(0, 80),
      timezone: (payload.timezone.trim() || activeMe.timezone || 'UTC').slice(0, 64),
      updatedAt: serverTimestamp(),
    };
    const couplePatch = {
      name: (payload.spaceName.trim() || couple?.name || 'Closer').slice(0, 80),
      reunionTitle: (payload.reunionTitle.trim() || 'Our Next Hug').slice(0, 80),
      reunionDate: toOptionalIso(payload.reunionDate),
      anniversaryDate: toOptionalIso(payload.anniversaryDate),
      lastHugDate: toOptionalIso(payload.lastHugDate),
      lastHugNote: payload.lastHugNote.trim().slice(0, 80),
      updatedAt: serverTimestamp(),
    };
    try {
      await Promise.all([
        updateDoc(doc(db, 'users', fbUser.uid), userPatch),
        updateDoc(doc(db, 'couples', cid), couplePatch),
      ]);
      showToast('Space & profile updated! 💕');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `couples/${cid}`);
      throw err;
    }
  };

  const handleAddMilestone = async (
    title: string,
    date: string,
    icon: MilestoneIcon,
    note: string
  ) => {
    const cid = requireSpace();
    if (!cid || !fbUser) return;
    try {
      await addDoc(collection(db, 'couples', cid, 'milestones'), {
        title: title.slice(0, 80),
        date: date.slice(0, 20),
        icon,
        note: note.slice(0, 240),
        createdBy: fbUser.uid,
        createdAt: serverTimestamp(),
      });
      showToast('Milestone added!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `couples/${cid}/milestones`);
    }
  };

  const handleDeleteMilestone = async (id: string) => {
    const cid = requireSpace();
    if (!cid || !fbUser) return;
    try {
      await deleteDoc(doc(db, 'couples', cid, 'milestones', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `couples/${cid}/milestones/${id}`);
    }
  };

  const handleAddBucketItem = async (title: string, category: BucketCategory) => {
    const cid = requireSpace();
    if (!cid || !fbUser) return;
    try {
      await addDoc(collection(db, 'couples', cid, 'bucket_items'), {
        title: title.slice(0, 120),
        category,
        completed: false,
        createdBy: fbUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `couples/${cid}/bucket_items`);
    }
  };

  const handleToggleBucketItem = async (item: BucketItem) => {
    const cid = requireSpace();
    if (!cid || !fbUser) return;
    try {
      await updateDoc(doc(db, 'couples', cid, 'bucket_items', item.id), {
        completed: !item.completed,
        updatedAt: serverTimestamp(),
      });
      if (!item.completed) triggerHeartBurst('✨');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `couples/${cid}/bucket_items/${item.id}`);
    }
  };

  const handleDeleteBucketItem = async (id: string) => {
    const cid = requireSpace();
    if (!cid || !fbUser) return;
    try {
      await deleteDoc(doc(db, 'couples', cid, 'bucket_items', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `couples/${cid}/bucket_items/${id}`);
    }
  };

  const handleAddMemory = async (payload: {
    caption: string;
    dateLabel: string;
    location: string;
    mood: string;
    frameColor: FrameColor;
    imageData: string;
    sticker: string;
  }) => {
    const cid = requireSpace();
    if (!cid || !fbUser) return;
    try {
      await addDoc(collection(db, 'couples', cid, 'memories'), {
        caption: payload.caption.slice(0, 200),
        dateLabel: payload.dateLabel.slice(0, 30),
        location: payload.location.slice(0, 60),
        mood: payload.mood.slice(0, 30),
        frameColor: payload.frameColor,
        imageData: payload.imageData.slice(0, 180000),
        sticker: payload.sticker.slice(0, 16),
        createdBy: fbUser.uid,
        createdAt: serverTimestamp(),
      });
      void notifyPartner(cid, {
        kind: 'memory',
        preview: payload.caption.slice(0, 90),
      }).catch(() => {});
      triggerHeartBurst('📸');
      showToast('Memory tucked in the jar!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `couples/${cid}/memories`);
    }
  };

  const handleDeleteMemory = async (id: string) => {
    const cid = requireSpace();
    if (!cid || !fbUser) return;
    try {
      await deleteDoc(doc(db, 'couples', cid, 'memories', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `couples/${cid}/memories/${id}`);
    }
  };

  const navItems: { id: TabId; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'notes', label: 'Notes', icon: StickyNote },
    { id: 'games', label: 'Games', icon: Gamepad2 },
    { id: 'us', label: 'Us', icon: Heart },
    { id: 'memories', label: 'Jar', icon: Camera },
  ];

  const pairingState: 'demo' | 'waiting' | 'paired' =
    fbUser && couple && couple.memberIds.length >= 2
      ? 'paired'
      : fbUser && couple
        ? 'waiting'
        : 'demo';
  const partnerFirstName = activePartner?.displayName?.trim().split(' ')[0] || 'Partner';
  const installCtx = detectInstallContext();
  const showInAppBanner = !isAdminRoute && installCtx.isInAppBrowser && !installCtx.isStandalone && !inAppDismissed;

  useEffect(() => {
    if (couple && pendingJoinCode) {
      clearPendingJoinCode();
      setPendingJoinCode('');
    }
  }, [couple, pendingJoinCode]);

  const handleCopyCurrentInviteUrl = async () => {
    const url = buildAppUrl(pendingJoinCode || couple?.inviteCode || undefined);
    try {
      await navigator.clipboard.writeText(url);
      showToast('Link copied! Paste it in Safari or Chrome');
    } catch {
      showToast('Copy the link from the menu to open in browser');
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-4 pt-[max(16px,env(safe-area-inset-top))] pb-28">
      {/* Top Romantic Header */}
      <header className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="closer-gradient flex h-10 w-10 items-center justify-center rounded-2xl shadow-sm">
            <Heart className="h-5 w-5 fill-white text-white" />
          </div>
          <div>
            <h1 className="font-serif-display text-xl font-bold leading-none text-[#34222E]">
              {couple?.name || 'Closer'}
            </h1>
            <p className="mt-0.5 text-[11px] font-medium text-[#8C6D7E]">
              Together across the miles
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setNotifOpen(true)}
            className="closer-card relative flex h-8 w-8 items-center justify-center rounded-full text-[#8C6D7E] transition active:scale-95"
            aria-label={pushEnabled ? 'Notification settings (enabled)' : 'Enable notifications'}
            title={pushEnabled ? 'Notifications enabled' : 'Enable notifications'}
          >
            {pushEnabled ? (
              <>
                <BellRing className="h-3.5 w-3.5 text-[#E56B8A]" />
                <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#E56B8A]" />
              </>
            ) : (
              <Bell className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="closer-card flex h-8 w-8 items-center justify-center rounded-full text-[#8C6D7E] transition active:scale-95"
            aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            title={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {darkMode ? (
              <Sun className="h-3.5 w-3.5 text-[#F7B977]" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            onClick={() => setPairingOpen(true)}
            className="closer-card inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold text-[#C94D6E] transition active:scale-95"
          >
            {fbUser ? (
              <>
                <Users className="h-3.5 w-3.5" />
                {couple ? couple.inviteCode : 'Pair'}
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" /> Sign in
              </>
            )}
          </button>
          {fbUser && (
            <button
              onClick={() => signOutUser()}
              className="closer-card flex h-8 w-8 items-center justify-center rounded-full text-[#8C6D7E]"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Persistent Demo / Waiting / Paired Status Bar (visible on every tab) */}
      {!isAdminRoute && authReady && (
        <div className="mb-3 space-y-2">
          <button
            type="button"
            onClick={() => setPairingOpen(true)}
            className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-left text-[11px] font-semibold transition active:scale-[0.99] ${
              pairingState === 'paired'
                ? 'border-[#BDE8D6] bg-[#ECFAF4] text-[#3F7A70]'
                : pairingState === 'waiting'
                  ? 'border-[#DDD3FA] bg-[#F5F0FF] text-[#5B459E]'
                  : 'border-[#F3CCD6] bg-[#FFF2F5] text-[#8D3B53]'
            }`}
          >
            <span className="inline-flex min-w-0 items-center gap-2 truncate">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  pairingState === 'paired'
                    ? 'bg-[#3F7A70]'
                    : pairingState === 'waiting'
                      ? 'bg-[#7D64C4]'
                      : 'bg-[#E56B8A]'
                }`}
              />
              {pairingState === 'paired' ? (
                <span className="truncate">
                  Paired live with <strong>{partnerFirstName}</strong>
                </span>
              ) : pairingState === 'waiting' ? (
                <span className="truncate">
                  Waiting for partner · Code <strong>{couple?.inviteCode}</strong>
                </span>
              ) : pendingJoinCode ? (
                <span className="truncate">
                  Invite <strong>{pendingJoinCode}</strong> ready · Demo until you join
                </span>
              ) : (
                <span className="truncate">Demo mode · Not paired yet</span>
              )}
            </span>
            <span className="shrink-0 font-bold underline decoration-current/40 underline-offset-2">
              {pairingState === 'paired'
                ? 'Space'
                : pairingState === 'waiting'
                  ? 'Share'
                  : pendingJoinCode
                    ? 'Join'
                    : fbUser
                      ? 'Pair'
                      : 'Sign in'}
            </span>
          </button>

          {showInAppBanner && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#E5D7FA] bg-[#F5F0FF] px-3 py-2 text-[11px] text-[#5B459E]">
              <span className="flex min-w-0 items-start gap-2">
                <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span className="leading-snug">
                  Open in <strong>Safari</strong> or <strong>Chrome</strong> before adding to your Home Screen
                  {pendingJoinCode ? ' so your invite stays filled.' : '.'}
                </span>
              </span>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => void handleCopyCurrentInviteUrl()}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-[#6D56B3] shadow-xs"
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
                <button
                  type="button"
                  onClick={() => setInAppDismissed(true)}
                  className="rounded-full p-1 text-[#7D64C4] opacity-75 hover:opacity-100"
                  aria-label="Dismiss browser notice"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {isAdminRoute ? (
          <AdminStatsView
            signedIn={Boolean(fbUser)}
            authReady={authReady}
            onGoogleSignIn={handleGoogleSignIn}
            onExitAdmin={exitAdminRoute}
          />
        ) : !authReady ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3 text-center">
            <Heart className="h-8 w-8 animate-soft-pulse fill-[#E56B8A] text-[#E56B8A]" />
            <p className="font-hand text-2xl text-[#8C6D7E]">Warming up your cozy space…</p>
          </div>
        ) : tab === 'home' ? (
          <HomeTab
            signedIn={Boolean(fbUser)}
            couple={couple}
            me={activeMe}
            partner={activePartner}
            pings={pings}
            onOpenPairing={() => setPairingOpen(true)}
            onOpenInstall={(platform) => setInstallModal({ open: true, platform })}
            onNavigate={setTab}
            onSendPing={handleSendPing}
            onUpdateMood={handleUpdateMood}
            onUpdateProfileLocation={handleUpdateProfileLocation}
            onUpdateLastHug={async (lastHugDate, lastHugNote) => {
              await handleUpdateCoupleDates({ lastHugDate, lastHugNote });
            }}
          />
        ) : tab === 'notes' ? (
          <NotesTab
            currentUid={fbUser?.uid || 'preview-me'}
            spaceName={couple?.name || 'Closer'}
            pairingState={pairingState}
            partnerName={partnerFirstName}
            notes={activeNotes}
            strokes={strokes}
            darkMode={darkMode}
            onOpenPairing={() => setPairingOpen(true)}
            onAddNote={handleAddNote}
            onTogglePin={handleTogglePin}
            onToggleLove={handleToggleLove}
            onDeleteNote={handleDeleteNote}
            onSaveDoodle={handleSaveDoodle}
          />
        ) : tab === 'games' ? (
          <GamesTab
            currentUid={fbUser?.uid || 'preview-me'}
            myName={activeMe.displayName}
            partnerName={activePartner?.displayName || 'Partner'}
            spaceName={couple?.name || 'Closer'}
            hasPartner={Boolean(couple && couple.memberIds.length >= 2)}
            games={games}
            onStartGame={handleStartGame}
            onPlayMove={handlePlayMove}
          />
        ) : tab === 'us' ? (
          <UsTab
            currentUid={fbUser?.uid || 'preview-me'}
            partnerName={activePartner?.displayName || 'Partner'}
            couple={couple}
            dailyPrompts={activeDaily}
            milestones={activeMilestones}
            bucketItems={activeBucket}
            onSubmitDailyAnswer={handleSubmitDailyAnswer}
            onUpdateCoupleDates={handleUpdateCoupleDates}
            onAddMilestone={handleAddMilestone}
            onDeleteMilestone={handleDeleteMilestone}
            onAddBucketItem={handleAddBucketItem}
            onToggleBucketItem={handleToggleBucketItem}
            onDeleteBucketItem={handleDeleteBucketItem}
          />
        ) : (
          <MemoriesTab
            currentUid={fbUser?.uid || 'preview-me'}
            spaceName={couple?.name || 'Closer'}
            memories={activeMemories}
            onAddMemory={handleAddMemory}
            onDeleteMemory={handleDeleteMemory}
          />
        )}
      </main>

      {/* Floating Bottom Glass Navigation */}
      {!isAdminRoute && (
        <nav className="fixed right-0 bottom-0 left-0 z-40 flex justify-center px-4 pb-[max(14px,env(safe-area-inset-bottom))]">
          <div className="closer-glass grid w-full max-w-md grid-cols-5 rounded-[28px] p-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`flex flex-col items-center justify-center rounded-[22px] py-2 transition ${
                    active ? 'closer-gradient text-white shadow-sm' : 'text-[#8C6D7E] hover:text-[#C94D6E]'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active && item.id === 'us' ? 'fill-white' : ''}`} />
                  <span className="mt-1 text-[10px] font-bold">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed top-5 left-1/2 z-50 -translate-x-1/2 animate-fade-in rounded-full bg-[#34222E] px-4 py-2 text-xs font-semibold text-white shadow-lg dark:border dark:border-[#E56B8A]/40 dark:bg-[#3A2438] dark:text-[#FDF2F6]">
          {toast}
        </div>
      )}

      {/* Floating Hearts */}
      <FloatingHearts items={hearts} />

      {/* Pairing / Auth Sheet */}
      <PairingSheet
        open={pairingOpen}
        onClose={() => setPairingOpen(false)}
        signedIn={Boolean(fbUser)}
        userName={activeMe.displayName}
        me={activeMe}
        couple={couple}
        pendingJoinCode={pendingJoinCode}
        authNotice={authNotice}
        onGoogleSignIn={handleGoogleSignIn}
        onOpenInstall={(platform) => {
          setPairingOpen(false);
          setInstallModal({ open: true, platform });
        }}
        onCreateSpace={async (payload) => {
          await createCoupleSpace(payload);
          triggerHeartBurst('💕');
          showToast('Your Closer space is ready!');
        }}
        onJoinSpace={async (payload) => {
          await joinCoupleSpace(payload);
          clearPendingJoinCode();
          setPendingJoinCode('');
          triggerHeartBurst('💗');
          showToast('Connected! Both hearts are synced.');
        }}
        onUpdateSpaceAndProfile={handleUpdateSpaceAndProfile}
      />

      {/* iPhone & Android Install Guide Modal */}
      <InstallAppModal
        open={installModal.open}
        initialPlatform={installModal.platform}
        pendingJoinCode={pendingJoinCode}
        onClose={() => setInstallModal({ open: false })}
      />

      {/* Web Push Notifications Modal */}
      <NotificationModal
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        signedIn={Boolean(fbUser)}
        isPaired={pairingState === 'paired'}
        partnerName={partnerFirstName}
        pushEnabled={pushEnabled}
        onPushEnabledChange={setPushEnabled}
        onOpenSignIn={() => setPairingOpen(true)}
        onOpenPairing={() => setPairingOpen(true)}
        onOpenInstallIOS={() => setInstallModal({ open: true, platform: 'ios' })}
        onToast={showToast}
      />
    </div>
  );
}
