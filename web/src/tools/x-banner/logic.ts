/**
 * X 橫幅的尺寸、會被擋住的地方、位置的計算（純函式）。
 *
 * 座標一律是「看得到的範圍」3000 × 1200 px（5:2）。X 的設計師 2026-12-16 公布三個平台都改成 5:2，並附了這個大小的版型
 * （https://x.com/alexabraham/status/2133274289201610958）；下面標「版型」的數字是從那張圖量的，標「估計」的不是。
 * 出處與查證的經過寫在 docs/refactor/specs/x-banner.md 第 2 節。
 */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Size {
  width: number;
  height: number;
}

export const VIEW = { w: 3000, h: 1200 } as const;
/** 3:1 的底稿左右各多出來、顯示時會被裁掉的寬度 */
export const SIDE = 300;

/** 底稿：3:1（中間 5:2 才看得到）或剛好 5:2 */
export const FRAMES = ['safe', 'exact'] as const;
export type Frame = (typeof FRAMES)[number];
/** 底稿的範圍 */
export const canvasOf = (frame: Frame): Box =>
  frame === 'safe'
    ? { x: -SIDE, y: 0, w: VIEW.w + SIDE * 2, h: VIEW.h }
    : { x: 0, y: 0, w: VIEW.w, h: VIEW.h };
/**
 * 上傳之後真的看得到的範圍。X 存的還是 3:1（1500 × 500），選圖的畫面也照 3:1 裁，再顯示中間的 5:2，
 * 所以 5:2 的圖四邊都會再少一圈（squeezed）。
 */
export const seenOf = (frame: Frame, squeezed: boolean): Box =>
  frame === 'exact' && squeezed ? { x: 250, y: 100, w: 2500, h: 1000 } : { x: 0, y: 0, ...VIEW };

/* ---------- 會被擋住的地方 ---------- */

export const AVATARS = ['circle', 'square'] as const;
export type AvatarShape = (typeof AVATARS)[number];
export const CAMERAS = ['island', 'notch', 'hole', 'none'] as const;
export type Camera = (typeof CAMERAS)[number];
export type ZoneId = 'clock' | 'signals' | 'camera' | 'back' | 'menu' | 'avatar';
export interface Zone extends Box {
  id: ZoneId;
  /** 圓角 */
  r: number;
  /** 電腦的網頁上也有（其他的只有手機 App） */
  web?: boolean;
}

/** 版型 */
const AVATAR: Box = { x: 84, y: 854, w: 680, h: 680 };
/**
 * 估計：版型的返回鍵是 330 px，換算 iOS 的 44 pt 是 1 pt ≈ 7.5 px，也就是寬 402 pt 的手機；
 * 動態島 126 × 37 pt、離上緣 14 pt，瀏海約 162 × 33 pt（寬 390 pt），挖孔約 28 dp（寬 412 dp）。
 */
const CAMERA: Record<Exclude<Camera, 'none'>, Box & { r: number }> = {
  island: { x: 1030, y: 104, w: 940, h: 278, r: 139 },
  notch: { x: 877, y: -80, w: 1246, h: 334, r: 100 },
  hole: { x: 1398, y: 73, w: 204, h: 204, r: 102 },
};

export function zonesOf(avatar: AvatarShape, camera: Camera): Zone[] {
  return [
    /* 版型的字與圖示四周多留約 20 px */
    { id: 'clock', x: 358, y: 172, w: 280, h: 138, r: 50 },
    { id: 'signals', x: 2160, y: 168, w: 676, h: 152, r: 50 },
    ...(camera === 'none' ? [] : [{ id: 'camera' as const, ...CAMERA[camera] }]),
    /* 版型 */
    { id: 'back', x: 119, y: 462, w: 330, h: 330, r: 165 },
    { id: 'menu', x: 1774, y: 462, w: 1106, h: 330, r: 165 },
    { id: 'avatar', ...AVATAR, r: avatar === 'circle' ? AVATAR.w / 2 : 90, web: true },
  ];
}

/** 放得安心的兩塊：閃過上面全部（不管選哪種鏡頭、哪種頭像） */
export const SAFE = {
  main: { x: 480, y: 400, w: 1260, h: 420 },
  low: { x: 800, y: 828, w: 2120, h: 340 },
} as const satisfies Record<string, Box>;

export function inside(z: Box & { r: number }, x: number, y: number): boolean {
  if (x < z.x || y < z.y || x > z.x + z.w || y > z.y + z.h) return false;
  const r = Math.min(z.r, z.w / 2, z.h / 2);
  const dx = Math.max(z.x + r - x, x - (z.x + z.w - r), 0);
  const dy = Math.max(z.y + r - y, y - (z.y + z.h - r), 0);
  return dx * dx + dy * dy <= r * r;
}

/* ---------- 圖片的位置 ---------- */

/** zoom：100＝剛好蓋滿看得到的範圍；x、y：圖片中心離看得到的範圍中心多遠 */
export interface Place {
  zoom: number;
  x: number;
  y: number;
}
export const ZOOM = { min: 30, max: 400 } as const;

const cover = (img: Size, w: number, h: number) => Math.max(w / img.width, h / img.height);

export function imageBox(img: Size, p: Place): Box {
  const k = (cover(img, VIEW.w, VIEW.h) * p.zoom) / 100;
  const w = img.width * k;
  const h = img.height * k;
  return { x: VIEW.w / 2 + p.x - w / 2, y: VIEW.h / 2 + p.y - h / 2, w, h };
}
/** 蓋滿整張底稿要放多大 */
export const fullZoom = (img: Size, frame: Frame): number =>
  Math.ceil((cover(img, canvasOf(frame).w, VIEW.h) / cover(img, VIEW.w, VIEW.h)) * 1000) / 10;
