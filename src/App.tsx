import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import {
  PUZZLE_PRESETS,
  type AlgorithmId,
  type PathStep,
  type PuzzleConfig,
  type RiverState,
  buildStateSpaceGraph,
  checkSafety,
  createInitialState,
  findShortestHint,
  formatMoveLabel,
  getBankCounts,
  getCandidateNextState,
  isGoalState,
  runSearchAlgorithm,
  stateKey,
} from './logic/solver';
import { RiverStage } from './components/RiverStage';
import { ControlDeck } from './components/ControlDeck';
import { AlgorithmExplorer } from './components/AlgorithmExplorer';
import { StateSpaceGraphView } from './components/StateSpaceGraph';
import { RulesAndQuiz } from './components/RulesAndQuiz';

const BEST_STORAGE_KEY = 'river_crossing_best_moves_v1';

function getInitialPreset(): PuzzleConfig {
  try {
    const param = new URLSearchParams(window.location.search).get('puzzle');
    const found = PUZZLE_PRESETS.find((p) => p.id === param);
    if (found) return found;
  } catch {
    // Ignore URL errors
  }
  return PUZZLE_PRESETS[0];
}

export default function App() {
  const [config, setConfig] = useState<PuzzleConfig>(getInitialPreset);
  const [history, setHistory] = useState<PathStep[]>(() => [
    { state: createInitialState(getInitialPreset()), move: null },
  ]);
  const [boatLoad, setBoatLoad] = useState<{ m: number; c: number }>({ m: 0, c: 0 });
  const [isCrossing, setIsCrossing] = useState(false);
  const [isAutoSolving, setIsAutoSolving] = useState(false);
  const [violationShakeKey, setViolationShakeKey] = useState(0);
  const [hintMoveLabel, setHintMoveLabel] = useState<string | null>(null);

  const [selectedAlgorithm, setSelectedAlgorithm] = useState<AlgorithmId>('bfs');
  const [traceIndex, setTraceIndex] = useState(0);

  const [bestMoves, setBestMoves] = useState<Record<string, number>>(() => {
    try {
      const saved = window.localStorage.getItem(BEST_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const autoSolveTimerRef = useRef<number | null>(null);
  const crossTimerRef = useRef<number | null>(null);

  const currentState = history[history.length - 1].state;
  const safety = useMemo(() => checkSafety(currentState, config), [currentState, config]);
  const solved = isGoalState(currentState);
  const movesCount = Math.max(0, history.length - 1);

  const allResults = useMemo(
    () => ({
      bfs: runSearchAlgorithm(config, 'bfs'),
      dfs: runSearchAlgorithm(config, 'dfs'),
      astar: runSearchAlgorithm(config, 'astar'),
    }),
    [config]
  );

  const stateGraph = useMemo(() => buildStateSpaceGraph(config), [config]);
  const optimalMoves = allResults.bfs.solved ? allResults.bfs.solutionMoves.length : null;

  // Expose high-level app state attribute on body for testing
  useEffect(() => {
    document.body.dataset.state = isAutoSolving
      ? 'solving'
      : solved
      ? 'solved'
      : !safety.valid
      ? 'violated'
      : 'playing';
  }, [isAutoSolving, solved, safety.valid]);

  // Save best move count per preset
  useEffect(() => {
    if (!solved) return;
    setBestMoves((prev) => {
      const existing = prev[config.id];
      if (existing !== undefined && existing <= movesCount) return prev;
      const updated = { ...prev, [config.id]: movesCount };
      try {
        window.localStorage.setItem(BEST_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  }, [solved, movesCount, config.id]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (autoSolveTimerRef.current) window.clearTimeout(autoSolveTimerRef.current);
      if (crossTimerRef.current) window.clearTimeout(crossTimerRef.current);
    };
  }, []);

  const stopAutoSolve = useCallback(() => {
    if (autoSolveTimerRef.current) {
      window.clearTimeout(autoSolveTimerRef.current);
      autoSolveTimerRef.current = null;
    }
    setIsAutoSolving(false);
  }, []);

  const handleSelectPreset = (nextConfig: PuzzleConfig) => {
    stopAutoSolve();
    if (crossTimerRef.current) window.clearTimeout(crossTimerRef.current);
    setConfig(nextConfig);
    setHistory([{ state: createInitialState(nextConfig), move: null }]);
    setBoatLoad({ m: 0, c: 0 });
    setIsCrossing(false);
    setHintMoveLabel(null);
    setTraceIndex(0);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('puzzle', nextConfig.id);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history API issues
    }
  };

  const handleReset = useCallback(() => {
    stopAutoSolve();
    if (crossTimerRef.current) window.clearTimeout(crossTimerRef.current);
    setHistory([{ state: createInitialState(config), move: null }]);
    setBoatLoad({ m: 0, c: 0 });
    setIsCrossing(false);
    setHintMoveLabel(null);
  }, [config, stopAutoSolve]);

  const handleBoard = (kind: 'missionary' | 'cannibal') => {
    if (isCrossing || isAutoSolving || !safety.valid || solved) return;
    const total = boatLoad.m + boatLoad.c;
    if (total >= config.boatCapacity) return;

    const counts = getBankCounts(currentState, config);
    const bankM = currentState.boat === 'L' ? counts.mLeft : counts.mRight;
    const bankC = currentState.boat === 'L' ? counts.cLeft : counts.cRight;

    if (kind === 'missionary' && boatLoad.m < bankM) {
      setBoatLoad((prev) => ({ ...prev, m: prev.m + 1 }));
    } else if (kind === 'cannibal' && boatLoad.c < bankC) {
      setBoatLoad((prev) => ({ ...prev, c: prev.c + 1 }));
    }
  };

  const handleDisembark = (kind: 'missionary' | 'cannibal') => {
    if (isCrossing || isAutoSolving || !safety.valid || solved) return;
    setBoatLoad((prev) => ({
      m: kind === 'missionary' ? Math.max(0, prev.m - 1) : prev.m,
      c: kind === 'cannibal' ? Math.max(0, prev.c - 1) : prev.c,
    }));
  };

  const commitMove = useCallback(
    (m: number, c: number) => {
      const candidate = getCandidateNextState(currentState, m, c, config);
      if (!candidate) return;

      setHintMoveLabel(null);
      setIsCrossing(true);
      setBoatLoad({ m, c });

      // Immediately update boat side & counts so glide animation starts smoothly
      setHistory((prev) => [...prev, { state: candidate.next, move: candidate.move }]);
      const nextSafety = checkSafety(candidate.next, config);

      if (crossTimerRef.current) window.clearTimeout(crossTimerRef.current);
      crossTimerRef.current = window.setTimeout(() => {
        setBoatLoad({ m: 0, c: 0 });
        setIsCrossing(false);
        if (!nextSafety.valid) {
          setViolationShakeKey((k) => k + 1);
        }
      }, 620);
    },
    [currentState, config]
  );

  const handleCross = () => {
    if (boatLoad.m + boatLoad.c < 1 || !safety.valid || solved || isCrossing) return;
    commitMove(boatLoad.m, boatLoad.c);
  };

  const handleQuickCross = (m: number, c: number) => {
    if (!safety.valid || solved || isCrossing || isAutoSolving) return;
    commitMove(m, c);
  };

  const handleUndo = () => {
    stopAutoSolve();
    if (history.length <= 1 || isCrossing) return;
    setHistory((prev) => prev.slice(0, -1));
    setBoatLoad({ m: 0, c: 0 });
    setHintMoveLabel(null);
  };

  const handleJumpToHistory = (idx: number) => {
    stopAutoSolve();
    if (isCrossing || idx < 0 || idx >= history.length) return;
    setHistory((prev) => prev.slice(0, idx + 1));
    setBoatLoad({ m: 0, c: 0 });
    setHintMoveLabel(null);
  };

  const handleHint = () => {
    const hint = findShortestHint(currentState, config);
    if (!hint) {
      setHintMoveLabel(null);
      return;
    }
    setHintMoveLabel(formatMoveLabel(hint.move));
    setBoatLoad({ m: hint.move.m, c: hint.move.c });
  };

  const handleLoadStateOnStage = (targetState: RiverState) => {
    stopAutoSolve();
    if (crossTimerRef.current) window.clearTimeout(crossTimerRef.current);
    setHistory([{ state: targetState, move: null }]);
    setBoatLoad({ m: 0, c: 0 });
    setIsCrossing(false);
    setHintMoveLabel(null);
    document.getElementById('play')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Live Auto-Solve step driver (uses BFS from current valid state, or resets if violated/solved)
  useEffect(() => {
    if (!isAutoSolving) return;
    if (solved) {
      setIsAutoSolving(false);
      return;
    }
    if (!safety.valid) {
      setIsAutoSolving(false);
      return;
    }
    if (isCrossing) return;

    const hint = findShortestHint(currentState, config);
    if (!hint) {
      setIsAutoSolving(false);
      return;
    }

    autoSolveTimerRef.current = window.setTimeout(() => {
      commitMove(hint.move.m, hint.move.c);
    }, 340);

    return () => {
      if (autoSolveTimerRef.current) {
        window.clearTimeout(autoSolveTimerRef.current);
        autoSolveTimerRef.current = null;
      }
    };
  }, [isAutoSolving, solved, safety.valid, isCrossing, currentState, config, commitMove]);

  const handleToggleAutoSolve = () => {
    if (isAutoSolving) {
      stopAutoSolve();
      return;
    }
    document.getElementById('play')?.scrollIntoView({ behavior: 'smooth' });
    if (solved || !safety.valid) {
      setHistory([{ state: createInitialState(config), move: null }]);
      setBoatLoad({ m: 0, c: 0 });
      setHintMoveLabel(null);
    }
    setIsAutoSolving(true);
  };

  const handleExploreAlgorithm = () => {
    document.getElementById('algorithm')?.scrollIntoView({ behavior: 'smooth' });
  };

  const activeTraceStep =
    allResults[selectedAlgorithm].trace[
      Math.min(traceIndex, Math.max(0, allResults[selectedAlgorithm].trace.length - 1))
    ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Exact 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-[#F8FAFC]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 h-16">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#play"
            className="font-display text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
          >
            River Crossing Lab
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475569]"
          >
            <a
              href="#play"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Play
            </a>
            <a
              href="#algorithm"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Algorithm
            </a>
            <a
              href="#state-graph"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              State Graph
            </a>
            <a
              href="#rules"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Rules
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleToggleAutoSolve}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E7490] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#155E75] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7490] focus-visible:ring-offset-2"
            >
              {isAutoSolving ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Stop Auto-Solve
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Auto-Solve
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 pb-16">
        {/* Hero Interactive Activity Section */}
        <section id="play" className="scroll-mt-20 pt-8 sm:pt-10 pb-12">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] leading-[1.15]">
                Missionaries &amp; Cannibals
              </h1>
              <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#475569]">
                Carry everyone from the left bank to the right bank without ever letting cannibals
                outnumber missionaries on either shore.
              </p>
            </div>

            {/* Puzzle Preset Segmented Control */}
            <div className="flex flex-col items-start lg:items-end gap-1.5">
              <div
                role="tablist"
                aria-label="Puzzle configuration"
                className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] p-1"
              >
                {PUZZLE_PRESETS.map((preset) => {
                  const active = config.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSelectPreset(preset)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-[#0F172A] shadow-sm'
                          : 'text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {preset.shortLabel}
                    </button>
                  );
                })}
              </div>
              <div className="text-xs text-[#64748B] tabular-nums">
                {optimalMoves !== null ? `Optimal target: ${optimalMoves} crossings` : 'Unsolvable'}
                {bestMoves[config.id] !== undefined && (
                  <>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>Your best: {bestMoves[config.id]}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Two-Zone Sandbox Stage */}
          <div className="mt-7 grid grid-cols-1 lg:grid-cols-[1.68fr_1fr] gap-6 items-stretch">
            <RiverStage
              config={config}
              state={currentState}
              boatLoad={boatLoad}
              safety={safety}
              solved={solved}
              movesCount={movesCount}
              optimalMoves={optimalMoves}
              isCrossing={isCrossing}
              violationShakeKey={violationShakeKey}
              onBoard={handleBoard}
              onDisembark={handleDisembark}
              onUndo={handleUndo}
              onReset={handleReset}
              onExploreAlgorithm={handleExploreAlgorithm}
              canUndo={history.length > 1}
              hintMoveLabel={hintMoveLabel}
            />

            <ControlDeck
              config={config}
              state={currentState}
              boatLoad={boatLoad}
              isSafe={safety.valid}
              solved={solved}
              isCrossing={isCrossing}
              history={history}
              optimalMoves={optimalMoves}
              canUndo={history.length > 1}
              onCross={handleCross}
              onQuickCross={handleQuickCross}
              onUndo={handleUndo}
              onHint={handleHint}
              onReset={handleReset}
              onJumpToHistory={handleJumpToHistory}
              onClearBoat={() => setBoatLoad({ m: 0, c: 0 })}
            />
          </div>
        </section>

        {/* Algorithm Trace & Comparison */}
        <AlgorithmExplorer
          config={config}
          selectedAlgorithm={selectedAlgorithm}
          onSelectAlgorithm={(algo) => {
            setSelectedAlgorithm(algo);
            setTraceIndex(0);
          }}
          allResults={allResults}
          traceIndex={traceIndex}
          onChangeTraceIndex={setTraceIndex}
          onLoadStateOnStage={handleLoadStateOnStage}
        />

        {/* Interactive State-Space Graph */}
        <StateSpaceGraphView
          config={config}
          graph={stateGraph}
          currentRiverState={currentState}
          algoVisitedKeys={activeTraceStep?.visitedKeys ?? []}
          algoCurrentKey={
            activeTraceStep?.currentState ? stateKey(activeTraceStep.currentState) : null
          }
          onLoadState={handleLoadStateOnStage}
        />

        {/* Formal Problem Formulation & Classroom Quiz */}
        <RulesAndQuiz config={config} />
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 py-6 text-xs text-[#64748B]">
          <span>River Crossing Lab · Missionaries &amp; Cannibals Search Activity</span>
          <div className="flex items-center gap-5">
            <a href="#play" className="hover:text-[#0F172A] transition-colors">
              River Stage
            </a>
            <a href="#algorithm" className="hover:text-[#0F172A] transition-colors">
              Algorithm Explorer
            </a>
            <a href="#state-graph" className="hover:text-[#0F172A] transition-colors">
              State Graph
            </a>
            <a href="#rules" className="hover:text-[#0F172A] transition-colors">
              Rules &amp; Quiz
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
