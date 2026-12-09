/**
 * core/vtt：格線（兩點、偵測、對準、重取樣的範圍）、外框、簡化、自動牆（自己畫的黑白地城與彩色房間）、
 * 牆的網路（焊接、開門、切換、縫）、視線、`.dd2vtt`。
 */
import { describe, expect, it } from 'vitest';
import {
  type Barrier,
  buildUvtt,
  carveOpening,
  chainSegments,
  clipSegment,
  cornersForFit,
  cropScene,
  cycleBarrier,
  detectGrid,
  driftAfter,
  findGaps,
  fitFromCorners,
  lineOfSight,
  nearestBarrier,
  refineGrid,
  resamplePlan,
  ringArea,
  roomFromImage,
  sealGaps,
  sightPolygon,
  simplifyLoop,
  simplifyOpen,
  traceOutlines,
  wallsFromImage,
  weldBarriers,
} from '@/core/vtt';

/* ---------- 自己畫的測試圖 ---------- */

type Rgb = [number, number, number];

function canvasOf(w: number, h: number, bg: Rgb) {
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    rgba[i * 4] = bg[0];
    rgba[i * 4 + 1] = bg[1];
    rgba[i * 4 + 2] = bg[2];
    rgba[i * 4 + 3] = 255;
  }
  const rect = (x0: number, y0: number, x1: number, y1: number, c: Rgb) => {
    for (let y = Math.max(0, y0); y < Math.min(h, y1); y++)
      for (let x = Math.max(0, x0); x < Math.min(w, x1); x++) {
        const p = (y * w + x) * 4;
        rgba[p] = c[0];
        rgba[p + 1] = c[1];
        rgba[p + 2] = c[2];
      }
  };
  const gray = () => {
    const g = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++)
      g[i] = Math.round(0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2]);
    return { data: g, width: w, height: h };
  };
  return { rgba, rect, gray, w, h };
}

/** 有格線的「地圖」：亮底、暗的格線（線寬 2）、一點雜訊；格寬 cell、第一條線在 ox, oy */
function griddedMap(w: number, h: number, cell: number, ox: number, oy: number) {
  const c = canvasOf(w, h, [222, 214, 196]);
  /* 雜訊（固定的偽亂數）與幾塊家具 */
  let s = 12345;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(rnd() * w);
    const y = Math.floor(rnd() * h);
    c.rect(x, y, x + 10 + Math.floor(rnd() * 60), y + 10 + Math.floor(rnd() * 40), [150, 110, 70]);
  }
  const line = (pos: number, vertical: boolean) => {
    /* 線寬 2、亞像素位置用兩個像素分攤 */
    const i = Math.floor(pos);
    const f = pos - i;
    const len = vertical ? h : w;
    for (let k = 0; k < len; k++) {
      for (const [d, a] of [
        [-1, 1 - f],
        [0, 1],
        [1, f],
      ] as const) {
        const q = i + d;
        if (q < 0 || q >= (vertical ? w : h)) continue;
        const p = vertical ? (k * w + q) * 4 : (q * w + k) * 4;
        for (let ch = 0; ch < 3; ch++) c.rgba[p + ch] = Math.round(c.rgba[p + ch] * (1 - a * 0.6));
      }
    }
  };
  for (let x = ox; x < w; x += cell) line(x, true);
  for (let y = oy; y < h; y += cell) line(y, false);
  return c;
}

/**
 * 像原作的酒館範例（tavern_drift_71_3.png）：暗的草地、兩間房（木地板的縫、磁磚的縫都對齊格子）、粗的牆壓在格線上、
 * 家具；格線是 1 px 的淺色線（亞像素位置依覆蓋比例分攤），畫在最上面。
 */
