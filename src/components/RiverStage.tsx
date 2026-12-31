import React from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, Sparkles, Undo2 } from 'lucide-react';
import {
  type PuzzleConfig,
  type RiverState,
  type SafetyResult,
  formatStateTuple,
  getBankCounts,
} from '../logic/solver';
import { CharacterToken } from './CharacterToken';

interface RiverStageProps {
  config: PuzzleConfig;
  state: RiverState;
  boatLoad: { m: number; c: number };
  safety: SafetyResult;
  solved: boolean;
  movesCount: number;
  optimalMoves: number | null;
  isCrossing: boolean;
  violationShakeKey: number;
  onBoard: (kind: 'missionary' | 'cannibal') => void;
  onDisembark: (kind: 'missionary' | 'cannibal') => void;
  onUndo: () => void;
  onReset: () => void;
  onExploreAlgorithm: () => void;
  canUndo: boolean;
  hintMoveLabel?: string | null;
}

const BACKDROP_URL = '/src/assets/images/river_horizon_backdrop_1798690556182.jpg';

export const RiverStage: React.FC<RiverStageProps> = ({
  config,
  state,
  boatLoad,
  safety,
  solved,
  movesCount,
  optimalMoves,
  isCrossing,
  violationShakeKey,
  onBoard,
  onDisembark,
  onUndo,
  onReset,
  onExploreAlgorithm,
  canUndo,
  hintMoveLabel,
}) => {
  const counts = getBankCounts(state, config);

  // Subtract boarded passengers from the bank where the boat is currently docked
  const leftMVisible = state.boat === 'L' ? counts.mLeft - boatLoad.m : counts.mLeft;
  const leftCVisible = state.boat === 'L' ? counts.cLeft - boatLoad.c : counts.cLeft;
  const rightMVisible = state.boat === 'R' ? counts.mRight - boatLoad.m : counts.mRight;
  const rightCVisible = state.boat === 'R' ? counts.cRight - boatLoad.c : counts.cRight;

  const boatSeatsUsed = boatLoad.m + boatLoad.c;
  const boatFull = boatSeatsUsed >= config.boatCapacity;
  const canInteractLeft = state.boat === 'L' && !isCrossing && safety.valid && !solved;
  const canInteractRight = state.boat === 'R' && !isCrossing && safety.valid && !solved;

  const leftViolated = safety.violatedBanks.includes('L');
  const rightViolated = safety.violatedBanks.includes('R');

  const boatPassengers: { kind: 'missionary' | 'cannibal'; idx: number }[] = [];
  for (let i = 0; i < boatLoad.m; i++) boatPassengers.push({ kind: 'missionary', idx: i });
  for (let i = 0; i < boatLoad.c; i++) boatPassengers.push({ kind: 'cannibal', idx: i });

  return (
    <div className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
      {/* Stage Top Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-3">
        <div className="flex flex-wrap items-center gap-2.5 text-sm">
          <span className="font-mono text-[13px] font-medium text-[#0F172A] tabular-nums">
            State {formatStateTuple(state)}
          </span>
          <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
          {solved ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#047857]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Solved in {movesCount} moves
              {optimalMoves !== null && movesCount === optimalMoves ? ' (optimal)' : ''}
            </span>
          ) : !safety.valid ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#B91C1C]">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              Unsafe state
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[#047857] font-medium">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Safe bank balance
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-[#64748B] tabular-nums">
          <span>
            Boat at <strong className="font-medium text-[#0F172A]">{state.boat === 'L' ? 'Left Bank' : 'Right Bank'}</strong>
          </span>
          <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
          <span>
            Capacity {config.boatCapacity}
          </span>
        </div>
      </div>

      {/* Main Scenic Interactive River Stage */}
      <div className="relative h-[370px] sm:h-[400px] w-full overflow-hidden bg-gradient-to-b from-[#F1F5F9] via-[#E0F2FE]/60 to-[#CFE8F3]">
        {/* Generated serene valley backdrop — framed so rolling hills rise above the river */}
        <img
          src={BACKDROP_URL}
          alt=""
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-x-0 top-0 h-[82%] w-full object-cover object-bottom opacity-95 select-none"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#F8FAFC]/15 via-transparent to-[#0E7490]/10"
        />

        {/* Hint overlay callout (non-blocking top-center) */}
        {hintMoveLabel && safety.valid && !solved && (
          <div className="absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-lg border border-[#0E7490]/25 bg-white/95 px-3.5 py-1.5 text-xs font-medium text-[#0F172A] shadow-sm backdrop-blur-sm whitespace-nowrap">
            Suggested next crossing: <span className="font-mono font-semibold text-[#0E7490]">{hintMoveLabel}</span>
          </div>
        )}

        {/* Water body across lower 34% */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-b from-[#0E7490]/82 via-[#0E7490]/92 to-[#155E75]">
          <svg
            viewBox="0 0 800 150"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full opacity-55"
            aria-hidden="true"
          >
            <g className="animate-river-drift">
              <path d="M90 28 Q150 20 210 28" fill="none" stroke="#BAE6FD" strokeWidth="2" strokeLinecap="round" />
              <path d="M460 44 Q530 36 600 44" fill="none" stroke="#BAE6FD" strokeWidth="2" strokeLinecap="round" />
              <path d="M260 94 Q340 85 420 94" fill="none" stroke="#E0F2FE" strokeWidth="1.6" strokeLinecap="round" />
            </g>
            <g className="animate-river-drift-slow">
              <path d="M180 62 Q250 54 320 62" fill="none" stroke="#E0F2FE" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M510 106 Q585 98 660 106" fill="none" stroke="#BAE6FD" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M350 128 Q425 120 500 128" fill="none" stroke="#E0F2FE" strokeWidth="1.4" strokeLinecap="round" />
            </g>
          </svg>
        </div>

        {/* Interactive 3-column Stage Grid: Left Bank | River Channel | Right Bank */}
        <div className="relative z-10 grid h-full grid-cols-[minmax(112px,1.15fr)_minmax(108px,0.95fr)_minmax(112px,1.15fr)] sm:grid-cols-[minmax(216px,1.18fr)_minmax(176px,1.02fr)_minmax(216px,1.18fr)]">
          {/* LEFT BANK */}
          <div
            key={leftViolated ? `left-bad-${violationShakeKey}` : 'left-ok'}
            className={`relative h-full ${leftViolated ? 'animate-bank-shake' : ''}`}
          >
            {/* Characters standing grounded along the grassy bank edge (bottom 33%) */}
            <div className="absolute inset-x-1.5 sm:inset-x-3 bottom-[33%] z-20 flex flex-wrap sm:flex-nowrap content-end items-end justify-start gap-0.5 sm:gap-1 pb-0.5">
              {Array.from({ length: leftMVisible }).map((_, idx) => (
                <CharacterToken
                  key={`lm-${idx}`}
                  kind="missionary"
                  index={idx}
                  location="left"
                  disabled={!canInteractLeft || boatFull}
                  onClick={() => onBoard('missionary')}
                  size="sm"
                />
              ))}
              {Array.from({ length: leftCVisible }).map((_, idx) => (
                <CharacterToken
                  key={`lc-${idx}`}
                  kind="cannibal"
                  index={idx}
                  location="left"
                  disabled={!canInteractLeft || boatFull}
                  onClick={() => onBoard('cannibal')}
                  size="sm"
                />
              ))}
              {leftMVisible + leftCVisible === 0 && (
                <span className="pb-2 pl-1 text-xs font-medium text-[#334155]/85">Empty shore</span>
              )}
            </div>

            {/* Shoreline & Wooden Pier */}
            <div
              className={`absolute inset-x-0 bottom-0 h-[34%] rounded-tr-[28px] border-t-[3px] transition-colors ${
                leftViolated
                  ? 'bg-gradient-to-b from-[#991B1B] via-[#7F1D1D] to-[#450A0A] border-[#EF4444]'
                  : 'bg-gradient-to-b from-[#6B8E6E] via-[#537557] to-[#3B5940] border-[#436146]'
              }`}
            >
              {/* Pier planks jutting into river */}
              <div
                aria-hidden="true"
                className="absolute -right-5 top-3 h-4 w-12 rounded-r-sm bg-[#92400E] border-b-[3px] border-[#451A03] shadow-sm"
              />
              {/* Bank label & counts */}
              <div className="absolute inset-x-3.5 bottom-3 flex flex-col gap-0.5 text-white">
                <div className="flex items-center justify-between text-[11px] font-medium tracking-wide text-white/90">
                  <span>Left bank (Start)</span>
                  {leftViolated && (
                    <span className="rounded bg-[#FCA5A5] px-1.5 py-0.5 text-[10px] font-semibold text-[#7F1D1D]">
                      Violated
                    </span>
                  )}
                </div>
                <div className="font-mono text-xs sm:text-sm font-semibold tabular-nums">
                  {counts.mLeft}M · {counts.cLeft}C
                </div>
              </div>
            </div>
          </div>

          {/* RIVER CHANNEL & ANIMATED BOAT */}
          <div className="relative h-full">
            <div className="absolute inset-x-0 bottom-[13%] h-[120px]">
              {/* Sliding Boat Container (smooth compositor-only translateX) */}
              <div
                data-testid="river-boat"
                data-bank={state.boat}
                className={`boat-glide absolute bottom-0 left-0 w-full flex justify-start pl-1 sm:pl-2 ${
                  state.boat === 'L'
                    ? 'translate-x-0'
                    : config.boatCapacity === 3
                    ? 'translate-x-[calc(100%-134px)] sm:translate-x-[calc(100%-164px)]'
                    : 'translate-x-[calc(100%-110px)] sm:translate-x-[calc(100%-144px)]'
                }`}
              >
                <div className="animate-boat-bob flex flex-col items-center">
                  {/* Seat Slots & Boarded Passengers */}
                  <div className="flex items-end justify-center gap-1 -mb-2.5 min-h-[54px] px-1">
                    {Array.from({ length: config.boatCapacity }).map((_, slotIdx) => {
                      const occupant = boatPassengers[slotIdx];
                      if (occupant) {
                        return (
                          <CharacterToken
                            key={`boat-${slotIdx}-${occupant.kind}`}
                            kind={occupant.kind}
                            index={occupant.idx}
                            location="boat"
                            disabled={isCrossing || !safety.valid || solved}
                            onClick={() => onDisembark(occupant.kind)}
                            size="sm"
                            highlighted
                          />
                        );
                      }
                      return (
                        <div
                          key={`seat-${slotIdx}`}
                          aria-hidden="true"
                          className="mb-2 flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg border border-dashed border-white/80 bg-white/25 text-[10px] font-mono text-white"
                        >
                          +
                        </div>
                      );
                    })}
                  </div>

                  {/* Wooden Boat Hull SVG */}
                  <svg
                    viewBox="0 0 156 40"
                    className={`${
                      config.boatCapacity === 3 ? 'w-[124px] sm:w-[148px]' : 'w-[100px] sm:w-[128px]'
                    } h-auto drop-shadow-[0_6px_8px_rgba(15,23,42,0.28)]`}
                    aria-hidden="true"
                  >
                    <path
                      d="M6 12 L150 12 L134 32 C131 35, 25 35, 22 32 Z"
                      fill="#92400E"
                      stroke="#451A03"
                      strokeWidth="2.2"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M14 21 L142 21"
                      stroke="#B45309"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <line
                      x1="8"
                      y1="12"
                      x2="148"
                      y2="12"
                      stroke="#FCD34D"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      opacity="0.7"
                    />
                    <path
                      d="M16 35 Q78 39 140 35"
                      fill="none"
                      stroke="#E0F2FE"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      opacity="0.8"
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT BANK */}
          <div
            key={rightViolated ? `right-bad-${violationShakeKey}` : 'right-ok'}
            className={`relative h-full ${rightViolated ? 'animate-bank-shake' : ''}`}
          >
            {/* Characters standing grounded along the grassy bank edge (bottom 33%) */}
            <div className="absolute inset-x-1.5 sm:inset-x-3 bottom-[33%] z-20 flex flex-wrap sm:flex-nowrap content-end items-end justify-end gap-0.5 sm:gap-1 pb-0.5">
              {Array.from({ length: rightMVisible }).map((_, idx) => (
                <CharacterToken
                  key={`rm-${idx}`}
                  kind="missionary"
                  index={idx}
                  location="right"
                  disabled={!canInteractRight || boatFull}
                  onClick={() => onBoard('missionary')}
                  size="sm"
                />
              ))}
              {Array.from({ length: rightCVisible }).map((_, idx) => (
                <CharacterToken
                  key={`rc-${idx}`}
                  kind="cannibal"
                  index={idx}
                  location="right"
                  disabled={!canInteractRight || boatFull}
                  onClick={() => onBoard('cannibal')}
                  size="sm"
                />
              ))}
              {rightMVisible + rightCVisible === 0 && (
                <span className="pb-2 pr-1 text-xs font-medium text-[#334155]/85">Goal shore</span>
              )}
            </div>

            {/* Shoreline & Wooden Pier */}
            <div
              className={`absolute inset-x-0 bottom-0 h-[34%] rounded-tl-[28px] border-t-[3px] transition-colors ${
                rightViolated
                  ? 'bg-gradient-to-b from-[#991B1B] via-[#7F1D1D] to-[#450A0A] border-[#EF4444]'
                  : 'bg-gradient-to-b from-[#6B8E6E] via-[#537557] to-[#3B5940] border-[#436146]'
              }`}
            >
              {/* Pier planks */}
              <div
                aria-hidden="true"
                className="absolute -left-5 top-3 h-4 w-12 rounded-l-sm bg-[#92400E] border-b-[3px] border-[#451A03] shadow-sm"
              />
              {/* Bank label & counts */}
              <div className="absolute inset-x-3.5 bottom-3 flex flex-col gap-0.5 text-white text-right">
                <div className="flex items-center justify-end gap-2 text-[11px] font-medium tracking-wide text-white/90">
                  {rightViolated && (
                    <span className="rounded bg-[#FCA5A5] px-1.5 py-0.5 text-[10px] font-semibold text-[#7F1D1D]">
                      Violated
                    </span>
                  )}
                  <span>Right bank (Goal)</span>
                </div>
                <div className="font-mono text-xs sm:text-sm font-semibold tabular-nums">
                  {counts.mRight}M · {counts.cRight}C
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Contextual Feedback Banner (Rule Violation / Victory / Instruction) */}
      {!safety.valid ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 border-t border-[#FECACA] bg-[#FEF2F2] px-5 py-3.5 text-sm text-[#991B1B]"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-[#B91C1C]" aria-hidden="true" />
            <span>
              <strong className="font-semibold">Rule violated:</strong> {safety.reason}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {canUndo && (
              <button
                type="button"
                onClick={onUndo}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#B91C1C] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#991B1B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                Undo move
              </button>
            )}
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#FCA5A5] bg-white px-3 py-1.5 text-xs font-medium text-[#991B1B] hover:bg-[#FEE2E2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>
      ) : solved ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 border-t border-[#A7F3D0] bg-[#ECFDF5] px-5 py-3.5 text-sm text-[#065F46]"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-[#047857]" aria-hidden="true" />
            <span>
              <strong className="font-semibold">All crossed safely.</strong> Completed in{' '}
              <span className="font-mono font-semibold tabular-nums">{movesCount}</span> moves
              {optimalMoves !== null && movesCount === optimalMoves
                ? ' — matching the BFS optimal minimum.'
                : optimalMoves !== null
                ? ` (BFS optimal minimum is ${optimalMoves} moves).`
                : '.'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExploreAlgorithm}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#065F46] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              See algorithm trace
            </button>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#6EE7B7] bg-white px-3 py-1.5 text-xs font-medium text-[#065F46] hover:bg-[#D1FAE5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Play again
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-2.5 text-xs text-[#475569]">
          <span>
            Click characters on the <strong className="font-medium text-[#0F172A]">{state.boat === 'L' ? 'left' : 'right'} bank</strong> to board (up to {config.boatCapacity}), then cross the river.
          </span>
          <span className="tabular-nums text-[#64748B]">
            Boarded: <strong className="font-mono font-medium text-[#0F172A]">{boatLoad.m}M {boatLoad.c}C</strong>
          </span>
        </div>
      )}
    </div>
  );
};
