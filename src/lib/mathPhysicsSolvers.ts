import { evaluate, derivative, format, create, all } from 'mathjs';

const math = create(all, {});

export type AngleMode = 'DEG' | 'RAD';

export interface ConstantDef {
  symbol: string;
  name: string;
  value: number;
  unit: string;
  insert: string;
  category: 'math' | 'physics';
}

export const CONSTANTS: ConstantDef[] = [
  { symbol: 'π', name: 'Pi', value: Math.PI, unit: 'dimensionless', insert: 'pi', category: 'math' },
  { symbol: 'e', name: "Euler's number", value: Math.E, unit: 'dimensionless', insert: 'e', category: 'math' },
  { symbol: 'φ', name: 'Golden ratio', value: (1 + Math.sqrt(5)) / 2, unit: 'dimensionless', insert: '1.6180339887', category: 'math' },
  { symbol: 'c', name: 'Speed of light', value: 299792458, unit: 'm/s', insert: '299792458', category: 'physics' },
  { symbol: 'g', name: 'Standard gravity', value: 9.80665, unit: 'm/s²', insert: '9.80665', category: 'physics' },
  { symbol: 'G', name: 'Gravitational constant', value: 6.6743e-11, unit: 'N·m²/kg²', insert: '6.6743e-11', category: 'physics' },
  { symbol: 'h', name: 'Planck constant', value: 6.62607015e-34, unit: 'J·s', insert: '6.62607015e-34', category: 'physics' },
  { symbol: 'kB', name: 'Boltzmann constant', value: 1.380649e-23, unit: 'J/K', insert: '1.380649e-23', category: 'physics' },
  { symbol: 'NA', name: 'Avogadro number', value: 6.02214076e23, unit: 'mol⁻¹', insert: '6.02214076e23', category: 'physics' },
  { symbol: 'R', name: 'Ideal gas constant', value: 8.314462618, unit: 'J/(mol·K)', insert: '8.314462618', category: 'physics' },
  { symbol: 'ε₀', name: 'Vacuum permittivity', value: 8.8541878128e-12, unit: 'F/m', insert: '8.8541878128e-12', category: 'physics' },
  { symbol: 'kₑ', name: 'Coulomb constant', value: 8.9875517923e9, unit: 'N·m²/C²', insert: '8.9875517923e9', category: 'physics' },
  { symbol: 'e⁻', name: 'Elementary charge', value: 1.602176634e-19, unit: 'C', insert: '1.602176634e-19', category: 'physics' },
  { symbol: 'mₑ', name: 'Electron mass', value: 9.1093837015e-31, unit: 'kg', insert: '9.1093837015e-31', category: 'physics' },
  { symbol: 'mₚ', name: 'Proton mass', value: 1.67262192369e-27, unit: 'kg', insert: '1.67262192369e-27', category: 'physics' },
  { symbol: 'σ', name: 'Stefan–Boltzmann', value: 5.670374419e-8, unit: 'W/(m²·K⁴)', insert: '5.670374419e-8', category: 'physics' },
];

export function formatNum(n: number, precision = 10): string {
  if (!Number.isFinite(n)) return String(n);
  if (Object.is(n, -0)) return '0';
  const abs = Math.abs(n);
  if (abs !== 0 && (abs < 1e-6 || abs >= 1e12)) {
    return format(n, { notation: 'exponential', precision: Math.min(precision, 8) });
  }
  if (abs < 1e-12) return '0';
  return format(n, { precision });
}

function buildTrigScope(angleMode: AngleMode, ans: number): Record<string, unknown> {
  const base: Record<string, unknown> = {
    Ans: ans,
    ans,
    phi: (1 + Math.sqrt(5)) / 2,
    c_light: 299792458,
    g_std: 9.80665,
    G_grav: 6.6743e-11,
    h_planck: 6.62607015e-34,
    kB: 1.380649e-23,
    NA: 6.02214076e23,
    R_gas: 8.314462618,
    eps0: 8.8541878128e-12,
    ke: 8.9875517923e9,
    nCr: (n: number, r: number) => math.combinations(n, r),
    nPr: (n: number, r: number) => math.permutations(n, r),
    ln: (x: number) => Math.log(x),
    log10: (x: number) => Math.log10(x),
    log2: (x: number) => Math.log2(x),
    fact: (n: number) => math.factorial(n),
    cbrt: (x: number) => Math.cbrt(x),
  };

  if (angleMode === 'DEG') {
    const toRad = (x: number) => (x * Math.PI) / 180;
    const toDeg = (x: number) => (x * 180) / Math.PI;
    base.sin = (x: number) => Math.sin(toRad(x));
    base.cos = (x: number) => Math.cos(toRad(x));
    base.tan = (x: number) => {
      const m = ((x % 180) + 180) % 180;
      if (Math.abs(m - 90) < 1e-12) return NaN;
      return Math.tan(toRad(x));
    };
    base.asin = (x: number) => toDeg(Math.asin(x));
    base.acos = (x: number) => toDeg(Math.acos(x));
    base.atan = (x: number) => toDeg(Math.atan(x));
    base.sec = (x: number) => 1 / Math.cos(toRad(x));
    base.csc = (x: number) => 1 / Math.sin(toRad(x));
    base.cot = (x: number) => 1 / Math.tan(toRad(x));
  }
  return base;
}

export function normalizeExpression(raw: string): string {
  return raw
    .trim()
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√\(([^)]+)\)/g, 'sqrt($1)')
    .replace(/√(\d+(\.\d+)?)/g, 'sqrt($1)')
    .replace(/(\d+(?:\.\d+)?)²/g, '($1^2)')
    .replace(/(\d+(?:\.\d+)?)³/g, '($1^3)')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');
}

export interface EvalResult {
  ok: boolean;
  value?: string;
  numericValue?: number;
  error?: string;
  isUnit?: boolean;
}

