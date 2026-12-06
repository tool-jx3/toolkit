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
  importTimeWork,
  initialChunks,
  pageChunkGroups,
  scanEntries,
  unmarkedEntries,
} from '../../build/chunks';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src');
const rel = (f: string) => path.relative(SRC, f).split(path.sep).join('/');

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
    ['CSS', "import './x.css';", '副作用 import'],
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
      '呼叫 init()',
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
    const dir = mkdtempSync(path.join(tmpdir(), 'entries-'));
    try {
      for (const d of ['ui', 'core/a', 'core/b', 'ccfolia'])
        mkdirSync(path.join(dir, d), { recursive: true });
      writeFileSync(path.join(dir, 'ui/index.ts'), "export * from './Button';\n");
      writeFileSync(path.join(dir, 'core/a/index.ts'), 'export const A = new Map();\n');
      writeFileSync(path.join(dir, 'core/b/index.ts'), 'export const B = 1;\nregisterAll();\n');
      writeFileSync(path.join(dir, 'ccfolia/index.ts'), "import './setup';\n");
      writeFileSync(path.join(dir, 'ui/Button.tsx'), 'registerAll();\n');
      const s = scanEntries(dir);
      expect(s.marked.map((f) => path.relative(dir, f))).toEqual([
        'core/a/index.ts',
        'ui/index.ts',
      ]);
      expect(s.skipped.map((k) => [path.relative(dir, k.file), k.reason])).toEqual([
        ['ccfolia/index.ts', '第 1 行：副作用 import'],
        ['core/b/index.ts', '第 2 行：執行 registerAll();'],
      ]);
      const msg = entryScanError(s);
      expect(msg).toContain('core/b/index.ts 第 2 行：執行 registerAll();');
      expect(msg).toContain('不可以在 import 時做事');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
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
      ['shared', 97, 40],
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
    expect(pageChunkGroups(3).map((g) => g.minShareCount)).toEqual([3, 2, 2, 3]);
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
});
