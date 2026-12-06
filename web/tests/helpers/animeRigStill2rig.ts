/**
 * 2.5D 動態立繪（anime-rig）測試用的 still2rig-psd 風格 PSD：用程式畫的簡單人形（不用 still2rig-psd 的任何素材；
 * 原作的 repo 沒有附樣本 PSD）。
 *
 * 照 still2rig-psd（shinshin86/still2rig-psd，MIT，`2537dfc`）的 configs/layer-map.json 與 src/psd.mjs 的寫法做：
 * - 圖層名稱照原作（arm_right、eye_smile、mouth_laugh…），由後到前的順序照 layer-map.json；
 * - 每個圖層都是整張畫布大小（left／top＝0），「手放在身前」的 arm_right_front／arm_left_front 是隱藏的圖層，其他都看得到；
 * - arm_right 是角色的右手（畫面左邊）。
 * 另外加了原作 README 說渲染器認得、但 layer-map 沒有列的 sleeve、hair ribbon、neck ribbon。
 *
 * 512 × 512。各部件用不同的顏色（S2_COLORS），e2e 從匯出的 PNG 找部件。
 */
import { writePsdUint8Array } from 'ag-psd';
import {
  ellipse,
  layer,
  type Rgba,
  rect,
  rigTestPsd,
  type TestLayer,
  type TestPsd,
  union,
} from './animeRig';

export const S2_SIZE = 512;

type Paint = (x: number, y: number) => Rgba | null;
type Rgb = [number, number, number];

export const S2_COLORS = {
  backHair: [100, 55, 130] as Rgb,
  frontHair: [120, 70, 150] as Rgb,
  skin: [250, 220, 200] as Rgb,
  arm: [235, 200, 180] as Rgb,
  frontArm: [200, 160, 140] as Rgb,
  top: [60, 90, 160] as Rgb,
  bottom: [40, 50, 90] as Rgb,
  sleeve: [70, 110, 190] as Rgb,
  white: [255, 255, 255] as Rgb,
  iris: [40, 90, 200] as Rgb,
  lash: [40, 20, 30] as Rgb,
  brow: [80, 40, 60] as Rgb,
  close: [60, 30, 40] as Rgb,
  smile: [20, 120, 40] as Rgb,
  angry: [230, 20, 20] as Rgb,
  mouth: [160, 40, 60] as Rgb,
  laugh: [220, 90, 30] as Rgb,
  smileClose: [30, 160, 160] as Rgb,
  frown: [120, 120, 0] as Rgb,
  frownOpen: [150, 0, 150] as Rgb,
  round: [0, 0, 0] as Rgb,
  blush: [255, 90, 120] as Rgb,
  tear: [60, 160, 255] as Rgb,
  sweat: [120, 200, 255] as Rgb,
  anger: [255, 0, 80] as Rgb,
  ribbon: [230, 60, 90] as Rgb,
  neckRibbon: [250, 200, 40] as Rgb,
};

/** 圖層名稱（由後到前） */
export const S2_ORDER = [
  'back hair',
  'bottomwear',
  'topwear',
  'arm_right',
  'arm_left',
  'arm_right_front',
  'arm_left_front',
  'sleeve',
  'neck',
  'neck ribbon',
  'face',
  'eyewhite',
  'irides',
  'eyelash',
  'eyebrow',
  'blush',
  'mouth_close',
  'mouth_frown',
  'mouth_open',
  'mouth_laugh',
  'mouth_smile_close',
  'mouth_frown_open',
  'mouth_round',
  'eyes_angry',
  'eye_close',
  'eye_smile',
  'tears',
  'front hair',
  'hair ribbon',
  'sweat',
  'anger_mark',
] as const;

const c255 = (c: Rgb): Rgba => [c[0], c[1], c[2], 255];

/** 粗線段（圓頭）：手臂 */
const thick =
  (x0: number, y0: number, x1: number, y1: number, r: number, c: Rgb): Paint =>
  (x, y) => {
    const px = x + 0.5;
    const py = y + 0.5;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / (dx * dx + dy * dy)));
    const d = Math.hypot(px - (x0 + t * dx), py - (y0 + t * dy));
    return d <= r ? c255(c) : null;
  };