export function evaluateExpression(raw: string, angleMode: AngleMode = 'DEG', ans = 0): EvalResult {
  const cleaned = normalizeExpression(raw);
  if (!cleaned) return { ok: false, error: 'Enter an expression.' };

  try {
    const scope = buildTrigScope(angleMode, ans);
    const hasUnitConversion = /\b(to|in)\b/i.test(cleaned);
    const res: unknown = evaluate(cleaned, scope);

    if (typeof res === 'number') {
      if (!Number.isFinite(res)) {
        return { ok: false, error: Number.isNaN(res) ? 'Undefined result' : res > 0 ? 'Infinity' : '-Infinity' };
      }
      return { ok: true, value: formatNum(res, 10), numericValue: res };
    }
    if (typeof res === 'boolean') {
      return { ok: true, value: res ? 'true' : 'false' };
    }
    if (typeof res === 'bigint') {
      return { ok: true, value: res.toString() };
    }
    if (res && typeof res === 'object') {
      const formatted = format(res as never, { precision: 10 });
      return { ok: true, value: formatted, isUnit: hasUnitConversion };
    }
    return { ok: true, value: String(res) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid expression' };
  }
}

export interface UnitShortcut {
  label: string;
  expr: string;
  category: 'Length' | 'Speed' | 'Temp' | 'Mass' | 'Energy' | 'Pressure';
}

export const UNIT_SHORTCUTS: UnitShortcut[] = [
  { label: 'km → mi', expr: '10 km to mile', category: 'Length' },
  { label: 'ft → m', expr: '6 ft to m', category: 'Length' },
  { label: 'km/h → m/s', expr: '100 km/h to m/s', category: 'Speed' },
  { label: 'mph → km/h', expr: '60 mi/h to km/h', category: 'Speed' },
  { label: '°C → °F', expr: '37 degC to degF', category: 'Temp' },
  { label: '°C → K', expr: '25 degC to K', category: 'Temp' },
  { label: 'kg → lb', expr: '70 kg to lb', category: 'Mass' },
  { label: 'cal → J', expr: '1000 cal to J', category: 'Energy' },
  { label: 'kWh → MJ', expr: '1 kWh to MJ', category: 'Energy' },
  { label: 'atm → kPa', expr: '1 atm to kPa', category: 'Pressure' },
];

// ---------- Quadratic Solver ----------
export interface QuadraticResult {
  ok: boolean;
  error?: string;
  discriminant?: number;
  rootType?: 'two-real' | 'one-real' | 'complex' | 'linear';
  roots?: string[];
  vertex?: { x: number; y: number };
  axisOfSymmetry?: number;
  steps: string[];
}

export function solveQuadratic(a: number, b: number, c: number): QuadraticResult {
  if (![a, b, c].every(Number.isFinite)) {
    return { ok: false, error: 'Enter valid numbers for a, b, and c.', steps: [] };
  }
  const steps: string[] = [];
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) < 1e-12) {
      return { ok: false, error: Math.abs(c) < 1e-12 ? 'Infinite solutions (0 = 0).' : 'No solution (a = 0, b = 0, c ≠ 0).', steps: [] };
    }
    const x = -c / b;
    steps.push(`Linear equation: ${formatNum(b)}x + (${formatNum(c)}) = 0`);
    steps.push(`x = -c / b = -(${formatNum(c)}) / ${formatNum(b)} = ${formatNum(x)}`);
    return { ok: true, rootType: 'linear', roots: [`x = ${formatNum(x)}`], steps };
  }

  const D = b * b - 4 * a * c;
  const h = -b / (2 * a);
  const k = a * h * h + b * h + c;
  steps.push(`Equation: ${formatNum(a)}x² + (${formatNum(b)})x + (${formatNum(c)}) = 0`);
  steps.push(`Discriminant: Δ = b² − 4ac = (${formatNum(b)})² − 4(${formatNum(a)})(${formatNum(c)}) = ${formatNum(D)}`);

  if (D > 1e-12) {
    const sqrtD = Math.sqrt(D);
    const x1 = (-b + sqrtD) / (2 * a);
    const x2 = (-b - sqrtD) / (2 * a);
    steps.push(`Two distinct real roots: √Δ = ${formatNum(sqrtD)}`);
    steps.push(`x₁ = (${formatNum(-b)} + ${formatNum(sqrtD)}) / ${formatNum(2 * a)} = ${formatNum(x1)}`);
    steps.push(`x₂ = (${formatNum(-b)} − ${formatNum(sqrtD)}) / ${formatNum(2 * a)} = ${formatNum(x2)}`);
    return { ok: true, discriminant: D, rootType: 'two-real', roots: [`x₁ = ${formatNum(x1)}`, `x₂ = ${formatNum(x2)}`], vertex: { x: h, y: k }, axisOfSymmetry: h, steps };
  }
  if (Math.abs(D) <= 1e-12) {
    const x = -b / (2 * a);
    steps.push(`One repeated real root: x = −b / (2a) = ${formatNum(x)}`);
    return { ok: true, discriminant: 0, rootType: 'one-real', roots: [`x = ${formatNum(x)}`], vertex: { x: h, y: k }, axisOfSymmetry: h, steps };
  }
  const real = -b / (2 * a);
  const imag = Math.sqrt(-D) / Math.abs(2 * a);
  steps.push(`Complex conjugate roots (Δ < 0): √|Δ| = ${formatNum(Math.sqrt(-D))}`);
  steps.push(`x = ${formatNum(real)} ± ${formatNum(imag)}i`);
  return {
    ok: true,
    discriminant: D,
    rootType: 'complex',
    roots: [`x₁ = ${formatNum(real)} + ${formatNum(imag)}i`, `x₂ = ${formatNum(real)} − ${formatNum(imag)}i`],
    vertex: { x: h, y: k },
    axisOfSymmetry: h,
    steps,
  };
}

// ---------- Linear System Solver (2x2 & 3x3) ----------
export interface LinearSystemResult {
  ok: boolean;
  error?: string;
  determinant?: number;
  values?: number[];
  labels?: string[];
  steps: string[];
}

export function solveLinear2x2(
  a1: number, b1: number, c1: number,
  a2: number, b2: number, c2: number
): LinearSystemResult {
  const nums = [a1, b1, c1, a2, b2, c2];
  if (!nums.every(Number.isFinite)) return { ok: false, error: 'Enter valid numbers for all coefficients.', steps: [] };
  const D = a1 * b2 - a2 * b1;
  const Dx = c1 * b2 - c2 * b1;
  const Dy = a1 * c2 - a2 * c1;
  const steps = [
    `D = (${formatNum(a1)})(${formatNum(b2)}) − (${formatNum(a2)})(${formatNum(b1)}) = ${formatNum(D)}`,
  ];
  if (Math.abs(D) < 1e-12) {
    const dependent = Math.abs(Dx) < 1e-12 && Math.abs(Dy) < 1e-12;
    return {
      ok: false,
      determinant: D,
      error: dependent ? 'Infinite solutions (dependent equations).' : 'No solution (parallel inconsistent lines).',
      steps,
    };
  }
  const x = Dx / D;
  const y = Dy / D;
  steps.push(`Dx = ${formatNum(Dx)} → x = Dx / D = ${formatNum(x)}`);
  steps.push(`Dy = ${formatNum(Dy)} → y = Dy / D = ${formatNum(y)}`);
  return { ok: true, determinant: D, values: [x, y], labels: ['x', 'y'], steps };
}

function det3(m: number[][]): number {
  return (
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );
}

export function solveLinear3x3(rows: number[][]): LinearSystemResult {
  if (rows.length !== 3 || rows.some((r) => r.length !== 4 || !r.every(Number.isFinite))) {
    return { ok: false, error: 'Enter valid numbers for all 3×4 matrix entries.', steps: [] };
  }
  const A = rows.map((r) => [r[0], r[1], r[2]]);
  const b = rows.map((r) => r[3]);
  const D = det3(A);
  const steps = [`Determinant D = ${formatNum(D)}`];
  if (Math.abs(D) < 1e-12) {
    return { ok: false, determinant: D, error: 'Singular matrix (determinant = 0): no unique solution.', steps };
  }
  const Ax = A.map((r, i) => [b[i], r[1], r[2]]);
  const Ay = A.map((r, i) => [r[0], b[i], r[2]]);
  const Az = A.map((r, i) => [r[0], r[1], b[i]]);
  const Dx = det3(Ax);
  const Dy = det3(Ay);
  const Dz = det3(Az);
  const x = Dx / D;
  const y = Dy / D;
  const z = Dz / D;
  steps.push(`Dx = ${formatNum(Dx)} → x = ${formatNum(x)}`);
  steps.push(`Dy = ${formatNum(Dy)} → y = ${formatNum(y)}`);
  steps.push(`Dz = ${formatNum(Dz)} → z = ${formatNum(z)}`);
  return { ok: true, determinant: D, values: [x, y, z], labels: ['x', 'y', 'z'], steps };
}

// ---------- Calculus ----------
export interface DerivativeResult {
  ok: boolean;
  error?: string;
  expr?: string;
  atX?: string;
  valueAtX?: number;
}

export function computeDerivative(rawExpr: string, variable = 'x', atX?: number): DerivativeResult {
  const expr = normalizeExpression(rawExpr);
  if (!expr) return { ok: false, error: 'Enter a function of x.' };
  try {
    const node = derivative(expr, variable);
    const derivStr = node.toString();
    let valueAtX: number | undefined;
    if (atX !== undefined && Number.isFinite(atX)) {
      const val = node.evaluate({ [variable]: atX });
      if (typeof val === 'number' && Number.isFinite(val)) valueAtX = val;
    }
    return { ok: true, expr: derivStr, atX: valueAtX !== undefined ? formatNum(valueAtX, 10) : undefined, valueAtX };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not differentiate expression.' };
  }
}

export interface IntegralResult {
  ok: boolean;
  error?: string;
  value?: number;
  formatted?: string;
  steps?: string[];
}

