// @vitest-environment jsdom
/**
 * 雙時代地圖謎題第三批：紙質與老化、跨時代的記號（位置與檢算的提醒）、UV（斷行、玩家 HTML 的切換）、
 * CCFOLIA 每人一個房間的資料、從平面圖帶來的房間擺牌、FILE 代碼的相容（D44）、讀回時的整理。
 * 規格 F110～F117、3.16～3.20。
 */
import { describe, expect, it } from 'vitest';
import type { HandoffRooms } from '../../src/core/handoff';
import { crowdedMarks, MARK_BASE, markSpots } from '../../src/tools/era-map-puzzle/crossMarks';
import { agingOf, finishAged } from '../../src/tools/era-map-puzzle/finish';
import { placeFromPlan, planRooms } from '../../src/tools/era-map-puzzle/fromPlan';
import { cardCenter, cardSize, imageFrame } from '../../src/tools/era-map-puzzle/geometry';
import {
  blankFinish,
  type Doc,
  LIMITS,
  MAP_BOX,
  normalizeDoc,
  PLACE_INDEXES,
  type Side,
} from '../../src/tools/era-map-puzzle/model';
import { mountPlayer } from '../../src/tools/era-map-puzzle/playerEngine';
import { buildPlayerHtml } from '../../src/tools/era-map-puzzle/playerHtml';
import { arrangeForImages, checkPuzzle, fileCodeOf } from '../../src/tools/era-map-puzzle/puzzle';
import { playReveal } from '../../src/tools/era-map-puzzle/reveal';
import { ROOM_FIELD, roomDataOf, roomNotes } from '../../src/tools/era-map-puzzle/room';
import { firstSample, SAMPLES } from '../../src/tools/era-map-puzzle/samples';
import { S } from '../../src/tools/era-map-puzzle/strings';
import { wrapText } from '../../src/tools/era-map-puzzle/wrap';

const clean = <T>(fn: T): T => new Function(`return (${String(fn)})`)() as T;
const player = clean(mountPlayer);
const reveal = clean(playReveal);
const FAKE_PNG = 'data:image/png;base64,AAAA';

/** 每個字 10 px（英數字 6 px）的假 ctx */
const fakeCtx = {
  measureText: (s: string) => ({
    width: Array.from(s).reduce((w, ch) => w + (/[\x20-\x7e]/.test(ch) ? 6 : 10), 0),
  }),
} as unknown as CanvasRenderingContext2D;

describe('讀回與預設值（D24、D43）', () => {
  it('第一、二批的存檔：紙質原色、沒有老化、沒有記號、沒有 UV；範圍外的值夾住、不認得的種類換成沒有', () => {
    const base = firstSample();
    const old = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
    delete old.marks;
    delete old.uv;
    delete (old.paper as Record<string, unknown>).finish;
    const d = normalizeDoc(old, base);
    expect(d.paper.finish.map((f) => [f.texture, f.sun, f.stain, f.fold])).toEqual([
      ['none', 0, 0, 'none'],
      ['none', 0, 0, 'none'],
    ]);
    expect(d.marks.from).toBe(1);
    expect(d.marks.list.every((m) => m.kind === 'none' && m.text === '')).toBe(true);
    expect(d.uv).toEqual(['', '']);
    const bad = normalizeDoc(
      {
        ...base,
        paper: {
          ...base.paper,
          finish: [
            { texture: 'velvet', sun: 250, stain: -4, fold: 'zigzag', seed: 0 },
            { texture: 'washi', sun: 33.4, stain: 66.6, fold: 'curl', seed: 77 },
          ],
        },
        marks: {
          from: 0,
          list: [
            { kind: 'note', text: '第一行\n第二行很長很長很長' },
            { kind: 'laser', text: 'x' },
          ],
        },
        uv: ['字'.repeat(200), 5],
      },
      base,
    );
    expect(bad.paper.finish[0]).toEqual({
      texture: 'none',
      sun: 100,
      stain: 0,
      fold: 'none',
      seed: 1,
    });
    expect(bad.paper.finish[1]).toMatchObject({
      texture: 'washi',
      sun: 33,
      stain: 67,
      fold: 'curl',
    });
    expect(bad.marks.from).toBe(0);
    expect(bad.marks.list[0]).toEqual({ kind: 'note', text: '第一行 第二行很長很' });
    expect(Array.from(bad.marks.list[0].text)).toHaveLength(LIMITS.note);
    expect(bad.marks.list[1].kind).toBe('none');
    expect(bad.marks.list).toHaveLength(6);
    expect(Array.from(bad.uv[0])).toHaveLength(LIMITS.uv);
    expect(bad.uv[1]).toBe('');
  });

  it('老化的換算：日曬＝焦邊、污漬＝污漬斑點、捲過＝捲曲的陰影；不挖洞、不剝落', () => {
    expect(finishAged(blankFinish(3))).toBe(false);
    expect(agingOf({ texture: 'none', sun: 40, stain: 10, fold: 'curl', seed: 9 })).toEqual({
      burn: 40,
      stains: 10,
      edges: 0,
      wear: 0,
      curl: 70,
      fold: 'none',
      seed: 9,
    });
    expect(agingOf({ texture: 'none', sun: 0, stain: 0, fold: 'cross', seed: 9 }).fold).toBe(
      'cross',
    );
  });
});

