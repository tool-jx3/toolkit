/**
 * 建置的切分：每頁只載入它用到的元件與模組（2026-12；DESIGN.md 4.0「每頁只載用到的元件」）。
 *
 * - 模組的入口（`src/ui`、`src/core`、`src/ccfolia` 底下的 `index.ts`，例如總入口 `@/ui`）：打包器預設把每個模組都當成
 *   可能有副作用，經過入口 import 一個名稱，就會把入口連帶的每個模組都打包進那一頁。這裡把入口標成沒有副作用，
 *   打包器直接連到真正用到的檔案；沒有用到入口自己的任何名稱時，入口本身也不打包。
 *   標之前自動檢查每個入口「import 時不做事」：頂層只有 re-export、import、宣告，宣告的初值只有字面值（含 `String.raw`）、
 *   函式、類別、`new Map／Set／RegExp`、zustand 的 `create()`（`importTimeWork`）。不符合的不標，而且建置失敗（`bundleBudget`）。
 *   其他模組（元件、CSS、一般的模組）一律照打包器自己的判斷。
 * - 區塊的合併：只做上面那一步，每頁要載入 60 幾個檔（一半以上是 0.2～0.7 kB 的 lucide 圖示，各自一個檔）。
 *   `pageChunkGroups` 把每一頁都用的、多數頁都用的小模組、圖示合成幾個區塊。
 * - 建置時的檢查（`bundleBudget`）：入口都符合上面的規則、入口都標成沒有副作用、首頁第一次載入的 JS 沒有超過上限；
 *   不符就讓建置失敗（CI 會建置）。
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { type Plugin, parseSync, type Rolldown } from 'vite';

/** 訊息裡的路徑：相對於目前的資料夾（web/） */
const shortPath = (f: string) => path.relative(process.cwd(), f) || f;

/** 找入口（index.ts）的資料夾（相對於 src） */
export const ENTRY_DIRS = ['ui', 'core', 'ccfolia'] as const;

/* oxc 的 ESTree 節點；只讀 type 與幾個欄位，用寬鬆的型別 */
// biome-ignore lint/suspicious/noExplicitAny: AST 節點的種類很多，這裡只依 type 分派
type Node = any;

/** 初值裡可以 new 的建構式（建立自己的空容器或正規表示式） */
const ALLOWED_NEW = new Set(['Map', 'Set', 'RegExp']);
/** 只包住一個運算式的 TypeScript 語法 */
const TS_WRAPPERS = new Set([
  'TSAsExpression',
  'TSSatisfiesExpression',
  'TSNonNullExpression',
  'TSTypeAssertion',
  'TSInstantiationExpression',
  'ParenthesizedExpression',
]);

interface Context {
  code: string;
  /** 從 zustand import 的 `create` 在這個檔裡的名字 */
  zustandCreate: Set<string>;
}

const lineOf = (ctx: Context, node: Node) => ctx.code.slice(0, node.start).split('\n').length;
const snippet = (ctx: Context, node: Node) =>
  ctx.code.slice(node.start, Math.min(node.end, node.start + 60)).replace(/\s+/g, ' ');

/** 初值（或類別的靜態欄位、計算的鍵）在 import 時求值會不會做事；會的話回傳原因 */
function valueWork(ctx: Context, n: Node): string | null {
  if (n == null) return null;
  if (TS_WRAPPERS.has(n.type)) return valueWork(ctx, n.expression);
  switch (n.type) {
    case 'Literal':
    case 'Identifier':
    case 'ThisExpression':
    case 'MetaProperty':
    case 'ArrowFunctionExpression':
    case 'FunctionExpression':
      return null;
    case 'TemplateLiteral':
      return firstWork(ctx, n.expressions);
    case 'TaggedTemplateExpression':
      /* String.raw`…` 就是一個字串（core/lyrics 的正規表示式用它）；其他的標籤是呼叫函式 */
      return isStringRaw(n.tag) ? valueWork(ctx, n.quasi) : `呼叫 ${snippet(ctx, n.tag)}\`…\``;
    case 'ArrayExpression':
      return firstWork(ctx, n.elements);
    case 'SpreadElement':
      return valueWork(ctx, n.argument);
    case 'ObjectExpression':
      return firstWork(
        ctx,
        n.properties.flatMap((p: Node) =>
          p.type === 'SpreadElement' ? [p] : [p.computed ? p.key : null, p.value],
        ),
      );
    case 'MemberExpression':
      return valueWork(ctx, n.object) ?? (n.computed ? valueWork(ctx, n.property) : null);
    case 'ChainExpression':
      return valueWork(ctx, n.expression);
    case 'UnaryExpression':
      return n.operator === 'delete' ? '刪除屬性' : valueWork(ctx, n.argument);
    case 'BinaryExpression':
    case 'LogicalExpression':
      return valueWork(ctx, n.left) ?? valueWork(ctx, n.right);
    case 'ConditionalExpression':
      return valueWork(ctx, n.test) ?? valueWork(ctx, n.consequent) ?? valueWork(ctx, n.alternate);
    case 'ClassExpression':
      return classWork(ctx, n);
    case 'NewExpression':
      if (n.callee.type === 'Identifier' && ALLOWED_NEW.has(n.callee.name)) {
        return firstWork(ctx, n.arguments);
      }
      return `new ${snippet(ctx, n.callee)}()`;
    case 'CallExpression':
      if (n.callee.type === 'Identifier' && ctx.zustandCreate.has(n.callee.name)) {
        return firstWork(ctx, n.arguments);
      }
      return `呼叫 ${snippet(ctx, n.callee)}()`;
    default:
      return snippet(ctx, n);
  }
}