export function computeDefiniteIntegral(rawExpr: string, a: number, b: number, n = 400): IntegralResult {
  const expr = normalizeExpression(rawExpr);
  if (!expr) return { ok: false, error: 'Enter a function of x.' };
  if (!Number.isFinite(a) || !Number.isFinite(b)) return { ok: false, error: 'Enter finite bounds a and b.' };
  if (Math.abs(a - b) < 1e-12) return { ok: true, value: 0, formatted: '0', steps: ['Upper and lower bounds are equal.'] };
  const evenN = n % 2 === 0 ? n : n + 1;
  try {
    const compiled = math.compile(expr);
    const f = (x: number): number => {
      const v: unknown = compiled.evaluate({ x });
      return typeof v === 'number' ? v : NaN;
    };
    const h = (b - a) / evenN;
    let sum = f(a) + f(b);
    if (!Number.isFinite(sum)) return { ok: false, error: 'Function is undefined at the integration bounds.' };
    for (let i = 1; i < evenN; i++) {
      const fx = f(a + i * h);
      if (!Number.isFinite(fx)) return { ok: false, error: `Function is undefined or infinite near x = ${formatNum(a + i * h, 4)}.` };
      sum += fx * (i % 2 === 0 ? 2 : 4);
    }
    const result = (h / 3) * sum;
    return {
      ok: true,
      value: result,
      formatted: formatNum(result, 8),
      steps: [
        `Simpson's rule with n = ${evenN} sub-intervals`,
        `Step width h = (${formatNum(b)} − ${formatNum(a)}) / ${evenN} = ${formatNum(h, 6)}`,
        `∫[${formatNum(a)}, ${formatNum(b)}] (${expr}) dx ≈ ${formatNum(result, 8)}`,
      ],
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid integrand expression.' };
  }
}

// ---------- Single-variable Equation Root Finder ----------
export interface RootFinderResult {
  ok: boolean;
  error?: string;
  roots: number[];
  normalizedExpr?: string;
  steps: string[];
}

export function solveEquationRoots(rawEquation: string, minX = -100, maxX = 100): RootFinderResult {
  const cleaned = normalizeExpression(rawEquation);
  if (!cleaned) return { ok: false, error: 'Enter an equation like x^3 - 6*x^2 + 11*x - 6 = 0.', roots: [], steps: [] };
  const parts = cleaned.split('=');
  if (parts.length > 2) return { ok: false, error: 'Use at most one "=" sign.', roots: [], steps: [] };
  const exprStr = parts.length === 2 ? `(${parts[0]}) - (${parts[1]})` : parts[0];

  try {
    const compiled = math.compile(exprStr);
    const f = (x: number): number => {
      const v: unknown = compiled.evaluate({ x });
      return typeof v === 'number' ? v : NaN;
    };

    const samples = 2000;
    const dx = (maxX - minX) / samples;
    const roots: number[] = [];

    const addRoot = (r: number) => {
      if (!Number.isFinite(r)) return;
      const clamped = Math.abs(r) < 1e-10 ? 0 : r;
      if (!roots.some((existing) => Math.abs(existing - clamped) < 1e-4)) {
        roots.push(clamped);
      }
    };

    const bisect = (lo: number, hi: number): number => {
      let a = lo;
      let b = hi;
      let fa = f(a);
      for (let i = 0; i < 60; i++) {
        const mid = 0.5 * (a + b);
        const fm = f(mid);
        if (!Number.isFinite(fm)) return NaN;
        if (Math.abs(fm) < 1e-12 || Math.abs(b - a) < 1e-12) return mid;
        if (fa * fm <= 0) {
          b = mid;
        } else {
          a = mid;
          fa = fm;
        }
      }
      return 0.5 * (a + b);
    };

    let prevX = minX;
    let prevY = f(prevX);
    for (let i = 1; i <= samples; i++) {
      const x = minX + i * dx;
      const y = f(x);
      if (Number.isFinite(y) && Math.abs(y) < 1e-9) {
        addRoot(x);
      } else if (Number.isFinite(prevY) && Number.isFinite(y) && prevY * y < 0) {
        const r = bisect(prevX, x);
        if (Number.isFinite(r) && Math.abs(f(r)) < 1e-4) addRoot(r);
      }
      prevX = x;
      prevY = y;
    }

    roots.sort((a, b) => a - b);
    const steps = [`Rearranged to f(x) = ${exprStr} = 0`, `Scanned [${minX}, ${maxX}] with bisection refinement.`];
    if (roots.length === 0) {
      return { ok: true, roots: [], normalizedExpr: exprStr, steps: [...steps, 'No real roots detected in the scan range.'] };
    }
    return {
      ok: true,
      roots,
      normalizedExpr: exprStr,
      steps: [...steps, `Found ${roots.length} real root${roots.length > 1 ? 's' : ''}.`],
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid equation syntax.', roots: [], steps: [] };
  }
}

// ---------- Geometry & Mensuration ----------
export type GeometryShapeId = 'circle' | 'rectangle' | 'triangle' | 'right-triangle' | 'sphere' | 'cylinder' | 'cone' | 'cube';

export interface GeometryField {
  key: string;
  label: string;
  defaultVal: string;
}

export interface GeometryShapeDef {
  id: GeometryShapeId;
  name: string;
  fields: GeometryField[];
  compute: (vals: Record<string, number>) => { label: string; value: string; formula: string }[];
}

export const GEOMETRY_SHAPES: GeometryShapeDef[] = [
  {
    id: 'circle',
    name: 'Circle',
    fields: [{ key: 'r', label: 'Radius (r)', defaultVal: '7' }],
    compute: ({ r }) => [
      { label: 'Area', value: formatNum(Math.PI * r * r, 8), formula: 'πr²' },
      { label: 'Circumference', value: formatNum(2 * Math.PI * r, 8), formula: '2πr' },
      { label: 'Diameter', value: formatNum(2 * r, 8), formula: '2r' },
    ],
  },
  {
    id: 'rectangle',
    name: 'Rectangle',
    fields: [
      { key: 'l', label: 'Length (l)', defaultVal: '12' },
      { key: 'w', label: 'Width (w)', defaultVal: '5' },
    ],
    compute: ({ l, w }) => [
      { label: 'Area', value: formatNum(l * w, 8), formula: 'l × w' },
      { label: 'Perimeter', value: formatNum(2 * (l + w), 8), formula: '2(l + w)' },
      { label: 'Diagonal', value: formatNum(Math.hypot(l, w), 8), formula: '√(l² + w²)' },
    ],
  },
  {
    id: 'triangle',
    name: 'Triangle (3 sides)',
    fields: [
      { key: 'a', label: 'Side a', defaultVal: '5' },
      { key: 'b', label: 'Side b', defaultVal: '6' },
      { key: 'c', label: 'Side c', defaultVal: '7' },
    ],
    compute: ({ a, b, c }) => {
      if (a + b <= c || a + c <= b || b + c <= a) {
        return [{ label: 'Error', value: 'Invalid triangle', formula: 'Sum of any two sides must exceed the third' }];
      }
      const s = (a + b + c) / 2;
      const area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
      return [
        { label: 'Area (Heron)', value: formatNum(area, 8), formula: '√[s(s−a)(s−b)(s−c)]' },
        { label: 'Perimeter', value: formatNum(a + b + c, 8), formula: 'a + b + c' },
        { label: 'Semi-perimeter', value: formatNum(s, 8), formula: '(a + b + c) / 2' },
      ];
    },
  },
  {
    id: 'right-triangle',
    name: 'Right Triangle',
    fields: [
      { key: 'a', label: 'Base (a)', defaultVal: '3' },
      { key: 'b', label: 'Height (b)', defaultVal: '4' },
    ],
    compute: ({ a, b }) => {
      const c = Math.hypot(a, b);
      const angleA = (Math.atan2(b, a) * 180) / Math.PI;
      return [
        { label: 'Hypotenuse (c)', value: formatNum(c, 8), formula: '√(a² + b²)' },
        { label: 'Area', value: formatNum(0.5 * a * b, 8), formula: '½ × a × b' },
        { label: 'Angle θ (deg)', value: `${formatNum(angleA, 6)}°`, formula: 'arctan(b / a)' },
      ];
    },
  },
  {
    id: 'sphere',
    name: 'Sphere',
    fields: [{ key: 'r', label: 'Radius (r)', defaultVal: '5' }],
    compute: ({ r }) => [
      { label: 'Volume', value: formatNum((4 / 3) * Math.PI * r ** 3, 8), formula: '⁴⁄₃ πr³' },
      { label: 'Surface Area', value: formatNum(4 * Math.PI * r * r, 8), formula: '4πr²' },
    ],
  },
  {
    id: 'cylinder',
    name: 'Cylinder',
    fields: [
      { key: 'r', label: 'Radius (r)', defaultVal: '4' },
      { key: 'h', label: 'Height (h)', defaultVal: '10' },
    ],
    compute: ({ r, h }) => [
      { label: 'Volume', value: formatNum(Math.PI * r * r * h, 8), formula: 'πr²h' },
      { label: 'Curved Surface', value: formatNum(2 * Math.PI * r * h, 8), formula: '2πrh' },
      { label: 'Total Surface', value: formatNum(2 * Math.PI * r * (r + h), 8), formula: '2πr(r + h)' },
    ],
  },
  {
    id: 'cone',
    name: 'Cone',
    fields: [
      { key: 'r', label: 'Radius (r)', defaultVal: '3' },
      { key: 'h', label: 'Height (h)', defaultVal: '4' },
    ],
    compute: ({ r, h }) => {
      const l = Math.hypot(r, h);
      return [
        { label: 'Volume', value: formatNum((1 / 3) * Math.PI * r * r * h, 8), formula: '⅓ πr²h' },
        { label: 'Slant height (l)', value: formatNum(l, 8), formula: '√(r² + h²)' },
        { label: 'Total Surface', value: formatNum(Math.PI * r * (r + l), 8), formula: 'πr(r + l)' },
      ];
    },
  },
  {
    id: 'cube',
    name: 'Cube',
    fields: [{ key: 'a', label: 'Edge (a)', defaultVal: '6' }],
    compute: ({ a }) => [
      { label: 'Volume', value: formatNum(a ** 3, 8), formula: 'a³' },
      { label: 'Surface Area', value: formatNum(6 * a * a, 8), formula: '6a²' },
      { label: 'Space Diagonal', value: formatNum(a * Math.sqrt(3), 8), formula: 'a√3' },
    ],
  },
];

// ---------- Statistics ----------
export interface StatsResult {
  ok: boolean;
  error?: string;
  count?: number;
  sum?: number;
  mean?: number;
  median?: number;
  mode?: string;
  min?: number;
  max?: number;
  range?: number;
  popVariance?: number;
  sampleVariance?: number;
  popStdDev?: number;
  sampleStdDev?: number;
}

export function computeStatistics(raw: string): StatsResult {
  const nums = raw
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);
  if (nums.length === 0 || nums.some((n) => !Number.isFinite(n))) {
    return { ok: false, error: 'Enter numbers separated by commas or spaces.' };
  }
  const n = nums.length;
  const sorted = [...nums].sort((a, b) => a - b);
  const sum = nums.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const median = n % 2 === 1 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;

  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const v of nums) {
    const c = (freq.get(v) ?? 0) + 1;
    freq.set(v, c);
    if (c > maxFreq) maxFreq = c;
  }
  const modes: number[] = [];
  if (maxFreq > 1) {
    for (const [val, count] of freq.entries()) {
      if (count === maxFreq) modes.push(val);
    }
    modes.sort((a, b) => a - b);
  }
  const sqDiffSum = nums.reduce((acc, v) => acc + (v - mean) ** 2, 0);
  const popVariance = sqDiffSum / n;
  const sampleVariance = n > 1 ? sqDiffSum / (n - 1) : 0;

  return {
    ok: true,
    count: n,
    sum,
    mean,
    median,
    mode: modes.length > 0 ? modes.map((m) => formatNum(m)).join(', ') : 'None',
    min: sorted[0],
    max: sorted[n - 1],
    range: sorted[n - 1] - sorted[0],
    popVariance,
    sampleVariance,
    popStdDev: Math.sqrt(popVariance),
    sampleStdDev: Math.sqrt(sampleVariance),
  };
}

