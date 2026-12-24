/** 捏角色網頁：讀回來一模一樣、壞資料不會壞；捏角色的規則、造型碼、換色；PSD 圖層與檔名怎麼分成部位與零件 */
import { describe, expect, it } from 'vitest';
import type { PsdGroupInfo } from '@/core/decode';
import { pictureSvg } from '@/core/vector';
import { type PlayPart, pickerRules, tintPixels } from '@/tools/picker-maker/core';
import { avatarBox, exportScale, playConfig, playParts } from '@/tools/picker-maker/exportHtml';
import { type Imported, replaceParts } from '@/tools/picker-maker/importing';
import {
  assetIds,
  initialDoc,
  isSample,
  menuOrder,
  newItem,
  newPart,
  newPiece,
  normalize,
  type PickerDoc,
  tidy,
} from '@/tools/picker-maker/model';
import {
  backOf,
  blendOf,
  type LayerHead,
  needByName,
  plainName,
  planFiles,
  planPsd,
} from '@/tools/picker-maker/outline';
import { SAMPLE, sampleShapes } from '@/tools/picker-maker/sample';

const spoil = (v: unknown, bad: unknown): unknown => {
  if (Array.isArray(v)) return [...v.map((x) => spoil(x, bad)), bad];
  if (v && typeof v === 'object')
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, spoil(x, bad)]));
  return bad;
};

describe('文件', () => {
  it('存了再讀回來一模一樣', () => {
    const d = JSON.parse(JSON.stringify(initialDoc()));
    expect(normalize(d)).toEqual(d);
  });
  it.each([null, 'x', -1, Number.NaN, [], {}, { id: 3 }, [null, 3, 'x', {}]])(
    '壞資料 %j 也整理成可以用的',
    (bad) => {
      const d = initialDoc();
      for (const raw of [
        bad,
        Object.fromEntries(Object.keys(d).map((k) => [k, bad])),
        spoil(d, bad),
      ]) {
        const got = normalize(raw);
        expect(normalize(JSON.parse(JSON.stringify(got)))).toEqual(got);
        expect(Object.keys(got).sort()).toEqual(Object.keys(d).sort());
      }
    },
  );
  it('刪掉部位與零件後，指到它們的設定跟著拿掉；一定要選的補一個', () => {
    const [a, b] = [newItem('甲'), newItem('乙')];
    const hat = newPart('帽子', { items: [a, b], need: true, start: ['沒有了'] });
    const back = newPart('帽子後', { follow: hat.id, colorFrom: '沒有了' });
    b.hides = [back.id, hat.id, '沒有了'];
    const d: PickerDoc = { ...initialDoc(), parts: [back, hat], menu: ['沒有了', hat.id] };
    tidy(d);
    expect(hat.start).toEqual([a.id]);
    expect(back.colorFrom).toBe('');
    expect(b.hides).toEqual([back.id]);
    expect(menuOrder(d)).toEqual([hat.id, back.id]);
    d.parts = [back];
    tidy(d);
    expect(back.follow).toBe('');
  });
});

describe('範例', () => {
  it('每個零件都畫得出來，名字與 id 不重複', () => {
    const d = initialDoc();
    expect(isSample(d)).toBe(true);
    expect(assetIds(d).filter(Boolean)).toEqual([]);
    const ids = d.parts.flatMap((p) => [p.id, ...p.items.flatMap((i) => [i.id])]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of d.parts) {
      expect(new Set(p.items.map((i) => i.name)).size, p.name).toBe(p.items.length);
      for (const i of p.items)
        for (const x of i.pieces) {
          const svg = pictureSvg({ ...SAMPLE, items: sampleShapes(x.sample) });
          expect(svg.length, x.sample).toBeGreaterThan(200);
          expect(/NaN|Infinity|undefined/.exec(svg)?.[0], x.sample).toBeUndefined();
        }
    }
  });
});

const part = (o: Partial<PlayPart> & { names?: string[] }): PlayPart => ({
  name: '部位',
  items: (o.names ?? ['甲', '乙', '丙']).map((name) => ({ name, pieces: [], hides: [] })),
  need: false,
  multi: false,
  shown: true,
  follow: -1,
  from: -1,
  start: [],
  colors: [],
  free: false,
  color: '',
  ...o,
});

