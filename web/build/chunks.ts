/**
 * 建置的切分：每頁只載入它用到的元件與模組（2026-12；DESIGN.md 4.0「引用方式」）。
 *
 * - 總入口（barrel）：`src/ui`、`src/core`、`src/ccfolia` 底下只有 re-export 的 `index.ts`。打包器預設把每個模組都當成
 *   可能有副作用，經過總入口 import 一個元件，就會把總入口連帶的每個模組都打包進那一頁。這裡把 barrel 標成沒有副作用，
 *   打包器直接連到真正用到的檔案。barrel 是自動找的：只有 re-export 與型別宣告的 `index.ts` 才算，其他模組（元件、
 *   會在 import 時做事的模組、CSS）一律照打包器自己的判斷。
 * - 區塊的合併：只做上面那一步，每頁要載入 60 幾個檔（一半以上是 0.2～0.7 kB 的 lucide 圖示，各自一個檔）。
 *   `pageChunkGroups` 把每一頁都用的、多數頁都用的小模組、圖示合成幾個區塊。
 * - 建置後的檢查（`bundleBudget`）：必須是 barrel 的總入口真的是 barrel、barrel 沒有被當成有副作用、首頁第一次載入的
 *   JS 沒有超過上限；不符就讓建置失敗（CI 會建置）。
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { type Plugin, parseSync, type Rolldown } from 'vite';

/** 訊息裡的路徑：相對於目前的資料夾（web/） */
const shortPath = (f: string) => path.relative(process.cwd(), f) || f;

/** 找 barrel 的資料夾（相對於 src） */
export const BARREL_DIRS = ['ui', 'core', 'ccfolia'] as const;

type Statement = ReturnType<typeof parseSync>['program']['body'][number];

/** 型別宣告（打包後不留任何程式） */
function isTypeOnly(s: Statement): boolean {
  if (s.type === 'TSInterfaceDeclaration' || s.type === 'TSTypeAliasDeclaration') return true;
  if (s.type === 'ImportDeclaration') return s.importKind === 'type';
  if (s.type === 'ExportNamedDeclaration') {
    if (s.exportKind === 'type' && !s.declaration) return true;
    return s.declaration ? isTypeOnly(s.declaration as Statement) : false;
  }
  return false;
}

/**
 * 是不是只有 re-export 的檔案（`export … from`、`export * from`；可以夾型別宣告）。
 * 一行自己的程式（常數、函式、副作用 import、`export { 本地的名稱 }`）都不算。
 */
export function isPureBarrel(code: string, filename = 'index.ts'): boolean {
  const { program, errors } = parseSync(filename, code, { lang: 'ts', sourceType: 'module' });
  if (errors.length > 0 || program.body.length === 0) return false;
  return program.body.every(
    (s) =>
      s.type === 'ExportAllDeclaration' ||
      (s.type === 'ExportNamedDeclaration' && s.source != null) ||
      isTypeOnly(s),
  );
}

function indexFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return indexFiles(full);
    return name === 'index.ts' || name === 'index.tsx' ? [full] : [];
  });
}

/** srcDir 底下 ui、core、ccfolia 裡只有 re-export 的 index.ts（絕對路徑，排序） */
export function findBarrels(srcDir: string): string[] {
  return BARREL_DIRS.flatMap((d) => indexFiles(path.join(srcDir, d)))
    .filter((f) => isPureBarrel(readFileSync(f, 'utf8'), f))
    .sort();
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** 絕對路徑 → 不分 / 與 \ 的完整比對 */
const pathPattern = (file: string) => file.split(/[\\/]/).map(escapeRe).join('[\\\\/]');

/** `build.rolldownOptions.treeshake.moduleSideEffects`：這些 barrel 沒有副作用，其他模組照打包器的判斷 */
export function barrelSideEffects(barrels: readonly string[]): Rolldown.TreeshakingOptions {
  if (barrels.length === 0) return {};
  return {
    moduleSideEffects: [
      { test: new RegExp(`^(?:${barrels.map(pathPattern).join('|')})$`), sideEffects: false },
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
  /** 找到的 barrel（`findBarrels`） */
  barrels: readonly string[];
  /** 一定要是 barrel 的檔案（絕對路徑）：總入口 `@/ui`、`@/ccfolia` */
  required: readonly string[];
  /** 首頁的 HTML（入口區塊的 facadeModuleId） */
  homeEntry: string;
  /** 首頁第一次載入的 JS 上限（bytes，壓縮〔minify〕後） */
  homeMaxBytes: number;
}

/** treeshake 設定裡沒有標成「沒有副作用」的 barrel（只認 `barrelSideEffects` 產生的規則形式） */
export function unmarkedBarrels(
  treeshake: Rolldown.InputOptions['treeshake'],
  barrels: readonly string[],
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
  return barrels.filter((id) => !marked(id));
}

/**
 * 建置時的檢查：總入口沒有變回「有副作用」（那樣每一頁又會載入整組元件）。不符就讓建置失敗（CI 會建置）。
 * 1. `required` 的檔案都是 barrel（只有 re-export）；
 * 2. 每個 barrel 在打包設定裡都標成「沒有副作用」；
 * 3. 首頁第一次載入的 JS 不超過 `homeMaxBytes`（首頁只用 React 與幾個小元件；總入口一退步就會超過）。
 */
export function bundleBudget(opts: BundleBudgetOptions): Plugin {
  let problem: string | null = null;
  return {
    name: 'toolkit-bundle-budget',
    apply: 'build',
    options(input) {
      const notBarrel = opts.required.filter((f) => !opts.barrels.includes(f));
      if (notBarrel.length > 0) {
        throw new Error(
          `總入口只能放 re-export（DESIGN.md 4.0）：${notBarrel.map(shortPath).join('、')} 有自己的程式。常數、函式、型別以外的宣告都放到各自的檔案，再從總入口 re-export。`,
        );
      }
      const unmarked = unmarkedBarrels(input.treeshake, opts.barrels);
      if (unmarked.length > 0) {
        throw new Error(
          `這些 barrel 沒有標成沒有副作用（vite.config.ts 的 treeshake 要用 build/chunks.ts 的 barrelSideEffects）：${unmarked.map(shortPath).join('、')}`,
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
          `常見原因：總入口（@/ui、@/ccfolia）放了 re-export 以外的程式，或首頁 import 了大的元件。最大的區塊：${top}`;
      }
    },
    writeBundle() {
      if (problem) this.error(problem);
    },
  };
}
