import React, { useEffect, useMemo, useState } from 'react';
import {
  Atom,
  BookOpen,
  Calculator,
  Check,
  Copy,
  Delete,
  Grid3X3,
  History,
  MessageSquare,
  Puzzle,
  RotateCcw,
  Search,
  Sigma,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CONSTANTS,
  FORMULA_SHEET,
  GEOMETRY_SHAPES,
  PHYSICS_EQUATIONS,
  UNIT_SHORTCUTS,
  computeDefiniteIntegral,
  computeDerivative,
  computeStatistics,
  convertBase,
  evaluateExpression,
  formatNum,
  gcdTwo,
  isPrimeNumber,
  lcmTwo,
  primeFactorize,
  solveEquationRoots,
  solveLinear2x2,
  solveLinear3x3,
  solveQuadratic,
  type AngleMode,
  type GeometryShapeId,
  type PhysicsCategory,
  type PhysicsSolveOutput,
} from '../lib/mathPhysicsSolvers.ts';
import {
  SUDOKU_SAMPLES,
  emptySudokuGrid,
  generateMagicSquare,
  predictSequence,
  solveSudoku,
  solveTargetNumbers,
  unscrambleLetters,
  type SudokuGrid,
} from '../lib/puzzleSolvers.ts';

type CalcTab = 'scientific' | 'math' | 'physics' | 'puzzles';
type MathTool = 'quadratic' | 'linear' | 'roots' | 'calculus' | 'geometry' | 'stats' | 'number' | 'formulas';
type PuzzleTool = 'sudoku' | 'target24' | 'sequence' | 'magic' | 'anagram' | 'riddle';

interface HistoryEntry {
  id: string;
  expr: string;
  result: string;
  mode: AngleMode;
  at: string;
}

const HISTORY_KEY = 'localmesh_calc_history_v1';

interface CalcViewProps {
  onAskBitu?: (prompt: string) => void;
}

function CopyButton({ value, label }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore
    }
  };
  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
    >
      {copied ? <Check className="h-3 w-3 text-teal-600 dark:text-teal-400" /> : <Copy className="h-3 w-3" />}
      {label ?? (copied ? 'Copied' : 'Copy')}
    </button>
  );
}

const SCIENTIFIC_KEYS: { label: string; insert: string; kind?: 'op' | 'fn' | 'num' | 'const' }[] = [
  { label: 'sin(', insert: 'sin(', kind: 'fn' },
  { label: 'cos(', insert: 'cos(', kind: 'fn' },
  { label: 'tan(', insert: 'tan(', kind: 'fn' },
  { label: 'π', insert: 'pi', kind: 'const' },
  { label: 'e', insert: 'e', kind: 'const' },

  { label: 'asin(', insert: 'asin(', kind: 'fn' },
  { label: 'acos(', insert: 'acos(', kind: 'fn' },
  { label: 'atan(', insert: 'atan(', kind: 'fn' },
  { label: 'ln(', insert: 'ln(', kind: 'fn' },
  { label: 'log(', insert: 'log10(', kind: 'fn' },

  { label: '√(', insert: 'sqrt(', kind: 'fn' },
  { label: 'x²', insert: '^2', kind: 'fn' },
  { label: 'xʸ', insert: '^', kind: 'fn' },
  { label: '(', insert: '(', kind: 'op' },
  { label: ')', insert: ')', kind: 'op' },

  { label: '7', insert: '7', kind: 'num' },
  { label: '8', insert: '8', kind: 'num' },
  { label: '9', insert: '9', kind: 'num' },
  { label: '÷', insert: ' / ', kind: 'op' },
  { label: 'n!', insert: '!', kind: 'fn' },

  { label: '4', insert: '4', kind: 'num' },
  { label: '5', insert: '5', kind: 'num' },
  { label: '6', insert: '6', kind: 'num' },
  { label: '×', insert: ' * ', kind: 'op' },
  { label: '%', insert: '%', kind: 'fn' },

  { label: '1', insert: '1', kind: 'num' },
  { label: '2', insert: '2', kind: 'num' },
  { label: '3', insert: '3', kind: 'num' },
  { label: '−', insert: ' - ', kind: 'op' },
  { label: 'Ans', insert: 'Ans', kind: 'const' },

  { label: '0', insert: '0', kind: 'num' },
  { label: '.', insert: '.', kind: 'num' },
  { label: ',', insert: ',', kind: 'fn' },
  { label: '+', insert: ' + ', kind: 'op' },
  { label: 'nCr(', insert: 'nCr(', kind: 'fn' },
];

