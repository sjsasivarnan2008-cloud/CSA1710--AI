import React from 'react';
import { ArrowLeft, ArrowRight, Lightbulb, RotateCcw, Undo2 } from 'lucide-react';
import {
  type PathStep,
  type PuzzleConfig,
  type RiverState,
  checkSafety,
  formatMoveLabel,
  formatStateTuple,
  generateBoatMoves,
  getCandidateNextState,
} from '../logic/solver';

interface ControlDeckProps {
  config: PuzzleConfig;
  state: RiverState;
  boatLoad: { m: number; c: number };
  isSafe: boolean;
  solved: boolean;
  isCrossing: boolean;
  history: PathStep[];
  optimalMoves: number | null;
  canUndo: boolean;
  onCross: () => void;
  onQuickCross: (m: number, c: number) => void;
  onUndo: () => void;
  onHint: () => void;
  onReset: () => void;
  onJumpToHistory: (index: number) => void;
  onClearBoat: () => void;
}

export const ControlDeck: React.FC<ControlDeckProps> = ({
  config,
  state,
  boatLoad,
  isSafe,
  solved,
  isCrossing,
  history,
  optimalMoves,
  canUndo,
  onCross,
  onQuickCross,
  onUndo,
  onHint,
  onReset,
  onJumpToHistory,
  onClearBoat,
}) => {
  const boatSeatsUsed = boatLoad.m + boatLoad.c;
  const canCross = boatSeatsUsed >= 1 && isSafe && !solved && !isCrossing;
  const allMoves = generateBoatMoves(config.boatCapacity);
  const availableQuickMoves = allMoves.filter(
    (mv) => getCandidateNextState(state, mv.m, mv.c, config) !== null
  );

  const movesCount = Math.max(0, history.length - 1);

  return (
    <aside className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
      {/* Compact Metric Strip (Unboxed Typography) */}
      <div className="grid grid-cols-3 divide-x divide-[#E2E8F0] border-b border-[#E2E8F0] bg-[#F8FAFC]">
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-[#64748B]">Moves</div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-[#0F172A] tabular-nums">
            {movesCount}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-[#64748B]">Optimal</div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-[#0E7490] tabular-nums">
            {optimalMoves ?? '—'}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-[#64748B]">Boat load</div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-[#0F172A] tabular-nums">
            {boatSeatsUsed}/{config.boatCapacity}
          </div>
        </div>
      </div>

      {/* Primary Action Area */}
      <div className="flex flex-col gap-4 p-5 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCross}
            disabled={!canCross}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0E7490] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#155E75] disabled:cursor-not-allowed disabled:bg-[#CBD5E1] disabled:text-[#64748B] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7490] focus-visible:ring-offset-2"
          >
            {state.boat === 'L' ? (
              <>
                Cross to right
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            ) : (
              <>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Cross to left
              </>
            )}
          </button>

          {boatSeatsUsed > 0 && !isCrossing && (
            <button
              type="button"
              onClick={onClearBoat}
              className="rounded-lg border border-[#E2E8F0] px-3 py-2.5 text-xs font-medium text-[#475569] hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Unload
            </button>
          )}
        </div>

        {/* Utility row */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo || isCrossing}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            Undo
          </button>
          <button
            type="button"
            onClick={onHint}
            disabled={!isSafe || solved || isCrossing}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-medium text-[#0E7490] hover:bg-[#F0F9FF] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            Hint
          </button>
          <button
            type="button"
            onClick={onReset}
            disabled={isCrossing}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>

        {/* Quick Send Move Shortcuts */}
        <div>
          <div className="mb-2 flex items-center justify-between text-xs text-[#64748B]">
            <span className="font-medium text-[#334155]">Quick crossings</span>
            <span>{state.boat === 'L' ? 'Left → Right' : 'Right → Left'}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {availableQuickMoves.map((mv) => {
              const candidate = getCandidateNextState(state, mv.m, mv.c, config);
              const safeMove = candidate ? checkSafety(candidate.next, config).valid : false;
              const parts: string[] = [];
              if (mv.m > 0) parts.push(`${mv.m}M`);
              if (mv.c > 0) parts.push(`${mv.c}C`);
              const label = parts.join(' ');
              const arrow = state.boat === 'L' ? '→' : '←';

              return (
                <button
                  key={`qm-${mv.m}-${mv.c}`}
                  type="button"
                  disabled={!isSafe || solved || isCrossing}
                  onClick={() => onQuickCross(mv.m, mv.c)}
                  title={
                    safeMove
                      ? `Send ${label} ${arrow} (safe move)`
                      : `Send ${label} ${arrow} (violates safety rule)`
                  }
                  className={`rounded-md border px-2.5 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    safeMove
                      ? 'border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#0E7490] hover:bg-[#F0F9FF] hover:text-[#0E7490]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#B91C1C]'
                  }`}
                >
                  {label} {arrow}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Crossing History Log */}
      <div className="flex flex-1 flex-col min-h-[168px]">
        <div className="flex items-center justify-between px-5 py-2.5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
          <span className="text-xs font-medium text-[#334155]">Crossing log</span>
          <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
            {history.length} state{history.length === 1 ? '' : 's'}
          </span>
        </div>

        <ol className="max-h-[192px] overflow-y-auto divide-y divide-[#F1F5F9]">
          {history.map((entry, idx) => {
            const isLatest = idx === history.length - 1;
            const entrySafety = checkSafety(entry.state, config);
            return (
              <li key={`hist-${idx}`}>
                <button
                  type="button"
                  onClick={() => onJumpToHistory(idx)}
                  disabled={isCrossing}
                  className={`w-full flex items-center justify-between px-5 py-2 text-left text-xs transition-colors cursor-pointer disabled:cursor-not-allowed ${
                    isLatest ? 'bg-[#F0F9FF]/70 text-[#0F172A]' : 'hover:bg-[#F8FAFC] text-[#475569]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 tabular-nums">
                    <span className="w-5 font-mono text-[11px] text-[#64748B]">{idx}.</span>
                    <span className="font-mono font-medium text-[#0F172A]">
                      {formatStateTuple(entry.state)}
                    </span>
                    {!entrySafety.valid && (
                      <span className="text-[11px] font-medium text-[#B91C1C]">unsafe</span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-[#0E7490] whitespace-nowrap">
                    {entry.move ? formatMoveLabel(entry.move) : 'start'}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </aside>
  );
};
