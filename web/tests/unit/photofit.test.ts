/** 模擬畫像：每個零件都畫得出來、目擊者記錯的規則、證詞、讀檔 */
import { describe, expect, it } from 'vitest';
import { anatomyOf } from '@/tools/photofit/anatomy';
import { FACE_H, FACE_W } from '@/tools/photofit/geometry';
import {
  type Face,
  initialDoc,
  MARKS,
  MOODS,
  NUMS,
  normalize,
  PART_KEYS,
  PARTS,
  plainFace,
  randomFace,
  remember,
} from '@/tools/photofit/model';
import { MARK_LABEL, NUM_LABEL, PART_LABEL, VALUE_LABEL } from '@/tools/photofit/strings';
import { mistakes, testimony } from '@/tools/photofit/words';

const sound = (f: Face) => {
  const a = anatomyOf(f, 3);
  expect(JSON.stringify(a)).not.toMatch(/NaN|null|undefined/);
  /* 額頭 → 眼睛 → 鼻子 → 嘴巴由上往下（條狀拼臉照這個切） */
  expect([...a.cuts].sort((x, y) => x - y)).toEqual(a.cuts);
  expect(a.cuts[0]).toBeGreaterThan(0);
  expect(a.cuts.at(-1)).toBeLessThan(FACE_H);
  return a;
};
const linesOf = (f: Face) =>
  sound(f).ops.reduce((n, o) => n + (o.op === 'lines' ? o.lines.length : 0), 0);

describe('臉', () => {
  it('每一種零件、每一個特徵都畫得出來，而且和普通的臉不一樣', () => {
    const plain = JSON.stringify(anatomyOf(plainFace(), 3));
    for (const k of PART_KEYS)
      for (const v of PARTS[k]) {
        const f = { ...plainFace(), [k]: v } as Face;
        sound(f);
        if (v !== plainFace()[k])
          expect(JSON.stringify(anatomyOf(f, 3)), `${k} ${v}`).not.toBe(plain);
      }
    for (const m of MARKS)
      expect(JSON.stringify(sound({ ...plainFace(), marks: [m] })), m).not.toBe(plain);
  });
  it('滑桿拉到兩頭都不會壞，五官還在臉裡面', () => {
    for (const k of NUMS)
      for (const v of [0, 100]) {
        const a = sound({ ...plainFace(), [k]: v });
        expect(a.at.eye).toBeLessThan(a.at.nose);
        expect(a.at.nose).toBeLessThan(a.at.mouth);
        expect(a.at.mouth).toBeLessThan(a.at.chin);
        expect(a.at.chin).toBeLessThan(FACE_H - 120);
      }
    expect(FACE_W).toBeLessThan(FACE_H);
  });
  it('同一個編號一樣；鬍子、皺紋真的多了線條', () => {
    expect(anatomyOf(plainFace(), 5)).toEqual(anatomyOf(plainFace(), 5));
    expect(anatomyOf(plainFace(), 5)).not.toEqual(anatomyOf(plainFace(), 6));
    const base = linesOf({ ...plainFace(), age: 0 });
    expect(linesOf({ ...plainFace(), age: 100 })).toBeGreaterThan(base + 10);
    expect(linesOf({ ...plainFace(), age: 0, beard: 'full' })).toBeGreaterThan(base + 300);
  });
  it('每個名字都有中文', () => {
    for (const k of PART_KEYS) {
      expect(PART_LABEL[k]).toBeTruthy();
      for (const v of PARTS[k]) expect(VALUE_LABEL[k][v], `${k} ${v}`).toBeTruthy();
    }
    for (const k of NUMS) expect(NUM_LABEL[k]).toBeTruthy();
    for (const m of MARKS) expect(MARK_LABEL[m]).toBeTruthy();
  });
});
describe('目擊者', () => {
  const face = initialDoc().face;
  it('記得 100% 而且印象普通時完全一樣', () => {
    for (let s = 1; s < 30; s++) {
      const seen = remember(face, { memory: 100, mood: 'plain' }, s);
      expect(seen).toEqual(face);
      expect(mistakes(face, seen)).toEqual([]);
    }
  });
  it('記得越不準，錯得越多', () => {
    const wrong = (memory: number) =>
      Array.from({ length: 60 }, (_, s) =>
        mistakes(face, remember(face, { memory, mood: 'plain' }, s + 1)),
      ).reduce((n, l) => n + l.length, 0);
    expect(wrong(90)).toBeLessThan(wrong(60));
    expect(wrong(60)).toBeLessThan(wrong(10));
  });
  it('害怕的人記得比較兇，有好感的人記得比較溫和；不會改到原本的臉', () => {
    const before = JSON.stringify(face);
    const [afraid, fond] = (['afraid', 'fond'] as const).map((mood) =>
      remember(face, { memory: 100, mood }, 1),
    );
    expect(afraid!.browTilt).toBeGreaterThan(face.browTilt);
    expect(afraid!.mouthCurve).toBeLessThan(face.mouthCurve);
    expect(fond!.mouthCurve).toBeGreaterThan(face.mouthCurve);
    expect(fond!.eyeSize).toBeGreaterThan(face.eyeSize);
    expect(JSON.stringify(face)).toBe(before);
  });
  it('證詞：每種零件都寫得通、同一個編號一樣', () => {
    for (let s = 1; s <= 80; s++)
      for (const mood of MOODS) {
        const f = randomFace(s);
        const t = testimony(f, mood, s);
        expect(t).toBe(testimony(f, mood, s));
        expect(t).not.toMatch(/undefined|，，|。。|，。|、。/);
        for (const m of remember(f, { memory: 0, mood }, s).marks) expect(MARKS).toContain(m);
        sound(f);
      }
  });
});
it('讀壞掉的檔；自己存的讀回來一樣', () => {
  const d = normalize({ face: { hair: '假髮', jaw: 999, marks: ['x', 'burn'] }, witnesses: 'x' });
  expect(PARTS.hair).toContain(d.face.hair);
  expect(d.face.jaw).toBe(100);
  expect(d.face.marks).toEqual(['burn']);
  expect(d.witnesses).toHaveLength(3);
  const own = initialDoc();
  expect(normalize(JSON.parse(JSON.stringify(own)))).toEqual(own);
});
