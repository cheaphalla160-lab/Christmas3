import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Music,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  createEmptyCounts,
  DIFFICULTIES,
  TARGET_PER_ITEM,
  TOTAL_TARGET,
  VOCAB_ITEMS,
  VOCAB_MAP,
  type Difficulty,
  type GameMode,
  type VocabId,
} from '../data/vocab';
import { audioEngine } from '../utils/audio';
import {
  addLeaderboardEntry,
  formatDuration,
  loadLastPlayerName,
  type LeaderboardEntry,
} from '../utils/leaderboard';
import { ChristmasPlate } from './ChristmasPlate';
import { SnowBackground } from './SnowBackground';
import { VocabSticker } from './VocabSticker';

type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'ROUND_SUMMARY';

interface FallingEntity {
  uid: number;
  vocabId: VocabId;
  xPct: number; // 8..92 horizontal percentage
  yPx: number;
  speedPx: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  scale: number;
  caught?: boolean;
}

interface FlyingEntity {
  uid: number;
  vocabId: VocabId;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
}

interface FloatingToast {
  id: number;
  xPct: number;
  yPx: number;
  text: string;
  tone: 'good' | 'complete' | 'warn';
}

interface DragState {
  uid: number;
  vocabId: VocabId;
  pointerX: number; // relative to arenaWrapperRef
  pointerY: number; // relative to arenaWrapperRef
  isOverPlate: boolean;
  hoverSlotId: VocabId | null;
  startedY: number;
}

interface GameArenaProps {
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  onToggleBgm: () => void;
  onToggleSfx: () => void;
  onScoreSaved: (entries: LeaderboardEntry[], savedId: string) => void;
  onOpenLeaderboard: () => void;
  onOpenWordBank: () => void;
  restartSignal: number;
}

