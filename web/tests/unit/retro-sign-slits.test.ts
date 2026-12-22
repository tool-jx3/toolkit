/** 懷舊招牌產生器：布簾的字讓開開衩、小字的顏色、霓虹太密時的退路、英數另外用的字型。 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { GlyphMetrics } from '@/core/typeset';
import { type FaceText, layFace } from '@/tools/retro-sign/draw/face';
import { contrastOf, legible, type Rgb } from '@/tools/retro-sign/draw/kit';
import { linksOf } from '@/tools/retro-sign/draw/neon';
import { chunksOf, planCloth, wrapChunks } from '@/tools/retro-sign/draw/noren';
import { baysOf, layNotes, settle, wordsOf } from '@/tools/retro-sign/draw/slits';
import { glyphNote, latinFrom } from '@/tools/retro-sign/fonts';
import { wantsSpot } from '@/tools/retro-sign/lamps';
import { newDoc } from '@/tools/retro-sign/model';
import type { Pt, Stroke } from '@/tools/retro-sign/skeleton';
import {
  type Letters,
  SMALL_SQUEEZE,
  setMeasure,
  type TextBlock,
  wrapSmall,
} from '@/tools/retro-sign/text';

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

  it('英文單字、數字連在一起，一個單字裡的字母距離差不多；字多時分行，不會變成一條長帶', () => {
    expect(chunksOf('Cafe 24 月光', L, 9)).toMatchObject([
      { text: 'Cafe', spaced: false },
      { text: '24', spaced: true },
      { text: '月', span: 1, spaced: true },
      { text: '光', span: 1, spaced: false },
    ]);
    const plan = (name: string, icon: 'none' | 'cup' = 'none') =>
      planCloth({ doc: newDoc(), text: { name, sub: '', notes: '', icon }, name: L, small: L });
    for (const name of ['Moonlight', '喫茶 Moonlight', 'BAR ムーンライト', 'W'.repeat(40)]) {
      const p = plan(name, 'cup');
      for (const b of p.name) expect(crossing(b, p.w, p.cloths), name).toEqual([]);
    }
    /* 字母中心的距離：開衩那裡最多比平常多一個字母寬 */
    const p = plan('Moonlight');
    const xs = p.name[0].letters.map((l) => l.x);
    expect(xs).toHaveLength(9);
    const gaps = xs.slice(1).map((x, i) => x - xs[i]);
    expect(Math.max(...gaps)).toBeLessThan(Math.min(...gaps) * 2);
    expect(xs[8] - xs[0]).toBeLessThan(p.w * 0.95);
    /* 四十個字：四行 */
    const long = '昔日街角那間老舖喫茶店每天早上七點開門供應手沖咖啡與厚片吐司歡迎各位旅人光臨坐坐';
    for (const icon of ['none', 'cup'] as const) {
      const q = plan(long.slice(0, 40), icon);
      expect(q.name).toHaveLength(4);
      expect(q.w / q.h).toBeLessThan(3.2);
      for (const b of q.name) expect(crossing(b, q.w, q.cloths)).toEqual([]);
    }
    expect(plan(long.slice(0, 13)).name).toHaveLength(2);
    expect(plan(long.slice(0, 24)).name).toHaveLength(3);
  });

  /** 照店名的順序把字母分回單字（空白與中日文的字各自算一個） */
  const wordRuns = (name: string, b: TextBlock) => {
    const runs = name.match(/[!-~]+|[^\s!-~]/g) ?? [];
    let from = 0;
    return runs.map((text) => {
      const letters = b.letters.slice(from, from + Array.from(text).length);
      from += letters.length;
      return { text, letters };
    });
  };
  const NAMES = [
    'BAR',
    '1958',
    'BAR 1958',
    'Moonlight',
    'COFFEE & BAR',
    'Jazz喫茶',
    '24時間',
    'Snack 夜',
  ];

  it('英文單字與數字：自動與自己選兩片到八片，有沒有圖案，都沒有字母壓在開衩上', () => {
    for (const name of NAMES)
      for (const icon of ['none', 'cup'] as const)
        for (const cloths of [0, 2, 3, 4, 5, 6, 7, 8]) {
          const doc = newDoc();
          doc.looks.noren.cloths = cloths;
          const p = planCloth({ doc, text: { name, sub: '', notes: '', icon }, name: L, small: L });
          const label = `${name}／${icon}／${cloths || '自動'}`;
          if (cloths) expect(p.cloths, label).toBe(cloths);
          expect(p.name, label).toHaveLength(1);
          const [b] = p.name;
          expect(b.letters.map((l) => l.ch).join(''), label).toBe(name.replace(/\s/g, ''));
          expect(crossing(b, p.w, p.cloths), label).toEqual([]);
          /* 字母的前後順序不變、不重疊 */
          b.letters.slice(1).forEach((l, i) => {
            expect(l.x, label).toBeGreaterThan(b.letters[i].x);
          });
          if (p.icon) {
            const cloth = p.w / p.cloths;
            expect(Math.floor(p.icon.x / cloth), label).toBe(
              Math.floor((p.icon.x + p.icon.w) / cloth),
            );
            const first = b.letters[0];
            expect(first.x - (first.sx * first.adv) / 2, label).toBeGreaterThan(
              p.icon.x + p.icon.w,
            );
          }
        }
  });

  it('自動的片數：每個單字在同一片、每一片都有東西；太長的單字看起來還是一個字', () => {
    for (const name of NAMES)
      for (const icon of ['none', 'cup'] as const) {
        const p = planCloth({
          doc: newDoc(),
          text: { name, sub: '', notes: '', icon },
          name: L,
          small: L,
        });
        const label = `${name}／${icon}`;
        const at = (x: number) => Math.floor((x * p.cloths) / p.w);
        const runs = wordRuns(name, p.name[0]);
        if (name === 'Moonlight') {
          expect(p.cloths, label).toBe(2);
          const xs = p.name[0].letters.map((l) => l.x);
          const gaps = xs.slice(1).map((x, i) => x - xs[i]);
          expect(Math.max(...gaps), label).toBeLessThan(Math.min(...gaps) * 1.6);
          continue;
        }
        for (const r of runs)
          expect(new Set(r.letters.map((l) => at(l.x))).size, `${label}：${r.text}`).toBe(1);
        const busy = new Set(runs.map((r) => at(r.letters[0].x)));
        if (p.icon) busy.add(at(p.icon.x + p.icon.w / 2));
        /* 只有一個短的單字：三片的中間那一片 */
        if (runs.length === 1 && !p.icon) expect([p.cloths, ...busy], label).toEqual([3, 1]);
        else expect(busy.size, label).toBe(p.cloths);
      }
  });

  it('分行：前面的行短一點，空白優先，長音不放行首', () => {
    const rows = (t: string, n: number) =>
      wrapChunks(chunksOf(t, L, 10), n).map((r) => r.map((c) => c.text).join(''));
    expect(rows('昭和堂寫真館本店營業部分室', 2)).toEqual(['昭和堂寫真館', '本店營業部分室']);
    expect(rows('月光 大食堂新館', 2)).toEqual(['月光', '大食堂新館']);
    expect(rows('アイウエーオカキ', 2)[1]).not.toMatch(/^ー/);
    expect(rows('甲', 3)).toEqual(['甲']);
  });

  it('店名空白：圖案在正中間那一片，和副標、小字不重疊', () => {
    for (const icon of ['none', 'cup'] as const)
      for (const sub of ['', '天然藥湯'])
        for (const notes of ['', '晝三時起'])
          for (const name of ['', '  \n ']) {
            const p = planCloth({
              doc: newDoc(),
              text: { name, sub, notes, icon },
              name: L,
              small: L,
            });
            const label = `${icon}／${sub}／${notes}`;
            const edges = (b: TextBlock | null) =>
              b?.letters.length
                ? {
                    top: Math.min(...b.letters.map((l) => l.y - l.sy / 2)),
                    bottom: Math.max(...b.letters.map((l) => l.y + l.sy / 2)),
                  }
                : null;
            const list = [
              edges(p.sub),
              p.icon && { top: p.icon.y, bottom: p.icon.y + p.icon.h },
              edges(p.notes[0] ?? null),
            ].filter((e) => e !== null);
            list.forEach((e, i) => {
              if (i) expect(e.top, label).toBeGreaterThanOrEqual(list[i - 1].bottom);
            });
            for (const e of list) expect(e.bottom, label).toBeLessThan(p.h);
            if (p.icon) expect(p.icon.x + p.icon.w / 2, label).toBeCloseTo(p.w / 2, 0);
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

describe('板子的排法', () => {
  it('副標太長：壓到 62% 還放不下就分行，最多三行，再不夠才縮小', () => {
    const text = (n: number) => '創業昭和二十年元祖手打蕎麥麵與天婦羅定食專門店也'.slice(0, n);
    const size = (b: TextBlock) => ({
      w: Math.min(...b.letters.map((l) => l.sx)),
      h: Math.min(...b.letters.map((l) => l.sy)),
    });
    for (const w of [200, 236, 330, 620])
      for (let n = 1; n <= 24; n++) {
        const r = wrapSmall(text(n), L, w, 46);
        const { w: sx, h: sy } = size(r.block);
        expect(r.block.letters).toHaveLength(n);
        expect(r.lines).toBeLessThanOrEqual(3);
        expect(sx / sy, `${w}／${n}`).toBeGreaterThan(SMALL_SQUEEZE - 0.01);
        /* 排得下的時候字高不變小 */
        if (Math.ceil(n / 3) * 46 * SMALL_SQUEEZE < w * 0.95) expect(sy).toBeGreaterThan(46 * 0.88);
        for (const l of r.block.letters) {
          expect(l.x - l.sx / 2).toBeGreaterThan(-1);
          expect(l.x + l.sx / 2).toBeLessThan(w + 1);
          expect(l.y + l.sy / 2).toBeLessThan(r.h + 1);
        }
      }
    expect(wrapSmall('純喫茶', L, 236, 46).lines).toBe(1);
    expect(wrapSmall(text(24), L, 236, 46).lines).toBe(3);
  });

  it('店名空白：圖案放到店名的位置；只有副標時板子變矮；全部空白是一塊空板子', () => {
    const lay = (t: Partial<FaceText>, vertical: boolean) =>
      layFace({ name: '', sub: '', notes: '', icon: 'none', ...t }, L, L, { vertical, pad: 50 });
    for (const vertical of [false, true]) {
      const all = lay({ icon: 'cup', sub: '天然藥湯', notes: '晝三時起' }, vertical);
      const boxes = [all.subBox, all.icon, all.noteBox].filter((b) => b !== null);
      expect(boxes).toHaveLength(3);
      boxes.forEach((b, i) => {
        if (i) expect(b.y).toBeGreaterThanOrEqual(boxes[i - 1].y + boxes[i - 1].h);
        expect(b.x + b.w / 2).toBeCloseTo(all.w / 2, 3);
      });
      const only = lay({ icon: 'cup' }, vertical);
      expect((only.icon?.x ?? 0) + (only.icon?.w ?? 0) / 2).toBeCloseTo(only.w / 2, 3);
      expect((only.icon?.y ?? 0) + (only.icon?.h ?? 0) / 2).toBeCloseTo(only.h / 2, 3);
      const sub = lay({ sub: '天然藥湯' }, vertical);
      expect((sub.subBox?.y ?? 0) + (sub.subBox?.h ?? 0) / 2).toBeCloseTo(sub.h / 2, 3);
      const blank = lay({}, vertical);
      expect(blank.h).toBeGreaterThan(200);
      expect([blank.icon, blank.subBox, blank.noteBox]).toEqual([null, null, null]);
    }
  });
});

describe('霓虹的接段', () => {
  const line = (...points: Pt[]): Stroke => ({ points, closed: false, free: [true, true] });

  it('很近、方向順的兩頭才接；平行的、太遠的、接在別人身上的都不接', () => {
    /* 斷成兩截的一筆 */
    expect(linksOf([line([0, 0], [0.4, 0]), line([0.55, 0.02], [0.9, 0.02])], 1)).toHaveLength(1);
    /* 上下兩橫的右端：接起來會像多一筆直的 */
    expect(linksOf([line([0, 0], [0.6, 0]), line([0, 0.15], [0.6, 0.15])], 1)).toEqual([]);
    /* 太遠 */
    expect(linksOf([line([0, 0], [0.3, 0]), line([0.7, 0], [1, 0])], 1)).toEqual([]);
    /* 「山」：中間那一豎接在底上，不接到左邊的頂端 */
    const hill = [
      line([0, 0.2], [0, 0.9], [0.8, 0.9], [0.8, 0.2]),
      { ...line([0.4, 0], [0.4, 0.9]), free: [true, false] as [boolean, boolean] },
    ];
    expect(linksOf(hill, 1)).toEqual([]);
    /* 中間有別的筆畫 */
    expect(
      linksOf(
        [line([0, 0], [0.4, 0]), line([0.55, 0], [0.9, 0]), line([0.47, -0.3], [0.47, 0.3])],
        1,
      ),
    ).toEqual([]);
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

  it('字的寫法：畫成「麺」的、其他日文字型、畫成「眞」的，各有各的說明', () => {
    const g = (family: string) => glyphNote({ source: 'google', family, weight: 400 });
    expect(['Yuji Syuku', 'Yuji Boku'].map(g)).toEqual(['noodle', 'noodle']);
    for (const f of ['Dela Gothic One', 'Mochiy Pop One', 'RocknRoll One', 'Noto Sans JP'])
      expect(g(f), f).toBe('japanese');
    for (const f of ['Huninn', 'LXGW WenKai TC', 'LXGW WenKai Mono TC'])
      expect(g(f), f).toBe('true');
    /* 說明裡建議的三個字型，寫法都和繁中一樣 */
    for (const f of ['Noto Sans TC', 'Noto Serif TC', 'Iansui']) expect(g(f), f).toBeNull();
    expect(glyphNote({ source: 'local', family: 'Yuji Syuku', weight: 400 })).toBeNull();
    expect(glyphNote({ source: 'upload', family: 'Huninn', weight: 400 })).toBeNull();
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
