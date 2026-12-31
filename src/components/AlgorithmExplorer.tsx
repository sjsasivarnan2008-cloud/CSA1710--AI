import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  ArrowUpRight,
} from 'lucide-react';
import {
  ALGORITHM_META,
  type AlgorithmId,
  type AlgorithmResult,
  type PuzzleConfig,
  type RiverState,
  type SearchTraceStep,
  formatStateTuple,
} from '../logic/solver';

interface AlgorithmExplorerProps {
  config: PuzzleConfig;
  selectedAlgorithm: AlgorithmId;
  onSelectAlgorithm: (algo: AlgorithmId) => void;
  allResults: Record<AlgorithmId, AlgorithmResult>;
  traceIndex: number;
  onChangeTraceIndex: (idx: number) => void;
  onLoadStateOnStage: (state: RiverState) => void;
}

const SPEED_MS: Record<'slow' | 'normal' | 'fast', number> = {
  slow: 1100,
  normal: 520,
  fast: 180,
};

export const AlgorithmExplorer: React.FC<AlgorithmExplorerProps> = ({
  config,
  selectedAlgorithm,
  onSelectAlgorithm,
  allResults,
  traceIndex,
  onChangeTraceIndex,
  onLoadStateOnStage,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<'slow' | 'normal' | 'fast'>('normal');

  const activeResult = allResults[selectedAlgorithm];
  const meta = ALGORITHM_META[selectedAlgorithm];
  const totalSteps = activeResult.trace.length;
  const clampedIndex = Math.min(Math.max(0, traceIndex), Math.max(0, totalSteps - 1));
  const currentStep: SearchTraceStep | undefined = activeResult.trace[clampedIndex];

  useEffect(() => {
    setIsPlaying(false);
  }, [selectedAlgorithm, config.id]);

  useEffect(() => {
    if (!isPlaying) return;
    if (clampedIndex >= totalSteps - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      onChangeTraceIndex(clampedIndex + 1);
    }, SPEED_MS[speed]);
    return () => window.clearTimeout(timer);
  }, [isPlaying, clampedIndex, totalSteps, speed, onChangeTraceIndex]);

  const handleTogglePlay = () => {
    if (clampedIndex >= totalSteps - 1) {
      onChangeTraceIndex(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((prev) => !prev);
    }
  };

  const progressPct = totalSteps > 1 ? (clampedIndex / (totalSteps - 1)) * 100 : 100;

  return (
    <section id="algorithm" className="scroll-mt-20 py-14 border-t border-[#E2E8F0]">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
            Algorithm Explorer
          </h2>
          <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#475569]">
            Step through how classical graph-search algorithms traverse{' '}
            <span className="font-mono text-[13px] text-[#0F172A]">{config.shortLabel}</span> state
            tuples, prune unsafe crossings, and manage the frontier data structure.
          </p>
        </div>

        {/* Segmented Algorithm Switcher */}
        <div
          role="tablist"
          aria-label="Search algorithm"
          className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] p-1 self-start lg:self-auto"
        >
          {(['bfs', 'dfs', 'astar'] as AlgorithmId[]).map((algo) => {
            const active = selectedAlgorithm === algo;
            return (
              <button
                key={algo}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectAlgorithm(algo)}
                className={`rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {ALGORITHM_META[algo].shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Explorer Panel */}
      <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
        {/* Playback Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E7490] px-4 py-2 text-xs font-medium text-white hover:bg-[#155E75] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  {clampedIndex >= totalSteps - 1 ? 'Replay' : 'Play trace'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onChangeTraceIndex(Math.max(0, clampedIndex - 1));
              }}
              disabled={clampedIndex === 0}
              aria-label="Previous step"
              className="inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white p-2 text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onChangeTraceIndex(Math.min(totalSteps - 1, clampedIndex + 1));
              }}
              disabled={clampedIndex >= totalSteps - 1}
              aria-label="Next step"
              className="inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white p-2 text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onChangeTraceIndex(totalSteps - 1);
              }}
              disabled={clampedIndex >= totalSteps - 1}
              aria-label="Jump to final step"
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-medium text-[#475569] hover:bg-[#F1F5F9] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
            >
              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              End
            </button>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                onChangeTraceIndex(0);
              }}
              aria-label="Reset trace"
              className="inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white p-2 text-[#475569] hover:bg-[#F1F5F9] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#475569]">
            <div className="flex items-center gap-1.5">
              <span>Speed</span>
              <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-0.5">
                {(['slow', 'normal', 'fast'] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeed(sp)}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                      speed === sp ? 'bg-[#0F172A] text-white' : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {sp}
                  </button>
                ))}
              </div>
            </div>

            <span className="font-mono tabular-nums text-[#0F172A]">
              Step {clampedIndex + 1} / {totalSteps}
            </span>
          </div>
        </div>

        {/* Interactive Scrubber */}
        <div className="px-5 pt-3.5 pb-2 border-b border-[#E2E8F0] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <p className="text-[#0F172A]">
              <span className="font-medium text-[#0E7490] mr-2">{meta.shortName}:</span>
              {currentStep?.note}
            </p>
            {currentStep?.currentState && (
              <button
                type="button"
                onClick={() => onLoadStateOnStage(currentStep.currentState!)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0E7490] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Inspect {formatStateTuple(currentStep.currentState)} on river
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="mt-3 flex items-center gap-3">
            <label htmlFor="trace-scrubber" className="sr-only">
              Algorithm trace step
            </label>
            <input
              id="trace-scrubber"
              type="range"
              min={0}
              max={Math.max(0, totalSteps - 1)}
              value={clampedIndex}
              onChange={(e) => {
                setIsPlaying(false);
                onChangeTraceIndex(Number(e.target.value));
              }}
              className="w-full accent-[#0E7490] cursor-pointer"
            />
            <span className="w-10 text-right font-mono text-[11px] text-[#64748B] tabular-nums">
              {Math.round(progressPct)}%
            </span>
          </div>
        </div>

        {/* 2-Column Code & Live Data Structures */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
          {/* Left: Highlighted Pseudocode */}
          <div className="p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#0F172A]">{meta.name} Pseudocode</h3>
              <span className="text-xs text-[#64748B]">{meta.dataStructure}</span>
            </div>
            <pre className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 font-mono text-xs leading-6 text-[#334155]">
              <code>
                {meta.pseudocode.map((line, lineIdx) => {
                  const isActive = currentStep?.activeLine === lineIdx;
                  return (
                    <div
                      key={lineIdx}
                      className={`flex gap-3 rounded px-2 transition-colors ${
                        isActive
                          ? 'bg-[#0E7490]/12 font-semibold text-[#0F172A]'
                          : 'text-[#475569]'
                      }`}
                    >
                      <span className="w-4 select-none text-right text-[#94A3B8] tabular-nums">
                        {lineIdx + 1}
                      </span>
                      <span className="whitespace-pre">{line}</span>
                    </div>
                  );
                })}
              </code>
            </pre>
            <p className="mt-3 text-xs leading-relaxed text-[#475569]">{meta.summary}</p>
          </div>

          {/* Right: Live Frontier & Visited Set */}
          <div className="flex flex-col divide-y divide-[#E2E8F0]">
            {/* Frontier */}
            <div className="p-5">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <h3 className="font-semibold text-[#0F172A]">
                  Frontier ({meta.dataStructure.split(' ')[0]})
                </h3>
                <span className="font-mono text-[#64748B] tabular-nums">
                  {currentStep?.frontier.length ?? 0} queued
                </span>
              </div>

              {currentStep && currentStep.frontier.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 max-h-[124px] overflow-y-auto">
                  {currentStep.frontier.map((entry, idx) => {
                    const isNext =
                      selectedAlgorithm === 'bfs'
                        ? idx === 0
                        : selectedAlgorithm === 'dfs'
                        ? idx === currentStep.frontier.length - 1
                        : false;
                    return (
                      <span
                        key={`${entry.key}-${idx}`}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[11px] tabular-nums ${
                          isNext
                            ? 'border-[#0E7490] bg-[#F0F9FF] font-semibold text-[#0E7490]'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                        }`}
                      >
                        {formatStateTuple(entry.state)}
                        {selectedAlgorithm === 'astar' && (
                          <span className="text-[#64748B]">f={entry.fScore}</span>
                        )}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs italic text-[#64748B]">Frontier is empty.</p>
              )}
            </div>

            {/* Visited Set */}
            <div className="p-5">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <h3 className="font-semibold text-[#0F172A]">Visited set</h3>
                <span className="font-mono text-[#64748B] tabular-nums">
                  {currentStep?.visitedKeys.length ?? 0}{' '}
                  {(currentStep?.visitedKeys.length ?? 0) === 1 ? 'state' : 'states'} ·{' '}
                  {currentStep?.exploredCount ?? 0} expanded
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-[108px] overflow-y-auto">
                {currentStep?.visitedKeys.map((key) => {
                  const [m, c, b] = key.split(',');
                  const isCurrent =
                    currentStep.currentState &&
                    `${currentStep.currentState.mLeft},${currentStep.currentState.cLeft},${currentStep.currentState.boat}` ===
                      key;
                  return (
                    <span
                      key={key}
                      className={`rounded-md border px-2 py-0.5 font-mono text-[11px] tabular-nums ${
                        isCurrent
                          ? 'border-[#3730A3] bg-[#EEF2FF] font-semibold text-[#312E81]'
                          : 'border-[#E2E8F0] bg-white text-[#475569]'
                      }`}
                    >
                      ({m}, {c}, {b})
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Discovered Optimal Sequence when finished */}
            {currentStep && currentStep.solutionPath.length > 0 && (
              <div className="bg-[#ECFDF5]/60 p-5">
                <div className="mb-2 text-xs font-semibold text-[#065F46]">
                  Returned solution path ({currentStep.solutionPath.length - 1} crossings)
                </div>
                <div className="flex flex-wrap items-center gap-1 font-mono text-[11px] text-[#065F46] tabular-nums">
                  {currentStep.solutionPath.map((s, i) => (
                    <React.Fragment key={`${i}-${s.mLeft}-${s.cLeft}-${s.boat}`}>
                      <span>{formatStateTuple(s)}</span>
                      {i < currentStep.solutionPath.length - 1 && (
                        <span aria-hidden="true" className="text-[#059669]">→</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live Side-by-Side Comparison Table */}
      <div className="mt-8 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-[#0F172A]">
            Algorithm comparison on {config.label}
          </h3>
          <span className="text-xs text-[#64748B]">Computed live from the search engine</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]">
                <th className="px-5 py-2.5 font-medium">Algorithm</th>
                <th className="px-4 py-2.5 font-medium">Data structure</th>
                <th className="px-4 py-2.5 font-medium text-right">Crossings</th>
                <th className="px-4 py-2.5 font-medium text-right">States expanded</th>
                <th className="px-4 py-2.5 font-medium text-right">Max frontier</th>
                <th className="px-4 py-2.5 font-medium">Optimal guarantee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {(['bfs', 'dfs', 'astar'] as AlgorithmId[]).map((algo) => {
                const res = allResults[algo];
                const info = ALGORITHM_META[algo];
                const isSelected = algo === selectedAlgorithm;
                return (
                  <tr
                    key={algo}
                    onClick={() => onSelectAlgorithm(algo)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#F0F9FF]/65' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <td className="px-5 py-3 font-medium text-[#0F172A] whitespace-nowrap">
                      {info.name}
                    </td>
                    <td className="px-4 py-3 text-[#475569] whitespace-nowrap">
                      {info.dataStructure}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0F172A]">
                      {res.solved ? res.solutionMoves.length : 'None'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0F172A]">
                      {res.exploredCount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0F172A]">
                      {res.maxFrontierSize}
                    </td>
                    <td className="px-4 py-3 text-[#475569] whitespace-nowrap">{info.optimal}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