/** 剛放進來時：接近 5:2 的圖對齊看得到的範圍（兩邊再補），其他的蓋滿整張 */
export function startPlace(img: Size, frame: Frame): Place {
  const ratio = img.width / img.height;
  const near = ratio >= 2.3 && ratio < 2.9;
  return { zoom: near ? 100 : fullZoom(img, frame), x: 0, y: 0 };
}
/** 圖片至少留一點在看得到的範圍裡 */
export function clampPlace(img: Size, p: Place): Place {
  const zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, p.zoom));
  const b = imageBox(img, { zoom, x: 0, y: 0 });
  const lx = (b.w + VIEW.w) / 2 - 200;
  const ly = (b.h + VIEW.h) / 2 - 200;
  return {
    zoom: Math.round(zoom * 10) / 10,
    x: Math.round(Math.min(lx, Math.max(-lx, p.x))),
    y: Math.round(Math.min(ly, Math.max(-ly, p.y))),
  };
}
/** 這個範圍（底稿、看得到的範圍）裡沒有圖的比例 0～1 */
export function gapOf(img: Size, p: Place, c: Box): number {
  const b = imageBox(img, p);
  const w = Math.min(b.x + b.w, c.x + c.w) - Math.max(b.x, c.x);
  const h = Math.min(b.y + b.h, c.y + c.h) - Math.max(b.y, c.y);
  const gap = 1 - (Math.max(0, w) * Math.max(0, h)) / (c.w * c.h);
  return gap < 1e-6 ? 0 : gap;
}

/* ---------- 重要的地方有沒有被擋住 ---------- */

/** 重要的地方（臉、Logo、標題）：圖片裡的比例 0～1，跟著圖片移動 */
export interface Mark extends Box {
  id: string;
  name: string;
}
export const markBox = (m: Box, image: Box): Box => ({
  x: image.x + m.x * image.w,
  y: image.y + m.y * image.h,
  w: m.w * image.w,
  h: m.h * image.h,
});
export interface MarkReport {
  /** 在畫面外的比例 0～1 */
  cut: number;
  /** 被擋住的比例（由多到少） */
  phone: { zone: ZoneId; part: number }[];
  /** 手機上看不到的比例（畫面外加被擋住） */
  phoneLost: number;
  /** 電腦上看不到的比例 */
  webLost: number;
}
const STEPS = 16;
export function reportMark(box: Box, zones: readonly Zone[], seen: Box, steps = STEPS): MarkReport {
  const k = VIEW.w / seen.w;
  const hits = new Map<ZoneId, number>();
  let cut = 0;
  let phone = 0;
  let web = 0;
  for (let i = 0; i < steps; i++)
    for (let j = 0; j < steps; j++) {
      const x = (box.x + ((i + 0.5) / steps) * box.w - seen.x) * k;
      const y = (box.y + ((j + 0.5) / steps) * box.h - seen.y) * k;
      if (x < 0 || y < 0 || x > VIEW.w || y > VIEW.h) {
        cut++;
        phone++;
        web++;
        continue;
      }
      let any = false;
      for (const z of zones)
        if (inside(z, x, y)) {
          hits.set(z.id, (hits.get(z.id) ?? 0) + 1);
          any = true;
          if (z.web) web++;
        }
      if (any) phone++;
    }
  const n = steps * steps;
  return {
    cut: cut / n,
    phone: [...hits].map(([zone, c]) => ({ zone, part: c / n })).sort((a, b) => b.part - a.part),
    phoneLost: phone / n,
    webLost: web / n,
  };
}

/**
 * 幫忙移到都看得到的地方：試各種位置與大小，選看不到的最少、又最接近現在的樣子。
 * 盡量不讓看得到的範圍露出空的地方；非露不可時才露（空的地方會補滿）。
 */
export function avoidZones(
  img: Size,
  now: Place,
  marks: readonly Box[],
  zones: readonly Zone[],
  frame: Frame,
  seen: Box,
): Place {
  if (!marks.length) return now;
  const canvas = canvasOf(frame);
  const cost = (p: Place, steps: number): number => {
    const image = imageBox(img, p);
    let lost = 0;
    for (const m of marks) lost += reportMark(markBox(m, image), zones, seen, steps).phoneLost;
    return (
      (lost / marks.length) * 1000 +
      gapOf(img, p, seen) * 150 +
      gapOf(img, p, canvas) * 20 +
      Math.abs(Math.log(p.zoom / now.zoom)) * 60 +
      Math.hypot(p.x - now.x, p.y - now.y) / 100
    );
  };
  let best = now;
  let least = cost(now, 8);
  const attempt = (p: Place, steps: number) => {
    const q = clampPlace(img, p);
    const c = cost(q, steps);
    if (c < least - 1e-9) {
      least = c;
      best = q;
    }
  };
  for (const k of [1, 0.9, 0.8, 0.7, 0.6, 1.1, 1.2, 1.35, 1.5])
    for (let x = -1800; x <= 1800; x += 100)
      for (let y = -700; y <= 700; y += 100) attempt({ zoom: now.zoom * k, x, y }, 8);
  /* 再細調一次 */
  least = cost(best, STEPS);
  const c = best;
  for (let x = -100; x <= 100; x += 20)
    for (let y = -100; y <= 100; y += 20) attempt({ zoom: c.zoom, x: c.x + x, y: c.y + y }, STEPS);
  return best;
}
