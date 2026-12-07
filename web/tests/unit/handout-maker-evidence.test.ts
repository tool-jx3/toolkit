/**
 * 線索道具產生器的證據資料（2026-12-07，規格 1.8～1.16）：
 * - 選填欄位：沒用過的那一張沒有新欄位（存檔與以前相同）、讀檔的整理（範圍、看不懂的、id 重複）；
 * - 證據小物在三種狀態看不看得到、亂碼、桌面的留邊；
 * - 撕碎：每個像素只屬於一片、碎片拼回去和整張逐像素相同（沒有縫、沒有重疊）、散開的位置；
 * - GM 用文字；
 * - 動作：證據小物的加、複製、刪除、疊放順序、逐則編輯的轉換、換畫面主題的配色。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  autoGarble,
  deskMargin,
  garbledOf,
  MARK_MAX,
  markDrawn,
  markGlows,
  newMark,
  normalizeAging,
  normalizeChat,
  normalizeMarks,
  normalizeTear,
  TEAR_MODES,
  type TearSettings,
} from '@/tools/handout-maker/evidence';
import { EXAMPLES, exampleHandout, SHOWCASES } from '@/tools/handout-maker/examples';
import { gmText } from '@/tools/handout-maker/gmtext';
import { blankHandout, normalizeHandout } from '@/tools/handout-maker/model';
import {
  activeNow,
  addMark,
  docNow,
  duplicateMark,
  editActive,
  moveMark,
  removeMark,
  resetAll,
  setChatList,
  setChatScreen,
  useDoc,
  viewNow,
} from '@/tools/handout-maker/store';
import {
  cutPiece,
  cutPieces,
  growBoxes,
  labelJob,
  labelPixels,
  pieceBoxes,
  scatterPad,
  scatterPlaces,
  tearGeometry,
} from '@/tools/handout-maker/tear';

describe('選填欄位（沒用過＝和以前相同）', () => {
  it('舊的一張整理之後沒有新欄位；新的一張（舊主題）也沒有', () => {
    const old = { ...blankHandout('newspaper', 'a') };
    const keys = Object.keys(old);
    expect(Object.keys(normalizeHandout(JSON.parse(JSON.stringify(old)), 'a'))).toEqual(keys);
    for (const k of [
      'marks',
      'aging',
      'vertical',
      'doc',
      'news',
      'chat',
      'tear',
      'desk',
      'keepCensor',
    ])
      expect(k in old).toBe(false);
  });

  it('古文書・手記的新的一張：羊皮紙與欄位的預設', () => {
    const h = blankHandout('manuscript', 'm');
    expect(h.texture).toBe('parchment');
    expect(h.doc).toEqual({ tag: '', date: '', signature: '', rule: 'none', rubric: true });
    expect([h.bgColor, h.textColor, h.font]).toEqual(['#efe4cb', '#2f2419', 'theme']);
  });

  it('範例（含示範的 3 張）經過 JSON 整理一次完全相同', () => {
    for (const ex of [...Object.values(EXAMPLES), ...SHOWCASES]) {
      const h = exampleHandout(ex, 'x');
      expect(normalizeHandout(JSON.parse(JSON.stringify(h)), 'x')).toEqual(h);
    }
  });

  it('證據小物的整理：看不懂的種類丟掉、範圍夾回、id 不重複、最多 40 個、擦掉只給血跡', () => {
    const list = normalizeMarks([
      { id: 'a', kind: 'redact', cx: 1e9, w: 1, h: 99999, rot: 270, keep: true },
      { id: 'a', kind: 'blood', wiped: true, color: '#ABC' },
      { id: 'b', kind: 'nope' },
      { id: 'c', kind: 'stamp', wiped: true, text: 5 },
      ...Array.from({ length: 60 }, () => ({ kind: 'cross' })),
    ]);
    expect(list).toHaveLength(MARK_MAX - 1);
    expect(list[0]).toMatchObject({ id: 'a', cx: 7200, w: 12, h: 2400, rot: -90, keep: true });
    expect(list[1].id).not.toBe('a');
    expect(list[1]).toMatchObject({ kind: 'blood', wiped: true, color: '#aabbcc' });
    expect(list[2]).toMatchObject({ kind: 'stamp', text: '' });
    expect('wiped' in list[2]).toBe(false);
    expect(new Set(list.map((m) => m.id)).size).toBe(list.length);
  });

  it('老化、撕碎、簡訊的整理', () => {
    expect(normalizeAging({ burn: 150, stains: -3, fold: 'x', seed: 0 })).toEqual({
      burn: 100,
      stains: 0,
      edges: 0,
      wear: 0,
      curl: 0,
      fold: 'none',
      seed: 1,
    });
    expect(normalizeTear({ mode: 'shred', strips: 12, gap: 1 })).toMatchObject({
      mode: 'shred',
      strips: 8,
      gap: 8,
      tilt: true,
    });
    const c = normalizeChat({
      battery: 0,
      messages: [{ id: 'm', side: 'x', text: 'a', read: 1 }, { id: 'm' }],
    });
    expect(c.battery).toBe(1);
    expect(c.messages[0]).toMatchObject({ side: 'other', read: false });
    expect(c.messages[1].id).not.toBe('m');
  });
});

describe('三種狀態與小工具', () => {
  const size = { width: 400, height: 500 };
  it('看得到的：隱形墨水、UV 印章、擦掉的血跡只在 UV 發光；塗黑條解讀後拿掉（設定保留的照舊）', () => {
    const uvink = newMark('uvink', size, [], 1);
    const wiped = newMark('wiped', size, [], 1);
    const blood = newMark('blood', size, [], 1);
    const redact = newMark('redact', size, [], 1);
    for (const st of ['found', 'uv', 'decoded'] as const) {
      expect(markDrawn(uvink, st)).toBe(false);
      expect(markDrawn(wiped, st)).toBe(false);
      expect(markDrawn(blood, st)).toBe(true);
    }
    expect([markGlows(uvink), markGlows(wiped), markGlows(blood), markGlows(redact)]).toEqual([
      true,
      true,
      true,
      false,
    ]);
    expect(markDrawn(redact, 'decoded')).toBe(false);
    expect(markDrawn({ ...redact, keep: true }, 'decoded')).toBe(true);
    expect(markDrawn(redact, 'uv')).toBe(true);
  });

  it('新加的放在中央，已經有的越多往右下錯開 12 px；擦掉的血跡是血跡打開「擦掉了」', () => {
    const a = newMark('circle', size, [], 3);
    expect([a.cx, a.cy]).toEqual([200, 250]);
    const b = newMark('circle', size, [a, a], 3);
    expect([b.cx, b.cy]).toEqual([224, 274]);
    expect(newMark('wiped', size, [], 1)).toMatchObject({ kind: 'blood', wiped: true });
  });

  it('亂碼：同一段字每次一樣、空白與換行保留、自己寫的優先', () => {
    const t = '我在地下室，門打不開。\n快來';
    expect(autoGarble(t, 1)).toBe(autoGarble(t, 1));
    expect(autoGarble(t, 1)).not.toBe(t);
    expect(autoGarble(t, 1).split('\n')).toHaveLength(2);
    expect(garbledOf({ text: t, garbled: '■■' })).toBe('■■');
    expect(garbledOf({ text: t, garbled: '  ' })).toBe(garbledOf({ text: t, garbled: '' }));
  });

  it('桌面的留邊：長邊的 16%，48～240 px', () => {
    expect(deskMargin(384, 528)).toBe(84);
    expect(deskMargin(100, 100)).toBe(48);
    expect(deskMargin(2400, 2400)).toBe(240);
  });
});

/* ---------- 撕碎 ---------- */

