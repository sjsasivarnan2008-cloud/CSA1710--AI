import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PUZZLE_PRESETS,
  buildStateSpaceGraph,
  checkSafety,
  createInitialState,
  findShortestHint,
  getCandidateNextState,
  isGoalState,
  runSearchAlgorithm,
  type PuzzleConfig,
} from './solver';

test('classic 3M 3C BFS finds optimal 11-move valid solution', () => {
  const classic = PUZZLE_PRESETS.find((p) => p.id === 'classic')!;
  const result = runSearchAlgorithm(classic, 'bfs');

  assert.equal(result.solved, true);
  assert.equal(result.solutionMoves.length, 11);
  assert.equal(result.solutionPath.length, 12);
  assert.equal(isGoalState(result.solutionPath[result.solutionPath.length - 1]), true);

  for (const state of result.solutionPath) {
    assert.equal(checkSafety(state, classic).valid, true);
  }
});

test('warmup 2M 2C BFS finds optimal 5-move valid solution', () => {
  const warmup = PUZZLE_PRESETS.find((p) => p.id === 'warmup')!;
  const result = runSearchAlgorithm(warmup, 'bfs');

  assert.equal(result.solved, true);
  assert.equal(result.solutionMoves.length, 5);
  for (const state of result.solutionPath) {
    assert.equal(checkSafety(state, warmup).valid, true);
  }
});

test('extended 4M 4C (3-seat boat) BFS, DFS, and A* all find valid solutions', () => {
  const extended = PUZZLE_PRESETS.find((p) => p.id === 'extended')!;
  const bfs = runSearchAlgorithm(extended, 'bfs');
  const dfs = runSearchAlgorithm(extended, 'dfs');
  const astar = runSearchAlgorithm(extended, 'astar');

  assert.equal(bfs.solved, true);
  assert.equal(dfs.solved, true);
  assert.equal(astar.solved, true);
  assert.equal(astar.solutionMoves.length, bfs.solutionMoves.length);
  assert.ok(dfs.solutionMoves.length >= bfs.solutionMoves.length);
  assert.ok(astar.exploredCount <= bfs.exploredCount);
});

test('checkSafety flags bank violations with explicit reason', () => {
  const classic = PUZZLE_PRESETS[0];
  const badLeft = checkSafety({ mLeft: 1, cLeft: 2, boat: 'L' }, classic);
  assert.equal(badLeft.valid, false);
  assert.deepEqual(badLeft.violatedBanks, ['L']);
  assert.ok(badLeft.reason?.includes('left bank'));

  const badRight = checkSafety({ mLeft: 2, cLeft: 1, boat: 'R' }, classic);
  assert.equal(badRight.valid, false);
  assert.deepEqual(badRight.violatedBanks, ['R']);
  assert.ok(badRight.reason?.includes('right bank'));

  // Zero missionaries on a bank with cannibals is safe
  const safeZeroM = checkSafety({ mLeft: 0, cLeft: 3, boat: 'L' }, classic);
  assert.equal(safeZeroM.valid, true);
});

test('impossible 4M 4C with 2-seat boat cleanly reports unsolvable', () => {
  const impossible: PuzzleConfig = {
    id: 'impossible',
    label: '4M · 4C (2-seat)',
    shortLabel: '4M · 4C',
    description: 'Unsolvable configuration',
    totalMissionaries: 4,
    totalCannibals: 4,
    boatCapacity: 2,
  };
  const result = runSearchAlgorithm(impossible, 'bfs');
  assert.equal(result.solved, false);
  assert.equal(result.solutionPath.length, 0);
  assert.equal(result.trace[result.trace.length - 1].phase, 'unsolvable');
});

test('findShortestHint returns valid next step from mid-game state', () => {
  const classic = PUZZLE_PRESETS[0];
  const start = createInitialState(classic);
  const hint = findShortestHint(start, classic);
  assert.ok(hint !== null);
  assert.equal(hint.remainingMoves, 11);
  assert.equal(checkSafety(hint.nextState, classic).valid, true);

  const afterMove = getCandidateNextState(start, 0, 2, classic);
  assert.ok(afterMove !== null);
  const nextHint = findShortestHint(afterMove.next, classic);
  assert.ok(nextHint !== null);
  assert.equal(nextHint.remainingMoves, 10);
});

test('buildStateSpaceGraph builds connected valid graph including goal and optimal path', () => {
  const classic = PUZZLE_PRESETS[0];
  const graph = buildStateSpaceGraph(classic);
  const startNode = graph.nodes.find((n) => n.isStart);
  const goalNode = graph.nodes.find((n) => n.isGoal);

  assert.ok(startNode);
  assert.ok(goalNode);
  assert.equal(graph.maxDepth >= 11, true);
  assert.equal(graph.nodes.filter((n) => n.onOptimalPath).length, 12);
  assert.equal(graph.edges.filter((e) => e.onOptimalPath).length, 11);
});
