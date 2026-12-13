/**
 * ccfolia/uiGeometry：CCFOLIA 房間畫面的介面會蓋住盤面的哪裡（原作 KIIN Room Atelier 的估計值，標「目安」；
 * room-layout 規格 3.6）。期待值是在 Playwright 裡開原作（外部連線全擋）呼叫它的計算得到的（2026-12-13 量，角色清單 2 人）。
 */
import { describe, expect, it } from 'vitest';
import {
  CCFOLIA_SCREEN_IDS,
  CCFOLIA_SCREENS,
  ccfoliaScreen,
  ccfoliaUiRects,
  charListHeight,
  pxRectInside,
  pxRectsOverlap,
  safeAreaCells,
  standeeDummy,
} from '../../src/ccfolia';

/** [畫面, 手機的整頁聊天, 各部分（px）, 安全範圍（px）, 安全範圍的格數（左、右、上、下、寬、高）] */
// biome-ignore format: 一筆一行
const EXPECTED: [string, boolean, string, string, number[]][] = [
  ['fhd', false, 'header -772.5,-540,1920,64; chat 772.5,-540,375,1080; charList -772.5,-476,280,120; bgm 488.5,-471,276,31; controls 684.5,260,72,264', '-772.5,-402,1473,942', [-32.19, 29.19, -16.75, 22.5, 61.4, 39.3]],
  ['fhd-wide-chat', false, 'header -660,-540,1920,64; chat 660,-540,600,1080; charList -660,-476,280,120; bgm 376,-471,276,31; controls 572,260,72,264', '-660,-402,1248,942', [-27.5, 24.5, -16.75, 22.5, 52, 39.3]],
  ['fhd-no-chat', false, 'header -960,-540,1920,64; charList -960,-476,280,120; bgm 676,-471,276,31; controls 872,260,72,264', '-960,-402,1848,942', [-40, 37, -16.75, 22.5, 77, 39.3]],
  ['laptop', false, 'header -532.5,-450,1440,64; chat 532.5,-450,375,900; charList -532.5,-386,280,120; bgm 248.5,-381,276,31; controls 444.5,170,72,264', '-532.5,-312,993,762', [-22.19, 19.19, -13, 18.75, 41.4, 31.8]],
  ['small-laptop', false, 'header -495.5,-384,1366,64; chat 495.5,-384,375,768; charList -495.5,-320,280,120; bgm 211.5,-315,276,31; controls 407.5,104,72,264', '-495.5,-246,919,630', [-20.65, 17.65, -10.25, 16, 38.3, 26.3]],
  ['phone-portrait', false, 'header -195,-422,390,56; charList -187,-358,42,42; bgm -89,-361,276,31; controls 107,142,72,264', '-195,-316,318,738', [-8.13, 5.13, -13.17, 17.58, 13.3, 30.8]],
  ['phone-portrait', true, 'header -195,-422,390,56; charList -187,-358,42,42; bgm -89,-361,276,31; controls 107,142,72,264; phoneChatCover -195,-366,390,788', '-195,-316,318,738', [-8.13, 5.13, -13.17, 17.58, 13.3, 30.8]],
  ['phone-landscape', false, 'header -234.5,-195,844,64; chat 234.5,-195,375,390; charList -226.5,-123,42,42; bgm -49.5,-126,276,31; controls 146.5,-85,72,264', '-234.5,-81,397,276', [-9.77, 6.77, -3.38, 8.13, 16.5, 11.5]],
];

describe('7 種畫面 × 2 人', () => {
  for (const [id, cover, parts, safe, cells] of EXPECTED) {
    it(`${id}${cover ? '（整頁聊天）' : ''}`, () => {
      const L = ccfoliaUiRects(ccfoliaScreen(id), { players: 2, phoneChatCover: cover });
      expect(L.parts.map((p) => `${p.kind} ${p.x},${p.y},${p.width},${p.height}`).join('; ')).toBe(
        parts,
      );
      expect(`${L.safe.x},${L.safe.y},${L.safe.width},${L.safe.height}`).toBe(safe);
      const c = safeAreaCells(L);
      expect([c.left, c.right, c.top, c.bottom, c.width, c.height]).toEqual(cells);
    });
  }
});

describe('其他', () => {
  it('畫面的清單與 id 一致；看不懂的 id 用 FHD 一般', () => {
    expect(CCFOLIA_SCREENS.map((s) => s.id)).toEqual(CCFOLIA_SCREEN_IDS);
    expect(ccfoliaScreen('nope').id).toBe('fhd');
  });

  it('角色清單的高：74＋46 ×（人數 − 1），人數夾在 1～4', () => {
    expect([0, 1, 2, 3, 4, 9].map(charListHeight)).toEqual([74, 74, 120, 166, 212, 212]);
    const L = ccfoliaUiRects(ccfoliaScreen('fhd'), { players: 4 });
    expect(L.parts.find((p) => p.kind === 'charList')).toMatchObject({ width: 280, height: 212 });
  });

  it('盤面原點在畫面上 ((寬 − 聊天欄) ÷ 2, 高 ÷ 2)；盤面看得到的範圍在頁首下面、聊天欄左邊', () => {
    const L = ccfoliaUiRects(ccfoliaScreen('fhd'));
    expect(L.origin).toEqual({ x: 772.5, y: 540 });
    expect(L.board).toEqual({ x: -772.5, y: -476, width: 1545, height: 1016 });
    expect(L.screen).toEqual({ x: -772.5, y: -540, width: 1920, height: 1080 });
  });

  it('整頁聊天只在手機直式', () => {
    const L = ccfoliaUiRects(ccfoliaScreen('phone-landscape'), { phoneChatCover: true });
    expect(L.parts.some((p) => p.kind === 'phoneChatCover')).toBe(false);
  });

  it('立繪假人：棋子格數＝max(4, min(寬, floor(高 ÷ 2.4)))，底邊對齊、立繪 1:2.4、名牌往下凸出 12 px', () => {
    expect(standeeDummy({ x: -38, y: -12, width: 12, height: 27 })).toEqual({
      cells: 11,
      token: { x: -900, y: 96, width: 264, height: 264 },
      portrait: { x: -900, y: -274, width: 264, height: 634 },
      name: { x: -832, y: 352, width: 128, height: 20 },
    });
    /* 太小的立繪位：棋子至少 4 格 */
    expect(standeeDummy({ x: 0, y: 0, width: 3, height: 5 }).cells).toBe(4);
  });

  it('矩形的包含與重疊', () => {
    const outer = { x: 0, y: 0, width: 10, height: 10 };
    expect(pxRectInside({ x: 0, y: 0, width: 10, height: 10 }, outer)).toBe(true);
    expect(pxRectInside({ x: 1, y: 1, width: 10, height: 1 }, outer)).toBe(false);
    expect(pxRectsOverlap({ x: 10, y: 0, width: 5, height: 5 }, outer)).toBe(false);
    expect(pxRectsOverlap({ x: 9, y: 9, width: 5, height: 5 }, outer)).toBe(true);
  });
});
