/**
 * 線索道具產生器：紙張質感、紙張老化、UV・魯米諾的畫法搬進 core（2026-12-13，雙時代地圖謎題第三批共用）之後，
 * 匯出的圖和搬之前**逐位元組相同**。用記錄畫布（tests/helpers/recordingCanvas.ts）把畫布的每一個指令算成雜湊：
 * 指令相同＝PNG 相同。基準檔 `fixtures/handout-maker-paper-hashes.json` 是搬之前（`13f5a76`）的程式產生的。
 *
 * 組合：10 種紙張質感 × 兩種大小 × 1、2 倍；老化（焦邊、污漬、邊緣破損、墨水剝落、捲曲、對折／十字折）的幾組強度與種子
 * × 三種紙類主題；UV・魯米諾（隱形墨水、UV 印章、血跡）。
 * 要刻意改變畫法時，用 `UPDATE_GOLDEN=1 npx vitest run tests/unit/handout-maker-paper-hash.test.ts` 重新產生並在規格寫明。
 */
import { afterAll, describe, expect, it } from 'vitest';
import { type Aging, type MarkAdd, newAging, newMark } from '@/tools/handout-maker/evidence';
import { blankHandout, type Handout, TEXTURE_IDS, type ThemeId } from '@/tools/handout-maker/model';
import { renderHandout } from '@/tools/handout-maker/render';
import { installRecordingDocument, type RecordingCanvas } from '../helpers/recordingCanvas';

interface NodeFs {
  readFileSync(p: string, enc: 'utf8'): string;
  writeFileSync(p: string, s: string): void;
  existsSync(p: string): boolean;
}
const dyn = <T>(name: string): Promise<T> => import(/* @vite-ignore */ name) as Promise<T>;
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
const GOLDEN = new URL('../fixtures/handout-maker-paper-hashes.json', import.meta.url).pathname;

function handout(theme: ThemeId, patch: Partial<Handout> = {}): Handout {
  return {
    ...blankHandout(theme, 'h-test'),
    title: '調查報告',
    body: '舊倉庫的鑰匙在第三個抽屜。\n不要相信管理員。',
    ...patch,
  };
}

function hashOf(h: Handout, scale: number, state: 'found' | 'uv' = 'found'): string {
  const { canvas } = renderHandout(h, { scale, image: null, bgImage: null, state });
  const c = canvas as unknown as RecordingCanvas;
  return `${c.width}x${c.height}:${c.hash}`;
}

const aging = (p: Partial<Aging>): Aging => ({ ...newAging(), ...p });

function cases(): [string, () => string][] {
  const out: [string, () => string][] = [];
  for (const t of TEXTURE_IDS)
    for (const [w, hh] of [
      [384, 528],
      [800, 620],
    ])
      for (const scale of [1, 2])
        out.push([
          `texture|${t}|${w}x${hh}|${scale}`,
          () => hashOf(handout('basic', { texture: t, width: w, height: hh }), scale),
        ]);
  const agings: [string, Partial<Aging>][] = [
    ['burn40', { burn: 40, seed: 11 }],
    ['burn100', { burn: 100, seed: 12 }],
    ['stains70', { stains: 70, seed: 13 }],
    ['edges60', { edges: 60, seed: 14 }],
    ['wear80', { wear: 80, seed: 15 }],
    ['curl50', { curl: 50, seed: 16 }],
    ['half', { fold: 'half', seed: 17 }],
    ['cross', { fold: 'cross', seed: 18 }],
    [
      'all',
      { burn: 55, stains: 45, edges: 35, wear: 25, curl: 65, fold: 'cross', seed: 1234 },
    ],
  ];
  for (const theme of ['basic', 'manuscript', 'wanted'] as ThemeId[])
    for (const [name, a] of agings)
      for (const scale of [1, 2])
        out.push([
          `aging|${theme}|${name}|${scale}`,
          () => hashOf(handout(theme, { aging: aging(a), texture: 'noise' }), scale),
        ]);
  const marks = (adds: MarkAdd[]) =>
    adds.map((add, i) => ({
      ...newMark(add, { width: 384, height: 528 }, [], 100 + i),
      id: `m${i}`,
      text: add === 'uvink' ? '月光下才看得見' : add === 'uvseal' ? '封' : '',
    }));
  for (const scale of [1, 2]) {
    out.push([
      `uv|ink-seal-blood|${scale}`,
      () =>
        hashOf(
          handout('basic', { marks: marks(['uvink', 'uvseal', 'blood', 'wiped', 'note']) }),
          scale,
          'uv',
        ),
    ]);
    out.push([
      `uv|aged|${scale}`,
      () =>
        hashOf(
          handout('memo', {
            marks: marks(['uvink', 'circle']),
            aging: aging({ burn: 30, stains: 30, fold: 'half', seed: 77 }),
          }),
          scale,
          'uv',
        ),
    ]);
  }
  return out;
}

describe('紙張質感、老化、UV 搬進 core 之後匯出的圖和搬之前相同', async () => {
  const fs = await dyn<NodeFs>('node:fs');
  const update = !!env?.UPDATE_GOLDEN || !fs.existsSync(GOLDEN);
  const golden: Record<string, string> = update
    ? {}
    : (JSON.parse(fs.readFileSync(GOLDEN, 'utf8')) as Record<string, string>);

  it('每一種組合的指令雜湊和基準相同', () => {
    const r = installRecordingDocument();
    try {
      const current: Record<string, string> = {};
      for (const [k, f] of cases()) current[k] = f();
      expect(Object.keys(current).length).toBe(98);
      if (update) Object.assign(golden, current);
      else for (const [k, v] of Object.entries(current)) expect(v, k).toBe(golden[k]);
    } finally {
      r();
    }
  });

  afterAll(() => {
    if (update) fs.writeFileSync(GOLDEN, `${JSON.stringify(golden, null, 2)}\n`);
  });
});
