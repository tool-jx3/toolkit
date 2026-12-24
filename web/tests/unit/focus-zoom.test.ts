/** 集中線放大動畫：資料整理、時間、鏡頭、集中線、文字、聲音、現成的效果 */
import { describe, expect, it } from 'vitest';
import { linePolys } from '@/tools/focus-zoom/lines';
import {
  type FocusZoomDoc,
  frameSize,
  initialDoc,
  LINES,
  MAX_HITS,
  MAX_ROWS,
  normalize,
} from '@/tools/focus-zoom/model';
import { cameraOf, captionAt, planOf, share, shotAt } from '@/tools/focus-zoom/motion';
import { applyPreset, PRESETS } from '@/tools/focus-zoom/presets';
import { hitTrack, RATE, repeatHits } from '@/tools/focus-zoom/sound';
import { S } from '@/tools/focus-zoom/strings';

const doc = (over: Partial<FocusZoomDoc> = {}): FocusZoomDoc => ({ ...initialDoc(), ...over });
const preset = (id: string) => {
  const d = initialDoc();
  applyPreset(d, PRESETS.find((p) => p.id === id)!);
  return d;
};
const image = (width: number, height: number) => ({ id: 'x', name: 'x.png', width, height });

describe('資料', () => {
  it('存了讀回來一模一樣', () => {
    for (const p of PRESETS) {
      const d = preset(p.id);
      expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    }
  });
  it('壞資料整理成可以用的', () => {
    for (const bad of [null, 3, [], { font: 7, image: 'x' }])
      expect(normalize(bad)).toEqual(initialDoc());
    const d = normalize({ hits: 99, zoom: 1, line: 'nope', text: `${'字\n'.repeat(20)}`, gap: 0 });
    expect(d.hits).toBe(MAX_HITS);
    expect(d.zoom).toBe(110);
    expect(d.line).toBe('sharp');
    expect(d.text.split('\n')).toHaveLength(MAX_ROWS);
    expect(d.gap).toBe(10);
  });
  it('畫面大小：照圖的比例、固定比例，寬高都是偶數；太細長的收一點', () => {
    expect(frameSize(doc())).toEqual({ width: 720, height: 720 });
    expect(frameSize(doc({ image: image(1600, 900) }))).toEqual({ width: 720, height: 406 });
    expect(frameSize(doc({ image: image(1600, 900), ratio: '9:16' }))).toEqual({
      width: 406,
      height: 720,
    });
    const thin = frameSize(doc({ image: image(100, 4000) }));
    expect(thin.height / thin.width).toBeLessThan(2.7);
    for (const v of Object.values(thin)) expect(v % 2).toBe(0);
  });
});

