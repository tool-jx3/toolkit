/** 方塊立體標題（block-title）：字形、材質、立體方塊、鏡頭、SVG、讀回來的檔案。規格 docs/refactor/specs/block-title.md 第 6 節。 */
import { describe, expect, it } from 'vitest';
import type { OutlineBook } from '@/core/fonts/outline';
import { type Built, buildTitle, TALL } from '@/tools/block-title/build';
import { eyeOf, frameOf, padFrame, project, ratioOf } from '@/tools/block-title/camera';
import { baseName, keepsAlpha, sizeOf } from '@/tools/block-title/exporting';
import { FINISH, FINISH_IDS } from '@/tools/block-title/finish';
import {
  iconPicture,
  lettersOf,
  nativeGrid,
  outlineChars,
  pixelPicture,
  rasterGlyph,
} from '@/tools/block-title/glyphs';
import {
  BLOCK_CHARS,
  blockLetter,
  cellRows,
  LETTER_ROWS,
  parseCells,
} from '@/tools/block-title/letters';
import {
  ASPECTS,
  baseDoc,
  CAMERAS,
  cameraOf,
  imageIds,
  initialDoc,
  type LayerSeed,
  layerFrom,
  MAX_LAYERS,
  MOVES,
  normalizeDoc,
  PLACES,
  RANGE,
  setTexture,
  type TitleDoc,
} from '@/tools/block-title/model';
import { loops, poseAt } from '@/tools/block-title/motion';
import { paintSkin, sideTone } from '@/tools/block-title/paint';
import { copySkin } from '@/tools/block-title/SkinTab';
import { SAMPLE_TAGS, SAMPLES } from '@/tools/block-title/samples';
import { ASPECT_LABEL, MOVE_LABEL, PLACE_LABEL } from '@/tools/block-title/strings';
import { mergeCells, titleSvg } from '@/tools/block-title/svg';
import { TEXTURE_GROUPS, TEXTURE_IDS, TEXTURES } from '@/tools/block-title/textures';
import { sampleThumb } from '@/tools/block-title/thumbs';

const NONE = { books: new Map(), pictures: new Map(), tiles: new Map() };
const make = (...layers: LayerSeed[]): TitleDoc => ({
  ...baseDoc(),
  layers: layers.map((l, i) => layerFrom({ id: `l${i + 1}`, ...l })),
});
const build = (...layers: LayerSeed[]): Built => buildTitle(make(...layers), NONE);
const wide = (b: Built) => b.high[0] - b.low[0];
const tall = (b: Built) => b.high[1] - b.low[1];
const numbers = (v: unknown): number[] =>
  typeof v === 'number' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(numbers) : [];
const NOTO = { source: 'google', family: 'Noto Sans TC', weight: 900 } as const;
/** 一個正方形的字：左下角在底線上，佔七成 */
const square: OutlineBook = {
  glyphs: new Map(
    ['口', '中'].map((c) => [
      c,
      {
        advance: 1,
        rings: [
          [
            [0.1, -0.8],
            [0.8, -0.8],
            [0.8, -0.1],
            [0.1, -0.1],
          ],
        ],
      },
    ]),
  ),
  missing: '',
  borrowed: '',
  failed: false,
};

describe('厚磚體', () => {
  it('英文、數字、標點都有，10 格高、每一列一樣寬、沒有兩個字長得一樣', () => {
    for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?.,:\'"-_+=/()&#%') {
      const g = blockLetter(c);
      expect(g?.h, c).toBe(LETTER_ROWS);
      expect(g?.cells.some(Boolean), c).toBe(true);
    }
    const seen = [...BLOCK_CHARS].map((c) => cellRows(blockLetter(c)!).join('\n'));
    expect(new Set(seen).size).toBe(BLOCK_CHARS.length);
  });
  it('小寫、全形用同一個字；中文沒有', () => {
    expect(blockLetter('a')).toBe(blockLetter('A'));
    expect(blockLetter('Ａ')).toBe(blockLetter('A'));
    expect(blockLetter('魔')).toBeUndefined();
  });
  it('字形存成文字再讀回來一樣', () => {
    const g = blockLetter('R')!;
    expect(parseCells(cellRows(g))).toEqual(g);
  });
});

