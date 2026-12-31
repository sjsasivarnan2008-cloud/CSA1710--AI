export type BankSide = 'L' | 'R';

export type AlgorithmId = 'bfs' | 'dfs' | 'astar';

export interface PuzzleConfig {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  totalMissionaries: number;
  totalCannibals: number;
  boatCapacity: number;
}

export interface RiverState {
  mLeft: number;
  cLeft: number;
  boat: BankSide;
}

export interface CrossingMove {
  m: number;
  c: number;
  direction: 'LtoR' | 'RtoL';
}

export interface SafetyResult {
  valid: boolean;
  violatedBanks: ('L' | 'R')[];
  reason: string | null;
}

export interface PathStep {
  state: RiverState;
  move: CrossingMove | null;
}

export interface FrontierEntry {
  key: string;
  state: RiverState;
  depth: number;
  heuristic: number;
  fScore: number;
}

export interface SearchTraceStep {
  stepIndex: number;
  phase: 'init' | 'pop' | 'goal' | 'expand' | 'enqueue' | 'skip_visited' | 'skip_invalid' | 'done' | 'unsolvable';
  activeLine: number;
  currentState: RiverState | null;
  candidateState: RiverState | null;
  candidateMove: CrossingMove | null;
  frontier: FrontierEntry[];
  visitedKeys: string[];
  parentMap: Record<string, string | null>;
  exploredCount: number;
  note: string;
  solutionPath: RiverState[];
}

export interface AlgorithmResult {
  algorithm: AlgorithmId;
  solved: boolean;
  solutionPath: RiverState[];
  solutionMoves: CrossingMove[];
  exploredCount: number;
  generatedCount: number;
  maxFrontierSize: number;
  trace: SearchTraceStep[];
}

export interface GraphNode {
  key: string;
  state: RiverState;
  valid: boolean;
  depth: number;
  layerIndex: number;
  isStart: boolean;
  isGoal: boolean;
  onOptimalPath: boolean;
  optimalStepIndex: number;
  heuristic: number;
}

export interface GraphEdge {
  from: string;
  to: string;
  move: CrossingMove;
  valid: boolean;
  onOptimalPath: boolean;
}

export interface StateSpaceGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  maxDepth: number;
}

export const PUZZLE_PRESETS: PuzzleConfig[] = [
  {
    id: 'classic',
    label: 'Classic 3M · 3C',
    shortLabel: '3M · 3C',
    description: '3 missionaries, 3 cannibals, 2-seat boat (11-move optimum)',
    totalMissionaries: 3,
    totalCannibals: 3,
    boatCapacity: 2,
  },
  {
    id: 'warmup',
    label: 'Warmup 2M · 2C',
    shortLabel: '2M · 2C',
    description: '2 missionaries, 2 cannibals, 2-seat boat (5-move optimum)',
    totalMissionaries: 2,
    totalCannibals: 2,
    boatCapacity: 2,
  },
  {
    id: 'extended',
    label: 'Challenge 4M · 4C',
    shortLabel: '4M · 4C (3-seat)',
    description: '4 missionaries, 4 cannibals, 3-seat boat (9-move optimum)',
    totalMissionaries: 4,
    totalCannibals: 4,
    boatCapacity: 3,
  },
];

export const ALGORITHM_META: Record<
  AlgorithmId,
  {
    name: string;
    shortName: string;
    dataStructure: string;
    complete: string;
    optimal: string;
    timeComplexity: string;
    spaceComplexity: string;
    summary: string;
    pseudocode: string[];
  }