/** 拋物線的弧（笑眼、閉眼、嘴角）：中心 (cx, cy)、半寬 hw、高 h（正＝中間高〔∩〕、負＝中間低〔∪〕）、粗 t */
const arc =
  (cx: number, cy: number, hw: number, h: number, t: number, c: Rgb): Paint =>
  (x, y) => {
    const u = (x + 0.5 - cx) / hw;
    if (Math.abs(u) > 1) return null;
    const yc = cy + h * (u * u - 0.5) * 2;
    return Math.abs(y + 0.5 - yc) <= t ? c255(c) : null;
  };

/** 半透明的橢圓（臉紅：中心 alpha 90，邊緣淡到 0） */
const soft =
  (cx: number, cy: number, rx: number, ry: number, c: Rgb): Paint =>
  (x, y) => {
    const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (d >= 1) return null;
    return [c[0], c[1], c[2], Math.round(90 * (1 - d * d))];
  };

/** 下緣鋸齒（髮束偵測得到） */
const bangs: Paint = (x, y) => {
  if (x < 170 || x >= 342 || y < 60) return null;
  const t = (x - 170) / 172;
  const tooth = Math.abs(((t * 4) % 1) - 0.5) * 2;
  return y <= 135 - tooth * 35 ? c255(S2_COLORS.frontHair) : null;
};

/** 兩邊的眼睛（左眼中心 x＝222、右眼 290，y＝165） */
const both = (f: (cx: number) => Paint): Paint => union(f(222), f(290));

export interface Still2rigOptions {
  /** 只放這些圖層（預設全部） */
  only?: readonly string[];
  /** 拿掉這些圖層 */
  omit?: readonly string[];
  /** 換掉某些圖層的畫（例如畫一隻太小、找不到肩膀的手臂） */
  paint?: Partial<Record<(typeof S2_ORDER)[number], Paint>>;
}

/** 每個圖層的畫 */
function paints(): Record<(typeof S2_ORDER)[number], Paint> {
  const C = S2_COLORS;
  return {
    'back hair': rect(170, 70, 342, 300, C.backHair),
    bottomwear: rect(180, 430, 332, 512, C.bottom),
    topwear: rect(176, 296, 336, 440, C.top),
    /* A 字張開的手臂：肩膀 (184, 312)／(328, 312)，手 (120, 470)／(392, 470) */
    arm_right: thick(184, 312, 120, 470, 14, C.arm),
    arm_left: thick(328, 312, 392, 470, 14, C.arm),
    /* 手放在腰前：兩手在 (256, 420) 附近 */
    arm_right_front: union(
      thick(184, 312, 200, 390, 13, C.frontArm),
      thick(200, 390, 250, 420, 12, C.frontArm),
    ),
    arm_left_front: union(
      thick(328, 312, 312, 390, 13, C.frontArm),
      thick(312, 390, 262, 420, 12, C.frontArm),
    ),
    sleeve: union(ellipse(180, 330, 22, 26, C.sleeve), ellipse(332, 330, 22, 26, C.sleeve)),
    neck: rect(236, 240, 276, 310, C.skin),
    'neck ribbon': union(
      ellipse(244, 318, 10, 7, C.neckRibbon),
      ellipse(268, 318, 10, 7, C.neckRibbon),
      rect(250, 318, 262, 350, C.neckRibbon),
    ),
    face: ellipse(256, 170, 85, 95, C.skin),
    eyewhite: both((cx) => ellipse(cx, 165, 22, 13, C.white)),
    irides: both((cx) => ellipse(cx, 167, 10, 11, C.iris)),
    eyelash: both((cx) => rect(cx - 25, 148, cx + 25, 154, C.lash)),
    eyebrow: both((cx) => rect(cx - 20, 126, cx + 20, 132, C.brow)),
    blush: union(soft(200, 200, 20, 10, C.blush), soft(312, 200, 20, 10, C.blush)),
    mouth_close: rect(240, 226, 272, 230, C.mouth),
    mouth_frown: arc(256, 230, 18, 5, 2.5, C.frown),
    mouth_open: ellipse(256, 232, 18, 9, C.mouth),
    mouth_laugh: union(rect(234, 224, 278, 230, C.laugh), ellipse(256, 230, 22, 12, C.laugh)),
    mouth_smile_close: arc(256, 228, 20, -5, 2.5, C.smileClose),
    mouth_frown_open: ellipse(256, 234, 15, 8, C.frownOpen),
    mouth_round: ellipse(256, 232, 9, 9, C.round),
    /* 生氣的眼睛：眼白＋紅的瞳孔＋斜的眉毛（同一張畫） */
    eyes_angry: union(
      both((cx) => ellipse(cx, 167, 9, 10, C.angry)),
      both((cx) => ellipse(cx, 165, 22, 11, C.white)),
      thick(200, 130, 240, 142, 3, C.lash),
      thick(312, 130, 272, 142, 3, C.lash),
    ),
    eye_close: both((cx) => arc(cx, 166, 22, -4, 2.5, C.close)),
    eye_smile: both((cx) => arc(cx, 163, 21, 7, 3, C.smile)),
    tears: both((cx) => ellipse(cx + 6, 190, 4, 7, C.tear)),
    'front hair': bangs,
    'hair ribbon': union(ellipse(320, 80, 16, 10, C.ribbon), rect(316, 80, 324, 120, C.ribbon)),
    sweat: ellipse(330, 120, 6, 9, C.sweat),
    anger_mark: union(rect(180, 92, 206, 96, C.anger), rect(191, 81, 195, 107, C.anger)),
  };
}

