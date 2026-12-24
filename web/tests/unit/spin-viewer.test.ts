import { describe, expect, it } from 'vitest';
import { PRESET_BY_ID } from '../../src/tools/chara-prompt/presets';
import { fillOrder, nearest, stageOf } from '../../src/tools/spin-viewer/art';
import { inOrder, turnEnd } from '../../src/tools/spin-viewer/film';
import {
  CAST,
  framePlan,
  initialDoc,
  normalize,
  type SpinDoc,
  solidPlan,
} from '../../src/tools/spin-viewer/model';
import { peopleIn } from '../../src/tools/spin-viewer/pictures';
import { mountSpin } from '../../src/tools/spin-viewer/player';
import {
  buildSolid,
  type Plane,
  renderSolid,
  type SolidLook,
} from '../../src/tools/spin-viewer/solid';
import { paintSpin, spinRules } from '../../src/tools/spin-viewer/spin';

const RING = { count: 72, lo: 0, hi: 360, loop: true };
const SWING = { count: 9, lo: -40, hi: 40, loop: false };

describe('轉圈的規則', () => {
  it('每一張剛好在自己的角度，中間是兩張各占多少', () => {
    const r = spinRules(RING);
    for (let i = 0; i < 72; i++) expect(r.at(i * 5, true)).toMatchObject({ a: i, t: 0 });
    const half = r.at(2.5, true);
    expect(half).toMatchObject({ a: 0, b: 1 });
    expect(half.t).toBeCloseTo(0.5);
    expect(r.at(2.4, false)).toMatchObject({ a: 0, b: 0, t: 0 });
    expect(r.at(2.6, false)).toMatchObject({ a: 1, b: 1, t: 0 });
  });
  it('最後一張接回第一張；左右擺到底就停', () => {
    const r = spinRules(RING);
    expect(r.at(357.5, true)).toMatchObject({ a: 71, b: 0 });
    expect(r.keep(-10)).toBe(350);
    expect(r.toward(350, 10)).toBe(20);
    const s = spinRules(SWING);
    expect(s.keep(90)).toBe(40);
    expect(s.at(40, true)).toMatchObject({ a: 8, b: 8 });
    expect(s.toward(-40, 40)).toBe(80);
  });
  it('自動轉：一輪回到原地，手動轉過的角度接得下去', () => {
    const r = spinRules(RING);
    expect(r.auto(1)).toBeCloseTo(0);
    expect(r.auto(r.phaseOf(123))).toBeCloseTo(123);
    const s = spinRules(SWING);
    expect(s.auto(0)).toBeCloseTo(0);
    expect(s.auto(0.25)).toBeCloseTo(40);
    expect(s.auto(0.75)).toBeCloseTo(-40);
    for (const back of [false, true]) expect(s.auto(s.phaseOf(17, back))).toBeCloseTo(17);
  });
  it('方向的名字與按鈕', () => {
    const r = spinRules(RING);
    expect(r.jumps.map((j) => j.label)).toEqual([
      '正面',
      '朝右前',
      '朝右',
      '朝右後',
      '背面',
      '朝左後',
      '朝左',
      '朝左前',
    ]);
    expect(r.name(359)).toBe('正面');
    expect(r.name(92)).toBe('朝右');
    expect(spinRules({ ...SWING, lo: -45, hi: 45 }).jumps.map((j) => j.label)).toEqual([
      '朝左前',
      '正面',
      '朝右前',
    ]);
  });
  it('放進網頁的函式沒有用到外面的東西', () => {
    for (const f of [spinRules, paintSpin, mountSpin]) {
      const text = f.toString();
      expect(text).not.toMatch(/__vi_import|_vi_import|import\(/);
    }
    /* 重新組起來也一樣 */
    const again = new Function(`return (${spinRules.toString()})`)() as typeof spinRules;
    expect(again(RING).at(12, true)).toEqual(spinRules(RING).at(12, true));
  });
});

const frames = (n: number, over: Partial<SpinDoc['frames']> = {}): SpinDoc => {
  const d = initialDoc();
  d.frames = {
    ...d.frames,
    list: Array.from({ length: n }, (_, i) => ({ id: `f${i}`, name: '', width: 10, height: 20 })),
    ...over,
  };
  return d;
};
describe('每一張的角度', () => {
  it('立體：整圈從正面開始；左右擺中間一定有正面', () => {
    expect(solidPlan({ count: '36', range: 'full', swing: 45 }).picks.slice(0, 3)).toEqual([
      0, 10, 20,
    ]);
    const s = solidPlan({ count: '72', range: 'swing', swing: 45 });
    expect(s.picks).toHaveLength(19);
    expect(s.picks[9]).toBe(0);
    expect([s.picks[0], s.picks.at(-1)]).toEqual([-45, 45]);
  });
  it('影片：從正面那張排起，反過來轉就倒著排', () => {
    expect(framePlan(frames(6, { first: 2 })).picks).toEqual([2, 3, 4, 5, 0, 1]);
    expect(framePlan(frames(6, { first: 2, flip: true })).picks).toEqual([2, 1, 0, 5, 4, 3]);
  });
  it('影片：不到一圈就不接起來，正面還是 0 度', () => {
    const p = framePlan(frames(7, { first: 2, turn: 180 }));
    expect(p).toMatchObject({ lo: -60, hi: 120, loop: false });
    expect(p.picks).toEqual([0, 1, 2, 3, 4, 5, 6]);
    const f = framePlan(frames(7, { first: 2, turn: 180, flip: true }));
    expect(f).toMatchObject({ lo: -120, hi: 60 });
    expect(f.picks).toEqual([6, 5, 4, 3, 2, 1, 0]);
  });
  it('影片：左右擺只拿正面旁邊的', () => {
    const d = frames(36);
    d.range = 'swing';
    d.swing = 30;
    expect(framePlan(d)).toMatchObject({ lo: -30, hi: 30, loop: false });
    expect(framePlan(d).picks).toEqual([33, 34, 35, 0, 1, 2, 3]);
  });
  it('做的順序：先正面，每一張剛好一次', () => {
    for (const n of [1, 2, 7, 72]) {
      const list = fillOrder(n, n >> 2);
      expect(list[0]).toBe(n >> 2);
      expect([...list].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i));
    }
    expect(nearest([null, 'a', null, null], 3, true)).toBe('a');
    expect(nearest([null, null], 0, true)).toBeNull();
  });
  it('角色放在畫面中間，腳下留位置給影子', () => {
    const { width, box } = stageOf(300, 900, 720);
    expect(box.x * 2 + box.w).toBeCloseTo(width);
    expect(box.y + box.h).toBeLessThan(720);
    expect(width % 2).toBe(0);
  });
});

