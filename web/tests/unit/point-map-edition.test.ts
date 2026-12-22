/**
 * 地點關係圖：玩家版不漏東西（規格 F40～F44）。每一種 GM 才看得到的文字都放一個記號字，玩家版的資料與每一種輸出
 * （清單三種格式、列印的 HTML、畫在圖上的字、檔名）裡都不能出現；編號看不出少了幾個。
 */
import { describe, expect, it } from 'vitest';
import { planPage } from '../../src/tools/point-map/draw/plan';
import { editionOf, exitsOf, floorOf, headingOf } from '../../src/tools/point-map/edition';
import { pageFileNames } from '../../src/tools/point-map/exporting';
import {
  buildListing,
  listingForEditor,
  listingMarkdown,
  listingText,
  pageListHtml,
} from '../../src/tools/point-map/listing';
import {
  blankDoc,
  type Doc,
  newPage,
  newPlace,
  newRoute,
  type Page,
  placeNumbers,
} from '../../src/tools/point-map/model';
import { SAMPLES } from '../../src/tools/point-map/samples';

const measure = (t: string, size: number) => Array.from(t).length * size;

/** GM 才看得到的字全部帶「機密」 */
function leakyDoc(): Doc {
  const d = blankDoc('1F');
  d.title = '白鷺館';
  const box = (i: number) => ({ x: 40 + i * 260, y: 300 });
  const p1 = d.pages[0];
  p1.memo = '機密頁備註';
  p1.places = [
    newPlace({ id: 'a', name: '玄關', ...box(0), memo: '機密甲' }),
    newPlace({ id: 'h', name: '機密室', ...box(1), secret: true, text: '機密描述' }),
    newPlace({
      id: 'b',
      name: '大廳',
      ...box(2),
      tags: ['機密標籤'],
      people: [{ id: 'n', name: '機密人', stats: '機密數值' }],
    }),
    newPlace({ id: 'c', name: '餐廳', ...box(3) }),
  ];
  const mark = { size: 40, turn: 0, ink: 'ink' as const, secret: false };
  p1.marks = [
    { ...mark, id: 'm1', symbol: 'key', x: 1000, y: 100 },
    { ...mark, id: 'm2', symbol: 'skull', x: 1000, y: 200, secret: true },
    /* 畫在未公開的地點裡 */
    { ...mark, id: 'm3', symbol: 'web', x: 390, y: 350 },
  ];
  const doodle = { width: 4, ink: 'ink' as const, secret: false };
  p1.doodles = [
    { ...doodle, id: 's1', pts: [20, 700, 80, 760] },
    { ...doodle, id: 's2', pts: [20, 800, 80, 860], secret: true },
    { ...doodle, id: 's3', pts: [320, 330, 360, 350, 420, 380] },
  ];
  p1.backdrop = {
    image: { id: 'img', name: '機密圖', width: 100, height: 100 },
    x: 0,
    y: 0,
    scale: 1,
    opacity: 1,
    secret: true,
  };
  const p2: Page = newPage('2F', {
    places: [
      newPlace({ id: 'e', name: '長廊' }),
      newPlace({ id: 'f', name: '機密閣樓', secret: true }),
    ],
  });
  const p3: Page = newPage('機密地下室', {
    secret: true,
    text: '機密說明',
    places: [newPlace({ id: 'g', name: '機密酒窖' })],
  });
  /* 頁本身沒有設未公開，但地點一個都沒公開 */
  const p4: Page = newPage('機密塔', {
    places: [newPlace({ id: 'i', name: '機密頂樓', secret: true })],
  });
  const p5: Page = newPage('庭院', { places: [newPlace({ id: 'j', name: '噴水池' })] });
  d.pages.push(p2, p3, p4, p5);
  d.routes = [
    newRoute('a', 'b', { id: 'r1', label: '往前', memo: '機密路備註' }),
    newRoute('a', 'h', { id: 'r2', label: '機密路一' }),
    newRoute('b', 'c', { id: 'r3', kind: 'secret', label: '機密路二' }),
    newRoute('b', 'e', { id: 'r4', kind: 'stairs' }),
    newRoute('e', 'f', { id: 'r5', label: '機密路三' }),
    newRoute('c', 'g', { id: 'r6', label: '機密路四' }),
    newRoute('c', 'j', { id: 'r7', kind: 'door', secret: true, label: '機密路五' }),
  ];
  return d;
}

