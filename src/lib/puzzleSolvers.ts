// Pure TypeScript local puzzle solvers (100% offline, zero eval)

// ---------- 9x9 Sudoku Solver (MRV Backtracking) ----------
export type SudokuGrid = number[][]; // 0 = empty, 1..9

export interface SudokuResult {
  ok: boolean;
  error?: string;
  solution?: SudokuGrid;
  elapsedMs?: number;
}

export const SUDOKU_SAMPLES: { name: string; grid: SudokuGrid }[] = [
  {
    name: 'Easy',
    grid: [
      [5, 3, 0, 0, 7, 0, 0, 0, 0],
      [6, 0, 0, 1, 9, 5, 0, 0, 0],
      [0, 9, 8, 0, 0, 0, 0, 6, 0],
      [8, 0, 0, 0, 6, 0, 0, 0, 3],
      [4, 0, 0, 8, 0, 3, 0, 0, 1],
      [7, 0, 0, 0, 2, 0, 0, 0, 6],
      [0, 6, 0, 0, 0, 0, 2, 8, 0],
      [0, 0, 0, 4, 1, 9, 0, 0, 5],
      [0, 0, 0, 0, 8, 0, 0, 7, 9],
    ],
  },
  {
    name: 'Hard',
    grid: [
      [8, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 3, 6, 0, 0, 0, 0, 0],
      [0, 7, 0, 0, 9, 0, 2, 0, 0],
      [0, 5, 0, 0, 0, 7, 0, 0, 0],
      [0, 0, 0, 0, 4, 5, 7, 0, 0],
      [0, 0, 0, 1, 0, 0, 0, 3, 0],
      [0, 0, 1, 0, 0, 0, 0, 6, 8],
      [0, 0, 8, 5, 0, 0, 0, 1, 0],
      [0, 9, 0, 0, 0, 0, 4, 0, 0],
    ],
  },
];

export function emptySudokuGrid(): SudokuGrid {
  return Array.from({ length: 9 }, () => Array<number>(9).fill(0));
}

export function validateSudoku(grid: SudokuGrid): string | null {
  for (let r = 0; r < 9; r++) {
    const seen = new Set<number>();
    for (let c = 0; c < 9; c++) {
      const v = grid[r][c];
      if (v === 0) continue;
      if (v < 1 || v > 9 || !Number.isInteger(v)) return `Invalid digit at row ${r + 1}, col ${c + 1}.`;
      if (seen.has(v)) return `Duplicate ${v} in row ${r + 1}.`;
      seen.add(v);
    }
  }
  for (let c = 0; c < 9; c++) {
    const seen = new Set<number>();
    for (let r = 0; r < 9; r++) {
      const v = grid[r][c];
      if (v === 0) continue;
      if (seen.has(v)) return `Duplicate ${v} in column ${c + 1}.`;
      seen.add(v);
    }
  }
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      const seen = new Set<number>();
      for (let r = br * 3; r < br * 3 + 3; r++) {
        for (let c = bc * 3; c < bc * 3 + 3; c++) {
          const v = grid[r][c];
          if (v === 0) continue;
          if (seen.has(v)) return `Duplicate ${v} in 3×3 box (${br + 1}, ${bc + 1}).`;
          seen.add(v);
        }
      }
    }
  }
  return null;
}

