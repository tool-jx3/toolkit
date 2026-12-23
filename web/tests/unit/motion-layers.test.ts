/** 動態圖形編排（docs/refactor/specs/motion-layers.md）：存檔、時間、接得起來、變形、流光、範例、Lottie 檔 */
import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { assetFileInfo } from '@/core/assets';
import { FLOW_IDS, FLOW_PIXELS, paintFlow } from '@/tools/motion-layers/flow';
import { LottieError, lottieInfo, readLottieFile, tidyLottie } from '@/tools/motion-layers/lottie';
import * as m from '@/tools/motion-layers/model';
import {
  isLine,
  morph,
  OUTLINE_GROUPS,
  OUTLINE_IDS,
  outlineLabel,
  outlineOf,
  RING_POINTS,
} from '@/tools/motion-layers/outlines';
import { PRESET_GROUPS, PRESETS, presetDoc } from '@/tools/motion-layers/presets';
import {
  ARRANGES,
  ENTRY_IDS,
  entryPose,
  lookAt,
  MAX_STEPS,
  MAX_TIMES,
  MOVE_IDS,
  MOVES,
  mixHex,
  movePose,
  newMove,
  ORDERS,
  type Pose,
  poseAt,
  REST,
  ranks,
  type Step,
  slots,
} from '@/tools/motion-layers/rules';
import {
  ARRANGE_LABEL,
  BLEND_LABEL,
  ENTRY_LABEL,
  FLOW_LABEL,
  MOVE_LABEL,
  ORDER_LABEL,
  OUT_LABEL,
  STEP_LABEL,
} from '@/tools/motion-layers/strings';

const again = (v: unknown) => m.normalize(JSON.parse(JSON.stringify(v)));
const layer = (o: Partial<m.Layer> = {}, duration = 4) => m.newLayer('shape', 'l1', duration, o);
const near = (a: Pose, b: Pose) => {
  for (const [k, v] of Object.entries(a)) {
    const w = b[k as keyof Pose];
    if (typeof v === 'number') expect(v, k).toBeCloseTo(w as number, 6);
    else expect(v, k).toEqual(w);
  }
};
const step = (o: Partial<Step>): Step => ({
  id: 's1',
  at: 1,
  seconds: 1,
  ease: 'linear',
  bend: 0,
  ...o,
});

describe('存檔', () => {
  it('存了再讀回來一模一樣；每一種圖層都放上去也一樣', () => {
    expect(again(m.initialDoc())).toEqual(m.initialDoc());
    const ref = { id: 'a', name: '劍.png', width: 10, height: 20 };
    const full: m.MotionDoc = {
      ...m.initialDoc(),
      layers: m.KINDS.map((kind, i) =>
        m.newLayer(kind, `l${i + 1}`, 4, {
          image: ref,
          lottie: { ...ref, name: '光.json' },
          moves: MOVE_IDS.map(newMove),
          steps: [step({ x: 10, y: 20, size: 30, turn: 40, alpha: 50, color: '#123456' })],
        }),
      ),
    };
    const once = again(full);
    expect(again(once)).toEqual(once);
    expect(once.layers.map((l) => l.kind)).toEqual([...m.KINDS]);
    expect(once.layers[0]!.moves).toHaveLength(MOVE_IDS.length);
  });
  it.each([null, 'x', -1, 1e9, Number.NaN, [], {}, [null, 3, 'x', {}, { kind: 'no' }]])(
    '壞資料 %j 也整理成可以用的',
    (bad) => {
      const first = m.initialDoc();
      for (const raw of [
        bad,
        Object.fromEntries(Object.keys(first).map((k) => [k, bad])),
        { layers: [Object.fromEntries(Object.keys(layer()).map((k) => [k, bad]))] },
      ]) {
        const d = m.normalize(raw);
        expect(again(d)).toEqual(d);
        expect(Object.keys(d).sort()).toEqual(Object.keys(first).sort());
        for (const l of d.layers) expect(l.end).toBeGreaterThan(l.start);
      }
    },
  );
  it('圖層、變化有上限，代號不重複', () => {
    const d = m.normalize({
      layers: Array.from({ length: 50 }, () => ({
        ...layer(),
        steps: Array.from({ length: 20 }, () => step({ size: 5 })),
      })),
    });
    expect(d.layers).toHaveLength(m.MAX_LAYERS);
    expect(new Set(d.layers.map((l) => l.id)).size).toBe(m.MAX_LAYERS);
    expect(d.layers[0]!.steps).toHaveLength(MAX_STEPS);
    expect(new Set(d.layers[0]!.steps.map((s) => s.id)).size).toBe(MAX_STEPS);
  });
  it('圖層可以全部刪光，讀回來還是空的', () => {
    expect(m.normalize({ ...m.initialDoc(), layers: [] }).layers).toEqual([]);
  });
  it('改總長：跟到最後的一起拉長，縮短時不超出', () => {
    const d = m.initialDoc();
    d.layers = [
      layer({ start: 0, end: 4 }),
      layer({ start: 1, end: 2 }),
      layer({ start: 3, end: 3.5 }),
    ];
    m.setDuration(d, 6);
    expect(d.layers.map((l) => l.end)).toEqual([6, 2, 3.5]);
    m.setDuration(d, 1.5);
    expect(d.layers.map((l) => l.end)).toEqual([1.5, 1.5, 1.5]);
    for (const l of d.layers) expect(l.start).toBeLessThan(l.end);
  });
});