describe('捏角色的規則', () => {
  it('單選、一定要選、複選、不要', () => {
    const r = pickerRules([part({}), part({ need: true, start: [0] }), part({ multi: true })]);
    let c = r.start();
    c = r.toggle(c, 0, 1);
    expect(c.picks[0]).toEqual([1]);
    expect(r.toggle(c, 0, 2).picks[0]).toEqual([2]);
    expect(r.toggle(c, 0, 1).picks[0]).toEqual([]);
    expect(r.clear(c, 0).picks[0]).toEqual([]);
    expect(r.toggle(c, 1, 0).picks[1]).toEqual([0]);
    expect(r.clear(c, 1).picks[1]).toEqual([0]);
    c = r.toggle(r.toggle(c, 2, 2), 2, 0);
    expect(c.picks[2]).toEqual([2, 0]);
    /* 不管先選哪個，照零件的順序疊 */
    expect(
      r
        .drawn(c)
        .filter((d) => d.part === 2)
        .map((d) => d.item),
    ).toEqual([0, 2]);
    expect(r.toggle(c, 0, 9)).toEqual(c);
  });
  it('跟著別的部位：同名的優先，完全沒有同名才照順位；顏色跟到底，繞圈不會停不下來', () => {
    const lead = part({ names: ['草帽', '王冠'], start: [1], color: '#112233' });
    const named = part({ names: ['王冠', '別的'], follow: 0, from: 0 });
    const plain = part({ names: ['1', '2'], follow: 0, from: 1 });
    const half = part({ names: ['草帽', '別的'], follow: 0 });
    const r = pickerRules([lead, named, plain, half]);
    const c = r.start();
    expect(r.worn(c, 1)).toEqual([0]);
    expect(r.worn(c, 2)).toEqual([1]);
    expect(r.worn(c, 3)).toEqual([]);
    expect(r.drawn(c).map((d) => d.color)).toEqual(['#112233', '#112233', '#112233']);
    const loop = pickerRules([part({ from: 1, start: [0] }), part({ from: 0, start: [0] })]);
    expect(loop.drawn(loop.start())).toHaveLength(2);
  });
  it('選到帽子時藏起獸耳，拿掉帽子就回來', () => {
    const hat = part({ names: ['帽'] });
    hat.items[0]!.hides = [1];
    const r = pickerRules([hat, part({ names: ['耳'], start: [0] })]);
    const c = r.start();
    expect(r.drawn(c)).toHaveLength(1);
    expect(r.drawn(r.toggle(c, 0, 0)).map((d) => d.part)).toEqual([0]);
  });
  it('隨機：一定要選的有選、鎖住的不動、不在選單的不動、顏色只用給的', () => {
    const r = pickerRules([
      part({ need: true, start: [0], colors: ['#aa0000', '#00aa00'] }),
      part({ start: [2] }),
      part({ shown: false, start: [1] }),
      part({ multi: true, need: true }),
      part({ names: [] }),
    ]);
    let n = 7;
    const rnd = () => {
      n = (n * 16807) % 2147483647;
      return n / 2147483647;
    };
    for (let i = 0; i < 200; i++) {
      const c = r.roll(r.start(), [false, true], rnd);
      expect(c.picks[0]).toHaveLength(1);
      expect(c.picks[1]).toEqual([2]);
      expect(c.picks[2]).toEqual([1]);
      expect(c.picks[3]!.length).toBeGreaterThan(0);
      expect(c.picks[4]).toEqual([]);
      expect(['#aa0000', '#00aa00']).toContain(c.colors[0]);
    }
  });
  it('造型碼：來回一樣；別人的、壞的不收；沒有給選的顏色換回本來的', () => {
    const r = pickerRules([
      part({ names: Array.from({ length: 50 }, (_, i) => `${i}`), colors: ['#aa0000'] }),
      part({ multi: true, free: true }),
      part({ need: true, start: [1] }),
    ]);
    const c = { picks: [[47], [2, 0], [1]], colors: ['#aa0000', '#123456', ''] };
    const code = r.encode(c);
    expect(code).toBe('P1_1b~aa0000_2.0~123456_1');
    expect(r.decode(code)).toEqual(c);
    expect(r.decode(` #${code}\n`)).toEqual(c);
    for (const bad of ['', 'P1_', 'P2_1_1_1', 'P1_1_1', 'P1_!_1_1', 'P1_1~12_1_1'])
      expect(r.decode(bad), bad).toBeNull();
    expect(r.decode('P1_zz~00ff00_9_')).toEqual({ picks: [[], [], [1]], colors: ['', '', ''] });
  });
  it('範例的規則：每個部位的造型碼來回一樣', () => {
    const r = pickerRules(playParts(initialDoc(), () => null));
    for (let i = 0; i < 50; i++) {
      const c = r.roll(r.start(), [], Math.random);
      expect(r.decode(r.encode(c))).toEqual(c);
    }
  });
  it('放進網頁的兩個函式沒有用到外面的東西', () => {
    const rules = new Function(`return (${pickerRules.toString()})`)() as typeof pickerRules;
    const r = rules([part({ start: [1] })]);
    expect(r.encode(r.start())).toBe('P1_1');
    const tint = new Function(`return (${tintPixels.toString()})`)() as typeof tintPixels;
    const px = new Uint8ClampedArray([200, 80, 60, 255]);
    tint(px, '#3060c0');
    expect(px[2]).toBeGreaterThan(px[0]!);
  });
});