> = {
  bfs: {
    name: 'Breadth-First Search',
    shortName: 'BFS',
    dataStructure: 'Queue (FIFO)',
    complete: 'Yes',
    optimal: 'Yes',
    timeComplexity: 'O(b^d)',
    spaceComplexity: 'O(b^d)',
    summary:
      'Explores every state level by level from the starting bank. Because each river crossing has cost 1, the first time BFS reaches (0, 0, R) it is mathematically guaranteed to be a shortest solution.',
    pseudocode: [
      'queue ← [startState]',
      'visited ← { startState }',
      'while queue is not empty:',
      '  state ← queue.dequeue()',
      '  if state == goalState: return path(state)',
      '  for each move in legalBoatMoves(capacity):',
      '    next ← applyMove(state, move)',
      '    if not isSafe(next): continue',
      '    if next in visited: continue',
      '    visited.add(next); parent[next] ← state',
      '    queue.enqueue(next)',
      'return unsolvable',
    ],
  },
  dfs: {
    name: 'Depth-First Search',
    shortName: 'DFS',
    dataStructure: 'Stack (LIFO)',
    complete: 'Yes (finite graph)',
    optimal: 'No',
    timeComplexity: 'O(b^m)',
    spaceComplexity: 'O(b·m)',
    summary:
      'Follows a single crossing branch as deep as possible before backtracking. With a visited set it avoids infinite river loops, though it may discover a longer path than BFS.',
    pseudocode: [
      'stack ← [startState]',
      'visited ← { startState }',
      'while stack is not empty:',
      '  state ← stack.pop()',
      '  if state == goalState: return path(state)',
      '  for each move in reversed(boatMoves):',
      '    next ← applyMove(state, move)',
      '    if not isSafe(next): continue',
      '    if next in visited: continue',
      '    visited.add(next); parent[next] ← state',
      '    stack.push(next)',
      'return unsolvable',
    ],
  },
  astar: {
    name: 'A* Heuristic Search',
    shortName: 'A* Search',
    dataStructure: 'Priority Queue (min f = g + h)',
    complete: 'Yes',
    optimal: 'Yes (admissible h)',
    timeComplexity: 'O(b^d) worst-case',
    spaceComplexity: 'O(b^d)',
    summary:
      'Ranks frontier states by f(n) = g(n) + h(n), where g(n) counts crossings so far and h(n) estimates remaining trips from the number of people still on the left bank divided by boat capacity.',
    pseudocode: [
      'open ← MinHeap([(f=h(start), start)])',
      'visited ← { startState }',
      'while open is not empty:',
      '  state ← open.popMinF()',
      '  if state == goalState: return path(state)',
      '  for each move in legalBoatMoves(capacity):',
      '    next ← applyMove(state, move)',
      '    if not isSafe(next): continue',
      '    if next in visited: continue',
      '    g ← depth[state] + 1; f ← g + h(next)',
      '    open.push((f, next)); parent[next] ← state',
      'return unsolvable',
    ],
  },
};

export function createInitialState(config: PuzzleConfig): RiverState {
  return {
    mLeft: config.totalMissionaries,
    cLeft: config.totalCannibals,
    boat: 'L',
  };
}

export function createGoalState(): RiverState {
  return { mLeft: 0, cLeft: 0, boat: 'R' };
}

export function stateKey(state: RiverState): string {
  return `${state.mLeft},${state.cLeft},${state.boat}`;
}

export function formatStateTuple(state: RiverState): string {
  return `(${state.mLeft}, ${state.cLeft}, ${state.boat})`;
}

export function isGoalState(state: RiverState): boolean {
  return state.mLeft === 0 && state.cLeft === 0 && state.boat === 'R';
}

export function getBankCounts(state: RiverState, config: PuzzleConfig) {
  return {
    mLeft: state.mLeft,
    cLeft: state.cLeft,
    mRight: config.totalMissionaries - state.mLeft,
    cRight: config.totalCannibals - state.cLeft,
  };
}

export function checkSafety(state: RiverState, config: PuzzleConfig): SafetyResult {
  const { mLeft, cLeft, mRight, cRight } = getBankCounts(state, config);

  if (
    mLeft < 0 ||
    cLeft < 0 ||
    mRight < 0 ||
    cRight < 0 ||
    mLeft > config.totalMissionaries ||
    cLeft > config.totalCannibals
  ) {
    return {
      valid: false,
      violatedBanks: [],
      reason: 'State counts fall outside puzzle bounds.',
    };
  }

  const violatedBanks: ('L' | 'R')[] = [];
  if (mLeft > 0 && cLeft > mLeft) violatedBanks.push('L');
  if (mRight > 0 && cRight > mRight) violatedBanks.push('R');

  if (violatedBanks.length > 0) {
    const descriptions = violatedBanks.map((bank) =>
      bank === 'L'
        ? `left bank (${cLeft}C > ${mLeft}M)`
        : `right bank (${cRight}C > ${mRight}M)`
    );
    return {
      valid: false,
      violatedBanks,
      reason: `Cannibals outnumber missionaries on the ${descriptions.join(' and ')}.`,
    };
  }

  return { valid: true, violatedBanks: [], reason: null };
}

export function generateBoatMoves(capacity: number): { m: number; c: number }[] {
  const moves: { m: number; c: number }[] = [];
  for (let total = 1; total <= capacity; total++) {
    for (let m = total; m >= 0; m--) {
      const c = total - m;
      moves.push({ m, c });
    }
  }
  return moves;
}