describe('切成方塊', () => {
  it('字型的外框切成格子：大小、面積對得上，加粗會多', () => {
    const g = rasterGlyph(square.glyphs.get('口')!, 20, 0);
    const n = g.cells.reduce((a, b) => a + b, 0);
    expect(n).toBe(14 * 14);
    const bold = rasterGlyph(square.glyphs.get('口')!, 20, 2);
    expect(bold.cells.reduce((a, b) => a + b, 0)).toBe(15 * 15);
  });
  it('英文用厚磚體、中文讀字型；選「用下面的字型」就都讀字型；改過的字不用讀', () => {
    const l = layerFrom({ text: 'A 口中', font: NOTO, bold: 0 });
    expect(outlineChars(l)).toBe('口中');
    expect(outlineChars({ ...l, face: 'font' })).toBe('A口中');
    expect(outlineChars({ ...l, edits: { 口: ['#'] } })).toBe('中');
    const got = lettersOf(l, square);
    expect(got.map((v) => !!v.cells)).toEqual([true, false, true, true]);
    expect(got[2]!.cells).toMatchObject({ w: 20, h: 20 });
  });
  it('像素字型照它自己的格子切', () => {
    const l = layerFrom({ text: '口', grid: 30, bold: 0 });
    expect(nativeGrid(l.font)).toBe(12);
    expect(nativeGrid(NOTO)).toBeNull();
    const h = lettersOf(l, square)[0]!.cells!.h;
    expect(h).toBeLessThan(12);
  });
  it('改過的字形：每一段各自的', () => {
    const l = layerFrom({ text: 'AB', edits: { A: ['##', '#.'] } });
    expect(lettersOf(l, null)[0]!.cells).toMatchObject({ w: 2, h: 2 });
    expect(lettersOf(l, null)[1]!.cells).toBe(blockLetter('B'));
  });
  it('圖示與圖片：透明的地方沒有方塊、四周裁掉、留著顏色', () => {
    const heart = iconPicture('heart')!;
    expect(heart.colors).toHaveLength(heart.w * heart.h);
    expect(heart.w).toBeLessThanOrEqual(28);
    const px = new Uint8ClampedArray(3 * 3 * 4);
    px.set([240, 0, 0, 255], 4 * 4);
    expect(pixelPicture(px, 3, 3)).toMatchObject({ w: 1, h: 1, colors: ['#f00000'] });
    expect(pixelPicture(new Uint8ClampedArray(36), 3, 3)).toBeNull();
  });
});