// ---------- Number Theory & Base Conversion ----------
export function isPrimeNumber(n: number): boolean {
  if (!Number.isInteger(n) || n < 2 || n > 1e12) return false;
  if (n % 2 === 0) return n === 2;
  if (n % 3 === 0) return n === 3;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

export function primeFactorize(n: number): number[] {
  if (!Number.isFinite(n)) return [];
  let num = Math.floor(Math.abs(n));
  if (num < 2 || num > 1e12) return [];
  const factors: number[] = [];
  while (num % 2 === 0) {
    factors.push(2);
    num /= 2;
  }
  for (let d = 3; d * d <= num; d += 2) {
    while (num % d === 0) {
      factors.push(d);
      num /= d;
    }
  }
  if (num > 1) factors.push(num);
  return factors;
}

export function gcdTwo(a: number, b: number): number {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function lcmTwo(a: number, b: number): number {
  if (!Number.isFinite(a) || !Number.isFinite(b) || a === 0 || b === 0) return 0;
  const g = gcdTwo(a, b);
  if (g === 0) return 0;
  return Math.abs((Math.trunc(a) / g) * Math.trunc(b));
}

export function convertBase(valueStr: string, fromBase: 2 | 8 | 10 | 16): {
  ok: boolean;
  error?: string;
  bin?: string;
  oct?: string;
  dec?: string;
  hex?: string;
} {
  const s = valueStr.trim();
  if (!s) return { ok: false, error: 'Enter a value.' };
  const patterns: Record<number, RegExp> = {
    2: /^-?[01]+$/,
    8: /^-?[0-7]+$/,
    10: /^-?\d+$/,
    16: /^-?[0-9a-fA-F]+$/,
  };
  if (!patterns[fromBase].test(s)) {
    return { ok: false, error: `Invalid base-${fromBase} integer.` };
  }
  const n = parseInt(s, fromBase);
  if (!Number.isSafeInteger(n)) return { ok: false, error: 'Integer out of safe range.' };
  return {
    ok: true,
    bin: n.toString(2),
    oct: n.toString(8),
    dec: n.toString(10),
    hex: n.toString(16).toUpperCase(),
  };
}

// ---------- Physics Equations Library (auto-solve for missing variable) ----------
export type PhysicsCategory = 'Kinematics' | 'Force & Energy' | 'Gravitation' | 'Electricity' | 'Waves & Optics' | 'Thermo & Fluids';

export interface PhysicsVarDef {
  key: string;
  symbol: string;
  label: string;
  unit: string;
}

export interface PhysicsSolveOutput {
  ok: boolean;
  error?: string;
  solvedKey?: string;
  solvedSymbol?: string;
  solvedLabel?: string;
  value?: number;
  formatted?: string;
  unit?: string;
  formulaUsed?: string;
  steps?: string[];
}

export interface PhysicsEquationDef {
  id: string;
  category: PhysicsCategory;
  name: string;
  formula: string;
  vars: PhysicsVarDef[];
  solve: (vals: Partial<Record<string, number>>) => PhysicsSolveOutput;
}

const G_CONST = 6.6743e-11;
const G_STD = 9.80665;
const H_CONST = 6.62607015e-34;
const C_LIGHT = 299792458;
const K_COULOMB = 8.9875517923e9;
const R_GAS = 8.314462618;

function pickMissing(vars: PhysicsVarDef[], vals: Partial<Record<string, number>>): { ok: true; key: string } | { ok: false; error: string } {
  const missing = vars.filter((v) => vals[v.key] === undefined || !Number.isFinite(vals[v.key] as number));
  if (missing.length === 0) return { ok: false, error: 'Leave exactly ONE field blank to solve for it.' };
  if (missing.length > 1) return { ok: false, error: `Fill in all fields except one (missing: ${missing.map((m) => m.symbol).join(', ')}).` };
  return { ok: true, key: missing[0].key };
}

function makeOut(vars: PhysicsVarDef[], key: string, value: number, formulaUsed: string, steps: string[]): PhysicsSolveOutput {
  const v = vars.find((item) => item.key === key);
  if (!v) return { ok: false, error: 'Unknown variable.' };
  if (!Number.isFinite(value)) return { ok: false, error: 'Cannot compute a real finite result from these values (check division by zero or negative square root).' };
  return {
    ok: true,
    solvedKey: key,
    solvedSymbol: v.symbol,
    solvedLabel: v.label,
    value,
    formatted: formatNum(value, 8),
    unit: v.unit,
    formulaUsed,
    steps,
  };
}

export const PHYSICS_EQUATIONS: PhysicsEquationDef[] = [
  {
    id: 'suvat-1',
    category: 'Kinematics',
    name: 'Velocity–Time',
    formula: 'v = u + a·t',
    vars: [
      { key: 'v', symbol: 'v', label: 'Final velocity', unit: 'm/s' },
      { key: 'u', symbol: 'u', label: 'Initial velocity', unit: 'm/s' },
      { key: 'a', symbol: 'a', label: 'Acceleration', unit: 'm/s²' },
      { key: 't', symbol: 't', label: 'Time', unit: 's' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { v = 0, u = 0, a = 0, t = 0 } = vals;
      if (m.key === 'v') return makeOut(this.vars, 'v', u + a * t, 'v = u + at', [`v = ${formatNum(u)} + (${formatNum(a)})(${formatNum(t)}) = ${formatNum(u + a * t)} m/s`]);
      if (m.key === 'u') return makeOut(this.vars, 'u', v - a * t, 'u = v − at', [`u = ${formatNum(v)} − (${formatNum(a)})(${formatNum(t)}) = ${formatNum(v - a * t)} m/s`]);
      if (m.key === 'a') return makeOut(this.vars, 'a', (v - u) / t, 'a = (v − u) / t', [`a = (${formatNum(v)} − ${formatNum(u)}) / ${formatNum(t)} = ${formatNum((v - u) / t)} m/s²`]);
      return makeOut(this.vars, 't', (v - u) / a, 't = (v − u) / a', [`t = (${formatNum(v)} − ${formatNum(u)}) / ${formatNum(a)} = ${formatNum((v - u) / a)} s`]);
    },
  },
  {
    id: 'suvat-2',
    category: 'Kinematics',
    name: 'Displacement–Time',
    formula: 's = u·t + ½a·t²',
    vars: [
      { key: 's', symbol: 's', label: 'Displacement', unit: 'm' },
      { key: 'u', symbol: 'u', label: 'Initial velocity', unit: 'm/s' },
      { key: 'a', symbol: 'a', label: 'Acceleration', unit: 'm/s²' },
      { key: 't', symbol: 't', label: 'Time', unit: 's' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { s = 0, u = 0, a = 0, t = 0 } = vals;
      if (m.key === 's') {
        const res = u * t + 0.5 * a * t * t;
        return makeOut(this.vars, 's', res, 's = ut + ½at²', [`s = (${formatNum(u)})(${formatNum(t)}) + 0.5(${formatNum(a)})(${formatNum(t)})² = ${formatNum(res)} m`]);
      }
      if (m.key === 'u') return makeOut(this.vars, 'u', (s - 0.5 * a * t * t) / t, 'u = (s − ½at²) / t', [`u = (${formatNum(s)} − 0.5·${formatNum(a)}·${formatNum(t)}²) / ${formatNum(t)}`]);
      if (m.key === 'a') return makeOut(this.vars, 'a', (2 * (s - u * t)) / (t * t), 'a = 2(s − ut) / t²', [`a = 2(${formatNum(s)} − ${formatNum(u)}·${formatNum(t)}) / ${formatNum(t)}²`]);
      // Solve quadratic 0.5*a*t^2 + u*t - s = 0
      if (Math.abs(a) < 1e-12) {
        return makeOut(this.vars, 't', s / u, 't = s / u', [`Since a = 0: t = ${formatNum(s)} / ${formatNum(u)} = ${formatNum(s / u)} s`]);
      }
      const disc = u * u + 2 * a * s;
      if (disc < 0) return { ok: false, error: 'No real time solution (discriminant < 0).' };
      const t1 = (-u + Math.sqrt(disc)) / a;
      const t2 = (-u - Math.sqrt(disc)) / a;
      const chosen = t1 >= 0 && t2 >= 0 ? Math.min(t1, t2) : Math.max(t1, t2);
      return makeOut(this.vars, 't', chosen, 't = (−u ± √(u² + 2as)) / a', [
        `Solve ½at² + ut − s = 0 → t₁ = ${formatNum(t1)} s, t₂ = ${formatNum(t2)} s`,
        `Selected non-negative root: t = ${formatNum(chosen)} s`,
      ]);
    },
  },
  {
    id: 'suvat-3',
    category: 'Kinematics',
    name: 'Velocity–Displacement',
    formula: 'v² = u² + 2·a·s',
    vars: [
      { key: 'v', symbol: 'v', label: 'Final velocity', unit: 'm/s' },
      { key: 'u', symbol: 'u', label: 'Initial velocity', unit: 'm/s' },
      { key: 'a', symbol: 'a', label: 'Acceleration', unit: 'm/s²' },
      { key: 's', symbol: 's', label: 'Displacement', unit: 'm' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { v = 0, u = 0, a = 0, s = 0 } = vals;
      if (m.key === 'v') {
        const res = Math.sqrt(u * u + 2 * a * s);
        return makeOut(this.vars, 'v', res, 'v = √(u² + 2as)', [`v² = ${formatNum(u)}² + 2(${formatNum(a)})(${formatNum(s)}) = ${formatNum(u * u + 2 * a * s)}`, `v = ±${formatNum(res)} m/s`]);
      }
      if (m.key === 'u') {
        const res = Math.sqrt(v * v - 2 * a * s);
        return makeOut(this.vars, 'u', res, 'u = √(v² − 2as)', [`u² = ${formatNum(v)}² − 2(${formatNum(a)})(${formatNum(s)}) = ${formatNum(v * v - 2 * a * s)}`, `u = ±${formatNum(res)} m/s`]);
      }
      if (m.key === 'a') return makeOut(this.vars, 'a', (v * v - u * u) / (2 * s), 'a = (v² − u²) / (2s)', [`a = (${formatNum(v)}² − ${formatNum(u)}²) / (2·${formatNum(s)})`]);
      return makeOut(this.vars, 's', (v * v - u * u) / (2 * a), 's = (v² − u²) / (2a)', [`s = (${formatNum(v)}² − ${formatNum(u)}²) / (2·${formatNum(a)})`]);
    },
  },
  {
    id: 'force',
    category: 'Force & Energy',
    name: "Newton's Second Law",
    formula: 'F = m·a',
    vars: [
      { key: 'F', symbol: 'F', label: 'Force', unit: 'N' },
      { key: 'm', symbol: 'm', label: 'Mass', unit: 'kg' },
      { key: 'a', symbol: 'a', label: 'Acceleration', unit: 'm/s²' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { F = 0, m: mass = 0, a = 0 } = vals;
      if (m.key === 'F') return makeOut(this.vars, 'F', mass * a, 'F = m × a', [`F = ${formatNum(mass)} × ${formatNum(a)} = ${formatNum(mass * a)} N`]);
      if (m.key === 'm') return makeOut(this.vars, 'm', F / a, 'm = F / a', [`m = ${formatNum(F)} / ${formatNum(a)} = ${formatNum(F / a)} kg`]);
      return makeOut(this.vars, 'a', F / mass, 'a = F / m', [`a = ${formatNum(F)} / ${formatNum(mass)} = ${formatNum(F / mass)} m/s²`]);
    },
  },
  {
    id: 'momentum',
    category: 'Force & Energy',
    name: 'Linear Momentum',
    formula: 'p = m·v',
    vars: [
      { key: 'p', symbol: 'p', label: 'Momentum', unit: 'kg·m/s' },
      { key: 'm', symbol: 'm', label: 'Mass', unit: 'kg' },
      { key: 'v', symbol: 'v', label: 'Velocity', unit: 'm/s' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { p = 0, m: mass = 0, v = 0 } = vals;
      if (m.key === 'p') return makeOut(this.vars, 'p', mass * v, 'p = m × v', [`p = ${formatNum(mass)} × ${formatNum(v)}`]);
      if (m.key === 'm') return makeOut(this.vars, 'm', p / v, 'm = p / v', [`m = ${formatNum(p)} / ${formatNum(v)}`]);
      return makeOut(this.vars, 'v', p / mass, 'v = p / m', [`v = ${formatNum(p)} / ${formatNum(mass)}`]);
    },
  },
  {
    id: 'ke',
    category: 'Force & Energy',
    name: 'Kinetic Energy',
    formula: 'KE = ½m·v²',
    vars: [
      { key: 'KE', symbol: 'KE', label: 'Kinetic energy', unit: 'J' },
      { key: 'm', symbol: 'm', label: 'Mass', unit: 'kg' },
      { key: 'v', symbol: 'v', label: 'Velocity', unit: 'm/s' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { KE = 0, m: mass = 0, v = 0 } = vals;
      if (m.key === 'KE') return makeOut(this.vars, 'KE', 0.5 * mass * v * v, 'KE = ½mv²', [`KE = 0.5 × ${formatNum(mass)} × ${formatNum(v)}²`]);
      if (m.key === 'm') return makeOut(this.vars, 'm', (2 * KE) / (v * v), 'm = 2KE / v²', [`m = 2(${formatNum(KE)}) / ${formatNum(v)}²`]);
      return makeOut(this.vars, 'v', Math.sqrt((2 * KE) / mass), 'v = √(2KE / m)', [`v = √(2·${formatNum(KE)} / ${formatNum(mass)})`]);
    },
  },
  {
    id: 'pe',
    category: 'Force & Energy',
    name: 'Gravitational PE',
    formula: 'PE = m·g·h (g = 9.807)',
    vars: [
      { key: 'PE', symbol: 'PE', label: 'Potential energy', unit: 'J' },
      { key: 'm', symbol: 'm', label: 'Mass', unit: 'kg' },
      { key: 'h', symbol: 'h', label: 'Height', unit: 'm' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { PE = 0, m: mass = 0, h = 0 } = vals;
      if (m.key === 'PE') return makeOut(this.vars, 'PE', mass * G_STD * h, 'PE = mgh', [`PE = ${formatNum(mass)} × ${G_STD} × ${formatNum(h)}`]);
      if (m.key === 'm') return makeOut(this.vars, 'm', PE / (G_STD * h), 'm = PE / (gh)', [`m = ${formatNum(PE)} / (${G_STD} × ${formatNum(h)})`]);
      return makeOut(this.vars, 'h', PE / (mass * G_STD), 'h = PE / (mg)', [`h = ${formatNum(PE)} / (${formatNum(mass)} × ${G_STD})`]);
    },
  },
  {
    id: 'work-power',
    category: 'Force & Energy',
    name: 'Power',
    formula: 'P = W / t',
    vars: [
      { key: 'P', symbol: 'P', label: 'Power', unit: 'W' },
      { key: 'W', symbol: 'W', label: 'Work / Energy', unit: 'J' },
      { key: 't', symbol: 't', label: 'Time', unit: 's' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { P = 0, W = 0, t = 0 } = vals;
      if (m.key === 'P') return makeOut(this.vars, 'P', W / t, 'P = W / t', [`P = ${formatNum(W)} / ${formatNum(t)}`]);
      if (m.key === 'W') return makeOut(this.vars, 'W', P * t, 'W = P × t', [`W = ${formatNum(P)} × ${formatNum(t)}`]);
      return makeOut(this.vars, 't', W / P, 't = W / P', [`t = ${formatNum(W)} / ${formatNum(P)}`]);
    },
  },
  {
    id: 'gravity',
    category: 'Gravitation',
    name: 'Universal Gravitation',
    formula: 'F = G·m₁·m₂ / r²',
    vars: [
      { key: 'F', symbol: 'F', label: 'Gravitational force', unit: 'N' },
      { key: 'm1', symbol: 'm₁', label: 'Mass 1', unit: 'kg' },
      { key: 'm2', symbol: 'm₂', label: 'Mass 2', unit: 'kg' },
      { key: 'r', symbol: 'r', label: 'Distance', unit: 'm' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { F = 0, m1 = 0, m2 = 0, r = 0 } = vals;
      if (m.key === 'F') return makeOut(this.vars, 'F', (G_CONST * m1 * m2) / (r * r), 'F = Gm₁m₂ / r²', [`G = ${G_CONST} N·m²/kg²`]);
      if (m.key === 'm1') return makeOut(this.vars, 'm1', (F * r * r) / (G_CONST * m2), 'm₁ = Fr² / (Gm₂)', [`m₁ = (${formatNum(F)})(${formatNum(r)}²) / (G·${formatNum(m2)})`]);
      if (m.key === 'm2') return makeOut(this.vars, 'm2', (F * r * r) / (G_CONST * m1), 'm₂ = Fr² / (Gm₁)', [`m₂ = (${formatNum(F)})(${formatNum(r)}²) / (G·${formatNum(m1)})`]);
      return makeOut(this.vars, 'r', Math.sqrt((G_CONST * m1 * m2) / F), 'r = √(Gm₁m₂ / F)', [`r = √(G·${formatNum(m1)}·${formatNum(m2)} / ${formatNum(F)})`]);
    },
  },
  {
    id: 'pendulum',
    category: 'Gravitation',
    name: 'Simple Pendulum',
    formula: 'T = 2π√(L / g)',
    vars: [
      { key: 'T', symbol: 'T', label: 'Period', unit: 's' },
      { key: 'L', symbol: 'L', label: 'Length', unit: 'm' },
      { key: 'g', symbol: 'g', label: 'Gravity', unit: 'm/s²' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { T = 0, L = 0, g = 0 } = vals;
      if (m.key === 'T') return makeOut(this.vars, 'T', 2 * Math.PI * Math.sqrt(L / g), 'T = 2π√(L/g)', [`T = 2π√(${formatNum(L)} / ${formatNum(g)})`]);
      if (m.key === 'L') return makeOut(this.vars, 'L', (g * T * T) / (4 * Math.PI * Math.PI), 'L = gT² / (4π²)', [`L = (${formatNum(g)} × ${formatNum(T)}²) / (4π²)`]);
      return makeOut(this.vars, 'g', (4 * Math.PI * Math.PI * L) / (T * T), 'g = 4π²L / T²', [`g = 4π²(${formatNum(L)}) / ${formatNum(T)}²`]);
    },
  },
  {
    id: 'ohm',
    category: 'Electricity',
    name: "Ohm's Law",
    formula: 'V = I·R',
    vars: [
      { key: 'V', symbol: 'V', label: 'Voltage', unit: 'V' },
      { key: 'I', symbol: 'I', label: 'Current', unit: 'A' },
      { key: 'R', symbol: 'R', label: 'Resistance', unit: 'Ω' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { V = 0, I = 0, R = 0 } = vals;
      if (m.key === 'V') return makeOut(this.vars, 'V', I * R, 'V = I × R', [`V = ${formatNum(I)} × ${formatNum(R)}`]);
      if (m.key === 'I') return makeOut(this.vars, 'I', V / R, 'I = V / R', [`I = ${formatNum(V)} / ${formatNum(R)}`]);
      return makeOut(this.vars, 'R', V / I, 'R = V / I', [`R = ${formatNum(V)} / ${formatNum(I)}`]);
    },
  },
  {
    id: 'elec-power',
    category: 'Electricity',
    name: 'Electrical Power',
    formula: 'P = V·I',
    vars: [
      { key: 'P', symbol: 'P', label: 'Power', unit: 'W' },
      { key: 'V', symbol: 'V', label: 'Voltage', unit: 'V' },
      { key: 'I', symbol: 'I', label: 'Current', unit: 'A' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { P = 0, V = 0, I = 0 } = vals;
      if (m.key === 'P') return makeOut(this.vars, 'P', V * I, 'P = V × I', [`P = ${formatNum(V)} × ${formatNum(I)}`]);
      if (m.key === 'V') return makeOut(this.vars, 'V', P / I, 'V = P / I', [`V = ${formatNum(P)} / ${formatNum(I)}`]);
      return makeOut(this.vars, 'I', P / V, 'I = P / V', [`I = ${formatNum(P)} / ${formatNum(V)}`]);
    },
  },
  {
    id: 'coulomb',
    category: 'Electricity',
    name: "Coulomb's Law",
    formula: 'F = kₑ·q₁·q₂ / r²',
    vars: [
      { key: 'F', symbol: 'F', label: 'Electrostatic force', unit: 'N' },
      { key: 'q1', symbol: 'q₁', label: 'Charge 1', unit: 'C' },
      { key: 'q2', symbol: 'q₂', label: 'Charge 2', unit: 'C' },
      { key: 'r', symbol: 'r', label: 'Distance', unit: 'm' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { F = 0, q1 = 0, q2 = 0, r = 0 } = vals;
      if (m.key === 'F') return makeOut(this.vars, 'F', (K_COULOMB * q1 * q2) / (r * r), 'F = kₑq₁q₂ / r²', [`kₑ = ${K_COULOMB} N·m²/C²`]);
      if (m.key === 'q1') return makeOut(this.vars, 'q1', (F * r * r) / (K_COULOMB * q2), 'q₁ = Fr² / (kₑq₂)', [`Solved using Coulomb constant kₑ`]);
      if (m.key === 'q2') return makeOut(this.vars, 'q2', (F * r * r) / (K_COULOMB * q1), 'q₂ = Fr² / (kₑq₁)', [`Solved using Coulomb constant kₑ`]);
      return makeOut(this.vars, 'r', Math.sqrt((K_COULOMB * Math.abs(q1 * q2)) / Math.abs(F)), 'r = √(kₑ|q₁q₂| / |F|)', [`Solved for separation distance r`]);
    },
  },
  {
    id: 'parallel-r',
    category: 'Electricity',
    name: 'Parallel Resistors',
    formula: '1/Rₑ = 1/R₁ + 1/R₂',
    vars: [
      { key: 'Re', symbol: 'Rₑ', label: 'Equivalent R', unit: 'Ω' },
      { key: 'R1', symbol: 'R₁', label: 'Resistor 1', unit: 'Ω' },
      { key: 'R2', symbol: 'R₂', label: 'Resistor 2', unit: 'Ω' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { Re = 0, R1 = 0, R2 = 0 } = vals;
      if (m.key === 'Re') return makeOut(this.vars, 'Re', (R1 * R2) / (R1 + R2), 'Rₑ = (R₁R₂) / (R₁ + R₂)', [`Rₑ = (${formatNum(R1)}·${formatNum(R2)}) / (${formatNum(R1)} + ${formatNum(R2)})`]);
      if (m.key === 'R1') return makeOut(this.vars, 'R1', 1 / (1 / Re - 1 / R2), 'R₁ = 1 / (1/Rₑ − 1/R₂)', [`1/R₁ = 1/${formatNum(Re)} − 1/${formatNum(R2)}`]);
      return makeOut(this.vars, 'R2', 1 / (1 / Re - 1 / R1), 'R₂ = 1 / (1/Rₑ − 1/R₁)', [`1/R₂ = 1/${formatNum(Re)} − 1/${formatNum(R1)}`]);
    },
  },
  {
    id: 'wave',
    category: 'Waves & Optics',
    name: 'Wave Speed',
    formula: 'v = f·λ',
    vars: [
      { key: 'v', symbol: 'v', label: 'Wave speed', unit: 'm/s' },
      { key: 'f', symbol: 'f', label: 'Frequency', unit: 'Hz' },
      { key: 'lam', symbol: 'λ', label: 'Wavelength', unit: 'm' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { v = 0, f = 0, lam = 0 } = vals;
      if (m.key === 'v') return makeOut(this.vars, 'v', f * lam, 'v = fλ', [`v = ${formatNum(f)} × ${formatNum(lam)}`]);
      if (m.key === 'f') return makeOut(this.vars, 'f', v / lam, 'f = v / λ', [`f = ${formatNum(v)} / ${formatNum(lam)}`]);
      return makeOut(this.vars, 'lam', v / f, 'λ = v / f', [`λ = ${formatNum(v)} / ${formatNum(f)}`]);
    },
  },
  {
    id: 'photon',
    category: 'Waves & Optics',
    name: 'Photon Energy',
    formula: 'E = h·f',
    vars: [
      { key: 'E', symbol: 'E', label: 'Photon energy', unit: 'J' },
      { key: 'f', symbol: 'f', label: 'Frequency', unit: 'Hz' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { E = 0, f = 0 } = vals;
      if (m.key === 'E') return makeOut(this.vars, 'E', H_CONST * f, 'E = hf', [`h = ${H_CONST} J·s`]);
      return makeOut(this.vars, 'f', E / H_CONST, 'f = E / h', [`h = ${H_CONST} J·s`]);
    },
  },
  {
    id: 'relativity',
    category: 'Waves & Optics',
    name: 'Mass–Energy',
    formula: 'E = m·c²',
    vars: [
      { key: 'E', symbol: 'E', label: 'Energy', unit: 'J' },
      { key: 'm', symbol: 'm', label: 'Mass', unit: 'kg' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { E = 0, m: mass = 0 } = vals;
      if (m.key === 'E') return makeOut(this.vars, 'E', mass * C_LIGHT * C_LIGHT, 'E = mc²', [`c = ${C_LIGHT} m/s`]);
      return makeOut(this.vars, 'm', E / (C_LIGHT * C_LIGHT), 'm = E / c²', [`c = ${C_LIGHT} m/s`]);
    },
  },
  {
    id: 'lens',
    category: 'Waves & Optics',
    name: 'Mirror / Lens Formula',
    formula: '1/f = 1/v + 1/u',
    vars: [
      { key: 'f', symbol: 'f', label: 'Focal length', unit: 'cm' },
      { key: 'v', symbol: 'v', label: 'Image distance', unit: 'cm' },
      { key: 'u', symbol: 'u', label: 'Object distance', unit: 'cm' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { f = 0, v = 0, u = 0 } = vals;
      if (m.key === 'f') return makeOut(this.vars, 'f', 1 / (1 / v + 1 / u), '1/f = 1/v + 1/u', [`f = (${formatNum(v)}·${formatNum(u)}) / (${formatNum(v)} + ${formatNum(u)})`]);
      if (m.key === 'v') return makeOut(this.vars, 'v', 1 / (1 / f - 1 / u), '1/v = 1/f − 1/u', [`Solved for image distance v`]);
      return makeOut(this.vars, 'u', 1 / (1 / f - 1 / v), '1/u = 1/f − 1/v', [`Solved for object distance u`]);
    },
  },
  {
    id: 'ideal-gas',
    category: 'Thermo & Fluids',
    name: 'Ideal Gas Law',
    formula: 'P·V = n·R·T',
    vars: [
      { key: 'P', symbol: 'P', label: 'Pressure', unit: 'Pa' },
      { key: 'V', symbol: 'V', label: 'Volume', unit: 'm³' },
      { key: 'n', symbol: 'n', label: 'Moles', unit: 'mol' },
      { key: 'T', symbol: 'T', label: 'Temperature', unit: 'K' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { P = 0, V = 0, n = 0, T = 0 } = vals;
      if (m.key === 'P') return makeOut(this.vars, 'P', (n * R_GAS * T) / V, 'P = nRT / V', [`R = ${R_GAS} J/(mol·K)`]);
      if (m.key === 'V') return makeOut(this.vars, 'V', (n * R_GAS * T) / P, 'V = nRT / P', [`R = ${R_GAS} J/(mol·K)`]);
      if (m.key === 'n') return makeOut(this.vars, 'n', (P * V) / (R_GAS * T), 'n = PV / (RT)', [`R = ${R_GAS} J/(mol·K)`]);
      return makeOut(this.vars, 'T', (P * V) / (n * R_GAS), 'T = PV / (nR)', [`R = ${R_GAS} J/(mol·K)`]);
    },
  },
  {
    id: 'heat',
    category: 'Thermo & Fluids',
    name: 'Specific Heat',
    formula: 'Q = m·c·ΔT',
    vars: [
      { key: 'Q', symbol: 'Q', label: 'Heat energy', unit: 'J' },
      { key: 'm', symbol: 'm', label: 'Mass', unit: 'kg' },
      { key: 'c', symbol: 'c', label: 'Specific heat', unit: 'J/(kg·K)' },
      { key: 'dT', symbol: 'ΔT', label: 'Temp change', unit: 'K' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { Q = 0, m: mass = 0, c = 0, dT = 0 } = vals;
      if (m.key === 'Q') return makeOut(this.vars, 'Q', mass * c * dT, 'Q = mcΔT', [`Q = ${formatNum(mass)} × ${formatNum(c)} × ${formatNum(dT)}`]);
      if (m.key === 'm') return makeOut(this.vars, 'm', Q / (c * dT), 'm = Q / (cΔT)', [`m = ${formatNum(Q)} / (${formatNum(c)} × ${formatNum(dT)})`]);
      if (m.key === 'c') return makeOut(this.vars, 'c', Q / (mass * dT), 'c = Q / (mΔT)', [`c = ${formatNum(Q)} / (${formatNum(mass)} × ${formatNum(dT)})`]);
      return makeOut(this.vars, 'dT', Q / (mass * c), 'ΔT = Q / (mc)', [`ΔT = ${formatNum(Q)} / (${formatNum(mass)} × ${formatNum(c)})`]);
    },
  },
  {
    id: 'density',
    category: 'Thermo & Fluids',
    name: 'Density',
    formula: 'ρ = m / V',
    vars: [
      { key: 'rho', symbol: 'ρ', label: 'Density', unit: 'kg/m³' },
      { key: 'm', symbol: 'm', label: 'Mass', unit: 'kg' },
      { key: 'V', symbol: 'V', label: 'Volume', unit: 'm³' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { rho = 0, m: mass = 0, V = 0 } = vals;
      if (m.key === 'rho') return makeOut(this.vars, 'rho', mass / V, 'ρ = m / V', [`ρ = ${formatNum(mass)} / ${formatNum(V)}`]);
      if (m.key === 'm') return makeOut(this.vars, 'm', rho * V, 'm = ρ × V', [`m = ${formatNum(rho)} × ${formatNum(V)}`]);
      return makeOut(this.vars, 'V', mass / rho, 'V = m / ρ', [`V = ${formatNum(mass)} / ${formatNum(rho)}`]);
    },
  },
  {
    id: 'pressure',
    category: 'Thermo & Fluids',
    name: 'Pressure',
    formula: 'P = F / A',
    vars: [
      { key: 'P', symbol: 'P', label: 'Pressure', unit: 'Pa' },
      { key: 'F', symbol: 'F', label: 'Force', unit: 'N' },
      { key: 'A', symbol: 'A', label: 'Area', unit: 'm²' },
    ],
    solve(vals) {
      const m = pickMissing(this.vars, vals);
      if (!m.ok) return m;
      const { P = 0, F = 0, A = 0 } = vals;
      if (m.key === 'P') return makeOut(this.vars, 'P', F / A, 'P = F / A', [`P = ${formatNum(F)} / ${formatNum(A)}`]);
      if (m.key === 'F') return makeOut(this.vars, 'F', P * A, 'F = P × A', [`F = ${formatNum(P)} × ${formatNum(A)}`]);
      return makeOut(this.vars, 'A', F / P, 'A = F / P', [`A = ${formatNum(F)} / ${formatNum(P)}`]);
    },
  },
];

// ---------- Formula Reference Sheet ----------
export interface FormulaRef {
  category: 'Algebra' | 'Trigonometry' | 'Calculus' | 'Geometry' | 'Physics';
  name: string;
  formula: string;
  note: string;
}

export const FORMULA_SHEET: FormulaRef[] = [
  { category: 'Algebra', name: 'Quadratic Formula', formula: 'x = (−b ± √(b² − 4ac)) / 2a', note: 'For ax² + bx + c = 0' },
  { category: 'Algebra', name: 'Difference of Squares', formula: 'a² − b² = (a − b)(a + b)', note: 'Factoring identity' },
  { category: 'Algebra', name: 'Binomial Square', formula: '(a ± b)² = a² ± 2ab + b²', note: 'Expansion identity' },
  { category: 'Algebra', name: 'Arithmetic Progression Sum', formula: 'Sₙ = n/2 · (2a + (n − 1)d)', note: 'n terms, first a, diff d' },
  { category: 'Algebra', name: 'Geometric Progression Sum', formula: 'Sₙ = a(rⁿ − 1) / (r − 1)', note: 'For r ≠ 1' },
  { category: 'Algebra', name: 'Logarithm Change of Base', formula: 'log_b(x) = ln(x) / ln(b)', note: 'Convert any base to ln/log10' },
  { category: 'Trigonometry', name: 'Pythagorean Identity', formula: 'sin²θ + cos²θ = 1', note: 'Fundamental trig identity' },
  { category: 'Trigonometry', name: 'Sine Double Angle', formula: 'sin(2θ) = 2 sinθ cosθ', note: 'Double-angle identity' },
  { category: 'Trigonometry', name: 'Cosine Law', formula: 'c² = a² + b² − 2ab cosC', note: 'Any triangle' },
  { category: 'Trigonometry', name: 'Sine Law', formula: 'a/sinA = b/sinB = c/sinC', note: 'Any triangle' },
  { category: 'Calculus', name: 'Power Rule Derivative', formula: 'd/dx (xⁿ) = n·xⁿ⁻¹', note: 'Basic differentiation' },
  { category: 'Calculus', name: 'Product Rule', formula: '(uv)′ = u′v + uv′', note: 'Derivative of product' },
  { category: 'Calculus', name: 'Chain Rule', formula: 'd/dx f(g(x)) = f′(g(x))·g′(x)', note: 'Composite function' },
  { category: 'Calculus', name: 'Power Rule Integral', formula: '∫ xⁿ dx = xⁿ⁺¹ / (n + 1) + C', note: 'For n ≠ −1' },
  { category: 'Geometry', name: 'Circle Area & Circumference', formula: 'A = πr², C = 2πr', note: 'Radius r' },
  { category: 'Geometry', name: 'Sphere Volume & Surface', formula: 'V = ⁴⁄₃πr³, S = 4πr²', note: 'Radius r' },
  { category: 'Geometry', name: 'Cone Volume', formula: 'V = ⅓πr²h', note: 'Base radius r, height h' },
  { category: 'Physics', name: 'Escape Velocity', formula: 'vₑ = √(2GM / R)', note: 'Earth ≈ 11.2 km/s' },
  { category: 'Physics', name: 'Doppler Effect (sound)', formula: 'f′ = f (v ± vₒ) / (v ∓ vₛ)', note: 'Observer vₒ, source vₛ' },
  { category: 'Physics', name: 'Snell’s Law', formula: 'n₁ sinθ₁ = n₂ sinθ₂', note: 'Refraction of light' },
  { category: 'Physics', name: 'Work–Energy Theorem', formula: 'Wₙₑₜ = ΔKE = ½mv² − ½mu²', note: 'Net work done' },
  { category: 'Physics', name: 'de Broglie Wavelength', formula: 'λ = h / p = h / (mv)', note: 'Wave–particle duality' },
];