export function GameArena({
  bgmEnabled,
  sfxEnabled,
  onToggleBgm,
  onToggleSfx,
  onScoreSaved,
  onOpenLeaderboard,
  onOpenWordBank,
  restartSignal,
}: GameArenaProps) {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>('catch_all');
  const [difficulty, setDifficulty] = useState<Difficulty>('relaxed');
  const [showWords, setShowWords] = useState(true);

  const [counts, setCounts] = useState<Record<VocabId, number>>(createEmptyCounts);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [goodClicks, setGoodClicks] = useState(0);
  const [wrongClicks, setWrongClicks] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  const [listenTargetId, setListenTargetId] = useState<VocabId | null>(null);
  const [revealListenWord, setRevealListenWord] = useState(false);

  const [fallingItems, setFallingItems] = useState<FallingEntity[]>([]);
  const [flyingItems, setFlyingItems] = useState<FlyingEntity[]>([]);
  const [toasts, setToasts] = useState<FloatingToast[]>([]);
  const [recentlyAddedKey, setRecentlyAddedKey] = useState<string | null>(null);
  const [shakePlate, setShakePlate] = useState(false);
  const [dragView, setDragView] = useState<DragState | null>(null);

  const [playerName, setPlayerName] = useState<string>(() => loadLastPlayerName());
  const [savedRank, setSavedRank] = useState<number | null>(null);
  const [savedEntryId, setSavedEntryId] = useState<string | null>(null);
  const [nameError, setNameError] = useState('');

  const skyRef = useRef<HTMLDivElement | null>(null);
  const arenaWrapperRef = useRef<HTMLDivElement | null>(null);
  const plateRef = useRef<HTMLDivElement | null>(null);
  const plateSlotRefs = useRef<Partial<Record<VocabId, HTMLDivElement | null>>>({});

  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const spawnAccumRef = useRef<number>(0);
  const uidRef = useRef<number>(1);
  const toastUidRef = useRef<number>(1);

  const countsRef = useRef<Record<VocabId, number>>(counts);
  const phaseRef = useRef<GamePhase>(phase);
  const difficultyRef = useRef<Difficulty>(difficulty);
  const modeRef = useRef<GameMode>(mode);
  const listenTargetRef = useRef<VocabId | null>(listenTargetId);
  const comboRef = useRef<number>(combo);
  const scoreRef = useRef<number>(score);
  const entitiesRef = useRef<FallingEntity[]>([]);
  const draggingRef = useRef<DragState | null>(null);
  const elapsedMsRef = useRef<number>(0);
  const lastDisplayedSecRef = useRef<number>(0);
  const lastRestartSignalRef = useRef<number>(restartSignal);

  useEffect(() => {
    countsRef.current = counts;
  }, [counts]);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    difficultyRef.current = difficulty;
  }, [difficulty]);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  useEffect(() => {
    listenTargetRef.current = listenTargetId;
  }, [listenTargetId]);
  useEffect(() => {
    comboRef.current = combo;
  }, [combo]);
  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  const totalCaught = VOCAB_ITEMS.reduce((sum, item) => sum + counts[item.id], 0);

  const pickNextListenTarget = useCallback((nextCounts: Record<VocabId, number>): VocabId | null => {
    const needed = VOCAB_ITEMS.filter((item) => nextCounts[item.id] < TARGET_PER_ITEM);
    if (needed.length === 0) return null;
    const chosen = needed[Math.floor(Math.random() * needed.length)];
    return chosen.id;
  }, []);

  const announceListenTarget = useCallback((id: VocabId | null) => {
    if (!id) return;
    window.setTimeout(() => {
      audioEngine.speakWord(VOCAB_MAP[id].word, 0.88, true);
    }, 280);
  }, []);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const spawnToast = useCallback(
    (xPct: number, yPx: number, text: string, tone: 'good' | 'complete' | 'warn') => {
      const id = toastUidRef.current++;
      setToasts((prev) => [...prev.slice(-4), { id, xPct, yPx, text, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 1080);
    },
    []
  );

  const pickSpawnVocabId = useCallback((): VocabId => {
    const currCounts = countsRef.current;
    const needed = VOCAB_ITEMS.filter((i) => currCounts[i.id] < TARGET_PER_ITEM);
    const completed = VOCAB_ITEMS.filter((i) => currCounts[i.id] >= TARGET_PER_ITEM);

    if (needed.length === 0) {
      return VOCAB_ITEMS[Math.floor(Math.random() * VOCAB_ITEMS.length)].id;
    }

    // In Listen & Catch mode, make sure the current target appears frequently
    if (modeRef.current === 'listen_catch' && listenTargetRef.current) {
      const targetId = listenTargetRef.current;
      const targetOnScreen = entitiesRef.current.filter((e) => e.vocabId === targetId).length;
      if (targetOnScreen === 0 || Math.random() < 0.42) {
        return targetId;
      }
    }

    // Strongly favor needed items while mixing in a few completed ones for visual discrimination
    const spawnNeededChance = completed.length === 0 ? 1 : 0.82;
    if (Math.random() < spawnNeededChance || completed.length === 0) {
      // Weight slightly toward items with fewer caught so completion stays balanced
      const weighted: VocabId[] = [];
      needed.forEach((item) => {
        const remaining = TARGET_PER_ITEM - currCounts[item.id];
        for (let r = 0; r < remaining; r++) weighted.push(item.id);
      });
      return weighted[Math.floor(Math.random() * weighted.length)];
    }

    return completed[Math.floor(Math.random() * completed.length)].id;
  }, []);

  const spawnEntity = useCallback(() => {
    const cfg = DIFFICULTIES[difficultyRef.current];
    if (entitiesRef.current.length >= cfg.maxOnScreen) return;

    const vocabId = pickSpawnVocabId();

    // Pick a horizontal slot that avoids overlapping recent spawns near the top
    let xPct = 10 + Math.random() * 80;
    for (let attempt = 0; attempt < 6; attempt++) {
      const candidate = 10 + Math.random() * 80;
      const tooClose = entitiesRef.current.some(
        (ent) => ent.yPx < 130 && Math.abs(ent.xPct - candidate) < 16
      );
      if (!tooClose) {
        xPct = candidate;
        break;
      }
    }

    const [minSpd, maxSpd] = cfg.fallSpeedPxPerSec;
    const speedPx = minSpd + Math.random() * (maxSpd - minSpd);

    const entity: FallingEntity = {
      uid: uidRef.current++,
      vocabId,
      xPct,
      yPx: -88,
      speedPx,
      swayAmp: 7 + Math.random() * 9,
      swayFreq: 1.0 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      scale: 0.96 + Math.random() * 0.08,
    };

    entitiesRef.current = [...entitiesRef.current, entity];
    setFallingItems(entitiesRef.current);
  }, [pickSpawnVocabId]);

  const startLoop = useCallback(() => {
    stopLoop();
    lastFrameRef.current = performance.now();

    const tick = (now: number) => {
      if (phaseRef.current !== 'PLAYING') {
        rafRef.current = null;
        return;
      }

      const rawDt = now - lastFrameRef.current;
      lastFrameRef.current = now;
      const dtMs = Math.min(rawDt, 50); // clamp delta when tab switches
      const dtSec = dtMs / 1000;

      elapsedMsRef.current += dtMs;
      const wholeSec = Math.floor(elapsedMsRef.current / 1000);
      if (wholeSec !== lastDisplayedSecRef.current) {
        lastDisplayedSecRef.current = wholeSec;
        setElapsedSec(wholeSec);
      }

      const cfg = DIFFICULTIES[difficultyRef.current];
      spawnAccumRef.current += dtMs;
      if (spawnAccumRef.current >= cfg.spawnIntervalMs) {
        spawnAccumRef.current = 0;
        spawnEntity();
      }

      const skyHeight = skyRef.current?.clientHeight ?? 420;
      const activeDragUid = draggingRef.current?.uid ?? null;
      const next: FallingEntity[] = [];
      for (const ent of entitiesRef.current) {
        if (ent.uid === activeDragUid) {
          // Hold item steady while student is dragging it
          next.push(ent);
          continue;
        }
        const updatedY = ent.yPx + ent.speedPx * dtSec;
        if (updatedY < skyHeight + 92) {
          next.push({ ...ent, yPx: updatedY });
        }
      }

      entitiesRef.current = next;
      setFallingItems(next);

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [spawnEntity, stopLoop]);

  const startGame = useCallback(() => {
    audioEngine.unlock();
    audioEngine.playClickSfx();
    audioEngine.startBgm();

    const freshCounts = createEmptyCounts();
    countsRef.current = freshCounts;
    setCounts(freshCounts);
    setScore(0);
    scoreRef.current = 0;
    setCombo(0);
    comboRef.current = 0;
    setMaxCombo(0);
    setGoodClicks(0);
    setWrongClicks(0);
    setElapsedSec(0);
    elapsedMsRef.current = 0;
    lastDisplayedSecRef.current = 0;
    setSavedRank(null);
    setSavedEntryId(null);
    setNameError('');
    setRevealListenWord(false);

    entitiesRef.current = [];
    draggingRef.current = null;
    setDragView(null);
    setFallingItems([]);
    setFlyingItems([]);
    setToasts([]);
    spawnAccumRef.current = 400;

    if (modeRef.current === 'listen_catch') {
      const target = pickNextListenTarget(freshCounts);
      setListenTargetId(target);
      listenTargetRef.current = target;
      announceListenTarget(target);
    } else {
      setListenTargetId(null);
      listenTargetRef.current = null;
    }

    setPhase('PLAYING');
    phaseRef.current = 'PLAYING';

    // Spawn 2 initial items immediately so the sky feels alive right away
    window.setTimeout(() => {
      if (phaseRef.current === 'PLAYING') {
        spawnEntity();
      }
    }, 100);
    window.setTimeout(() => {
      if (phaseRef.current === 'PLAYING') {
        spawnEntity();
      }
    }, 520);

    startLoop();
  }, [announceListenTarget, pickNextListenTarget, spawnEntity, startLoop]);

  // Trigger restart when parent Header primary CTA is clicked during play
  useEffect(() => {
    if (restartSignal !== lastRestartSignalRef.current) {
      lastRestartSignalRef.current = restartSignal;
      startGame();
    }
  }, [restartSignal, startGame]);

  useEffect(() => {
    return () => {
      stopLoop();
      audioEngine.stopBgm();
    };
  }, [stopLoop]);

  const togglePause = useCallback(() => {
    audioEngine.playClickSfx();
    if (phaseRef.current === 'PLAYING') {
      draggingRef.current = null;
      setDragView(null);
      setPhase('PAUSED');
      phaseRef.current = 'PAUSED';
      stopLoop();
    } else if (phaseRef.current === 'PAUSED') {
      setPhase('PLAYING');
      phaseRef.current = 'PLAYING';
      startLoop();
    }
  }, [startLoop, stopLoop]);

  const handleDropOnPlate = useCallback(
    (drag: DragState, clientX: number, clientY: number, matchedSlot: boolean) => {
      if (phaseRef.current !== 'PLAYING') return;
      audioEngine.unlock();

      const currCounts = countsRef.current;
      const item = VOCAB_MAP[drag.vocabId];
      const alreadyFull = currCounts[drag.vocabId] >= TARGET_PER_ITEM;
      const isWrongListen =
        modeRef.current === 'listen_catch' &&
        listenTargetRef.current !== null &&
        drag.vocabId !== listenTargetRef.current;

      const skyEl = skyRef.current;
      const skyRect = skyEl?.getBoundingClientRect();
      const toastXPct = skyRect
        ? Math.min(86, Math.max(14, ((clientX - skyRect.left) / skyRect.width) * 100))
        : 50;
      const toastYPx = skyRect ? Math.max(52, skyRect.height - 46) : 340;

      if (alreadyFull || isWrongListen) {
        audioEngine.playFullWarningSfx();
        audioEngine.speakWord(item.word, 0.94, true);
        setWrongClicks((w) => w + 1);
        setCombo(0);
        comboRef.current = 0;
        const penalty = 15;
        setScore((prev) => Math.max(0, prev - penalty));
        scoreRef.current = Math.max(0, scoreRef.current - penalty);

        setShakePlate(true);
        window.setTimeout(() => setShakePlate(false), 320);

        const message = isWrongListen
          ? `That's ${item.word}`
          : `${item.word}: already 3/3`;
        spawnToast(toastXPct, toastYPx, `${message} (-${penalty})`, 'warn');

        entitiesRef.current = entitiesRef.current.filter((e) => e.uid !== drag.uid);
        setFallingItems(entitiesRef.current);
        return;
      }

      // Valid drop onto plate! Animate smoothly from drop spot into its dedicated plate slot
      const arenaEl = arenaWrapperRef.current;
      const slotEl = plateSlotRefs.current[drag.vocabId];

      if (arenaEl && slotEl) {
        const arenaRect = arenaEl.getBoundingClientRect();
        const slotRect = slotEl.getBoundingClientRect();

        const startX = clientX - arenaRect.left;
        const startY = clientY - arenaRect.top;
        const targetX = slotRect.left - arenaRect.left + slotRect.width / 2;
        const targetY = slotRect.top - arenaRect.top + 30;

        const flying: FlyingEntity = {
          uid: drag.uid,
          vocabId: drag.vocabId,
          startX,
          startY,
          dx: targetX - startX,
          dy: targetY - startY,
        };

        setFlyingItems((prev) => [...prev, flying]);
        window.setTimeout(() => {
          setFlyingItems((prev) => prev.filter((f) => f.uid !== flying.uid));
        }, 460);
      }

      // Remove dragged item from sky
      entitiesRef.current = entitiesRef.current.filter((e) => e.uid !== drag.uid);
      setFallingItems(entitiesRef.current);

      const newCombo = comboRef.current + 1;
      comboRef.current = newCombo;
      setCombo(newCombo);
      setMaxCombo((prev) => Math.max(prev, newCombo));
      setGoodClicks((g) => g + 1);

      const skyHeight = skyRef.current?.clientHeight ?? 420;
      const heightRatio = Math.max(0, 1 - Math.max(0, drag.startedY) / skyHeight);
      const speedBonus = Math.round(heightRatio * 35);
      const slotBonus = matchedSlot ? 25 : 0;
      const comboBonus = Math.min(newCombo - 1, 6) * 20;
      const mult = DIFFICULTIES[difficultyRef.current].multiplier;
      const earned = Math.round((100 + speedBonus + slotBonus + comboBonus) * mult);

      const nextCounts = { ...currCounts, [drag.vocabId]: currCounts[drag.vocabId] + 1 };
      const slotIndexJustFilled = nextCounts[drag.vocabId] - 1;
      const itemCompleted = nextCounts[drag.vocabId] === TARGET_PER_ITEM;
      const totalAfter = VOCAB_ITEMS.reduce((sum, v) => sum + nextCounts[v.id], 0);

      countsRef.current = nextCounts;
      setCounts(nextCounts);
      setRecentlyAddedKey(`${drag.vocabId}-${slotIndexJustFilled}`);
      window.setTimeout(() => setRecentlyAddedKey(null), 350);

      const newScore = scoreRef.current + earned;
      scoreRef.current = newScore;
      setScore(newScore);

      const bonusLabel = matchedSlot ? ' · Perfect slot!' : '';

      if (totalAfter >= TOTAL_TARGET) {
        stopLoop();
        const timeBonus = Math.max(0, Math.round((95 - elapsedMsRef.current / 1000) * 6));
        const finalScore = newScore + timeBonus;
        scoreRef.current = finalScore;
        setScore(finalScore);
        audioEngine.playVictoryFanfare();
        audioEngine.speakWord(item.word, 0.92, true);
        spawnToast(toastXPct, toastYPx, `${item.word}! +${earned}${bonusLabel}`, 'complete');
        setListenTargetId(null);
        listenTargetRef.current = null;
        window.setTimeout(() => {
          setPhase('ROUND_SUMMARY');
          phaseRef.current = 'ROUND_SUMMARY';
        }, 560);
        return;
      }

      if (itemCompleted) {
        audioEngine.playCompleteItemSfx();
        spawnToast(
          toastXPct,
          toastYPx,
          `${item.word} 3/3! +${earned}${bonusLabel}`,
          'complete'
        );
      } else {
        audioEngine.playCatchSfx(newCombo);
        spawnToast(toastXPct, toastYPx, `${item.word}! +${earned}${bonusLabel}`, 'good');
      }

      if (modeRef.current === 'listen_catch') {
        audioEngine.speakWord(item.word, 0.92, true);
        const nextTarget = pickNextListenTarget(nextCounts);
        setListenTargetId(nextTarget);
        listenTargetRef.current = nextTarget;
        setRevealListenWord(false);
        if (nextTarget) {
          window.setTimeout(() => {
            if (phaseRef.current === 'PLAYING') {
              audioEngine.speakWord(VOCAB_MAP[nextTarget].word, 0.88, true);
            }
          }, 1100);
        }
      } else {
        audioEngine.speakWord(item.word, 0.94, true);
      }
    },
    [pickNextListenTarget, spawnToast, stopLoop]
  );

  const hitTestPlate = useCallback((clientX: number, clientY: number) => {
    const plateEl = plateRef.current;
    if (!plateEl) return { isOverPlate: false, hoverSlotId: null as VocabId | null };

    const plateRect = plateEl.getBoundingClientRect();
    // Generous top margin so dragging onto the plate rim always catches easily
    const isOverPlate =
      clientX >= plateRect.left - 14 &&
      clientX <= plateRect.right + 14 &&
      clientY >= plateRect.top - 28 &&
      clientY <= plateRect.bottom + 18;

    let hoverSlotId: VocabId | null = null;
    if (isOverPlate) {
      for (const item of VOCAB_ITEMS) {
        const slotEl = plateSlotRefs.current[item.id];
        if (!slotEl) continue;
        const r = slotEl.getBoundingClientRect();
        if (
          clientX >= r.left - 6 &&
          clientX <= r.right + 6 &&
          clientY >= r.top - 14 &&
          clientY <= r.bottom + 10
        ) {
          hoverSlotId = item.id;
          break;
        }
      }
    }

    return { isOverPlate, hoverSlotId };
  }, []);

  const handleStartDrag = useCallback(
    (ent: FallingEntity, e: ReactPointerEvent<HTMLButtonElement>) => {
      if (phaseRef.current !== 'PLAYING') return;
      e.preventDefault();
      e.stopPropagation();
      audioEngine.unlock();

      const arenaEl = arenaWrapperRef.current;
      if (!arenaEl) return;
      const arenaRect = arenaEl.getBoundingClientRect();

      // Give subtle tactile audio cue when picking up (speak word in Catch All mode)
      audioEngine.playClickSfx();
      if (modeRef.current === 'catch_all') {
        audioEngine.speakWord(VOCAB_MAP[ent.vocabId].word, 0.94, true);
      }

      const hit = hitTestPlate(e.clientX, e.clientY);
      const drag: DragState = {
        uid: ent.uid,
        vocabId: ent.vocabId,
        pointerX: e.clientX - arenaRect.left,
        pointerY: e.clientY - arenaRect.top,
        isOverPlate: hit.isOverPlate,
        hoverSlotId: hit.hoverSlotId,
        startedY: ent.yPx,
      };
      draggingRef.current = drag;
      setDragView(drag);
    },
    [hitTestPlate]
  );

  // Track pointer globally during active drag for silky 60fps response on mouse & touch
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const curr = draggingRef.current;
      const arenaEl = arenaWrapperRef.current;
      if (!curr || !arenaEl) return;

      const arenaRect = arenaEl.getBoundingClientRect();
      const hit = hitTestPlate(e.clientX, e.clientY);
      const next: DragState = {
        ...curr,
        pointerX: e.clientX - arenaRect.left,
        pointerY: e.clientY - arenaRect.top,
        isOverPlate: hit.isOverPlate,
        hoverSlotId: hit.hoverSlotId,
      };
      draggingRef.current = next;
      setDragView(next);
    };

    const onPointerUp = (e: PointerEvent) => {
      const curr = draggingRef.current;
      if (!curr) return;

      const hit = hitTestPlate(e.clientX, e.clientY);
      draggingRef.current = null;
      setDragView(null);

      if (hit.isOverPlate) {
        handleDropOnPlate(curr, e.clientX, e.clientY, hit.hoverSlotId === curr.vocabId);
        return;
      }

      // Released back in the sky: let it gently resume falling from where the student placed it
      const skyEl = skyRef.current;
      if (skyEl) {
        const skyRect = skyEl.getBoundingClientRect();
        const clampedXPct = Math.min(
          91,
          Math.max(9, ((e.clientX - skyRect.left) / skyRect.width) * 100)
        );
        const clampedYPx = Math.min(
          skyRect.height - 86,
          Math.max(-24, e.clientY - skyRect.top - 42)
        );

        entitiesRef.current = entitiesRef.current.map((ent) =>
          ent.uid === curr.uid
            ? { ...ent, xPct: clampedXPct, yPx: clampedYPx }
            : ent
        );
        setFallingItems(entitiesRef.current);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [handleDropOnPlate, hitTestPlate]);

  const handleSaveScore = () => {
    const trimmed = playerName.trim();
    if (!trimmed) {
      setNameError('Please enter your name or class number.');
      return;
    }
    setNameError('');
    const totalAttempts = goodClicks + wrongClicks;
    const accuracy = totalAttempts > 0 ? Math.round((goodClicks / totalAttempts) * 100) : 100;

    const { entries, saved, rank } = addLeaderboardEntry({
      name: trimmed,
      score,
      accuracy,
      timeSeconds: elapsedSec,
      maxCombo,
      difficulty,
      mode,
    });

    setSavedRank(rank);
    setSavedEntryId(saved.id);
    onScoreSaved(entries, saved.id);
    audioEngine.playClickSfx();
  };

  const handleSpeakPlateItem = (id: VocabId) => {
    audioEngine.unlock();
    audioEngine.speakWord(VOCAB_MAP[id].word, 0.9, true);
  };

  const totalAttempts = goodClicks + wrongClicks;
  const accuracyPct = totalAttempts > 0 ? Math.round((goodClicks / totalAttempts) * 100) : 100;

  return (
    <div ref={arenaWrapperRef} className="relative w-full">
      {/* Main Unified Storybook Stage */}
      <div className="relative overflow-hidden rounded-[2rem] border border-[#CFE0EC] shadow-[0_24px_60px_-28px_rgba(23,48,42,0.22)] bg-[#DCEEF9]">
        <SnowBackground />

        {/* Tidy top game HUD bar (shown during active play / paused) */}
        {(phase === 'PLAYING' || phase === 'PAUSED') && (
          <div className="relative z-20 px-4 sm:px-6 pt-3.5 pb-2 flex flex-wrap items-center justify-between gap-3">
            {/* Left numeric stats (unboxed, clean typographic separators) */}
            <div className="flex items-center gap-3 sm:gap-5 px-4 py-2 rounded-2xl bg-white/88 backdrop-blur-sm border border-white/90 shadow-sm text-sm">
              <div className="flex items-baseline gap-1.5">
                <span className="text-[#56716B] font-semibold">Caught</span>
                <span className="font-mono font-semibold text-[#17302A] tabular-nums text-base">
                  {totalCaught}/{TOTAL_TARGET}
                </span>
              </div>
              <span aria-hidden="true" className="text-[#B8CAD6]">·</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[#56716B] font-semibold">Score</span>
                <span className="font-mono font-semibold text-[#C83232] tabular-nums text-base">
                  {score.toLocaleString()}
                </span>
              </div>
              {combo >= 2 && (
                <>
                  <span aria-hidden="true" className="text-[#B8CAD6]">·</span>
                  <div className="flex items-baseline gap-1">
                    <span className="font-mono font-semibold text-[#1E6B4B] tabular-nums">
                      {combo}x
                    </span>
                    <span className="text-[#1E6B4B] font-semibold text-xs">combo</span>
                  </div>
                </>
              )}
              <span aria-hidden="true" className="hidden sm:inline text-[#B8CAD6]">·</span>
              <div className="hidden sm:flex items-baseline gap-1.5">
                <span className="text-[#56716B] font-semibold">Time</span>
                <span className="font-mono font-semibold text-[#17302A] tabular-nums">
                  {formatDuration(elapsedSec)}
                </span>
              </div>
            </div>

            {/* Right functional utility controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowWords((w) => !w)}
                title={showWords ? 'Hide word labels' : 'Show word labels'}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/88 hover:bg-white text-[#17302A] text-xs font-semibold border border-white/90 shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showWords ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span className="hidden md:inline">{showWords ? 'Words On' : 'Words Off'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleBgm}
                title={bgmEnabled ? 'Mute background music' : 'Play background music'}
                aria-label={bgmEnabled ? 'Mute background music' : 'Play background music'}
                className={`p-2 rounded-xl border border-white/90 shadow-sm transition-colors cursor-pointer ${
                  bgmEnabled
                    ? 'bg-white/88 text-[#1E6B4B] hover:bg-white'
                    : 'bg-white/60 text-[#7C93A1] hover:bg-white/90'
                }`}
              >
                <Music className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onToggleSfx}
                title={sfxEnabled ? 'Mute voice & sound effects' : 'Enable voice & sound effects'}
                aria-label={sfxEnabled ? 'Mute voice & sound effects' : 'Enable voice & sound effects'}
                className={`p-2 rounded-xl border border-white/90 shadow-sm transition-colors cursor-pointer ${
                  sfxEnabled
                    ? 'bg-white/88 text-[#1E6B4B] hover:bg-white'
                    : 'bg-white/60 text-[#7C93A1] hover:bg-white/90'
                }`}
              >
                {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={togglePause}
                title={phase === 'PAUSED' ? 'Resume game' : 'Pause game'}
                aria-label={phase === 'PAUSED' ? 'Resume game' : 'Pause game'}
                className="p-2 rounded-xl bg-white/88 hover:bg-white text-[#17302A] border border-white/90 shadow-sm transition-colors cursor-pointer"
              >
                {phase === 'PAUSED' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={startGame}
                title="Restart round"
                aria-label="Restart round"
                className="p-2 rounded-xl bg-white/88 hover:bg-white text-[#17302A] border border-white/90 shadow-sm transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Listen & Catch prompt strip */}
        {phase === 'PLAYING' && mode === 'listen_catch' && listenTargetId && (
          <div className="relative z-20 flex justify-center px-4 pb-1">
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-2xl bg-[#FFFDF7] border border-[#E7C986] shadow-sm">
              <span className="text-xs sm:text-sm font-semibold text-[#6F5317]">
                Listen &amp; catch:
              </span>
              <button
                type="button"
                onClick={() => audioEngine.speakWord(VOCAB_MAP[listenTargetId].word, 0.86, true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#D9941E] hover:bg-[#B87A14] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Play Sound
              </button>
              {showWords || revealListenWord ? (
                <span className="font-display text-sm sm:text-base font-bold text-[#17302A]">
                  {VOCAB_MAP[listenTargetId].word}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setRevealListenWord(true)}
                  className="text-xs font-semibold text-[#56716B] hover:text-[#17302A] underline cursor-pointer whitespace-nowrap"
                >
                  Show Hint
                </button>
              )}
            </div>
          </div>
        )}

        {/* ================= TITLE MENU VIEW ================= */}
        {phase === 'TITLE_MENU' && (
          <div className="relative z-10 px-5 sm:px-10 pt-8 pb-8 sm:pt-11 sm:pb-10 flex flex-col items-center text-center">
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#17302A] text-balance max-w-2xl leading-[1.12]">
              Drag 18 Christmas Treasures onto Your Plate
            </h1>
            <p className="mt-3 text-base sm:text-lg text-[#3D5B54] max-w-xl leading-relaxed">
              Grab each item drifting from the sky and drag it down into your plate — 3 of every word! Match the right slot for bonus points.
            </p>

            {/* All 6 fixed illustrations preview row (same exact images used in gameplay) */}
            <div className="mt-7 w-full max-w-4xl grid grid-cols-3 sm:grid-cols-6 gap-3 sm:gap-4">
              {VOCAB_ITEMS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    audioEngine.unlock();
                    audioEngine.speakWord(item.word, 0.9, true);
                  }}
                  title={`Click to hear "${item.word}"`}
                  className="group flex flex-col items-center rounded-2xl bg-white/82 hover:bg-white p-2.5 sm:p-3 border border-white shadow-[0_8px_22px_-12px_rgba(23,48,42,0.18)] transition-all hover:-translate-y-0.5 cursor-pointer"
                >
                  <div
                    className="animate-bob-gentle"
                    style={{ animationDelay: `${idx * 0.28}s` }}
                  >
                    <VocabSticker
                      item={item}
                      sizeClass="w-16 h-16 sm:w-20 sm:h-20"
                      imgPaddingClass="p-1"
                      shape="plain"
                    />
                  </div>
                  <span className="mt-2 font-display text-xs sm:text-[13px] font-semibold text-[#17302A] leading-tight">
                    {item.word}
                  </span>
                  <span className="mt-0.5 text-[11px] font-mono text-[#56716B] tabular-nums">
                    {item.zh} · ×3
                  </span>
                </button>
              ))}
            </div>

            {/* Clean inline controls panel */}
            <div className="mt-7 w-full max-w-2xl rounded-2xl bg-white/88 backdrop-blur-sm border border-white p-4 sm:p-5 shadow-[0_12px_30px_-18px_rgba(23,48,42,0.2)] flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Mode selector */}
                <div className="flex flex-col items-start gap-1.5">
                  <span className="text-xs font-semibold text-[#56716B]">Game Mode</span>
                  <div className="w-full grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EDF3F7]">
                    <button
                      type="button"
                      onClick={() => setMode('catch_all')}
                      className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                        mode === 'catch_all'
                          ? 'bg-white text-[#17302A] shadow-sm'
                          : 'text-[#56716B] hover:text-[#17302A]'
                      }`}
                    >
                      Catch All 18
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('listen_catch')}
                      className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                        mode === 'listen_catch'
                          ? 'bg-white text-[#17302A] shadow-sm'
                          : 'text-[#56716B] hover:text-[#17302A]'
                      }`}
                    >
                      Listen &amp; Catch
                    </button>
                  </div>
                </div>

                {/* Speed selector */}
                <div className="flex flex-col items-start gap-1.5">
                  <span className="text-xs font-semibold text-[#56716B]">Falling Speed</span>
                  <div className="w-full grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EDF3F7]">
                    {(['relaxed', 'normal', 'fast'] as Difficulty[]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDifficulty(d)}
                        className={`px-2 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                          difficulty === d
                            ? 'bg-white text-[#17302A] shadow-sm'
                            : 'text-[#56716B] hover:text-[#17302A]'
                        }`}
                      >
                        {DIFFICULTIES[d].label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#E6EEF3]">
                <div className="flex items-center gap-4 text-xs sm:text-sm font-semibold text-[#48655E]">
                  <button
                    type="button"
                    onClick={() => setShowWords((w) => !w)}
                    className="inline-flex items-center gap-1.5 hover:text-[#17302A] transition-colors cursor-pointer"
                  >
                    {showWords ? <Eye className="w-4 h-4 text-[#1E6B4B]" /> : <EyeOff className="w-4 h-4" />}
                    {showWords ? 'Show Word Labels' : 'Picture Only Quiz'}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleBgm}
                    className="inline-flex items-center gap-1.5 hover:text-[#17302A] transition-colors cursor-pointer"
                  >
                    <Music className={`w-4 h-4 ${bgmEnabled ? 'text-[#1E6B4B]' : 'text-[#8FA3B0]'}`} />
                    {bgmEnabled ? 'Music On' : 'Music Off'}
                  </button>
                </div>

                <div className="flex items-center gap-2 text-xs text-[#56716B]">
                  <button
                    type="button"
                    onClick={onOpenWordBank}
                    className="font-semibold text-[#1E6B4B] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Practice Words
                  </button>
                </div>
              </div>
            </div>

            {/* Single Dominant Primary CTA */}
            <div className="mt-6 flex items-center gap-4">
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-2xl bg-[#C83232] hover:bg-[#A82525] active:scale-[0.98] text-white font-display text-lg font-semibold shadow-[0_14px_28px_-10px_rgba(200,50,50,0.55)] transition-all cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83232]"
              >
                <Play className="w-5 h-5 fill-current" />
                Start Game
              </button>
            </div>
          </div>
        )}

        {/* ================= ACTIVE PLAY SKY & PLATE ================= */}
        {(phase === 'PLAYING' || phase === 'PAUSED') && (
          <div className="relative z-10 flex flex-col">
            {/* Falling items sky zone */}
            <div
              ref={skyRef}
              className="relative w-full h-[360px] sm:h-[420px] lg:h-[450px] overflow-hidden select-none touch-manipulation"
              aria-label="Falling Christmas vocabulary sky"
            >
              {/* Subtle helper hint before first item is dragged */}
              {phase === 'PLAYING' && totalCaught === 0 && !dragView && (
                <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-white/80 backdrop-blur-sm border border-white text-xs sm:text-sm font-semibold text-[#3D5B54] shadow-sm whitespace-nowrap">
                  Grab any falling item and drag it down onto your plate
                </div>
              )}

              {fallingItems.map((ent) => {
                if (dragView?.uid === ent.uid) return null;
                const item = VOCAB_MAP[ent.vocabId];
                const isComplete = counts[ent.vocabId] >= TARGET_PER_ITEM;
                const swayX =
                  Math.sin((ent.yPx / 65) * ent.swayFreq + ent.phase) * ent.swayAmp;

                return (
                  <button
                    key={ent.uid}
                    type="button"
                    onPointerDown={(e) => handleStartDrag(ent, e)}
                    aria-label={`Drag ${item.word} to plate`}
                    className={`group absolute top-0 left-0 flex flex-col items-center touch-none cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83232] will-change-transform ${
                      isComplete ? 'opacity-65 hover:opacity-90' : 'opacity-100'
                    }`}
                    style={{
                      left: `${ent.xPct}%`,
                      transform: `translate3d(calc(-50% + ${swayX.toFixed(1)}px), ${ent.yPx.toFixed(1)}px, 0) scale(${ent.scale})`,
                    }}
                  >
                    <div
                      className={`relative rounded-full transition-transform duration-100 group-hover:scale-105 ${
                        isComplete
                          ? 'ring-2 ring-[#1E6B4B]/45'
                          : 'ring-2 ring-white shadow-[0_10px_24px_-6px_rgba(23,48,42,0.22)]'
                      }`}
                    >
                      <VocabSticker
                        item={item}
                        sizeClass="w-[74px] h-[74px] sm:w-[86px] sm:h-[86px]"
                        imgPaddingClass="p-1.5"
                        shape="circle"
                      />
                      {isComplete && (
                        <span
                          aria-hidden="true"
                          className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#1E6B4B] text-white flex items-center justify-center shadow-sm"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}
                    </div>

                    {showWords && (
                      <span
                        className={`mt-1 px-2.5 py-0.5 rounded-lg text-[12px] sm:text-[13px] font-display font-semibold shadow-sm whitespace-nowrap ${
                          isComplete
                            ? 'bg-[#EDF7F2]/95 text-[#1E6B4B]'
                            : 'bg-white/95 text-[#17302A]'
                        }`}
                      >
                        {item.word}
                      </span>
                    )}
                  </button>
                );
              })}

              {/* Floating feedback toasts */}
              {toasts.map((toast) => (
                <div
                  key={toast.id}
                  className={`pointer-events-none absolute font-display text-sm sm:text-base font-bold whitespace-nowrap px-3 py-1 rounded-xl shadow-md animate-float-toast ${
                    toast.tone === 'complete'
                      ? 'bg-[#1E6B4B] text-white'
                      : toast.tone === 'warn'
                      ? 'bg-[#C83232] text-white'
                      : 'bg-white text-[#17302A]'
                  }`}
                  style={{
                    left: `${toast.xPct}%`,
                    top: `${toast.yPx}px`,
                  }}
                >
                  {toast.text}
                </div>
              ))}

              {/* Subtle pause overlay */}
              {phase === 'PAUSED' && (
                <div className="absolute inset-0 z-30 bg-[#17302A]/25 backdrop-blur-[2px] flex items-center justify-center p-4">
                  <div className="rounded-3xl bg-white px-8 py-6 text-center shadow-xl border border-[#DCE6EE]">
                    <h2 className="font-display text-2xl font-bold text-[#17302A]">
                      Game Paused
                    </h2>
                    <p className="mt-1 text-sm text-[#56716B]">
                      {totalCaught} of {TOTAL_TARGET} items on your plate
                    </p>
                    <div className="mt-5 flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={togglePause}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C83232] hover:bg-[#A82525] text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        Resume
                      </button>
                      <button
                        type="button"
                        onClick={startGame}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EDF3F7] hover:bg-[#E1EBF2] text-[#17302A] text-sm font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Restart
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Festive Porcelain Plate anchored at the bottom */}
            <div
              className={`relative z-20 px-3 sm:px-6 pb-4 sm:pb-5 pt-1 ${
                shakePlate ? 'animate-shake-gentle' : ''
              }`}
            >
              <ChristmasPlate
                counts={counts}
                showWords={showWords}
                onSpeakItem={handleSpeakPlateItem}
                highlightId={mode === 'listen_catch' && showWords ? listenTargetId : null}
                recentlyAddedKey={recentlyAddedKey}
                plateRef={plateRef}
                draggingVocabId={dragView?.vocabId ?? null}
                isOverPlate={dragView?.isOverPlate ?? false}
                hoverSlotId={dragView?.hoverSlotId ?? null}
                registerSlotRef={(id, el) => {
                  plateSlotRefs.current[id] = el;
                }}
              />
            </div>
          </div>
        )}

        {/* ================= VICTORY / ROUND SUMMARY VIEW ================= */}
        {phase === 'ROUND_SUMMARY' && (
          <div className="relative z-20 px-4 sm:px-8 py-7 sm:py-9 flex flex-col items-center text-center">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#17302A] text-balance">
              Your Christmas Plate Is Full!
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-[#48655E]">
              All 18 treasures collected · 3 of every word
            </p>

            {/* Key stats strip (unboxed typographic hierarchy) */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-6 sm:gap-10 px-6 py-4 rounded-2xl bg-white/90 border border-white shadow-sm">
              <div className="flex flex-col items-center">
                <span className="text-xs font-semibold text-[#56716B]">Final Score</span>
                <span className="font-mono text-2xl sm:text-3xl font-semibold text-[#C83232] tabular-nums">
                  {score.toLocaleString()}
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs font-semibold text-[#56716B]">Accuracy</span>
                <span className="font-mono text-xl sm:text-2xl font-semibold text-[#1E6B4B] tabular-nums">
                  {accuracyPct}%
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs font-semibold text-[#56716B]">Time</span>
                <span className="font-mono text-xl sm:text-2xl font-semibold text-[#17302A] tabular-nums">
                  {formatDuration(elapsedSec)}
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs font-semibold text-[#56716B]">Best Combo</span>
                <span className="font-mono text-xl sm:text-2xl font-semibold text-[#D9941E] tabular-nums">
                  {maxCombo}x
                </span>
              </div>
            </div>

            {/* Completed plate showing all 18 fixed images */}
            <div className="mt-5 w-full max-w-5xl">
              <ChristmasPlate
                counts={counts}
                showWords={true}
                onSpeakItem={handleSpeakPlateItem}
                compact
              />
              <p className="mt-2 text-xs text-[#56716B]">
                Tap any item on the plate to hear its English pronunciation again.
              </p>
            </div>

            {/* Save Score to Classroom Leaderboard */}
            <div className="mt-6 w-full max-w-lg rounded-2xl bg-white/92 border border-white shadow-sm p-4 sm:p-5">
              {savedRank !== null && savedEntryId ? (
                <div className="flex flex-col items-center gap-2">
                  <p className="font-display text-lg font-bold text-[#1E6B4B]">
                    Saved to Leaderboard · Rank #{savedRank}
                  </p>
                  <p className="text-sm text-[#48655E]">
                    Great job, <span className="font-bold text-[#17302A]">{playerName.trim()}</span>!
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={onOpenLeaderboard}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1E6B4B] hover:bg-[#17553B] text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Trophy className="w-4 h-4" />
                      View Leaderboard
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSaveScore();
                  }}
                  className="flex flex-col gap-2.5"
                >
                  <label
                    htmlFor="student-name-input"
                    className="text-left text-sm font-semibold text-[#17302A]"
                  >
                    Save your score to the class leaderboard
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="student-name-input"
                      type="text"
                      value={playerName}
                      onChange={(e) => {
                        setPlayerName(e.target.value);
                        if (nameError) setNameError('');
                      }}
                      placeholder="Student name or number (e.g. Emma)"
                      maxLength={24}
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#F4F8FB] border border-[#CBDCE7] text-sm text-[#17302A] placeholder:text-[#7D95A3] focus:outline-none focus:ring-2 focus:ring-[#C83232]/40 focus:border-[#C83232]"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#1E6B4B] hover:bg-[#17553B] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Save Score
                    </button>
                  </div>
                  {nameError && (
                    <p className="text-left text-xs font-semibold text-[#C83232]">{nameError}</p>
                  )}
                </form>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[#C83232] hover:bg-[#A82525] text-white font-display text-base font-semibold shadow-md transition-all cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhase('TITLE_MENU');
                  phaseRef.current = 'TITLE_MENU';
                }}
                className="px-5 py-3 rounded-2xl bg-white/90 hover:bg-white text-[#17302A] font-semibold text-sm border border-[#D8E5EE] transition-colors cursor-pointer whitespace-nowrap"
              >
                Change Mode
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Actively dragged sticker following the student's cursor or finger */}
      {dragView && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-50 flex flex-col items-center cursor-grabbing will-change-transform"
          style={{
            left: `${dragView.pointerX}px`,
            top: `${dragView.pointerY}px`,
            transform: 'translate3d(-50%, -50%, 0) scale(1.14)',
          }}
        >
          <div
            className={`rounded-full ring-4 shadow-[0_18px_36px_-8px_rgba(23,48,42,0.32)] transition-shadow ${
              counts[dragView.vocabId] >= TARGET_PER_ITEM && dragView.isOverPlate
                ? 'ring-[#C83232]/70'
                : dragView.isOverPlate
                ? 'ring-[#1E6B4B]/70'
                : 'ring-white'
            }`}
          >
            <VocabSticker
              item={VOCAB_MAP[dragView.vocabId]}
              sizeClass="w-[82px] h-[82px] sm:w-[92px] sm:h-[92px]"
              imgPaddingClass="p-1.5"
              shape="circle"
            />
          </div>
          {showWords && (
            <span className="mt-1 px-2.5 py-0.5 rounded-lg bg-white text-[#17302A] font-display text-[13px] font-semibold shadow-md whitespace-nowrap">
              {VOCAB_MAP[dragView.vocabId].word}
            </span>
          )}
        </div>
      )}

      {/* Flying caught sticker animation layer (always aligned to arenaWrapperRef) */}
      {flyingItems.map((fly) => (
        <div
          key={`fly-${fly.uid}`}
          aria-hidden="true"
          className="pointer-events-none absolute z-50 animate-fly-to-plate"
          style={{
            left: `${fly.startX}px`,
            top: `${fly.startY}px`,
            marginLeft: '-36px',
            marginTop: '-36px',
            ['--dx' as string]: `${fly.dx}px`,
            ['--dy' as string]: `${fly.dy}px`,
          }}
        >
          <VocabSticker
            item={VOCAB_MAP[fly.vocabId]}
            sizeClass="w-[72px] h-[72px]"
            imgPaddingClass="p-1"
            shape="circle"
          />
        </div>
      ))}
    </div>
  );
}
