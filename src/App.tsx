import { useCallback, useEffect, useState } from 'react';
import { GameArena } from './components/GameArena';
import { Header, type AppTab } from './components/Header';
import { Leaderboard } from './components/Leaderboard';
import { WordBank } from './components/WordBank';
import { audioEngine } from './utils/audio';
import {
  clearLeaderboard,
  deleteLeaderboardEntry,
  loadLeaderboard,
  type LeaderboardEntry,
} from './utils/leaderboard';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('play');
  const [bgmEnabled, setBgmEnabled] = useState(true);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [entries, setEntries] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [restartSignal, setRestartSignal] = useState(0);

  useEffect(() => {
    audioEngine.setBgmEnabled(bgmEnabled);
  }, [bgmEnabled]);

  useEffect(() => {
    audioEngine.setSfxEnabled(sfxEnabled);
  }, [sfxEnabled]);

  const handleToggleBgm = useCallback(() => {
    audioEngine.unlock();
    setBgmEnabled((prev) => !prev);
  }, []);

  const handleToggleSfx = useCallback(() => {
    audioEngine.unlock();
    setSfxEnabled((prev) => !prev);
  }, []);

  const handleStartFromHeader = useCallback(() => {
    setActiveTab('play');
    setRestartSignal((n) => n + 1);
  }, []);

  const handleScoreSaved = useCallback((nextEntries: LeaderboardEntry[], savedId: string) => {
    setEntries(nextEntries);
    setHighlightId(savedId);
  }, []);

  const handleDeleteEntry = useCallback((id: string) => {
    const next = deleteLeaderboardEntry(id);
    setEntries(next);
    setHighlightId((curr) => (curr === id ? null : curr));
  }, []);

  const handleClearAll = useCallback(() => {
    clearLeaderboard();
    setEntries([]);
    setHighlightId(null);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8FB] text-[#17302A]">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onPrimaryAction={handleStartFromHeader}
        primaryLabel={activeTab === 'play' ? 'New Round' : 'Start Game'}
      />

      <main className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-6 py-5 sm:py-7">
        {activeTab === 'play' && (
          <GameArena
            bgmEnabled={bgmEnabled}
            sfxEnabled={sfxEnabled}
            onToggleBgm={handleToggleBgm}
            onToggleSfx={handleToggleSfx}
            onScoreSaved={handleScoreSaved}
            onOpenLeaderboard={() => setActiveTab('leaderboard')}
            onOpenWordBank={() => setActiveTab('words')}
            restartSignal={restartSignal}
          />
        )}

        {activeTab === 'words' && <WordBank onStartGame={handleStartFromHeader} />}

        {activeTab === 'leaderboard' && (
          <Leaderboard
            entries={entries}
            highlightId={highlightId}
            onDeleteEntry={handleDeleteEntry}
            onClearAll={handleClearAll}
            onStartGame={handleStartFromHeader}
          />
        )}
      </main>

      <footer className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B828D] border-t border-[#E3ECF2]">
        <span>Christmas Catch · 6 Fixed Holiday Words · 18-Piece Plate Challenge</span>
        <span>Scores save automatically in this browser</span>
      </footer>
    </div>
  );
}
