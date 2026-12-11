/**
 * 測試用（testHook 動態載入）：每種設備畫出去超出它的區域幾格，拖曳中的快取靠的 FIXTURE_REACH 要夠（規格 D26）。
 *
 * 每種設備 × 樣式 × 破損 × 事件後倒下 × 左右反轉 × 區域寬（4、40 格）× 樓層高（5、6 格）× 左右的極端
 * （rx 0.05、0.95；牆上的再加 ry 的極端），最大的大小（1.4 倍；越大超出越多）、選取中（含虛線框），
 * 單獨畫在每格 16 px 的畫布上量。
 * 同時檢查設備的畫法不受畫布原本的狀態（填色、線色、線寬、字型、對齊）影響：快取的那張畫布上，
 * 拖的那件前面畫的東西和整張重畫時不同。
 */
import { BREAKABLE } from '../draw/fixtures';
import { paletteOf } from '../draw/palette';
import { drawRoomFixtures } from '../draw/render';
import { FIXTURES } from '../model/catalog';
import type { Box } from '../model/layout';
import type { Fixture } from '../model/types';

const RES = 16;
/** 畫布四周留的格數（量到碰到畫布邊時當成超出很多） */
const PAD = 6;

export interface ReachReport {
  /** 最多超出幾格（四個方向裡最大的） */
  worst: number;
  /** 那一種的設定 */
  at: string;
  /** 每種設備最多超出幾格 */
  byKind: Record<string, number>;
  /** 量過幾種組合 */
  cases: number;
  /** 畫布原本的狀態不同時畫出來不一樣的組合 */
  stateful: string[];
}

/**
 * 整張重畫時會留在畫布上的狀態（填色、線色、線寬、字型、對齊；線端、虛線、合成都會改回來）換成別的值：
 * 設備的畫法要自己設好這些，不靠前一個畫的東西留下來的。
 */
function poison(c: CanvasRenderingContext2D): void {
  c.fillStyle = '#ff00ff';
  c.strokeStyle = '#00ff00';
  c.lineWidth = 0.37;
  c.font = '700 2px serif';
  c.textAlign = 'right';
  c.textBaseline = 'top';
}

export function measureReach(): ReachReport {
  const cv = document.createElement('canvas');
  const c = cv.getContext('2d', { willReadFrequently: true });
  const cv2 = document.createElement('canvas');
  const c2 = cv2.getContext('2d', { willReadFrequently: true });
  const out: ReachReport = { worst: 0, at: '', byKind: {}, cases: 0, stateful: [] };
  if (!c || !c2) return out;
  const k = { c, p: paletteOf('color') };
  const k2 = { c: c2, p: k.p };
  for (const def of FIXTURES)
    for (const variant of def.styles ?? [undefined])
      for (const smashed of BREAKABLE.has(def.kind) ? [false, true] : [false])
        for (const upset of [false, true])
          for (const flip of [false, true])
            for (const scale of [1.4])
              for (const rw of [4, 40])
                for (const storey of [5, 6])
                  for (const rx of [0.05, 0.95])
                    for (const ry of def.hang === 'wall' ? [0.18, 0.82] : [0.44]) {
                      const rb: Box = {
                        x: 0,
                        y: 0,
                        w: rw,
                        h: storey,
                        room: {
                          id: 'r',
                          name: '',
                          wall: 'plaster',
                          secret: false,
                          hideName: false,
                        },
                        under: false,
                      };
                      const it: Fixture = {
                        id: 'i',
                        room: 'r',
                        kind: def.kind,
                        rx,
                        ry,
                        scale,
                        flip,
                      };
                      if (variant) it.variant = variant;
                      if (upset) it.upset = true;
                      if (smashed) it.smashed = true;
                      const env = upset || smashed ? 'after' : 'day';
                      const W = (rw + 2 * PAD) * RES;
                      const H = (storey + 2 * PAD) * RES;
                      cv.width = cv2.width = W;
                      cv.height = cv2.height = H;
                      c.setTransform(RES, 0, 0, RES, PAD * RES, PAD * RES);
                      drawRoomFixtures(k, [it], rb, 'gm', env, [], { kind: 'item', id: 'i' });
                      c2.setTransform(RES, 0, 0, RES, PAD * RES, PAD * RES);
                      poison(c2);
                      drawRoomFixtures(k2, [it], rb, 'gm', env, [], { kind: 'item', id: 'i' });
                      const d = c.getImageData(0, 0, W, H).data;
                      const d2 = c2.getImageData(0, 0, W, H).data;
                      const tag = JSON.stringify({
                        kind: def.kind,
                        variant,
                        smashed,
                        upset,
                        flip,
                        scale,
                        rw,
                        storey,
                        rx,
                        ry,
                      });
                      out.cases++;
                      let x0 = W;
                      let y0 = H;
                      let x1 = -1;
                      let y1 = -1;
                      let same = true;
                      for (let y = 0; y < H; y++)
                        for (let x = 0; x < W; x++) {
                          const i = (y * W + x) * 4;
                          if (d[i + 3]) {
                            if (x < x0) x0 = x;
                            if (x > x1) x1 = x;
                            if (y < y0) y0 = y;
                            if (y > y1) y1 = y;
                          }
                          if (
                            same &&
                            (d[i] !== d2[i] ||
                              d[i + 1] !== d2[i + 1] ||
                              d[i + 2] !== d2[i + 2] ||
                              d[i + 3] !== d2[i + 3])
                          )
                            same = false;
                        }
                      if (!same && out.stateful.length < 20) out.stateful.push(tag);
                      if (x1 < 0) continue;
                      /* 碰到畫布邊：當成超出 PAD 格 */
                      const edge = x0 === 0 || y0 === 0 || x1 === W - 1 || y1 === H - 1;
                      const over = edge
                        ? PAD
                        : Math.max(
                            PAD - x0 / RES,
                            (x1 + 1) / RES - PAD - rw,
                            PAD - y0 / RES,
                            (y1 + 1) / RES - PAD - storey,
                          );
                      out.byKind[def.kind] = Math.max(out.byKind[def.kind] ?? -PAD, over);
                      if (over > out.worst) {
                        out.worst = over;
                        out.at = tag;
                      }
                    }
  return out;
}
