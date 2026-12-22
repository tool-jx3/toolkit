/**
 * 直播畫面包：場景的資料、網址、版面、風格（規格第 3 節）。
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { findGoogleFont } from '@/core/fonts';
import { ADDRESS_MAX, addressHash, readAddress } from '@/tools/stream-pack/scene/address';
import { type Areas, areasOf, type Box, CHAT_W } from '@/tools/stream-pack/scene/areas';
import {
  contrast,
  facesOf,
  fontSheetUrl,
  LOOKS,
  paintOf,
  readable,
} from '@/tools/stream-pack/scene/looks';
import { sceneCss } from '@/tools/stream-pack/scene/sheet';
import {
  cleanSpec,
  fontName,
  LIVE_DEFAULT,
  LOOK_IDS,
  MAX,
  oneLine,
  PLANS,
  RATIOS,
  SCENE_IDS,
  type SceneSpec,
  timeOfDay,
} from '@/tools/stream-pack/scene/spec';

const SCENE_DIR = path.resolve('src/tools/stream-pack/scene');

const FULL: SceneSpec = cleanSpec({
  scene: 'play',
  look: 'terminal',
  accent: '#FF8800',
  font: { family: 'Iansui', weight: 400, web: true },
  motion: false,
  name: '鹽霧旅社',
  scenario: '第七夜的守燈人',
  system: 'CoC 7 版',
  cast: [
    { role: 'KP', name: '阿燈', pc: '' },
    { role: 'PL', name: '栗子', pc: '沈月琴' },
  ],
  links: [{ kind: 'plurk', text: 'saltfog' }],
  title: '雜談',
  line: '一句話',
  showCast: false,
  count: { mode: 'clock', minutes: 5, at: '20:30', done: '開始' },
  live: { ...LIVE_DEFAULT, cams: 2, plan: 'side', ratio: 'square', left: true, chat: false },
  topics: [{ label: '現在', text: '第二幕' }],
  clock: { h12: true, seconds: false, date: true },
});

describe('畫面頁只載入 scene/ 的程式（D3）', () => {
  it('scene/ 的檔只 import 同一個資料夾的檔', () => {
    for (const file of readdirSync(SCENE_DIR)) {
      const code = readFileSync(path.join(SCENE_DIR, file), 'utf8');
      const from = [...code.matchAll(/(?:from|import)\s+'([^']+)'/g)].map((m) => m[1]);
      expect(
        from.filter((x) => !/^\.\/[\w-]+$/.test(x)),
        file,
      ).toEqual([]);
    }
  });

  it('給 OBS 的樣式不看系統的減少動態，只照「動態」開關（D16）', () => {
    for (const look of LOOK_IDS) {
      const css = sceneCss(cleanSpec({ look }));
      expect(css).not.toContain('prefers-reduced-motion');
      expect(css).toContain('.tks[data-motion="off"] *');
    }
  });

  it('樣式不用 OBS 30 以前的瀏覽器核心看不懂的寫法（D4）', () => {
    for (const file of ['sheet.ts', 'art.ts']) {
      const code = readFileSync(path.join(SCENE_DIR, file), 'utf8').replace(
        /\/\*[\s\S]*?\*\/|\/\/.*/g,
        '',
      );
      expect(code, file).not.toMatch(/color-mix|:has\(|backdrop-filter|@layer|oklch/);
    }
  });
});