describe('找轉完一圈的地方', () => {
  const wave = (n: number, period: number) =>
    Array.from({ length: n }, (_, i) => 40 * Math.abs(Math.sin((i / period) * Math.PI)));
  it('離開再回來的第一個低點', () => {
    expect(turnEnd(wave(49, 30))).toBe(30);
    expect(turnEnd(wave(49, 20))).toBe(20);
  });
  it('快轉回來時已經很像，不會太早停', () => {
    expect(turnEnd([0, 3, 90, 100, 100, 95, 6, 4, 1, 0, 2, 5, 90])).toBe(9);
  });
  it('背面和正面差不多的人，不會把背面當成轉完一圈', () => {
    expect(turnEnd([0, 1.9, 8.8, 14.7, 20.5, 12.4, 6.9, 3.5, 6.9, 12.4, 20.4, 12, 5.8, 1.9])).toBe(
      13,
    );
  });
  it('整段剛好一圈：最後一格', () => {
    expect(turnEnd(wave(49, 48))).toBe(48);
  });
  it('沒有轉回來、整段不動：找不到', () => {
    expect(turnEnd(wave(30, 48))).toBe(-1);
    expect(turnEnd([0, 0, 0, 0])).toBe(-1);
  });
  it('檔名照數字排', () => {
    const f = (name: string) => ({ name }) as File;
    expect(inOrder([f('角度10.png'), f('角度2.png'), f('角度1.png')]).map((v) => v.name)).toEqual([
      '角度1.png',
      '角度2.png',
      '角度10.png',
    ]);
  });
});

describe('切開三視圖', () => {
  const columns = (w: number, ...runs: [number, number, number][]) => {
    const full = new Array<number>(w).fill(0);
    for (const [a, b, v] of runs) for (let x = a; x < b; x++) full[x] = v;
    return full;
  };
  it('三個人', () => {
    const people = [
      [40, 140, 300],
      [220, 280, 300],
      [360, 460, 300],
    ] as [number, number, number][];
    expect(peopleIn(columns(500, ...people), 400)).toEqual(people.map(([a, b]) => [a, b]));
  });
  it('手上拿的東西併進旁邊的人，灰塵不算', () => {
    const full = columns(500, [40, 140, 300], [146, 152, 60], [300, 400, 300], [470, 472, 3]);
    expect(peopleIn(full, 400)).toEqual([
      [40, 152],
      [300, 400],
    ]);
  });
});

