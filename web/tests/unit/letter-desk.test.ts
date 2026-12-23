/** 打字機寫信（docs/refactor/specs/letter-desk.md）：排版、游標、記號、存檔、每種零件都畫得出來、分享連結 */
import { describe, expect, it } from 'vitest';
import { AMBIENCE_SOUND_IDS } from '@/core/audio/ambience';
import { findGoogleFont } from '@/core/fonts';
import { type Picture, pictureSvg, type Shape } from '@/core/vector';
import {
  colsOf,
  envelopeFlapInside,
  envelopePicture,
  glyphsOf,
  letterPicture,
  ornamentShapes,
  pageOf,
} from '@/tools/letter-desk/art';
import {
  eraseMark,
  layoutText,
  markText,
  moveCaret,
  nearestSpot,
  plainText,
  stepOverMark,
  toggleMark,
} from '@/tools/letter-desk/layout';
import { PROMPTS, SAMPLES } from '@/tools/letter-desk/letters';
import { fontsOf, readShared, SHARE_MAX, shareOf } from '@/tools/letter-desk/mail';
import * as m from '@/tools/letter-desk/model';
import { typeTimes } from '@/tools/letter-desk/motion';
import { sceneOf } from '@/tools/letter-desk/scenes';

const letter = (o: Partial<m.Letter> = {}): m.Letter => ({ ...m.blankLetter('l1'), ...o });
const svgOf = (items: readonly Shape[]) =>
  pictureSvg({ width: 1600, height: 1000, items } as Picture);
const BAD = /NaN|undefined|Infinity/;
/** 每一行的字 */
const lines = (text: string, cols: number): string[] => {
  const out: string[] = [];
  for (const c of layoutText(text, cols).cells) out[c.row] = (out[c.row] ?? '') + c.ch;
  return Array.from(out, (v) => v ?? '');
};

describe('排版', () => {
  it('一行放滿就換行，標點不放在行首，開頭的括號不放在行尾', () => {
    expect(lines('一二三四五六', 4)).toEqual(['一二三四', '五六']);
    expect(lines('一二三四。五', 4)).toEqual(['一二三', '四。五']);
    expect(lines('一二三「四」', 4)).toEqual(['一二三', '「四」']);
    expect(lines('一\n\n二', 4)).toEqual(['一', '', '二']);
  });
  it('英文單字不拆開，比一行長的才切', () => {
    expect(lines('hi there', 4)).toEqual(['hi', 'there']);
    const long = layoutText('a'.repeat(40), 5);
    expect(long.rows).toBeGreaterThan(3);
    for (const c of long.cells) expect(c.x + c.w).toBeLessThanOrEqual(6.02);
  });
  it('每個位置都有游標的座標，表情符號的中間不停', () => {
    const text = '好😀的\nok';
    const l = layoutText(text, 10);
    expect(l.spots).toHaveLength(text.length + 1);
    for (const s of l.spots) expect(s).toBeDefined();
    expect(nearestSpot(l, 2, 0)).toBe(3);
  });
  it('上下、行首、行尾', () => {
    const l = layoutText('一二三四五\n六七', 4);
    expect(moveCaret(l, 1, 'down')).toBe(5);
    expect(moveCaret(l, 0, 'up')).toBe(0);
    expect(moveCaret(l, 7, 'down')).toBe(8);
    expect(moveCaret(l, 8, 'home')).toBe(6);
    expect(moveCaret(l, 6, 'end')).toBe(8);
  });
});

describe('打叉與紅字', () => {
  it('記號不佔位置，文字版拿掉記號', () => {
    const text = '甲~~乙~~==丙==丁';
    const l = layoutText(text, 10);
    expect(l.cells.map((c) => [c.ch, c.x, c.struck, c.red])).toEqual([
      ['甲', 0, false, false],
      ['乙', 1, true, false],
      ['丙', 2, false, true],
      ['丁', 3, false, false],
    ]);
    expect(l.signs).toHaveLength(8);
    expect(plainText(text)).toBe('甲乙丙丁');
    expect(markText('~~沒有關起來').sign.some(Boolean)).toBe(false);
  });
  it('加上、再按一次拿掉、跨行時每一行各自加', () => {
    const a = toggleMark('甲乙丙', 1, 2, '~~');
    expect(a).toEqual({ text: '甲~~乙~~丙', from: 3, to: 4 });
    expect(toggleMark(a.text, a.from, a.to, '~~').text).toBe('甲乙丙');
    expect(toggleMark('甲\n乙\n', 0, 4, '==').text).toBe('==甲==\n==乙==\n');
    expect(toggleMark('甲', 0, 0, '~~').text).toBe('甲');
  });
  it('刪到記號時字留著；左右鍵把記號當一步', () => {
    const text = '甲~~乙~~丙';
    expect(eraseMark(text, 5)).toEqual({ text: '甲乙丙', caret: 2 });
    expect(eraseMark(text, 2)).toEqual({ text: '甲乙丙', caret: 1 });
    expect(eraseMark(text, 3)).toBeNull();
    expect(stepOverMark(text, 1, 'right')).toBe(3);
    expect(stepOverMark(text, 6, 'left')).toBe(4);
    expect(stepOverMark(text, 1, 'left')).toBeNull();
  });
  it('點記號旁邊時停在記號後面', () => {
    expect(nearestSpot(layoutText('==甲==', 9), 1, 0)).toBe(5);
  });
});