function tavernLike(cell: number, ox: number, oy: number) {
  const w = 1168;
  const h = 875;
  const c = canvasOf(w, h, [36, 44, 36]);
  /* 木地板：每格三條橫的縫（線下 9 px、格子中間、線上 8 px），只在左邊的房間 */
  c.rect(77, 73, 720, 803, [168, 120, 80]);
  for (let y = 73; y < 803; y++) {
    const d = (((y - oy) % cell) + cell) % cell;
    if (Math.abs(d - 9) < 0.5 || Math.abs(d - cell / 2) < 0.5 || Math.abs(d - (cell - 8)) < 0.5)
      c.rect(77, y, 720, y + 1, [118, 82, 50]);
  }
  /* 右邊兩間：磁磚（半格一塊，縫在線右、線下 10 px） */
  c.rect(720, 73, 1090, 440, [130, 140, 150]);
  c.rect(720, 440, 1090, 803, [168, 104, 92]);
  for (let k = 0; ox + k * (cell / 2) < 1090; k++) {
    const x = Math.round(ox + k * (cell / 2) + 10);
    if (x > 720) c.rect(x, 73, x + 1, 803, [100, 108, 118]);
  }
  for (let k = 0; oy + k * (cell / 2) < 803; k++) {
    const y = Math.round(oy + k * (cell / 2) + 10);
    if (y > 73) c.rect(720, y, 1090, y + 1, [100, 108, 118]);
  }
  /* 牆（16 px）與家具 */
  const WALL: Rgb = [40, 40, 46];
  c.rect(77, 73, 1090, 89, WALL);
  c.rect(77, 787, 1090, 803, WALL);
  c.rect(77, 73, 93, 803, WALL);
  c.rect(1074, 73, 1090, 803, WALL);
  c.rect(718, 73, 734, 803, WALL);
  c.rect(718, 432, 1090, 446, WALL);
  c.rect(170, 160, 640, 212, [92, 58, 32]);
  c.rect(242, 310, 568, 564, [134, 36, 44]);
  c.rect(826, 552, 996, 664, [138, 96, 60]);
  /* 格線：淺色、不透明度 0.35 */
  const line = (pos: number, vertical: boolean) => {
    const n = vertical ? w : h;
    const len = vertical ? h : w;
    for (let i = Math.floor(pos - 0.5); i <= Math.ceil(pos + 0.5); i++) {
      if (i < 0 || i >= n) continue;
      const a = Math.max(0, Math.min(i + 1, pos + 0.5) - Math.max(i, pos - 0.5)) * 0.35;
      if (a <= 0) continue;
      for (let k = 0; k < len; k++) {
        const p = vertical ? (k * w + i) * 4 : (i * w + k) * 4;
        for (let ch = 0; ch < 3; ch++)
          c.rgba[p + ch] = Math.round(c.rgba[p + ch] * (1 - a) + 255 * a);
      }
    }
  };
  for (let x = ox; x < w; x += cell) line(x, true);
  for (let y = oy; y < h; y += cell) line(y, false);
  return c;
}

const DARK: Rgb = [20, 20, 24];
const FLOOR: Rgb = [240, 236, 224];

/** 黑白地城：暗底、三間房（亮）用走道連起來、B 房裡一根柱子；淡的格線 */
function dungeon() {
  const c = canvasOf(720, 540, DARK);
  c.rect(72, 72, 288, 288, FLOOR); // A
  c.rect(288, 144, 432, 216, FLOOR); // A—B 走道
  c.rect(432, 72, 648, 360, FLOOR); // B
  c.rect(180, 288, 252, 360, FLOOR); // A—C 走道
  c.rect(144, 360, 360, 504, FLOOR); // C
  c.rect(504, 180, 576, 252, DARK); // 柱子
  /* 淡的線（亮度約 190，蓋過暗的石頭也不會把牆切斷：閉運算補起來）與細的暗線（線寬 1，開運算會去掉） */
  for (let x = 50; x < 720; x += 72) c.rect(x, 0, x + 1, 540, [200, 192, 180]);
  c.rect(100, 200, 260, 201, [30, 30, 30]);
  return c;
}

const key = (b: Barrier) => {
  const a = `${b.x1},${b.y1}`;
  const z = `${b.x2},${b.y2}`;
  return a < z ? `${a}-${z}` : `${z}-${a}`;
};

/* ---------- 格線 ---------- */

