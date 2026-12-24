/** 插圖調整與消除：讀檔整理、設定怎麼套、檔名、簽名去白底、模型的輸入輸出 */
import { describe, expect, it } from 'vitest';
import { isPlainLook, lookOf, PLAIN_LOOK } from '@/core/image/develop';
import { outputNames } from '@/tools/illust-touchup/exporting';
import {
  fitLama,
  fromLamaOutput,
  LAMA_MODEL,
  LAMA_SIZE,
  modelSpec,
  toLamaInput,
} from '@/tools/illust-touchup/lama';
import {
  baseKey,
  currentOf,
  FIRST_LOOK,
  fileIds,
  type Item,
  initialDoc,
  normalize,
  planOf,
} from '@/tools/illust-touchup/model';
import { createPixelApi, lookFor } from '@/tools/illust-touchup/pixelApi';
import { PRESETS } from '@/tools/illust-touchup/presets';
import { whiteToClear } from '@/tools/illust-touchup/sign';
import { FAKE_LAMA_COLOR, fakeLamaModel } from '../helpers/onnx';

const item = (over: Partial<Item> = {}): Item => ({
  id: 'a',
  name: '圖.png',
  asset: 'asset-a',
  width: 100,
  height: 80,
  marks: [],
  patches: [],
  ...over,
});
const STATS = { low: 0.05, mid: 0.4, high: 0.9, color: 0.2 };

describe('illust-touchup：文件', () => {
  it('存了讀回來一樣；壞掉的值換成預設、範圍外的夾回來', () => {
    const doc = {
      ...initialDoc(),
      images: [
        item({
          marks: [{ m: 'a' as const, s: 12, p: [1, 2, 3, 4] }],
          patches: [{ asset: 'p1', x: 5, y: 6, width: 20, height: 10 }],
        }),
      ],
    };
    expect(normalize(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
    expect(normalize(null)).toEqual(initialDoc());
    const odd = normalize({
      images: [
        item(),
        item(),
        { id: 'x' },
        item({
          id: 'b',
          marks: [
            { m: 'a', s: 9, p: [1] },
            { m: 'r', s: 9999, p: [1, 2, 3] },
          ],
        }),
      ],
      look: { brightness: 900, glow: -5, contrast: 'x' },
      strength: '?',
      auto: 'none',
      sign: { size: 0, x: 4, color: 'red', font: 3 },
    });
    expect(odd.images.map((v) => v.id)).toEqual(['a', 'b']);
    expect(odd.images[1]!.marks).toEqual([{ m: 'r', s: 4000, p: [1, 2] }]);
    expect(odd.look).toMatchObject({ brightness: 100, glow: 0, contrast: FIRST_LOOK.contrast });
    expect(odd).toMatchObject({ strength: 'normal', auto: 'off' });
    expect(odd.sign).toMatchObject({ size: 1, x: 1, color: '#ffffff' });
  });

  it('用到的檔案、底圖的代號、目前這張', () => {
    const d = initialDoc();
    d.images = [
      item({ patches: [{ asset: 'p1', x: 0, y: 0, width: 1, height: 1 }] }),
      item({ id: 'b', asset: 'b' }),
    ];
    d.sign.image = { id: 's', name: 's', width: 1, height: 1 };
    expect(fileIds(d)).toEqual(['asset-a', 'p1', 'b', 's']);
    expect(baseKey(d.images[0]!)).toBe('asset-a|p1');
    expect(currentOf(d.images, 'b')?.id).toBe('b');
    expect(currentOf(d.images, '不見了')?.id).toBe('a');
    expect(currentOf([], null)).toBeNull();
  });

  it('弱、中、強整組乘上倍率；自動補正開著時不看滑桿', () => {
    const d = { ...initialDoc(), look: lookOf({ contrast: 40 }) };
    expect(lookFor(planOf(d, STATS)).contrast).toBe(40);
    expect(lookFor(planOf({ ...d, strength: 'light' }, STATS)).contrast).toBe(20);
    expect(lookFor(planOf({ ...d, strength: 'strong' }, STATS)).contrast).toBe(60);
    const auto = lookFor(planOf({ ...d, auto: 'soft', strength: 'strong' }, STATS));
    expect(auto).toEqual(lookFor(planOf({ ...d, auto: 'soft', look: PLAIN_LOOK }, STATS)));
    expect(auto.glow).toBeGreaterThan(0);
  });

  it('內建的組合：名字不重複、每一組都有改變', () => {
    expect(new Set(PRESETS.map((p) => p.name)).size).toBe(PRESETS.length);
    for (const p of PRESETS) expect(isPlainLook(p.look), p.name).toBe(false);
  });
});

describe('illust-touchup：檔名與簽名', () => {
  it('原檔名加上做了什麼；同名的加號碼', () => {
    const names = ['夜.png', '夜.jpg', 'A.b.webp', '.png'].map((name) => ({ name }));
    expect(outputNames(names, 'done')).toEqual(['夜_調整', '夜_調整_2', 'A.b_調整', '插圖_調整']);
    expect(outputNames(names.slice(0, 1), 'erased')).toEqual(['夜_消除']);
  });
  it('白底變透明、黑線留著、灰的半透明', () => {
    const p = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255, 128, 128, 128, 255]);
    whiteToClear(p);
    expect(p[3]).toBe(0);
    expect([...p.slice(4, 8)]).toEqual([0, 0, 0, 255]);
    expect(p[11]).toBeGreaterThan(90);
    expect(p[11]).toBeLessThan(180);
  });
});

