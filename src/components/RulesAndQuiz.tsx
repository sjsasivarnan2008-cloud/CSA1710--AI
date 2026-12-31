import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, RotateCcw, XCircle } from 'lucide-react';
import { type PuzzleConfig } from '../logic/solver';

interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    prompt:
      'In the classic 3M · 3C problem with a 2-seat boat, what is the minimum number of river crossings required?',
    options: ['9 crossings', '11 crossings', '13 crossings', '15 crossings'],
    correctIndex: 1,
    explanation:
      'Breadth-First Search guarantees the shortest valid sequence is exactly 11 crossings because each trip moves at least 1 and at most 2 people.',
  },
  {
    id: 'q2',
    prompt: 'Which safety rule makes the state (0, 3, L) legal on the left bank?',
    options: [
      'Cannibals cannot outnumber missionaries unless there are zero missionaries on that bank.',
      'The boat is on the left bank, so everyone stays protected.',
      'Three cannibals together automatically count as one group.',
      'It is only legal during the final crossing.',
    ],
    correctIndex: 0,
    explanation:
      'The constraint equation is (M = 0 or M ≥ C) on both banks. When zero missionaries are present on a bank, cannibals cannot outnumber them.',
  },
  {
    id: 'q3',
    prompt:
      'Why does BFS guarantee an optimal (shortest) solution for Missionaries and Cannibals while DFS does not?',
    options: [
      'BFS uses a heuristic function that guesses the goal.',
      'BFS explores states in increasing depth order, and every river crossing has equal cost 1.',
      'DFS cannot track visited states to avoid loops.',
      'BFS uses less memory than DFS on large graphs.',
    ],
    correctIndex: 1,
    explanation:
      'Because every move has uniform step cost 1, BFS expands all states at depth d before depth d+1, so the first time it pops (0, 0, R) is guaranteed optimal.',
  },
];

const QUIZ_STORAGE_KEY = 'river_crossing_quiz_v1';

interface RulesAndQuizProps {
  config: PuzzleConfig;
}

export const RulesAndQuiz: React.FC<RulesAndQuizProps> = ({ config }) => {
  const [answers, setAnswers] = useState<Record<string, number>>(() => {
    try {
      const saved = window.localStorage.getItem(QUIZ_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(answers));
    } catch {
      // Ignore storage errors
    }
  }, [answers]);

  const answeredCount = Object.keys(answers).length;
  const correctCount = QUIZ_QUESTIONS.filter((q) => answers[q.id] === q.correctIndex).length;

  const handleCopyLink = async () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('puzzle', config.id);
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="rules" className="scroll-mt-20 py-14 border-t border-[#E2E8F0]">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14">
        {/* Formal Problem Formulation */}
        <div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
            Formal AI Formulation
          </h2>
          <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#475569]">
            Missionaries and Cannibals is a standard benchmark in introductory artificial
            intelligence for modeling state-space search with hard constraints.
          </p>

          <dl className="mt-6 divide-y divide-[#E2E8F0] border-y border-[#E2E8F0] text-sm">
            <div className="grid grid-cols-[120px_1fr] gap-4 py-3.5">
              <dt className="font-medium text-[#334155]">State tuple</dt>
              <dd className="text-[#475569]">
                <span className="font-mono text-[13px] text-[#0F172A]">(M_L, C_L, B)</span> — count
                of missionaries and cannibals on the left bank plus boat side{' '}
                <span className="font-mono text-[13px] text-[#0F172A]">B ∈ &#123;L, R&#125;</span>.
              </dd>
            </div>
            <div className="grid grid-cols-[120px_1fr] gap-4 py-3.5">
              <dt className="font-medium text-[#334155]">Start &amp; goal</dt>
              <dd className="font-mono text-[13px] text-[#0F172A] tabular-nums">
                ({config.totalMissionaries}, {config.totalCannibals}, L) → (0, 0, R)
              </dd>
            </div>
            <div className="grid grid-cols-[120px_1fr] gap-4 py-3.5">
              <dt className="font-medium text-[#334155]">Safety rule</dt>
              <dd className="text-[#475569]">
                On both banks, <span className="font-mono text-[13px] text-[#0F172A]">M = 0 ∨ M ≥ C</span>.
                If cannibals ever outnumber missionaries on either shore, that state is pruned.
              </dd>
            </div>
            <div className="grid grid-cols-[120px_1fr] gap-4 py-3.5">
              <dt className="font-medium text-[#334155]">Boat rule</dt>
              <dd className="text-[#475569]">
                At least 1 and at most {config.boatCapacity} people must board each crossing; the
                boat cannot travel empty.
              </dd>
            </div>
            <div className="grid grid-cols-[120px_1fr] gap-4 py-3.5">
              <dt className="font-medium text-[#334155]">Step cost</dt>
              <dd className="text-[#475569]">
                1 per river crossing. Uniform cost ensures BFS and admissible A* both find optimal
                solutions.
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                  Activity link copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy shareable link
                </>
              )}
            </button>
            <span className="text-xs text-[#64748B]">
              Includes the current {config.shortLabel} preset in the URL.
            </span>
          </div>
        </div>

        {/* Interactive Classroom Check Quiz */}
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
            <div>
              <h3 className="text-lg font-semibold text-[#0F172A]">Quick Concept Check</h3>
              <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                {answeredCount} of {QUIZ_QUESTIONS.length} answered · {correctCount} correct
              </p>
            </div>
            {answeredCount > 0 && (
              <button
                type="button"
                onClick={() => setAnswers({})}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Retake
              </button>
            )}
          </div>

          <div className="mt-5 space-y-6">
            {QUIZ_QUESTIONS.map((q, qIdx) => {
              const selected = answers[q.id];
              const hasAnswered = selected !== undefined;
              const isCorrect = selected === q.correctIndex;

              return (
                <fieldset key={q.id} className="space-y-2.5">
                  <legend className="text-sm font-medium leading-snug text-[#0F172A]">
                    {qIdx + 1}. {q.prompt}
                  </legend>
                  <div className="space-y-1.5">
                    {q.options.map((opt, optIdx) => {
                      const picked = selected === optIdx;
                      const showRight = hasAnswered && optIdx === q.correctIndex;
                      const showWrong = picked && !isCorrect;

                      let btnStyle =
                        'border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F8FAFC]';
                      if (showRight) {
                        btnStyle = 'border-[#047857] bg-[#ECFDF5] text-[#065F46] font-medium';
                      } else if (showWrong) {
                        btnStyle = 'border-[#B91C1C] bg-[#FEF2F2] text-[#991B1B] font-medium';
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [q.id]: optIdx,
                            }))
                          }
                          className={`w-full flex items-center justify-between gap-2 rounded-lg border px-3.5 py-2 text-left text-xs sm:text-[13px] transition-colors cursor-pointer ${btnStyle}`}
                        >
                          <span>{opt}</span>
                          {showRight && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
                          )}
                          {showWrong && (
                            <XCircle className="h-4 w-4 shrink-0 text-[#B91C1C]" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {hasAnswered && (
                    <p className="text-xs leading-relaxed text-[#475569] pt-0.5">
                      <strong className={isCorrect ? 'text-[#047857]' : 'text-[#B91C1C]'}>
                        {isCorrect ? 'Correct.' : 'Not quite.'}
                      </strong>{' '}
                      {q.explanation}
                    </p>
                  )}
                </fieldset>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