describe('有哪些', () => {
  it('每一種都有名字、不重複；四欄的格子最多五個字', () => {
    for (const [ids, label, max] of [
      [ENTRY_IDS, ENTRY_LABEL, 5],
      [ENTRY_IDS, OUT_LABEL, 5],
      [MOVE_IDS, MOVE_LABEL, 5],
      [FLOW_IDS, FLOW_LABEL, 5],
      [ORDERS, ORDER_LABEL, 9],
      [ARRANGES, ARRANGE_LABEL, 9],
      [m.BLENDS, BLEND_LABEL, 12],
      [OUTLINE_IDS, Object.fromEntries(OUTLINE_IDS.map((v) => [v, outlineLabel(v)])), 5],
    ] as [readonly string[], Record<string, string>, number][]) {
      const names = ids.map((v) => label[v]);
      expect(new Set(names).size).toBe(ids.length);
      for (const n of names) expect(n?.length, n).toBeLessThanOrEqual(max);
    }
    expect(Object.keys(STEP_LABEL)).toHaveLength(6);
  });
  it('數量和說明寫的一樣；圖形都有分組', () => {
    expect([ENTRY_IDS.length - 1, MOVE_IDS.length, FLOW_IDS.length]).toEqual([21, 13, 6]);
    expect([OUTLINE_IDS.length, PRESETS.length]).toEqual([68, 32]);
    expect(OUTLINE_GROUPS.flatMap((g) => g.ids).sort()).toEqual([...OUTLINE_IDS].sort());
  });
});

