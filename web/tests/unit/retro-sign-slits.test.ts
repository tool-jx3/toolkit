/** 懷舊招牌產生器：布簾的字讓開開衩、小字的顏色、霓虹太密時的退路、英數另外用的字型。 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { GlyphMetrics } from '@/core/typeset';
import { contrastOf, legible, type Rgb } from '@/tools/retro-sign/draw/kit';
import { planCloth } from '@/tools/retro-sign/draw/noren';
import { baysOf, layNotes, settle, wordsOf } from '@/tools/retro-sign/draw/slits';
import { latinFrom } from '@/tools/retro-sign/fonts';
import { wantsSpot } from '@/tools/retro-sign/lamps';
import { newDoc } from '@/tools/retro-sign/model';
import { type Letters, setMeasure, type TextBlock } from '@/tools/retro-sign/text';

const L: Letters = {
  face: { family: 'test', weight: 400, generic: 'sans-serif' },
  swap: new Map(),
};

beforeAll(() => {
  /* 全形一個字身、半形 0.6 */
  setMeasure((css, ch): GlyphMetrics => {
    const size = Number(/(\d+)px/.exec(css)?.[1] ?? 100);
    const w = (/[ -~]/.test(ch) ? 0.6 : 1) * size;
    return { w, l: 0, r: w, a: size * 0.86, d: size * 0.14 } as GlyphMetrics;
  });
});
afterAll(() => setMeasure(undefined));

/** 每個字的左右邊有沒有跨過開衩（布的寬 w、幾片） */
function crossing(b: TextBlock, w: number, cloths: number): string[] {
  const out: string[] = [];
  for (const l of b.letters) {
    const half = (Math.min(1, l.adv) * l.sx) / 2;
    for (let i = 1; i < cloths; i++) {
      const at = (i * w) / cloths;
      if (l.x - half < at && l.x + half > at) out.push(l.ch);
    }
    if (l.x - half < 0 || l.x + half > w) out.push(`${l.ch}（超出布）`);
  }
  return out;
}