describe('換色', () => {
  const dye = (px: number[][], hex: string) => {
    const data = new Uint8ClampedArray(px.flat());
    tintPixels(data, hex);
    return px.map((_, i) => [...data.subarray(i * 4, i * 4 + 4)]);
  };
  it('黑線還是黑的、白的亮部還是白的、主要的顏色換成選的、透明不動', () => {
    const [line, base, shine, none] = dye(
      [[0, 0, 0, 255], ...[[214, 90, 60, 255]], [255, 255, 255, 255], [9, 9, 9, 0]],
      '#3366cc',
    );
    expect(line).toEqual([0, 0, 0, 255]);
    expect(shine).toEqual([255, 255, 255, 255]);
    expect(none).toEqual([9, 9, 9, 0]);
    for (const [i, v] of [0x33, 0x66, 0xcc].entries())
      expect(Math.abs(base![i]! - v)).toBeLessThan(12);
  });
  it('只有灰階的圖也換得了；陰影比底色暗', () => {
    const [shade, flat] = dye(
      [[120, 120, 120, 255], ...Array.from({ length: 9 }, () => [200, 200, 200, 255])],
      '#c04060',
    );
    expect(flat![0]).toBeGreaterThan(flat![1]!);
    expect(shade![0]).toBeLessThan(flat![0]!);
  });
});

/* ---------- PSD 的圖層 ---------- */
const group = (name: string, o: Partial<PsdGroupInfo> = {}): PsdGroupInfo => ({
  name,
  hidden: false,
  opacity: 1,
  blendMode: 'pass through',
  ...o,
});
const layers = (
  list: [groups: PsdGroupInfo[], name: string, o?: Partial<LayerHead>][],
): LayerHead[] =>
  list.map(([groups, name, o], index) => ({
    index,
    name,
    path: groups.map((g) => g.name),
    groups,
    hidden: false,
    visible: true,
    left: 0,
    top: 0,
    width: 10,
    height: 10,
    opacity: 1,
    blendMode: 'normal',
    clipping: false,
    ...o,
  }));
const outline = (list: ReturnType<typeof planPsd>) =>
  list.map((p) => `${p.fixed ? '*' : ''}${p.name}:${p.items.map((i) => i.name).join(',')}`);