describe('時間', () => {
  it('登場走完剛好就位，退場一開始也是就位', () => {
    for (const id of ENTRY_IDS)
      for (const side of [1, -1] as const) near(entryPose(id, 1, 1, side, 3, 5), REST);
  });
  it('登場前、離開後都沒有東西；最後一個零件在離開的時間走完', () => {
    const l = layer({
      start: 1,
      end: 3,
      inKind: 'fade',
      inSeconds: 0.5,
      outKind: 'fade',
      outSeconds: 0.5,
      cascade: 0.2,
    });
    const at = (t: number, i: number) => poseAt(l, t, 4, i, 3, i * 0.2, 0.4, 1);
    expect(at(0.9, 0)).toBeNull();
    expect(at(1.1, 0)).not.toBeNull();
    expect(at(1.1, 1)).toBeNull();
    expect(at(2, 0)!.alpha).toBe(1);
    expect(at(2.7, 0)).toBeNull();
    expect(at(2.95, 2)!.alpha).toBeGreaterThan(0);
    expect(at(3, 2)).toBeNull();
  });
  it('「直接消失」又留到最後時，最後一刻還在', () => {
    const l = layer({ start: 0, end: 4, inKind: 'none', outKind: 'none' });
    expect(poseAt(l, 4, 4, 0, 1, 0, 0, 1)).toEqual(REST);
  });
  it('一直做的動作：走完整段回到起點，中間有動', () => {
    for (const id of MOVE_IDS)
      for (const times of [1, 3, MAX_TIMES]) {
        const v = { ...newMove(id), times };
        /* 虛線走了幾節：整數就是原來的樣子 */
        const end = movePose(v, times, 5);
        near({ ...end, march: end.march % 1 }, movePose(v, 0, 5));
        const start = JSON.stringify(movePose(v, 0, 5));
        const moved = [0.13, 0.31, 0.5, 0.77].some(
          (u) => JSON.stringify(movePose(v, u, 5)) !== start,
        );
        expect(moved, id).toBe(true);
      }
    expect(Object.keys(MOVES)).toHaveLength(MOVE_IDS.length);
  });
  it('順序：每個位置都有號碼，從頭、從尾、從中間、從兩邊', () => {
    expect(ranks(4, 'first', 1)).toEqual([0, 1, 2, 3]);
    expect(ranks(4, 'last', 1)).toEqual([3, 2, 1, 0]);
    const mid = ranks(5, 'center', 1);
    expect(mid[2]).toBe(0);
    expect(Math.max(...mid)).toBe(Math.max(mid[0]!, mid[4]!));
    expect(ranks(5, 'edges', 1)[2]).toBeGreaterThan(ranks(5, 'edges', 1)[0]!);
    expect(ranks(9, 'random', 4)).toEqual(ranks(9, 'random', 4));
    expect([...ranks(9, 'random', 4)].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });
  it('中途變化：開始前是原樣，走完是新的樣子，沒選的不變；接著下一個', () => {
    const base = layer({ x: 10, y: 20, size: 30, color: '#000000', shape: 'circle' });
    const list = [
      step({ x: 50, y: 20 }),
      step({ id: 's2', at: 3, size: 60, color: '#ffffff', shape: 'heart' }),
    ];
    expect(lookAt(base, list, 0.5)).toMatchObject({ x: 10, size: 30 });
    expect(lookAt(base, list, 1.5).x).toBeCloseTo(30);
    expect(lookAt(base, list, 2.5)).toMatchObject({ x: 50, y: 20, size: 30, color: '#000000' });
    const half = lookAt(base, list, 3.5);
    expect(half.size).toBeCloseTo(45);
    expect(half.toShape).toBe('heart');
    expect(lookAt(base, list, 9)).toMatchObject({ x: 50, size: 60, color: '#ffffff' });
    expect(lookAt(base, [step({ x: 50, y: 20, bend: 100 })], 1.5).y).not.toBeCloseTo(20);
    expect(mixHex('#000000', '#ffffff', 0)).toBe('#000000');
    expect(mixHex('#000000', '#ffffff', 1)).toBe('#ffffff');
  });
});

describe('圖形', () => {
  it('每一種都取成固定的點數，在自己的框裡', () => {
    for (const id of OUTLINE_IDS)
      for (const r of outlineOf(id).rings) {
        expect(r).toHaveLength(RING_POINTS * 2);
        for (const v of r) expect(Math.abs(v), id).toBeLessThanOrEqual(0.75);
      }
    expect(OUTLINE_IDS.filter(isLine)).toHaveLength(13);
  });
  it('任兩種之間都變得過去：頭尾是原本的圖形，中間沒有壞掉的數字', () => {
    for (const a of OUTLINE_IDS)
      for (const b of OUTLINE_IDS) {
        expect(morph(a, b, 0)).toBe(outlineOf(a));
        expect(morph(a, b, 1)).toBe(outlineOf(b));
        const mid = morph(a, b, 0.5);
        expect(mid.rings.length).toBe(
          Math.max(outlineOf(a).rings.length, outlineOf(b).rings.length),
        );
        expect(mid.rings.every((r) => r.every(Number.isFinite))).toBe(true);
      }
  });
  it('複製很多個：每一種排法都給足數量', () => {
    for (const how of ARRANGES)
      for (const n of [1, 5, m.MAX_COPIES]) {
        const list = slots(n, how, 100, true, 7);
        expect(list).toHaveLength(n);
        for (const s of list) expect(Object.values(s).every(Number.isFinite)).toBe(true);
      }
  });
});

describe('流光', () => {
  it.each([...FLOW_IDS])('%s：流動一輪回到起點，中間有動，不透明', (id) => {
    const [w, h] = [48, 27];
    const look = {
      id,
      colors: ['#101030', '#4060ff', '#ffffff'] as const,
      cells: 8,
      shine: 0.6,
      seed: 3,
    };
    const at = (phase: number) => {
      const d = new Uint8ClampedArray(w * h * 4);
      paintFlow(d, w, h, w / h, look, phase);
      return d;
    };
    const first = at(0);
    const back = at(3);
    let far = 0;
    for (let i = 0; i < first.length; i++) far = Math.max(far, Math.abs(first[i]! - back[i]!));
    expect(far).toBeLessThanOrEqual(1);
    expect(at(0.5)).not.toEqual(first);
    expect(first.every((v, i) => i % 4 !== 3 || v === 255)).toBe(true);
    expect(FLOW_PIXELS[id]).toBeGreaterThan(0);
  });
});

describe('範例', () => {
  it('每一個都存得起來、分在有的組、名字不重複', () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
    expect(new Set(PRESETS.map((p) => p.name)).size).toBe(PRESETS.length);
    for (const p of PRESETS) {
      expect(PRESET_GROUPS).toContain(p.group);
      const d = presetDoc(p);
      expect(again(d), p.id).toEqual(d);
      expect(d.layers.length).toBeGreaterThan(0);
    }
  });
});

