import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import * as webpush from 'web-push';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const configPath = path.join(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));

const adminApp = initializeApp({
  projectId: firebaseConfig.projectId,
});

const adminAuth = getAuth(adminApp);
const db = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);

const app = express();
app.use(express.json({ limit: '512kb' }));

const WYR_COUNT = 22;

const DAILY_PROMPTS = [
  'What tiny moment today reminded you of me?',
  'If we had 24 hours together right now, what would our first stop be?',
  'What song instantly makes you smile and think of us?',
  'What is one cute habit of mine you secretly love the most?',
  'Describe the exact feeling you imagine for our next reunion hug.',
  'What movie should we watch on our very next virtual date night?',
  'What is a memory of us you replay in your head on hard days?',
  'If you could send me one treat from your city right now, what would it be?',
  'What are three words that capture how we feel this week?',
  'What is something new you want us to try the next time we meet?',
  'Which photo of us is your absolute favorite and why?',
  'When did you first realize I was your favorite person?',
  'What is a silly dream vacation we need to put on our bucket list?',
  'What is one thing I did recently that made you feel deeply loved?',
  'If our love story had a cozy cafe name, what would it be called?',
  'What snack do you want waiting on the kitchen counter when we finally move in?',
  'What sound or smell reminds you of being right next to me?',
  'What is one compliment you never get tired of hearing from me?',
  'Describe our ideal lazy Sunday morning five years from now.',
  'What is a small promise we can keep for each other this week?',
  'Which inside joke of ours still makes you laugh out loud?',
  'What color reminds you of my energy?',
  'If we wrote letters to open in 10 years, what would your first sentence be?',
  'What is one thing you are really proud of me for lately?',
  'What dessert tastes most like our relationship?',
  'What is a place in your hometown you cannot wait to show me?',
  'How do you like to be comforted when you are missing me extra hard?',
  'What was the best call or FaceTime night we have had recently?',
  'If we adopted a pet tomorrow, what adorable name would we pick?',
  'What are you most excited about for our next chapter together?',
];

function getDailyPromptForDate(dateKey) {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return DAILY_PROMPTS[hash % DAILY_PROMPTS.length];
}

function generateInviteCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return code;
}

function cleanStr(val, maxLen, fallback = '') {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing Authorization bearer token.' });
  }
  const token = header.slice(7).trim();
  if (!token) {
    return res.status(401).json({ error: 'Empty token.' });
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    return next();
  } catch (err) {
    console.error('verifyIdToken failed:', err?.message || err);
    return res.status(401).json({ error: 'Invalid or expired sign-in token.' });
  }
}

const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS || 'akdapunk@gmail.com')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
);

function requireAdmin(req, res, next) {
  const email = typeof req.user?.email === 'string' ? req.user.email.toLowerCase() : '';
  if (!req.user?.email_verified || !email || !ADMIN_EMAILS.has(email)) {
    return res.status(403).json({ error: 'Admin access restricted to the app owner.' });
  }
  return next();
}

function toMillis(value) {
  if (!value) return 0;
  if (typeof value === 'string' || typeof value === 'number') {
    const ms = new Date(value).getTime();
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof value.toMillis === 'function') {
    const ms = value.toMillis();
    return Number.isFinite(ms) ? ms : 0;
  }
  return 0;
}

async function safeCount(queryRef, label) {
  try {
    const snap = await queryRef.count().get();
    return snap.data().count;
  } catch (err) {
    console.error(`Admin count failed for ${label}:`, err?.message || err);
    return null;
  }
}

const VAPID_SUBJECT = 'https://closer-ldr-app.cloud.run';
let cachedVapidKeys = null;
let vapidInitPromise = null;

async function getVapidKeys() {
  if (cachedVapidKeys) return cachedVapidKeys;
  if (vapidInitPromise) return vapidInitPromise;

  vapidInitPromise = (async () => {
    const envPub = (process.env.VAPID_PUBLIC_KEY || '').trim();
    const envPriv = (process.env.VAPID_PRIVATE_KEY || '').trim();
    let keys;
    if (envPub && envPriv) {
      keys = { publicKey: envPub, privateKey: envPriv };
    } else {
      const cfgRef = db.collection('app_config').doc('web_push');
      keys = await db.runTransaction(async (tx) => {
        const snap = await tx.get(cfgRef);
        const existing = snap.exists ? snap.data() : null;
        if (existing?.publicKey && existing?.privateKey) {
          return { publicKey: existing.publicKey, privateKey: existing.privateKey };
        }
        const generated = webpush.generateVAPIDKeys();
        tx.set(cfgRef, {
          publicKey: generated.publicKey,
          privateKey: generated.privateKey,
          subject: VAPID_SUBJECT,
          createdAt: FieldValue.serverTimestamp(),
        });
        return generated;
      });
    }
    webpush.setVapidDetails(VAPID_SUBJECT, keys.publicKey, keys.privateKey);
    cachedVapidKeys = keys;
    return keys;
  })().catch((err) => {
    vapidInitPromise = null;
    throw err;
  });

  return vapidInitPromise;
}

