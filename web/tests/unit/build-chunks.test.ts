/**
 * 建置的切分（web/build/chunks.ts；DESIGN.md 4.0「引用方式」）：總入口（barrel）標成沒有副作用、區塊的合併、建置時的檢查。
 * 建置本身的檢查（首頁第一次載入的 JS 上限）在 `npm run build` 時跑（CI 會建置）；這裡測判斷的規則與設定。
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Rolldown } from 'vite';
import { describe, expect, it } from 'vitest';
import {
  barrelSideEffects,
  findBarrels,
  initialChunks,
  isPureBarrel,
  pageChunkGroups,
  unmarkedBarrels,
} from '../../build/chunks';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src');
const rel = (f: string) => path.relative(SRC, f).split(path.sep).join('/');

describe('isPureBarrel：只有 re-export 的檔案才算 barrel', () => {
  it('re-export 與型別宣告', () => {
    expect(
      isPureBarrel(
        [
          "export { A, type B } from './a';",
          "export * from './b';",
          "export * as c from './c';",
          "export { default as D } from './d';",
          "export type { E } from './e';",
          "import type { F } from './f';",
          'export interface G { f: F }',
          'export type H = string;',
        ].join('\n'),
      ),
    ).toBe(true);
  });

  it.each([
    ['常數', "export * from './a';\nexport const X = 1;"],
    ['函式', "export * from './a';\nexport function f() {}"],
    ['副作用 import', "import './polyfill';\nexport * from './a';"],
    ['import 之後再 export', "import { a } from './a';\nexport { a };"],
    ['呼叫', "export * from './a';\nregister();"],
    ['空檔', ''],
    ['語法錯誤', 'export * from'],
  ])('%s：不算', (_label, code) => {
    expect(isPureBarrel(code)).toBe(false);
  });
});

describe('findBarrels：src 底下的 barrel', () => {
  const barrels = findBarrels(SRC).map(rel);

  it('總入口 @/ui、@/ccfolia 是 barrel（只放 re-export）', () => {
    expect(barrels).toContain('ui/index.ts');
    expect(barrels).toContain('ccfolia/index.ts');
    expect(barrels).toContain('ccfolia/mock/index.ts');
    expect(barrels).toContain('core/encode/index.ts');
  });

  it('有自己程式的 index.ts 不算（照打包器的判斷）', () => {
    expect(barrels).not.toContain('core/files/index.ts');
    expect(barrels).not.toContain('core/storage/index.ts');
    expect(barrels.every((f) => /^(ui|core|ccfolia)\/(.+\/)?index\.ts$/.test(f))).toBe(true);
  });
});

describe('barrelSideEffects：打包器的規則', () => {
  const barrels = findBarrels(SRC);
  const opts = barrelSideEffects(barrels);
  const rule = (opts.moduleSideEffects as { test: RegExp; sideEffects: boolean }[])[0];

  it('只比對 barrel 的完整路徑（/ 與 \\ 都可以）', () => {
    const ui = path.join(SRC, 'ui', 'index.ts');
    expect(rule.sideEffects).toBe(false);
    expect(rule.test.test(ui)).toBe(true);
    expect(rule.test.test(ui.split('/').join('\\'))).toBe(true);
    expect(rule.test.test(path.join(SRC, 'ui', 'Button.tsx'))).toBe(false);
    expect(rule.test.test(path.join(SRC, 'ui', 'styles.css'))).toBe(false);
    expect(rule.test.test(path.join(SRC, 'core', 'files', 'index.ts'))).toBe(false);
    expect(rule.test.test(`/x/node_modules/y${ui}`)).toBe(false);
    expect(rule.test.test(`${ui}?raw`)).toBe(false);
  });

  it('unmarkedBarrels：設定裡沒有標成沒有副作用的 barrel', () => {
    expect(unmarkedBarrels(opts, barrels)).toEqual([]);
    expect(unmarkedBarrels(undefined, barrels)).toEqual(barrels);
    expect(unmarkedBarrels(true, barrels)).toEqual(barrels);
    expect(unmarkedBarrels(barrelSideEffects(barrels.slice(1)), barrels)).toEqual([barrels[0]]);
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