describe('兩個參考點', () => {
  it('兩個交點隔 10 × 8 格：格寬 71.3、偏移 13.4／9.7', () => {
    const cell = 71.3;
    const a = { x: 13.4 + 2 * cell, y: 9.7 + 1 * cell };
    const b = { x: a.x + 10 * cell, y: a.y + 8 * cell };
    const fit = fitFromCorners(a, b, 10, 8, true);
    expect(fit).not.toBeNull();
    expect(fit?.cellW).toBeCloseTo(71.3, 6);
    expect(fit?.cellH).toBeCloseTo(71.3, 6);
    expect(fit?.offsetX).toBeCloseTo(13.4, 6);
    expect(fit?.offsetY).toBeCloseTo(9.7, 6);
    /* 反過來點（B 在左上）也一樣 */
    const back = fitFromCorners(b, a, 10, 8, true);
    expect(back?.cellW).toBeCloseTo(71.3, 6);
    expect(back?.offsetX).toBeCloseTo(13.4, 6);
  });

  it('框一格；寬高不同（不鎖正方形）；太近時 null', () => {
    const fit = fitFromCorners({ x: 30, y: 40 }, { x: 101, y: 109 }, 1, 1, false);
    expect(fit).toEqual({ cellW: 71, cellH: 69, offsetX: 30, offsetY: 40 });
    expect(fitFromCorners({ x: 10, y: 10 }, { x: 12, y: 80 }, 1, 1, true)).toBeNull();
  });

  it('正方形時以格數加權：(橫距＋縱距) ÷ (橫格＋縱格)', () => {
    const fit = fitFromCorners({ x: 0, y: 0 }, { x: 700, y: 71 }, 10, 1, true);
    expect(fit?.cellW).toBeCloseTo(771 / 11, 9);
  });

  it('重取樣：只留整格 → 欄 × 每格 px；不切 → 等比、左上角的偏移', () => {
    const fit = { cellW: 71.3, cellH: 71.3, offsetX: 13.4, offsetY: 9.7 };
    const whole = resamplePlan(fit, 1168, 875, 70, true);
    expect(whole.cols).toBe(16);
    expect(whole.rows).toBe(12);
    expect(whole.out).toEqual({ w: 1120, h: 840 });
    expect(whole.src.x).toBeCloseTo(13.4, 9);
    expect(whole.src.w).toBeCloseTo(16 * 71.3, 9);
    expect(whole.place).toEqual({ x: 0, y: 0 });
    const all = resamplePlan(fit, 1168, 875, 100, false);
    expect(all.src).toEqual({ x: 0, y: 0, w: 1168, h: 875 });
    expect(all.out.w).toBe(Math.round((1168 / 71.3) * 100));
    expect(all.place.x).toBeCloseTo(-13.4 / 71.3, 9);
    /* 每格 px 夾在 16～512 */
    expect(resamplePlan(fit, 1168, 875, 4, true).cellPx).toBe(16);
    expect(driftAfter(71.3)).toBeCloseTo(6, 6);
  });

  it('參考點的位置：A 在離左上角約 15% 的交點、B 往右下隔幾格', () => {
    const fit = { cellW: 50, cellH: 50, offsetX: 10, offsetY: 20 };
    const c = cornersForFit(fit, 1000, 800);
    expect(c.a).toEqual({ x: 160, y: 120 });
    expect(c.spanX).toBe(13);
    expect(c.spanY).toBe(11);
    expect(c.b).toEqual({ x: 160 + 13 * 50, y: 120 + 11 * 50 });
  });
});