const tear = (o: Partial<TearSettings>): TearSettings => ({
  mode: 'h2',
  strips: 6,
  rough: 80,
  gap: 28,
  tilt: true,
  seed: 7,
  ...o,
});

/** 假的整張：每個像素不同的顏色；四角透明（模擬圓角） */
function fakeImage(pw: number, ph: number): Uint8ClampedArray {
  const d = new Uint8ClampedArray(pw * ph * 4);
  for (let j = 0; j < ph; j++)
    for (let i = 0; i < pw; i++) {
      const o = (j * pw + i) * 4;
      /* 透明的像素是 0,0,0,0（同畫布的 getImageData） */
      if ((i < 3 && j < 3) || (i >= pw - 3 && j >= ph - 3)) continue;
      d[o] = i % 256;
      d[o + 1] = j % 256;
      d[o + 2] = (i * j) % 256;
      d[o + 3] = 200 + ((i + j) % 56);
    }
  return d;
}

describe('撕碎與碎紙（F63～F67）', () => {
  const W = 120;
  const H = 90;
  for (const mode of TEAR_MODES.filter((m) => m !== 'none')) {
    for (const scale of [1, 2]) {
      it(`${mode} × ${scale}：每個像素只屬於一片，拼回去和整張逐像素相同`, () => {
        const t = tear({ mode, strips: 5 });
        const g = tearGeometry(t, W, H);
        const pw = W * scale;
        const ph = H * scale;
        const labels = labelPixels(g, W, H, pw, ph, scale);
        expect(Math.max(...labels)).toBe(g.count - 1);
        const rgba = fakeImage(pw, ph);
        const pieces = cutPieces(rgba, labels, pw, ph, g.count);
        expect(pieces).toHaveLength(g.count);
        /* 拼回去：照位置疊上去（不透明的像素不能重疊） */
        const back = new Uint8ClampedArray(pw * ph * 4);
        const owner = new Int16Array(pw * ph).fill(-1);
        for (const p of pieces)
          for (let j = 0; j < p.height; j++)
            for (let i = 0; i < p.width; i++) {
              const s = (j * p.width + i) * 4;
              if (!p.data[s + 3]) continue;
              const q = (p.y + j) * pw + (p.x + i);
              expect(owner[q]).toBe(-1);
              owner[q] = p.index;
              back.set(p.data.subarray(s, s + 4), q * 4);
            }
        expect(Buffer.from(back).equals(Buffer.from(rgba))).toBe(true);
        /* 裁掉空白：每一片的範圍邊上都有不透明的像素 */
        for (const p of pieces) {
          const col = (i: number) =>
            Array.from({ length: p.height }, (_, j) => p.data[(j * p.width + i) * 4 + 3]).some(
              Boolean,
            );
          expect(col(0) && col(p.width - 1)).toBe(true);
        }
      });
    }
  }

  it('分批做（大的匯出用：每批幾列）和一次做完的結果相同', () => {
    for (const mode of ['diag3', 'cross4', 'shred'] as const) {
      const t = tear({ mode, strips: 6 });
      const g = tearGeometry(t, W, H);
      const [pw, ph] = [W * 2, H * 2];
      const whole = labelPixels(g, W, H, pw, ph, 2);
      const job = labelJob(g, W, H, pw, ph, 2);
      for (let j = 0; j < ph; j += 7) job.rows(j, j + 7);
      expect(Buffer.from(job.out).equals(Buffer.from(whole))).toBe(true);
      const rgba = fakeImage(pw, ph);
      const box = pieceBoxes(g.count, pw, ph);
      for (let j = 0; j < ph; j += 11) growBoxes(box, rgba, job.out, pw, j, Math.min(ph, j + 11));
      const parts = box.flatMap((b, k) => cutPiece(rgba, job.out, pw, b, k) ?? []);
      expect(parts).toEqual(cutPieces(rgba, whole, pw, ph, g.count));
    }
  });

  it('同一組設定每次一樣；換種子裂口就不同', () => {
    const a = labelPixels(tearGeometry(tear({}), W, H), W, H, W, H, 1);
    const b = labelPixels(tearGeometry(tear({}), W, H), W, H, W, H, 1);
    const c = labelPixels(tearGeometry(tear({ seed: 8 }), W, H), W, H, W, H, 1);
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true);
    expect(Buffer.from(a).equals(Buffer.from(c))).toBe(false);
  });

  it('碎紙機的條數、散開的位移與傾斜（碎紙機 ±2°、其他 ±4°；關掉傾斜時 0）', () => {
    const t = tear({ mode: 'shred', strips: 7 });
    const g = tearGeometry(t, W, H);
    expect(g.count).toBe(7);
    const places = scatterPlaces(t, g);
    expect(places.map((p) => p.dx)).toEqual([-84, -56, -28, 0, 28, 56, 84]);
    expect(places.every((p) => Math.abs(p.rot) <= 2)).toBe(true);
    const h2 = tear({ mode: 'h2' });
    const gh = tearGeometry(h2, W, H);
    expect(scatterPlaces(h2, gh).map((p) => p.dy)).toEqual([-14, 14]);
    expect(scatterPlaces({ ...h2, tilt: false }, gh).every((p) => p.rot === 0)).toBe(true);
    expect(scatterPad({ ...h2, tilt: false }, gh, W, H)).toEqual({ x: 8, y: 22 });
  });
});