export function applyMove(state: RiverState, move: CrossingMove): RiverState | null {
  const load = move.m + move.c;
  if (load < 1) return null;

  if (state.boat === 'L') {
    if (move.direction !== 'LtoR') return null;
    if (move.m > state.mLeft || move.c > state.cLeft) return null;
    return {
      mLeft: state.mLeft - move.m,
      cLeft: state.cLeft - move.c,
      boat: 'R',
    };
  } else {
    if (move.direction !== 'RtoL') return null;
    return {
      mLeft: state.mLeft + move.m,
      cLeft: state.cLeft + move.c,
      boat: 'L',
    };
  }
}

export function getCandidateNextState(
  state: RiverState,
  m: number,
  c: number,
  config: PuzzleConfig
): { next: RiverState; move: CrossingMove } | null {
  const { mLeft, cLeft, mRight, cRight } = getBankCounts(state, config);
  const total = m + c;
  if (total < 1 || total > config.boatCapacity) return null;

  if (state.boat === 'L') {
    if (m > mLeft || c > cLeft) return null;
    return {
      next: { mLeft: mLeft - m, cLeft: cLeft - c, boat: 'R' },
      move: { m, c, direction: 'LtoR' },
    };
  } else {
    if (m > mRight || c > cRight) return null;
    return {
      next: { mLeft: mLeft + m, cLeft: cLeft + c, boat: 'L' },
      move: { m, c, direction: 'RtoL' },
    };
  }
}

export function formatMoveLabel(move: CrossingMove): string {
  const parts: string[] = [];
  if (move.m > 0) parts.push(`${move.m}M`);
  if (move.c > 0) parts.push(`${move.c}C`);
  const arrow = move.direction === 'LtoR' ? '→' : '←';
  return `${parts.join(' ')} ${arrow}`;
}

export function heuristicCost(state: RiverState, config: PuzzleConfig): number {
  const remaining = state.mLeft + state.cLeft;
  if (remaining === 0) return 0;
  // Minimum crossings ignoring constraints, accounting for return rower when remaining > capacity
  const cap = config.boatCapacity;
  if (state.boat === 'R') {
    // At least 1 trip back to left bank, plus trips to bring remaining across
    return 1 + Math.max(1, Math.ceil(remaining / cap));
  }
  if (remaining <= cap) return 1;
  // Each net round-trip after the last moves at most (cap - 1) people
  const netPerRoundTrip = Math.max(1, cap - 1);
  return 1 + 2 * Math.ceil((remaining - cap) / netPerRoundTrip);
}

function reconstructPath(
  goalKey: string,
  parentMap: Record<string, string | null>,
  stateLookup: Map<string, RiverState>
): RiverState[] {
  const path: RiverState[] = [];
  let cursor: string | null = goalKey;
  while (cursor !== null) {
    const s = stateLookup.get(cursor);
    if (!s) break;
    path.push(s);
    cursor = parentMap[cursor] ?? null;
  }
  return path.reverse();
}

export function deriveMovesFromPath(path: RiverState[]): CrossingMove[] {
  const moves: CrossingMove[] = [];
  for (let i = 1; i < path.length; i++) {
    const prev = path[i - 1];
    const curr = path[i];
    if (prev.boat === 'L' && curr.boat === 'R') {
      moves.push({
        m: prev.mLeft - curr.mLeft,
        c: prev.cLeft - curr.cLeft,
        direction: 'LtoR',
      });
    } else {
      moves.push({
        m: curr.mLeft - prev.mLeft,
        c: curr.cLeft - prev.cLeft,
        direction: 'RtoL',
      });
    }
  }
  return moves;
}