describe('FILE 代碼（D44）', () => {
  it('第一～三個範例的代碼和第二批相同；第三批的欄位沒用到時不影響代碼', () => {
    expect(SAMPLES.slice(0, 3).map((s) => fileCodeOf(s.make()))).toEqual([
      'DK3D3',
      'EWWMH',
      'CT74M',
    ]);
    const d = firstSample();
    const code = fileCodeOf(d);
    d.paper.finish[1].seed = 4242;
    d.marks.from = 0;
    d.marks.list[2].text = '沒有用到';
    d.uv[0] = '   ';
    expect(fileCodeOf(d)).toBe(code);
  });

  it('用到紙質、老化、記號或 UV 任何一項時代碼就換', () => {
    const code = fileCodeOf(firstSample());
    const edits: ((d: Doc) => void)[] = [
      (d) => {
        d.paper.finish[0].texture = 'grid';
      },
      (d) => {
        d.paper.finish[1].stain = 1;
      },
      (d) => {
        d.paper.finish[1].fold = 'half';
      },
      (d) => {
        d.marks.list[0].kind = 'ink';
      },
      (d) => {
        d.uv[1] = '看得到嗎';
      },
    ];
    const codes = edits.map((fn) => {
      const d = firstSample();
      fn(d);
      return fileCodeOf(d);
    });
    for (const c of codes) expect(c).not.toBe(code);
    expect(new Set(codes).size).toBe(codes.length);
  });
});