/* ---------- GM 用文字 ---------- */

describe('GM 用文字（F73）', () => {
  it('塗黑寫成 ■、解讀後列出原文、UV 的字、證據小物、撕法', () => {
    const h = exampleHandout(SHOWCASES[0], 'n');
    const text = gmText({ ...h, tear: tear({ mode: 'cross4' }) });
    expect(text).toContain('【線索道具】山城旅社住客失蹤　房內只留濕腳印（報紙）');
    expect(text).toContain('打聽■■■■的位置');
    expect(text).toContain('1. 「後山古井」');
    expect(text).toContain('隱形墨水：「井底還有兩枚」');
    expect(text).toContain('擦掉的血跡：1 處（魯米諾反應）');
    expect(text).toContain('文字印章：「證物」');
    expect(text).toContain('撕法：十字四片（共 4 片，種子 7）');
  });

  it('簡訊：損壞的訊息寫出亂碼與原文、收回的寫出原文', () => {
    const text = gmText(exampleHandout(SHOWCASES[2], 'c'));
    expect(text).toContain('對話對象：小雯（姊姊）');
    expect(text).toMatch(/對方 小雯：損壞：發現時「.+」→ 解讀後「我在地下室的停屍間/);
    expect(text).toContain('對方 小雯：收回：解讀後「電話那頭的人在叫我的名字');
  });

  it('沒有塗黑、沒有 UV 時也說明', () => {
    const text = gmText(blankHandout('basic', 'b'));
    expect(text).toContain('本文沒有塗黑。');
    expect(text).toContain('■ UV・魯米諾下才看得到\n沒有。');
  });
});

