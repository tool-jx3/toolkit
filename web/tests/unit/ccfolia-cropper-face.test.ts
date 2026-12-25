/**
 * 立繪裁切器的臉部對齊（規格 1.7、3.6；參考 retzrs-ops/portrait-cutter `c198848`）：
 * 預設集、導引的範圍、臉的位置 ↔ 圖在框裡的位置、輸出的配置與取整、空白處的顏色、批次時每一張的臉一樣大、位置一致。
 * 輸出的數字例子照原作的單元測試（tests/test_core.py）的情境另外算過。
 */
import { describe, expect, it } from 'vitest';
import {
  CUSTOM_SIZE,
  clampGuide,
  DEFAULT_FACE_SETTINGS,
  EYE_AT,
  enlarges,
  eyeLine,
  FACE_PRESETS,
  type FaceGuide,
  type FaceMark,
  type FaceView,
  faceFromView,
  facePlan,
  faceStageLayout,
  fillBehind,
  guideOf,
  hexRgb,
  isDefaultGuide,
  markFromPoints,
  outputSize,
  panView,
  placePiece,
  roundHalfEven,
  sanitizeFaceSettings,
  scaleToSlider,
  setGuideValue,
  sliderToScale,
  viewFromFace,
  viewOf,
  wheelFactor,
  wholeImageView,
  zoomViewAt,
} from '@/tools/portrait-size/ccfolia-cropper/face';
import { type FaceJob, renderFaceOutput } from '@/tools/portrait-size/ccfolia-cropper/process';
import ref from './fixtures/lanczos-pillow.json';

const g = (top: number, chin: number, cx = 50, width = 78): FaceGuide => ({ top, chin, cx, width });

/** 原圖的一點 → 輸出的位置 */
const toOut = (v: FaceView, out: { width: number; height: number }, x: number, y: number) => ({
  x: (x - v.cx) * v.scale + out.width / 2,
  y: (y - v.cy) * v.scale + out.height / 2,
});

/** 純色的 w × h 圖 */
function solid(w: number, h: number, rgba: [number, number, number, number]) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < data.length; i += 4) data.set(rgba, i);
  return { data, width: w, height: h };
}

function job(
  src: { data: Uint8ClampedArray<ArrayBuffer>; width: number; height: number },
  out: { width: number; height: number },
  view: FaceView,
  background: [number, number, number] | null = null,
): FaceJob {
  return {
    source: src,
    plan: facePlan(src, out, view),
    width: out.width,
    height: out.height,
    effects: null,
    background,
  };
}

const px = (img: { data: ArrayLike<number>; width: number }, x: number, y: number) => {
  const i = (y * img.width + x) * 4;
  return [img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]];
};