describe('跨時代的記號的位置（F114、3.17、D47）', () => {
  const withMarks = (d: Doc) => {
    for (const i of PLACE_INDEXES)
      d.marks.list[i].kind = (['ink', 'tape', 'burn', 'note', 'circle', 'rain'] as const)[i];
    return d;
  };
  const overlap = (a: { x: number; y: number; w: number; h: number }, b: typeof a) =>
    Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;

  it('範例的擺法：6 個都放得下，不蓋到牌、彼此不重疊、在地圖範圍裡；兩邊同一個位置、記號那一邊 source', () => {
    for (const make of SAMPLES.map((s) => s.make)) {
      const d = withMarks(make());
      const [cw, ch] = cardSize(d);
      for (const s of [0, 1] as Side[]) {
        const spots = markSpots(d, s);
        expect(spots).toHaveLength(6);
        expect(crowdedMarks(d, s)).toEqual([]);
        for (const m of spots) {
          expect(m.fits).toBe(true);
          expect(m.source).toBe(s === d.marks.from);
          expect(m.x - m.w / 2).toBeGreaterThanOrEqual(MAP_BOX.x);
          expect(m.x + m.w / 2).toBeLessThanOrEqual(MAP_BOX.x + MAP_BOX.w);
          expect(m.y - m.h / 2).toBeGreaterThanOrEqual(MAP_BOX.y);
          expect(m.y + m.h / 2).toBeLessThanOrEqual(MAP_BOX.y + MAP_BOX.h);
          for (const i of PLACE_INDEXES) {
            const [x, y] = cardCenter(d, s, i);
            expect(overlap(m, { x, y, w: cw, h: ch })).toBe(false);
          }
          for (const o of spots) if (o !== m) expect(overlap(m, o)).toBe(false);
          /* 大小是 1、0.82、0.65 倍之一 */
          const k = (m.w / MARK_BASE.w) * (100 / d.pins.size);
          expect([1, 0.82, 0.65].some((v) => Math.abs(v - k) < 1e-9)).toBe(true);
        }
      }
    }
  });

  it('擠不下時放在第一個位置（夾在範圍裡）並列進檢算的提醒；沒有記號時不提醒', () => {
    const d = firstSample();
    /* 6 張大牌排成 2 欄 × 3 列塞滿地圖：上下都沒有空間 */
    d.pins.size = 110;
    d.pins.a = PLACE_INDEXES.map((i) => [
      i % 2 ? 0.75 : 0.25,
      [0.17, 0.5, 0.83][Math.floor(i / 2)],
    ]);
    d.pins.homes = [
      d.pins.a.map((p) => [...p] as [number, number]),
      d.pins.a.map((p) => [...p] as [number, number]),
    ];
    expect(checkPuzzle(d).issues.some((x) => x.code === 'crowdedMark')).toBe(false);
    d.marks.list[2].kind = 'rain';
    const spots = markSpots(d, 0);
    expect(spots[0].fits).toBe(false);
    expect(crowdedMarks(d, 0)).toEqual([2]);
    const issue = checkPuzzle(d).issues.find((x) => x.code === 'crowdedMark');
    expect(issue?.level).toBe('warning');
    expect(issue?.message).toBe(S.check.crowdedMark('A', '3'));
    expect(issue?.target).toEqual({ kind: 'field', id: 'emp-mark-2' });
  });

  it('自己的圖：放在圖片的範圍裡（不放到圖外的空白）', () => {
    const d = withMarks(firstSample());
    d.map.images = [
      { id: 'a', name: 'tall', width: 600, height: 1000 },
      { id: 'a', name: 'tall', width: 600, height: 1000 },
    ];
    const f = imageFrame({ width: 600, height: 1000 });
    for (const m of markSpots(d, 0))
      if (m.fits) {
        expect(m.x - m.w / 2).toBeGreaterThanOrEqual(f.x);
        expect(m.x + m.w / 2).toBeLessThanOrEqual(f.x + f.w);
      }
  });
});

describe('檢算：公開的文字裡有答案（F115）', () => {
  it('UV 訊息、便利貼的字也算玩家看得到的地方', () => {
    const d = firstSample();
    d.uv[1] = '密碼是 2-7-1-9';
    expect(checkPuzzle(d).issues.find((x) => x.code === 'answerShown')?.message).toBe(
      S.check.answerShown('2719', S.check.shownUv('B')),
    );
    const e = firstSample();
    e.marks.list[3] = { kind: 'note', text: '2719' };
    expect(checkPuzzle(e).issues.find((x) => x.code === 'answerShown')?.message).toBe(
      S.check.answerShown('2719', S.check.shownNote(4)),
    );
    e.marks.list[3].kind = 'ink';
    expect(checkPuzzle(e).issues.some((x) => x.code === 'answerShown')).toBe(false);
  });
});

describe('斷行（UV 訊息、便利貼、房間的說明板）', () => {
  it('中文逐字、英數字整段不拆、標點不放在行首行尾、照換行', () => {
    expect(wrapText(fakeCtx, '一起湊出 4 位數的號碼。', 70)).toEqual([
      '一起湊出 4 位',
      '數的號碼。',
    ]);
    expect(wrapText(fakeCtx, '共 12345 位', 40)).toEqual(['共', '12345', '位']);
    expect(wrapText(fakeCtx, '在「劇本文字」裡。', 60)).toEqual(['在「劇本文', '字」裡。']);
    expect(wrapText(fakeCtx, 'The clock stopped', 60)).toEqual(['The clock', 'stopped']);
    expect(wrapText(fakeCtx, '第一行\n第二行', 200)).toEqual(['第一行', '第二行']);
    expect(wrapText(fakeCtx, 'abcdefghijklmnop', 30)).toEqual(['abcde', 'fghij', 'klmno', 'p']);
    for (const line of wrapText(fakeCtx, '老闆把備用鑰匙藏在暗房的紅燈後面。', 70)) {
      expect(line.startsWith('。')).toBe(false);
      expect(fakeCtx.measureText(line).width).toBeLessThanOrEqual(80);
    }
  });
});