function subDocId(endpoint) {
  return crypto.createHash('sha256').update(endpoint).digest('hex').slice(0, 32);
}

async function getSenderDisplayName(uid, fallback = 'Your love') {
  try {
    const snap = await db.collection('users').doc(uid).get();
    const name = snap.exists ? cleanStr(snap.data()?.displayName, 40) : '';
    return name || fallback;
  } catch {
    return fallback;
  }
}

const FOREGROUND_TTL_MS = 40 * 1000;
const activeForegroundByUid = new Map();

function isUserForeground(uid) {
  const lastMs = activeForegroundByUid.get(uid);
  if (!lastMs) return false;
  if (Date.now() - lastMs < FOREGROUND_TTL_MS) return true;
  activeForegroundByUid.delete(uid);
  return false;
}

async function sendPushToUid(targetUid, payload) {
  if (!targetUid || targetUid === 'CUPID_BOT') return 0;
  await getVapidKeys();
  const snap = await db.collection('push_subscriptions').where('uid', '==', targetUid).get();
  if (snap.empty) return 0;

  const body = JSON.stringify({
    title: cleanStr(payload.title || 'Closer', 80, 'Closer'),
    body: cleanStr(payload.body || 'Someone special sent you a sweet update.', 180),
    url: typeof payload.url === 'string' && payload.url.startsWith('/') ? payload.url : '/',
    tag: cleanStr(payload.tag || 'closer-update', 48, 'closer-update'),
    forceShow: Boolean(payload.forceShow),
  });

  let sent = 0;
  await Promise.all(
    snap.docs.map(async (docSnap) => {
      const sub = docSnap.data();
      if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) {
        await docSnap.ref.delete().catch(() => {});
        return;
      }
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          body,
          { TTL: 43200, urgency: 'high' }
        );
        sent += 1;
      } catch (err) {
        const code = err?.statusCode;
        if (code === 404 || code === 410) {
          await docSnap.ref.delete().catch(() => {});
        } else {
          console.error('Web Push delivery failed:', code || err?.message || err);
        }
      }
    })
  );
  return sent;
}

async function sendPushToPartner(coupleId, senderUid, payload) {
  if (!coupleId || !senderUid) return 0;
  const snap = await db.collection('couples').doc(coupleId).get();
  if (!snap.exists) return 0;
  const memberIds = Array.isArray(snap.data()?.memberIds) ? snap.data().memberIds : [];
  const partnerUid = memberIds.find((id) => id && id !== senderUid);
  if (!partnerUid) return 0;
  if (!payload.forceShow && isUserForeground(partnerUid)) {
    return 0;
  }
  return sendPushToUid(partnerUid, payload);
}

const notifyRateMap = new Map();
function checkNotifyRateLimit(uid) {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const recent = (notifyRateMap.get(uid) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= 20) {
    notifyRateMap.set(uid, recent);
    return false;
  }
  recent.push(now);
  notifyRateMap.set(uid, recent);
  return true;
}

async function ensureCoupleMember(coupleId, uid) {
  const ref = db.collection('couples').doc(coupleId);
  const snap = await ref.get();
  if (!snap.exists) {
    return { error: 'Couple space not found.', status: 404 };
  }
  const data = snap.data();
  const memberIds = Array.isArray(data.memberIds) ? data.memberIds : [];
  if (!memberIds.includes(uid)) {
    return { error: 'You are not a member of this couple space.', status: 403 };
  }
  return { ref, data, memberIds };
}

function checkTicTacToeWinner(board) {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];
  for (const [a, b, c] of lines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  if (board.every((cell) => cell !== '')) return 'draw';
  return '';
}

function checkConnect4Winner(board) {
  const rows = 6;
  const cols = 7;
  const at = (r, c) => board[r * cols + c];
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const piece = at(r, c);
      if (!piece) continue;
      for (const [dr, dc] of dirs) {
        let count = 1;
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) break;
          if (at(nr, nc) === piece) count++;
          else break;
        }
        if (count === 4) return piece;
      }
    }
  }
  if (board.every((cell) => cell !== '')) return 'draw';
  return '';
}

function pickCupidTttMove(board) {
  // Try winning move for 'O'
  for (let i = 0; i < 9; i++) {
    if (board[i] === '') {
      const copy = [...board];
      copy[i] = 'O';
      if (checkTicTacToeWinner(copy) === 'O') return i;
    }
  }
  // Block 'X' win
  for (let i = 0; i < 9; i++) {
    if (board[i] === '') {
      const copy = [...board];
      copy[i] = 'X';
      if (checkTicTacToeWinner(copy) === 'X') return i;
    }
  }
  if (board[4] === '') return 4;
  const preferred = [0, 2, 6, 8, 1, 3, 5, 7].filter((i) => board[i] === '');
  return preferred.length > 0 ? preferred[Math.floor(Math.random() * Math.min(2, preferred.length))] : -1;
}

function dropConnect4Piece(board, col, mark) {
  const cols = 7;
  for (let r = 5; r >= 0; r--) {
    const idx = r * cols + col;
    if (board[idx] === '') {
      board[idx] = mark;
      return idx;
    }
  }
  return -1;
}