export function CalcView({ onAskBitu }: CalcViewProps) {
  const [activeTab, setActiveTab] = useState<CalcTab>('scientific');

  // --- Scientific state ---
  const [expr, setExpr] = useState('');
  const [angleMode, setAngleMode] = useState<AngleMode>('DEG');
  const [lastAns, setLastAns] = useState<number>(0);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evalDisplay, setEvalDisplay] = useState<string>('');
  const [history, setHistory] = useState<HistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? (parsed as HistoryEntry[]).slice(0, 40) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 40)));
    } catch {
      // ignore
    }
  }, [history]);

  const livePreview = useMemo(() => {
    if (!expr.trim()) return null;
    return evaluateExpression(expr, angleMode, lastAns);
  }, [expr, angleMode, lastAns]);

  const handleEvaluate = (overrideExpr?: string) => {
    const target = (overrideExpr ?? expr).trim();
    if (!target) return;
    const res = evaluateExpression(target, angleMode, lastAns);
    if (!res.ok) {
      setEvalError(res.error ?? 'Invalid expression');
      return;
    }
    setEvalError(null);
    const valStr = res.value ?? '';
    setEvalDisplay(valStr);
    if (res.numericValue !== undefined && Number.isFinite(res.numericValue)) {
      setLastAns(res.numericValue);
    }
    setHistory((prev) => [
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, expr: target, result: valStr, mode: angleMode, at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
      ...prev.filter((h) => h.expr !== target || h.result !== valStr),
    ].slice(0, 40));
  };

  // --- Math & Calculus state ---
  const [mathTool, setMathTool] = useState<MathTool>('quadratic');
  // Quadratic
  const [qa, setQa] = useState('1');
  const [qb, setQb] = useState('-5');
  const [qc, setQc] = useState('6');
  const quadRes = useMemo(() => solveQuadratic(Number(qa), Number(qb), Number(qc)), [qa, qb, qc]);
  // Linear
  const [linSize, setLinSize] = useState<2 | 3>(2);
  const [lin2, setLin2] = useState(['2', '1', '5', '1', '-1', '1']);
  const [lin3, setLin3] = useState([
    ['2', '1', '-1', '8'],
    ['-3', '-1', '2', '-11'],
    ['-2', '1', '2', '-3'],
  ]);
  const linRes = useMemo(() => {
    if (linSize === 2) {
      const nums = lin2.map(Number);
      return solveLinear2x2(nums[0], nums[1], nums[2], nums[3], nums[4], nums[5]);
    }
    return solveLinear3x3(lin3.map((r) => r.map(Number)));
  }, [linSize, lin2, lin3]);
  // Root finder
  const [rootEq, setRootEq] = useState('x^3 - 6*x^2 + 11*x - 6 = 0');
  const [rootMin, setRootMin] = useState('-50');
  const [rootMax, setRootMax] = useState('50');
  const rootRes = useMemo(() => {
    const parsedMin = rootMin.trim() === '' ? NaN : Number(rootMin);
    const parsedMax = rootMax.trim() === '' ? NaN : Number(rootMax);
    return solveEquationRoots(
      rootEq,
      Number.isFinite(parsedMin) ? parsedMin : -100,
      Number.isFinite(parsedMax) ? parsedMax : 100
    );
  }, [rootEq, rootMin, rootMax]);
  // Calculus
  const [calcExpr, setCalcExpr] = useState('x^3 + 2*x^2 - 5*x');
  const [derivAtX, setDerivAtX] = useState('2');
  const [intA, setIntA] = useState('0');
  const [intB, setIntB] = useState('3');
  const derivRes = useMemo(
    () => computeDerivative(calcExpr, 'x', derivAtX.trim() === '' ? undefined : Number(derivAtX)),
    [calcExpr, derivAtX]
  );
  const intRes = useMemo(() => computeDefiniteIntegral(calcExpr, Number(intA), Number(intB)), [calcExpr, intA, intB]);
  // Geometry
  const [shapeId, setShapeId] = useState<GeometryShapeId>('circle');
  const [shapeVals, setShapeVals] = useState<Record<string, string>>({ r: '7', l: '12', w: '5', a: '3', b: '4', c: '7', h: '10' });
  const activeShape = useMemo(() => GEOMETRY_SHAPES.find((s) => s.id === shapeId) ?? GEOMETRY_SHAPES[0], [shapeId]);
  const geoResults = useMemo(() => {
    const numeric: Record<string, number> = {};
    for (const f of activeShape.fields) {
      numeric[f.key] = Number(shapeVals[f.key] ?? f.defaultVal);
    }
    return activeShape.compute(numeric);
  }, [activeShape, shapeVals]);
  // Stats
  const [statsInput, setStatsInput] = useState('12, 15, 18, 18, 22, 27, 30');
  const statsRes = useMemo(() => computeStatistics(statsInput), [statsInput]);
  // Number theory & Base converter
  const [numA, setNumA] = useState('84');
  const [numB, setNumB] = useState('36');
  const [baseInput, setBaseInput] = useState('255');
  const [fromBase, setFromBase] = useState<2 | 8 | 10 | 16>(10);
  const baseRes = useMemo(() => convertBase(baseInput, fromBase), [baseInput, fromBase]);
  // Formula sheet filter
  const [formulaQuery, setFormulaQuery] = useState('');
  const filteredFormulas = useMemo(() => {
    const q = formulaQuery.trim().toLowerCase();
    if (!q) return FORMULA_SHEET;
    return FORMULA_SHEET.filter(
      (f) => f.name.toLowerCase().includes(q) || f.category.toLowerCase().includes(q) || f.formula.toLowerCase().includes(q) || f.note.toLowerCase().includes(q)
    );
  }, [formulaQuery]);

  // --- Physics state ---
  const [physCat, setPhysCat] = useState<PhysicsCategory | 'All'>('All');
  const [physSearch, setPhysSearch] = useState('');
  const [physEqId, setPhysEqId] = useState(PHYSICS_EQUATIONS[0].id);
  const [physInputs, setPhysInputs] = useState<Record<string, string>>({ u: '0', a: '9.8', t: '3' });
  const [physOut, setPhysOut] = useState<PhysicsSolveOutput | null>(null);

  const filteredPhysEqs = useMemo(() => {
    const q = physSearch.trim().toLowerCase();
    return PHYSICS_EQUATIONS.filter((eq) => {
      if (physCat !== 'All' && eq.category !== physCat) return false;
      if (!q) return true;
      return eq.name.toLowerCase().includes(q) || eq.formula.toLowerCase().includes(q) || eq.category.toLowerCase().includes(q);
    });
  }, [physCat, physSearch]);

  const activePhysEq = useMemo(
    () => PHYSICS_EQUATIONS.find((eq) => eq.id === physEqId) ?? PHYSICS_EQUATIONS[0],
    [physEqId]
  );

  const handleSelectPhysEq = (id: string) => {
    setPhysEqId(id);
    setPhysInputs({});
    setPhysOut(null);
  };

  const handleSolvePhysics = () => {
    const parsed: Partial<Record<string, number>> = {};
    for (const v of activePhysEq.vars) {
      const raw = (physInputs[v.key] ?? '').trim();
      if (raw !== '') {
        const num = Number(raw);
        parsed[v.key] = Number.isFinite(num) ? num : NaN;
      }
    }
    setPhysOut(activePhysEq.solve(parsed));
  };

  // --- Puzzles state ---
  const [puzzleTool, setPuzzleTool] = useState<PuzzleTool>('sudoku');
  const [sudokuGrid, setSudokuGrid] = useState<SudokuGrid>(() => SUDOKU_SAMPLES[0].grid.map((r) => [...r]));
  const [sudokuFixed, setSudokuFixed] = useState<boolean[][]>(() =>
    SUDOKU_SAMPLES[0].grid.map((r) => r.map((v) => v !== 0))
  );
  const [sudokuMsg, setSudokuMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [targetNums, setTargetNums] = useState('3, 3, 8, 8');
  const [targetGoal, setTargetGoal] = useState('24');
  const targetRes = useMemo(() => {
    const nums = targetNums.split(/[\s,;]+/).filter(Boolean).map(Number);
    return solveTargetNumbers(nums, Number(targetGoal));
  }, [targetNums, targetGoal]);

  const [seqInput, setSeqInput] = useState('2, 6, 12, 20, 30');
  const seqRes = useMemo(() => predictSequence(seqInput), [seqInput]);

  const [magicSize, setMagicSize] = useState<3 | 4 | 5>(3);
  const magicRes = useMemo(() => generateMagicSquare(magicSize), [magicSize]);

  const [anagramInput, setAnagramInput] = useState('silent');
  const anagramRes = useMemo(() => unscrambleLetters(anagramInput), [anagramInput]);

  const [riddlePrompt, setRiddlePrompt] = useState('');

  const handleLoadSudoku = (idx: number) => {
    const g = SUDOKU_SAMPLES[idx].grid.map((r) => [...r]);
    setSudokuGrid(g);
    setSudokuFixed(g.map((r) => r.map((v) => v !== 0)));
    setSudokuMsg(null);
  };

  const handleClearSudoku = () => {
    setSudokuGrid(emptySudokuGrid());
    setSudokuFixed(Array.from({ length: 9 }, () => Array<boolean>(9).fill(false)));
    setSudokuMsg(null);
  };

  const handleSolveSudoku = () => {
    const res = solveSudoku(sudokuGrid);
    if (!res.ok || !res.solution) {
      setSudokuMsg({ ok: false, text: res.error ?? 'Could not solve Sudoku.' });
      return;
    }
    setSudokuGrid(res.solution);
    setSudokuMsg({ ok: true, text: `Solved in ${res.elapsedMs} ms.` });
  };

  const inputCls =
    'w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 px-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none tabular-nums';
  const cardCls =
    'rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] p-4';

  const insertIntoCalc = (snippet: string) => {
    setExpr((prev) => `${prev}${snippet}`);
    setEvalError(null);
  };

  const askBituProblem = (text: string) => {
    if (!onAskBitu || !text.trim()) return;
    onAskBitu(text.trim());
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto mesh-scroll bg-[#F7F8FA] dark:bg-[#0B0F13]">
      <div className="mx-auto w-full max-w-5xl px-3 sm:px-6 py-4 sm:py-6 space-y-4 pb-10">
        {/* Top segmented tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Smart Calculator &amp; Solvers
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              100% local offline engine for scientific math, calculus, physics equations, and puzzles.
            </p>
          </div>
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 p-1 shrink-0">
            {(
              [
                { id: 'scientific', label: 'Calc', icon: Calculator },
                { id: 'math', label: 'Math', icon: Sigma },
                { id: 'physics', label: 'Physics', icon: Atom },
                { id: 'puzzles', label: 'Puzzles', icon: Puzzle },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#131920] text-[#0F766E] dark:text-teal-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ===================== SCIENTIFIC TAB ===================== */}
        {activeTab === 'scientific' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className={`lg:col-span-2 ${cardCls} space-y-3`}>
              {/* Display */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F13] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAngleMode((m) => (m === 'DEG' ? 'RAD' : 'DEG'))}
                      className="rounded-md bg-[#0F766E]/10 dark:bg-teal-500/15 px-2 py-0.5 text-[11px] font-bold text-[#0F766E] dark:text-teal-300 cursor-pointer"
                    >
                      {angleMode}
                    </button>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      Ans = {formatNum(lastAns, 6)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(evalDisplay || (livePreview?.ok && livePreview.value)) && (
                      <CopyButton value={evalDisplay || livePreview?.value || ''} />
                    )}
                    {onAskBitu && expr.trim() && (
                      <button
                        type="button"
                        onClick={() => askBituProblem(`Solve step by step (${angleMode} mode): ${expr}`)}
                        className="inline-flex items-center gap-1 rounded-md border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 px-2 py-1 text-[11px] font-medium text-[#0F766E] dark:text-teal-300 cursor-pointer"
                      >
                        <MessageSquare className="h-3 w-3" />
                        Ask Bitu
                      </button>
                    )}
                  </div>
                </div>

                <input
                  value={expr}
                  onChange={(e) => {
                    setExpr(e.target.value);
                    setEvalError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleEvaluate();
                    }
                  }}
                  placeholder="Try: sin(30) + sqrt(16), 100 km/h to m/s, 5! / nCr(5,2)"
                  className="w-full bg-transparent text-lg sm:text-xl font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none tabular-nums"
                />

                <div className="flex min-h-[28px] items-center justify-end text-right font-mono tabular-nums">
                  {evalError ? (
                    <span className="text-xs text-red-600 dark:text-red-400">{evalError}</span>
                  ) : livePreview?.ok ? (
                    <span className="text-xl sm:text-2xl font-bold text-[#0F766E] dark:text-teal-400">
                      = {livePreview.value}
                    </span>
                  ) : evalDisplay ? (
                    <span className="text-xl sm:text-2xl font-bold text-[#0F766E] dark:text-teal-400">
                      = {evalDisplay}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">Supports trig, logs, factorials, matrices, complex &amp; unit conversions</span>
                  )}
                </div>
              </div>

              {/* Action row */}
              <div className="grid grid-cols-5 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setExpr('');
                    setEvalDisplay('');
                    setEvalError(null);
                  }}
                  className="min-h-[42px] rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-xs font-bold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/60 cursor-pointer"
                >
                  AC
                </button>
                <button
                  type="button"
                  onClick={() => setExpr((prev) => prev.slice(0, -1))}
                  aria-label="Backspace"
                  className="min-h-[42px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <Delete className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertIntoCalc('abs(')}
                  className="min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  |x|
                </button>
                <button
                  type="button"
                  onClick={() => insertIntoCalc('cbrt(')}
                  className="min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  ∛x
                </button>
                <button
                  type="button"
                  onClick={() => handleEvaluate()}
                  className="min-h-[42px] rounded-lg bg-[#0F766E] hover:bg-[#0D655E] text-base font-bold text-white cursor-pointer"
                >
                  =
                </button>
              </div>

              {/* Scientific keypad */}
              <div className="grid grid-cols-5 gap-1.5">
                {SCIENTIFIC_KEYS.map((k) => {
                  const style =
                    k.kind === 'num'
                      ? 'bg-slate-50 dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 font-semibold border-slate-200 dark:border-slate-700/80'
                      : k.kind === 'op'
                      ? 'bg-teal-50 dark:bg-teal-950/40 text-[#0F766E] dark:text-teal-300 font-bold border-teal-200/80 dark:border-teal-900/70'
                      : k.kind === 'const'
                      ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 font-semibold border-amber-200/80 dark:border-amber-900/60'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-medium border-slate-200 dark:border-slate-800';
                  return (
                    <button
                      key={k.label}
                      type="button"
                      onClick={() => insertIntoCalc(k.insert)}
                      className={`min-h-[42px] rounded-lg border text-xs sm:text-sm hover:opacity-85 active:scale-[0.98] transition cursor-pointer tabular-nums ${style}`}
                    >
                      {k.label}
                    </button>
                  );
                })}
              </div>

              {/* Unit conversion shortcuts */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  Quick unit conversions
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {UNIT_SHORTCUTS.map((u) => (
                    <button
                      key={u.label}
                      type="button"
                      onClick={() => {
                        setExpr(u.expr);
                        handleEvaluate(u.expr);
                      }}
                      className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:border-[#0F766E] hover:text-[#0F766E] dark:hover:text-teal-400 cursor-pointer"
                    >
                      {u.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* History Sidebar */}
            <div className={`${cardCls} flex flex-col max-h-[540px]`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <History className="h-3.5 w-3.5 text-[#0F766E] dark:text-teal-400" />
                  History ({history.length})
                </div>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear
                  </button>
                )}
              </div>
              {history.length === 0 ? (
                <div className="flex-1 flex items-center justify-center py-8 text-xs text-slate-400 text-center">
                  Press = to save calculations locally for quick reuse.
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto mesh-scroll space-y-1.5 pr-1">
                  {history.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        setExpr(h.expr);
                        setEvalDisplay(h.result);
                        setEvalError(null);
                      }}
                      className="w-full rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-2.5 text-left hover:border-[#0F766E]/60 cursor-pointer"
                    >
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {h.expr}
                      </div>
                      <div className="flex items-center justify-between mt-0.5">
                        <span className="text-sm font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums truncate">
                          = {h.result}
                        </span>
                        <span className="text-[10px] text-slate-400 ml-2 shrink-0">{h.mode}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===================== MATH & CALCULUS TAB ===================== */}
        {activeTab === 'math' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'quadratic', label: 'Quadratic' },
                  { id: 'linear', label: 'Linear 2×2 / 3×3' },
                  { id: 'roots', label: 'Equation Roots' },
                  { id: 'calculus', label: 'Derivative & Integral' },
                  { id: 'geometry', label: 'Geometry' },
                  { id: 'stats', label: 'Statistics' },
                  { id: 'number', label: 'Primes & Bases' },
                  { id: 'formulas', label: 'Formula Sheet' },
                ] as const
              ).map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setMathTool(tool.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    mathTool === tool.id
                      ? 'border-[#0F766E] bg-[#0F766E] text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] text-slate-700 dark:text-slate-300 hover:border-slate-400'
                  }`}
                >
                  {tool.label}
                </button>
              ))}
            </div>

            {mathTool === 'quadratic' && (
              <div className={`${cardCls} space-y-4`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Quadratic Equation Solver</h2>
                    <p className="text-xs text-slate-500">ax² + bx + c = 0 (real &amp; complex roots + vertex)</p>
                  </div>
                  {onAskBitu && (
                    <button
                      type="button"
                      onClick={() => askBituProblem(`Show full derivation and graph shape for ${qa}x^2 + (${qb})x + (${qc}) = 0`)}
                      className="inline-flex items-center gap-1 rounded-lg border border-teal-200 dark:border-teal-800 px-2.5 py-1.5 text-xs font-medium text-[#0F766E] dark:text-teal-300 cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> Ask Bitu
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-medium text-slate-500 block mb-1">a (x²)</label>
                    <input type="number" step="any" value={qa} onChange={(e) => setQa(e.target.value)} className={inputCls} />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-slate-500 block mb-1">b (x)</label>
                    <input type="number" step="any" value={qb} onChange={(e) => setQb(e.target.value)} className={inputCls} />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-slate-500 block mb-1">c (const)</label>
                    <input type="number" step="any" value={qc} onChange={(e) => setQc(e.target.value)} className={inputCls} />
                  </div>
                </div>
                {quadRes.ok ? (
                  <div className="rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-900/60 p-3.5 space-y-2">
                    <div className="flex flex-wrap gap-3">
                      {quadRes.roots?.map((r) => (
                        <div key={r} className="text-base font-bold font-mono text-[#0F766E] dark:text-teal-300 tabular-nums">
                          {r}
                        </div>
                      ))}
                    </div>
                    {quadRes.vertex && (
                      <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        Vertex: ({formatNum(quadRes.vertex.x, 4)}, {formatNum(quadRes.vertex.y, 4)}) · Axis of symmetry: x = {formatNum(quadRes.axisOfSymmetry ?? 0, 4)}
                      </div>
                    )}
                    <ul className="space-y-1 text-xs font-mono text-slate-700 dark:text-slate-300 pt-1 border-t border-teal-200/60 dark:border-teal-900/50">
                      {quadRes.steps.map((s) => <li key={s}>{s}</li>)}
                    </ul>
                  </div>
                ) : (
                  <div className="text-xs text-red-600 dark:text-red-400">{quadRes.error}</div>
                )}
              </div>
            )}

            {mathTool === 'linear' && (
              <div className={`${cardCls} space-y-4`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Linear System Solver</h2>
                    <p className="text-xs text-slate-500">Solves simultaneous equations using Cramer’s rule.</p>
                  </div>
                  <div className="flex gap-1">
                    {([2, 3] as const).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setLinSize(n)}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                          linSize === n ? 'bg-[#0F766E] text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {n}×{n}
                      </button>
                    ))}
                  </div>
                </div>
                {linSize === 2 ? (
                  <div className="space-y-2">
                    {[0, 1].map((row) => (
                      <div key={row} className="grid grid-cols-3 gap-2 items-center">
                        <input type="number" step="any" value={lin2[row * 3]} onChange={(e) => setLin2((p) => p.map((v, i) => (i === row * 3 ? e.target.value : v)))} placeholder="a (x)" className={inputCls} />
                        <input type="number" step="any" value={lin2[row * 3 + 1]} onChange={(e) => setLin2((p) => p.map((v, i) => (i === row * 3 + 1 ? e.target.value : v)))} placeholder="b (y)" className={inputCls} />
                        <input type="number" step="any" value={lin2[row * 3 + 2]} onChange={(e) => setLin2((p) => p.map((v, i) => (i === row * 3 + 2 ? e.target.value : v)))} placeholder="= c" className={inputCls} />
                      </div>
                    ))}
                    <div className="text-[11px] text-slate-400">Columns: x coefficient, y coefficient, constant (= RHS)</div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {lin3.map((row, rIdx) => (
                      <div key={rIdx} className="grid grid-cols-4 gap-2">
                        {row.map((val, cIdx) => (
                          <input
                            key={cIdx}
                            type="number"
                            step="any"
                            value={val}
                            placeholder={cIdx === 3 ? '= d' : ['x', 'y', 'z'][cIdx]}
                            onChange={(e) =>
                              setLin3((prev) =>
                                prev.map((r, ri) => (ri === rIdx ? r.map((cv, ci) => (ci === cIdx ? e.target.value : cv)) : r))
                              )
                            }
                            className={inputCls}
                          />
                        ))}
                      </div>
                    ))}
                    <div className="text-[11px] text-slate-400">Columns: x, y, z, constant (= RHS)</div>
                  </div>
                )}

                {linRes.ok ? (
                  <div className="rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-900/60 p-3.5 space-y-2">
                    <div className="flex flex-wrap gap-4">
                      {linRes.values?.map((val, i) => (
                        <div key={i} className="text-base font-bold font-mono text-[#0F766E] dark:text-teal-300 tabular-nums">
                          {linRes.labels?.[i]} = {formatNum(val, 8)}
                        </div>
                      ))}
                    </div>
                    <ul className="space-y-1 text-xs font-mono text-slate-700 dark:text-slate-300 pt-1 border-t border-teal-200/60 dark:border-teal-900/50">
                      {linRes.steps.map((s) => <li key={s}>{s}</li>)}
                    </ul>
                  </div>
                ) : (
                  <div className="text-xs text-red-600 dark:text-red-400">{linRes.error}</div>
                )}
              </div>
            )}

            {mathTool === 'roots' && (
              <div className={`${cardCls} space-y-4`}>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Single-Variable Equation Root Finder</h2>
                  <p className="text-xs text-slate-500">Enter any equation in <code className="font-mono">x</code> (e.g. <code className="font-mono">cos(x) = x</code> or <code className="font-mono">x^3 - 6*x^2 + 11*x - 6 = 0</code>).</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input value={rootEq} onChange={(e) => setRootEq(e.target.value)} className={`sm:col-span-2 ${inputCls} font-mono`} />
                  <input type="number" value={rootMin} onChange={(e) => setRootMin(e.target.value)} placeholder="Min x" className={inputCls} />
                  <input type="number" value={rootMax} onChange={(e) => setRootMax(e.target.value)} placeholder="Max x" className={inputCls} />
                </div>
                {rootRes.ok ? (
                  <div className="rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-900/60 p-3.5 space-y-2">
                    {rootRes.roots.length > 0 ? (
                      <div className="flex flex-wrap gap-3">
                        {rootRes.roots.map((r, i) => (
                          <span key={i} className="text-base font-bold font-mono text-[#0F766E] dark:text-teal-300 tabular-nums">
                            x{rootRes.roots.length > 1 ? i + 1 : ''} ≈ {formatNum(r, 7)}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-600 dark:text-slate-300">No real roots found in [{rootMin}, {rootMax}].</div>
                    )}
                    <ul className="space-y-0.5 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                      {rootRes.steps.map((s) => <li key={s}>{s}</li>)}
                    </ul>
                  </div>
                ) : (
                  <div className="text-xs text-red-600 dark:text-red-400">{rootRes.error}</div>
                )}
              </div>
            )}

            {mathTool === 'calculus' && (
              <div className={`${cardCls} space-y-4`}>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Symbolic Derivative &amp; Definite Integral</h2>
                  <p className="text-xs text-slate-500">Enter a function <code className="font-mono">f(x)</code> (e.g. <code className="font-mono">sin(x) * x^2</code>, <code className="font-mono">exp(-x^2)</code>).</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-medium text-slate-500 block mb-1">f(x)</label>
                    <input value={calcExpr} onChange={(e) => setCalcExpr(e.target.value)} className={`${inputCls} font-mono`} />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-slate-500 block mb-1">Eval f′(x) at x =</label>
                    <input type="number" step="any" value={derivAtX} onChange={(e) => setDerivAtX(e.target.value)} className={inputCls} />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="text-[11px] font-medium text-slate-500 block mb-1">From a</label>
                      <input type="number" step="any" value={intA} onChange={(e) => setIntA(e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-500 block mb-1">To b</label>
                      <input type="number" step="any" value={intB} onChange={(e) => setIntB(e.target.value)} className={inputCls} />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-900/60 p-3.5 space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Derivative d/dx</div>
                    {derivRes.ok ? (
                      <>
                        <div className="text-sm font-bold font-mono text-[#0F766E] dark:text-teal-300 break-all">
                          f′(x) = {derivRes.expr}
                        </div>
                        {derivRes.atX !== undefined && (
                          <div className="text-xs font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                            f′({derivAtX}) = {derivRes.atX}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-xs text-red-600 dark:text-red-400">{derivRes.error}</div>
                    )}
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-3.5 space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Definite Integral ∫ f(x) dx</div>
                    {intRes.ok ? (
                      <>
                        <div className="text-lg font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                          ≈ {intRes.formatted}
                        </div>
                        <div className="text-[11px] text-slate-500">{intRes.steps?.[0]}</div>
                      </>
                    ) : (
                      <div className="text-xs text-red-600 dark:text-red-400">{intRes.error}</div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {mathTool === 'geometry' && (
              <div className={`${cardCls} space-y-4`}>
                <div className="flex flex-wrap gap-1.5">
                  {GEOMETRY_SHAPES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setShapeId(s.id)}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                        shapeId === s.id ? 'bg-[#0F766E] text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {activeShape.fields.map((f) => (
                    <div key={f.key}>
                      <label className="text-[11px] font-medium text-slate-500 block mb-1">{f.label}</label>
                      <input
                        type="number"
                        step="any"
                        value={shapeVals[f.key] ?? f.defaultVal}
                        onChange={(e) => setShapeVals((p) => ({ ...p, [f.key]: e.target.value }))}
                        className={inputCls}
                      />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {geoResults.map((g) => (
                    <div key={g.label} className="rounded-xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200/70 dark:border-teal-900/50 p-3">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{g.label}</div>
                      <div className="text-base font-bold font-mono text-[#0F766E] dark:text-teal-300 tabular-nums mt-0.5">{g.value}</div>
                      <div className="text-[11px] font-mono text-slate-400 mt-1">{g.formula}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {mathTool === 'stats' && (
              <div className={`${cardCls} space-y-4`}>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Statistics Calculator</h2>
                  <p className="text-xs text-slate-500">Enter numbers separated by commas or spaces.</p>
                </div>
                <textarea
                  rows={2}
                  value={statsInput}
                  onChange={(e) => setStatsInput(e.target.value)}
                  className={`${inputCls} py-2 font-mono`}
                />
                {statsRes.ok ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {[
                      ['Count', String(statsRes.count)],
                      ['Sum', formatNum(statsRes.sum ?? 0, 8)],
                      ['Mean', formatNum(statsRes.mean ?? 0, 8)],
                      ['Median', formatNum(statsRes.median ?? 0, 8)],
                      ['Mode', statsRes.mode ?? 'None'],
                      ['Range', formatNum(statsRes.range ?? 0, 8)],
                      ['Std Dev (pop)', formatNum(statsRes.popStdDev ?? 0, 8)],
                      ['Std Dev (sample)', formatNum(statsRes.sampleStdDev ?? 0, 8)],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-2.5">
                        <div className="text-[10px] uppercase tracking-wider text-slate-500">{k}</div>
                        <div className="text-sm font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">{v}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-red-600 dark:text-red-400">{statsRes.error}</div>
                )}
              </div>
            )}

            {mathTool === 'number' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className={`${cardCls} space-y-3`}>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Primes, Factors, GCD &amp; LCM</h2>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] text-slate-500 block mb-1">Number A</label>
                      <input type="number" value={numA} onChange={(e) => setNumA(e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-500 block mb-1">Number B</label>
                      <input type="number" value={numB} onChange={(e) => setNumB(e.target.value)} className={inputCls} />
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                    <div>A prime? <strong className="text-[#0F766E] dark:text-teal-400">{isPrimeNumber(Number(numA)) ? 'Yes (Prime)' : 'No'}</strong></div>
                    <div>Factors of A: <strong>{primeFactorize(Number(numA)).join(' × ') || '—'}</strong></div>
                    <div>GCD(A, B) = <strong>{gcdTwo(Number(numA), Number(numB))}</strong></div>
                    <div>LCM(A, B) = <strong>{lcmTwo(Number(numA), Number(numB))}</strong></div>
                  </div>
                </div>

                <div className={`${cardCls} space-y-3`}>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Base Converter</h2>
                  <div className="flex gap-2">
                    <select
                      value={fromBase}
                      onChange={(e) => setFromBase(Number(e.target.value) as 2 | 8 | 10 | 16)}
                      className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
                    >
                      <option value={2}>BIN (2)</option>
                      <option value={8}>OCT (8)</option>
                      <option value={10}>DEC (10)</option>
                      <option value={16}>HEX (16)</option>
                    </select>
                    <input value={baseInput} onChange={(e) => setBaseInput(e.target.value)} className={`${inputCls} font-mono`} />
                  </div>
                  {baseRes.ok ? (
                    <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
                      <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 p-2"><span className="text-slate-400 block text-[10px]">BIN</span>{baseRes.bin}</div>
                      <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 p-2"><span className="text-slate-400 block text-[10px]">OCT</span>{baseRes.oct}</div>
                      <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 p-2"><span className="text-slate-400 block text-[10px]">DEC</span>{baseRes.dec}</div>
                      <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 p-2"><span className="text-slate-400 block text-[10px]">HEX</span>{baseRes.hex}</div>
                    </div>
                  ) : (
                    <div className="text-xs text-red-600 dark:text-red-400">{baseRes.error}</div>
                  )}
                </div>
              </div>
            )}

            {mathTool === 'formulas' && (
              <div className={`${cardCls} space-y-3`}>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    value={formulaQuery}
                    onChange={(e) => setFormulaQuery(e.target.value)}
                    placeholder="Search algebra, trig, calculus, geometry, or physics formulas..."
                    className={`${inputCls} pl-8`}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredFormulas.map((f) => (
                    <div key={f.name} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{f.name}</span>
                        <span className="text-[10px] font-medium text-[#0F766E] dark:text-teal-400">{f.category}</span>
                      </div>
                      <div className="text-sm font-mono font-semibold text-slate-800 dark:text-slate-200 mt-1">{f.formula}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{f.note}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ===================== PHYSICS TAB ===================== */}
        {activeTab === 'physics' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className={`${cardCls} space-y-3 max-h-[600px] flex flex-col`}>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  value={physSearch}
                  onChange={(e) => setPhysSearch(e.target.value)}
                  placeholder="Search equations..."
                  className={`${inputCls} pl-8 text-xs`}
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {(['All', 'Kinematics', 'Force & Energy', 'Gravitation', 'Electricity', 'Waves & Optics', 'Thermo & Fluids'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPhysCat(cat)}
                    className={`rounded-md px-2 py-1 text-[10px] font-semibold cursor-pointer ${
                      physCat === cat ? 'bg-[#0F766E] text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="flex-1 overflow-y-auto mesh-scroll space-y-1 pr-1">
                {filteredPhysEqs.map((eq) => (
                  <button
                    key={eq.id}
                    type="button"
                    onClick={() => handleSelectPhysEq(eq.id)}
                    className={`w-full rounded-lg border p-2.5 text-left transition cursor-pointer ${
                      activePhysEq.id === eq.id
                        ? 'border-[#0F766E] bg-teal-50/70 dark:bg-teal-950/35'
                        : 'border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{eq.name}</div>
                    <div className="text-[11px] font-mono text-[#0F766E] dark:text-teal-400 mt-0.5">{eq.formula}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2 space-y-4">
              <div className={`${cardCls} space-y-4`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0F766E] dark:text-teal-400">
                      {activePhysEq.category}
                    </div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{activePhysEq.name}</h2>
                    <div className="text-sm font-mono text-slate-600 dark:text-slate-300 mt-0.5">{activePhysEq.formula}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPhysInputs({});
                      setPhysOut(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset
                  </button>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Leave <strong>exactly one</strong> field blank, then tap <strong>Solve missing</strong>. Scientific notation like <code className="font-mono">3e8</code> is supported.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activePhysEq.vars.map((v) => {
                    const isSolved = physOut?.ok && physOut.solvedKey === v.key;
                    return (
                      <div key={v.key}>
                        <label className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center justify-between mb-1">
                          <span>{v.label} (<span className="font-mono font-bold">{v.symbol}</span>)</span>
                          <span className="text-[11px] text-slate-400">{v.unit}</span>
                        </label>
                        <input
                          type="number"
                          step="any"
                          value={physInputs[v.key] ?? ''}
                          onChange={(e) => {
                            setPhysInputs((prev) => ({ ...prev, [v.key]: e.target.value }));
                            setPhysOut(null);
                          }}
                          placeholder="Leave blank to solve"
                          className={`${inputCls} ${isSolved ? 'border-[#0F766E] ring-1 ring-[#0F766E]' : ''}`}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleSolvePhysics}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] px-4 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Solve missing
                  </button>
                  {onAskBitu && (
                    <button
                      type="button"
                      onClick={() => {
                        const given = activePhysEq.vars
                          .filter((v) => (physInputs[v.key] ?? '').trim() !== '')
                          .map((v) => `${v.symbol} = ${physInputs[v.key]} ${v.unit}`)
                          .join(', ');
                        askBituProblem(`Solve this physics problem step by step using ${activePhysEq.name} (${activePhysEq.formula}). Given: ${given || 'none yet'}.`);
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-teal-200 dark:border-teal-800 px-3.5 text-xs font-medium text-[#0F766E] dark:text-teal-300 cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Ask Bitu step-by-step
                    </button>
                  )}
                </div>

                {physOut && (
                  physOut.ok ? (
                    <div className="rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-900/60 p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-lg font-bold font-mono text-[#0F766E] dark:text-teal-300 tabular-nums">
                          {physOut.solvedSymbol} = {physOut.formatted} {physOut.unit}
                        </div>
                        <CopyButton value={`${physOut.formatted} ${physOut.unit}`} />
                      </div>
                      <div className="text-xs font-mono text-slate-600 dark:text-slate-300">Formula: {physOut.formulaUsed}</div>
                      {physOut.steps?.map((s) => (
                        <div key={s} className="text-xs font-mono text-slate-700 dark:text-slate-300">{s}</div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 p-3 text-xs text-red-700 dark:text-red-300">
                      {physOut.error}
                    </div>
                  )
                )}
              </div>

              {/* Physical Constants */}
              <div className={`${cardCls} space-y-2.5`}>
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <BookOpen className="h-3.5 w-3.5 text-[#0F766E] dark:text-teal-400" />
                  Constants (tap to insert into Calculator)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[220px] overflow-y-auto mesh-scroll pr-1">
                  {CONSTANTS.map((c) => (
                    <button
                      key={c.symbol}
                      type="button"
                      onClick={() => {
                        insertIntoCalc(c.insert);
                        setActiveTab('scientific');
                      }}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-2.5 py-2 text-left hover:border-[#0F766E] cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                          <span className="font-mono text-[#0F766E] dark:text-teal-400 mr-1.5">{c.symbol}</span>
                          {c.name}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500 shrink-0 tabular-nums">{c.value.toExponential(3)}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================== PUZZLES TAB ===================== */}
        {activeTab === 'puzzles' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'sudoku', label: '9×9 Sudoku' },
                  { id: 'target24', label: '24-Game / Target' },
                  { id: 'sequence', label: 'Sequence Predictor' },
                  { id: 'magic', label: 'Magic Square' },
                  { id: 'anagram', label: 'Word Unscramble' },
                  { id: 'riddle', label: 'Word Puzzle (AI)' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPuzzleTool(p.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    puzzleTool === p.id
                      ? 'border-[#0F766E] bg-[#0F766E] text-white'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {puzzleTool === 'sudoku' && (
              <div className={`${cardCls} space-y-4`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">9×9 Sudoku Solver</h2>
                    <p className="text-xs text-slate-500">Type digits 1–9 into cells, then press Solve.</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SUDOKU_SAMPLES.map((s, idx) => (
                      <button
                        key={s.name}
                        type="button"
                        onClick={() => handleLoadSudoku(idx)}
                        className="rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {s.name}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={handleClearSudoku}
                      className="rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={handleSolveSudoku}
                      className="rounded-md bg-[#0F766E] hover:bg-[#0D655E] px-3.5 py-1 text-xs font-semibold text-white cursor-pointer"
                    >
                      Solve
                    </button>
                  </div>
                </div>

                <div className="mx-auto w-full max-w-[396px] overflow-hidden rounded-lg border-2 border-slate-800 dark:border-slate-300">
                  <div className="grid grid-cols-9">
                    {sudokuGrid.map((row, r) =>
                      row.map((val, c) => {
                        const thickRight = (c + 1) % 3 === 0 && c < 8;
                        const thickBottom = (r + 1) % 3 === 0 && r < 8;
                        const isClue = sudokuFixed[r][c];
                        return (
                          <input
                            key={`${r}-${c}`}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={val === 0 ? '' : String(val)}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/[^1-9]/g, '');
                              const n = raw ? Number(raw) : 0;
                              setSudokuGrid((prev) => prev.map((rw, ri) => (ri === r ? rw.map((cv, ci) => (ci === c ? n : cv)) : rw)));
                              setSudokuFixed((prev) => prev.map((rw, ri) => (ri === r ? rw.map((cv, ci) => (ci === c ? n !== 0 : cv)) : rw)));
                              setSudokuMsg(null);
                            }}
                            aria-label={`Row ${r + 1} Column ${c + 1}`}
                            className={`aspect-square w-full text-center text-sm sm:text-base font-mono focus:outline-none focus:bg-teal-100 dark:focus:bg-teal-900/50 border-r border-b border-slate-300 dark:border-slate-700 ${
                              thickRight ? 'border-r-2 border-r-slate-800 dark:border-r-slate-300' : ''
                            } ${
                              thickBottom ? 'border-b-2 border-b-slate-800 dark:border-b-slate-300' : ''
                            } ${
                              isClue
                                ? 'bg-slate-100 dark:bg-slate-800 font-bold text-slate-900 dark:text-slate-100'
                                : 'bg-white dark:bg-[#131920] font-semibold text-[#0F766E] dark:text-teal-400'
                            }`}
                          />
                        );
                      })
                    )}
                  </div>
                </div>

                {sudokuMsg && (
                  <div className={`text-center text-xs font-medium ${sudokuMsg.ok ? 'text-[#0F766E] dark:text-teal-400' : 'text-red-600 dark:text-red-400'}`}>
                    {sudokuMsg.text}
                  </div>
                )}
              </div>
            )}

            {puzzleTool === 'target24' && (
              <div className={`${cardCls} space-y-4`}>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">24-Game / Target Number Solver</h2>
                  <p className="text-xs text-slate-500">Uses +, −, ×, ÷ with parentheses to hit any target from 2–5 numbers.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="sm:col-span-2">
                    <label className="text-[11px] text-slate-500 block mb-1">Numbers (comma separated)</label>
                    <input value={targetNums} onChange={(e) => setTargetNums(e.target.value)} className={`${inputCls} font-mono`} />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">Target</label>
                    <input type="number" value={targetGoal} onChange={(e) => setTargetGoal(e.target.value)} className={inputCls} />
                  </div>
                </div>
                {targetRes.ok ? (
                  targetRes.solutions.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {targetRes.solutions.map((sol) => (
                        <div key={sol} className="rounded-lg bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/70 dark:border-teal-900/60 px-3 py-2 font-mono text-sm font-semibold text-[#0F766E] dark:text-teal-300">
                          {sol}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500">No solution found using +, −, ×, ÷.</div>
                  )
                ) : (
                  <div className="text-xs text-red-600 dark:text-red-400">{targetRes.error}</div>
                )}
              </div>
            )}

            {puzzleTool === 'sequence' && (
              <div className={`${cardCls} space-y-4`}>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Number Sequence Predictor</h2>
                  <p className="text-xs text-slate-500">Detects AP, GP, Fibonacci-like, polynomial differences, exponential steps, and linear recurrences.</p>
                </div>
                <input
                  value={seqInput}
                  onChange={(e) => setSeqInput(e.target.value)}
                  placeholder="e.g. 2, 6, 12, 20, 30"
                  className={`${inputCls} font-mono`}
                />
                {seqRes.ok ? (
                  <div className="rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-900/60 p-3.5 space-y-2">
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">{seqRes.rule}</div>
                    <div className="text-lg font-bold font-mono text-[#0F766E] dark:text-teal-300 tabular-nums">
                      Next terms: {seqRes.nextTerms?.join(', ')}
                    </div>
                    {seqRes.details?.map((d) => (
                      <div key={d} className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{d}</div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-700 dark:text-amber-300">
                    <span>{seqRes.error}</span>
                    {onAskBitu && (
                      <button
                        type="button"
                        onClick={() => askBituProblem(`Find the pattern and next 3 numbers in this sequence: ${seqInput}`)}
                        className="inline-flex items-center gap-1 rounded-md border border-teal-300 dark:border-teal-800 px-2.5 py-1 text-xs font-medium text-[#0F766E] dark:text-teal-300 cursor-pointer"
                      >
                        <MessageSquare className="h-3 w-3" /> Ask Bitu
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {puzzleTool === 'magic' && (
              <div className={`${cardCls} space-y-4`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                      <Grid3X3 className="h-4 w-4 text-[#0F766E] dark:text-teal-400" />
                      Magic Square Generator
                    </h2>
                    <p className="text-xs text-slate-500">Every row, column, and main diagonal sums to <strong>{magicRes.constant}</strong>.</p>
                  </div>
                  <div className="flex gap-1">
                    {([3, 4, 5] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setMagicSize(sz)}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                          magicSize === sz ? 'bg-[#0F766E] text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {sz}×{sz}
                      </button>
                    ))}
                  </div>
                </div>
                <div
                  className="mx-auto grid gap-1.5 max-w-[320px]"
                  style={{ gridTemplateColumns: `repeat(${magicRes.size}, minmax(0, 1fr))` }}
                >
                  {magicRes.grid.flatMap((row, r) =>
                    row.map((val, c) => (
                      <div
                        key={`${r}-${c}`}
                        className="aspect-square flex items-center justify-center rounded-lg border border-teal-200 dark:border-teal-900/70 bg-teal-50/60 dark:bg-teal-950/30 font-mono text-sm sm:text-base font-bold text-[#0F766E] dark:text-teal-300 tabular-nums"
                      >
                        {val}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {puzzleTool === 'anagram' && (
              <div className={`${cardCls} space-y-4`}>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Anagram &amp; Word Unscramble</h2>
                  <p className="text-xs text-slate-500">Offline English dictionary matcher. Use <code className="font-mono">?</code> as a wildcard letter.</p>
                </div>
                <input
                  value={anagramInput}
                  onChange={(e) => setAnagramInput(e.target.value)}
                  placeholder="e.g. silent or st?r"
                  className={`${inputCls} font-mono`}
                />
                {anagramRes.ok ? (
                  <div className="space-y-3">
                    <div>
                      <div className="text-[11px] font-semibold text-slate-500 mb-1.5">Exact matches ({anagramRes.exact.length})</div>
                      {anagramRes.exact.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {anagramRes.exact.map((w) => (
                            <span key={w} className="rounded-md bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-900 px-2.5 py-1 text-xs font-mono font-bold text-[#0F766E] dark:text-teal-300">
                              {w}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400">No exact match in built-in word list.</div>
                      )}
                    </div>
                    {anagramRes.subwords.length > 0 && (
                      <div>
                        <div className="text-[11px] font-semibold text-slate-500 mb-1.5">Smaller words</div>
                        <div className="flex flex-wrap gap-1.5">
                          {anagramRes.subwords.map((w) => (
                            <span key={w} className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-mono text-slate-700 dark:text-slate-300">
                              {w}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-red-600 dark:text-red-400">{anagramRes.error}</div>
                )}
              </div>
            )}

            {puzzleTool === 'riddle' && (
              <div className={`${cardCls} space-y-3`}>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Word Puzzles, Riddles &amp; Logic Problems</h2>
                  <p className="text-xs text-slate-500">Paste any tricky logic riddle, age puzzle, train/river problem, or multi-step physics word problem and send it to বৰ্ণিল AI for step-by-step solving.</p>
                </div>
                <textarea
                  rows={4}
                  value={riddlePrompt}
                  onChange={(e) => setRiddlePrompt(e.target.value)}
                  placeholder="Example: A train 150m long passes a pole in 15 seconds and another train traveling in the opposite direction in 12 seconds..."
                  className={`${inputCls} py-2.5`}
                />
                <button
                  type="button"
                  disabled={!onAskBitu || !riddlePrompt.trim()}
                  onClick={() => askBituProblem(`Solve this puzzle/problem step by step and clearly highlight the final answer:\n\n${riddlePrompt}`)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] disabled:opacity-40 px-4 text-xs font-semibold text-white cursor-pointer"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Solve with Bitu AI
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