export function solveSudoku(input: SudokuGrid): SudokuResult {
  const err = validateSudoku(input);
  if (err) return { ok: false, error: err };

  const start = performance.now();
  const board: SudokuGrid = input.map((row) => [...row]);

  const rowMask = new Array<number>(9).fill(0);
  const colMask = new Array<number>(9).fill(0);
  const boxMask = new Array<number>(9).fill(0);

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = board[r][c];
      if (v !== 0) {
        const bit = 1 << v;
        rowMask[r] |= bit;
        colMask[c] |= bit;
        boxMask[Math.floor(r / 3) * 3 + Math.floor(c / 3)] |= bit;
      }
    }
  }

  let steps = 0;
  const maxSteps = 250000;

  const backtrack = (): boolean => {
    if (++steps > maxSteps) return false;
    // Choose cell with Minimum Remaining Values (MRV)
    let bestR = -1;
    let bestC = -1;
    let bestCount = 10;
    let bestAvail = 0;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] !== 0) continue;
        const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
        const used = rowMask[r] | colMask[c] | boxMask[b];
        const avail = 0x3fe & ~used; // bits 1..9
        let count = 0;
        let tmp = avail;
        while (tmp) {
          tmp &= tmp - 1;
          count++;
        }
        if (count === 0) return false;
        if (count < bestCount) {
          bestCount = count;
          bestR = r;
          bestC = c;
          bestAvail = avail;
          if (count === 1) break;
        }
      }
      if (bestCount === 1) break;
    }

    if (bestR === -1) return true; // solved

    const b = Math.floor(bestR / 3) * 3 + Math.floor(bestC / 3);
    for (let d = 1; d <= 9; d++) {
      const bit = 1 << d;
      if ((bestAvail & bit) === 0) continue;
      board[bestR][bestC] = d;
      rowMask[bestR] |= bit;
      colMask[bestC] |= bit;
      boxMask[b] |= bit;

      if (backtrack()) return true;

      board[bestR][bestC] = 0;
      rowMask[bestR] &= ~bit;
      colMask[bestC] &= ~bit;
      boxMask[b] &= ~bit;
    }
    return false;
  };

  const solved = backtrack();
  const elapsedMs = Math.round((performance.now() - start) * 10) / 10;
  if (!solved) {
    return {
      ok: false,
      error: steps > maxSteps ? 'Puzzle search limit exceeded. Check clues.' : 'No valid solution exists for this Sudoku.',
      elapsedMs,
    };
  }
  return { ok: true, solution: board, elapsedMs };
}

// ---------- 24-Game / Target Number Solver ----------
export interface TargetSolverResult {
  ok: boolean;
  error?: string;
  solutions: string[];
}

interface ExprItem {
  value: number;
  expr: string;
}

export function solveTargetNumbers(numbers: number[], target = 24, maxSolutions = 8): TargetSolverResult {
  if (numbers.length < 2 || numbers.length > 5 || numbers.some((n) => !Number.isFinite(n))) {
    return { ok: false, error: 'Enter 2 to 5 valid numbers.', solutions: [] };
  }
  if (!Number.isFinite(target)) {
    return { ok: false, error: 'Enter a valid target number.', solutions: [] };
  }

  const found = new Set<string>();
  const EPS = 1e-6;

  const search = (items: ExprItem[]) => {
    if (found.size >= maxSolutions) return;
    if (items.length === 1) {
      if (Math.abs(items[0].value - target) < EPS) {
        const clean = items[0].expr.startsWith('(') && items[0].expr.endsWith(')')
          ? items[0].expr.slice(1, -1)
          : items[0].expr;
        found.add(`${clean} = ${target}`);
      }
      return;
    }

    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const rest: ExprItem[] = [];
        for (let k = 0; k < items.length; k++) {
          if (k !== i && k !== j) rest.push(items[k]);
        }
        const a = items[i];
        const b = items[j];
        const candidates: ExprItem[] = [
          { value: a.value + b.value, expr: `(${a.expr} + ${b.expr})` },
          { value: a.value * b.value, expr: `(${a.expr} × ${b.expr})` },
          { value: a.value - b.value, expr: `(${a.expr} − ${b.expr})` },
          { value: b.value - a.value, expr: `(${b.expr} − ${a.expr})` },
        ];
        if (Math.abs(b.value) > EPS) {
          candidates.push({ value: a.value / b.value, expr: `(${a.expr} ÷ ${b.expr})` });
        }
        if (Math.abs(a.value) > EPS) {
          candidates.push({ value: b.value / a.value, expr: `(${b.expr} ÷ ${a.expr})` });
        }
        for (const cand of candidates) {
          rest.push(cand);
          search(rest);
          rest.pop();
          if (found.size >= maxSolutions) return;
        }
      }
    }
  };

  search(numbers.map((n) => ({ value: n, expr: String(n) })));
  return { ok: true, solutions: Array.from(found) };
}

// ---------- Number Sequence Predictor ----------
export interface SequenceResult {
  ok: boolean;
  error?: string;
  rule?: string;
  nextTerms?: number[];
  confidence?: 'exact' | 'pattern';
  details?: string[];
}

function roundClean(n: number): number {
  return Math.abs(n - Math.round(n)) < 1e-9 ? Math.round(n) : Math.round(n * 1e6) / 1e6;
}