/** 寬 40、高 90 的長方形，左半和右半不同顏色 */
function plate(w: number, h: number, left: number[], right = left): Plane {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) data.set([...(x < w / 2 ? left : right), 255], (y * w + x) * 4);
  return { width: w, height: h, data };
}
const LOOK: SolidLook = { thick: 0.6, axis: 0, rear: 'fill', shade: 0.35 };
const at = (p: Plane, x: number, y: number) => [
  ...p.data.slice((y * p.width + x) * 4, (y * p.width + x) * 4 + 4),
];
const wide = (p: Plane, y: number) => {
  let n = 0;
  for (let x = 0; x < p.width; x++) if (p.data[(y * p.width + x) * 4 + 3]! > 128) n++;
  return n;
};
describe('把立繪鼓成立體', () => {
  const RED = [220, 60, 60];
  const YELLOW = [230, 210, 70];
  const GREEN = [60, 180, 90];
  const BLUE = [70, 90, 210];
  const three = buildSolid(
    {
      front: plate(40, 90, RED, YELLOW),
      side: plate(24, 90, GREEN),
      back: plate(40, 90, BLUE),
    },
    LOOK,
  );
  it('剛好對著的角度就是原圖', () => {
    const p = renderSolid(three, 0);
    const c = p.width / 2;
    expect(at(p, c - 10, 45)).toEqual([...RED, 255]);
    expect(at(p, c + 10, 45)).toEqual([...YELLOW, 255]);
    expect(wide(p, 45)).toBeGreaterThanOrEqual(39);
    expect(wide(p, 45)).toBeLessThanOrEqual(41);
    expect(at(renderSolid(three, 180), c, 45)).toEqual([...BLUE, 255]);
    expect(at(renderSolid(three, 90), c, 45)).toEqual([...GREEN, 255]);
    expect(at(renderSolid(three, 270), c, 45)).toEqual([...GREEN, 255]);
  });
  it('側面的寬度照側面的圖', () => {
    const n = wide(renderSolid(three, 90), 45);
    expect(n).toBeGreaterThanOrEqual(22);
    expect(n).toBeLessThanOrEqual(26);
  });
  it('臉往畫面右邊轉：原本在左邊的顏色轉到中間來', () => {
    const p = renderSolid(three, 40);
    const [r, , b] = at(p, p.width / 2, 45);
    expect(r).toBeGreaterThan(120);
    expect(b).toBeLessThan(120);
  });
  it('只有正面：越厚側面越寬，背後不會出現正面的花紋', () => {
    const front = plate(40, 90, RED);
    for (let y = 30; y < 60; y++)
      for (let x = 14; x < 26; x++) front.data.set([20, 20, 20, 255], (y * 40 + x) * 4);
    const thin = buildSolid({ front }, { ...LOOK, thick: 0.3 });
    const fat = buildSolid({ front }, { ...LOOK, thick: 1 });
    expect(wide(renderSolid(fat, 90), 45)).toBeGreaterThan(wide(renderSolid(thin, 90), 45) + 6);
    const back = renderSolid(thin, 180);
    expect(at(back, back.width / 2, 45)[0]).toBeGreaterThan(180);
    const same = renderSolid(buildSolid({ front }, { ...LOOK, rear: 'same' }), 180);
    expect(at(same, same.width / 2, 45)[0]).toBeLessThan(60);
  });
  it('每個角度一樣大，角色不會被切到', () => {
    for (const yaw of [0, 33, 77, 140, 225, 310]) {
      const p = renderSolid(three, yaw);
      expect([p.width, p.height]).toEqual([three.reach * 2, 90]);
      expect(at(p, 0, 45)[3]).toBeLessThan(200);
    }
  });
});

describe('文件', () => {
  it('壞掉的檔案補成能用的', () => {
    expect(normalize(null)).toEqual(initialDoc());
    const d = normalize({
      who: '沒有這個人',
      solid: { thick: 9999, faces: 3 },
      frames: { list: [{ id: 'a', width: 1, height: 1 }, 5], first: 99, crop: { w: 0 } },
      faces: [{ id: 'x', name: '笑' }, { id: 'x' }],
      count: 7,
    });
    expect(d.who).toBe('lady-detective');
    expect(d.solid.thick).toBe(150);
    expect(d.count).toBe('72');
    expect(d.frames.crop).toBeNull();
    expect(d.frames.first).toBe(Math.max(0, d.frames.list.length - 1));
    expect(new Set(d.faces.map((f) => f.id)).size).toBe(2);
    expect(normalize(d)).toEqual(d);
  });
  it('內建的人物都在角色提示詞裡', () => {
    for (const id of CAST) expect(PRESET_BY_ID.get(id)?.chara.name, id).toBeTruthy();
  });
});