const isStringRaw = (tag: Node) =>
  tag.type === 'MemberExpression' &&
  !tag.computed &&
  tag.object.type === 'Identifier' &&
  tag.object.name === 'String' &&
  tag.property.name === 'raw';

function firstWork(ctx: Context, nodes: readonly Node[]): string | null {
  for (const n of nodes) {
    const w = valueWork(ctx, n);
    if (w) return w;
  }
  return null;
}

/** 類別：繼承的對象、裝飾器、計算的鍵、靜態欄位的初值、static 區塊在定義時就會執行 */
function classWork(ctx: Context, c: Node): string | null {
  if (c.decorators?.length) return '裝飾器';
  const sup = valueWork(ctx, c.superClass);
  if (sup) return sup;
  for (const m of c.body.body) {
    if (m.type === 'StaticBlock') return 'static 區塊';
    if (m.decorators?.length) return '裝飾器';
    const key = m.computed ? valueWork(ctx, m.key) : null;
    if (key) return key;
    if (m.static && (m.type === 'PropertyDefinition' || m.type === 'AccessorProperty')) {
      const v = valueWork(ctx, m.value);
      if (v) return v;
    }
  }
  return null;
}

/** 一個頂層敘述在 import 時會不會做事；會的話回傳原因 */
function statementWork(ctx: Context, s: Node): string | null {
  switch (s.type) {
    case 'ImportDeclaration':
      return s.importKind === 'type' || s.specifiers.length > 0 ? null : '副作用 import';
    case 'ExportAllDeclaration':
    case 'EmptyStatement':
    case 'FunctionDeclaration':
    case 'TSDeclareFunction':
    case 'TSInterfaceDeclaration':
    case 'TSTypeAliasDeclaration':
      return null;
    case 'TSModuleDeclaration':
      return s.declare ? null : 'namespace';
    case 'ExportNamedDeclaration':
      return s.declaration ? statementWork(ctx, s.declaration) : null;
    case 'ExportDefaultDeclaration':
      return /^(FunctionDeclaration|ClassDeclaration|TSInterfaceDeclaration)$/.test(
        s.declaration.type,
      )
        ? statementWork(ctx, s.declaration)
        : valueWork(ctx, s.declaration);
    case 'ClassDeclaration':
      return classWork(ctx, s);
    case 'VariableDeclaration': {
      if (!['const', 'let', 'var'].includes(s.kind)) return `${s.kind} 宣告`;
      for (const d of s.declarations) {
        if (d.id.type !== 'Identifier') return '解構';
        const w = valueWork(ctx, d.init);
        if (w) return w;
      }
      return null;
    }
    case 'TSEnumDeclaration':
      return 'enum';
    default:
      return s.type === 'ExpressionStatement' ? `執行 ${snippet(ctx, s)}` : s.type;
  }
}

/**
 * 入口（index.ts）在 import 時會不會做事：頂層只能有 re-export、import（不能是副作用 import）、函式與類別的宣告、
 * 型別，以及 const／let 宣告——初值只能是字面值（含 `String.raw` 的樣板字串）、函式、類別（沒有 static 區塊與裝飾器）、物件與陣列、
 * `new Map／Set／RegExp`、從 zustand import 的 `create()`，以及它們的組合（運算、取屬性）。
 * 符合時回傳 null；不符合時回傳第一個問題（「第 N 行：…」）。解析失敗也算不符合。
 */