describe('玩家的 HTML 的 UV 燈（F115）', () => {
  it('有隱形訊息時多一張 UV 版與「UV 燈」按鈕；切換時下面那一列寫出訊息；沒有時沒有按鈕', () => {
    const d = SAMPLES[3].make();
    const html = buildPlayerHtml({
      doc: d,
      side: 1,
      code: 'ABCDE',
      sheetSrc: FAKE_PNG,
      uvSrc: 'data:image/png;base64,BBBB',
      sealed: null,
    });
    expect(html).toContain('data-ep="uvbtn"');
    expect(html).toContain('data-ep="uvimg"');
    expect(html).toContain('prefers-reduced-motion:reduce');
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    const root = parsed.querySelector('.ep') as HTMLElement;
    document.body.innerHTML = '';
    document.body.appendChild(document.importNode(root, true));
    const script = (parsed.querySelector('script')?.textContent ?? '').trim();
    const m = script.match(/mount\(root, (\{[\s\S]*\}), reveal\);\n\}\)\(\);$/);
    if (!m) throw new Error('找不到設定');
    const live = document.body.firstElementChild as HTMLElement;
    player(live, JSON.parse(m[1]), reveal);
    const btn = live.querySelector('[data-ep="uvbtn"]') as HTMLButtonElement;
    const read = live.querySelector('[data-ep="read"]') as HTMLElement;
    btn.click();
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(live.classList.contains('is-uv')).toBe(true);
    expect(read.textContent).toBe(S.player.uvRead(d.uv[1]));
    btn.click();
    expect(live.classList.contains('is-uv')).toBe(false);
    expect(read.textContent).toBe(S.player.readIdle);
    const plain = buildPlayerHtml({
      doc: d,
      side: 1,
      code: 'ABCDE',
      sheetSrc: FAKE_PNG,
      sealed: null,
    });
    expect(plain).not.toContain('data-ep="uvbtn"');
    expect(plain).not.toContain(d.uv[1]);
    /* 對方的 UV 訊息不放進自己的 HTML */
    const mineA = buildPlayerHtml({
      doc: d,
      side: 0,
      code: 'ABCDE',
      sheetSrc: FAKE_PNG,
      uvSrc: 'data:image/png;base64,BBBB',
      sealed: null,
    });
    expect(mineA).toContain(d.uv[0]);
    expect(mineA).not.toContain(d.uv[1]);
  });
});

describe('CCFOLIA 每人一個房間（F116、3.19）', () => {
  it('盤面 60 × 46 格、拉伸；場景「地圖」（＋「UV 燈」）；劇本文字 4 則；沒有螢幕面板、棋子', () => {
    const d = SAMPLES[3].make();
    const data = roomDataOf(d, 0, { map: 'm.png', uv: 'u.png' });
    const e = data.entities;
    expect(ROOM_FIELD).toEqual({ width: 60, height: 46 });
    expect(e.room).toMatchObject({
      foregroundUrl: 'm.png',
      backgroundUrl: 'm.png',
      fieldObjectFit: 'fill',
      fieldWidth: 60,
      fieldHeight: 46,
    });
    const scenes = Object.entries(e.scenes).sort((a, b) => a[1].order - b[1].order);
    expect(scenes.map(([, s]) => [s.name, s.foregroundUrl, s.fieldObjectFit])).toEqual([
      ['地圖', 'm.png', 'fill'],
      ['UV 燈', 'u.png', 'fill'],
    ]);
    expect(e.room.sceneId).toBe(scenes[0][0]);
    expect(Object.values(e.notes).map((n) => [n.name, n.order])).toEqual([
      ['開場', 1],
      ['怎麼玩', 2],
      ['卡住的話 1', 3],
      ['卡住的話 2', 4],
    ]);
    expect(Object.keys(e.items)).toHaveLength(0);
    expect(Object.keys(e.characters)).toHaveLength(0);
    /* 沒有 UV 訊息：只有「地圖」 */
    const f = firstSample();
    expect(Object.keys(roomDataOf(f, 1, { map: 'm.png', uv: null }).entities.scenes)).toHaveLength(
      1,
    );
  });

  it('只有那一位的資料：沒有對方的房間名、答案、結局、GM 備忘、UV 訊息的文字', () => {
    for (const make of SAMPLES.map((s) => s.make)) {
      const d = make();
      d.uv = ['A 的祕密訊息', 'B 的祕密訊息'];
      for (const side of [0, 1] as Side[]) {
        /* 開場（導入）是兩人共用的文字，另外看 */
        const data = roomDataOf(d, side, { map: 'm.png', uv: 'u.png' });
        for (const [id, n] of Object.entries(data.entities.notes))
          if (n.name === '開場') delete data.entities.notes[id];
        const text = JSON.stringify(data);
        for (const name of d.rooms[1 - side])
          if (!d.rooms[side].includes(name)) expect(text).not.toContain(name);
        expect(text).not.toContain(`"${d.answer}"`);
        for (const end of [d.story.ending, ...d.story.endings])
          if (end.trim()) expect(text).not.toContain(end.trim().slice(0, 12));
        if (d.story.notes.trim()) expect(text).not.toContain(d.story.notes.slice(0, 12));
        expect(text).not.toContain('祕密訊息');
      }
    }
  });

  it('沒有導入時開場用一段說明', () => {
    const d = firstSample();
    d.story.intro = '  ';
    expect(roomNotes(d, 0)[0].text).toBe(S.room.noIntro(d.title, d.eras[0]));
  });
});

