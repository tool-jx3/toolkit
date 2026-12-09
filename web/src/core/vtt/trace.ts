/**
 * 遮罩（每個像素 0＝關、其他＝開）的外框：沿著像素的邊走，開的像素一律在前進方向的左手邊，
 * 每一圈是一個封閉的環（座標是像素的角，整數）。只記轉彎的點。
 *
 * - 圖外的像素當成 `outside`（0 或 1）：1 時「貼著圖邊的開的區域」不會在圖邊多一圈。
 * - 對角相鄰（只在角上碰到）的開的像素不算連在一起：走到這種角時先試左轉（貼著同一個像素繞），
 *   所以斜線上的一串像素各自一圈，不會繞成一大圈。
 * - 外圈與洞都會走到；外圈與洞的方向相反（`ringArea` 的正負號不同）。
 */
import type { Vec } from './types';

/* 方向：0 東、1 南、2 西、3 北（畫面座標，y 往下）；左轉＝(d + 3) % 4、右轉＝(d + 1) % 4 */
const DX = [1, 0, -1, 0];
const DY = [0, 1, 0, -1];

export function traceOutlines(
  mask: ArrayLike<number>,
  width: number,
  height: number,
  outside: 0 | 1 = 0,
): Vec[][] {
  const w = width;
  const h = height;
  /* 四周多一圈（圖外的值），之後讀像素不必檢查邊界：像素 (x, y) 在 (y＋1) × W ＋ x＋1 */
  const W = w + 2;
  const pad = new Uint8Array(W * (h + 2));
  if (outside) pad.fill(1);
  for (let y = 0; y < h; y++) {
    const o = (y + 1) * W + 1;
    const s = y * w;
    for (let x = 0; x < w; x++) pad[o + x] = mask[s + x] ? 1 : 0;
  }
  /* 格點 (x, y) 的四周四個像素：左上 (x−1, y−1) 在 y × W ＋ x，右上 +1，左下 +W，右下 +W+1 */
  /* 走過的邊：橫的（第 y 條格線上 x～x＋1）與直的（第 x 條格線上 y～y＋1） */
  const doneH = new Uint8Array(w * (h + 1));
  const doneV = new Uint8Array((w + 1) * h);

  /** 從格點 (x, y) 往方向 d 能不能走（這條邊左手邊開、右手邊關） */
  const canGo = (x: number, y: number, d: number): boolean => {
    const tl = y * W + x;
    switch (d) {
      case 0:
        return pad[tl + 1] === 1 && pad[tl + W + 1] === 0;
      case 1:
        return pad[tl + W + 1] === 1 && pad[tl + W] === 0;
      case 2:
        return pad[tl + W] === 1 && pad[tl] === 0;
      default:
        return pad[tl] === 1 && pad[tl + 1] === 0;
    }
  };
  const mark = (x: number, y: number, d: number) => {
    if (d === 0) doneH[y * w + x] = 1;
    else if (d === 2) doneH[y * w + x - 1] = 1;
    else if (d === 1) doneV[y * (w + 1) + x] = 1;
    else doneV[(y - 1) * (w + 1) + x] = 1;
  };
  const isDone = (x: number, y: number, d: number): boolean =>
    d === 0
      ? doneH[y * w + x] === 1
      : d === 2
        ? doneH[y * w + x - 1] === 1
        : d === 1
          ? doneV[y * (w + 1) + x] === 1
          : doneV[(y - 1) * (w + 1) + x] === 1;

  const rings: Vec[][] = [];
  const limit = 4 * (w + 1) * (h + 1);
  for (let y = 0; y <= h; y++) {
    const rowAbove = y * W + 1;
    const rowBelow = rowAbove + W;
    for (let x = 0; x < w; x++) {
      const above = pad[rowAbove + x];
      if (above === pad[rowBelow + x] || doneH[y * w + x]) continue;
      /* 上面開 → 往東；下面開 → 從右邊的格點往西 */
      let cx = above ? x : x + 1;
      let cy = y;
      let d = above ? 0 : 2;
      const sx = cx;
      const sy = cy;
      const sd = d;
      const ring: Vec[] = [{ x: sx, y: sy }];
      for (let guard = 0; guard < limit; guard++) {
        mark(cx, cy, d);
        cx += DX[d];
        cy += DY[d];
        /* 每條進來的邊對應唯一一條出去的邊：左轉、直走、右轉依序試第一條能走的 */
        const left = (d + 3) & 3;
        const right = (d + 1) & 3;
        const next = canGo(cx, cy, left)
          ? left
          : canGo(cx, cy, d)
            ? d
            : canGo(cx, cy, right)
              ? right
              : -1;
        if (next < 0 || (cx === sx && cy === sy && next === sd)) break;
        if (isDone(cx, cy, next)) break;
        if (next !== d) ring.push({ x: cx, y: cy });
        d = next;
      }
      /* 起點不是轉角時拿掉（頭尾在同一條直線上） */
      if (ring.length >= 3) {
        const a = ring[ring.length - 1];
        const b = ring[1];
        const s = ring[0];
        if ((a.x === s.x && s.x === b.x) || (a.y === s.y && s.y === b.y)) ring.shift();
      }
      if (ring.length >= 3) rings.push(ring);
    }
  }
  return rings;
}

/** 環的面積（有正負：方向相反的環正負號相反；不重複第一點） */
export function ringArea(ring: readonly Vec[]): number {
  let s = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++)
    s += ring[j].x * ring[i].y - ring[i].x * ring[j].y;
  return s / 2;
}

/** 環的周長（含最後一點回到第一點） */
export function ringLength(ring: readonly Vec[]): number {
  let s = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++)
    s += Math.hypot(ring[i].x - ring[j].x, ring[i].y - ring[j].y);
  return s;
}