export function importTimeWork(code: string, filename = 'index.ts'): string | null {
  const { program, errors } = parseSync(filename, code, { lang: 'ts', sourceType: 'module' });
  if (errors.length > 0) return `解析失敗：${errors[0]?.message ?? ''}`;
  const zustandCreate = new Set<string>();
  for (const s of program.body as Node[]) {
    if (s.type !== 'ImportDeclaration' || s.source.value !== 'zustand' || s.importKind === 'type')
      continue;
    for (const sp of s.specifiers) {
      if (
        sp.type === 'ImportSpecifier' &&
        sp.importKind !== 'type' &&
        sp.imported.name === 'create'
      )
        zustandCreate.add(sp.local.name);
    }
  }
  const ctx: Context = { code, zustandCreate };
  for (const s of program.body as Node[]) {
    const w = statementWork(ctx, s);
    if (w) return `第 ${lineOf(ctx, s)} 行：${w}`;
  }
  return null;
}

function indexFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return indexFiles(full);
    return name === 'index.ts' || name === 'index.tsx' ? [full] : [];
  });
}

export interface EntryScan {
  /** import 時不做事的入口（絕對路徑，排序）：標成沒有副作用 */
  marked: string[];
  /** 會做事的入口與原因：不標，建置失敗 */
  skipped: { file: string; reason: string }[];
}

