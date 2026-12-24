/**
 * 建置的切分（web/build/chunks.ts；DESIGN.md 4.0「每頁只載用到的元件」）：入口（index.ts）在 import 時不做事的判斷、
 * 標成沒有副作用、區塊的合併、建置時的檢查。
 * 建置本身的檢查（入口、首頁第一次載入的 JS 上限）在 `npm run build` 時跑（CI 會建置）；這裡測判斷的規則與設定。
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Rolldown } from 'vite';
import { describe, expect, it } from 'vitest';
import {
  entryScanError,
  entrySideEffects,
  IMPORT_TIME_WORK_ALLOWED,
  importTimeWork,
  initialChunks,
  lightPageProblem,
  listModuleWork,
  moduleWork,
  pageChunkGroups,
  scanEntries,
  unmarkedEntries,
} from '../../build/chunks';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src');
const rel = (f: string) => path.relative(SRC, f).split(path.sep).join('/');

/** 在暫存資料夾裡做一棵假的 src（相對路徑 → 內容），跑完刪掉 */
function withTree(files: Record<string, string>, run: (dir: string) => void) {
  const dir = mkdtempSync(path.join(tmpdir(), 'entries-'));
  try {
    for (const d of ['ui', 'core', 'ccfolia']) mkdirSync(path.join(dir, d), { recursive: true });
    for (const [f, code] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      writeFileSync(path.join(dir, f), code);
    }
    run(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('importTimeWork：入口（index.ts）在 import 時會不會做事', () => {
  it('re-export、import、宣告、允許的初值：不做事', () => {
    const code = [
      "export { A, type B } from './a';",
      "export * from './b';",
      "export * as c from './c';",
      "export { default as D } from './d';",
      "export type { E } from './e';",
      "import type { F } from './f';",
      "import { g } from './g';",
      "import { create } from 'zustand';",
      'export interface G { f: F }',
      'export type H = string;',
      'export { g };',
      "export const S = 'x', N = -1, B = true, Z = null, U = undefined;",
      'export const SUM = 24 * 60 * 60 * 1000;',
      'const RE = /^[\\w-]{1,64}$/;',
      // biome-ignore lint/suspicious/noTemplateCurlyInString: 這是要解析的原始碼
      'const T = `a${S}b`;',
      'const RAW = String.raw`\\[\\d+\\]`;',
      "const OBJ = { a: 1, b: [1, 2, { c: 'x' }], [S]: 2, get d() { return 1; }, m() {}, ...g };",
      'const FROZEN_LIST: readonly string[] = [S, T] as const;',
      'const READ = g.h?.i ?? S;',
      // biome-ignore lint/suspicious/noTemplateCurlyInString: 這是要解析的原始碼
      'const M = new Map<string, number>(), SET = new Set([1, 2]), R2 = new RegExp(`^${S}`);',
      'const store = create<Record<string, number>>(() => ({}));',
      'const s2 = create((set) => ({ n: 0, list: [] as string[], inc: () => set({ n: compute() }) }));',
      'const s3 = create(function () { return { m: new Map() }; });',
      'const s4 = create();',
      'const fn = (x: number) => g(x);',
      'const fe = function () { return g(); };',
      'let cache: string[] | null = null;',
      'export function f() { g(); }',
      'export class K extends Error { static LIMIT = 3; x = g(); m() { g(); } }',
      'export default function main() {}',
      'declare global { interface Window { x: number } }',
    ].join('\n');
    expect(importTimeWork(code)).toBeNull();
  });

  it.each([
    ['呼叫函式', "export * from './a';\nexport const X = compute();", '第 2 行：呼叫 compute()'],
    ['呼叫方法', 'export const L = [1, 2].map((x) => x * 2);', '呼叫 [1, 2].map()'],
    ['Object.freeze', 'export const F = Object.freeze({ a: 1 });', '呼叫 Object.freeze()'],
    ['頂層執行', "export * from './a';\nregister('x');", "第 2 行：執行 register('x');"],
    ['改全域', 'window.foo = 1;', '執行 window.foo = 1;'],
    ['監聽事件', "addEventListener('load', () => {});", "執行 addEventListener('load'"],
    [
      '註冊元件',
      "customElements.define('x-a', class extends HTMLElement {});",
      '執行 customElements',
    ],
    ['副作用 import', "import './polyfill';\nexport * from './a';", '第 1 行：副作用 import'],
    ['CSS', "import './x.css';", '樣式 import（./x.css）'],
    ['帶名稱的 CSS', "import s from './a.module.css';", '樣式 import（./a.module.css）'],
    ['帶查詢的 CSS', "import s from './a.css?inline';", '樣式 import'],
    ['new 其他類別', 'const W = new Worker(url);', 'new Worker()'],
    ['new 的參數有呼叫', 'const M = new Map(entries());', '呼叫 entries()'],
    [
      '不是 zustand 的 create',
      "import { create } from './store';\nconst s = create();",
      '呼叫 create()',
    ],
    [
      'create 的參數有呼叫',
      "import { create } from 'zustand';\nconst s = create(init());",
      'create() 的參數不是初始化函式：init()',
    ],
    [
      'create 的初始狀態有呼叫',
      "import { create } from 'zustand';\nconst s = create(() => ({ a: compute() }));",
      'create() 的初始狀態：呼叫 compute()',
    ],
    [
      'create(persist(…))',
      "import { create } from 'zustand';\nconst s = create(persist(() => ({}), { name: 'x' }));",
      'create() 的參數不是初始化函式',
    ],
    [
      'create(temporal(…))',
      "import { create } from 'zustand';\nconst s = create(temporal((set) => ({ a: 1 })));",
      'create() 的參數不是初始化函式',
    ],
    [
      'create(變數)',
      "import { create } from 'zustand';\nconst s = create(init);",
      'create() 的參數不是初始化函式：init',
    ],
    [
      'create 的初始化函式有別的程式',
      "import { create } from 'zustand';\nconst s = create(() => { setup(); return {}; });",
      '除了 return 還有別的程式',
    ],
    ['IIFE', 'const X = (() => 1)();', '呼叫'],
    ['標籤樣板', 'const C = css`a`;', '呼叫 css`…`'],
    ['await', 'const D = await load();', 'await load()'],
    ['指派', 'let a; const b = (a = 1);', 'a = 1'],
    ['if', 'if (typeof window !== "undefined") {}', 'IfStatement'],
    ['static 區塊', 'class A { static { init(); } }', 'static 區塊'],
    ['靜態欄位有呼叫', 'class A { static X = make(); }', '呼叫 make()'],
    ['計算的鍵有呼叫', 'const O = { [key()]: 1 };', '呼叫 key()'],
    ['繼承的對象是呼叫', 'class A extends mixin(B) {}', '呼叫 mixin()'],
    ['enum', 'export enum E { A }', 'enum'],
    ['解構', 'const { a } = obj;', '解構'],
    ['export default 呼叫', 'export default make();', '呼叫 make()'],
    ['語法錯誤', 'export * from', '解析失敗'],
  ])('%s：會做事', (_label, code, reason) => {
    expect(importTimeWork(code)).toContain(reason);
  });
});

describe('scanEntries：src 底下的入口', () => {
  const scan = scanEntries(SRC);
  const marked = scan.marked.map(rel);

  it('每個入口都在 import 時不做事（有一個不符合，建置就失敗）', () => {
    expect(scan.skipped.map((s) => `${rel(s.file)} ${s.reason}`)).toEqual([]);
    expect(entryScanError(scan)).toBeNull();
  });

  it('只有 re-export 的與有自己程式的都標', () => {
    for (const f of [
      'ui/index.ts',
      'ccfolia/index.ts',
      'ccfolia/mock/index.ts',
      'core/encode/index.ts',
      'core/files/index.ts',
      'core/storage/index.ts',
      'core/fonts/index.ts',
      'core/lyrics/index.ts',
    ]) {
      expect(marked).toContain(f);
    }
    expect(marked.every((f) => /^(ui|core|ccfolia)\/(.+\/)?index\.tsx?$/.test(f))).toBe(true);
  });

  it('入口加了會做事的程式：不標，並說明哪一行', () => {
    withTree(
      {
        'ui/index.ts': "export * from './Button';\n",
        'ui/Button.tsx': 'export const Button = () => null;\n',
        'core/a/index.ts': 'export const A = new Map();\n',
        'core/b/index.ts': 'export const B = 1;\nregisterAll();\n',
        'ccfolia/index.ts': "import './setup';\n",
      },
      (dir) => {
        const s = scanEntries(dir);
        expect(s.marked.map((f) => path.relative(dir, f))).toEqual([
          'core/a/index.ts',
          'ui/index.ts',
        ]);
        expect(s.skipped.map((k) => [path.relative(dir, k.file), k.reason])).toEqual([
          ['ccfolia/index.ts', '第 1 行：副作用 import'],
          ['core/b/index.ts', '第 2 行：執行 registerAll();'],
        ]);
        expect(s.reached).toEqual([]);
        const msg = entryScanError(s);
        expect(msg).toContain('core/b/index.ts 第 2 行：執行 registerAll();');
        expect(msg).toContain('不可以在 import 時做事');
      },
    );
  });
});

describe('入口連帶的模組：re-export 與 import 的檔（一路往下）在 import 時做事就失敗', () => {
  it('驗證者的重現：core/coc 的入口 re-export 一個改全域的檔', () => {
    withTree(
      {
        'core/coc/index.ts': "export * from './rules';\nexport * from './zzreg';\n",
        'core/coc/rules.ts': 'export const R = 1;\n',
        'core/coc/zzreg.ts': "globalThis.__ZZ_REGISTERED = 'yes';\nexport const zzMarker = 1;\n",
      },
      (dir) => {
        const s = scanEntries(dir);
        expect(s.marked.map((f) => path.relative(dir, f))).toEqual(['core/coc/index.ts']);
        expect(s.reached.map((r) => [r.chain.map((f) => path.relative(dir, f)), r.reason])).toEqual(
          [
            [
              ['core/coc/index.ts', 'core/coc/zzreg.ts'],
              "第 1 行：執行 globalThis.__ZZ_REGISTERED = 'yes';",
            ],
          ],
        );
        const msg = entryScanError(s) ?? '';
        expect(msg).toContain('入口連帶的模組不可以在 import 時做事');
        expect(msg).toMatch(
          /core\/coc\/index\.ts → .*core\/coc\/zzreg\.ts 第 1 行：執行 globalThis/,
        );
      },
    );
  });

  it('經過一般的 import 與別的入口也算；指出經過哪些檔', () => {
    withTree(
      {
        'ui/index.ts': "export { Panel } from './Panel';\n",
        'ui/Panel.tsx': "import { tone } from '@/core/color';\nexport const Panel = () => tone;\n",
        'core/color/index.ts': "export * from './tone';\n",
        'core/color/tone.ts': "import './register';\nexport const tone = 1;\n",
        'core/color/register.ts': "customElements.define('x-a', class {});\n",
      },
      (dir) => {
        const s = scanEntries(dir);
        const got = s.reached.map((r) => [
          r.chain.map((f) => path.relative(dir, f)).join(' → '),
          r.reason,
        ]);
        expect(got).toEqual([
          [
            'core/color/index.ts → core/color/tone.ts → core/color/register.ts',
            "第 1 行：執行 customElements.define('x-a', class {});",
          ],
          ['core/color/index.ts → core/color/tone.ts', '第 1 行：副作用 import（./register）'],
        ]);
      },
    );
  });

  it('允許清單裡的不算；?raw、?url、套件、動態 import 不往下找', () => {
    withTree(
      {
        'core/qr/index.ts': "export * from './rs';\nexport { load } from './lazy';\n",
        'core/qr/rs.ts':
          'const EXP: number[] = [];\n{ EXP[0] = 1; }\nexport const rs = () => EXP;\n',
        'core/qr/lazy.ts': [
          "import txt from './data.txt?raw';",
          "import url from './w.ts?url';",
          "import { x } from 'some-package';",
          "export const load = () => import('./heavy');",
          'export const T = [txt, url, x];',
        ].join('\n'),
        'core/qr/heavy.ts': 'registerHeavy();\n',
        'core/qr/w.ts': 'registerWorker();\n',
      },
      (dir) => {
        expect(scanEntries(dir, {}).reached.map((r) => path.relative(dir, r.file))).toEqual([
          'core/qr/rs.ts',
        ]);
        const s = scanEntries(dir, { 'core/qr/rs.ts': '查表' });
        expect(s.reached).toEqual([]);
        expect(s.allowed).toEqual(['core/qr/rs.ts']);
        expect(entryScanError(s)).toBeNull();
      },
    );
  });

  it('src：沒有入口連帶到會做事的模組；連帶到的只有允許清單裡的', () => {
    const s = scanEntries(SRC);
    expect(s.reached.map((r) => `${r.chain.map(rel).join(' → ')} ${r.reason}`)).toEqual([]);
    expect(s.allowed).toEqual(['core/qr/rs.ts']);
    for (const f of s.allowed) expect(IMPORT_TIME_WORK_ALLOWED[f]?.length).toBeGreaterThan(10);
  });
});

describe('moduleWork：一般模組在 import 時有沒有做影響別人的事', () => {
  it('只建立自己的值：不算', () => {
    const code = [
      "import { createContext, forwardRef, memo } from 'react';",
      "import { cn } from './cn';",
      'export const Ctx = createContext<number | null>(null);',
      'export const Button = forwardRef<HTMLButtonElement>((props, ref) => null);',
      'export const Memo = memo(() => null);',
      'const cache = new Map();',
      "const isBrowser = typeof window !== 'undefined';",
      "export function setup() { window.addEventListener('x', () => {}); register(); }",
      'export class Store { static empty = cn(); }',
      'export default memo(Button);',
      'export enum Mode { A }',
    ].join('\n');
    expect(moduleWork(code, 'a.tsx')).toBeNull();
  });

  it.each([
    ['頂層呼叫', 'exposeApi(api);', '第 1 行：執行 exposeApi(api);'],
    ['displayName', "Button.displayName = 'Button';", "執行 Button.displayName = 'Button';"],
    ['改全域', "globalThis.__ZZ_REGISTERED = 'yes';", '執行 globalThis.__ZZ_REGISTERED'],
    ['for', 'for (const c of [1]) T[c] = 1;', 'ForOfStatement'],
    ['區塊', '{ EXP[0] = 1; }', 'BlockStatement'],
    ['副作用 import', "import 'pdfjs-dist/build/pdf.worker.mjs';", '副作用 import（pdfjs-dist'],
    ['CSS', "import './a.css';", '樣式 import（./a.css）'],
    ['帶名稱的 CSS', "import s from './a.css';", '樣式 import（./a.css）'],
    ['初值改全域', "const mq = window.matchMedia('(x)');", '呼叫 window.matchMedia()'],
    ['初值註冊', 'const off = registerHandler(h);', '呼叫 registerHandler()'],
    ['初值指派', 'let a; const b = (a = 1);', '指派 a = 1'],
    ['await', 'const d = await load();', 'await load()'],
    ['static 區塊', 'class A { static { init(); } }', 'static 區塊'],
  ])('%s：算', (_label, code, reason) => {
    expect(moduleWork(code)).toContain(reason);
  });
});

/**
 * ui、core、ccfolia 裡頂層會做事的非入口模組（2026-12 查過）。新增這種模組時這裡會失敗：
 * 確認它不會只經由入口連帶執行（用到它的檔要直接 import），再加進清單並寫理由。
 */
const KNOWN_MODULE_WORK: Record<string, string> = {
  'core/artlib/photo/plate.worker.ts': 'Worker 的入口（exposeApi）：算程式畫的景',
  'core/audio/ambience/ambience.worker.ts': 'Worker 的入口（exposeApi），自己是一個區塊',
  'core/audio/mp3/mp3.worker.ts': 'Worker 的入口（exposeApi）',
  'core/bcdice/dice.worker.ts': 'Worker 的入口（exposeApi）',
  'core/bcdice/engine.ts':
    '拆開 bcdice 的 CommonJS 匯出（unwrap）；只有 dice.worker 用到，不經過入口',
  'core/doll/human.worker.ts': 'Worker 的入口（exposeApi）：做人體的網格',
  'core/encode/encode.worker.ts': 'Worker 的入口（exposeApi）',
  'core/models/hash.worker.ts': 'Worker 的入口（exposeApi）',
  'core/onnx/onnx.worker.ts': 'Worker 的入口：設定 onnxruntime 再 exposeApi',
  'core/pdf/content.ts': 'PDF 內容串流的字元分類表（只給自己用）；只有 pdf.worker 用到，不經過入口',
  'core/pdf/pdf.worker.ts': 'Worker 的入口：設定 pdf.js 再 exposeApi',
  'core/pdf/pdfjs.ts':
    'import pdf.js 的 worker 程式（主執行緒模式）；只有 pdf.worker 用到，不經過入口',
  'core/qr/rs.ts':
    'Reed-Solomon 的查表（只給自己用）；經過 core/qr 的入口，列在 IMPORT_TIME_WORK_ALLOWED',
  'core/wfc/grow.worker.ts': 'Worker 的入口（exposeApi）',
};

describe('listModuleWork：頂層會做事的非入口模組', () => {
  it('和已知的清單相同（新增時要人工確認）', () => {
    expect(listModuleWork(SRC).map((m) => m.file)).toEqual(Object.keys(KNOWN_MODULE_WORK).sort());
  });
});

describe('entrySideEffects：打包器的規則', () => {
  const entries = scanEntries(SRC).marked;
  const opts = entrySideEffects(entries);
  const rule = (opts.moduleSideEffects as { test: RegExp; sideEffects: boolean }[])[0];

  it('只比對入口的完整路徑（/ 與 \\ 都可以）', () => {
    const ui = path.join(SRC, 'ui', 'index.ts');
    expect(rule.sideEffects).toBe(false);
    expect(rule.test.test(ui)).toBe(true);
    expect(rule.test.test(ui.split('/').join('\\'))).toBe(true);
    expect(rule.test.test(path.join(SRC, 'core', 'files', 'index.ts'))).toBe(true);
    expect(rule.test.test(path.join(SRC, 'ui', 'Button.tsx'))).toBe(false);
    expect(rule.test.test(path.join(SRC, 'ui', 'styles.css'))).toBe(false);
    expect(rule.test.test(path.join(SRC, 'core', 'files', 'hash.ts'))).toBe(false);
    expect(rule.test.test(`/x/node_modules/y${ui}`)).toBe(false);
    expect(rule.test.test(`${ui}?raw`)).toBe(false);
  });

  it('unmarkedEntries：設定裡沒有標成沒有副作用的入口', () => {
    expect(unmarkedEntries(opts, entries)).toEqual([]);
    expect(unmarkedEntries(undefined, entries)).toEqual(entries);
    expect(unmarkedEntries(true, entries)).toEqual(entries);
    expect(unmarkedEntries(entrySideEffects(entries.slice(1)), entries)).toEqual([entries[0]]);
  });
});

describe('pageChunkGroups：區塊的合併', () => {
  it('門檻依頁數的比例；只合第一次載入的模組', () => {
    const groups = pageChunkGroups(97);
    expect(groups.map((g) => [g.name, g.minShareCount, g.priority])).toEqual([
      ['preload', undefined, 50],
      ['shared', 96, 40],
      ['icons-common', 59, 30],
      ['icons', 15, 29],
      ['common', 78, 20],
    ]);
    expect(groups.every((g) => g.tags?.join() === '$initial')).toBe(true);
    const icons = groups.find((g) => g.name === 'icons')!.test as RegExp;
    expect(icons.test('/w/node_modules/lucide-react/dist/esm/icons/chevron-down.mjs')).toBe(true);
    expect(icons.test('/w/node_modules/lucide-react/dist/esm/Icon.mjs')).toBe(false);
    expect(groups.find((g) => g.name === 'common')!.maxModuleSize).toBe(10_000);
  });

  it('頁數很少時門檻至少 2（只有一頁用的模組留在那一頁）', () => {
    expect(pageChunkGroups(3).map((g) => g.minShareCount)).toEqual([undefined, 2, 2, 2, 3]);
  });
});

describe('initialChunks：入口第一次載入的區塊', () => {
  const chunk = (fileName: string, imports: string[], facadeModuleId: string | null = null) =>
    ({
      type: 'chunk',
      fileName,
      imports,
      dynamicImports: [],
      isEntry: facadeModuleId != null,
      facadeModuleId,
      code: 'x'.repeat(10),
    }) as unknown as Rolldown.OutputChunk;
  const bundle = {
    'home.js': chunk('home.js', ['shared.js', 'icons.js'], '/src/index.html'),
    'tool.js': chunk('tool.js', ['shared.js', 'common.js'], '/src/tools/a/index.html'),
    'shared.js': chunk('shared.js', []),
    'common.js': chunk('common.js', ['shared.js']),
    'icons.js': chunk('icons.js', ['shared.js']),
    'lazy.js': chunk('lazy.js', ['common.js']),
  } as unknown as Rolldown.OutputBundle;

  it('入口加上靜態 import 的全部區塊，不含動態載入的', () => {
    const names = (id: string) =>
      initialChunks(bundle, id)
        ?.map((c) => c.fileName)
        .sort();
    expect(names('/src/index.html')).toEqual(['home.js', 'icons.js', 'shared.js']);
    expect(names('/src/tools/a/index.html')).toEqual(['common.js', 'shared.js', 'tool.js']);
    expect(initialChunks(bundle, '/src/missing.html')).toBeNull();
  });

  it('附加頁：JS 超過上限、連帶介面的樣式、找不到入口時說明原因', () => {
    const page = '/src/tools/a/index.html';
    expect(lightPageProblem(bundle, page, 30)).toBeNull();
    expect(lightPageProblem(bundle, page, 29)).toMatch(/上限.*tool\.js、/);
    const styled = {
      ...bundle,
      'shared.js': {
        ...bundle['shared.js'],
        viteMetadata: { importedCss: new Set(['ui.css']) },
      },
    } as unknown as Rolldown.OutputBundle;
    expect(lightPageProblem(styled, page, 30)).toContain('樣式 ui.css');
    expect(lightPageProblem(bundle, '/src/x.html', 30)).toContain('找不到');
  });
});