describe('cleanSpec：不可信的輸入', () => {
  it('任何值都得到完整的資料', () => {
    for (const bad of [
      null,
      undefined,
      3,
      'x',
      [],
      { cast: 'x', live: 7, count: [], links: [null] },
    ]) {
      const s = cleanSpec(bad);
      expect(s.scene).toBe('opening');
      expect(s.cast).toEqual([]);
      expect(s.links).toEqual([]);
      expect(s.live).toEqual(LIVE_DEFAULT);
      expect(cleanSpec(s)).toEqual(s);
    }
  });

  it('長度、數量、允許的值、顏色與字型的格式', () => {
    const s = cleanSpec({
      scene: 'hack',
      look: 'constructor',
      accent: 'red;}body{display:none',
      font: { family: 'x";}*{color:red}', web: false },
      name: 'あ'.repeat(200),
      cast: Array.from({ length: 30 }, (_, i) => ({ role: 'BOSS', name: `n${i}` })),
      links: [
        { kind: 'evil', text: 'a' },
        { kind: 'x', text: '   ' },
      ],
      topics: Array.from({ length: 9 }, () => ({ label: '很長很長很長的標籤', text: 't' })),
      count: { mode: 'minutes', minutes: 1e9, at: '99:99' },
      live: { cams: -3, plan: 'diagonal', ratio: 'wide', left: 'yes' },
    });
    expect([s.scene, s.look, s.accent, s.font]).toEqual(['opening', LOOK_IDS[0], '', null]);
    expect(Array.from(s.name)).toHaveLength(MAX.name);
    expect(s.cast).toHaveLength(MAX.cast);
    expect(s.cast[0].role).toBe('PL');
    expect(s.links).toEqual([{ kind: 'web', text: 'a' }]);
    expect(s.topics).toHaveLength(MAX.topics);
    expect(Array.from(s.topics[0].label)).toHaveLength(MAX.topicLabel);
    expect(s.count).toMatchObject({ minutes: MAX.minutes, at: '20:00' });
    expect(s.live).toMatchObject({ cams: 0, plan: 'bottom', ratio: 'wide', left: false });
  });

  it('oneLine：控制字元、換行、改變文字方向的字元、落單的代理字元拿掉；不切斷表情符號', () => {
    expect(oneLine('a\u0000\nb\u202ec', 10)).toBe('a b c');
    expect(oneLine('x\ud83dy', 10)).toBe('xy');
    expect(oneLine('😀😀😀', 2)).toBe('😀😀');
    expect(oneLine(12, 5)).toBe('');
  });

  it('timeOfDay、fontName', () => {
    expect(['8:5', '０８：０５', ' 20:00 ', '24:00', '20', '20:60'].map(timeOfDay)).toEqual([
      '08:05',
      '08:05',
      '20:00',
      null,
      null,
      null,
    ]);
    expect(fontName('Noto Sans TC', true)).toBe('Noto Sans TC');
    expect(fontName('微軟正黑體', true)).toBe('');
    expect(fontName('微軟正黑體', false)).toBe('微軟正黑體');
    expect(fontName('a", serif', false)).toBe('');
  });
});