/** 整張畫布大小的圖層（still2rig-psd 的寫法） */
function fullLayer(name: string, W: number, H: number, paint: Paint, hidden: boolean): TestLayer {
  const data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const c = paint(x, y);
      if (c?.[3]) data.set(c, (y * W + x) * 4);
    }
  }
  return {
    name,
    left: 0,
    top: 0,
    right: W,
    bottom: H,
    imageData: { width: W, height: H, data },
    ...(hidden ? { hidden: true } : {}),
  };
}

/** still2rig-psd 風格的圖層樹 */
export function still2rigPsd(opts: Still2rigOptions = {}): TestPsd {
  const W = S2_SIZE;
  const H = S2_SIZE;
  const P = { ...paints(), ...opts.paint };
  const names = S2_ORDER.filter(
    (n) => (!opts.only || opts.only.includes(n)) && !opts.omit?.includes(n),
  );
  return {
    width: W,
    height: H,
    children: names.map((n) => fullLayer(n, W, H, P[n] as Paint, n.endsWith('_front'))),
  };
}

export function still2rigPsdBytes(opts: Still2rigOptions = {}): Uint8Array {
  return writePsdUint8Array(still2rigPsd(opts) as never, { generateThumbnail: false });
}

/**
 * 測試用的人形（tests/helpers/animeRig.ts）加上單獨的 blush、tears、sweat、anger_mark（沒有表情的眼或嘴圖層）：
 * 這些照改版前的部位（臉部細節、未分類），綁定與輸出要和改版前逐位元組相同（規格 D17）。extra 另外加的圖層名稱。
 */
export function rigTestPsdWithOverlays(extra: readonly string[] = []): TestPsd {
  const psd = rigTestPsd();
  const W = psd.width;
  const H = psd.height;
  const C = S2_COLORS;
  const add: TestLayer[] = [
    layer(
      'blush',
      W,
      H,
      union(ellipse(205, 225, 16, 8, C.blush), ellipse(307, 225, 16, 8, C.blush)),
    ),
    layer('tears', W, H, union(ellipse(228, 222, 4, 7, C.tear), ellipse(294, 222, 4, 7, C.tear))),
    layer('Sweat', W, H, ellipse(330, 150, 6, 9, C.sweat)),
    layer(
      'anger-mark',
      W,
      H,
      union(rect(180, 92, 206, 96, C.anger), rect(191, 81, 195, 107, C.anger)),
    ),
    ...extra.map((n) => layer(n, W, H, ellipse(256, 300, 6, 6, C.smile))),
  ];
  return { ...psd, children: [...psd.children, ...add] };
}