describe('布簾：字讓開開衩', () => {
  it('settle：前後的順序不變，搬得最少，放不下時縮窄，還是不行回傳 null', () => {
    const bays = baysOf(300, 3, 10);
    expect(bays).toEqual([
      { from: 10, to: 90 },
      { from: 110, to: 190 },
      { from: 210, to: 290 },
    ]);
    /* 本來就在格子裡：不動 */
    expect(settle([{ from: 20, to: 60 }], bays, 0.8)).toEqual({ moves: [0], scale: 1 });
    /* 跨在開衩上：往近的那邊讓 */
    expect(settle([{ from: 80, to: 110 }], bays, 0.8)?.moves[0]).toBe(-20);
    expect(settle([{ from: 92, to: 122 }], bays, 0.8)?.moves[0]).toBe(18);
    /* 三個 60 寬的一格放不下兩個 */
    const three = [0, 1, 2].map((i) => ({ from: 60 + i * 60, to: 120 + i * 60 }));
    const r = settle(three, bays, 1);
    expect(r).not.toBeNull();
    const at = three.map((u, i) => [u.from + (r?.moves[i] ?? 0), u.to + (r?.moves[i] ?? 0)]);
    at.forEach(([a, z]) => {
      expect(bays.some((b) => a >= b.from - 1e-6 && z <= b.to + 1e-6)).toBe(true);
    });
    expect(at[0][1]).toBeLessThanOrEqual(at[1][0]);
    expect(at[1][1]).toBeLessThanOrEqual(at[2][0]);
    expect(settle([{ from: 0, to: 100 }], bays, 0.9)).toBeNull();
    expect(settle([{ from: 0, to: 100 }], bays, 0.76)?.scale).toBeCloseTo(0.8);
  });

  it('詞在空白、頓點後面斷開', () => {
    expect(wordsOf('二階 七五三・婚禮')).toEqual([0, 0, 1, 1, 1, 1, 2, 2]);
    expect(wordsOf('  電話　二三')).toEqual([0, 0, 1, 1]);
  });

  const NOTES = [
    '晝三時起',
    '電話 二三四番',
    '二階 七五三・婚禮・證件寫真',
    '營業 朝九時至夜八時',
    '定食・麵・酒',
    'OPEN 10:00 - 20:00',
  ];

  it('小字：兩片到八片、長短不同的每一行，沒有一個字壓在開衩上', () => {
    for (const w of [660, 944, 1180, 1888])
      for (let cloths = 2; cloths <= 8; cloths++) {
        if (w / cloths < 110) continue;
        const bays = baysOf(w, cloths, 18);
        const rows = layNotes(NOTES, L, { w, bays, centre: w / 2, y: 0, h: 42, pitch: 50 });
        expect(rows).toHaveLength(NOTES.length);
        rows.forEach((b, i) => {
          expect(b.letters.map((l) => l.ch).join('')).toBe(NOTES[i].replace(/\s/g, ''));
          expect(crossing(b, w, cloths), `${w}／${cloths} 片：${NOTES[i]}`).toEqual([]);
        });
      }
  });

  it('放得進一片的小字在那一片的正中間', () => {
    const bays = baysOf(944, 4, 18);
    const [b] = layNotes(['晝三時起'], L, { w: 944, bays, centre: 590, y: 0, h: 42, pitch: 50 });
    const xs = b.letters.map((l) => l.x);
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(590, 0);
  });

  it('店名：自動的片數時，一到二十個字、有沒有圖案、一行或兩行，字都在片裡', () => {
    const long = '昭和堂寫真館本店營業部分室月光食堂雲間湯';
    for (let n = 1; n <= 20; n++)
      for (const icon of ['none', 'cup'] as const)
        for (const name of [
          long.slice(0, n),
          `${long.slice(0, n)}\n${long.slice(0, Math.max(1, n - 3))}`,
        ]) {
          const doc = newDoc();
          const p = planCloth({
            doc,
            text: { name, sub: '純喫茶', notes: '晝三時起', icon },
            name: L,
            small: L,
          });
          expect(p.w / p.cloths).toBeGreaterThan(200);
          for (const b of [...p.name, ...p.notes])
            expect(crossing(b, p.w, p.cloths), `${name}／${icon}`).toEqual([]);
          /* 圖案也在片裡，而且不和字重疊 */
          if (p.icon) {
            const { x, w } = p.icon;
            const cloth = p.w / p.cloths;
            expect(Math.floor(x / cloth)).toBe(Math.floor((x + w) / cloth));
            for (const b of p.name)
              for (const l of b.letters) expect(l.x - l.sx / 2).toBeGreaterThan(x + w - 1);
          }
          /* 副標在開衩的上面 */
          for (const l of p.sub?.letters ?? []) expect(l.y + l.sy / 2).toBeLessThan(p.slit);
        }
  });

  it('自己選幾片：讓得開就讓開，讓不開時照原來的位置（字跟著布走）', () => {
    const plan = (name: string, cloths: number) => {
      const doc = newDoc();
      doc.looks.noren.cloths = cloths;
      return planCloth({
        doc,
        text: { name, sub: '', notes: '', icon: 'none' },
        name: L,
        small: L,
      });
    };
    for (const [name, cloths] of [
      ['月光大食堂', 3],
      ['月光食堂', 2],
      ['月光', 2],
    ] as const) {
      const p = plan(name, cloths);
      expect(crossing(p.name[0], p.w, cloths), name).toEqual([]);
    }
    /* 三個字八片：一片放不下一個字 */
    const p = plan('月光堂', 8);
    expect(p.name[0].letters).toHaveLength(3);
    expect(crossing(p.name[0], p.w, 8).length).toBeGreaterThan(0);
  });
});

describe('讀得出來', () => {
  it('小字的顏色：對比夠時不動，不夠時往看得清楚的那一邊調', () => {
    const gold: Rgb = [214, 168, 70];
    expect(legible(gold, [40, 24, 16], 4.4)).toEqual(gold);
    for (const ground of [
      [120, 70, 40],
      [200, 162, 106],
      [150, 146, 134],
    ] as Rgb[]) {
      const c = legible(gold, ground, 4.4);
      const best = Math.max(contrastOf([255, 250, 236], ground), contrastOf([20, 14, 10], ground));
      expect(contrastOf(c, ground)).toBeGreaterThanOrEqual(Math.min(4.4, best) - 0.01);
    }
  });

  it('Yuji Boku 的英數另外用 Yuji Syuku；別的字型不換', () => {
    expect(latinFrom({ source: 'google', family: 'Yuji Boku', weight: 400 })).toBe('Yuji Syuku');
    expect(latinFrom({ source: 'google', family: 'Yuji Syuku', weight: 400 })).toBeUndefined();
    expect(latinFrom({ source: 'upload', family: 'Yuji Boku', weight: 400 })).toBeUndefined();
  });

  it('提示開上照的燈：不發光、沒開燈的黃昏與晚上', () => {
    const d = { ...newDoc(), kind: 'enamel' as const, spot: false };
    expect(['day', 'dusk', 'night'].map((t) => wantsSpot({ ...d, time: t as 'day' }))).toEqual([
      false,
      true,
      true,
    ]);
    expect(wantsSpot({ ...d, time: 'night', spot: true })).toBe(false);
    expect(wantsSpot({ ...d, kind: 'neon', time: 'night' })).toBe(false);
  });
});
