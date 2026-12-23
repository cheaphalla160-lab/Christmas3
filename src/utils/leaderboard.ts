import type { Difficulty, GameMode } from '../data/vocab';

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  accuracy: number;
  timeSeconds: number;
  maxCombo: number;
  difficulty: Difficulty;
  mode: GameMode;
  createdAt: string;
}

const STORAGE_KEY = 'christmas_word_catch_leaderboard_v1';
const LAST_PLAYER_KEY = 'christmas_word_catch_last_player_v1';
const MAX_ENTRIES = 50;

export function loadLeaderboard(): LeaderboardEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortLeaderboard(
      parsed.filter(
        (e): e is LeaderboardEntry =>
          Boolean(e) &&
          typeof e.id === 'string' &&
          typeof e.name === 'string' &&
          typeof e.score === 'number' &&
          typeof e.timeSeconds === 'number'
      )
    );
  } catch {
    return [];
  }
}

export function sortLeaderboard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.timeSeconds !== b.timeSeconds) return a.timeSeconds - b.timeSeconds;
    return b.accuracy - a.accuracy;
  });
}

export function addLeaderboardEntry(
  entry: Omit<LeaderboardEntry, 'id' | 'createdAt'>
): { entries: LeaderboardEntry[]; saved: LeaderboardEntry; rank: number } {
  const cleanName = entry.name.trim().slice(0, 24) || 'Student';
  const saved: LeaderboardEntry = {
    ...entry,
    name: cleanName,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };

  const current = loadLeaderboard();
  const next = sortLeaderboard([...current, saved]).slice(0, MAX_ENTRIES);

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.localStorage.setItem(LAST_PLAYER_KEY, cleanName);
  } catch {
    // Ignore storage quota errors
  }

  const rank = next.findIndex((item) => item.id === saved.id) + 1;
  return { entries: next, saved, rank };
}

export function deleteLeaderboardEntry(id: string): LeaderboardEntry[] {
  const next = loadLeaderboard().filter((entry) => entry.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function clearLeaderboard(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function loadLastPlayerName(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(LAST_PLAYER_KEY) ?? '';
  } catch {
    return '';
  }
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