describe('PSD 分成部位與零件', () => {
  it('群組＝部位、圖層＝零件、小群組＝疊好幾層的零件；沒放進群組的一直都在', () => {
    const [body, hair] = [group('01_身體'), group('瀏海')];
    const curly = group('捲髮', { hidden: true });
    const plan = planPsd(
      layers([
        [[], '紙'],
        [[], '影子'],
        [[], '草稿', { hidden: true }],
        [[body], '圓臉'],
        [[body], '尖臉', { hidden: true }],
        [[hair], '1 齊瀏海'],
        [[hair, curly], '底色'],
        [[hair, curly], '線稿'],
        [[hair, curly], '參考', { hidden: true }],
        [[], '簽名'],
      ]),
    );
    expect(outline(plan)).toEqual(['*紙:紙', '身體:圓臉,尖臉', '瀏海:齊瀏海,捲髮', '*簽名:簽名']);
    expect(plan[0]!.items[0]!.layers.map((l) => l.index)).toEqual([0, 1]);
    expect(plan[1]!.items.map((i) => i.shown)).toEqual([true, false]);
    expect(plan[2]!.items[1]).toMatchObject({ shown: false });
    expect(plan[2]!.items[1]!.layers.map((l) => l.index)).toEqual([6, 7]);
  });
  it('整個角色包在一個群組裡：打開那一層；只有一個部位時不會拆錯', () => {
    const all = group('角色');
    const [a, b] = [group('臉'), group('髮')];
    expect(
      outline(
        planPsd(
          layers([
            [[all, a], '圓'],
            [[all, a], '尖'],
            [[all, b], '長'],
            [[all, b], '短'],
          ]),
        ),
      ),
    ).toEqual(['臉:圓,尖', '髮:長,短']);
    const hat = group('帽子');
    expect(
      outline(
        planPsd(
          layers([
            [[hat, group('草帽')], '草帽'],
            [[hat, group('王冠')], '王冠'],
          ]),
        ),
      ),
    ).toEqual(['帽子:草帽,王冠']);
    expect(planPsd([])).toEqual([]);
  });
  it('剪裁的圖層跟著下面那一層；群組的不透明度乘進去；只有寫「換色」的換色', () => {
    const eye = group('眼睛', { opacity: 0.5 });
    const round = group('圓眼');
    const plan = planPsd(
      layers([
        [[eye], '細眼'],
        [[eye], '細眼的光', { clipping: true, blendMode: 'screen' }],
        [[eye], '細眼的影', { clipping: true, blendMode: 'multiply', opacity: 0.5 }],
        [[eye, round], '眼白'],
        [[eye, round], '瞳 換色'],
        [[eye, round], '瞳的光', { clipping: true }],
      ]),
    );
    expect(outline(plan)).toEqual(['眼睛:細眼,圓眼']);
    const [slim, big] = plan[0]!.items;
    expect(slim!.layers.map((l) => [l.clip, l.blend, l.opacity, l.tint])).toEqual([
      [-1, 'source-over', 0.5, true],
      [0, 'screen', 0.5, true],
      [0, 'multiply', 0.25, true],
    ]);
    expect(big!.layers.map((l) => [l.clip, l.tint])).toEqual([
      [-1, false],
      [-1, true],
      [1, false],
    ]);
  });
  it('疊法、名字', () => {
    expect(['normal', 'multiply', 'linear dodge', 'soft light', '不認得'].map(blendOf)).toEqual([
      'source-over',
      'multiply',
      'lighter',
      'soft-light',
      'source-over',
    ]);
    expect([' 01_身體 ', '2.', '3 號', '12', '1_2號', ''].map((v) => plainName(v, '備用'))).toEqual(
      ['身體', '2.', '號', '12', '2號', '備用'],
    );
    expect(['臉', '眼睛', 'Mouth', '衣服', '眼鏡', '嘴部裝飾', '帽子'].map(needByName)).toEqual([
      true,
      true,
      true,
      true,
      false,
      false,
      false,
    ]);
    const names = ['帽子後', '後髮', '帽子前', '頭髮（後）', '頭髮', 'hat back', 'hat', '背後'];
    expect(names.map((_, n) => backOf(names, n))).toEqual([2, -1, -1, 4, -1, 6, -1, -1]);
  });
});