describe('從圖片找格線', () => {
  it('偵測：格寬 71.3、偏移 13.4／9.7 的圖（有家具），格寬誤差 < 0.02 px、偏移 < 0.1 px', () => {
    const img = griddedMap(1168, 875, 71.3, 13.4, 9.7);
    const g = detectGrid(img.gray());
    expect(g).not.toBeNull();
    expect(Math.abs((g?.cellW ?? 0) - 71.3)).toBeLessThan(0.02);
    expect(Math.abs((g?.offsetX ?? 0) - 13.4)).toBeLessThan(0.1);
    expect(Math.abs((g?.offsetY ?? 0) - 9.7)).toBeLessThan(0.1);
    expect(g?.confidence ?? 0).toBeGreaterThan(0.12);
  });

  it('對準：從大約的格線（70 px、偏移 0）收斂到 71.3', () => {
    const img = griddedMap(1168, 875, 71.3, 13.4, 9.7);
    const g = refineGrid(
      img.gray(),
      { cellW: 70, cellH: 70, offsetX: 0, offsetY: 0 },
      { square: true },
    );
    expect(Math.abs(g.cellW - 71.3)).toBeLessThan(0.02);
    expect(Math.abs(g.offsetX - 13.4)).toBeLessThan(0.1);
    /* 不鎖正方形：橫縱各自（縱向的格高不同） */
    const img2 = griddedMap(900, 700, 60.4, 5, 0);
    const g2 = refineGrid(img2.gray(), { cellW: 61, cellH: 61, offsetX: 0, offsetY: 0 });
    expect(Math.abs(g2.cellW - 60.4)).toBeLessThan(0.02);
  });

  it('地板的縫、磁磚對齊格子、牆壓在線上（像原作的酒館範例）：偏移不被拉走，誤差 < 0.15 px；從差 1 px 的值對準也回到對的值', () => {
    const img = tavernLike(71.3, 13.4, 9.7).gray();
    const g = detectGrid(img);
    expect(g).not.toBeNull();
    expect(Math.abs((g?.cellW ?? 0) - 71.3)).toBeLessThan(0.02);
    expect(Math.abs((g?.offsetX ?? 0) - 13.4)).toBeLessThan(0.15);
    expect(Math.abs((g?.offsetY ?? 0) - 9.7)).toBeLessThan(0.15);
    for (const start of [
      { cellW: 71.3, cellH: 71.3, offsetX: 13.4, offsetY: 10.7 },
      { cellW: 71, cellH: 71, offsetX: 12.6, offsetY: 8.9 },
    ]) {
      const r = refineGrid(img, start, { square: true });
      expect(Math.abs(r.cellW - 71.3)).toBeLessThan(0.02);
      expect(Math.abs(r.offsetX - 13.4)).toBeLessThan(0.15);
      expect(Math.abs(r.offsetY - 9.7)).toBeLessThan(0.15);
    }
  });

  it('沒有格線的圖：null', () => {
    const c = canvasOf(400, 300, [200, 200, 200]);
    expect(detectGrid(c.gray())).toBeNull();
  });
});

/* ---------- 外框、簡化 ---------- */

describe('外框', () => {
  const mask = (w: number, h: number, on: [number, number][]) => {
    const m = new Uint8Array(w * h);
    for (const [x, y] of on) m[y * w + x] = 1;
    return m;
  };

  it('一塊方形：一個環、4 個角', () => {
    const on: [number, number][] = [];
    for (let y = 2; y < 5; y++) for (let x = 1; x < 4; x++) on.push([x, y]);
    const rings = traceOutlines(mask(6, 6, on), 6, 6);
    expect(rings).toHaveLength(1);
    expect(rings[0]).toHaveLength(4);
    expect(Math.abs(ringArea(rings[0]))).toBe(9);
    expect(rings[0]).toContainEqual({ x: 1, y: 2 });
    expect(rings[0]).toContainEqual({ x: 4, y: 5 });
  });

  it('有洞的方形：外圈與洞方向相反；斜著只碰到角的兩個像素是兩圈', () => {
    const on: [number, number][] = [];
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 5; x++) if (!(x === 2 && y === 2)) on.push([x, y]);
    const rings = traceOutlines(mask(5, 5, on), 5, 5);
    expect(rings).toHaveLength(2);
    expect(Math.sign(ringArea(rings[0]))).toBe(-Math.sign(ringArea(rings[1])));
    const diag = traceOutlines(
      mask(4, 4, [
        [1, 1],
        [2, 2],
      ]),
      4,
      4,
    );
    expect(diag).toHaveLength(2);
  });

  it('圖外當成開的：貼著圖邊的開的區域不在圖邊多一圈', () => {
    /* 全部開、中間一個關的像素 → 只有那個像素的一圈 */
    const m = new Uint8Array(16).fill(1);
    m[5] = 0;
    expect(traceOutlines(m, 4, 4, 1)).toHaveLength(1);
    expect(traceOutlines(m, 4, 4, 0)).toHaveLength(2);
  });

  it('簡化：階梯狀的邊變直線；開放的折線頭尾留著', () => {
    const stair: { x: number; y: number }[] = [];
    for (let i = 0; i < 50; i++) stair.push({ x: i, y: i % 2 }, { x: i + 1, y: i % 2 });
    const s = simplifyOpen(stair, 1.5);
    expect(s).toHaveLength(2);
    expect(s[0]).toEqual(stair[0]);
    const ring = [
      { x: 0, y: 0 },
      { x: 50, y: 0.4 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
    ];
    expect(simplifyLoop(ring, 1)).toHaveLength(4);
    expect(
      simplifyLoop(
        [
          { x: 0, y: 0 },
          { x: 1, y: 1 },
        ],
        1,
      ),
    ).toEqual([]);
  });
});