function pickCupidC4Col(board) {
  const validCols = [];
  for (let c = 0; c < 7; c++) {
    if (board[c] === '') validCols.push(c);
  }
  if (validCols.length === 0) return -1;
  for (const c of validCols) {
    const copy = [...board];
    dropConnect4Piece(copy, c, 'O');
    if (checkConnect4Winner(copy) === 'O') return c;
  }
  for (const c of validCols) {
    const copy = [...board];
    dropConnect4Piece(copy, c, 'X');
    if (checkConnect4Winner(copy) === 'X') return c;
  }
  const centerBias = validCols.sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3));
  return centerBias[Math.floor(Math.random() * Math.min(3, centerBias.length))];
}

// Health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, app: 'Closer' });
});

// Create a new couple space and seed warm starter items
app.post('/api/couples/create', requireAuth, async (req, res) => {
  try {
    const uid = req.user.uid;
    const displayName = cleanStr(req.body?.displayName || req.user.name || 'You', 80, 'You');
    const spaceName = cleanStr(req.body?.name, 80, `${displayName.split(' ')[0]}'s Little World`);
    const reunionTitle = cleanStr(req.body?.reunionTitle, 80, 'Our Next Hug');
    const defaultReunion = new Date(Date.now() + 28 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const reunionDate = typeof req.body?.reunionDate === 'string'
      ? req.body.reunionDate.trim().slice(0, 40)
      : defaultReunion;
    const anniversaryDate = cleanStr(req.body?.anniversaryDate, 40, new Date().toISOString().slice(0, 10));
    const defaultLastHug = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const lastHugDate = cleanStr(req.body?.lastHugDate, 40, defaultLastHug);
    const lastHugNote = cleanStr(req.body?.lastHugNote, 80, 'Holding onto that warm hug');
    const timezone = cleanStr(req.body?.timezone, 64, 'Asia/Kolkata');
    const city = cleanStr(req.body?.city, 80, 'My City');

    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();
    if (userSnap.exists && userSnap.data()?.coupleId) {
      const existingCoupleId = userSnap.data().coupleId;
      const existingCoupleSnap = await db.collection('couples').doc(existingCoupleId).get();
      if (existingCoupleSnap.exists) {
        return res.json({ coupleId: existingCoupleId, couple: existingCoupleSnap.data(), alreadyMember: true });
      }
    }

    let inviteCode = generateInviteCode();
    let inviteRef = db.collection('couple_invites').doc(inviteCode);
    for (let attempt = 0; attempt < 5; attempt++) {
      const existing = await inviteRef.get();
      if (!existing.exists) break;
      inviteCode = generateInviteCode();
      inviteRef = db.collection('couple_invites').doc(inviteCode);
    }

    const coupleRef = db.collection('couples').doc();
    const coupleId = coupleRef.id;
    const now = FieldValue.serverTimestamp();

    const coupleData = {
      coupleId,
      name: spaceName,
      inviteCode,
      memberIds: [uid],
      reunionTitle,
      reunionDate,
      anniversaryDate,
      lastHugDate,
      lastHugNote,
      createdBy: uid,
      createdAt: now,
      updatedAt: now,
    };

    const batch = db.batch();
    batch.set(coupleRef, coupleData);
    batch.set(inviteRef, {
      coupleId,
      createdBy: uid,
      createdAt: now,
    });
    batch.set(
      userRef,
      {
        uid,
        displayName,
        photoURL: cleanStr(req.user.picture || '', 500),
        timezone,
        city,
        mood: 'Missing you',
        coupleId,
        updatedAt: now,
      },
      { merge: true }
    );

    // Warm starter content
    const noteRef = coupleRef.collection('notes').doc();
    batch.set(noteRef, {
      authorId: uid,
      authorName: displayName,
      text: 'Welcome to our cozy little space! Share this invite code so we can leave notes, doodle live, and play games together.',
      color: 'blush',
      pinned: true,
      lovedBy: [uid],
      createdAt: now,
      updatedAt: now,
    });

    const doodleRef = coupleRef.collection('doodles').doc('main');
    batch.set(doodleRef, {
      strokesJson: '[]',
      lastEditedBy: uid,
      updatedAt: now,
    });

    const milestoneRef = coupleRef.collection('milestones').doc();
    batch.set(milestoneRef, {
      title: 'Created our Closer space',
      date: new Date().toISOString().slice(0, 10),
      icon: 'heart',
      note: 'Our cozy corner together across the miles.',
      createdBy: uid,
      createdAt: now,
    });

    const starterBucket = [
      { title: 'Cozy movie night over video call', category: 'watch' },
      { title: 'Cook the same pasta together on FaceTime', category: 'date' },
      { title: 'Golden-hour coffee walk on our next meetup', category: 'meetup' },
      { title: 'Try that dessert spot we keep sending reels about', category: 'food' },
    ];
    for (const item of starterBucket) {
      const bRef = coupleRef.collection('bucket_items').doc();
      batch.set(bRef, {
        title: item.title,
        category: item.category,
        completed: false,
        createdBy: uid,
        createdAt: now,
        updatedAt: now,
      });
    }

    await batch.commit();
    return res.status(201).json({ coupleId, inviteCode });
  } catch (err) {
    console.error('Create couple error:', err);
    return res.status(500).json({ error: 'Could not create your couple space right now.' });
  }
});

// Join an existing couple space via 6-char invite code
app.post('/api/couples/join', requireAuth, async (req, res) => {
  try {
    const uid = req.user.uid;
    const rawCode = cleanStr(req.body?.inviteCode, 12).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (rawCode.length < 6) {
      return res.status(400).json({ error: 'Please enter a valid 6-character invite code.' });
    }

    const displayName = cleanStr(req.body?.displayName || req.user.name || 'Partner', 80, 'Partner');
    const timezone = cleanStr(req.body?.timezone, 64, 'Asia/Kolkata');
    const city = cleanStr(req.body?.city, 80, 'Partner City');

    const inviteSnap = await db.collection('couple_invites').doc(rawCode).get();
    if (!inviteSnap.exists) {
      return res.status(404).json({ error: 'Invite code not found. Double-check with your partner!' });
    }

    const { coupleId } = inviteSnap.data();
    const coupleRef = db.collection('couples').doc(coupleId);
    const userRef = db.collection('users').doc(uid);

    const result = await db.runTransaction(async (tx) => {
      const cSnap = await tx.get(coupleRef);
      if (!cSnap.exists) {
        throw Object.assign(new Error('Couple space no longer exists.'), { status: 404 });
      }
      const cData = cSnap.data();
      const memberIds = Array.isArray(cData.memberIds) ? cData.memberIds : [];
      if (memberIds.includes(uid)) {
        tx.set(
          userRef,
          {
            uid,
            displayName,
            photoURL: cleanStr(req.user.picture || '', 500),
            coupleId,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
        return { coupleId, alreadyMember: true };
      }
      if (memberIds.length >= 2) {
        throw Object.assign(new Error('This couple space already has both partners connected.'), { status: 409 });
      }

      const now = FieldValue.serverTimestamp();
      tx.update(coupleRef, {
        memberIds: [...memberIds, uid],
        updatedAt: now,
      });
      tx.set(
        userRef,
        {
          uid,
          displayName,
          photoURL: cleanStr(req.user.picture || '', 500),
          timezone,
          city,
          mood: 'In love',
          coupleId,
          updatedAt: now,
        },
        { merge: true }
      );
      const pingRef = coupleRef.collection('pings').doc();
      tx.set(pingRef, {
        senderId: uid,
        senderName: displayName,
        type: 'heartbeat',
        message: 'Just joined our Closer space!',
        createdAt: now,
      });
      return { coupleId, joined: true };
    });

    if (result.joined) {
      sendPushToPartner(result.coupleId, uid, {
        title: 'Both hearts connected! 💕',
        body: `${displayName} just joined your Closer space.`,
        url: '/?tab=home',
        tag: 'closer-join',
      }).catch(() => {});
    }

    return res.json(result);
  } catch (err) {
    const status = err?.status || 500;
    console.error('Join couple error:', err?.message || err);
    return res.status(status).json({ error: err?.message || 'Could not join couple space.' });
  }
});

// Create a live mini-game (tictactoe, connect4, wyr)
app.post('/api/couples/:coupleId/games', requireAuth, async (req, res) => {
  try {
    const { coupleId } = req.params;
    const uid = req.user.uid;
    const gameType = req.body?.gameType;
    if (!['tictactoe', 'connect4', 'wyr'].includes(gameType)) {
      return res.status(400).json({ error: 'Invalid gameType.' });
    }

    const check = await ensureCoupleMember(coupleId, uid);
    if (check.error) return res.status(check.status).json({ error: check.error });

    const { ref: coupleRef, memberIds } = check;
    const partnerId = memberIds.find((m) => m !== uid);
    const mode = partnerId ? 'couple' : 'cupid';
    const player2Id = partnerId || 'CUPID_BOT';
    const requestedPrompt = typeof req.body?.promptIndex === 'number'
      ? Math.abs(Math.floor(req.body.promptIndex)) % WYR_COUNT
      : Math.floor(Math.random() * WYR_COUNT);

    let boardState = [];
    if (gameType === 'tictactoe') boardState = Array(9).fill('');
    else if (gameType === 'connect4') boardState = Array(42).fill('');

    const gameRef = coupleRef.collection('games').doc();
    const now = FieldValue.serverTimestamp();
    const gameDoc = {
      gameType,
      status: 'active',
      mode,
      player1Id: uid,
      player2Id,
      turn: uid,
      boardState,
      promptIndex: gameType === 'wyr' ? requestedPrompt : 0,
      answers: {},
      winner: '',
      createdBy: uid,
      createdAt: now,
      updatedAt: now,
    };

    await gameRef.set(gameDoc);
    if (mode === 'couple') {
      const gameLabel =
        gameType === 'tictactoe'
          ? 'Tic-Tac-Toe'
          : gameType === 'connect4'
            ? 'Connect Four'
            : 'Would You Rather';
      getSenderDisplayName(uid)
        .then((sender) =>
          sendPushToPartner(coupleId, uid, {
            title: `${sender} started ${gameLabel} 🎮`,
            body: 'Tap to jump in and play together!',
            url: '/?tab=games',
            tag: `closer-game-${gameRef.id}`,
          })
        )
        .catch(() => {});
    }
    return res.status(201).json({ id: gameRef.id, ...gameDoc, createdAt: null, updatedAt: null });
  } catch (err) {
    console.error('Create game error:', err);
    return res.status(500).json({ error: 'Could not start game right now.' });
  }
});

// Submit a move or choice to a live game (server-adjudicated)
app.post('/api/couples/:coupleId/games/:gameId/move', requireAuth, async (req, res) => {
  try {
    const { coupleId, gameId } = req.params;
    const uid = req.user.uid;

    const check = await ensureCoupleMember(coupleId, uid);
    if (check.error) return res.status(check.status).json({ error: check.error });

    const gameRef = check.ref.collection('games').doc(gameId);

    const updated = await db.runTransaction(async (tx) => {
      const snap = await tx.get(gameRef);
      if (!snap.exists) {
        throw Object.assign(new Error('Game not found.'), { status: 404 });
      }
      const game = snap.data();
      if (game.status !== 'active') {
        throw Object.assign(new Error('This game has already finished.'), { status: 400 });
      }
      if (game.player1Id !== uid && game.player2Id !== uid) {
        throw Object.assign(new Error('You are not a player in this game.'), { status: 403 });
      }

      const now = FieldValue.serverTimestamp();

      if (game.gameType === 'wyr') {
        const choice = req.body?.choice;
        if (!['A', 'B'].includes(choice)) {
          throw Object.assign(new Error('Choice must be A or B.'), { status: 400 });
        }
        const answers = { ...(game.answers || {}), [uid]: choice };
        if (game.mode === 'cupid' && !answers.CUPID_BOT) {
          answers.CUPID_BOT = Math.random() < 0.55 ? choice : (choice === 'A' ? 'B' : 'A');
        }
        const bothAnswered = Boolean(answers[game.player1Id] && answers[game.player2Id]);
        const isMatch = bothAnswered && answers[game.player1Id] === answers[game.player2Id];
        const patch = {
          answers,
          status: bothAnswered ? 'completed' : 'active',
          winner: bothAnswered ? (isMatch ? 'match' : 'different') : '',
          updatedAt: now,
        };
        tx.update(gameRef, patch);
        return { ...game, ...patch };
      }

      if (game.turn !== uid) {
        throw Object.assign(new Error("It's your partner's turn right now."), { status: 409 });
      }

      const mark = uid === game.player1Id ? 'X' : 'O';
      const nextPlayer = uid === game.player1Id ? game.player2Id : game.player1Id;
      const board = Array.isArray(game.boardState) ? [...game.boardState] : [];

      if (game.gameType === 'tictactoe') {
        const index = Number(req.body?.index);
        if (!Number.isInteger(index) || index < 0 || index > 8 || board[index] !== '') {
          throw Object.assign(new Error('Invalid square selected.'), { status: 400 });
        }
        board[index] = mark;
        let result = checkTicTacToeWinner(board);
        let status = result ? 'completed' : 'active';
        let winner = result === 'X' ? game.player1Id : result === 'O' ? game.player2Id : result;
        let turn = result ? '' : nextPlayer;

        if (!result && game.mode === 'cupid' && nextPlayer === 'CUPID_BOT') {
          const botIdx = pickCupidTttMove(board);
          if (botIdx >= 0) {
            board[botIdx] = 'O';
            result = checkTicTacToeWinner(board);
            status = result ? 'completed' : 'active';
            winner = result === 'X' ? game.player1Id : result === 'O' ? 'CUPID_BOT' : result;
            turn = result ? '' : game.player1Id;
          }
        }

        const patch = { boardState: board, status, winner, turn, updatedAt: now };
        tx.update(gameRef, patch);
        return { ...game, ...patch };
      }

      if (game.gameType === 'connect4') {
        const col = Number(req.body?.col);
        if (!Number.isInteger(col) || col < 0 || col > 6) {
          throw Object.assign(new Error('Invalid column selected.'), { status: 400 });
        }
        const placed = dropConnect4Piece(board, col, mark);
        if (placed === -1) {
          throw Object.assign(new Error('That column is full.'), { status: 400 });
        }
        let result = checkConnect4Winner(board);
        let status = result ? 'completed' : 'active';
        let winner = result === 'X' ? game.player1Id : result === 'O' ? game.player2Id : result;
        let turn = result ? '' : nextPlayer;

        if (!result && game.mode === 'cupid' && nextPlayer === 'CUPID_BOT') {
          const botCol = pickCupidC4Col(board);
          if (botCol >= 0) {
            dropConnect4Piece(board, botCol, 'O');
            result = checkConnect4Winner(board);
            status = result ? 'completed' : 'active';
            winner = result === 'X' ? game.player1Id : result === 'O' ? 'CUPID_BOT' : result;
            turn = result ? '' : game.player1Id;
          }
        }

        const patch = { boardState: board, status, winner, turn, updatedAt: now };
        tx.update(gameRef, patch);
        return { ...game, ...patch };
      }

      throw Object.assign(new Error('Unsupported game type.'), { status: 400 });
    });

    if (updated.mode === 'couple') {
      getSenderDisplayName(uid)
        .then((sender) => {
          const isWyr = updated.gameType === 'wyr';
          const gameLabel = isWyr
            ? 'Would You Rather'
            : updated.gameType === 'connect4'
              ? 'Connect Four'
              : 'Tic-Tac-Toe';
          const completed = updated.status === 'completed';
          const title = completed
            ? isWyr
              ? `${gameLabel} unlocked! ✨`
              : `${gameLabel} finished! 💕`
            : `Your turn in ${gameLabel} 🎮`;
          const body = completed
            ? isWyr
              ? `${sender} answered too — tap to reveal your result!`
              : `${sender} made the final move. Tap to see who won!`
            : `${sender} just made a move. Tap to play!`;
          return sendPushToPartner(coupleId, uid, {
            title,
            body,
            url: '/?tab=games',
            tag: `closer-game-${gameId}`,
          });
        })
        .catch(() => {});
    }

    return res.json({ id: gameId, status: updated.status, winner: updated.winner, turn: updated.turn });
  } catch (err) {
    const status = err?.status || 500;
    console.error('Move error:', err?.message || err);
    return res.status(status).json({ error: err?.message || 'Could not play move.' });
  }
});

// Save ONLY caller's answer on today's Daily Prompt
app.post('/api/couples/:coupleId/daily-prompt', requireAuth, async (req, res) => {
  try {
    const { coupleId } = req.params;
    const uid = req.user.uid;
    const dateKey = cleanStr(req.body?.dateKey, 20);
    const answer = cleanStr(req.body?.answer, 500);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      return res.status(400).json({ error: 'Invalid date key.' });
    }
    if (!answer) {
      return res.status(400).json({ error: 'Please write a short answer first.' });
    }

    const check = await ensureCoupleMember(coupleId, uid);
    if (check.error) return res.status(check.status).json({ error: check.error });

    const promptRef = check.ref.collection('daily_prompts').doc(dateKey);
    const promptText = getDailyPromptForDate(dateKey);
    const now = FieldValue.serverTimestamp();

    await db.runTransaction(async (tx) => {
      const snap = await tx.get(promptRef);
      if (!snap.exists) {
        tx.set(promptRef, {
          dateKey,
          promptText,
          answers: { [uid]: answer },
          updatedAt: now,
        });
      } else {
        const existingAnswers = snap.data().answers || {};
        tx.update(promptRef, {
          answers: { ...existingAnswers, [uid]: answer },
          updatedAt: now,
        });
      }
    });

    getSenderDisplayName(uid)
      .then((sender) =>
        sendPushToPartner(coupleId, uid, {
          title: `${sender} answered today's prompt 💌`,
          body: 'Answer yours to unlock their secret reply!',
          url: '/?tab=us',
          tag: `closer-prompt-${dateKey}`,
        })
      )
      .catch(() => {});

    return res.json({ ok: true, dateKey, promptText });
  } catch (err) {
    console.error('Daily prompt error:', err);
    return res.status(500).json({ error: 'Could not save your answer.' });
  }
});

// Owner-only aggregate stats (zero private content, zero PII returned)
app.get('/api/admin/stats', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const nowMs = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const cutoff24hMs = nowMs - dayMs;
    const cutoff7dMs = nowMs - 7 * dayMs;

    // Prepare last 7 UTC day buckets (oldest -> newest)
    const dailySeries = [];
    const bucketByDate = new Map();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(nowMs - i * dayMs);
      const dateKey = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      });
      const entry = { date: dateKey, label, newUsers: 0, newCouples: 0 };
      dailySeries.push(entry);
      bucketByDate.set(dateKey, entry);
    }

    // Run Firestore metadata & count aggregations in parallel (avoids adminAuth.listUsers IAM limit)
    const [
      usersSnap,
      couplesSnap,
      notesCount,
      gamesCount,
      memoriesCount,
      dailyPromptsCount,
      pingsCount,
      bucketItemsCount,
      milestonesCount,
      doodlesCount,
      metricsSnap,
    ] = await Promise.all([
      db.collection('users').select('updatedAt').limit(5000).get(),
      db.collection('couples').select('memberIds', 'createdAt', 'updatedAt').limit(2000).get(),
      safeCount(db.collectionGroup('notes'), 'notes'),
      safeCount(db.collectionGroup('games'), 'games'),
      safeCount(db.collectionGroup('memories'), 'memories'),
      safeCount(db.collectionGroup('daily_prompts'), 'daily_prompts'),
      safeCount(db.collectionGroup('pings'), 'pings'),
      safeCount(db.collectionGroup('bucket_items'), 'bucket_items'),
      safeCount(db.collectionGroup('milestones'), 'milestones'),
      safeCount(db.collectionGroup('doodles'), 'doodles'),
      db.collection('app_metrics').doc('global').get().catch((err) => {
        console.error('Admin metrics read failed:', err?.message || err);
        return null;
      }),
    ]);

    const totalUsers = usersSnap.size;
    let newUsers24h = 0;
    let newUsers7d = 0;
    let activeUsers24h = 0;
    let activeUsers7d = 0;

    for (const docSnap of usersSnap.docs) {
      const data = docSnap.data();
      const createdMs = toMillis(docSnap.createTime);
      const activeMs = Math.max(
        createdMs,
        toMillis(docSnap.updateTime),
        toMillis(data?.updatedAt)
      );

      if (createdMs >= cutoff24hMs) newUsers24h += 1;
      if (createdMs >= cutoff7dMs) newUsers7d += 1;
      if (activeMs >= cutoff24hMs) activeUsers24h += 1;
      if (activeMs >= cutoff7dMs) activeUsers7d += 1;

      if (createdMs > 0) {
        const bucket = bucketByDate.get(new Date(createdMs).toISOString().slice(0, 10));
        if (bucket) bucket.newUsers += 1;
      }
    }

    let totalCouples = 0;
    let pairedCouples = 0;
    let waitingCouples = 0;
    let newCouples24h = 0;
    let newCouples7d = 0;
    let activeCouples24h = 0;
    let activeCouples7d = 0;

    for (const docSnap of couplesSnap.docs) {
      const data = docSnap.data();
      totalCouples += 1;
      const members = Array.isArray(data.memberIds) ? data.memberIds : [];
      if (members.length >= 2) {
        pairedCouples += 1;
      } else if (members.length === 1) {
        waitingCouples += 1;
      }

      const createdMs = toMillis(data.createdAt);
      const updatedMs = Math.max(createdMs, toMillis(data.updatedAt));
      if (createdMs >= cutoff24hMs) newCouples24h += 1;
      if (createdMs >= cutoff7dMs) newCouples7d += 1;
      if (updatedMs >= cutoff24hMs) activeCouples24h += 1;
      if (updatedMs >= cutoff7dMs) activeCouples7d += 1;

      if (createdMs > 0) {
        const bucket = bucketByDate.get(new Date(createdMs).toISOString().slice(0, 10));
        if (bucket) bucket.newCouples += 1;
      }
    }

    const metricsData = metricsSnap && metricsSnap.exists ? metricsSnap.data() : null;
    const apkTotal = typeof metricsData?.apkDownloads === 'number' ? metricsData.apkDownloads : 0;
    const lastApkMs = toMillis(metricsData?.lastApkDownloadAt);

    const pairingRate = totalCouples > 0 ? Math.round((pairedCouples / totalCouples) * 100) : 0;

    return res.json({
      generatedAt: new Date(nowMs).toISOString(),
      users: {
        total: totalUsers,
        profiles: totalUsers,
        new24h: newUsers24h,
        new7d: newUsers7d,
        active24h: activeUsers24h,
        active7d: activeUsers7d,
      },
      couples: {
        total: totalCouples,
        paired: pairedCouples,
        waiting: waitingCouples,
        pairingRate,
        new24h: newCouples24h,
        new7d: newCouples7d,
        active24h: activeCouples24h,
        active7d: activeCouples7d,
      },
      engagement: {
        notes: notesCount,
        games: gamesCount,
        memories: memoriesCount,
        dailyPrompts: dailyPromptsCount,
        pings: pingsCount,
        bucketItems: bucketItemsCount,
        milestones: milestonesCount,
        doodles: doodlesCount,
      },
      downloads: {
        apkTotal,
        lastApkDownloadAt: lastApkMs > 0 ? new Date(lastApkMs).toISOString() : null,
      },
      dailySeries,
      console: {
        projectId: firebaseConfig.projectId,
        databaseId: firebaseConfig.firestoreDatabaseId,
      },
    });
  } catch (err) {
    console.error('Admin stats error:', err?.message || err);
    return res.status(500).json({ error: 'Could not load app stats.' });
  }
});

