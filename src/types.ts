export type TabId = 'home' | 'notes' | 'games' | 'us' | 'memories';

export type NoteColor = 'blush' | 'butter' | 'lavender' | 'mint' | 'peach';
export type PingType = 'heartbeat' | 'kiss' | 'hug' | 'goodnight' | 'missyou';
export type GameType = 'tictactoe' | 'connect4' | 'wyr';
export type BucketCategory = 'watch' | 'date' | 'meetup' | 'food';
export type MilestoneIcon = 'heart' | 'plane' | 'ring' | 'sparkles' | 'calendar' | 'star';
export type FrameColor = 'cream' | 'blush' | 'lavender' | 'peach' | 'mint';

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  timezone: string;
  city: string;
  mood: string;
  coupleId?: string;
  updatedAt?: unknown;
}

export interface Couple {
  coupleId: string;
  name: string;
  inviteCode: string;
  memberIds: string[];
  reunionTitle: string;
  reunionDate: string;
  anniversaryDate: string;
  lastHugDate?: string;
  lastHugNote?: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LoveNote {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  color: NoteColor;
  pinned: boolean;
  lovedBy: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DoodlePoint {
  x: number;
  y: number;
}

export interface DoodleStroke {
  color: string;
  size: number;
  points: DoodlePoint[];
}

export interface ThinkingPing {
  id: string;
  senderId: string;
  senderName: string;
  type: PingType;
  message: string;
  createdAt?: unknown;
}

export interface CoupleGame {
  id: string;
  gameType: GameType;
  status: 'active' | 'completed';
  mode: 'couple' | 'cupid';
  player1Id: string;
  player2Id: string;
  turn: string;
  boardState: string[];
  promptIndex?: number;
  answers?: Record<string, string>;
  winner: string;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DailyPrompt {
  id: string;
  dateKey: string;
  promptText: string;
  answers: Record<string, string>;
  updatedAt?: unknown;
}

export interface Milestone {
  id: string;
  title: string;
  date: string;
  icon: MilestoneIcon;
  note: string;
  createdBy: string;
  createdAt?: unknown;
}

export interface BucketItem {
  id: string;
  title: string;
  category: BucketCategory;
  completed: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MemoryCard {
  id: string;
  caption: string;
  dateLabel: string;
  location: string;
  mood: string;
  frameColor: FrameColor;
  imageData: string;
  sticker: string;
  createdBy: string;
  createdAt?: unknown;
}