/** srcDir 底下 ui、core、ccfolia 裡的每個 index.ts 是不是在 import 時不做事 */
export function scanEntries(srcDir: string): EntryScan {
  const scan: EntryScan = { marked: [], skipped: [] };
  for (const file of ENTRY_DIRS.flatMap((d) => indexFiles(path.join(srcDir, d))).sort()) {
    const reason = importTimeWork(readFileSync(file, 'utf8'), file);
    if (reason) scan.skipped.push({ file, reason });
    else scan.marked.push(file);
  }
  return scan;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** 絕對路徑 → 不分 / 與 \ 的完整比對 */
const pathPattern = (file: string) => file.split(/[\\/]/).map(escapeRe).join('[\\\\/]');

/** `build.rolldownOptions.treeshake.moduleSideEffects`：這些入口沒有副作用，其他模組照打包器的判斷 */
export function entrySideEffects(entries: readonly string[]): Rolldown.TreeshakingOptions {
  if (entries.length === 0) return {};
  return {
    moduleSideEffects: [
      { test: new RegExp(`^(?:${entries.map(pathPattern).join('|')})$`), sideEffects: false },
    ],
  };
}

/** lucide 的圖示（一個圖示一個模組，打包後 0.2～0.7 kB） */
const LUCIDE_ICON = /[\\/]node_modules[\\/]lucide-react[\\/]dist[\\/]esm[\\/]icons[\\/]/;

/**
 * 區塊的合併（`build.rolldownOptions.output.codeSplitting.groups`）。只合第一次載入的模組（`$initial`），
 * 只有動態載入的照預設切。`pages`＝頁面數（首頁＋registry 的工具頁）；門檻是頁數的比例，工具增加時跟著變。
 *
 * - shared：每一頁都用的（React、Radix 的對話框與提示、按鈕、文字欄、主題、registry、樣式）。
 * - icons-common、icons：lucide 圖示依用到的頁數分兩層（6 成以上、15% 以上）；用到的頁更少的照預設切。
 * - common：8 成以上的頁都用的小模組（10 kB 以下，例如外框、設定面板的控制項、自動儲存），連同它們用到的套件。
 *
 * 合併的代價是有些頁會多載入一點用不到的程式；數值是 2026-12 量過的折衷（docs/refactor/internal/2026-12-bundle.md）。
 * `minShareCount` 數的是第一次載入它的頁數。
 */
export function pageChunkGroups(pages: number): Rolldown.CodeSplittingGroup[] {
  const share = (ratio: number) => Math.max(2, Math.ceil(pages * ratio));
  return [
    { name: 'shared', tags: ['$initial'], minShareCount: pages, priority: 40 },
    {
      name: 'icons-common',
      test: LUCIDE_ICON,
      tags: ['$initial'],
      minShareCount: share(0.6),
      priority: 30,
    },
    {
      name: 'icons',
      test: LUCIDE_ICON,
      tags: ['$initial'],
      minShareCount: share(0.15),
      priority: 29,
    },
    {
      name: 'common',
      tags: ['$initial'],
      maxModuleSize: 10_000,
      minShareCount: share(0.8),
      priority: 20,
    },
  ];
}

/** 一個入口第一次載入的區塊：入口區塊加上它靜態 import 的全部區塊（和頁面的 modulepreload 相同） */
export function initialChunks(
  bundle: Rolldown.OutputBundle,
  facadeModuleId: string,
): Rolldown.OutputChunk[] | null {
  const chunks = new Map<string, Rolldown.OutputChunk>();
  for (const item of Object.values(bundle))
    if (item.type === 'chunk') chunks.set(item.fileName, item);
  const entry = [...chunks.values()].find((c) => c.isEntry && c.facadeModuleId === facadeModuleId);
  if (!entry) return null;
  const seen = new Map<string, Rolldown.OutputChunk>();
  const stack = [entry];
  while (stack.length > 0) {
    const c = stack.pop()!;
    if (seen.has(c.fileName)) continue;
    seen.set(c.fileName, c);
    for (const f of c.imports) {
      const dep = chunks.get(f);
      if (dep) stack.push(dep);
    }
  }
  return [...seen.values()];
}

export interface BundleBudgetOptions {
  /** 入口的檢查結果（`scanEntries`） */
  entries: EntryScan;
  /** 首頁的 HTML（入口區塊的 facadeModuleId） */
  homeEntry: string;
  /** 首頁第一次載入的 JS 上限（bytes，壓縮〔minify〕後） */
  homeMaxBytes: number;
}

/** treeshake 設定裡沒有標成「沒有副作用」的入口（只認 `entrySideEffects` 產生的規則形式） */
export function unmarkedEntries(
  treeshake: Rolldown.InputOptions['treeshake'],
  entries: readonly string[],
): string[] {
  const rules =
    treeshake && typeof treeshake === 'object' && Array.isArray(treeshake.moduleSideEffects)
      ? treeshake.moduleSideEffects
      : [];
  const marked = (id: string) =>
    rules.some(
      (r) =>
        typeof r === 'object' &&
        r.sideEffects === false &&
        r.test instanceof RegExp &&
        r.test.test(id),
    );
  return entries.filter((id) => !marked(id));
}

/** 入口的檢查不過時的錯誤訊息（沒有問題時 null） */
export function entryScanError(scan: EntryScan): string | null {
  if (scan.skipped.length === 0) return null;
  return (
    'index.ts（ui、core、ccfolia 的入口）不可以在 import 時做事（DESIGN.md 4.0「每頁只載用到的元件」）：' +
    scan.skipped.map((s) => `${shortPath(s.file)} ${s.reason}`).join('；') +
    '。把這段程式搬到別的檔（入口只 re-export 它），或改成允許的初值。'
  );
}

/**
 * 建置時的檢查：入口沒有變回「有副作用」（那樣每一頁又會載入整組元件）。不符就讓建置失敗（CI 會建置）。
 * 1. 每個入口（index.ts）在 import 時都不做事（`importTimeWork`）；
 * 2. 每個入口在打包設定裡都標成「沒有副作用」；
 * 3. 首頁第一次載入的 JS 不超過 `homeMaxBytes`（首頁只用 React 與幾個小元件；入口一退步就會超過）。
 */
export function bundleBudget(opts: BundleBudgetOptions): Plugin {
  let problem: string | null = null;
  return {
    name: 'toolkit-bundle-budget',
    apply: 'build',
    options(input) {
      const scanError = entryScanError(opts.entries);
      if (scanError) throw new Error(scanError);
      const unmarked = unmarkedEntries(input.treeshake, opts.entries.marked);
      if (unmarked.length > 0) {
        throw new Error(
          `這些 index.ts 沒有標成沒有副作用（vite.config.ts 的 treeshake 要用 build/chunks.ts 的 entrySideEffects）：${unmarked.map(shortPath).join('、')}`,
        );
      }
      return null;
    },
    /* 產生區塊時量，寫完檔才報錯：在 generateBundle 裡報錯的話，組網站的外掛（build/plugins.ts）找不到產物，
       它的錯誤訊息會蓋掉這裡的 */
    generateBundle(_options, bundle) {
      problem = null;
      const home = initialChunks(bundle, opts.homeEntry);
      if (!home) {
        problem = `找不到首頁的入口區塊：${shortPath(opts.homeEntry)}`;
        return;
      }
      const size = (c: Rolldown.OutputChunk) => Buffer.byteLength(c.code);
      const bytes = home.reduce((sum, c) => sum + size(c), 0);
      if (bytes > opts.homeMaxBytes) {
        const top = [...home]
          .sort((a, b) => size(b) - size(a))
          .slice(0, 5)
          .map((c) => `${c.fileName}（${(size(c) / 1000).toFixed(1)} kB）`)
          .join('、');
        problem =
          `首頁第一次載入的 JS 是 ${(bytes / 1000).toFixed(1)} kB，超過上限 ${(opts.homeMaxBytes / 1000).toFixed(0)} kB。` +
          `常見原因：入口（例如 @/ui）沒有標成沒有副作用，或首頁 import 了大的元件。最大的區塊：${top}`;
      }
    },
    writeBundle() {
      if (problem) this.error(problem);
    },
  };
}