/* ---------- 動作 ---------- */

describe('動作（F43～F47、F59、F61）', () => {
  beforeEach(() => {
    let t = Date.now();
    vi.spyOn(Date, 'now').mockImplementation(() => {
      t += 10;
      return t;
    });
    resetAll({ items: [blankHandout('basic', 'a')] });
    useDoc.temporal.getState().clear();
  });

  it('加、複製（往右下 12 px、形狀相同）、疊放順序、刪除；每一個動作一步復原', () => {
    const a = addMark('stamp');
    const b = addMark('note');
    expect(a && b).toBeTruthy();
    expect(viewNow().mark).toBe(b?.id);
    const c = duplicateMark(a?.id ?? '');
    expect(c).toMatchObject({ cx: (a?.cx ?? 0) + 12, cy: (a?.cy ?? 0) + 12, seed: a?.seed });
    expect(docNow().items[0].marks?.map((m) => m.id)).toEqual([a?.id, c?.id, b?.id]);
    moveMark(a?.id ?? '', 1);
    expect(docNow().items[0].marks?.map((m) => m.id)).toEqual([c?.id, a?.id, b?.id]);
    removeMark(a?.id ?? '');
    expect(docNow().items[0].marks?.map((m) => m.id)).toEqual([c?.id, b?.id]);
    expect(useDoc.temporal.getState().pastStates.length).toBe(5);
  });

  it('滿 40 個時不能再加', () => {
    for (let i = 0; i < MARK_MAX; i++) addMark('cross');
    expect(addMark('cross')).toBeNull();
    expect(activeNow().marks).toHaveLength(MARK_MAX);
  });

  it('逐則編輯：第一次打開時從本文轉（|| 是自己發的）；關掉再打開時清單留著', () => {
    editActive((h) => {
      h.theme = 'sms';
      h.body = '你在哪？\n||圖書館||\n\n快回來';
    });
    setChatList(true);
    const c = activeNow().chat;
    expect(c?.messages.map((m) => [m.side, m.text])).toEqual([
      ['other', '你在哪？'],
      ['self', '圖書館'],
      ['other', '快回來'],
    ]);
    setChatList(false);
    editActive((h) => {
      h.body = '別的';
    });
    setChatList(true);
    expect(activeNow().chat?.messages).toHaveLength(3);
  });

  it('換畫面主題：兩個顏色還是預設時一起換；改過就不動', () => {
    editActive((h) => {
      h.theme = 'sms';
    });
    setChatScreen('dark');
    expect([activeNow().bgColor, activeNow().textColor]).toEqual(['#111216', '#e8e8ec']);
    setChatScreen('cipher');
    expect([activeNow().bgColor, activeNow().textColor]).toEqual(['#030805', '#4cff7a']);
    editActive((h) => {
      h.bgColor = '#123456';
    });
    setChatScreen('light');
    expect(activeNow().bgColor).toBe('#123456');
    expect(activeNow().chat?.screen).toBe('light');
  });
});
