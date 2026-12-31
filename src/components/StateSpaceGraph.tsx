import React, { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  type GraphNode,
  type PuzzleConfig,
  type RiverState,
  type StateSpaceGraph,
  formatMoveLabel,
  formatStateTuple,
  stateKey,
} from '../logic/solver';

interface StateSpaceGraphProps {
  config: PuzzleConfig;
  graph: StateSpaceGraph;
  currentRiverState: RiverState;
  algoVisitedKeys: string[];
  algoCurrentKey: string | null;
  onLoadState: (state: RiverState) => void;
}

export const StateSpaceGraphView: React.FC<StateSpaceGraphProps> = ({
  config,
  graph,
  currentRiverState,
  algoVisitedKeys,
  algoCurrentKey,
  onLoadState,
}) => {
  const [showOptimal, setShowOptimal] = useState(true);
  const [showAlgoOverlay, setShowAlgoOverlay] = useState(true);
  const [selectedNodeKey, setSelectedNodeKey] = useState<string | null>(null);

  const playerKey = stateKey(currentRiverState);
  const visitedSet = useMemo(() => new Set(algoVisitedKeys), [algoVisitedKeys]);

  // Compute SVG layout positions grouped by BFS depth column
  const layout = useMemo(() => {
    const colGap = 112;
    const rowGap = 76;
    const padX = 68;
    const padY = 58;

    const byDepth = new Map<number, GraphNode[]>();
    let maxRows = 1;
    graph.nodes.forEach((n) => {
      const list = byDepth.get(n.depth) ?? [];
      list.push(n);
      byDepth.set(n.depth, list);
      if (list.length > maxRows) maxRows = list.length;
    });

    const width = Math.max(760, padX * 2 + graph.maxDepth * colGap);
    const height = Math.max(300, padY * 2 + (maxRows - 1) * rowGap);

    const posMap = new Map<string, { x: number; y: number }>();
    byDepth.forEach((list, depth) => {
      const colHeight = (list.length - 1) * rowGap;
      const startY = (height - colHeight) / 2;
      list.forEach((node, idx) => {
        posMap.set(node.key, {
          x: padX + depth * colGap,
          y: startY + idx * rowGap,
        });
      });
    });

    return { width, height, posMap };
  }, [graph]);

  const selectedNode = useMemo(() => {
    const targetKey = selectedNodeKey ?? playerKey;
    return graph.nodes.find((n) => n.key === targetKey) ?? graph.nodes[0] ?? null;
  }, [graph.nodes, selectedNodeKey, playerKey]);

  const outgoingMoves = useMemo(() => {
    if (!selectedNode) return [];
    return graph.edges.filter((e) => e.from === selectedNode.key);
  }, [graph.edges, selectedNode]);

  return (
    <section id="state-graph" className="scroll-mt-20 py-14 border-t border-[#E2E8F0]">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
            State-Space Graph
          </h2>
          <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#475569]">
            Every valid reachable state for {config.shortLabel}, arranged from left to right by
            minimum distance from the starting bank. Click any node to inspect transitions or load
            it onto the river.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowOptimal((v) => !v)}
            aria-pressed={showOptimal}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              showOptimal
                ? 'border-[#047857] bg-[#ECFDF5] text-[#065F46]'
                : 'border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {showOptimal ? 'Hide optimal path' : 'Show optimal path'}
          </button>
          <button
            type="button"
            onClick={() => setShowAlgoOverlay((v) => !v)}
            aria-pressed={showAlgoOverlay}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              showAlgoOverlay
                ? 'border-[#0E7490] bg-[#F0F9FF] text-[#0E7490]'
                : 'border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {showAlgoOverlay ? 'Hide trace overlay' : 'Show trace overlay'}
          </button>
        </div>
      </div>

      {/* Graph Canvas + Node Inspector */}
      <div className="mt-8 grid grid-cols-1 xl:grid-cols-[1fr_290px] gap-6 items-stretch">
        <div className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
          {/* Legend strip (non-hue-only: shape + color + text) */}
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-2.5 text-xs text-[#475569]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="h-2.5 w-2.5 rounded-full border-2 border-[#0E7490] bg-white" aria-hidden="true" />
                Current state
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="h-2.5 w-2.5 rounded-full bg-[#047857]" aria-hidden="true" />
                Optimal path
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#EEF2FF] border border-[#3730A3]" aria-hidden="true" />
                Visited
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="h-2.5 w-2.5 rounded-full border border-[#CBD5E1] bg-white" aria-hidden="true" />
                Valid state
              </span>
            </div>
            <span className="font-mono text-[11px] text-[#64748B] tabular-nums whitespace-nowrap">
              {graph.nodes.length} nodes · {graph.edges.length} moves
            </span>
          </div>

          <div className="flex-1 flex items-center overflow-x-auto bg-[radial-gradient(#E2E8F0_1px,transparent_1px)] [background-size:20px_20px] p-4 min-h-[300px]">
            <svg
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              className="w-full min-w-[680px] h-auto select-none"
              role="img"
              aria-label={`State-space graph for ${config.label} with ${graph.nodes.length} valid states`}
            >
              {/* Depth column guides */}
              {Array.from({ length: graph.maxDepth + 1 }).map((_, d) => {
                const x = 68 + d * 112;
                return (
                  <g key={`col-${d}`}>
                    <line
                      x1={x}
                      y1={24}
                      x2={x}
                      y2={layout.height - 16}
                      stroke="#E2E8F0"
                      strokeDasharray="3 4"
                      strokeWidth="1"
                    />
                    <text
                      x={x}
                      y={20}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#64748B"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      d={d}
                    </text>
                  </g>
                );
              })}

              {/* Edges */}
              {graph.edges.map((edge, idx) => {
                const p1 = layout.posMap.get(edge.from);
                const p2 = layout.posMap.get(edge.to);
                if (!p1 || !p2) return null;
                const highlightOptimal = showOptimal && edge.onOptimalPath;
                return (
                  <line
                    key={`e-${idx}`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={highlightOptimal ? '#047857' : '#CBD5E1'}
                    strokeWidth={highlightOptimal ? 2.6 : 1.2}
                    strokeOpacity={highlightOptimal ? 0.9 : 0.7}
                  />
                );
              })}

              {/* Nodes */}
              {graph.nodes.map((node) => {
                const pos = layout.posMap.get(node.key);
                if (!pos) return null;
                const isPlayer = node.key === playerKey;
                const isSelected = selectedNode?.key === node.key;
                const isAlgoCurrent = showAlgoOverlay && algoCurrentKey === node.key;
                const isAlgoVisited = showAlgoOverlay && visitedSet.has(node.key);
                const isOpt = showOptimal && node.onOptimalPath;

                let fill = '#FFFFFF';
                let stroke = '#94A3B8';
                let textFill = '#0F172A';

                if (node.isGoal) {
                  fill = '#047857';
                  stroke = '#064E3B';
                  textFill = '#FFFFFF';
                } else if (node.isStart) {
                  fill = '#0F172A';
                  stroke = '#0F172A';
                  textFill = '#FFFFFF';
                } else if (isOpt) {
                  fill = '#ECFDF5';
                  stroke = '#047857';
                  textFill = '#065F46';
                } else if (isAlgoVisited) {
                  fill = '#EEF2FF';
                  stroke = '#3730A3';
                  textFill = '#312E81';
                }

                return (
                  <g
                    key={node.key}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() => setSelectedNodeKey(node.key)}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    aria-label={`State ${formatStateTuple(node.state)}, depth ${node.depth}${node.onOptimalPath ? ', on optimal path' : ''}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedNodeKey(node.key);
                      }
                    }}
                  >
                    {/* Player state ring */}
                    {isPlayer && (
                      <circle r={26} fill="none" stroke="#0E7490" strokeWidth={2.5} strokeDasharray="4 2" />
                    )}
                    {/* Algo current ring */}
                    {isAlgoCurrent && !isPlayer && (
                      <circle r={25} fill="none" stroke="#3730A3" strokeWidth={2} />
                    )}
                    {/* Main pill/rect node */}
                    <rect
                      x={-28}
                      y={-15}
                      width={56}
                      height={30}
                      rx={8}
                      fill={fill}
                      stroke={isSelected ? '#0E7490' : stroke}
                      strokeWidth={isSelected ? 2.4 : 1.5}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="11"
                      fontWeight="600"
                      fontFamily="IBM Plex Mono, monospace"
                      fill={textFill}
                    >
                      {node.state.mLeft},{node.state.cLeft},{node.state.boat}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Selected Node Inspector */}
        <aside className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5">
          <div className="text-xs font-medium text-[#64748B]">Selected state</div>
          {selectedNode ? (
            <>
              <div className="mt-1 font-mono text-xl font-semibold text-[#0F172A] tabular-nums">
                {formatStateTuple(selectedNode.state)}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-xs text-[#475569]">
                <span>Depth {selectedNode.depth}</span>
                <span aria-hidden="true">·</span>
                <span>h = {selectedNode.heuristic}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {selectedNode.isStart
                    ? 'Start state'
                    : selectedNode.isGoal
                    ? 'Goal state'
                    : selectedNode.onOptimalPath
                    ? `Optimal step ${selectedNode.optimalStepIndex}`
                    : 'Side branch'}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 border-y border-[#E2E8F0] py-3 text-xs tabular-nums">
                <div>
                  <div className="text-[#64748B]">Left bank</div>
                  <div className="mt-0.5 font-mono font-medium text-[#0F172A]">
                    {selectedNode.state.mLeft}M · {selectedNode.state.cLeft}C
                  </div>
                </div>
                <div>
                  <div className="text-[#64748B]">Right bank</div>
                  <div className="mt-0.5 font-mono font-medium text-[#0F172A]">
                    {config.totalMissionaries - selectedNode.state.mLeft}M ·{' '}
                    {config.totalCannibals - selectedNode.state.cLeft}C
                  </div>
                </div>
              </div>

              <div className="mt-4 flex-1">
                <div className="mb-2 text-xs font-medium text-[#334155]">
                  Valid outgoing moves ({outgoingMoves.length})
                </div>
                <ul className="space-y-1.5">
                  {outgoingMoves.map((edge, idx) => (
                    <li key={`out-${idx}`}>
                      <button
                        type="button"
                        onClick={() => setSelectedNodeKey(edge.to)}
                        className="w-full flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                      >
                        <span className="font-mono font-medium text-[#0E7490]">
                          {formatMoveLabel(edge.move)}
                        </span>
                        <span className="font-mono text-[#334155] tabular-nums">
                          ({edge.to.replaceAll(',', ', ')})
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onLoadState(selectedNode.state)}
                className="mt-5 w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0E7490] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#155E75] transition-colors cursor-pointer"
              >
                Load this state on river
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          ) : null}
        </aside>
      </div>
    </section>
  );
};
