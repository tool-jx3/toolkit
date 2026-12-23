/** 共用紋樣：54 個都有名字與圖、在框裡、每個都在一個分組；群組的裁切與拉長寫進 SVG */
import { expect, it } from 'vitest';
import { mountedHtml } from '@/core/interactive';
import { pictureSvg } from '@/core/vector';
import {
  EMBLEM_GROUPS,
  EMBLEM_IDS,
  emblem,
  emblemName,
  emblemOptions,
  emblemShapes,
} from '@/core/vector/emblems';

it('每一個紋樣都有名字、有圖、只在一個分組', () => {
  expect(EMBLEM_IDS).toHaveLength(54);
  expect(new Set(EMBLEM_IDS.map(emblemName)).size).toBe(54);
  const grouped = EMBLEM_GROUPS.flatMap((g) => g.ids);
  expect([...grouped].sort()).toEqual([...EMBLEM_IDS].sort());
  expect(emblemOptions().flatMap((g) => g.options)).toHaveLength(54);
  for (const id of EMBLEM_IDS) {
    const shapes = emblemShapes(id, { fill: '#fff', outline: '#000', line: '#000' });
    expect(shapes.length).toBeGreaterThan(0);
    for (const s of shapes) expect(s.type === 'path' && s.d.startsWith('M'), id).toBe(true);
    expect(JSON.stringify(shapes)).not.toMatch(/NaN/);
  }
});

it('群組的裁切：不同的形狀有自己的編號，一樣的共用一個，拉長寫進 transform', () => {
  const clip = 'M0 0H10V10H0Z';
  const inner = 'M2 2H8V8H2Z';
  const svg = pictureSvg({
    width: 20,
    height: 20,
    items: [
      {
        type: 'group',
        clip,
        items: [
          { type: 'group', clip: inner, items: [emblem('star5', 5, 5, 8, { fill: '#123456' })] },
        ],
      },
      { type: 'group', clip, items: [] },
      { type: 'group', stretch: 1.5, items: [] },
    ],
  });
  expect(svg.match(/clipPath id="(\w+)"/g)).toHaveLength(2);
  expect(new Set(svg.match(/clipPath id="(\w+)"/g)).size).toBe(2);
  expect(svg).toContain('scale(1 1.5)');
});

it('mountedHtml：函式、設定與另外要用的函式都放進檔案，設定裡的 </script> 不會提早結束', () => {
  const { standalone, snippet } = mountedHtml({
    name: '測試',
    prefix: 'xx',
    title: '標<題>',
    css: (s) => `${s}{color:red}`,
    mount: (root: HTMLElement, c: { text: string }, libs: { up: (s: string) => string }) => {
      root.textContent = libs.up(c.text);
    },
    config: { text: '</script><b>' },
    libs: { up: (s: string) => s.toUpperCase() },
  });
  expect(standalone).toContain('up: (');
  expect(standalone).toContain('標&lt;題&gt;');
  expect(snippet.match(/<\/script>/g)).toHaveLength(1);
});
