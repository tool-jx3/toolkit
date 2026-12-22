/** 三視錯視立體：圖案 → 剪影、手繪的格子、讀回時的整理、提醒（規格 3.3、3.5）。 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../../src/core/color';
import {
  adviceFor,
  cornerText,
  joinShows,
  percentText,
  strokeShare,
} from '../../src/tools/three-view/advice';
import {
  emptyDrawing,
  readBits,
  resizeDrawing,
  strokeCells,
  writeBits,
} from '../../src/tools/three-view/drawing';
import { GLYPHS } from '../../src/tools/three-view/glyphs';
import {
  cutImage,
  drawnToMask,
  inkBounds,
  inkToMask,
  suggestCut,
} from '../../src/tools/three-view/mask';
import {
  answerList,
  answerTrouble,
  LIMIT,
  newDoc,
  newFace,
  normalizeDoc,
  tidyAnswer,
  usedFaces,
} from '../../src/tools/three-view/model';
import { SAMPLES } from '../../src/tools/three-view/samples';
import { GROUND } from '../../src/tools/three-view/shade';
import type { SolidStats } from '../../src/tools/three-view/solid';
import { S } from '../../src/tools/three-view/strings';
import { letterInk } from '../helpers/threeViewLetters';

/** 寬 w、高 h 的圖，中間放一個方塊 */
function block(w: number, h: number, box: [number, number, number, number]) {
  const data = new Uint8Array(w * h);
  for (let y = box[1]; y < box[3]; y++) for (let x = box[0]; x < box[2]; x++) data[y * w + x] = 255;
  return { width: w, height: h, data };
}
const count = (m: Uint8Array | null) => (m ? m.reduce((s, v) => s + v, 0) : 0);

describe('剪影', () => {
  it('撐滿：裁掉空白、拉到四邊；保持比例：長邊到邊、置中', () => {
    const ink = block(100, 60, [20, 10, 60, 30]);
    expect(inkBounds(ink)).toEqual({ left: 20, top: 10, width: 40, height: 20 });
    expect(count(inkToMask(ink, 32, 'fill'))).toBe(32 * 32);
    const kept = inkToMask(ink, 32, 'contain') as Uint8Array;
    expect(count(kept)).toBe(32 * 16);
    expect(kept[8 * 32]).toBe(1);
    expect(kept[7 * 32]).toBe(0);
    expect(kept[24 * 32]).toBe(0);
  });

  it('加粗往外長，沒有圖案時 null', () => {
    const thin = letterInk('F');
    const n = 48;
    const plain = count(inkToMask(thin, n, 'fill'));
    const bold = count(inkToMask(thin, n, 'fill', 4));
    expect(bold).toBeGreaterThan(plain * 1.05);
    expect(inkToMask({ width: 8, height: 8, data: new Uint8Array(64) }, 16, 'fill')).toBeNull();
  });

  it('圖片：照透明、照明暗、反過來', () => {
    /* 2 × 2：黑、白、透明、半透明的灰 */
    const rgba = [0, 0, 0, 255, 255, 255, 255, 255, 0, 0, 0, 0, 100, 100, 100, 120];
    const on = (cut: Parameters<typeof cutImage>[3]) =>
      Array.from(cutImage(rgba, 2, 2, cut).data, (v) => (v ? 1 : 0));
    expect(on({ channel: 'alpha', level: 128, invert: false })).toEqual([1, 1, 0, 0]);
    expect(on({ channel: 'alpha', level: 128, invert: true })).toEqual([0, 0, 1, 1]);
    expect(on({ channel: 'tone', level: 128, invert: false })).toEqual([1, 0, 0, 0]);
    expect(on({ channel: 'tone', level: 128, invert: true })).toEqual([0, 1, 0, 0]);
  });

  it('放進來的圖自己決定怎麼切', () => {
    const paint = (bg: number[], fg: number[]) => {
      const px: number[] = [];
      for (let y = 0; y < 20; y++)
        for (let x = 0; x < 20; x++) px.push(...(x > 5 && x < 14 && y > 5 && y < 14 ? fg : bg));
      return px;
    };
    const clear = suggestCut(paint([0, 0, 0, 0], [200, 30, 30, 255]), 20, 20);
    expect(clear).toMatchObject({ channel: 'alpha', invert: false });
    const onWhite = suggestCut(paint([250, 250, 250, 255], [40, 40, 40, 255]), 20, 20);
    expect(onWhite).toMatchObject({ channel: 'tone', invert: false });
    expect(onWhite.level).toBeGreaterThan(40);
    expect(onWhite.level).toBeLessThanOrEqual(250);
    const onBlack = suggestCut(paint([10, 10, 10, 255], [230, 230, 230, 255]), 20, 20);
    expect(onBlack).toMatchObject({ channel: 'tone', invert: true });
    for (const [bg, fg] of [
      [
        [250, 250, 250, 255],
        [40, 40, 40, 255],
      ],
      [
        [10, 10, 10, 255],
        [230, 230, 230, 255],
      ],
    ]) {
      const px = paint(bg, fg);
      expect(inkBounds(cutImage(px, 20, 20, suggestCut(px, 20, 20)))).toEqual({
        left: 6,
        top: 6,
        width: 8,
        height: 8,
      });
    }
  });
});