describe('從平面圖帶來的房間擺牌（F117、3.20）', () => {
  const plan: HandoffRooms = {
    width: 1000,
    height: 600,
    list: [
      { name: '店之間', x: 0, y: 0, w: 300, h: 300 },
      { name: '帳場', x: 300, y: 0, w: 200, h: 300 },
      { name: '密室', x: 500, y: 0, w: 100, h: 100, gm: true },
      { name: '', x: 900, y: 0, w: 100, h: 100 },
      { name: '奧之間', x: 600, y: 0, w: 400, h: 300, cut: { c: 'ne', w: 200, h: 150 } },
      { name: '土間', x: 0, y: 300, w: 500, h: 300 },
      { name: '土藏', x: 500, y: 300, w: 250, h: 300 },
      { name: '這是一個超過十二個字的房間名字', x: 750, y: 300, w: 250, h: 300 },
      { name: '帳場', x: 0, y: 550, w: 40, h: 40 },
    ],
  };
  const f = imageFrame({ width: 1000, height: 600 });
  /** 整張地圖的 px → 平面圖的 px */
  const back = (x: number, y: number) => [(x - f.x) / (f.w / 1000), (y - f.y) / (f.h / 600)];

  it('候選：不要 GM 專用的；有名字的先（面積大的）、重複的名字排到後面只用位置、沒有名字的最後；L 形用大塊；名字截短', () => {
    const list = planRooms(plan, { width: 1000, height: 600 });
    expect(list.map((r) => r.name)).toEqual([
      '土間',
      '奧之間',
      '店之間',
      '土藏',
      '這是一個超過十二個字的房',
      '帳場',
      '',
      '',
    ]);
    expect(back(list[2].cx, list[2].cy)[0]).toBeCloseTo(150, 6);
    /* 奧之間：右上缺 200 × 150；去掉右邊一欄（200 × 300）與去掉上面一列（400 × 150）一樣大 → 用左邊那一欄 */
    expect(back(list[1].cx, list[1].cy)[0]).toBeCloseTo(700, 6);
    expect(back(list[1].rect.x1, list[1].rect.y1)).toEqual([
      expect.closeTo(800, 6),
      expect.closeTo(300, 6),
    ]);
  });

  it('擺牌：前 6 間各擺在自己的房間裡、不重疊，照位置排成地點 1～6；兩邊一樣時連動、原位跟著擺好的位置', () => {
    const d = firstSample();
    d.map.images = [
      { id: 'x', name: 'after', width: 1000, height: 600 },
      { id: 'y', name: 'before', width: 1000, height: 600 },
    ];
    arrangeForImages(d);
    const list = planRooms(plan, { width: 1000, height: 600 });
    const res = placeFromPlan(d, [list, list]);
    expect(res).toEqual({ placed: 6, swapped: false, overlapping: [] });
    expect(d.rooms[0]).toEqual([
      '店之間',
      '帳場',
      '奧之間',
      '土間',
      '土藏',
      '這是一個超過十二個字的房',
    ]);
    expect(d.rooms[1]).toEqual(d.rooms[0]);
    expect(d.pins.b).toBeNull();
    expect(d.pins.homes[0]).toEqual(d.pins.a);
    PLACE_INDEXES.forEach((i) => {
      const [x, y] = cardCenter(d, 0, i);
      const r = list.find((q) => q.name === d.rooms[0][i]);
      if (!r) throw new Error('沒有這間');
      expect(x).toBeGreaterThanOrEqual(r.rect.x0);
      expect(x).toBeLessThanOrEqual(r.rect.x1);
      expect(y).toBeGreaterThanOrEqual(r.rect.y0);
      expect(y).toBeLessThanOrEqual(r.rect.y1);
    });
    const check = checkPuzzle(d);
    expect(check.errors).toBe(0);
  });

  it('房間不到 6 間：其他的牌在圖上找空位（名字照原本的）；都不重疊', () => {
    const d = firstSample();
    d.map.images = [
      { id: 'x', name: 'a', width: 1000, height: 600 },
      { id: 'x', name: 'a', width: 1000, height: 600 },
    ];
    arrangeForImages(d);
    const keep = d.rooms[0].slice(1);
    const tiny: HandoffRooms = {
      width: 1000,
      height: 600,
      list: [{ name: '甲', x: 400, y: 200, w: 200, h: 200 }],
    };
    const list = planRooms(tiny, { width: 1000, height: 600 });
    expect(placeFromPlan(d, [list, list])).toEqual({ placed: 1, swapped: false, overlapping: [] });
    expect(d.rooms[0]).toEqual(['甲', ...keep]);
    expect(checkPuzzle(d).errors).toBe(0);
  });

  it('擠在一起的小房間：先在房間裡換位置、再縮小、再換房間；都不行時推開（可以出房間）', () => {
    const img = { width: 1000, height: 600 };
    /* 一排 6 間很窄的房間：中心擺不開，靠各自的房間的邊擺得開 */
    const row: HandoffRooms = {
      width: 1000,
      height: 600,
      list: PLACE_INDEXES.map((i) => ({ name: `房${i + 1}`, x: i * 160, y: 0, w: 160, h: 600 })),
    };
    const d = firstSample();
    d.map.images = [
      { id: 'x', name: 'a', ...img },
      { id: 'x', name: 'a', ...img },
    ];
    arrangeForImages(d);
    const res = placeFromPlan(d, [planRooms(row, img), planRooms(row, img)]);
    expect(res.overlapping).toEqual([]);
    expect(checkPuzzle(d).errors).toBe(0);
    /* 6 間大房間擠在左上角、右下有一排小房間：換房間 */
    const corner: HandoffRooms = {
      width: 1000,
      height: 600,
      list: [
        ...PLACE_INDEXES.map((i) => ({
          name: `大${i + 1}`,
          x: (i % 3) * 30,
          y: Math.floor(i / 3) * 30,
          w: 30,
          h: 30,
        })),
        ...PLACE_INDEXES.map((i) => ({
          name: `小${i + 1}`,
          x: 400 + (i % 3) * 200,
          y: 300 + Math.floor(i / 3) * 150,
          w: 20,
          h: 20,
        })),
      ].map((r, i) => (i < 6 ? { ...r, w: 30, h: 30 } : r)),
    };
    const e = firstSample();
    e.map.images = d.map.images;
    arrangeForImages(e);
    const swapped = placeFromPlan(e, [planRooms(corner, img), planRooms(corner, img)]);
    expect(swapped.overlapping).toEqual([]);
    expect(swapped.swapped).toBe(true);
    expect(e.rooms[0].filter((n) => n.startsWith('小')).length).toBeGreaterThan(0);
    expect(checkPuzzle(e).errors).toBe(0);
    /* 6 間疊在同一個小角落、沒有別的房間：推開，回報 */
    const pile: HandoffRooms = {
      width: 1000,
      height: 600,
      list: PLACE_INDEXES.map((i) => ({ name: `擠${i + 1}`, x: 0, y: 0, w: 10 + i, h: 10 })),
    };
    const g = firstSample();
    g.map.images = d.map.images;
    arrangeForImages(g);
    const pushed = placeFromPlan(g, [planRooms(pile, img), planRooms(pile, img)]);
    expect(g.pins.size).toBe(48);
    /* 48% 的牌 6 張一定放得進地圖範圍：推開之後不重疊（中心出了房間） */
    expect(pushed.overlapping).toEqual([]);
    expect(checkPuzzle(g).errors).toBe(0);
    const outside = PLACE_INDEXES.filter((i) => cardCenter(g, 0, i)[0] > f.x + 26 * (f.w / 1000));
    expect(outside.length).toBeGreaterThan(0);
  });
});