export function predictSequence(raw: string): SequenceResult {
  const nums = raw
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);

  if (nums.length < 3 || nums.some((n) => !Number.isFinite(n))) {
    return { ok: false, error: 'Enter at least 3 numbers separated by commas or spaces.' };
  }

  const allClose = (arr: number[], target: number) => arr.every((v) => Math.abs(v - target) < 1e-6);

  // 1. Constant
  if (allClose(nums, nums[0])) {
    return {
      ok: true,
      rule: `Constant sequence (${roundClean(nums[0])})`,
      nextTerms: [nums[0], nums[0], nums[0]],
      confidence: 'exact',
      details: ['Every term is identical.'],
    };
  }

  // 2. Arithmetic
  const diffs = nums.slice(1).map((v, i) => v - nums[i]);
  if (allClose(diffs, diffs[0])) {
    const d = diffs[0];
    const last = nums[nums.length - 1];
    return {
      ok: true,
      rule: `Arithmetic progression (common difference d = ${roundClean(d)})`,
      nextTerms: [roundClean(last + d), roundClean(last + 2 * d), roundClean(last + 3 * d)],
      confidence: 'exact',
      details: [`Each term adds ${roundClean(d)}.`, `Formula: aₙ = ${roundClean(nums[0])} + (n − 1) × ${roundClean(d)}`],
    };
  }

  // 3. Geometric
  if (nums.every((v) => Math.abs(v) > 1e-12)) {
    const ratios = nums.slice(1).map((v, i) => v / nums[i]);
    if (allClose(ratios, ratios[0])) {
      const r = ratios[0];
      const last = nums[nums.length - 1];
      return {
        ok: true,
        rule: `Geometric progression (common ratio r = ${roundClean(r)})`,
        nextTerms: [roundClean(last * r), roundClean(last * r * r), roundClean(last * r * r * r)],
        confidence: 'exact',
        details: [`Each term multiplies by ${roundClean(r)}.`, `Formula: aₙ = ${roundClean(nums[0])} × (${roundClean(r)})ⁿ⁻¹`],
      };
    }
  }

  // 4. Fibonacci-like (aₙ = aₙ₋₁ + aₙ₋₂)
  if (nums.length >= 4) {
    let fib = true;
    for (let i = 2; i < nums.length; i++) {
      if (Math.abs(nums[i] - (nums[i - 1] + nums[i - 2])) > 1e-6) {
        fib = false;
        break;
      }
    }
    if (fib) {
      const n1 = roundClean(nums[nums.length - 1] + nums[nums.length - 2]);
      const n2 = roundClean(nums[nums.length - 1] + n1);
      const n3 = roundClean(n1 + n2);
      return {
        ok: true,
        rule: 'Fibonacci-type sequence (each term = sum of previous two)',
        nextTerms: [n1, n2, n3],
        confidence: 'exact',
        details: [`aₙ = aₙ₋₁ + aₙ₋₂`],
      };
    }
  }

  // 5. Difference-of-differences / Polynomial (up to degree 4)
  const layers: number[][] = [nums];
  let curr = nums;
  const maxDepth = Math.min(4, nums.length - 2);
  for (let depth = 1; depth <= maxDepth; depth++) {
    const nextLayer = curr.slice(1).map((v, i) => v - curr[i]);
    layers.push(nextLayer);
    if (nextLayer.length >= 2 && allClose(nextLayer, nextLayer[0])) {
      // Extrapolate 3 terms
      const extrapolated = layers.map((l) => [...l]);
      for (let step = 0; step < 3; step++) {
        extrapolated[depth].push(nextLayer[0]);
        for (let k = depth - 1; k >= 0; k--) {
          const prevLast = extrapolated[k][extrapolated[k].length - 1];
          const diffLast = extrapolated[k + 1][extrapolated[k + 1].length - 1];
          extrapolated[k].push(prevLast + diffLast);
        }
      }
      const nextTerms = extrapolated[0].slice(nums.length).map(roundClean);
      const labels = ['Linear', 'Quadratic', 'Cubic', 'Quartic'];
      return {
        ok: true,
        rule: `${labels[depth - 1] ?? `Degree-${depth}`} polynomial pattern (constant ${depth}${depth === 2 ? 'nd' : depth === 3 ? 'rd' : 'th'} difference = ${roundClean(nextLayer[0])})`,
        nextTerms,
        confidence: 'exact',
        details: layers.slice(1).map((l, i) => `Diff level ${i + 1}: ${l.map(roundClean).join(', ')}`),
      };
    }
    curr = nextLayer;
  }

  // 6. Geometric differences (e.g. 2, 5, 11, 23, 47 -> +3, +6, +12, +24)
  if (diffs.length >= 3 && diffs.every((d) => Math.abs(d) > 1e-12)) {
    const dRatios = diffs.slice(1).map((d, i) => d / diffs[i]);
    if (allClose(dRatios, dRatios[0])) {
      const r = dRatios[0];
      let d = diffs[diffs.length - 1];
      let last = nums[nums.length - 1];
      const nextTerms: number[] = [];
      for (let i = 0; i < 3; i++) {
        d *= r;
        last += d;
        nextTerms.push(roundClean(last));
      }
      return {
        ok: true,
        rule: `Exponential-step pattern (differences multiply by ${roundClean(r)})`,
        nextTerms,
        confidence: 'pattern',
        details: [`Differences: ${diffs.map(roundClean).join(', ')}`],
      };
    }
  }

  // 7. Linear recurrence aₙ = k·aₙ₋₁ + c (check using first 3 terms)
  if (nums.length >= 4 && Math.abs(nums[1] - nums[0]) > 1e-9) {
    const k = (nums[2] - nums[1]) / (nums[1] - nums[0]);
    const c = nums[1] - k * nums[0];
    let okRec = true;
    for (let i = 1; i < nums.length; i++) {
      if (Math.abs(nums[i] - (k * nums[i - 1] + c)) > 1e-5) {
        okRec = false;
        break;
      }
    }
    if (okRec) {
      let last = nums[nums.length - 1];
      const nextTerms: number[] = [];
      for (let i = 0; i < 3; i++) {
        last = k * last + c;
        nextTerms.push(roundClean(last));
      }
      return {
        ok: true,
        rule: `Linear recurrence: aₙ = ${roundClean(k)}·aₙ₋₁ ${c >= 0 ? '+' : '−'} ${roundClean(Math.abs(c))}`,
        nextTerms,
        confidence: 'exact',
        details: [`Verified across all ${nums.length} input terms.`],
      };
    }
  }

  return {
    ok: false,
    error: 'No exact algebraic pattern found locally. Try "Ask Bitu" for tricky riddles or alternating word sequences.',
  };
}