describe('臉部對齊：預設集與導引', () => {
  it('八個尺寸（數值照原作），最後一個是自訂；頭頂在下巴上方', () => {
    expect(FACE_PRESETS.map((p) => [p.key, p.width, p.height, p.guide.top, p.guide.chin])).toEqual([
      ['icon-256', 256, 256, 10, 75],
      ['square-512', 512, 512, 10, 72],
      ['square-1024', 1024, 1024, 10, 72],
      ['portrait-3-4', 768, 1024, 10, 42],
      ['portrait-2-3', 800, 1200, 10, 38],
      ['portrait-9-16', 720, 1280, 8, 32],
      ['landscape-4-3', 1024, 768, 12, 60],
      ['custom', 800, 800, 12, 55],
    ]);
    for (const p of FACE_PRESETS) {
      expect(p.guide.cx).toBe(50);
      expect(p.guide.width).toBe(78);
      expect(p.guide.top).toBeLessThan(p.guide.chin);
    }
    expect(new Set(FACE_PRESETS.map((p) => p.key)).size).toBe(FACE_PRESETS.length);
  });

  it('眼睛的線在頭頂到下巴的 45%', () => {
    expect(EYE_AT).toBe(0.45);
    expect(eyeLine(g(10, 75))).toBeCloseTo(39.25, 10);
  });

  it('導引的範圍：下巴至少在頭頂下方 5%；推頭頂時下巴跟著往下、推下巴時頭頂跟著往上', () => {
    expect(clampGuide({ top: 20, chin: 20 }, g(10, 75)).chin).toBe(25);
    expect(clampGuide({ top: 200, chin: -5, cx: 150, width: 10 }, g(10, 75))).toEqual(
      g(90, 95, 100, 30),
    );
    expect(setGuideValue(g(10, 40), 'top', 38)).toEqual(g(38, 43));
    expect(setGuideValue(g(30, 40), 'chin', 20)).toEqual(g(15, 20));
    expect(setGuideValue(g(88, 95), 'top', 90)).toEqual(g(90, 95));
    expect(setGuideValue(g(10, 40), 'cx', 63.4)).toEqual(g(10, 40, 63));
  });

  it('設定：壞掉的值換成預設；導引依尺寸記住，沒改過的用預設集的值', () => {
    expect(sanitizeFaceSettings(null)).toEqual(DEFAULT_FACE_SETTINGS);
    const s = sanitizeFaceSettings({
      mode: 'face',
      preset: 'portrait-3-4',
      customWidth: 99999,
      customHeight: 3,
      guides: { 'portrait-3-4': g(12, 47, 40, 90), nope: g(1, 2) } as never,
      transparent: false,
      background: '#ABCDEF',
      wheelAtCursor: false,
    });
    expect(s.mode).toBe('face');
    expect(s.customWidth).toBe(CUSTOM_SIZE.max);
    expect(s.customHeight).toBe(CUSTOM_SIZE.min);
    expect(s.guides).toEqual({ 'portrait-3-4': g(12, 47, 40, 90) });
    expect(s.background).toBe('#abcdef');
    expect(guideOf(s)).toEqual(g(12, 47, 40, 90));
    expect(isDefaultGuide(s)).toBe(false);
    expect(guideOf({ ...s, preset: 'icon-256' })).toEqual(g(10, 75));
    expect(outputSize(s)).toEqual({ width: 768, height: 1024 });
    expect(outputSize({ ...s, preset: 'custom' })).toEqual({ width: 8192, height: 16 });
    expect(sanitizeFaceSettings({ mode: 'x' as never, preset: 'y' as never }).mode).toBe('frame');
  });
});