/** 這一版所有會給人看到的字 */
function everything(d: Doc, audience: 'gm' | 'player'): string {
  const ed = editionOf(d, audience);
  const l = buildListing(ed);
  const drawn = ed.pages.flatMap((page) => {
    const plan = planPage(ed, page, measure);
    return [
      ...plan.places.flatMap((p) => [
        ...p.lines,
        p.no,
        ...p.chips.map((c) => c.text),
        p.hidden ? '未公開' : '',
      ]),
      ...plan.labels.map((x) => x.text),
      ...plan.badges.map((x) => x.text),
      ...plan.title.map((x) => x.text),
    ];
  });
  return [
    JSON.stringify({ ...ed, no: [...ed.no], playerNo: [...ed.playerNo] }),
    listingText(l),
    listingMarkdown(l),
    listingForEditor(l),
    ...l.pages.map((p) => `${p.name}${p.text}${p.memo}${pageListHtml(p)}`),
    ...pageFileNames(ed),
    ...drawn,
  ].join('\n');
}

describe('玩家版', () => {
  it('GM 版有的機密，玩家版的資料與每一種輸出都沒有', () => {
    const d = leakyDoc();
    const gm = everything(d, 'gm');
    for (const word of [
      '機密甲',
      '機密室',
      '機密標籤',
      '機密人',
      '機密數值',
      '機密路備註',
      '機密路二',
      '機密塔',
      '機密圖',
    ])
      expect(gm, word).toContain(word);
    const player = everything(d, 'player');
    expect(player).not.toContain('機密');
    expect(player).not.toContain('未公開');
    expect(player).toContain('大廳');
    expect(player).toContain('往前');
  });

  it('編號重新從 1 連續數，GM 版的清單寫出玩家版是幾號', () => {
    const d = leakyDoc();
    const pub = editionOf(d, 'player');
    expect([...pub.no.values()]).toEqual([1, 2, 3, 4, 5]);
    expect(pub.pages.map((p) => p.name)).toEqual(['1F', '2F', '庭院']);
    const gm = editionOf(d, 'gm');
    expect(gm.no.get('b')).toBe(3);
    expect(gm.playerNo.get('b')).toBe(2);
    const text = listingText(buildListing(gm));
    expect(text).toContain('3 大廳（玩家版 2）');
    expect(text).toContain('1 玄關\n');
    expect(text).toContain('2 機密室（未公開）');
  });

  it('不顯示編號：圖與清單都沒有數字，GM 版也不寫玩家版幾號', () => {
    const d = leakyDoc();
    d.playerNo = 'none';
    const ed = editionOf(d, 'player');
    const text = listingText(buildListing(ed));
    expect(text).toContain('\n大廳\n');
    expect(text).toContain('→ 玄關（往前）');
    expect(text).not.toMatch(/\d (玄關|大廳|餐廳)/);
    expect(planPage(ed, ed.pages[0], measure).places.every((p) => p.no === '')).toBe(true);
    expect(listingText(buildListing(editionOf(d, 'gm')))).not.toContain('玩家版');
  });

  it('符號與塗鴉：設成未公開的、畫在未公開的地點裡的都拿掉', () => {
    const [page] = editionOf(leakyDoc(), 'player').pages;
    expect(page.marks.map((m) => m.id)).toEqual(['m1']);
    expect(page.doodles.map((s) => s.id)).toEqual(['s1']);
    expect(page.backdrop).toBeNull();
  });

  it('祕道預設未公開；自己公開之後玩家版就有', () => {
    const d = leakyDoc();
    expect(d.routes[2].secret).toBe(true);
    d.routes[2].secret = false;
    expect(editionOf(d, 'player').routes.map((r) => r.id)).toEqual(['r1', 'r3', 'r4']);
  });

  it('繞路只看這一版有的地點：玩家版的路線不會繞著看不到的東西走', () => {
    const d = blankDoc('1F');
    d.pages[0].places = [
      newPlace({ id: 'a', x: 40, y: 300 }),
      newPlace({ id: 'h', x: 400, y: 280, h: 160, secret: true }),
      newPlace({ id: 'b', x: 800, y: 300 }),
    ];
    d.routes = [newRoute('a', 'b', { id: 'r' })];
    const bends = (who: 'gm' | 'player') => {
      const ed = editionOf(d, who);
      return planPage(ed, ed.pages[0], measure).lines.get('r')?.pts.length;
    };
    expect(bends('gm')).toBeGreaterThan(2);
    expect(bends('player')).toBe(2);
  });

  it('裁切範圍只看這一版有的東西', () => {
    const d = blankDoc('1F');
    d.look.heading = false;
    d.pages[0].places = [
      newPlace({ id: 'a', x: 40, y: 40 }),
      newPlace({ id: 'h', x: 1100, y: 700, secret: true }),
    ];
    const ed = editionOf(d, 'player');
    const box = planPage(ed, ed.pages[0], measure).box;
    expect(box && box.x + box.w).toBeLessThan(260);
  });

  it('原本的文件不會被改到', () => {
    const d = leakyDoc();
    const before = JSON.stringify(d);
    everything(d, 'player');
    everything(d, 'gm');
    expect(JSON.stringify(d)).toBe(before);
  });

  it('兩個範例的玩家版也沒有 GM 備註、出沒、未公開的地點', () => {
    for (const s of SAMPLES) {
      const d = s.doc();
      const secrets = [
        ...d.pages.flatMap((p) => [
          p.memo,
          ...p.places.flatMap((q) => [
            q.memo,
            ...q.people.flatMap((n) => [n.name, n.stats]),
            ...(q.secret ? [q.name] : []),
          ]),
        ]),
        ...d.routes.map((r) => r.memo),
      ].filter(Boolean);
      expect(secrets.length).toBeGreaterThan(5);
      const text = everything(d, 'player');
      for (const w of secrets) expect(text, `${s.id}：${w}`).not.toContain(w);
    }
  });
});