// ---------- Magic Square Generator ----------
export interface MagicSquareResult {
  size: number;
  constant: number;
  grid: number[][];
}

export function generateMagicSquare(n: 3 | 4 | 5): MagicSquareResult {
  const constant = (n * (n * n + 1)) / 2;
  if (n === 4) {
    // Doubly-even 4x4 complement method
    const grid = Array.from({ length: 4 }, (_, r) =>
      Array.from({ length: 4 }, (_, c) => {
        const val = r * 4 + c + 1;
        const onDiag = r === c || r + c === 3;
        return onDiag ? 17 - val : val;
      })
    );
    return { size: 4, constant, grid };
  }
  // Odd order Siamese method (3 or 5)
  const grid = Array.from({ length: n }, () => Array<number>(n).fill(0));
  let r = 0;
  let c = Math.floor(n / 2);
  for (let num = 1; num <= n * n; num++) {
    grid[r][c] = num;
    const nr = (r - 1 + n) % n;
    const nc = (c + 1) % n;
    if (grid[nr][nc] !== 0) {
      r = (r + 1) % n;
    } else {
      r = nr;
      c = nc;
    }
  }
  return { size: n, constant, grid };
}

// ---------- Offline Anagram & Word Unscramble Helper ----------
const COMMON_WORDS = [
  'about','above','abuse','actor','acute','admit','adopt','adult','after','again','agent','agree','ahead','alarm','album','alert','alike','alive','allow','alone','along','alter','angel','anger','angle','angry','apart','apple','apply','arena','argue','arise','array','aside','asset','audio','audit','avoid','awake','award','aware',
  'badly','baker','basic','basis','beach','began','begin','being','below','bench','birth','black','blame','blind','block','blood','board','boost','booth','bound','brain','brand','bread','break','breed','brief','bring','broad','broke','brown','build','built','buyer',
  'cable','carry','catch','cause','chain','chair','chart','chase','cheap','check','chest','chief','child','china','chose','civil','claim','class','clean','clear','click','clock','close','coach','coast','could','count','court','cover','craft','crash','cream','crime','cross','crowd','crown','curve','cycle',
  'daily','dance','dated','dealt','death','debut','delay','depth','doing','doubt','dozen','draft','drama','drawn','dream','dress','drill','drink','drive','drove',
  'eager','early','earth','eight','elite','empty','enemy','enjoy','enter','entry','equal','error','event','every','exact','exist','extra',
  'faith','false','fault','fiber','field','fifth','fifty','fight','final','first','fixed','flash','fleet','floor','fluid','focus','force','forth','forty','forum','found','frame','frank','fraud','fresh','front','fruit','fully','funny',
  'giant','given','glass','globe','going','grace','grade','grand','grant','grass','great','green','gross','group','grown','guard','guess','guest','guide',
  'happy','heart','heavy','hence','horse','hotel','house','human',
  'ideal','image','index','inner','input','issue',
  'joint','judge',
  'known',
  'label','large','laser','later','laugh','layer','learn','lease','least','leave','legal','level','light','limit','local','logic','loose','lower','lucky','lunch',
  'magic','major','maker','march','match','maybe','mayor','meant','media','metal','might','minor','minus','mixed','model','money','month','moral','motor','mount','mouse','mouth','movie','music',
  'needs','never','newly','night','noise','north','noted','novel','nurse',
  'occur','ocean','offer','often','order','other','ought','outer','owner',
  'paint','panel','paper','party','peace','peter','phase','phone','photo','piece','pilot','pitch','place','plain','plane','plant','plate','point','pound','power','press','price','pride','prime','print','prior','prize','proof','proud','prove',
  'queen','quick','quiet','quite',
  'radio','raise','range','rapid','ratio','reach','ready','refer','right','river','robot','roman','rough','round','route','royal','rural',
  'scale','scene','scope','score','sense','serve','seven','shall','shape','share','sharp','sheet','shelf','shell','shift','shirt','shock','shoot','short','shown','sight','since','sixth','sixty','sized','skill','sleep','slide','small','smart','smile','smith','smoke','solid','solve','sorry','sound','south','space','spare','speak','speed','spend','spent','split','spoke','sport','staff','stage','stake','stand','start','state','steam','steel','stick','still','stock','stone','stood','store','storm','story','strip','stuck','study','stuff','style','sugar','suite','super','sweet',
  'table','taken','taste','teach','teeth','thank','theft','their','theme','there','these','thick','thing','think','third','those','three','threw','throw','tight','times','tired','title','today','topic','total','touch','tough','tower','track','trade','train','treat','trend','trial','tried','tries','truck','truly','trust','truth','twice',
  'under','undue','union','unity','until','upper','upset','urban','usage','usual',
  'valid','value','video','virus','visit','vital','voice',
  'waste','watch','water','wheel','where','which','while','white','whole','whose','woman','world','worry','worse','worst','worth','would','wound','write','wrong',
  'yield','young','youth',
  'angle','angel','earth','heart','listen','silent','binary','brainy','cinema','iceman','rescue','secure','search','arches','plates','staple','planet','parent','stream','master','carets','reacts','traces','crates','danger','garden','ranged','detail','dilate','island','signal','aligns','simple','imples','puzzle','solver','python','energy','newton','vector','matrix','circle','square','sphere','volume','degree','radius','photon','proton','charge','optics','tensor','cosmos','galaxy','meteor','comet','prism','laser','radar','sonar','virus','plant','flora','fauna','river','cloud','storm','breeze','forest','desert','island','valley','bridge','castle','market','school','temple','family','friend','father','mother','sister','brother','uncle','aunt','child','house','mirror','window','candle','guitar','violin','flute','piano','drum','book','page','poem','song','note','code','data','byte','file','link','menu','star','moon','sun','sky','sea','ice','fire','wind','rain','snow','gold','iron','zinc','salt','sand','soil','rock','wood','silk','wool','tea','rice','milk','bread','cake','soup','salt','plum','pear','lime','fig','oat','nut','egg','bee','ant','owl','fox','cat','dog','cow','hen','bat','ram','ape','elk','yak','cod','eel','jay',
  'listen','silent','enlist','tinsel','inlets','stop','pots','tops','spot','post','opts','star','rats','arts','tars','flow','wolf','fowl','race','care','acre','earth','heart','hater','alert','alter','later','read','dear','dare','evil','live','vile','veil','save','vase','meat','team','mate','tame','item','time','emit','mite','pale','leap','peal','plea','deal','lead','lade','lamp','palm','form','from','note','tone','loop','pool','polo','tool','loot','dual','laud','calm','clam','bare','bear','brae','diet','edit','tide','tied','dust','stud','east','seat','eats','sate','teas','fate','feat','fiat','flow','fowl','wolf','gale','glow','grow','hair','heal','help','hero','hide','hill','hint','hire','hold','hole','home','hope','horn','hour','idea','into','join','joke','jump','just','keep','kind','king','kite','knee','knew','knot','know','lake','land','last','late','lazy','leaf','left','lend','less','life','lift','line','list','load','loan','lock','logo','long','look','lord','loss','lost','loud','love','luck','made','mail','main','make','male','many','mark','mass','math','meal','mean','meet','menu','mile','milk','mind','mine','miss','mode','mood','more','most','move','much','must','name','navy','near','neat','neck','need','news','next','nice','nine','none','nose','noun','open','oral','ours','over','pack','page','paid','pair','park','part','pass','past','path','peak','pick','pink','plan','play','plot','plug','plus','poem','poet','poll','poor','port','pull','pure','push','race','rail','rain','rank','rare','rate','real','rent','rest','rice','rich','ride','ring','rise','risk','road','rock','role','roll','roof','room','root','rope','rose','rule','rush','safe','said','sake','sale','same','sand','save','seat','seed','seek','seem','seen','self','sell','send','sent','ship','shoe','shop','shot','show','shut','sick','side','sign','silk','sing','sink','site','size','skin','slow','snow','soft','soil','sold','sole','some','song','soon','sort','soul','spin','stay','step','stop','such','suit','sure','swim','tail','take','talk','tall','tank','tape','task','taxi','tell','tend','tent','term','test','text','that','them','then','thin','this','thus','till','tiny','told','toll','tone','took','tour','town','tree','trim','trip','true','tube','tune','turn','twin','type','unit','upon','used','user','vary','vast','very','vice','view','vote','wage','wait','wake','walk','wall','want','warm','wash','wave','ways','weak','wear','week','well','went','were','west','what','when','whom','wide','wife','wild','will','wind','wine','wing','wire','wise','wish','with','wood','word','wore','work','yard','yeah','year','your','zero','zone',
  'assam','india','guwahati','jorhat','dibrugarh','tezpur','silchar','delhi','mumbai','chennai','kolkata','science','physics','biology','chemistry','history','algebra','calculus','geometry','trigonometry','gravity','quantum','relativity','molecule','electron','neutron','velocity','momentum','friction','pressure','density','pendulum','triangle','cylinder','pyramid','hexagon','octagon','polygon','pattern','mystery','riddle','anagram','sudoku','number','factor','prime','square','series','sequence','answer','problem','formula','equation','solution','result','matrix','vector','scalar','function','integral','fraction','percent','decimal','binary','octal','hexadecimal','average','median','variance','standard','minimum','maximum',
];