describe('材質與光澤', () => {
  it('名稱不重複、都分好類，每一種畫出來都不一樣', () => {
    expect(new Set(TEXTURE_IDS.map((id) => TEXTURES[id].name)).size).toBe(TEXTURE_IDS.length);
    for (const g of TEXTURE_GROUPS)
      expect(TEXTURE_IDS.some((id) => TEXTURES[id].group === g)).toBe(true);
    const g = blockLetter('H')!;
    const seen = new Set(
      TEXTURE_IDS.map((tex) => paintSkin(layerFrom({ tex, finish: [] }), g, 0, 5).data.join()),
    );
    expect(seen.size).toBe(TEXTURE_IDS.length);
  });
  it('每一種光澤都看得出來；多明顯是 0 就沒有', () => {
    const g = blockLetter('H')!;
    const flat = { tex: 'stone', colors: ['#888888', '#888888', '#888888', '#888888'] } as const;
    const draw = (finish: LayerSeed['finish']) =>
      paintSkin(layerFrom({ ...flat, colors: [...flat.colors], finish }), g, 0, 5).data.join();
    const plain = draw([]);
    for (const kind of FINISH_IDS) {
      expect(FINISH[kind].name).toBeTruthy();
      expect(draw([kind]), kind).not.toBe(plain);
      expect(draw([{ kind, power: 0 }]), kind).toBe(plain);
    }
  });
  it('換材質時顏色、描邊、光澤一起換，調過的色相歸零；字和位置不動', () => {
    const l = layerFrom({ text: 'A', x: 30, hue: 90 });
    setTexture(l, 'gold');
    expect(l).toMatchObject({ text: 'A', x: 30, hue: 0, tex: 'gold' });
    expect(l.colors).toEqual(TEXTURES.gold.colors);
  });
  it('整個轉色相會變色；側面照朝向變暗，底面最暗', () => {
    const g = blockLetter('I')!;
    const red = layerFrom({ tex: 'flat', colors: ['#ff0000', '#ff0000', '#ff0000', '#ff0000'] });
    const px = (hue: number) => [
      ...paintSkin({ ...red, hue, finish: [] }, g, 0, 5).data.slice(0, 3),
    ];
    expect(px(0)).toEqual([255, 0, 0]);
    expect(px(120)[1]).toBeGreaterThan(px(120)[0]!);
    expect(sideTone(red, 'top')).toBeGreaterThan(sideTone(red, 'left'));
    expect(sideTone(red, 'left')).toBeGreaterThan(sideTone(red, 'bottom'));
    expect(sideTone({ shade: 0 }, 'bottom')).toBe(1);
  });
  it('每一段都用這個材質：只抄材質，字與位置不動', () => {
    const [a, b] = [layerFrom({ text: 'A', tex: 'lava' }), layerFrom({ text: 'B', x: 9 })];
    copySkin(a, b);
    expect(b).toMatchObject({ text: 'B', x: 9, tex: 'lava', outlineColor: a.outlineColor });
    b.colors[0] = '#123456';
    expect(a.colors[0]).not.toBe('#123456');
  });
});