describe('樓層與跨頁的方向', () => {
  it.each([
    ['1F', 1],
    ['2 樓', 2],
    ['十二樓', 12],
    ['二十樓', 20],
    ['３Ｆ', 3],
    ['B1', -1],
    ['B2F', -2],
    ['地下二樓', -2],
    ['地下室', -1],
    ['閣樓', 99],
    ['港口區', null],
    ['CLUB3', null],
    ['', null],
  ])('%s → %s', (name, floor) => {
    expect(floorOf(name)).toBe(floor);
  });

  it('自動：照樓層往上往下，看不出來時去別區；自己選的優先；另一端看過來相反', () => {
    const page = (name: string) => newPage(name);
    const r = newRoute('a', 'b');
    expect(headingOf(r, 'a', page('1F'), page('2F'))).toBe('up');
    expect(headingOf(r, 'b', page('1F'), page('2F'))).toBe('down');
    expect(headingOf(r, 'a', page('1F'), page('地下室'))).toBe('down');
    expect(headingOf(r, 'a', page('市區'), page('港口'))).toBe('side');
    const down = { ...r, heading: 'down' as const };
    expect(headingOf(down, 'a', page('市區'), page('下水道'))).toBe('down');
    expect(headingOf(down, 'b', page('市區'), page('下水道'))).toBe('up');
  });

  it('單向：兩邊看過去一出一進；照對面的編號排', () => {
    const d = blankDoc('1F');
    d.pages[0].places = ['a', 'b', 'c'].map((id) => newPlace({ id }));
    d.routes = [newRoute('c', 'a', { way: 'back' }), newRoute('a', 'b', { way: 'go' })];
    const e = exitsOf(editionOf(d, 'gm'));
    expect(e.get('a')?.map((x) => [x.to.id, x.out, x.back])).toEqual([
      ['b', true, false],
      ['c', true, false],
    ]);
    expect(e.get('c')?.map((x) => [x.to.id, x.out, x.back])).toEqual([['a', false, true]]);
    expect(placeNumbers(d.pages).get('c')).toBe(3);
  });
});
