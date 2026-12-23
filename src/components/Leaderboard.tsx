import { useMemo, useState } from 'react';
import { Play, Trash2, Trophy } from 'lucide-react';
import { DIFFICULTIES } from '../data/vocab';
import { formatDuration, type LeaderboardEntry } from '../utils/leaderboard';

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  highlightId: string | null;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onStartGame: () => void;
}

type ModeFilter = 'all' | 'catch_all' | 'listen_catch';

export function Leaderboard({
  entries,
  highlightId,
  onDeleteEntry,
  onClearAll,
  onStartGame,
}: LeaderboardProps) {
  const [filter, setFilter] = useState<ModeFilter>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    if (filter === 'all') return entries;
    return entries.filter((e) => e.mode === filter);
  }, [entries, filter]);

  const bestScore = filtered.length > 0 ? filtered[0].score : 0;
  const avgAccuracy =
    filtered.length > 0
      ? Math.round(filtered.reduce((s, e) => s + e.accuracy, 0) / filtered.length)
      : 0;

  return (
    <section className="w-full py-2">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#17302A]">
            Class Leaderboard
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[#48655E]">
            Saved scores for this classroom browser. Ranked by highest score, then fastest time.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {entries.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#FDF2F2] text-[#C83232] text-sm font-semibold border border-[#E6D4D4] transition-colors cursor-pointer whitespace-nowrap"
            >
              Clear Scores
            </button>
          )}
          {confirmClear && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#C83232] whitespace-nowrap">
                Remove all?
              </span>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#C83232] hover:bg-[#A82525] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3 py-1.5 rounded-lg bg-[#EDF3F7] text-[#17302A] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={onStartGame}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C83232] hover:bg-[#A82525] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            Play Round
          </button>
        </div>
      </div>

      {/* Filter segmented bar + clean unboxed summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#E7EFF5]">
          {(
            [
              ['all', 'All Modes'],
              ['catch_all', 'Catch All 18'],
              ['listen_catch', 'Listen & Catch'],
            ] as [ModeFilter, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                filter === id
                  ? 'bg-white text-[#17302A] shadow-sm'
                  : 'text-[#56716B] hover:text-[#17302A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {filtered.length > 0 && (
          <div className="flex items-center gap-4 text-sm text-[#48655E]">
            <span>
              Players:{' '}
              <strong className="font-mono text-[#17302A] tabular-nums">
                {filtered.length}
              </strong>
            </span>
            <span aria-hidden="true" className="text-[#C3D3DE]">·</span>
            <span>
              High Score:{' '}
              <strong className="font-mono text-[#C83232] tabular-nums">
                {bestScore.toLocaleString()}
              </strong>
            </span>
            <span aria-hidden="true" className="text-[#C3D3DE]">·</span>
            <span>
              Avg Accuracy:{' '}
              <strong className="font-mono text-[#1E6B4B] tabular-nums">
                {avgAccuracy}%
              </strong>
            </span>
          </div>
        )}
      </div>

      {/* Leaderboard table or welcoming empty state */}
      <div className="rounded-3xl bg-white border border-[#DCE6EE] shadow-[0_12px_32px_-20px_rgba(23,48,42,0.18)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-16 flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#FFF6E4] text-[#D9941E] flex items-center justify-center mb-4">
              <Trophy className="w-7 h-7" />
            </div>
            <h2 className="font-display text-xl font-bold text-[#17302A]">
              No scores yet
            </h2>
            <p className="mt-1 text-sm text-[#56716B] max-w-sm">
              Finish catching all 18 Christmas items onto your plate and save your name to appear first on the board!
            </p>
            <button
              type="button"
              onClick={onStartGame}
              className="mt-5 inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#C83232] hover:bg-[#A82525] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Start First Game
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5EEF4] text-xs font-semibold text-[#56716B] bg-[#F8FBFD]">
                  <th className="py-3.5 pl-5 pr-3 w-16">Rank</th>
                  <th className="py-3.5 px-3">Student</th>
                  <th className="py-3.5 px-3">Mode</th>
                  <th className="py-3.5 px-3">Speed</th>
                  <th className="py-3.5 px-3 text-right">Score</th>
                  <th className="py-3.5 px-3 text-right">Accuracy</th>
                  <th className="py-3.5 px-3 text-right">Time</th>
                  <th className="py-3.5 px-3 text-right">Combo</th>
                  <th className="py-3.5 pl-3 pr-5 w-12 text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F7] text-sm">
                {filtered.map((entry, idx) => {
                  const rank = idx + 1;
                  const isHighlighted = entry.id === highlightId;
                  return (
                    <tr
                      key={entry.id}
                      className={`transition-colors ${
                        isHighlighted
                          ? 'bg-[#FFF9EC]'
                          : 'hover:bg-[#F7FAFC]'
                      }`}
                    >
                      <td className="py-3.5 pl-5 pr-3 font-mono font-semibold tabular-nums">
                        <span
                          className={
                            rank === 1
                              ? 'text-[#C98A16]'
                              : rank === 2
                              ? 'text-[#5A6E7A]'
                              : rank === 3
                              ? 'text-[#9F6338]'
                              : 'text-[#6D847E]'
                          }
                        >
                          #{rank}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-[#17302A]">
                        {entry.name}
                      </td>
                      <td className="py-3.5 px-3 text-[#48655E] whitespace-nowrap">
                        {entry.mode === 'listen_catch' ? 'Listen & Catch' : 'Catch All 18'}
                      </td>
                      <td className="py-3.5 px-3 text-[#48655E] whitespace-nowrap">
                        {DIFFICULTIES[entry.difficulty]?.label ?? entry.difficulty}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-semibold text-[#C83232] tabular-nums">
                        {entry.score.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-[#1E6B4B] tabular-nums">
                        {entry.accuracy}%
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-[#17302A] tabular-nums">
                        {formatDuration(entry.timeSeconds)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-[#56716B] tabular-nums">
                        {entry.maxCombo}x
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          aria-label={`Remove ${entry.name}`}
                          title={`Remove ${entry.name}`}
                          className="p-1.5 rounded-lg text-[#8BA0AD] hover:text-[#C83232] hover:bg-[#FDF2F2] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