describe('臉部對齊：導引的比例換算', () => {
  it('頭頂與下巴落在框的指定百分比、臉的中心落在橫向位置（各預設集）', () => {
    const mark: FaceMark = { top: 137.5, chin: 421.25, cx: 310.75 };
    for (const p of FACE_PRESETS) {
      const out = { width: p.width, height: p.height };
      const v = viewFromFace(mark, p.guide, out);
      const top = toOut(v, out, mark.cx, mark.top);
      const chin = toOut(v, out, mark.cx, mark.chin);
      expect(top.y).toBeCloseTo((p.guide.top / 100) * p.height, 9);
      expect(chin.y).toBeCloseTo((p.guide.chin / 100) * p.height, 9);
      expect(top.x).toBeCloseTo((p.guide.cx / 100) * p.width, 9);
    }
  });

  it('原作單元測試的情境：臉高 200 px 放進 800 × 1000、頭頂 12%、下巴 55%', () => {
    const out = { width: 800, height: 1000 };
    const v = viewFromFace({ top: 100, chin: 300, cx: 300 }, g(12, 55), out);
    expect(v.scale).toBeCloseTo((0.43 * 1000) / 200, 12);
    const plan = facePlan({ width: 2000, height: 2000 }, out, v);
    /* 框的左上角在原圖的位置 */
    const x0 = v.cx - out.width / (2 * v.scale);
    const y0 = v.cy - out.height / (2 * v.scale);
    expect((100 - y0) * v.scale).toBeCloseTo(120, 9);
    expect((300 - x0) * v.scale).toBeCloseTo(400, 9);
    expect(plan?.box.x0).toBeCloseTo(x0, 9);
  });

  it('圖的位置 → 臉的位置 → 圖的位置，來回相同', () => {
    const out = { width: 768, height: 1024 };
    const v: FaceView = { scale: 0.37, cx: 512.25, cy: 380 };
    const mark = faceFromView(v, g(10, 42, 45), out);
    const back = viewFromFace(mark, g(10, 42, 45), out);
    expect(back.scale).toBeCloseTo(v.scale, 12);
    expect(back.cx).toBeCloseTo(v.cx, 9);
    expect(back.cy).toBeCloseTo(v.cy, 9);
  });

  it('改導引：對齊過的圖跟著重新對準（臉仍在導引上）；還沒對齊的整張放進框', () => {
    const out = { width: 512, height: 512 };
    const mark: FaceMark = { top: 50, chin: 250, cx: 200 };
    const img = { width: 400, height: 900 };
    for (const guide of [g(10, 72), g(20, 60, 40)]) {
      const v = viewOf(mark, img, guide, out);
      expect(toOut(v, out, 200, 50).y).toBeCloseTo((guide.top / 100) * 512, 9);
      expect(toOut(v, out, 200, 250).y).toBeCloseTo((guide.chin / 100) * 512, 9);
    }
    expect(viewOf(null, img, g(20, 60), out)).toEqual(wholeImageView(img, out));
    expect(wholeImageView(img, out)).toEqual({ scale: 512 / 900, cx: 200, cy: 450 });
  });

  it('以框裡的一點為中心縮放：那一點對到的原圖位置不動（原作的情境）', () => {
    const out = { width: 200, height: 200 };
    const v = zoomViewAt({ scale: 1, cx: 100, cy: 100 }, 2, out, 150, 50);
    expect(v.cx + (150 - 100) / 2).toBeCloseTo(100 + 50 / 1, 12);
    expect(v.cy + (50 - 100) / 2).toBeCloseTo(100 - 50 / 1, 12);
    expect(zoomViewAt(v, 1000, out, 100, 100).scale).toBe(30);
    expect(zoomViewAt(v, 0, out, 100, 100).scale).toBe(0.01);
  });

  it('拖曳：圖跟著移動（輸出 px）', () => {
    expect(panView({ scale: 2, cx: 100, cy: 50 }, 10, -4)).toEqual({ scale: 2, cx: 95, cy: 52 });
  });

  it('點頭頂與下巴：上面的是頭頂；兩點的中點是臉的中心；太近時不算', () => {
    expect(markFromPoints({ x: 120, y: 400 }, { x: 100, y: 100 })).toEqual({
      top: 100,
      chin: 400,
      cx: 110,
    });
    expect(markFromPoints({ x: 0, y: 10 }, { x: 50, y: 10.5 })).toBeNull();
  });

  it('放大的提醒：倍率超過 100% 才提醒', () => {
    expect(enlarges({ scale: 4, cx: 0, cy: 0 })).toBe(true);
    expect(enlarges({ scale: 1, cx: 0, cy: 0 })).toBe(false);
  });

  it('倍率的滑桿是對數刻度（1%～3000%）；滾輪每格 ×1.1', () => {
    expect(sliderToScale(0)).toBeCloseTo(0.01, 12);
    expect(sliderToScale(1000)).toBeCloseTo(30, 9);
    expect(scaleToSlider(1)).toBe(575);
    for (const v of [0, 123, 575, 999, 1000]) expect(scaleToSlider(sliderToScale(v))).toBe(v);
    expect(wheelFactor(-100)).toBeCloseTo(1.1, 12);
    expect(wheelFactor(100)).toBeCloseTo(1 / 1.1, 12);
    expect(wheelFactor(-1000)).toBeCloseTo(1.1 ** 3, 12);
    expect(wheelFactor(-3, 1)).toBeCloseTo(1.1 ** 0.99, 12);
  });

  it('預覽的版面：框四周各留長邊的 30%', () => {
    expect(faceStageLayout({ width: 768, height: 1024 })).toEqual({
      width: 768 + 2 * 307,
      height: 1024 + 2 * 307,
      margin: 307,
    });
  });
});