describe('立體與排列', () => {
  it('一個字一塊；空格不佔塊，只留空', () => {
    const b = build({ text: 'AB C' });
    expect(b.pieces.map((p) => p.index)).toEqual([0, 1, 3]);
    expect(wide(build({ text: 'AB C', space: 90 }))).toBeGreaterThan(wide(b));
    expect(wide(build({ text: 'AB C', gap: 30 }))).toBeGreaterThan(wide(b));
  });
  it('每一面都朝外：把全部的面加起來剛好是封閉的一塊', () => {
    const { pieces } = build({ text: 'R', outline: 0 });
    const { pos } = pieces[0]!.faces;
    let volume = 0;
    for (let i = 0; i < pos.length; i += 12)
      for (const [a, b, c] of [
        [0, 1, 2],
        [0, 2, 3],
      ] as const) {
        const v = (k: number, j: number) => pos[i + k * 3 + j]!;
        volume +=
          (v(a, 0) * (v(b, 1) * v(c, 2) - v(b, 2) * v(c, 1)) -
            v(a, 1) * (v(b, 0) * v(c, 2) - v(b, 2) * v(c, 0)) +
            v(a, 2) * (v(b, 0) * v(c, 1) - v(b, 1) * v(c, 0))) /
          6;
      }
    const n = blockLetter('R')!.cells.reduce((s, v) => s + v, 0);
    expect(volume).toBeCloseTo(n * 5, 3);
  });
  it('厚度、描邊', () => {
    const deep = (depth: number, outline: number) => {
      const b = build({ text: 'O', depth, outline });
      return b.high[2] - b.low[2];
    };
    expect(deep(100, 0)).toBeCloseTo(TALL);
    expect(deep(50, 5)).toBeCloseTo(TALL * 0.55);
    expect(build({ text: 'O', outline: 0 }).pieces[0]!.hull).toHaveLength(0);
  });
  it('主標題一行一行往下排，副標在更下面、朝下傾斜，小字比較小', () => {
    const b = build(
      { text: 'ONE' },
      { text: 'TWO' },
      { text: 'SUB', place: 'sub' },
      { text: 'SMALL', place: 'small' },
    );
    const y = (id: string) => b.pieces.find((p) => p.layer === id)!.center[1];
    expect(y('l1')).toBeGreaterThan(y('l2') + TALL);
    expect(y('l2')).toBeGreaterThan(y('l3'));
    expect(y('l2')).toBeGreaterThan(y('l4'));
    const sub = b.pieces.find((p) => p.layer === 'l3')!.faces.pos;
    /* 正面的第一個四邊形：下面的點比上面的點遠 */
    expect(sub[2]!).toBeLessThan(sub[8]!);
  });
  it('接在上一段的右邊：同一行、兩種材質；隱藏的不算', () => {
    const b = build({ text: 'AA' }, { text: 'BB', join: true, tex: 'gold' });
    expect(new Set(b.pieces.map((p) => p.row))).toEqual(new Set([0]));
    expect(tall(b)).toBeCloseTo(tall(build({ text: 'AABB' })));
    expect(build({ text: 'AA', hidden: true }, { text: 'BB' }).pieces).toHaveLength(2);
  });
  it('兩端拉長：中間不變高、兩端變高；只拉直的筆畫時橫的筆畫一樣粗', () => {
    const at = (seed: LayerSeed) => {
      const b = build({ text: 'EEE', outline: 0, ...seed });
      const hi = (i: number) => {
        const { pos } = b.pieces[i]!.faces;
        let m = -99;
        for (let k = 1; k < pos.length; k += 3) m = Math.max(m, pos[k]!);
        return m;
      };
      return [hi(0), hi(1)] as const;
    };
    const [side, mid] = at({ arcTop: 100 });
    expect(side - mid).toBeGreaterThan(TALL * 0.2);
    expect(at({})[0]).toBeCloseTo(at({})[1]);
    /* 第一列方塊（橫的筆畫）的高度 */
    const first = (keep: boolean) => {
      const { pos } = build({ text: 'E', outline: 0, arcTop: 100, keep }).pieces[0]!.faces;
      return pos[10]! - pos[1]!;
    };
    expect(first(true)).toBeCloseTo(1);
    expect(first(false)).toBeGreaterThan(1);
  });
  it('拱形、扇形、圍成一圈、扭轉、高高低低都會改變形狀，歸零就和原本一樣', () => {
    const base = build({ text: 'BLOCK' });
    for (const k of ['bow', 'fan', 'wrap', 'ribbon', 'jitter'] as const) {
      const b = build({ text: 'BLOCK', [k]: 60 });
      expect([...b.low, ...b.high], k).not.toEqual([...base.low, ...base.high]);
      expect(numbers([b.low, b.high]).every(Number.isFinite), k).toBe(true);
    }
  });
  it('移動、旋轉、放大一段', () => {
    const a = build({ text: 'A' });
    const b = build({ text: 'A', x: 50, y: 20, z: -10 });
    expect(b.low[0] - a.low[0]).toBeCloseTo(5);
    expect(b.low[1] - a.low[1]).toBeCloseTo(2);
    expect(wide(build({ text: 'A', size: 200 }))).toBeCloseTo(wide(a) * 2);
    expect(wide(build({ text: 'A', rz: 90 }))).toBeCloseTo(tall(a));
  });
  it('圖示、板子、沒有放圖的圖片', () => {
    const b = build(
      { text: 'A' },
      { kind: 'shape', icon: 'star' },
      { kind: 'shape', shape: 'slab', slabW: 500, slabH: 100 },
      { kind: 'shape', shape: 'image' },
    );
    expect(b.pieces.map((p) => p.layer)).toEqual(['l1', 'l2', 'l3']);
    expect(wide(b)).toBeGreaterThan(50);
  });
  it('全部是空的也不會壞', () => {
    const b = build({ text: '' });
    expect(b.pieces).toEqual([]);
    expect(ratioOf(frameOf(b, [eyeOf(cameraOf('hero'), b)]))).toBeGreaterThan(0);
  });
  it('筆畫之間的窄縫越裡面越暗，外側的側面不變暗', () => {
    const { faces } = build({ text: 'E', outline: 0 }).pieces[0]!;
    const tones = Array.from({ length: faces.kind.length / 4 }, (_, q) => [
      faces.kind[q * 4]!,
      faces.tone[q * 4 + 2]!,
    ]).filter(([k]) => k === 0);
    expect(tones.some(([, t]) => t! < 0.8)).toBe(true);
    expect(tones.some(([, t]) => t === 1)).toBe(true);
  });
});