describe('手繪的格子', () => {
  it('存成文字再讀回來一樣', () => {
    const cells = new Uint8Array(24 * 24).map((_, i) => ((i * 7) % 5 === 0 ? 1 : 0));
    const d = writeBits(cells, 24);
    expect(d.bits).toHaveLength(144);
    expect(readBits(d)).toEqual(cells);
    expect(count(readBits(emptyDrawing(16)))).toBe(0);
  });

  it('筆：粗細、左右對稱、不會畫到外面', () => {
    const cells = new Uint8Array(16 * 16);
    strokeCells(cells, 16, [0, 0], [0, 5], 1, 1, true);
    expect(count(cells)).toBe(12);
    expect(cells[0]).toBe(1);
    expect(cells[15]).toBe(1);
    strokeCells(cells, 16, [0, 0], [0, 5], 0, 3, true);
    expect(count(cells)).toBe(0);
    strokeCells(cells, 16, [15, 15], [15, 15], 1, 3, false);
    expect(count(cells)).toBe(4);
  });

  it('照原位放大，不裁邊', () => {
    const cells = new Uint8Array(16 * 16);
    cells[0] = 1;
    const mask = drawnToMask(cells, 16, 64) as Uint8Array;
    expect(count(mask)).toBe(16);
    expect(mask[3 * 64 + 3]).toBe(1);
    expect(drawnToMask(new Uint8Array(256), 16, 64)).toBeNull();
    expect(readBits(resizeDrawing(writeBits(cells, 16), 32)).slice(0, 2)).toEqual(
      Uint8Array.of(1, 1),
    );
  });
});