describe('拉近', () => {
  it('時間：第一下之前、每一下之間、最後停住、縮回去', () => {
    expect(planOf(doc({ hits: 3, lead: 20, gap: 50, hold: 100 }))).toEqual({
      hits: [0.2, 0.7, 1.2],
      back: 2.2,
      duration: 2.2,
    });
    expect(planOf(doc({ hits: 1, lead: 0, hold: 100, end: 'back' })).duration).toBeCloseTo(1.3);
    expect(planOf(doc({ move: 'slow', lead: 0, slow: 200, hold: 50 }))).toMatchObject({
      hits: [],
      duration: 2.5,
    });
    expect(planOf(doc({ move: 'still', hold: 80, end: 'back' })).duration).toBe(0.8);
  });
  it('一下比一下近，停住時差不多是設定的倍數', () => {
    for (const grow of ['even', 'last', 'first'] as const)
      for (const snap of ['punch', 'bounce', 'cut'] as const) {
        const d = doc({ grow, snap, hits: 4, zoom: 300, hold: 200 });
        const plan = planOf(d);
        const rests = plan.hits.map((h) => shotAt(d, plan, h + d.gap / 100 - 0.01, 720).zoom);
        expect(shotAt(d, plan, 0, 720).zoom).toBe(1);
        for (let i = 1; i < rests.length; i++) expect(rests[i]!).toBeGreaterThan(rests[i - 1]!);
        expect(rests.at(-1)!).toBeGreaterThan(2.95);
        expect(rests.at(-1)!).toBeLessThan(3.4);
      }
    expect([share(1, 2, 'last'), share(1, 2, 'even'), share(1, 2, 'first')]).toEqual([
      0.25, 0.5, 0.75,
    ]);
  });
  it('線在第一下才出現；「還沒拉近就有線」時一開始就有；縮回去時消失', () => {
    const plan = planOf(doc({ end: 'back' }));
    const at = (over: Partial<FocusZoomDoc>, t: number) =>
      shotAt(doc({ end: 'back', ...over }), plan, t, 720).lines;
    expect(at({}, 0)).toBe(0);
    expect(at({ early: true }, 0)).toBeGreaterThan(0.5);
    expect(at({}, plan.hits[2]!)).toBe(1);
    expect(at({}, plan.duration)).toBeCloseTo(0);
  });
  it('只有最後一下變黑白；歪頭可以一下左一下右', () => {
    const d = doc({ gray: true, tilt: 10, swing: true, hits: 3 });
    const plan = planOf(d);
    const end = (i: number) => shotAt(d, plan, plan.hits[i]! + 0.45, 720);
    expect([end(0).gray, end(1).gray, end(2).gray]).toEqual([false, false, true]);
    expect(end(1).tilt).toBeLessThan(0);
    expect(end(2).tilt).toBeGreaterThan(0);
  });
  it('鏡頭不會拍到畫面外面，歪著、震著、對準角落也一樣', () => {
    for (const [w, h] of [
      [720, 720],
      [720, 406],
      [406, 720],
    ] as const)
      for (const zoom of [1, 1.2, 3])
        for (const tilt of [0, 0.2, -0.5])
          for (const [ax, ay] of [
            [0, 0],
            [1, 0.3],
            [0.5, 0.5],
          ] as const) {
            const aim = { x: ax * w, y: ay * h };
            const cam = cameraOf(w, h, aim, { zoom, tilt, shakeX: 14, shakeY: -9 });
            for (const [sx, sy] of [
              [-w / 2, -h / 2],
              [w / 2, -h / 2],
              [-w / 2, h / 2],
              [w / 2, h / 2],
            ] as const) {
              /* 畫面的角落對回還沒拉近的畫面 */
              const x = cam.x + (sx * Math.cos(-tilt) - sy * Math.sin(-tilt)) / cam.zoom;
              const y = cam.y + (sx * Math.sin(-tilt) + sy * Math.cos(-tilt)) / cam.zoom;
              expect(x).toBeGreaterThan(-0.01);
              expect(x).toBeLessThan(w + 0.01);
              expect(y).toBeGreaterThan(-0.01);
              expect(y).toBeLessThan(h + 0.01);
            }
          }
  });
  it('沒拉近時集中線的中心就在對準的地方；拉近後往畫面中間靠', () => {
    const still = { tilt: 0, shakeX: 0, shakeY: 0 };
    const near = cameraOf(700, 700, { x: 210, y: 350 }, { zoom: 1, ...still });
    expect(near.focusX).toBeCloseTo(210);
    const far = cameraOf(700, 700, { x: 210, y: 350 }, { zoom: 4, ...still });
    expect(far.focusX).toBeCloseTo(350);
  });
});

describe('集中線', () => {
  const spec = { w: 640, h: 360, x: 200, y: 180, amount: 1, width: 1, hole: 0.74 };
  it('每一種都畫得出來、數字都正常、同樣的種子一樣', () => {
    for (const kind of LINES) {
      const a = linePolys({ ...spec, kind, seed: 3 });
      expect(a.length > 0).toBe(kind !== 'none');
      expect(a.flat().every(Number.isFinite)).toBe(true);
      expect(linePolys({ ...spec, kind, seed: 3 })).toEqual(a);
      if (kind !== 'none') expect(linePolys({ ...spec, kind, seed: 4 })).not.toEqual(a);
    }
  });
  it('極端的設定也正常', () => {
    for (const kind of LINES)
      for (const [amount, width, hole] of [
        [0.05, 0.3, 0.2],
        [2.5, 3, 1.6],
      ] as const)
        for (const [x, y] of [
          [0, 0],
          [640, 360],
        ] as const)
          expect(
            linePolys({ ...spec, kind, amount, width, hole, x, y, seed: 1 })
              .flat()
              .every(Number.isFinite),
          ).toBe(true);
  });
  it('中間留空：細線的尖端都在留空的外面', () => {
    const tips = linePolys({ ...spec, kind: 'sharp', seed: 1 }).map((p) =>
      Math.hypot(p[0]! - 200, p[1]! - 180),
    );
    /* 短邊方向留空最小：(360 × 0.55 + 360 × 0.45) ÷ 2 × 0.74 × 0.86 */
    expect(Math.min(...tips)).toBeGreaterThan(360 * 0.5 * 0.74 * 0.85);
  });
});