describe('一組圖檔', () => {
  const plan = (paths: string[]) =>
    planFiles(paths.map((path) => ({ path, file: path }))).map(
      (g) => `${g.part}:${g.items.map((i) => i.name).join(',')}`,
    );
  it('底線前面是部位；資料夾也是；部位照數字排', () => {
    expect(plan(['瀏海_10斜.png', '瀏海_2齊.png', '臉_圓.png'])).toEqual(['瀏海:齊,斜', '臉:圓']);
    expect(plan(['x/2_髮/長.png', 'x/1_臉/圓.png', 'x/10_帽/草帽.png'])).toEqual([
      '臉:圓',
      '髮:長',
      '帽:草帽',
    ]);
    expect(plan(['圓臉.png'])).toEqual(['零件:圓臉']);
  });
});

describe('放進新的檔案', () => {
  const got = (names: [string, string[]][]): Imported => ({
    width: 600,
    height: 800,
    notes: [],
    parts: names.map(([name, items]) =>
      newPart(name, {
        items: items.map((n) =>
          newItem(n, [newPiece({ image: { id: n, name: n, width: 1, height: 1 } })]),
        ),
      }),
    ),
  });
  it('換掉範例：選單從最上面的圖層排起，網頁的設定留著', () => {
    const d = { ...initialDoc(), title: '我的' };
    replaceParts(
      d,
      got([
        ['臉', ['圓']],
        ['髮', ['長', '短']],
      ]),
    );
    expect(d).toMatchObject({ title: '我的', width: 600, height: 800 });
    expect(menuOrder(d).map((id) => d.parts.find((p) => p.id === id)!.name)).toEqual(['髮', '臉']);
    expect(isSample(d)).toBe(false);
  });
  it('重新放改過的檔案：同名的部位與零件沿用設定', () => {
    const d = initialDoc();
    replaceParts(
      d,
      got([
        ['臉', ['圓', '尖']],
        ['耳', ['獸耳']],
        ['帽', ['草帽']],
      ]),
    );
    const [face, ear, hat] = d.parts;
    Object.assign(face!, { need: true, start: [face!.items[1]!.id], colors: ['#ffeedd'] });
    ear!.colorFrom = face!.id;
    hat!.items[0]!.hides = [ear!.id];
    hat!.items[0]!.pieces[0]!.tint = false;
    d.menu = [face!.id, hat!.id, ear!.id];
    replaceParts(
      d,
      got([
        ['臉', ['圓', '尖', '方']],
        ['新的', ['a']],
        ['耳', ['獸耳']],
        ['帽', ['草帽']],
      ]),
    );
    const by = Object.fromEntries(d.parts.map((p) => [p.name, p]));
    expect(by.臉).toMatchObject({ need: true, colors: ['#ffeedd'], start: [by.臉!.items[1]!.id] });
    expect(by.耳!.colorFrom).toBe(by.臉!.id);
    expect(by.帽!.items[0]!.hides).toEqual([by.耳!.id]);
    expect(by.帽!.items[0]!.pieces[0]!.tint).toBe(false);
    expect(d.menu.map((id) => d.parts.find((p) => p.id === id)!.name)).toEqual([
      '臉',
      '帽',
      '耳',
      '新的',
    ]);
  });
});

describe('網頁的設定', () => {
  it('部位的 id 換成順序；縮小時頭像的框跟著縮', () => {
    const d = initialDoc();
    const c = playConfig(
      d,
      playParts(d, () => null),
      { scale: 0.5 },
    );
    expect(c.parts).toHaveLength(d.parts.length);
    expect([c.width, c.height]).toEqual([d.width / 2, d.height / 2]);
    expect(c.avatar!.size).toBeCloseTo(avatarBox(d).size / 2);
    expect([...c.menu].sort((a, b) => a - b)).toEqual(d.parts.map((_, i) => i));
    const back = d.parts.findIndex((p) => p.follow);
    expect(d.parts[c.parts[back]!.follow]!.id).toBe(d.parts[back]!.follow);
    expect(c.parts[back]!.shown).toBe(false);
    expect(playConfig({ ...d, avatar: false }, []).avatar).toBeNull();
    expect(exportScale({ size: '800', width: 1000, height: 1600 })).toBe(0.5);
    expect(exportScale({ size: 'full', width: 4000, height: 4000 })).toBe(1);
    expect(exportScale({ size: '1600', width: 300, height: 400 })).toBe(1);
  });
});