describe('Lottie 檔', () => {
  const good = {
    v: '5.7.0',
    fr: 30,
    ip: 0,
    op: 60,
    w: 200,
    h: 100,
    layers: [],
    assets: [] as unknown[],
  };
  it('看得出是不是 Lottie，讀得到大小與長度', () => {
    expect(lottieInfo(good)).toEqual({ width: 200, height: 100, seconds: 2 });
    for (const bad of [
      null,
      [],
      {},
      { ...good, fr: 0 },
      { ...good, layers: null },
      { ...good, w: 1e9 },
      { ...good, op: 0 },
    ])
      expect(() => lottieInfo(bad)).toThrow(LottieError);
  });
  it('不連到外面：沒內嵌的圖換成空白並回報，字型的網址拿掉', () => {
    const { data, missing } = tidyLottie({
      ...good,
      assets: [
        { id: 'a', p: 'x.png', u: 'https://example.com/' },
        { id: 'b', p: 'data:image/png;base64,AAAA', u: 'https://example.com/', e: 0 },
        { id: 'c', p: 'data:image/svg+xml;base64,AAAA', u: '' },
        { id: 'd', layers: [] },
      ],
      fonts: { list: [{ fName: 'A', fPath: 'https://example.com/a.css', origin: 1 }] },
    });
    expect(missing).toBe(2);
    expect(JSON.stringify(data)).not.toContain('example.com');
    expect(JSON.stringify(data)).toContain('data:image/png;base64,AAAA');
  });
  it('.json 與 .lottie（壓縮檔）都讀得到；別的檔案說清楚', async () => {
    const text = JSON.stringify(good);
    expect((await readLottieFile(new Blob([text]))).info.seconds).toBe(2);
    const zip = (name: string) => new Blob([zipSync({ [name]: strToU8(text) }) as BlobPart]);
    expect((await readLottieFile(zip('animations/one.json'))).info.width).toBe(200);
    await expect(readLottieFile(zip('other.json'))).rejects.toThrow('找不到動畫');
    await expect(readLottieFile(new Blob(['hello']))).rejects.toThrow('不是 Lottie');
  });
  it('放進資產庫時認得是 JSON', () => {
    expect(assetFileInfo(strToU8('{"v":"5"}'))).toEqual({ ext: 'json', mime: 'application/json' });
  });
});