describe('作業的整理', () => {
  it('壞掉、缺欄位、超出範圍的都補好', () => {
    const d = normalizeDoc({
      faces: { front: { text: 'あ'.repeat(40), bold: 99, kind: '???', drawing: { size: 7 } } },
      size: 9999,
      favour: 'left',
      look: { colors: { front: 'red', side: '#ABCDEF' }, light: { x: 9 } },
      riddle: { mode: 'own', pose: { yaw: 400, pitch: 200 }, answer: 5 },
      motion: { seconds: -3 },
      longest: 'x',
    });
    expect([...d.faces.front.text]).toHaveLength(LIMIT.text);
    expect(d.faces.front).toMatchObject({ kind: 'text', bold: 12, on: true });
    expect(d.faces.front.drawing.size).toBe(24);
    expect(d.size).toBe(128);
    expect(d.favour).toBe('even');
    expect(d.look.colors.side).toBe('#abcdef');
    expect(d.look.colors.front).toMatch(/^#[0-9a-f]{6}$/);
    expect(d.look.light.x).toBe(1);
    expect(d.riddle.pose).toEqual({ yaw: 40, pitch: 90 });
    expect(d.riddle.answer).toBe('');
    expect(d.motion.seconds).toBe(2);
    expect(d.longest).toBe(60);
    for (const junk of [null, 3, 'x', [], {}]) expect(normalizeDoc(junk)).toEqual(newDoc());
  });

  it('整理過的再整理一次不變；範本都是整理好的', () => {
    for (const d of [newDoc(), ...SAMPLES.map((s) => s.doc)]) expect(normalizeDoc(d)).toEqual(d);
  });

  it('謎面的角度整理到 0.1°，重開之後數字不變', () => {
    for (const [yaw, pitch] of [
      [-123.4, 33.3],
      [0.1, 0.7],
      [179.9, -45.6],
      [-179.94, 12.34],
    ]) {
      const d = newDoc();
      d.riddle = { ...d.riddle, mode: 'own', pose: { yaw, pitch } };
      const once = normalizeDoc(d).riddle.pose;
      expect(once).toEqual({ yaw: Math.round(yaw * 10) / 10, pitch: Math.round(pitch * 10) / 10 });
      expect(normalizeDoc(normalizeDoc(d)).riddle.pose).toEqual(once);
    }
    const turned = newDoc();
    turned.riddle.pose = { yaw: 236.6, pitch: 0 };
    expect(normalizeDoc(turned).riddle.pose.yaw).toBe(-123.4);
  });

  it('至少兩面', () => {
    const off = { front: { on: false }, side: { on: false }, top: { on: true } };
    expect(usedFaces(normalizeDoc({ faces: off }))).toEqual(['front', 'top']);
  });

  it('答案：一行一個、最多 5 個，全形半形、大小寫、空白不分', () => {
    expect(tidyAnswer(' Ｋ e　Ｙ ')).toBe('key');
    expect(answerList('472\n\n４７２\n 四七二 ')).toEqual(['472', '四七二']);
    expect(answerList('a\nb\nc\nd\ne\nf')).toHaveLength(5);
    expect(answerList('  \n ')).toEqual([]);
  });

  it('答案太多、太長時說得出來', () => {
    expect(answerTrouble('甲\n乙\n\n丙\n丁\n戊')).toBeNull();
    expect(answerTrouble('甲\n乙\n丙\n丁\n戊\n甲')).toBeNull();
    expect(answerTrouble('1\n2\n3\n4\n5\n6\n7')).toEqual({ kind: 'many', extra: 2 });
    expect(answerTrouble('長'.repeat(LIMIT.answer - 1))).toBeNull();
    expect(answerTrouble('長'.repeat(LIMIT.answer))).toEqual({ kind: 'long' });
  });

  it('符號：18 個，代號與名稱不重複', () => {
    expect(GLYPHS.length).toBeGreaterThanOrEqual(12);
    expect(new Set(GLYPHS.map((g) => g.id)).size).toBe(GLYPHS.length);
    expect(new Set(GLYPHS.map((g) => g.name)).size).toBe(GLYPHS.length);
  });
});

describe('範本的顏色', () => {
  /** 圖案會放在哪些底色上：預覽的桌面（深、淺）、解答圖的格子、玩家的 HTML、影片、開頁的縮圖 */
  const desks = [
    ...readFileSync(new URL('../../src/ui/tokens.css', import.meta.url), 'utf8').matchAll(
      /--desk: (#[0-9a-f]{6});/g,
    ),
  ].map((m) => m[1]);
  const grounds = { deskDark: desks[0], deskLight: desks[1], ...GROUND };
  it('深色、淺色的桌面各一個', () => expect(desks).toHaveLength(2));
  it.each(SAMPLES.map((s) => [s.name, s.doc] as const))(
    '%s：三面在每一種底色上都看得清楚',
    (_, d) => {
      for (const f of ['front', 'side', 'top'] as const) {
        for (const [where, ground] of Object.entries(grounds))
          expect(contrastRatio(d.look.colors[f], ground), `${f} 在 ${where}`).toBeGreaterThan(3);
        /* 從上面看，圖案後面是底座 */
        if (d.base !== 'none' && f === 'top')
          expect(
            contrastRatio(d.look.colors[d.look.split ? f : 'front'], d.look.baseColor),
          ).toBeGreaterThan(3);
      }
    },
  );
});

describe('一致率與提醒', () => {
  const stats = (
    front: number,
    side: number,
    top: number | null,
    pieces = 1,
    stray = 0,
  ): SolidStats => ({
    blocks: 1,
    piecesBefore: 1,
    pieces,
    repaired: 0,
    dropped: 0,
    bridged: 0,
    sealed: 0,
    scores: { front, side, top },
    stray: { front: stray, side: 0, top: 0 },
    corners: { front: 0, side: 0, top: 0 },
  });
  const solid = new Uint8Array(32 * 32).fill(1);
  const masks = { front: solid, side: solid, top: solid };

  it('小數一位、無條件捨去', () => {
    expect([1, 0.9996, 0.98, 0.9155, 0].map(percentText)).toEqual([
      '100',
      '99.9',
      '98.0',
      '91.5',
      '0.0',
    ]);
  });

  it('都夠高時沒有提醒；太低時說哪一面、怎麼改', () => {
    const d = newDoc();
    expect(adviceFor(d, stats(0.95, 0.9, 1), masks)).toEqual({ problems: [], ways: [] });
    d.faces.front = newFace({ text: '一九三五年', fit: 'contain' });
    d.repair = false;
    const a = adviceFor(d, stats(0.7, 0.95, 1), masks);
    expect(a.problems).toEqual([S.advice.low('front', '70.0')]);
    expect(a.ways).toEqual([
      S.advice.repair,
      S.advice.fill('front'),
      S.advice.long('front'),
      S.advice.fewer,
    ]);
  });

  it('筆畫太細時建議加粗；分成好幾塊又沒接起來時提醒', () => {
    const thin = new Uint8Array(64 * 64);
    for (let i = 0; i < 64; i++) thin[30 * 64 + i] = 1;
    expect(strokeShare(thin)).toBeLessThan(0.03);
    expect(strokeShare(solid)).toBeGreaterThan(0.4);
    const d = newDoc({ join: false });
    const a = adviceFor(d, stats(0.8, 1, 1, 4), { ...masks, front: thin });
    expect(a.ways).toContain(S.advice.thin('front'));
    expect(a.problems).toContain(S.advice.pieces(4));
  });

  it('看得到連接的部分：說是哪一面、怎麼改；零星幾格不算', () => {
    const d = newDoc({ size: 64 });
    expect(joinShows(8, 64)).toBe(false);
    expect(adviceFor(d, stats(0.97, 1, 1, 1, 8), masks).problems).toEqual([]);
    const a = adviceFor(d, stats(0.97, 1, 1, 1, 20), masks);
    expect(joinShows(20, 64)).toBe(true);
    expect(joinShows(20, 128)).toBe(false);
    expect(a.problems).toEqual([S.advice.shows(['front'])]);
    /* 量過最有用的（只用兩面）排第一；其他兩個只說可能 */
    expect(a.ways).toEqual([S.advice.fewer, S.advice.bolder, S.advice.swap]);
    for (const way of [S.advice.bolder, S.advice.swap]) expect(way).toContain('可能會好一點');
    /* 已經只用兩面：不再建議只用兩面 */
    d.faces.top.on = false;
    expect(adviceFor(d, stats(0.97, 1, null, 1, 20), masks).ways).toEqual([
      S.advice.bolder,
      S.advice.swap,
    ]);
    /* 一致率也太低時，只用兩面照樣排第一，而且只寫一次 */
    const both = adviceFor(newDoc({ size: 32 }), stats(0.8, 1, 1, 1, 200), masks).ways;
    expect(both[0]).toBe(S.advice.fewer);
    expect(new Set(both).size).toBe(both.length);
  });

  it('角碰角補了幾格：哪一面、一共幾格；沒有補時沒有這一行', () => {
    const none = stats(1, 1, 1);
    expect(cornerText(none)).toBeNull();
    expect(cornerText({ ...none, corners: { front: 2, side: 0, top: 1 } })).toBe(
      '正面、上面有角碰角的地方，補了 3 格才封閉。',
    );
  });
});