describe('illust-touchup：AI 模型', () => {
  const [w, h] = [300, 200];
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) rgba.set([200, 100, 50, 255], i * 4);
  const mask = new Uint8Array(w * h);
  for (let y = 80; y < 120; y++) mask.fill(1, y * w + 130, y * w + 170);

  it('固定的版本與大小；測試可以換掉', () => {
    expect(LAMA_MODEL.url).toMatch(/\/resolve\/[0-9a-f]{40}\//);
    expect(LAMA_MODEL.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(modelSpec()).toBe(LAMA_MODEL);
  });

  it('等比縮放、剩下的用鏡射補滿；洞是 0、遮罩是 1', () => {
    expect(fitLama(w, h)).toEqual({ w: 512, h: 341 });
    const t = toLamaInput(rgba, mask, w, h);
    const N = LAMA_SIZE * LAMA_SIZE;
    const at = (c: number, x: number, y: number) => t[c * N + y * LAMA_SIZE + x]!;
    expect(at(0, 5, 5)).toBeCloseTo(200 / 255, 4);
    expect(at(2, 5, 500)).toBeCloseTo(50 / 255, 4);
    expect(at(3, 5, 5)).toBe(0);
    expect(at(0, 256, 170)).toBe(0);
    expect(at(3, 256, 170)).toBe(1);
  });

  it('輸出縮回原本的大小；不是數字就丟錯', () => {
    const N = LAMA_SIZE * LAMA_SIZE;
    const pred = new Float32Array(N * 3);
    pred.fill(1, 0, N);
    pred.fill(0.5, N, N * 2);
    const out = fromLamaOutput(pred, w, h);
    expect(out).toHaveLength(w * h * 3);
    expect([...out.slice(0, 3)]).toEqual([255, 127.5, 0]);
    pred[10] = Number.NaN;
    expect(() => fromLamaOutput(pred, w, h)).toThrow();
  });

  it('假模型從頭跑到尾：塗的地方換成模型畫的顏色，旁邊不變', async () => {
    const ort = await import('onnxruntime-web');
    ort.env.wasm.numThreads = 1;
    const session = await ort.InferenceSession.create(fakeLamaModel(), {
      executionProviders: ['wasm'],
    });
    const api = createPixelApi();
    const crop = { rgba, mask, width: w, height: h, edge: 6, match: false };
    const out = await session.run({
      input: new ort.Tensor('float32', api.lamaInput(crop), [1, 4, LAMA_SIZE, LAMA_SIZE]),
    });
    const done = api.lamaBlend(crop, out.output!.data as Float32Array);
    const p = (100 * w + 150) * 4;
    FAKE_LAMA_COLOR.forEach((v, c) => {
      expect(Math.abs(done[p + c]! - v * 255)).toBeLessThan(2);
    });
    expect([...done.slice(0, 4)]).toEqual([200, 100, 50, 255]);
    await session.release();
  }, 60_000);

  it('快速補圖：太大的縮小了算，大小不變', () => {
    const done = createPixelApi().patch(
      { rgba, mask, width: w, height: h, edge: 6, match: true },
      100,
    );
    expect(done).toHaveLength(w * h * 4);
    const p = (100 * w + 150) * 4;
    expect(Math.abs(done[p]! - 200)).toBeLessThan(3);
  });
});