const UNIQUE_WORDS = Array.from(new Set(COMMON_WORDS));

function canMatchWildcard(letters: string, word: string): boolean {
  if (letters.length !== word.length) return false;
  const counts = new Map<string, number>();
  let wildcards = 0;
  for (const ch of letters) {
    if (ch === '?' || ch === '*') wildcards++;
    else counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }
  for (const ch of word) {
    const c = counts.get(ch) ?? 0;
    if (c > 0) {
      counts.set(ch, c - 1);
    } else if (wildcards > 0) {
      wildcards--;
    } else {
      return false;
    }
  }
  return true;
}

export function unscrambleLetters(raw: string): { ok: boolean; error?: string; exact: string[]; subwords: string[] } {
  const letters = raw.toLowerCase().replace(/[^a-z?*]/g, '');
  if (letters.length < 2 || letters.length > 14) {
    return { ok: false, error: 'Enter 2 to 14 letters (use ? as a wildcard).', exact: [], subwords: [] };
  }
  const exact: string[] = [];
  const subwords: string[] = [];

  const poolCounts = new Map<string, number>();
  let wild = 0;
  for (const ch of letters) {
    if (ch === '?' || ch === '*') wild++;
    else poolCounts.set(ch, (poolCounts.get(ch) ?? 0) + 1);
  }

  for (const w of UNIQUE_WORDS) {
    if (w.length === letters.length) {
      if (canMatchWildcard(letters, w)) exact.push(w);
    } else if (w.length >= 3 && w.length < letters.length) {
      const rem = new Map(poolCounts);
      let remWild = wild;
      let ok = true;
      for (const ch of w) {
        const c = rem.get(ch) ?? 0;
        if (c > 0) rem.set(ch, c - 1);
        else if (remWild > 0) remWild--;
        else { ok = false; break; }
      }
      if (ok) subwords.push(w);
    }
  }
  subwords.sort((a, b) => b.length - a.length || a.localeCompare(b));
  return { ok: true, exact, subwords: subwords.slice(0, 24) };
}