describe('臉部對齊：輸出', () => {
  it('Python 的 round：剛好 .5 取偶數', () => {
    expect([0.5, 1.5, 2.5, 3.5, 2.4, 2.6, 7].map(roundHalfEven)).toEqual([0, 2, 2, 4, 2, 3, 7]);
  });

  it('配置：框對到原圖的範圍（原作 crop_rect 的情境 100 × 200、倍率 2、中心 (50, 100)）', () => {
    const plan = facePlan(
      { width: 1000, height: 1000 },
      { width: 100, height: 200 },
      {
        scale: 2,
        cx: 50,
        cy: 100,
      },
    );
    expect(plan).toEqual({
      dx: 0,
      dy: 0,
      dw: 100,
      dh: 200,
      box: { x0: 25, y0: 50, x1: 75, y1: 150 },
    });
  });

  it('輸出尺寸固定、超出原圖的地方透明（10 × 10 的紅色放進 40 × 40）', () => {
    const out = renderFaceOutput(
      job(solid(10, 10, [255, 0, 0, 255]), { width: 40, height: 40 }, { scale: 1, cx: 5, cy: 5 }),
    );
    expect([out.width, out.height]).toEqual([40, 40]);
    expect(px(out, 0, 0)[3]).toBe(0);
    expect(px(out, 20, 20)).toEqual([255, 0, 0, 255]);
    expect(px(out, 39, 39)[3]).toBe(0);
    expect(px(out, 14, 14)[3]).toBe(0);
    expect(px(out, 16, 16)[3]).toBe(255);
  });

  it('空白處填顏色；原圖不變', () => {
    const src = solid(10, 10, [0, 255, 0, 255]);
    const before = src.data.slice();
    const out = renderFaceOutput(
      job(src, { width: 30, height: 30 }, { scale: 1, cx: 5, cy: 5 }, [255, 255, 255]),
    );
    expect(px(out, 0, 0)).toEqual([255, 255, 255, 255]);
    expect(px(out, 15, 15)).toEqual([0, 255, 0, 255]);
    expect(src.data).toEqual(before);
  });

  it('圖完全在框外：整張是空白處（透明）', () => {
    const out = renderFaceOutput(
      job(solid(10, 10, [1, 2, 3, 255]), { width: 20, height: 20 }, { scale: 1, cx: 500, cy: 500 }),
    );
    expect(out.data.every((v) => v === 0)).toBe(true);
  });

  it('透明處的顏色不會滲進來（右半白色、左半透明，縮小一半）', () => {
    const src = solid(20, 20, [0, 0, 0, 0]);
    for (let y = 0; y < 20; y++)
      for (let x = 10; x < 20; x++) src.data.set([255, 255, 255, 255], (y * 20 + x) * 4);
    const out = renderFaceOutput(
      job(src, { width: 10, height: 10 }, { scale: 0.5, cx: 10, cy: 10 }),
    );
    for (let i = 0; i < out.data.length; i += 4)
      if (out.data[i + 3] === 255)
        expect([out.data[i], out.data[i + 1], out.data[i + 2]]).toEqual([255, 255, 255]);
  });

  it('放大：4 × 4 放到 16 × 16（倍率 400%）', () => {
    const out = renderFaceOutput(
      job(solid(4, 4, [9, 9, 9, 255]), { width: 16, height: 16 }, { scale: 4, cx: 2, cy: 2 }),
    );
    expect(px(out, 8, 8)[3]).toBe(255);
    expect(enlarges({ scale: 4, cx: 2, cy: 2 })).toBe(true);
  });

  it('空白處的顏色和 Pillow 的 alpha_composite 逐值相同；透明背景時只把完全透明的像素清成 0', () => {
    const fx = ref as unknown as {
      images: { w: number; h: number; rgba: string }[];
      composite: { image: number; bg: [number, number, number, number]; rgba: string }[];
    };
    const u8 = (b64: string) => Uint8ClampedArray.from(atob(b64), (ch) => ch.charCodeAt(0));
    for (const c of fx.composite) {
      const img = fx.images[c.image];
      const src = { data: u8(img.rgba), width: img.w, height: img.h };
      const placed = placePiece(
        src.data,
        { dx: 0, dy: 0, dw: img.w, dh: img.h, box: { x0: 0, y0: 0, x1: img.w, y1: img.h } },
        src,
      );
      const got = c.bg[3] ? fillBehind(placed, [c.bg[0], c.bg[1], c.bg[2]]) : placed;
      expect(Array.from(got.data)).toEqual(Array.from(u8(c.rgba)));
    }
    expect(hexRgb('#0c5a7f')).toEqual([12, 90, 127]);
  });
});

