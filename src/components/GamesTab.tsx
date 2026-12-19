import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  RotateCcw,
  Heart,
  Trophy,
  Crown,
  Flame,
  Grid3X3,
  CircleDot,
  MessageCircleHeart,
  Share2,
} from 'lucide-react';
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

type ScoreFilter = 'all' | 'tictactoe' | 'connect4';

interface CompetitiveStats {
  mine: number;
  theirs: number;
  draws: number;
  total: number;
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
  const [scoreFilter, setScoreFilter] = useState<ScoreFilter>('all');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [shareCard, setShareCard] = useState<StoryCardResult | null>(null);

  const latestOfType = games.find((g) => g.gameType === selectedType) || null;
  const myFirst = myName.trim().split(/\s+/)[0] || 'You';
  const partnerFirst = partnerName.trim().split(/\s+/)[0] || 'Partner';
  const boardOppName = hasPartner ? partnerFirst : 'Cupid Bot';

  const scoreboard = useMemo(() => {
    const completed = games.filter((g) => {
      if (g.status !== 'completed') return false;
      return hasPartner ? g.mode !== 'cupid' : g.mode === 'cupid';
    });

    const ttt: CompetitiveStats = { mine: 0, theirs: 0, draws: 0, total: 0 };
    const c4: CompetitiveStats = { mine: 0, theirs: 0, draws: 0, total: 0 };
    let wyrMatches = 0;
    let wyrTotal = 0;

    for (const g of completed) {
      if (g.gameType === 'wyr') {
        wyrTotal += 1;
        if (g.winner === 'match') wyrMatches += 1;
        continue;
      }
      const target = g.gameType === 'tictactoe' ? ttt : c4;
      target.total += 1;
      if (g.winner === 'draw') target.draws += 1;
      else if (g.winner === currentUid) target.mine += 1;
      else if (g.winner) target.theirs += 1;
    }

    const allCompetitive: CompetitiveStats = {
      mine: ttt.mine + c4.mine,
      theirs: ttt.theirs + c4.theirs,
      draws: ttt.draws + c4.draws,
      total: ttt.total + c4.total,
    };

    // Active consecutive win streak across competitive rounds (newest first)
    const competitive = completed.filter((g) => g.gameType !== 'wyr');
    let streakHolder: 'me' | 'them' | null = null;
    let streakCount = 0;
    for (const g of competitive) {
      if (g.winner === 'draw' || !g.winner) break;
      const side: 'me' | 'them' = g.winner === currentUid ? 'me' : 'them';
      if (!streakHolder) {
        streakHolder = side;
        streakCount = 1;
      } else if (streakHolder === side) {
        streakCount += 1;
      } else {
        break;
      }
    }

    const wyrSyncPct = wyrTotal > 0 ? Math.round((wyrMatches / wyrTotal) * 100) : 0;

    return {
      tictactoe: ttt,
      connect4: c4,
      allCompetitive,
      wyr: { matches: wyrMatches, total: wyrTotal, syncPct: wyrSyncPct },
      streak: { holder: streakHolder, count: streakCount },
      recentCompleted: completed.slice(0, 5),
      totalCompleted: completed.length,
    };
  }, [games, hasPartner, currentUid]);

  const activeBoardStats: CompetitiveStats =
    scoreFilter === 'tictactoe'
      ? scoreboard.tictactoe
      : scoreFilter === 'connect4'
        ? scoreboard.connect4
        : scoreboard.allCompetitive;

