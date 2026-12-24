/**
 * 光紋：一小段純量算式（TsubuNova 的格式），決定曲面或石頭上每一點多亮、什麼顏色。
 * 使用者可以自己寫，所以先整段解析，只留下認得的函式、數字與名稱，再重新組成 GLSL——
 * 不認得的東西進不了顯示卡。
 */
export type PatternUse = 'surface' | 'rock';
const COMMON = ['x', 'y', 'z', 't', 'red', 'green', 'blue', 'pi', 'tau', 'r', 'a'];
export const patternInputs = (use: PatternUse) => [
  ...COMMON,
  ...(use === 'rock' ? ['light', 'glow'] : ['facing']),
];
/** 函式 → 幾個參數、GLSL 裡叫什麼 */
const FUNCTIONS = new Map<string, readonly [args: number, name: string]>([
  ...['sin', 'cos', 'abs', 'floor', 'ceil', 'fract', 'sign'].map((f) => [f, [1, f]] as const),
  ...['min', 'max', 'step'].map((f) => [f, [2, f]] as const),
  ['tanh', [1, 'pTanh']],
  ['sqrt', [1, 'pSqrt']],
  ['exp', [1, 'pExp']],
  ['log', [1, 'pLog']],
  ['saturate', [1, 'sat']],
  ['pow', [2, 'pPow']],
  ['mod', [2, 'pMod']],
  ['atan2', [2, 'pAtan']],
  ['length', [2, 'pLength']],
  ['noise', [2, 'noise2']],
  ['fbm', [2, 'cloud2']],
  ['smoothstep', [3, 'pSmooth']],
  ['mix', [3, 'mix']],
  ['clamp', [3, 'pClamp']],
]);
export const patternFunctions = [...FUNCTIONS.keys()];
export const MAX_CODE = 3072;
const MAX_WORK = 560;
const MAX_STEPS = 256;

export class PatternError extends Error {
  readonly line: number;
  constructor(message: string, line: number) {
    super(line ? `第 ${line} 行：${message}` : message);
    this.line = line;
  }
}
export interface Pattern {
  /** GLSL 的函式主體：設好 pattern(...) 的內容 */
  body: string;
  key: string;
}
const cache = new Map<string, Pattern>();
interface Token {
  text: string;
  line: number;
}
function* scan(code: string): Generator<Token> {
  const words =
    /(\s+|\/\/[^\r\n]*)|(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?|[A-Za-z_]\w*|[\s\S])/gy;
  let line = 1;
  for (let m = words.exec(code); m; m = words.exec(code)) {
    if (m[2]) yield { text: m[2], line };
    line += m[0].split('\n').length - 1;
  }
  yield { text: '', line };
}

/** 解析一段光紋；有錯丟 PatternError（訊息給使用者看） */
export function compilePattern(code: string, use: PatternUse): Pattern {
  const key = `${use}:${code}`;
  const old = cache.get(key);
  if (old) return old;
  if (!code.trim()) throw new PatternError('還沒有寫任何算式。', 0);
  if (code.length > MAX_CODE) throw new PatternError(`太長了，最多 ${MAX_CODE} 個字。`, 0);
  const tokens = [...scan(code)];
  let at = 0;
  let work = 0;
  let steps = 0;
  const inputs = new Set(patternInputs(use));
  /** 自己取的名稱 → GLSL 裡的名稱 */
  const names = new Map<string, string>();
  const now = () => tokens[at]!;
  const fail = (message: string): never => {
    throw new PatternError(message, now().line);
  };
  const take = (text: string) => {
    if (now().text !== text) return false;
    at++;
    return true;
  };
  const expect = (text: string) => {
    if (!take(text)) fail(`這裡應該是「${text}」，卻是「${now().text.slice(0, 20) || '結尾'}」。`);
  };
  const count = (cost: number) => {
    steps++;
    work += cost;
    if (steps > MAX_STEPS || work > MAX_WORK) fail('算式太多，會跑不動。少用幾個 fbm 試試。');
  };
  const value = (depth: number): string => {
    if (depth > 24) fail('括號太多層。');
    const word = now().text;
    if (take('-')) {
      count(1);
      return `(-${value(depth + 1)})`;
    }
    if (take('+')) return value(depth + 1);
    if (take('(')) {
      const v = sum(depth + 1);
      expect(')');
      return v;
    }
    if (/^[\d.]/.test(word) && word !== '.') {
      const n = Number(word);
      if (!Number.isFinite(n) || n > 1e5) fail('數字太大。');
      at++;
      const text = String(n);
      return /[.e]/.test(text) ? text : `${text}.0`;
    }
    const f = FUNCTIONS.get(word);
    if (f) {
      at++;
      count(word === 'fbm' ? 45 : word === 'noise' ? 9 : 1);
      expect('(');
      const args = [sum(depth + 1)];
      while (args.length < f[0]) {
        expect(',');
        args.push(sum(depth + 1));
      }
      expect(')');
      return `${f[1]}(${args.join(',')})`;
    }
    const own = names.get(word);
    if (own || inputs.has(word)) {
      at++;
      return own ?? `i_${word}`;
    }
    return fail(word ? `不認得「${word.slice(0, 32)}」。` : '算式還沒寫完。');
  };
  const product = (depth: number): string => {
    let v = value(depth);
    for (;;) {
      if (take('*')) v = `${v}*${value(depth)}`;
      else if (take('/')) v = `pDiv(${v},${value(depth)})`;
      else return v;
      count(1);
    }
  };
  const sum = (depth: number): string => {
    let v = product(depth);
    let many = false;
    for (;;) {
      const op = now().text;
      if (op !== '+' && op !== '-') return many ? `(${v})` : v;
      at++;
      many = true;
      v = `${v}${op}${product(depth)}`;
      count(1);
    }
  };
  const lines: string[] = [];
  while (!take('return')) {
    if (!now().text) fail('最後要有一行 return vec4(紅, 綠, 藍, 遮住多少);');
    if (!take('float')) take('let');
    const name = now().text;
    if (
      !/^[A-Za-z_]\w{0,39}$/.test(name) ||
      FUNCTIONS.has(name) ||
      ['float', 'let', 'vec4'].includes(name)
    )
      fail(`「${name.slice(0, 32)}」不能當名稱。`);
    if (names.has(name)) fail(`「${name}」已經用過了。`);
    at++;
    expect('=');
    const v = sum(0);
    expect(';');
    names.set(name, `v${names.size}`);
    lines.push(`float ${names.get(name)}=hold(${v});`);
  }
  expect('vec4');
  expect('(');
  const out = [sum(0)];
  while (out.length < 4) {
    expect(',');
    out.push(sum(0));
  }
  expect(')');
  expect(';');
  if (now().text) fail('return 後面不能再有東西。');
  lines.push(`return vec4(${out.map((v) => `hold(${v})`).join(',')});`);
  const pattern = { body: lines.join('\n'), key };
  if (cache.size >= 200) cache.delete(cache.keys().next().value!);
  cache.set(key, pattern);
  return pattern;
}
/** 只檢查，回傳錯誤訊息（沒錯是空字串） */
export function checkPattern(code: string, use: PatternUse): string {
  try {
    compilePattern(code, use);
    return '';
  } catch (e) {
    return e instanceof Error ? e.message : '看不懂。';
  }
}