export function runSearchAlgorithm(
  config: PuzzleConfig,
  algorithm: AlgorithmId,
  startOverride?: RiverState
): AlgorithmResult {
  const start = startOverride ?? createInitialState(config);
  const startK = stateKey(start);
  const baseMoves = generateBoatMoves(config.boatCapacity);
  const moveOrder = algorithm === 'dfs' ? [...baseMoves].reverse() : baseMoves;

  const stateLookup = new Map<string, RiverState>([[startK, start]]);
  const depthMap = new Map<string, number>([[startK, 0]]);
  const parentMap: Record<string, string | null> = { [startK]: null };
  const visited = new Set<string>([startK]);

  const makeEntry = (s: RiverState, d: number): FrontierEntry => {
    const h = heuristicCost(s, config);
    return {
      key: stateKey(s),
      state: s,
      depth: d,
      heuristic: h,
      fScore: d + h,
    };
  };

  const frontier: FrontierEntry[] = [makeEntry(start, 0)];
  let maxFrontierSize = 1;
  let exploredCount = 0;
  let generatedCount = 1;
  const trace: SearchTraceStep[] = [];

  const snapshot = (
    step: Omit<SearchTraceStep, 'stepIndex' | 'frontier' | 'visitedKeys' | 'parentMap' | 'exploredCount'>
  ) => {
    trace.push({
      stepIndex: trace.length,
      ...step,
      frontier: frontier.map((e) => ({ ...e })),
      visitedKeys: Array.from(visited),
      parentMap: { ...parentMap },
      exploredCount,
    });
  };

  snapshot({
    phase: 'init',
    activeLine: 1,
    currentState: start,
    candidateState: null,
    candidateMove: null,
    note: `Initialize ${ALGORITHM_META[algorithm].shortName} at ${formatStateTuple(start)} with heuristic h = ${heuristicCost(start, config)}.`,
    solutionPath: [],
  });

  while (frontier.length > 0) {
    let currentEntry: FrontierEntry;
    if (algorithm === 'bfs') {
      currentEntry = frontier.shift()!;
    } else if (algorithm === 'dfs') {
      currentEntry = frontier.pop()!;
    } else {
      let bestIdx = 0;
      for (let i = 1; i < frontier.length; i++) {
        if (
          frontier[i].fScore < frontier[bestIdx].fScore ||
          (frontier[i].fScore === frontier[bestIdx].fScore &&
            frontier[i].heuristic < frontier[bestIdx].heuristic)
        ) {
          bestIdx = i;
        }
      }
      currentEntry = frontier.splice(bestIdx, 1)[0];
    }

    const current = currentEntry.state;
    const currentK = currentEntry.key;
    exploredCount += 1;

    snapshot({
      phase: 'pop',
      activeLine: 3,
      currentState: current,
      candidateState: null,
      candidateMove: null,
      note:
        algorithm === 'astar'
          ? `Pop lowest f = ${currentEntry.fScore} (g=${currentEntry.depth}, h=${currentEntry.heuristic}): ${formatStateTuple(current)}.`
          : `Pop ${formatStateTuple(current)} from ${ALGORITHM_META[algorithm].dataStructure.split(' ')[0].toLowerCase()}.`,
      solutionPath: [],
    });

    if (isGoalState(current)) {
      const solutionPath = reconstructPath(currentK, parentMap, stateLookup);
      snapshot({
        phase: 'goal',
        activeLine: 4,
        currentState: current,
        candidateState: null,
        candidateMove: null,
        note: `Goal ${formatStateTuple(current)} reached in ${solutionPath.length - 1} crossings after exploring ${exploredCount} states.`,
        solutionPath,
      });

      return {
        algorithm,
        solved: true,
        solutionPath,
        solutionMoves: deriveMovesFromPath(solutionPath),
        exploredCount,
        generatedCount,
        maxFrontierSize,
        trace,
      };
    }

    for (const mv of moveOrder) {
      const candidate = getCandidateNextState(current, mv.m, mv.c, config);
      if (!candidate) continue;

      const { next, move } = candidate;
      const nextK = stateKey(next);
      const safety = checkSafety(next, config);

      if (!safety.valid) {
        snapshot({
          phase: 'skip_invalid',
          activeLine: 7,
          currentState: current,
          candidateState: next,
          candidateMove: move,
          note: `Prune ${formatMoveLabel(move)} yielding ${formatStateTuple(next)} (unsafe: cannibals outnumber missionaries).`,
          solutionPath: [],
        });
        continue;
      }

      if (visited.has(nextK)) {
        snapshot({
          phase: 'skip_visited',
          activeLine: 8,
          currentState: current,
          candidateState: next,
          candidateMove: move,
          note: `Skip ${formatMoveLabel(move)} yielding ${formatStateTuple(next)} (already visited).`,
          solutionPath: [],
        });
        continue;
      }

      visited.add(nextK);
      stateLookup.set(nextK, next);
      parentMap[nextK] = currentK;
      const nextDepth = (depthMap.get(currentK) ?? 0) + 1;
      depthMap.set(nextK, nextDepth);
      const entry = makeEntry(next, nextDepth);
      frontier.push(entry);
      generatedCount += 1;
      if (frontier.length > maxFrontierSize) maxFrontierSize = frontier.length;

      snapshot({
        phase: 'enqueue',
        activeLine: 10,
        currentState: current,
        candidateState: next,
        candidateMove: move,
        note:
          algorithm === 'astar'
            ? `Enqueue ${formatMoveLabel(move)} to ${formatStateTuple(next)} (g=${entry.depth}, h=${entry.heuristic}, f=${entry.fScore}).`
            : `Enqueue ${formatMoveLabel(move)} to ${formatStateTuple(next)} at depth ${entry.depth}.`,
        solutionPath: [],
      });
    }
  }

  snapshot({
    phase: 'unsolvable',
    activeLine: 11,
    currentState: null,
    candidateState: null,
    candidateMove: null,
    note: `Frontier exhausted. No valid crossing sequence solves ${config.totalMissionaries}M/${config.totalCannibals}C with boat capacity ${config.boatCapacity}.`,
    solutionPath: [],
  });

  return {
    algorithm,
    solved: false,
    solutionPath: [],
    solutionMoves: [],
    exploredCount,
    generatedCount,
    maxFrontierSize,
    trace,
  };
}