describe('臉部對齊：批次時每一張的臉一樣大、位置一致', () => {
  /** 透明底上一個橢圓的臉（皮膚色）＋下面的身體（藍色）；臉的範圍 x0～x1、y0～y1 */
  function portrait(
    w: number,
    h: number,
    face: { x0: number; y0: number; x1: number; y1: number },
  ) {
    const img = solid(w, h, [0, 0, 0, 0]);
    const cx = (face.x0 + face.x1) / 2;
    const cy = (face.y0 + face.y1) / 2;
    const rx = (face.x1 - face.x0) / 2;
    const ry = (face.y1 - face.y0) / 2;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const fx = (x + 0.5 - cx) / rx;
        const fy = (y + 0.5 - cy) / ry;
        if (fx * fx + fy * fy <= 1) img.data.set([250, 210, 180, 255], (y * w + x) * 4);
        else if (y >= face.y1 && Math.abs(x + 0.5 - cx) < rx * 1.6)
          img.data.set([40, 60, 200, 255], (y * w + x) * 4);
      }
    return img;
  }
  /** 輸出裡皮膚色的範圍 */
  function skinBounds(out: { data: ArrayLike<number>; width: number; height: number }) {
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -1;
    let y1 = -1;
    for (let y = 0; y < out.height; y++)
      for (let x = 0; x < out.width; x++) {
        const [r, g2, b, a] = px(out, x, y);
        if (a > 200 && r > 200 && g2 > 150 && b < 220 && b > 120) {
          x0 = Math.min(x0, x);
          y0 = Math.min(y0, y);
          x1 = Math.max(x1, x);
          y1 = Math.max(y1, y);
        }
      }
    return { x0, y0, x1, y1 };
  }

  it('三張臉的大小、位置不同的立繪，對齊後輸出的臉在同一個地方（±1 px）', () => {
    const out = { width: 256, height: 256 };
    const guide = g(10, 75);
    const faces = [
      { w: 300, h: 600, face: { x0: 100, y0: 40, x1: 200, y1: 170 } },
      { w: 700, h: 1200, face: { x0: 380, y0: 200, x1: 560, y1: 434 } },
      { w: 160, h: 400, face: { x0: 30, y0: 12, x1: 90, y1: 90 } },
    ];
    const results = faces.map(({ w, h, face }) => {
      const img = portrait(w, h, face);
      const mark: FaceMark = { top: face.y0, chin: face.y1, cx: (face.x0 + face.x1) / 2 };
      const v = viewFromFace(mark, guide, out);
      return skinBounds(renderFaceOutput(job(img, out, v)));
    });
    /* 頭頂 10% ＝ 25.6、下巴 75% ＝ 192、臉高 166.4、臉寬依各張的寬高比 */
    for (const r of results) {
      expect(Math.abs(r.y0 - 25.6)).toBeLessThanOrEqual(1);
      expect(Math.abs(r.y1 + 1 - 192)).toBeLessThanOrEqual(1);
      expect(Math.abs((r.x0 + r.x1 + 1) / 2 - 128)).toBeLessThanOrEqual(1);
    }
  });
});