describe('內容', () => {
  it('存了再讀回來一模一樣', () => {
    const d = JSON.parse(JSON.stringify(m.initialDoc()));
    expect(m.normalize(d)).toEqual(d);
  });
  it.each([null, 'x', -1, 1e9, Number.NaN, [], {}, { id: 3 }])('壞資料 %j 也能用', (bad) => {
    const all = (o: object) => Object.fromEntries(Object.keys(o).map((k) => [k, bad]));
    const first = m.initialDoc();
    for (const raw of [bad, all(first), { letters: [bad, all(first.letters[0]!)] }]) {
      const d = m.normalize(raw);
      expect(m.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
      expect(d.letters.length).toBeGreaterThan(0);
      expect(d.letters.some((l) => l.id === d.current)).toBe(true);
      expect(pictureSvg(letterPicture(m.currentOf(d), 'front'))).not.toMatch(BAD);
    }
  });
  it('重複的 id 分開，最多 40 封', () => {
    const d = m.normalize({ letters: Array.from({ length: 60 }, () => ({ id: 'same' })) });
    expect(new Set(d.letters.map((l) => l.id)).size).toBe(m.LETTERS_MAX);
    expect(d.letters.map((l) => l.id)).not.toContain(m.nextId(d));
  });
  it('信的名字：收信人，沒有時用第一行', () => {
    expect(m.letterName(letter({ to: ' 小雪 ' }))).toBe('給小雪的信');
    expect(m.letterName(letter({ text: '\n~~親愛的~~你' }))).toBe('親愛的你');
    expect(m.letterName(letter())).toBe('還沒寫的信');
  });
});

describe('範本與題目', () => {
  it('12 封都讀得回來、名字不重複、每種背景不一定要用到但都存在', () => {
    expect(SAMPLES).toHaveLength(12);
    expect(new Set(SAMPLES.map((s) => s.name)).size).toBe(12);
    for (const s of SAMPLES) {
      const l = m.normalizeLetter(s.letter, 'l1');
      expect(l).toMatchObject(s.letter);
      expect(l.text.length).toBeGreaterThan(20);
      expect(pictureSvg(letterPicture(l, 'front'))).not.toMatch(BAD);
      expect(pictureSvg(letterPicture(l, 'back'))).not.toMatch(BAD);
      expect(pictureSvg(envelopePicture(l))).not.toMatch(BAD);
    }
  });
  it('題目不重複', () => {
    expect(new Set(PROMPTS).size).toBe(24);
  });
});

describe('每一種都畫得出來', () => {
  const different = (list: string[]) => {
    for (const s of list) expect(s).not.toMatch(BAD);
    expect(new Set(list).size).toBe(list.length);
  };
  it('背景、花飾、內裡', () => {
    different(m.SCENE_IDS.map((id) => svgOf(sceneOf(id).items)));
    different(m.ORNAMENT_IDS.map((id) => svgOf(ornamentShapes(id))));
    different(m.LINER_IDS.map((liner) => svgOf(envelopeFlapInside(letter({ liner })))));
  });
  it('每種背景都會動，環境音都在共用的清單裡', () => {
    for (const id of m.SCENE_IDS) {
      expect(sceneOf(id).fx.length).toBeGreaterThan(0);
      expect(AMBIENCE_SOUND_IDS).toContain(m.SCENES[id][1]);
    }
  });
  it('字型都有登記', () => {
    for (const font of m.FONT_IDS)
      for (const [family] of fontsOf(letter({ font, to: '你' })))
        expect(findGoogleFont(family), family).toBeTruthy();
  });
});

describe('收信與動圖', () => {
  it('收信的網頁的字和信紙上的位置一樣多，打叉另外算', () => {
    const l = letter({ text: '~~甲~~乙a' });
    const p = pageOf(l, 'front');
    const g = glyphsOf(l, p);
    expect(g.filter((v) => v[5] !== 2).map((v) => v[0])).toEqual(['甲', '乙', 'a']);
    expect(g.filter((v) => v[5] === 2)).toHaveLength(2);
    expect(colsOf(l.size)).toBeGreaterThan(15);
  });
  it('打字的時間一直往後，太長的信會打快一點', () => {
    const p = pageOf(letter({ text: `${'字'.repeat(60)}\n`.repeat(20) }), 'front');
    const t = typeTimes(p, 4);
    expect(t).toHaveLength(p.layout.cells.length);
    t.forEach((v, i) => {
      if (i) expect(v).toBeGreaterThan(t[i - 1]!);
    });
    expect(t.at(-1)).toBeLessThanOrEqual(24.01);
  });
});

describe('分享連結', () => {
  const hashOf = (url: string) => url.slice(url.indexOf('#'));
  it('讀回來一樣，自己的背景圖不帶', () => {
    const s = m.normalizeLetter(SAMPLES[1]!.letter, 'l1');
    const photo = { id: 'p', name: 'p.png', width: 10, height: 10 } as m.Letter['photo'];
    const { url, tooLong } = shareOf({ ...s, photo }, 30, 0);
    expect(tooLong).toBe(false);
    expect(readShared(hashOf(url))).toEqual({ letter: s, keys: 30, level: 0 });
  });
  it('2,000 個不同的中文字也放得下', () => {
    const text = Array.from({ length: m.TEXT_MAX }, (_, i) =>
      String.fromCharCode(0x4e00 + ((i * 7919) % 6000)),
    ).join('');
    const { url, tooLong } = shareOf(letter({ text }), 60, 45);
    expect(tooLong).toBe(false);
    expect(hashOf(url).length).toBeLessThanOrEqual(SHARE_MAX + 1);
    expect(readShared(hashOf(url))).toMatchObject({ letter: { text } });
  });
  it('沒有連結是 none，壞的、空白的是 broken', () => {
    expect(readShared('')).toBe('none');
    expect(readShared('#about')).toBe('none');
    expect(readShared('#s=%%%')).toBe('broken');
    expect(readShared(hashOf(shareOf(letter(), 60, 45).url))).toBe('broken');
  });
});