// Direct Android APK download (zero external attribution)
app.get('/download/closer-ldr.apk', (req, res) => {
  const apkPath = path.join(__dirname, 'downloads', 'closer-ldr.apk');
  if (!fs.existsSync(apkPath)) {
    return res.status(404).json({ error: 'Android APK not available right now.' });
  }
  if (req.method === 'GET') {
    db.collection('app_metrics')
      .doc('global')
      .set(
        {
          apkDownloads: FieldValue.increment(1),
          lastApkDownloadAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      )
      .catch((err) => {
        console.error('APK download counter error:', err?.message || err);
      });
  }
  res.setHeader('Content-Type', 'application/vnd.android.package-archive');
  return res.download(apkPath, 'Closer-Android.apk');
});

// Web Push (VAPID) endpoints
app.get('/api/push/vapid-public-key', async (_req, res) => {
  try {
    const keys = await getVapidKeys();
    return res.json({ publicKey: keys.publicKey });
  } catch (err) {
    console.error('VAPID key error:', err?.message || err);
    return res.status(500).json({ error: 'Notifications are unavailable right now.' });
  }
});

app.post('/api/push/subscribe', requireAuth, async (req, res) => {
  try {
    const endpoint = cleanStr(req.body?.endpoint, 1024);
    const p256dh = cleanStr(req.body?.keys?.p256dh, 256);
    const authKey = cleanStr(req.body?.keys?.auth, 256);

    if (!endpoint.startsWith('https://') || !p256dh || !authKey) {
      return res.status(400).json({ error: 'Invalid push subscription payload.' });
    }

    const id = subDocId(endpoint);
    await db.collection('push_subscriptions').doc(id).set({
      uid: req.user.uid,
      endpoint,
      keys: { p256dh, auth: authKey },
      userAgent: cleanStr(req.headers['user-agent'] || '', 240),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Push subscribe error:', err?.message || err);
    return res.status(500).json({ error: 'Could not save notification settings.' });
  }
});

app.post('/api/push/unsubscribe', requireAuth, async (req, res) => {
  try {
    const endpoint = cleanStr(req.body?.endpoint, 1024);
    if (!endpoint) return res.json({ ok: true });

    const ref = db.collection('push_subscriptions').doc(subDocId(endpoint));
    const snap = await ref.get();
    if (snap.exists && snap.data()?.uid === req.user.uid) {
      await ref.delete();
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('Push unsubscribe error:', err?.message || err);
    return res.status(500).json({ error: 'Could not turn off notifications.' });
  }
});

app.post('/api/push/presence', requireAuth, (req, res) => {
  const visible = Boolean(req.body?.visible);
  if (visible) {
    activeForegroundByUid.set(req.user.uid, Date.now());
  } else {
    activeForegroundByUid.delete(req.user.uid);
  }
  return res.json({ ok: true });
});

app.post('/api/push/test', requireAuth, async (req, res) => {
  try {
    const sent = await sendPushToUid(req.user.uid, {
      title: 'Closer notifications are on! 💗',
      body: 'You will get cozy alerts for pings, notes, games, prompts & Polaroids.',
      url: '/?tab=home',
      tag: 'closer-test',
      forceShow: true,
    });
    return res.json({ ok: true, sent });
  } catch (err) {
    console.error('Push test error:', err?.message || err);
    return res.status(500).json({ error: 'Could not send test notification.' });
  }
});

app.post('/api/couples/:coupleId/notify', requireAuth, async (req, res) => {
  try {
    const { coupleId } = req.params;
    const uid = req.user.uid;
    if (!checkNotifyRateLimit(uid)) {
      return res.status(429).json({ error: 'Too many notifications sent. Please pause a moment.' });
    }

    const check = await ensureCoupleMember(coupleId, uid);
    if (check.error) return res.status(check.status).json({ error: check.error });

    const kind = req.body?.kind;
    if (!['ping', 'note', 'memory'].includes(kind)) {
      return res.status(400).json({ error: 'Invalid notification kind.' });
    }

    const sender = await getSenderDisplayName(uid);
    let payload;
    if (kind === 'ping') {
      const pingType = cleanStr(req.body?.pingType, 20);
      const pingTitleMap = {
        heartbeat: `${sender} sent you a Heartbeat 💓`,
        kiss: `${sender} sent you a Kiss 😘`,
        hug: `${sender} sent you a Warm Hug 🫂`,
        goodnight: `${sender} wished you Goodnight 🌙`,
        missyou: `${sender} is missing you 💕`,
      };
      const message = cleanStr(req.body?.message, 120);
      payload = {
        title: pingTitleMap[pingType] || `${sender} is thinking of you 💗`,
        body: message || 'Open Closer to feel them close.',
        url: '/?tab=home',
        tag: `closer-ping-${pingType || 'sweet'}`,
      };
    } else if (kind === 'note') {
      const preview = cleanStr(req.body?.preview, 90);
      payload = {
        title: `New Love Note from ${sender} 📝`,
        body: preview || 'Tap to read what they pinned on your board.',
        url: '/?tab=notes',
        tag: 'closer-note',
      };
    } else {
      const preview = cleanStr(req.body?.preview, 90);
      payload = {
        title: `${sender} added a Polaroid 📸`,
        body: preview || 'A new moment is waiting inside your Memory Jar.',
        url: '/?tab=memories',
        tag: 'closer-memory',
      };
    }

    sendPushToPartner(coupleId, uid, payload).catch(() => {});
    return res.json({ ok: true });
  } catch (err) {
    console.error('Couple notify error:', err?.message || err);
    return res.status(500).json({ error: 'Could not notify partner.' });
  }
});

// Serve static Vite build (keep sw.js uncached so push updates ship immediately)
const distDir = path.join(__dirname, 'dist');
app.get('/sw.js', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Content-Type', 'application/javascript; charset=UTF-8');
  return res.sendFile(path.join(distDir, 'sw.js'));
});
app.use(express.static(distDir));
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API route not found.' });
  }
  return res.sendFile(path.join(distDir, 'index.html'));
});

const PORT = Number(process.env.PORT || 8080);
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
app.listen(PORT, host, () => {
  console.log(`Closer listening on http://localhost:${PORT}`);
});