export function findShortestHint(
  state: RiverState,
  config: PuzzleConfig
): { nextState: RiverState; move: CrossingMove; remainingMoves: number } | null {
  if (isGoalState(state)) return null;
  if (!checkSafety(state, config).valid) return null;
  const result = runSearchAlgorithm(config, 'bfs', state);
  if (!result.solved || result.solutionPath.length < 2) return null;
  return {
    nextState: result.solutionPath[1],
    move: result.solutionMoves[0],
    remainingMoves: result.solutionPath.length - 1,
  };
}

export function buildStateSpaceGraph(config: PuzzleConfig): StateSpaceGraph {
  const start = createInitialState(config);
  const startK = stateKey(start);
  const bfsResult = runSearchAlgorithm(config, 'bfs');
  const optimalIndexMap = new Map<string, number>();
  bfsResult.solutionPath.forEach((s, idx) => optimalIndexMap.set(stateKey(s), idx));

  const optimalEdgeSet = new Set<string>();
  for (let i = 1; i < bfsResult.solutionPath.length; i++) {
    optimalEdgeSet.add(`${stateKey(bfsResult.solutionPath[i - 1])}->${stateKey(bfsResult.solutionPath[i])}`);
  }

  const moves = generateBoatMoves(config.boatCapacity);
  const nodesMap = new Map<string, GraphNode>();
  const edgesMap = new Map<string, GraphEdge>();

  const queue: { state: RiverState; depth: number }[] = [{ state: start, depth: 0 }];
  nodesMap.set(startK, {
    key: startK,
    state: start,
    valid: true,
    depth: 0,
    layerIndex: 0,
    isStart: true,
    isGoal: isGoalState(start),
    onOptimalPath: optimalIndexMap.has(startK),
    optimalStepIndex: optimalIndexMap.get(startK) ?? -1,
    heuristic: heuristicCost(start, config),
  });

  while (queue.length > 0) {
    const { state, depth } = queue.shift()!;
    const fromK = stateKey(state);

    for (const mv of moves) {
      const candidate = getCandidateNextState(state, mv.m, mv.c, config);
      if (!candidate) continue;
      const { next, move } = candidate;
      const toK = stateKey(next);
      const safety = checkSafety(next, config);

      if (!safety.valid) continue;

      if (!nodesMap.has(toK)) {
        nodesMap.set(toK, {
          key: toK,
          state: next,
          valid: true,
          depth: depth + 1,
          layerIndex: 0,
          isStart: toK === startK,
          isGoal: isGoalState(next),
          onOptimalPath: optimalIndexMap.has(toK),
          optimalStepIndex: optimalIndexMap.get(toK) ?? -1,
          heuristic: heuristicCost(next, config),
        });
        queue.push({ state: next, depth: depth + 1 });
      }

      const edgeKey = `${fromK}->${toK}`;
      if (!edgesMap.has(edgeKey)) {
        edgesMap.set(edgeKey, {
          from: fromK,
          to: toK,
          move,
          valid: true,
          onOptimalPath: optimalEdgeSet.has(edgeKey),
        });
      }
    }
  }

  // Assign clean layerIndex ordering within each depth layer so optimal path sits centered
  const byDepth = new Map<number, GraphNode[]>();
  let maxDepth = 0;
  nodesMap.forEach((node) => {
    if (node.depth > maxDepth) maxDepth = node.depth;
    const list = byDepth.get(node.depth) ?? [];
    list.push(node);
    byDepth.set(node.depth, list);
  });

  byDepth.forEach((list) => {
    list.sort((a, b) => {
      if (a.onOptimalPath !== b.onOptimalPath) return a.onOptimalPath ? -1 : 1;
      if (a.state.mLeft !== b.state.mLeft) return b.state.mLeft - a.state.mLeft;
      return b.state.cLeft - a.state.cLeft;
    });
    list.forEach((node, idx) => {
      node.layerIndex = idx;
    });
  });

  return {
    nodes: Array.from(nodesMap.values()),
    edges: Array.from(edgesMap.values()),
    maxDepth,
  };
}