/* ---------- 自動牆 ---------- */

describe('自動牆', () => {
  it('黑白地城：房間與走道的外框 20 段、柱子 4 段，位置剛好在牆的邊上', () => {
    const d = dungeon();
    const r = wallsFromImage(d.rgba, d.w, d.h);
    expect(r.darkBorder).toBe(true);
    expect(r.loops).toBe(2);
    expect(r.barriers).toHaveLength(24);
    const keys = new Set(r.barriers.map(key));
    const expectWall = (x1: number, y1: number, x2: number, y2: number) =>
      expect(keys.has(key({ x1, y1, x2, y2, kind: 'wall' }))).toBe(true);
    expectWall(72, 72, 288, 72);
    expectWall(288, 144, 432, 144);
    expectWall(432, 72, 648, 72);
    expectWall(648, 72, 648, 360);
    expectWall(252, 288, 252, 360);
    expectWall(144, 504, 360, 504);
    /* 柱子 */
    expectWall(504, 180, 576, 180);
    expectWall(576, 180, 576, 252);
    /* 擋得住：A 房看不到 C 房的另一側、B 房裡柱子兩側互相看不到；同一間房裡看得到 */
    expect(lineOfSight({ x: 100, y: 100 }, { x: 340, y: 490 }, r.barriers)).toBe(false);
    expect(lineOfSight({ x: 480, y: 216 }, { x: 600, y: 216 }, r.barriers)).toBe(false);
    expect(lineOfSight({ x: 460, y: 100 }, { x: 620, y: 330 }, r.barriers)).toBe(false);
    expect(lineOfSight({ x: 460, y: 100 }, { x: 620, y: 150 }, r.barriers)).toBe(true);
    expect(lineOfSight({ x: 460, y: 300 }, { x: 620, y: 340 }, r.barriers)).toBe(true);
    expect(r.keptPoints).toBeLessThan(r.rawPoints + 1);
  });

  it('門檻：調高後淡的格線也算牆（多出很多圈）；開運算 0 時細的暗線留下', () => {
    const d = dungeon();
    const strict = wallsFromImage(d.rgba, d.w, d.h, { open: 0 });
    expect(strict.barriers.length).toBeGreaterThan(24);
  });

  it('白底黑線（圖邊是亮的）：圖外不是牆', () => {
    const c = canvasOf(400, 300, [255, 255, 255]);
    c.rect(100, 100, 300, 112, DARK);
    c.rect(100, 100, 112, 200, DARK);
    const r = wallsFromImage(c.rgba, c.w, c.h);
    expect(r.darkBorder).toBe(false);
    expect(r.loops).toBe(1);
    expect(r.barriers.length).toBe(6);
  });

  it('點房間地板：家具與木紋不影響，產生 4 段外牆', () => {
    const c = canvasOf(600, 400, [40, 60, 40]);
    c.rect(100, 80, 420, 320, [168, 116, 63]); // 地板
    for (let y = 90; y < 320; y += 14) c.rect(100, y, 420, y + 1, [140, 96, 52]); // 木紋
    c.rect(200, 150, 300, 220, [92, 58, 30]); // 桌子（洞）
    c.rect(330, 250, 360, 280, [120, 30, 40]); // 地毯
    const r = roomFromImage(c.rgba, c.w, c.h, { x: 150, y: 120 });
    expect(r.status).toBe('ok');
    expect(r.barriers).toHaveLength(4);
    const xs = r.barriers.flatMap((b) => [b.x1, b.x2]);
    const ys = r.barriers.flatMap((b) => [b.y1, b.y2]);
    expect(Math.min(...xs)).toBeCloseTo(100, 0);
    expect(Math.max(...xs)).toBeCloseTo(420, 0);
    expect(Math.min(...ys)).toBeCloseTo(80, 0);
    expect(Math.max(...ys)).toBeCloseTo(320, 0);
    /* 點在外面的草地：漏到整張圖 → 不產生 */
    const wide = roomFromImage(c.rgba, c.w, c.h, { x: 10, y: 10 }, { maxShare: 0.3 });
    expect(wide.status).toBe('too-big');
    expect(roomFromImage(c.rgba, c.w, c.h, { x: -5, y: 10 }).status).toBe('empty');
  });
});