  const decidedWins = activeBoardStats.mine + activeBoardStats.theirs;
  const myBarPct = decidedWins > 0 ? Math.round((activeBoardStats.mine / decidedWins) * 100) : 50;
  const leading: 'me' | 'them' | 'tie' =
    activeBoardStats.mine > activeBoardStats.theirs
      ? 'me'
      : activeBoardStats.theirs > activeBoardStats.mine
        ? 'them'
        : 'tie';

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
            <div className="flex flex-wrap items-center justify-between gap-2">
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
              {latestOfType.gameType === 'wyr'
                ? scoreboard.wyr.total > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F3EEFF] px-2.5 py-1 text-[10px] font-bold text-[#7D64C4]">
                      <Heart className="h-2.5 w-2.5 fill-current" />
                      {scoreboard.wyr.syncPct}% Sync ({scoreboard.wyr.matches}/{scoreboard.wyr.total})
                    </span>
                  )
                : (() => {
                    const stats =
                      latestOfType.gameType === 'tictactoe'
                        ? scoreboard.tictactoe
                        : scoreboard.connect4;
                    if (stats.total === 0) return null;
                    return (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FCEEF2] px-2.5 py-1 text-[10px] font-bold text-[#C94D6E]">
                        <Trophy className="h-2.5 w-2.5" />
                        {myFirst} {stats.mine} · {boardOppName} {stats.theirs}
                      </span>
                    );
                  })()}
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

      {/* Live Scoreboard */}
      <div className="closer-card rounded-[30px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFF0F4] text-[#C94D6E]">
              <Trophy className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-serif-display text-lg font-semibold leading-tight text-[#34222E]">
                {hasPartner ? 'Our Scoreboard' : 'Scoreboard vs Cupid Bot'}
              </h3>
              <p className="text-[10px] font-medium text-[#8C6D7E]">
                {scoreboard.totalCompleted > 0
                  ? `${scoreboard.totalCompleted} finished round${scoreboard.totalCompleted === 1 ? '' : 's'}`
                  : 'Tracks Love Grid, Four Hearts & Would You'}
              </p>
            </div>
          </div>

          <div className="flex rounded-full bg-[#FCEEF2] p-0.5 text-[10px] font-bold">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'tictactoe', label: 'Love Grid' },
                { id: 'connect4', label: 'Four Hearts' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setScoreFilter(f.id)}
                className={`rounded-full px-2.5 py-1 transition ${
                  scoreFilter === f.id ? 'bg-white text-[#C94D6E] shadow-xs' : 'text-[#8C6D7E]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {scoreboard.totalCompleted === 0 ? (
          <div className="closer-soft-grad mt-4 rounded-3xl p-4 text-center">
            <p className="text-xs font-semibold text-[#583D4D]">
              Finish your first round to start keeping score!
            </p>
            <p className="mt-0.5 text-[11px] text-[#7C6372]">
              Wins, ties, streaks &amp; Soulmate Sync % update live.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-3.5">
            {/* Head-to-Head Hero Row */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
              <div className="relative rounded-3xl bg-[#FFF0F4] p-3 text-center">
                {leading === 'me' && (
                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 inline-flex items-center gap-0.5 rounded-full bg-[#E56B8A] px-2 py-0.5 text-[9px] font-bold text-white shadow-xs">
                    <Crown className="h-2.5 w-2.5" /> Lead
                  </span>
                )}
                <p className="truncate text-[11px] font-bold text-[#C94D6E]">{myFirst} ❤️</p>
                <p className="mt-0.5 font-serif-display text-3xl font-bold leading-none text-[#34222E]">
                  {activeBoardStats.mine}
                </p>
                <p className="mt-1 text-[10px] font-medium text-[#8C6D7E]">
                  {activeBoardStats.mine === 1 ? 'win' : 'wins'}
                </p>
              </div>

              <div className="px-1 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#9B7A8B]">
                  Ties
                </p>
                <p className="font-serif-display text-lg font-bold text-[#583D4D]">
                  {activeBoardStats.draws}
                </p>
                <p className="text-[9px] text-[#9B7A8B]">
                  {activeBoardStats.total} {activeBoardStats.total === 1 ? 'rd' : 'rds'}
                </p>
              </div>

              <div className="relative rounded-3xl bg-[#F4F0FF] p-3 text-center">
                {leading === 'them' && (
                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 inline-flex items-center gap-0.5 rounded-full bg-[#9B89D9] px-2 py-0.5 text-[9px] font-bold text-white shadow-xs">
                    <Crown className="h-2.5 w-2.5" /> Lead
                  </span>
                )}
                <p className="truncate text-[11px] font-bold text-[#7D64C4]">{boardOppName} ✨</p>
                <p className="mt-0.5 font-serif-display text-3xl font-bold leading-none text-[#34222E]">
                  {activeBoardStats.theirs}
                </p>
                <p className="mt-1 text-[10px] font-medium text-[#8C6D7E]">
                  {activeBoardStats.theirs === 1 ? 'win' : 'wins'}
                </p>
              </div>
            </div>

            {/* Tug-of-War Win Share Bar */}
            <div>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#F4F0FF]">
                <div
                  className="closer-gradient h-full transition-all duration-500"
                  style={{ width: `${myBarPct}%` }}
                />
                <div
                  className="h-full bg-[#9B89D9] transition-all duration-500"
                  style={{ width: `${100 - myBarPct}%` }}
                />
              </div>
              {decidedWins > 0 && (
                <div className="mt-1 flex justify-between text-[9px] font-bold text-[#9B7A8B]">
                  <span>{myBarPct}%</span>
                  <span>{100 - myBarPct}%</span>
                </div>
              )}
            </div>

            {/* Win Streak Pill */}
            {scoreboard.streak.count >= 2 && scoreboard.streak.holder && (
              <div className="flex justify-center">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF4EC] px-3 py-1 text-[11px] font-bold text-[#C86649]">
                  <Flame className="h-3.5 w-3.5" />
                  {scoreboard.streak.holder === 'me' ? myFirst : boardOppName} is on a{' '}
                  {scoreboard.streak.count}-win streak!
                </span>
              </div>
            )}

            {/* Per-Game Breakdown */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-[#FFF9FA] p-2.5 text-center">
                <p className="text-[10px] font-bold text-[#7C6372]">Love Grid</p>
                <p className="mt-0.5 text-xs font-extrabold text-[#34222E]">
                  {scoreboard.tictactoe.total > 0
                    ? `${scoreboard.tictactoe.mine} – ${scoreboard.tictactoe.theirs}`
                    : '—'}
                </p>
                <p className="text-[9px] text-[#9B7A8B]">
                  {scoreboard.tictactoe.draws > 0
                    ? `${scoreboard.tictactoe.draws} tie${scoreboard.tictactoe.draws === 1 ? '' : 's'}`
                    : `${scoreboard.tictactoe.total} played`}
                </p>
              </div>
              <div className="rounded-2xl bg-[#FFF9FA] p-2.5 text-center">
                <p className="text-[10px] font-bold text-[#7C6372]">Four Hearts</p>
                <p className="mt-0.5 text-xs font-extrabold text-[#34222E]">
                  {scoreboard.connect4.total > 0
                    ? `${scoreboard.connect4.mine} – ${scoreboard.connect4.theirs}`
                    : '—'}
                </p>
                <p className="text-[9px] text-[#9B7A8B]">
                  {scoreboard.connect4.draws > 0
                    ? `${scoreboard.connect4.draws} tie${scoreboard.connect4.draws === 1 ? '' : 's'}`
                    : `${scoreboard.connect4.total} played`}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F4F0FF] p-2.5 text-center">
                <p className="text-[10px] font-bold text-[#7D64C4]">Would You</p>
                <p className="mt-0.5 text-xs font-extrabold text-[#34222E]">
                  {scoreboard.wyr.total > 0 ? `${scoreboard.wyr.syncPct}%` : '—'}
                </p>
                <p className="text-[9px] text-[#7A63C2]">
                  {scoreboard.wyr.total > 0
                    ? `${scoreboard.wyr.matches}/${scoreboard.wyr.total} matched`
                    : '0 played'}
                </p>
              </div>
            </div>

            {/* Recent Rounds */}
            {scoreboard.recentCompleted.length > 0 && (
              <div className="border-t border-[#F7E5EA] pt-3">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#9B7A8B]">
                  Recent Rounds
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {scoreboard.recentCompleted.map((g) => {
                    const label =
                      g.gameType === 'tictactoe'
                        ? 'Love Grid'
                        : g.gameType === 'connect4'
                          ? 'Four Hearts'
                          : 'Would You';
                    const outcome =
                      g.gameType === 'wyr'
                        ? g.winner === 'match'
                          ? 'Match 💕'
                          : 'Different'
                        : g.winner === 'draw'
                          ? 'Tie'
                          : g.winner === currentUid
                            ? `${myFirst} won`
                            : `${boardOppName} won`;
                    const pillClass =
                      g.winner === currentUid || g.winner === 'match'
                        ? 'bg-[#FFF0F4] text-[#C94D6E]'
                        : g.winner === 'draw' || g.gameType === 'wyr'
                          ? 'bg-[#FFF9FA] text-[#7C6372]'
                          : 'bg-[#F4F0FF] text-[#7D64C4]';
                    return (
                      <span
                        key={g.id}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${pillClass}`}
                      >
                        <span className="opacity-75">{label}:</span> {outcome}
                      </span>
                    );
                  })}
                </div>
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
