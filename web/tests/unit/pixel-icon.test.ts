/** 像素圖示：每個都畫得出來、換色、改格子、文字來回、動作、從圖片變成圖示 */
import { describe, expect, it } from 'vitest';
import { ICON_IDS, ICON_SETS, ICON_SIZE, iconCells, iconName } from '@/core/pixelicon/catalog';
import { PALETTES, rampFrom } from '@/core/pixelicon/colors';
import { CHARS, CODES, code, INK, RAMPS, rampOf, recolor, stepOf } from '@/core/pixelicon/ramps';
import {
  cellRects,
  cellsToText,
  codeColors,
  readCells,
  textToCells,
  writeCells,
} from '@/core/pixelicon/raster';
import { gridShapes, sheetPicture } from '@/tools/pixel-icon/art';
import { badgeText, compose, PLAIN, rampsIn, sizeOf } from '@/tools/pixel-icon/compose';
import { fill, mirrored, move, outlined, shaded, stroke } from '@/tools/pixel-icon/draw';
import { imageCells } from '@/tools/pixel-icon/fromImage';
import {
  ANIMS,
  addOwn,
  cellsOf,
  colorsOf,
  editCells,
  type IconDoc,
  initialDoc,
  LAYOUTS,
  normalize,
  OWN_MAX,
  PLATES,
  removeOwn,
  setSwap,
  toggleSheet,
} from '@/tools/pixel-icon/model';
import { promptText } from '@/tools/pixel-icon/prompt';

const N = ICON_SIZE;
const CANDY = PALETTES[0]![1];
const count = (list: ArrayLike<number>) => Array.from(list).filter(Boolean).length;
const blank = () => new Uint8Array(N * N);
const doc = (more: Partial<IconDoc> = {}): IconDoc => ({ ...initialDoc(), ...more });

