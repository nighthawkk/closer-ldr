import React, { useState } from 'react';
import { Sparkles, RotateCcw, Heart, Trophy, Grid3X3, CircleDot, MessageCircleHeart, Share2 } from 'lucide-react';
import type { CoupleGame, GameType } from '../types';
import { WYR_PROMPTS } from '../data/prompts';
import { generateWyrStoryCard, type StoryCardResult } from '../lib/storyCard';
import { ShareStoryModal } from './ShareStoryModal';

interface GamesTabProps {
  currentUid: string;
  myName: string;
  partnerName: string;
  spaceName: string;
  hasPartner: boolean;
  games: CoupleGame[];
  onStartGame: (type: GameType, promptIndex?: number) => Promise<void>;
  onPlayMove: (gameId: string, payload: { index?: number; col?: number; choice?: 'A' | 'B' }) => Promise<void>;
}

export const GamesTab: React.FC<GamesTabProps> = ({
  currentUid,
  myName,
  partnerName,
  spaceName,
  hasPartner,
  games,
  onStartGame,
  onPlayMove,
}) => {
  const [selectedType, setSelectedType] = useState<GameType>('tictactoe');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [shareCard, setShareCard] = useState<StoryCardResult | null>(null);

  const latestOfType = games.find((g) => g.gameType === selectedType) || null;

  const handleStart = async (type: GameType) => {
    setError('');
    setBusy(true);
    try {
      const nextIdx =
        type === 'wyr' ? Math.floor(Math.random() * WYR_PROMPTS.length) : undefined;
      await onStartGame(type, nextIdx);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start game.');
    } finally {
      setBusy(false);
    }
  };

  const handleMove = async (gameId: string, payload: { index?: number; col?: number; choice?: 'A' | 'B' }) => {
    setError('');
    setBusy(true);
    try {
      await onPlayMove(gameId, payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Move could not be played.');
    } finally {
      setBusy(false);
    }
  };

  const isMyTurn = latestOfType && latestOfType.status === 'active' && latestOfType.turn === currentUid;
  const oppLabel = latestOfType?.mode === 'cupid' ? 'Cupid Bot' : partnerName.split(' ')[0];

  const winnerBanner = (game: CoupleGame) => {
    if (game.status !== 'completed') return null;
    if (game.gameType === 'wyr') {
      return game.winner === 'match'
        ? 'You two matched! Soulmates energy 💕'
        : 'Opposites attract! Cute debate unlocked ✨';
    }
    if (game.winner === 'draw') return "It's a tie — double kisses! 💞";
    if (game.winner === currentUid) return 'You won this round! 🎉';
    return `${game.mode === 'cupid' ? 'Cupid Bot' : oppLabel} won this round!`;
  };

  const renderTtt = (game: CoupleGame) => {
    const board = game.boardState?.length === 9 ? game.boardState : Array(9).fill('');
    return (
      <div className="mx-auto grid max-w-[280px] grid-cols-3 gap-2.5">
        {board.map((cell, i) => (
          <button
            key={i}
            disabled={busy || game.status !== 'active' || !isMyTurn || cell !== ''}
            onClick={() => handleMove(game.id, { index: i })}
            className={`flex aspect-square items-center justify-center rounded-3xl text-3xl font-bold shadow-sm transition active:scale-95 ${
              cell === 'X'
                ? 'bg-[#FFE6ED] text-[#E56B8A]'
                : cell === 'O'
                  ? 'bg-[#EFEAFF] text-[#8E77D6]'
                  : 'bg-[#FFF9FA] hover:bg-[#FFF0F4] border border-[#F2D6DE]'
            }`}
          >
            {cell === 'X' ? '❤️' : cell === 'O' ? '✨' : ''}
          </button>
        ))}
      </div>
    );
  };

  const renderConnect4 = (game: CoupleGame) => {
    const board = game.boardState?.length === 42 ? game.boardState : Array(42).fill('');
    return (
      <div className="rounded-3xl bg-[#FBEAF0] p-3">
        <div className="mb-2 grid grid-cols-7 gap-1.5">
          {[0, 1, 2, 3, 4, 5, 6].map((col) => (
            <button
              key={col}
              disabled={busy || game.status !== 'active' || !isMyTurn || board[col] !== ''}
              onClick={() => handleMove(game.id, { col })}
              className="rounded-full bg-white py-1 text-[10px] font-bold text-[#C94D6E] shadow-sm transition hover:bg-[#FFF4F6] disabled:opacity-40"
            >
              ↓
            </button>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {board.map((cell, i) => (
            <div
              key={i}
              className={`aspect-square rounded-full border transition ${
                cell === 'X'
                  ? 'closer-gradient border-[#C94D6E] shadow-inner'
                  : cell === 'O'
                    ? 'closer-lavender-grad border-[#7A63C2] shadow-inner'
                    : 'bg-[#FFFDFC] border-[#F0D5DF]'
              }`}
            />
          ))}
        </div>
      </div>
    );
  };

  const renderWyr = (game: CoupleGame) => {
    const idx = (game.promptIndex || 0) % WYR_PROMPTS.length;
    const prompt = WYR_PROMPTS[idx];
    const myChoice = game.answers?.[currentUid];
    const oppId = game.player1Id === currentUid ? game.player2Id : game.player1Id;
    const oppChoice = game.answers?.[oppId];
    const reveal = Boolean(myChoice && oppChoice);

    return (
      <div className="space-y-3">
        <div className="text-center">
          <span className="inline-block rounded-full bg-[#F3EEFF] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#7C65C4]">
            {prompt.category}
          </span>
          <h4 className="mt-2 font-serif-display text-lg font-semibold text-[#34222E]">
            Would You Rather…
          </h4>
        </div>
        {(['A', 'B'] as const).map((opt) => {
          const text = opt === 'A' ? prompt.optionA : prompt.optionB;
          const mine = myChoice === opt;
          const theirs = reveal && oppChoice === opt;
          return (
            <button
              key={opt}
              disabled={busy || Boolean(myChoice) || game.status === 'completed'}
              onClick={() => handleMove(game.id, { choice: opt })}
              className={`w-full rounded-3xl border p-4 text-left transition active:scale-[0.98] ${
                mine && theirs
                  ? 'border-[#E56B8A] bg-[#FFF0F4]'
                  : mine
                    ? 'border-[#E56B8A] bg-[#FFF5F8]'
                    : theirs
                      ? 'border-[#9B89D9] bg-[#F4F0FF]'
                      : 'border-[#F2D6DE] bg-white hover:bg-[#FFF9FA]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-[#34222E]">{text}</p>
                <span className="shrink-0 rounded-full bg-[#FCEEF2] px-2 py-0.5 text-[10px] font-bold text-[#C94D6E]">
                  {opt}
                </span>
              </div>
              {(mine || theirs) && (
                <div className="mt-2 flex gap-1.5 text-[10px] font-bold">
                  {mine && (
                    <span className="rounded-full bg-[#E56B8A] px-2 py-0.5 text-white">You</span>
                  )}
                  {theirs && (
                    <span className="rounded-full bg-[#9B89D9] px-2 py-0.5 text-white">
                      {oppLabel}
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
        {myChoice && !reveal && (
          <p className="text-center text-xs text-[#7C6372]">
            Secret choice locked! Waiting for {oppLabel} to pick…
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="animate-fade-in space-y-4 pb-6">
      {/* Game switcher */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { id: 'tictactoe' as const, label: 'Love Grid', sub: 'Tic-Tac-Toe', icon: Grid3X3 },
          { id: 'connect4' as const, label: 'Four Hearts', sub: 'Connect 4', icon: CircleDot },
          { id: 'wyr' as const, label: 'Would You', sub: '22 Prompts', icon: MessageCircleHeart },
        ].map((g) => {
          const Icon = g.icon;
          const active = selectedType === g.id;
          return (
            <button
              key={g.id}
              onClick={() => {
                setSelectedType(g.id);
                setError('');
              }}
              className={`rounded-3xl p-3 text-center transition active:scale-95 ${
                active ? 'closer-gradient text-white shadow-md' : 'closer-card text-[#583D4D]'
              }`}
            >
              <Icon className="mx-auto h-5 w-5" />
              <p className="mt-1.5 text-xs font-bold">{g.label}</p>
              <p className={`text-[10px] ${active ? 'text-white/85' : 'text-[#8B6F7E]'}`}>{g.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Mode info badge */}
      <div className="flex items-center justify-between px-1">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold text-[#7C6372] shadow-sm">
          <Heart className="h-3 w-3 fill-[#E56B8A] text-[#E56B8A]" />
          {hasPartner ? `Playing live with ${partnerName.split(' ')[0]}` : 'Cupid Bot ready until partner joins'}
        </span>
        <button
          onClick={() => handleStart(selectedType)}
          disabled={busy}
          className="inline-flex items-center gap-1 rounded-full bg-[#FCEEF2] px-3 py-1 text-[11px] font-bold text-[#C94D6E] transition hover:bg-[#F7DCE4] disabled:opacity-60"
        >
          <RotateCcw className="h-3 w-3" /> New Round
        </button>
      </div>

      {error && (
        <div className="rounded-2xl bg-[#FFE9ED] px-4 py-2.5 text-xs font-medium text-[#B23656]">
          {error}
        </div>
      )}

      {/* Active game stage */}
      <div className="closer-card rounded-[30px] p-5">
        {!latestOfType ? (
          <div className="py-8 text-center">
            <span className="closer-soft-grad mx-auto flex h-16 w-16 items-center justify-center rounded-3xl text-3xl shadow-inner">
              {selectedType === 'tictactoe' ? '❤️' : selectedType === 'connect4' ? '💜' : '💭'}
            </span>
            <h3 className="mt-4 font-serif-display text-xl font-semibold text-[#34222E]">
              {selectedType === 'tictactoe'
                ? 'Love Grid'
                : selectedType === 'connect4'
                  ? 'Four Hearts'
                  : 'Would You Rather'}
            </h3>
            <p className="mx-auto mt-1 max-w-xs text-xs text-[#7C6372]">
              {selectedType === 'wyr'
                ? 'Both answers stay hidden until you both pick — then reveal together!'
                : hasPartner
                  ? 'Moves sync instantly on both phones.'
                  : 'Start a cozy warm-up round against Cupid Bot right now.'}
            </p>
            <button
              onClick={() => handleStart(selectedType)}
              disabled={busy}
              className="closer-gradient mt-5 inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-bold text-white shadow-md transition active:scale-95"
            >
              <Sparkles className="h-4 w-4" /> Start Game
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {latestOfType.status === 'completed' ? (
                  <Trophy className="h-4 w-4 text-[#E56B8A]" />
                ) : (
                  <span className={`h-2.5 w-2.5 rounded-full ${isMyTurn ? 'bg-[#E56B8A] animate-pulse' : 'bg-[#B7A4EC]'}`} />
                )}
                <p className="text-xs font-bold text-[#34222E]">
                  {latestOfType.status === 'completed'
                    ? winnerBanner(latestOfType)
                    : latestOfType.gameType === 'wyr'
                      ? 'Pick your secret answer'
                      : isMyTurn
                        ? 'Your turn (❤️)'
                        : `Waiting for ${oppLabel} (✨)`}
                </p>
              </div>
            </div>

            {latestOfType.gameType === 'tictactoe' && renderTtt(latestOfType)}
            {latestOfType.gameType === 'connect4' && renderConnect4(latestOfType)}
            {latestOfType.gameType === 'wyr' && renderWyr(latestOfType)}

            {latestOfType.status === 'completed' && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                {latestOfType.gameType === 'wyr' && (
                  <button
                    type="button"
                    onClick={async () => {
                      const idx = (latestOfType.promptIndex || 0) % WYR_PROMPTS.length;
                      const prompt = WYR_PROMPTS[idx];
                      const oppId =
                        latestOfType.player1Id === currentUid
                          ? latestOfType.player2Id
                          : latestOfType.player1Id;
                      const myC = (latestOfType.answers?.[currentUid] === 'B' ? 'B' : 'A') as 'A' | 'B';
                      const oppC = (latestOfType.answers?.[oppId] === 'B' ? 'B' : 'A') as 'A' | 'B';
                      const card = await generateWyrStoryCard({
                        category: prompt.category,
                        optionA: prompt.optionA,
                        optionB: prompt.optionB,
                        myName,
                        oppName: oppLabel,
                        myChoice: myC,
                        oppChoice: oppC,
                        matched: latestOfType.winner === 'match',
                        spaceName,
                      });
                      setShareCard(card);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F0FF] px-4 py-2.5 text-xs font-bold text-[#6D56B3] shadow-sm transition active:scale-95"
                  >
                    <Share2 className="h-3.5 w-3.5" /> Share Result
                  </button>
                )}
                <button
                  onClick={() => handleStart(selectedType)}
                  disabled={busy}
                  className="closer-gradient inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-95"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Play Again
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <ShareStoryModal
        card={shareCard}
        title="Share Match Story"
        onClose={() => setShareCard(null)}
      />
    </div>
  );
};