describe('鏡頭', () => {
  const b = build({ text: 'BLOCK' }, { text: 'TITLE', place: 'sub' });
  it('不管怎麼轉，整個標題都在畫面裡', () => {
    for (const cam of [
      ...Object.values(CAMERAS),
      { pitch: 70, yaw: 130, roll: 40, tilt: 20, fov: 90 },
    ]) {
      const eye = eyeOf(cam, b);
      const f = padFrame(frameOf(b, [eye]), { ...baseDoc(), pad: 0 });
      for (const { faces } of b.pieces)
        for (let i = 0; i < faces.pos.length; i += 30) {
          const [x, y, z] = project(eye, faces.pos[i]!, faces.pos[i + 1]!, faces.pos[i + 2]!);
          expect(z).toBeGreaterThan(0);
          expect(x > f.left && x < f.right && y < f.top && y > f.bottom).toBe(true);
        }
    }
  });
  it('仰角是正的時候在下面往上看；比例照選的', () => {
    expect(eyeOf(cameraOf('hero'), b).at[1]).toBeLessThan(b.low[1]);
    const f = frameOf(b, [eyeOf(cameraOf('hero'), b)]);
    for (const [aspect, want] of [
      ['1:1', 1],
      ['16:9', 16 / 9],
      ['9:16', 9 / 16],
    ] as const)
      expect(ratioOf(padFrame(f, { ...baseDoc(), aspect }))).toBeCloseTo(want);
  });
  it('外圈、發光、影子會多留一點邊', () => {
    const f = frameOf(b, [eyeOf(cameraOf('hero'), b)]);
    const w = (v: Partial<TitleDoc>) => {
      const p = padFrame(f, { ...baseDoc(), ...v });
      return p.right - p.left;
    };
    for (const k of ['ring', 'glow', 'shadow', 'pad'] as const)
      expect(w({ [k]: 30 })).toBeGreaterThan(w({ [k]: 0 }));
  });
});

describe('動畫', () => {
  it('會重播的頭尾接得起來；掉下來、砸下來停在完成的樣子', () => {
    for (const m of MOVES) {
      const end = poseAt(m, 1);
      const start = poseAt(m, 0);
      for (let i = 0; i < 6; i++) {
        const rest = end.at(i, 6, i % 2, 2);
        if (loops(m)) expect(start.at(i, 6, i % 2, 2)?.up).toBeCloseTo(rest?.up ?? 0);
        else expect(rest).toMatchObject({ scale: 1 });
        if (!loops(m)) expect(Math.abs(rest?.up ?? 9)).toBeLessThan(1e-6);
      }
    }
    expect(poseAt('spin', 0.5).yaw).toBe(180);
    expect(poseAt('drop', 0).at(0, 5, 0, 1)).toBeNull();
  });
});