describe('圖示', () => {
  it('編號與名字都不重複，每一類加起來就是全部', () => {
    const ids = ICON_SETS.flatMap((s) => s.ids);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ICON_IDS).toHaveLength(ids.length);
    expect(new Set(ids.map(iconName)).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(390);
  });
  it('每個都有主體、有外框、代碼都認得、放在差不多中間', () => {
    for (const id of ICON_IDS) {
      const c = iconCells(id);
      expect(Math.max(...c), id).toBeLessThan(CODES);
      expect(count(c), id).toBeGreaterThan(60);
      expect(c.includes(INK), id).toBe(true);
      expect(rampsIn(c).length, id).toBeGreaterThan(0);
      const at = [...c.keys()].filter((i) => c[i]);
      const xs = at.map((i) => i % N);
      const ys = at.map((i) => Math.floor(i / N));
      const mid = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2;
      expect(Math.abs(mid(xs) - 13.5), id).toBeLessThanOrEqual(4);
      expect(Math.abs(mid(ys) - 13.5), id).toBeLessThanOrEqual(5);
    }
  });
});
describe('顏色', () => {
  it('每組配色都是 12 個色系、每個 4 階的色碼', () => {
    expect(new Set(PALETTES.map(([name]) => name)).size).toBe(PALETTES.length);
    for (const [name, c] of PALETTES) {
      const all = codeColors(c);
      expect(all, name).toHaveLength(CODES);
      for (const hex of all.slice(1)) expect(hex, name).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(CHARS).toHaveLength(CODES);
    expect(new Set(CHARS).size).toBe(CODES);
  });
  it('自己選的顏色算出來由亮到暗', () => {
    const luma = (h: string) => {
      const n = Number.parseInt(h.slice(1), 16);
      return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11;
    };
    for (const base of ['#ff9cc3', '#fff6ea', '#3355aa', '#111111', '#ffffff']) {
      const v = rampFrom(base, '#43233f').map(luma);
      expect(v[0]).toBeGreaterThanOrEqual(v[1]!);
      if (base !== '#111111') expect(v[2]).toBeLessThan(v[1]!);
    }
  });
  it('只換一個圖示的色系：明暗不變，別的圖示不受影響', () => {
    const d = doc({ pick: 'potion' });
    const old = iconCells('potion');
    setSwap(d, 'red', 'blue');
    const now = cellsOf(d, 'potion');
    expect(rampsIn(now)).not.toContain('red');
    old.forEach((c, i) => {
      if (rampOf(c) === 'red') expect(now[i]).toBe(code('blue', stepOf(c)));
      else expect(now[i]).toBe(c);
    });
    expect(cellsOf(d, 'heart')).toEqual(iconCells('heart'));
    setSwap(d, 'red', 'red');
    expect(d.swaps).toEqual({});
    expect(recolor(old, {})).toEqual(old);
  });
  it('改過的顏色蓋過整組配色', () => {
    const c = colorsOf(doc({ palette: 3, tweak: { blue: '#00ff00' }, ink: '#000001' }));
    expect(c.ink).toBe('#000001');
    expect(c.ramps.blue[1]).toBe('#00ff00');
    expect(c.ramps.red).toEqual(PALETTES[3]![1].ramps.red);
  });
});
describe('文字', () => {
  it('寫出去再讀回來一樣；夾在別的文字、程式碼框裡也讀得到', () => {
    for (const id of ['shortcake', 'd20', 'cat']) {
      const c = iconCells(id);
      expect(readCells(writeCells(c))).toEqual(c);
      const text = cellsToText(c);
      expect(textToCells(text)).toEqual(c);
      expect(textToCells(`好的，這是你要的圖：\n\`\`\`\n${text}\n\`\`\`\n希望你喜歡！`)).toEqual(c);
    }
  });
  it('小一點的放中間，不是圖的回傳 null', () => {
    const c = textToCells('####\n#aa#\n#aa#\n####')!;
    expect(count(c)).toBe(16);
    expect(c[12 * N + 12]).toBe(INK);
    expect(c[13 * N + 13]).toBe(CHARS.indexOf('a'));
    expect(textToCells('我不會畫。')).toBeNull();
    expect(readCells('abc')).toBeNull();
  });
  it('提示詞：範例讀得回來，表裡每個色系都有', () => {
    const cells = iconCells('mushroom');
    const p = promptText('紅色的小史萊姆', CANDY, { name: '蘑菇', cells });
    expect(textToCells(p)).toEqual(cells);
    expect(p).toContain('紅色的小史萊姆');
    for (const r of RAMPS) for (const hex of CANDY.ramps[r]) expect(p).toContain(hex);
  });
});
describe('改格子', () => {
  const pencil = { brush: 'pen', color: INK, size: 1, mirror: false } as const;
  it('快速拖曳不會斷；對稱、粗的筆、橡皮擦', () => {
    const c = blank();
    stroke(c, [2, 3], [20, 9], pencil);
    for (let x = 2; x <= 20; x++) expect([...Array(N).keys()].some((y) => c[y * N + x])).toBe(true);
    const m = blank();
    stroke(m, [4, 4], [4, 4], { ...pencil, size: 3, mirror: true });
    expect(count(m)).toBe(18);
    expect(mirrored(m)).toEqual(m);
    stroke(m, [4, 4], [4, 4], { ...pencil, brush: 'rubber', size: 3, mirror: true });
    expect(count(m)).toBe(0);
  });
  it('填滿只填相連的；搬出去的不會繞回來', () => {
    const c = blank();
    stroke(c, [10, 0], [10, N - 1], pencil);
    fill(c, 0, 0, code('blue'));
    expect(c.filter((v) => v === code('blue'))).toHaveLength(10 * N);
    expect(c[20]).toBe(0);
    expect(count(move(c, -11, 0))).toBe(0);
    expect(move(move(c, 0, 3), 0, -3).slice(0, N)).toEqual(c.slice(0, N));
  });
  it('自動加外框：一圈都有，不超出去；自動加明暗：只改階，不改色系', () => {
    const c = blank();
    for (let y = 0; y < 12; y++) for (let x = 8; x < 20; x++) c[y * N + x] = code('mint');
    const s = shaded(c);
    expect(s.every((v, i) => (v ? !!c[i] : !c[i]))).toBe(true);
    expect(new Set(s).size).toBeGreaterThan(3);
    const o = outlined(s);
    expect(o[5 * N + 7]).toBe(INK);
    expect(o[0 * N + 10]).toBe(INK);
    expect(o[12 * N + 10]).toBe(INK);
    expect(outlined(o)).toEqual(o);
  });
  it('改站上附的圖示會另外存一個；自己的直接改；放滿了就不加', () => {
    const d = doc({ pick: 'cat' });
    setSwap(d, 'yellow', 'gray');
    const before = cellsOf(d, 'cat').slice();
    expect(editCells(d, (c) => void c.fill(INK, 0, 3))).toBe(true);
    expect(d.pick).toBe('own:1');
    expect(d.own[0]!.name).toBe('橘貓（改）');
    expect(cellsOf(d, 'own:1').slice(3)).toEqual(before.slice(3));
    expect(cellsOf(d, 'cat')).toEqual(before);
    editCells(d, () => blank());
    expect(d.own).toHaveLength(1);
    toggleSheet(d, 'own:1');
    removeOwn(d, 'own:1');
    expect(d.sheet.some((s) => s.icon === 'own:1')).toBe(false);
    expect(ICON_IDS).toContain(d.pick);
    while (d.own.length < OWN_MAX) addOwn(d, blank(), '');
    expect(new Set(d.own.map((o) => o.id)).size).toBe(OWN_MAX);
    expect(addOwn(d, blank(), '')).toBe(false);
  });
});
describe('合起來', () => {
  it('大小和算出來的一樣，圖示不會碰到邊；白邊在外面', () => {
    const cells = iconCells('potion');
    for (const plate of PLATES)
      for (const shadow of ['none', 'hard', 'floor'] as const) {
        const l = { ...PLAIN, plate, shadow, ring: 2, badge: '+3' };
        const g = compose(cells, CANDY, l);
        expect(g.width).toBe(sizeOf(l));
        expect(g.px).toHaveLength(g.width ** 2);
        expect(count(g.px)).toBeGreaterThan(count(cells));
      }
    expect(compose(cells, CANDY, PLAIN).width).toBe(N);
    expect(sizeOf({ ...PLAIN, pad: 2 })).toBe(32);
    const g = compose(cells, CANDY, { ...PLAIN, ring: 1 });
    expect(count(g.px)).toBeGreaterThan(count(cells));
  });
  it('每種動作都會動，第一格和最後接得起來，裁不到', () => {
    const cells = iconCells('teddy');
    for (const a of ANIMS) {
      const l = { ...PLAIN, ring: 1 };
      const at = (t: number) => compose(cells, CANDY, l, a, t).px;
      const all = Array.from({ length: 12 }, (_, i) => at(i / 12));
      expect(new Set(all.map(String)).size, a).toBeGreaterThan(1);
      const side = sizeOf(l, a);
      for (const px of all) {
        expect(count(px), a).toBeGreaterThan(20);
        /* 白邊沒有被圖的邊切掉：最外圈頂多碰到，不會是圖示本身 */
        const ink = 0xff3f2343;
        for (let i = 0; i < side; i++) {
          expect(px[i], a).not.toBe(ink);
          expect(px[(side - 1) * side + i], a).not.toBe(ink);
          expect(px[i * side], a).not.toBe(ink);
          expect(px[i * side + side - 1], a).not.toBe(ink);
        }
      }
    }
  });
  it('角標只收畫得出來的字', () => {
    expect(badgeText('x3')).toBe('×3');
    expect(badgeText('貓')).toBe('');
  });
  it('合併成長方形後，每一格的顏色不變、不重疊', () => {
    const c = iconCells('bouquet');
    const out = blank();
    for (const r of cellRects(c))
      for (let y = r.y; y < r.y + r.h; y++)
        for (let x = r.x; x < r.x + r.w; x++) {
          expect(out[y * N + x]).toBe(0);
          out[y * N + x] = r.c;
        }
    expect(out).toEqual(c);
    const shapes = gridShapes(compose(c, CANDY, { ...PLAIN, shadow: 'soft' }), 3);
    expect(shapes.some((s) => s.type === 'path' && s.opacity !== undefined)).toBe(true);
  });
  it('排成一張：四種排法都有內容，空的也不會壞，太大會自己縮小', () => {
    for (const layout of LAYOUTS)
      for (const sheet of [initialDoc().sheet, []]) {
        const p = sheetPicture(doc({ layout, sheet, sheetTitle: '背包', gap: 0 }));
        expect(p.width).toBeGreaterThan(0);
        expect(Number.isInteger(p.width) && Number.isInteger(p.height)).toBe(true);
      }
    const all = ICON_IDS.slice(0, 120).map((icon) => ({ icon, count: 5, name: '' }));
    const big = sheetPicture(doc({ sheet: all, columns: 1, sheetDot: 16 }));
    expect(Math.max(big.width, big.height)).toBeLessThanOrEqual(8192);
  });
});
describe('從圖片', () => {
  it('去掉白底，留下中間的紅圓，描一圈外框', () => {
    const s = 120;
    const data = new Uint8ClampedArray(s * s * 4).fill(255);
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++)
        if (Math.hypot(x - 60, y - 60) < 40) data.set([244, 84, 111, 255], (y * s + x) * 4);
    const src = { width: s, height: s, data };
    const c = imageCells(src, CANDY, { cut: true, outline: true })!;
    expect(c[0]).toBe(0);
    expect(c[14 * N + 14]).toBe(code('red'));
    expect(c.includes(INK)).toBe(true);
    expect(imageCells(src, CANDY, { cut: false, outline: false })![0]).toBe(code('cream', 0));
    const none = { width: 4, height: 4, data: new Uint8ClampedArray(64) };
    expect(imageCells(none, CANDY, { cut: true, outline: true })).toBeNull();
  });
});
it('讀壞掉的檔', () => {
  const own = initialDoc();
  expect(normalize(JSON.parse(JSON.stringify(own)))).toEqual(own);
  const d = normalize({
    pick: 'own:9',
    palette: 99,
    tweak: { blue: '紅', 貓: '#ffffff' },
    swaps: { cat: { red: '貓' }, nope: { red: 'blue' } },
    own: [{ id: 'own:1', cells: 'abc' }, { id: 'x' }, null],
    sheet: [{ icon: 'nope' }, { icon: 'cat', count: -3 }],
    dot: 1e9,
  });
  expect(d.pick).toBe(own.pick);
  expect(d.palette).toBe(PALETTES.length - 1);
  expect([d.tweak, d.swaps, d.own]).toEqual([{}, {}, []]);
  expect(d.sheet).toEqual([{ icon: 'cat', count: 0, name: '' }]);
  expect(d.dot).toBe(40);
});