/* ---------- 牆的網路 ---------- */

const W = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  kind: Barrier['kind'] = 'wall',
): Barrier => ({
  x1,
  y1,
  x2,
  y2,
  kind,
});

describe('牆的網路', () => {
  it('焊接：近的端點合成一點，重複與太短的拿掉', () => {
    const out = weldBarriers(
      [W(0, 0, 100, 0), W(101, 1, 100, 100), W(100, 0, 0, 0), W(50, 50, 52, 50)],
      { radius: 3, minLength: 5 },
    );
    expect(out).toEqual([W(0, 0, 100, 0), W(100, 0, 100, 100)]);
  });

  it('最近的一段、開門、切換種類', () => {
    const list = [W(0, 0, 100, 0), W(100, 0, 100, 100)];
    const hit = nearestBarrier(list, { x: 40, y: 5 }, 10);
    expect(hit?.index).toBe(0);
    expect(hit?.t).toBeCloseTo(0.4, 9);
    expect(nearestBarrier(list, { x: 40, y: 30 }, 10)).toBeNull();
    const carved = carveOpening(list, 0, 0.3, 0.5, 'door');
    expect(carved).toEqual([W(0, 0, 30, 0), W(30, 0, 50, 0, 'door'), W(50, 0, 100, 0), list[1]]);
    expect(carveOpening(list, 0, 0.3, 0.31, 'door')).toBeNull();
    let b = W(0, 0, 10, 0);
    const seq: string[] = [];
    for (let i = 0; i < 4; i++) {
      b = cycleBarrier(b);
      seq.push(`${b.kind}${b.open ? '+' : ''}`);
    }
    expect(seq).toEqual(['door', 'door+', 'window', 'wall']);
  });

  it('找縫、補起來：懸空的端點接到旁邊的牆上', () => {
    const list = [W(0, 0, 100, 0), W(100, 0, 100, 100), W(97, 100, 0, 100), W(0, 100, 0, 0)];
    const gaps = findGaps(list, 10);
    expect(gaps).toHaveLength(1);
    /* 兩端互相靠近：只算一個縫（寬 3） */
    expect(gaps[0].width).toBeCloseTo(3, 9);
    expect([gaps[0].x, gaps[0].tx].sort()).toEqual([100, 97]);
    const sealed = sealGaps(list, gaps);
    expect(findGaps(sealed, 10)).toEqual([]);
    /* 接在另一段的中間：那一段切開 */
    const t = [W(0, 0, 100, 0), W(50, 4, 50, 80)];
    const g2 = findGaps(t, 10);
    expect(g2).toHaveLength(1);
    const s2 = sealGaps(t, g2);
    expect(s2).toHaveLength(3);
    expect(findGaps(s2, 10)).toEqual([]);
  });

  it('接成折線：一條路與一個環', () => {
    const lines = chainSegments([
      W(0, 0, 10, 0),
      W(20, 0, 10, 0),
      W(20, 0, 30, 5),
      W(50, 50, 60, 50),
      W(60, 50, 60, 60),
      W(60, 60, 50, 50),
    ]);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toHaveLength(4);
    expect(lines[1]).toHaveLength(4);
    expect(lines[1][0]).toEqual(lines[1][3]);
  });
});

/* ---------- 視線 ---------- */