describe('網址（版本 1）', () => {
  it('五個場景都能來回', () => {
    for (const scene of SCENE_IDS) {
      const live = scene === 'play' || scene === 'talk';
      const spec = cleanSpec({ ...FULL, scene });
      const back = readAddress(addressHash(spec));
      if (!back.ok) throw new Error(back.reason);
      /* 整面的場景不寫鏡頭、話題、時鐘（網址短一點） */
      expect(back.spec).toEqual(
        live
          ? spec
          : {
              ...spec,
              live: LIVE_DEFAULT,
              topics: [],
              clock: { h12: false, seconds: false, date: false },
            },
      );
    }
  });

  it('格式：#1.<base64url>，只用網址安全的字；和預設相同的不寫', () => {
    const hash = addressHash(FULL);
    expect(hash).toMatch(/^#1\.[\w-]+$/);
    expect(addressHash(cleanSpec({})).length).toBeLessThan(60);
    /* 固定的一條：以後改程式也要讀得懂使用者已經貼進 OBS 的網址 */
    const old =
      '#1.eyJzIjoib3BlbmluZyIsImsiOiJhYnlzcyIsImEiOiJmZjg4MDAiLCJuIjoi6bm96Zyn5peF56S-IiwiYyI6W1siS1AiLCLpmL_nh4giXSxbIlBMIiwi5qCX5a2QIiwi5rKI5pyI55C0Il1dLCJ0Ijoi5Y2z5bCH6ZaL5aeLIiwiZCI6WyJtaW51dGVzIiwxNSwiMjA6MDAiLCLlsLHkvoYiXX0';
    const back = readAddress(old);
    expect(back.ok && back.spec).toMatchObject({
      scene: 'opening',
      look: 'abyss',
      accent: '#ff8800',
      name: '鹽霧旅社',
      cast: [
        { role: 'KP', name: '阿燈', pc: '' },
        { role: 'PL', name: '栗子', pc: '沈月琴' },
      ],
      title: '即將開始',
      count: { mode: 'minutes', minutes: 15, at: '20:00', done: '就來' },
      motion: true,
      showCast: true,
    });
  });

  it('讀不懂的網址', () => {
    expect(readAddress('')).toEqual({ ok: false, reason: 'empty' });
    expect(readAddress('#')).toEqual({ ok: false, reason: 'empty' });
    expect(readAddress('#2.abcd')).toEqual({ ok: false, reason: 'newer' });
    expect(readAddress('#0.abcd')).toEqual({ ok: false, reason: 'broken' });
    for (const bad of ['#1.', '#1.!!!', '#1.abc', '#s=xyz', `#1.${btoa('[1]')}`, `#1.${btoa('5')}`])
      expect(readAddress(bad), bad).toEqual({ ok: false, reason: 'broken' });
    expect(readAddress(`#1.${'a'.repeat(ADDRESS_MAX)}`)).toEqual({ ok: false, reason: 'broken' });
    /* 截掉一段的網址 */
    expect(readAddress(addressHash(FULL).slice(0, -7)).ok).toBe(false);
  });

  it('最長的內容也在上限以內', () => {
    const text = (n: number) => '驚'.repeat(n);
    const spec = cleanSpec({
      ...FULL,
      name: text(99),
      scenario: text(99),
      system: text(99),
      cast: Array.from({ length: 8 }, () => ({ role: '來賓', name: text(99), pc: text(99) })),
      links: Array.from({ length: 6 }, () => ({ kind: 'instagram', text: text(99) })),
      topics: Array.from({ length: 3 }, () => ({ label: text(99), text: text(99) })),
      line: text(99),
      title: text(99),
    });
    expect(addressHash(spec).length).toBeLessThan(ADDRESS_MAX * 0.5);
  });
});

describe('跑團中、雜談的版面', () => {
  const hits = (a: Box, b: Box) =>
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const parts = (r: Areas): [string, Box][] => [
    ...(r.head ? [['head', r.head] as [string, Box]] : []),
    ...r.topics.map((b, i) => [`topic${i}`, b] as [string, Box]),
    ...r.cams.map((b, i) => [`cam${i}`, { ...b, h: b.h + r.plateH }] as [string, Box]),
    ...(r.chat ? [['chat', r.chat] as [string, Box]] : []),
    ...(r.board ? [['board', r.board] as [string, Box]] : []),
  ];

  it('每一種組合：都在畫面裡、互不重疊、框的比例對', () => {
    let count = 0;
    for (const plan of PLANS)
      for (const ratio of RATIOS)
        for (let cams = 0; cams <= MAX.cams; cams++)
          for (const chat of [true, false])
            for (const left of [true, false])
              for (const topics of [0, 1, 3])
                for (const plateH of [0, 46, 70]) {
                  const r = areasOf({
                    live: { ...LIVE_DEFAULT, plan, ratio, cams, chat, left },
                    topics,
                    head: true,
                    plateH,
                  });
                  const label = `${plan} ${ratio} ${cams} chat=${chat} left=${left} t=${topics} p=${plateH}`;
                  const list = parts(r);
                  for (const [name, b] of list) {
                    expect(b.w > 60 && b.h > 40, `${label} ${name} ${JSON.stringify(b)}`).toBe(
                      true,
                    );
                    expect(
                      b.x >= 0 && b.y >= 0 && b.x + b.w <= 1920 && b.y + b.h <= 1080,
                      `${label} ${name}`,
                    ).toBe(true);
                  }
                  for (let i = 0; i < list.length; i++)
                    for (let j = i + 1; j < list.length; j++)
                      if (hits(list[i][1], list[j][1]))
                        throw new Error(`${label}：${list[i][0]} 和 ${list[j][0]} 重疊`);
                  const want = { wide: 16 / 9, classic: 4 / 3, square: 1 }[ratio];
                  for (const c of r.cams) expect(Math.abs(c.w / c.h / want - 1)).toBeLessThan(0.02);
                  expect(r.cams).toHaveLength(cams);
                  if (r.chat && r.chatInner) {
                    expect(r.chatInner.x).toBeGreaterThan(r.chat.x);
                    expect(r.chatInner.y + r.chatInner.h).toBeLessThan(r.chat.y + r.chat.h);
                  }
                  count++;
                }
    expect(count).toBe(4 * 3 * 7 * 2 * 2 * 3 * 3);
  });

  it('左右對調、大格的排法、鏡頭的外接範圍', () => {
    const live = { ...LIVE_DEFAULT, cams: 4 };
    const right = areasOf({ live, topics: 0, head: true, plateH: 46 });
    const left = areasOf({ live: { ...live, left: true }, topics: 0, head: true, plateH: 46 });
    expect(right.chat).toMatchObject({ x: 1880 - CHAT_W, w: CHAT_W });
    expect(left.chat).toMatchObject({ x: 40, w: CHAT_W });
    expect(right.camsAll).toEqual({
      x: right.cams[0].x,
      y: right.cams[0].y,
      w: right.cams[3].x + right.cams[3].w - right.cams[0].x,
      h: right.cams[0].h,
    });
    const grid = (cams: number) =>
      areasOf({ live: { ...live, plan: 'grid', cams }, topics: 0, head: true, plateH: 46 });
    expect(grid(2).cams[0].y).toBe(grid(2).cams[1].y);
    expect(grid(6).cams.filter((c) => c.y === grid(6).cams[0].y)).toHaveLength(3);
    expect(grid(3).board).toBeNull();
    /* 上面那一列、話題條都沒有時，盤面往上長 */
    expect(areasOf({ live, topics: 0, head: false, plateH: 46 }).board?.y).toBe(32);
  });
});

describe('風格', () => {
  it('每種風格：字對底 ≥ 4.5、色塊上的字 ≥ 4.5、Google 字型的字重都有', () => {
    for (const look of LOOK_IDS) {
      const p = paintOf({ look, accent: '' });
      const at = (a: string, b: string) => expect(contrast(a, b), `${look} ${a} ${b}`);
      at(p.ink, p.ground).toBeGreaterThanOrEqual(4.5);
      at(p.soft, p.ground).toBeGreaterThanOrEqual(4.5);
      at(p.mainInk, p.ground).toBeGreaterThanOrEqual(4.5);
      at(p.subInk, p.ground).toBeGreaterThanOrEqual(4.5);
      at(p.onMain, p.main).toBeGreaterThanOrEqual(4.5);
      at(p.onSub, p.sub).toBeGreaterThanOrEqual(4.5);
      const set = facesOf({ look, font: null });
      for (const f of [...set.title, ...set.body, set.digits])
        expect(findGoogleFont(f.family)?.weights, `${look} ${f.family}`).toContain(f.weight);
      /* 中文的字一定有中文字型 */
      for (const list of [set.title, set.body])
        expect(list.some((f) => findGoogleFont(f.family)?.scripts.includes('tc'))).toBe(true);
    }
  });

  it('沿用的五種照原作的顏色（MIT）', () => {
    const four = (id: keyof typeof LOOKS) => {
      const { main, sub, ground, ink } = LOOKS[id];
      return [main, sub, ground, ink];
    };
    expect(four('neon')).toEqual(['#a855f7', '#22d3ee', '#07060d', '#f5f3ff']);
    expect(four('sunset')).toEqual(['#fb7185', '#fbbf24', '#1a0b16', '#fff7ed']);
    expect(four('mono')).toEqual(['#fafafa', '#a3a3a3', '#0a0a0a', '#fafafa']);
    expect(four('retro')).toEqual(['#4ade80', '#f472b6', '#0b1020', '#e2f5e9']);
    expect(four('glass')).toEqual(['#60a5fa', '#c084fc', '#0f172a', '#f8fafc']);
  });

  it('自訂主色：當字用時調到看得清楚，色塊照原樣', () => {
    const p = paintOf({ look: 'neon', accent: '#0a0a30' });
    expect(p.main).toBe('#0a0a30');
    expect(contrast(p.mainInk, p.ground)).toBeGreaterThanOrEqual(4.5);
    expect(readable('#ffffff', '#000000')).toBe('#ffffff');
  });

  it('字型樣式表的網址：同一個字型的字重合在一起；電腦上的字型不載入', () => {
    expect(fontSheetUrl({ look: 'abyss', font: null })).toBe(
      'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Noto+Serif+TC:wght@600;700&display=swap',
    );
    /* 自己的字型在前面；風格的字型留著，補它沒有的字 */
    const mine = {
      look: 'abyss',
      font: { family: '微軟正黑體', weight: 700, web: false },
    } as const;
    expect(fontSheetUrl(mine)).toBe(fontSheetUrl({ look: 'abyss', font: null }));
    expect(facesOf(mine)).toMatchObject({ titleWeight: 700, bodyWeight: 700 });
    expect(facesOf(mine).title.map((f) => f.family)).toEqual([
      '微軟正黑體',
      'Cormorant Garamond',
      'Noto Serif TC',
    ]);
    expect(
      fontSheetUrl({ look: 'mono', font: { family: 'Iansui', weight: 400, web: true } }),
    ).toContain('family=Iansui:wght@400&family=Oswald');
  });
});