describe('SVG 與匯出', () => {
  it('同色的格子併成大塊，加起來剛好蓋滿', () => {
    const rows = ['aab', 'aab', 'ccb'];
    const got = mergeCells(3, 3, (x, y) => rows[y]![x]!);
    expect(got).toHaveLength(3);
    expect(got.reduce((s, v) => s + v.w * v.h, 0)).toBe(9);
  });
  it('只有形狀，沒有文字與點陣圖；外圈、發光、背景都在', () => {
    const d = { ...make({ text: 'OK' }), ring: 6, glow: 30, shadow: 20, back: true };
    const b = buildTitle(d, NONE);
    const eye = eyeOf(d.cam, b);
    const svg = titleSvg(b, d, eye, padFrame(frameOf(b, [eye]), d));
    expect(svg).not.toMatch(/<(text|image)/);
    expect(svg.match(/<path/g)!.length).toBeGreaterThan(20);
    expect(svg.match(/<filter/g)).toHaveLength(3);
    expect(svg).toContain(d.backColor);
    expect(svg).not.toMatch(/NaN|Infinity/);
    /* 沒有外圈時不用多放一份輪廓 */
    const plain = { ...d, ring: 0, glow: 0, shadow: 0, back: false };
    expect(titleSvg(b, plain, eye, frameOf(b, [eye]))).not.toContain('<defs>');
  });
  it('尺寸、檔名、哪些格式能透明', () => {
    expect(sizeOf(4, 'png')).toEqual({ width: 2048, height: 512 });
    expect(sizeOf(0.5, 'gif')).toEqual({ width: 400, height: 800 });
    expect(baseName(make({ text: '地城/遠征' }))).not.toContain('/');
    expect(baseName({ ...make({ text: 'A' }), name: '第一話' })).toBe('第一話');
    expect(baseName(make({ text: ' ' }))).toBe('方塊立體標題');
    expect(['png', 'svg', 'webp', 'gif'].every(keepsAlpha)).toBe(true);
    expect(['jpeg', 'mp4'].some(keepsAlpha)).toBe(false);
  });
});

describe('範本與存檔', () => {
  it('範本：編號與名稱不重複、都有縮圖、每一類都有、存了讀回來一樣', () => {
    expect(new Set(SAMPLES.map((s) => s.id)).size).toBe(SAMPLES.length);
    expect(new Set(SAMPLES.map((s) => s.name)).size).toBe(SAMPLES.length);
    for (const t of SAMPLE_TAGS) expect(SAMPLES.some((s) => s.tag === t)).toBe(true);
    for (const s of SAMPLES) {
      expect(sampleThumb(s.id), s.id).toBeTruthy();
      const d = JSON.parse(JSON.stringify(s.data()));
      expect(normalizeDoc(d), s.id).toEqual(d);
    }
  });
  it('選單的字都有', () => {
    for (const v of ASPECTS) expect(ASPECT_LABEL[v]).toBeTruthy();
    for (const v of MOVES) expect(MOVE_LABEL[v]).toBeTruthy();
    for (const v of PLACES) expect(PLACE_LABEL[v]).toBeTruthy();
  });
  it('壞掉的資料整理成可以用的', () => {
    expect(normalizeDoc(null).layers).toHaveLength(1);
    const d = normalizeDoc({
      layers: [
        {
          id: 'a',
          text: 'x'.repeat(99),
          tex: '沒有',
          depth: 1e9,
          colors: ['紅'],
          edits: { AB: ['#'], C: ['x'], D: ['#.'] },
        },
        { id: 'a', kind: 'shape', icon: '沒有', finish: [{ kind: 'nope' }, 3] },
        ...Array.from({ length: 30 }, () => ({})),
      ],
      cam: { pitch: 999, fov: Number.NaN },
      aspect: 'x',
    });
    expect(d.layers).toHaveLength(MAX_LAYERS);
    expect(new Set(d.layers.map((l) => l.id)).size).toBe(MAX_LAYERS);
    const l = d.layers[0]!;
    expect([...l.text]).toHaveLength(24);
    expect(l.depth).toBe(RANGE.depth[1]);
    expect(l.tex).toBe('stone');
    expect(Object.keys(l.edits)).toEqual(['D']);
    expect(d.layers[1]!.icon).toBe('heart');
    expect(d.cam.pitch).toBe(80);
    expect(buildTitle(d, NONE).pieces.length).toBeGreaterThan(0);
  });
  it('開頁的樣子有字；用到的圖都算進來', () => {
    expect(initialDoc().layers.length).toBeGreaterThan(1);
    const ref = (id: string) => ({ id, name: 'x', width: 1, height: 1 }) as never;
    const d = make({ kind: 'shape', image: ref('one') }, { pattern: ref('two') });
    expect(imageIds(d)).toEqual(['one', 'two']);
  });
});