describe('文字與聲音', () => {
  it('一直都在、最後一下、一下一行', () => {
    const d = doc({ text: '兇手\n就是\n你！', hits: 3, lead: 20, gap: 50 });
    const plan = planOf(d);
    const said = (when: FocusZoomDoc['when'], t: number) =>
      captionAt({ ...d, when }, plan, t)?.text ?? null;
    expect(said('always', 0)).toBe(d.text);
    expect(said('last', 1.1)).toBeNull();
    expect(said('last', 1.2)).toBe(d.text);
    expect([0, 0.3, 0.8, 1.5].map((t) => said('each', t))).toEqual([null, '兇手', '就是', '你！']);
    expect(captionAt(doc({ text: ' ' }), plan, 1)).toBeNull();
  });
  it('一下一行：行數比次數多時，最後一下放上剩下的；比較少時停在最後一行', () => {
    const plan = planOf(doc({ hits: 2, lead: 0, gap: 50 }));
    const said = (text: string, t: number) =>
      captionAt({ text, when: 'each', move: 'hits' }, plan, t)!.text;
    expect(said('一\n二\n三', 0.1)).toBe('一');
    expect(said('一\n二\n三', 0.6)).toBe('二\n三');
    expect(said('一', 0.6)).toBe('一');
  });
  it('不是一下一下拉近時，字一直都在', () => {
    const d = doc({ text: '好', when: 'last', move: 'slow' });
    expect(captionAt(d, planOf(d), 0)?.text).toBe('好');
  });
  it('聲音：打中的那一刻最大聲、不會爆音、連播時每一輪都有', () => {
    expect(hitTrack('none', [0.2], 1)).toBeNull();
    expect(hitTrack('drum', [], 1)).toBeNull();
    const loud = (c: Float32Array, from: number, to: number) => {
      let m = 0;
      for (let i = Math.round(from * RATE); i < Math.round(to * RATE); i++)
        m = Math.max(m, Math.abs(c[i]!));
      return m;
    };
    for (const kind of ['drum', 'crash', 'whoosh'] as const) {
      const hits = repeatHits([0.5], 1.5, 2);
      expect(hits).toEqual([0.5, 2]);
      const pcm = hitTrack(kind, hits, 3, 1)!;
      const c = pcm.channels[0]!;
      expect(c).toHaveLength(3 * RATE);
      expect(c.every((v) => Number.isFinite(v) && Math.abs(v) < 0.9)).toBe(true);
      expect(loud(c, 0.5, 0.6)).toBeGreaterThan(0.3);
      expect(loud(c, 2, 2.1)).toBeGreaterThan(0.3);
      /* 連播的每一輪一樣大聲 */
      expect(loud(c, 2, 2.1) / loud(c, 0.5, 0.6)).toBeCloseTo(1, 1);
      expect(loud(c, 0, 0.25)).toBeLessThan(0.01);
      expect(Math.abs(c.at(-1)!)).toBeLessThan(1e-6);
    }
  });
});

describe('現成的效果', () => {
  it('不動圖、畫面、對準的地方；自己打的字留著，套來的字會換掉', () => {
    const d = doc({ image: image(300, 200), ratio: '9:16', aimX: 12, aimY: 88, long: 480 });
    applyPreset(d, PRESETS.find((p) => p.id === 'fumble')!);
    expect(d.text).toBe('大失敗');
    applyPreset(d, PRESETS.find((p) => p.id === 'critical')!);
    expect(d.text).toBe('大成功！');
    applyPreset(d, PRESETS.find((p) => p.id === 'three')!);
    expect(d.text).toBe('');
    d.text = '我自己的話';
    applyPreset(d, PRESETS.find((p) => p.id === 'fumble')!);
    expect(d.text).toBe('我自己的話');
    expect(d).toMatchObject({ ratio: '9:16', aimX: 12, aimY: 88, long: 480 });
    expect(d.image?.width).toBe(300);
  });
  it('代號不重複；用說明', () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
    expect(S.usage.length).toBeGreaterThan(4);
  });
});