describe('視線', () => {
  const walls = [
    W(200, -1000, 200, 1000),
    W(0, -1000, 0, 1000),
    W(0, 100, 200, 100, 'door'),
    W(0, 300, 200, 300, 'window'),
  ];

  it('牆、關著的門擋住；窗、開著的門不擋', () => {
    const o = { x: 100, y: 200 };
    expect(lineOfSight(o, { x: 260, y: 200 }, walls)).toBe(false);
    expect(lineOfSight(o, { x: 100, y: 50 }, walls)).toBe(false);
    expect(lineOfSight(o, { x: 100, y: 350 }, walls)).toBe(true);
    const opened = walls.map((b) => (b.kind === 'door' ? { ...b, open: true } : b));
    expect(lineOfSight(o, { x: 100, y: 50 }, opened)).toBe(true);
  });

  it('看得到的範圍不會穿過牆', () => {
    const poly = sightPolygon({ x: 100, y: 200 }, walls, { range: 400, ring: 64 });
    expect(poly.length).toBeGreaterThan(64);
    for (const p of poly) {
      expect(p.x).toBeLessThanOrEqual(200 + 1e-6);
      expect(p.x).toBeGreaterThanOrEqual(-1e-6);
      expect(p.y).toBeGreaterThanOrEqual(100 - 1e-6);
    }
    /* 範圍內：最遠到半徑 */
    const free = sightPolygon({ x: 0, y: 0 }, [], { range: 50, ring: 16 });
    for (const p of free) expect(Math.hypot(p.x, p.y)).toBeCloseTo(50, 6);
  });
});

/* ---------- .dd2vtt ---------- */

describe('.dd2vtt', () => {
  it('欄位、座標（格）、門窗、光源、圖片', () => {
    const f = buildUvtt({
      width: 700,
      height: 500,
      pixelsPerGrid: 70,
      barriers: [
        W(70, 70, 210, 70),
        W(210, 70, 210, 210),
        { ...W(0, 0, 70, 0, 'door') },
        { ...W(0, 70, 0, 140, 'door'), open: true },
        W(140, 0, 140, 70, 'window'),
      ],
      lamps: [{ x: 350, y: 140, range: 4, color: '#f5a623' }],
      image: 'data:image/png;base64,QUJD',
    });
    expect(Object.keys(f)).toEqual([
      'format',
      'resolution',
      'line_of_sight',
      'objects_line_of_sight',
      'portals',
      'environment',
      'lights',
      'image',
    ]);
    expect(f.format).toBe(0.3);
    expect(f.resolution).toEqual({
      map_origin: { x: 0, y: 0 },
      map_size: { x: 10, y: Math.round((500 / 70) * 1e4) / 1e4 },
      pixels_per_grid: 70,
    });
    expect(f.line_of_sight).toEqual([
      [
        { x: 1, y: 1 },
        { x: 3, y: 1 },
        { x: 3, y: 3 },
      ],
    ]);
    expect(f.portals).toHaveLength(3);
    expect(f.portals[0]).toEqual({
      position: { x: 0.5, y: 0 },
      bounds: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
      ],
      rotation: 0,
      closed: true,
      freestanding: false,
    });
    expect(f.portals[1].closed).toBe(false);
    expect(f.portals[1].rotation).toBeCloseTo(Math.PI / 2, 6);
    expect(f.portals[2].closed).toBe(false);
    expect(f.lights).toEqual([
      { position: { x: 5, y: 2 }, range: 4, intensity: 1, color: 'fff5a623', shadows: true },
    ]);
    expect(f.environment).toEqual({ baked_lighting: false, ambient_light: 'ffffffff' });
    expect(f.image).toBe('QUJD');
  });

  it('裁切到匯出範圍：範圍外的牆拿掉、跨出去的切到邊上，乘上倍率', () => {
    const c = cropScene(
      [W(-50, 10, 50, 10), W(200, 200, 300, 200), { ...W(10, 0, 10, 40, 'door'), open: true }],
      [
        { x: 20, y: 20, range: 3, color: '#ffffff' },
        { x: 500, y: 20, range: 3, color: '#ffffff' },
      ],
      { x: 0, y: 0, w: 100, h: 100 },
      2,
    );
    expect(c.barriers).toEqual([W(0, 20, 100, 20), { ...W(20, 0, 20, 80, 'door'), open: true }]);
    expect(c.lamps).toEqual([{ x: 40, y: 40, range: 3, color: '#ffffff' }]);
    expect(
      clipSegment({ x: -10, y: -10 }, { x: -1, y: -1 }, { x: 0, y: 0, w: 10, h: 10 }),
    ).toBeNull();
  });
});
