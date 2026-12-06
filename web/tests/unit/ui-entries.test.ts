/**
 * `@/ui` 的分開的入口（`@/ui/<檔名>`、`@/ui/imagefx`；DESIGN.md 4.0「分開的入口」，2026-10-30 從總入口搬出去的元件）
 * 照舊能 import。
 *
 * 2026-12 起總入口（src/ui/index.ts）在建置時當成沒有副作用，每頁只打包用到的元件（web/build/chunks.ts，
 * tests/unit/build-chunks.test.ts），所以拿掉了「總入口不可以連帶載入分開的入口」的檢查：連帶載入只影響用到那個元件的頁。
 */
import { describe, expect, it } from 'vitest';

/** src/ui 的原始碼（檔名不含副檔名 → 內容）；src/ui 沒有子資料夾 */
const SOURCES = new Map(
  Object.entries(
    import.meta.glob<string>('../../src/ui/*.{ts,tsx}', {
      query: '?raw',
      import: 'default',
      eager: true,
    }),
  ).map(([file, src]) => [file.replace(/^.*\/|\.tsx?$/g, ''), src]),
);

/** 分開的入口（檔名，不含副檔名；DESIGN.md 4.0 的表）。2026-12 起新元件放總入口，不再新增 */
const SEPARATE = [
  // 2026-10-25（map-fx）：圖片演出
  'imagefx',
  'ImageFxApp',
  'ImageFxEditLayer',
  'ImageFxExport',
  'ImageFxPreview',
  'ImageFxSettings',
  // 2026-10-30：只有 1～6 個工具用的元件
  'ColorPairList',
  'CropDialog',
  'CropFrame',
  'CssExport',
  'CssPreviewFrame',
  'DirectionPad',
  'EffectGrid',
  'FontPoolList',
  'GradientField',
  'GuidedTour',
  'HighlightTextArea',
  'HsvPanel',
  'ImageSampler',
  'InteractiveHtmlDialog',
  'ItemListEditor',
  'KeyframeTable',
  'LayoutCanvas',
  'LayoutEditor',
  'LyricStyleControls',
  'MessageComposer',
  'ModelDownload',
  'ObsGuide',
  'OptionalNumberInput',
  'PagedViewport',
  'PanZoomViewport',
  'PartPicker',
  'PathPad',
  'PostEditor',
  'RichTextEditor',
  'RichTextField',
  'richDom',
  'SelectableCardList',
  'Stepper',
  'TestValueRow',
  'useVideoPlayback',
  'Viewport3D',
];

/** 一個檔案在 src/ui 裡 import／re-export 的檔案；`import type`／`export type` 打包時會整個拿掉，不算 */
function uiDeps(name: string): string[] {
  const out: string[] = [];
  for (const m of (SOURCES.get(name) ?? '').matchAll(
    /(?:^|\n)\s*(?:import|export)\s+(type\s+)?(?:[^'";]*?\sfrom\s*)?'\.\/([^'/]+)'/g,
  )) {
    if (m[1]) continue;
    const dep = m[2].replace(/\.tsx?$/, '');
    if (SOURCES.has(dep)) out.push(dep);
  }
  return out;
}

function closure(entry: string): Set<string> {
  const seen = new Set<string>();
  const stack = [entry];
  while (stack.length > 0) {
    const f = stack.pop()!;
    if (seen.has(f)) continue;
    seen.add(f);
    stack.push(...uiDeps(f));
  }
  return seen;
}

describe('@/ui 的入口', () => {
  it('分開的入口都存在', () => {
    expect(SEPARATE.filter((n) => !SOURCES.has(n))).toEqual([]);
  });

  it('分開的入口之間可以互相 import（RichTextEditor 用 RichTextField）', () => {
    const rich = closure('RichTextEditor');
    expect(rich).toContain('RichTextField');
    expect(rich).toContain('richDom');
  });
});
