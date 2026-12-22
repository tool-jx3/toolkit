/**
 * 招牌上的圖案（本站自己畫的，100 × 100 的格子）。
 * 每個圖案有兩種畫法：`solid` 是印在招牌上的實心圖（f 填滿、s 描線、x＝挖掉），`line` 是霓虹管走的線。
 * 路徑只用 M、L、C、Q、Z（絕對座標），霓虹管才能照同一套規則換成折線（draw/neon.ts）。
 */

export interface Mark {
  /** 填滿的路徑 */
  f?: string;
  /** 描線的路徑與粗細 */
  s?: string;
  w?: number;
  /** 從前面畫好的挖掉 */
  x?: boolean;
}

export interface Icon {
  name: string;
  solid: readonly Mark[];
  line: string;
}

const n = (v: number) => Math.round(v * 100) / 100;

/** 圓（四段曲線） */
function ring(cx: number, cy: number, rx: number, ry = rx): string {
  const a = rx * 0.5523;
  const b = ry * 0.5523;
  return `M${n(cx + rx)} ${cy}C${n(cx + rx)} ${n(cy + b)} ${n(cx + a)} ${n(cy + ry)} ${cx} ${n(cy + ry)}C${n(cx - a)} ${n(cy + ry)} ${n(cx - rx)} ${n(cy + b)} ${n(cx - rx)} ${cy}C${n(cx - rx)} ${n(cy - b)} ${n(cx - a)} ${n(cy - ry)} ${cx} ${n(cy - ry)}C${n(cx + a)} ${n(cy - ry)} ${n(cx + rx)} ${n(cy - b)} ${n(cx + rx)} ${cy}Z`;
}

/** 星形：外圈、內圈交錯的尖角 */
function spikes(points: number, cx: number, cy: number, R: number, r: number, from = -90): string {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const a = ((from + (i * 180) / points) * Math.PI) / 180;
    const q = i % 2 ? r : R;
    d += `${i ? 'L' : 'M'}${n(cx + Math.cos(a) * q)} ${n(cy + Math.sin(a) * q)}`;
  }
  return `${d}Z`;
}

/** 花瓣：繞著中心的圓 */
function petals(count: number, cx: number, cy: number, out: number, r: number): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = ((-90 + (i * 360) / count) * Math.PI) / 180;
    d += ring(n(cx + Math.cos(a) * out), n(cy + Math.sin(a) * out), r);
  }
  return d;
}

const box = (x: number, y: number, w: number, h: number): string =>
  `M${x} ${y}L${x + w} ${y}L${x + w} ${y + h}L${x} ${y + h}Z`;

export const ICONS = {
  cup: {
    name: '咖啡杯',
    solid: [
      { f: 'M16 42L72 42L72 58C72 76 61 84 44 84C27 84 16 76 16 58Z' },
      { s: 'M71 49C84 45 91 52 88 61C86 68 78 71 69 70', w: 7 },
      { f: 'M8 87L80 87C78 93 74 95 68 95L20 95C14 95 10 93 8 87Z' },
      { s: 'M32 33C26 26 38 21 32 12', w: 5 },
      { s: 'M46 33C40 26 52 21 46 10', w: 5 },
      { s: 'M60 33C54 26 66 21 60 12', w: 5 },
    ],
    line: 'M16 42L72 42C73 70 64 84 44 84C24 84 15 70 16 42M72 50C84 45 91 52 88 61C85 69 78 71 68 70M10 94L78 94M32 33C26 26 38 21 32 12M56 33C50 26 62 21 56 12',
  },
  tokkuri: {
    name: '酒壺與酒杯',
    solid: [
      {
        f: 'M26 6L48 6L45 18C44 28 45 32 52 39C60 47 62 56 62 68C62 84 58 94 52 94L22 94C16 94 12 84 12 68C12 56 14 47 22 39C29 32 30 28 29 18Z',
      },
      { f: 'M66 68L94 68C94 82 89 88 85 90L85 94L75 94L75 90C71 88 66 82 66 68Z' },
      { s: 'M13 62L61 62', w: 4, x: true },
      { s: 'M14 70L62 70', w: 4, x: true },
    ],
    line: 'M27 6L47 6C42 26 44 32 52 40C64 53 64 78 54 94L20 94C10 78 10 53 22 40C30 32 32 26 27 6M13 64L61 64M66 70L94 70C93 84 88 90 80 90C72 90 67 84 66 70M73 95L87 95',
  },
  beer: {
    name: '啤酒杯',
    solid: [
      { f: 'M18 36L66 36L63 94L21 94Z' },
      { s: 'M65 47L78 47C85 47 88 51 88 57L87 72C86 78 83 81 77 81L64 81', w: 7 },
      { f: petals(1, 26, 30, 0, 12) + ring(42, 24, 15) + ring(58, 30, 12) + box(18, 28, 48, 12) },
      { s: 'M31 50L32 84', w: 4, x: true },
      { s: 'M42 50L42 84', w: 4, x: true },
      { s: 'M53 50L52 84', w: 4, x: true },
    ],
    line: 'M18 40L22 94L62 94L66 40M66 50C84 46 88 52 87 64C86 78 82 82 64 81M18 40C8 32 16 18 28 22C32 8 52 8 56 22C68 18 76 32 66 40ZM36 52L37 84M49 52L48 84',
  },
  onsen: {
    name: '澡堂的熱氣',
    solid: [
      { s: 'M24 58C12 66 10 80 26 88C40 95 62 95 75 88C90 80 88 66 76 58', w: 9 },
      { s: 'M32 74C24 62 40 52 32 40C27 32 28 26 33 20', w: 8 },
      { s: 'M50 72C40 56 60 46 50 30C44 21 45 14 51 7', w: 8 },
      { s: 'M68 74C60 62 76 52 68 40C63 32 64 26 69 20', w: 8 },
    ],
    line: 'M24 58C10 68 12 82 28 88C42 93 60 93 74 88C88 82 90 68 76 58M32 72C24 60 40 52 32 40C27 32 28 26 33 20M50 72C40 56 60 46 50 30C44 21 45 14 51 7M68 72C60 60 76 52 68 40C63 32 64 26 69 20',
  },
  scissors: {
    name: '剪刀',
    solid: [
      { s: ring(27, 78, 13), w: 8 },
      { s: ring(73, 78, 13), w: 8 },
      { f: 'M33 68L62 8C66 14 66 20 63 27L44 73Z' },
      { f: 'M67 68L38 8C34 14 34 20 37 27L56 73Z' },
      { f: ring(50, 52, 3.4), x: true },
    ],
    line: `${ring(27, 79, 13)}${ring(73, 79, 13)}M34 68L64 8M66 68L36 8`,
  },
  camera: {
    name: '相機',
    solid: [
      { f: 'M8 32L30 32L36 20L64 20L70 32L92 32L92 84L8 84Z' },
      { f: ring(50, 57, 20), x: true },
      { f: ring(50, 57, 14) },
      { f: box(76, 38, 10, 7), x: true },
      { s: 'M9 46L28 46', w: 3, x: true },
    ],
    line: `M8 34L30 34L36 21L64 21L70 34L92 34L92 84L8 84Z${ring(50, 58, 18)}`,
  },
  fish: {
    name: '魚',
    solid: [
      { f: 'M6 52C20 28 48 24 70 46L92 28C88 44 88 60 92 76L70 58C48 80 20 76 6 52Z' },
      { f: ring(23, 47, 4), x: true },
      { s: 'M36 36C42 46 42 58 36 68', w: 3.5, x: true },
      { s: 'M48 40L54 52L48 64', w: 3, x: true },
    ],
    line: `M70 47C48 24 20 28 6 52C20 76 48 80 70 57L92 76C87 60 87 44 92 28ZM36 37C43 47 43 57 36 67${ring(22, 48, 3)}`,
  },
  medicine: {
    name: '藥瓶',
    solid: [
      { f: box(34, 6, 32, 13) },
      { f: 'M38 22L62 22L62 30C74 34 78 42 78 52L78 94L22 94L22 52C22 42 26 34 38 30Z' },
      { f: box(29, 52, 42, 32), x: true },
      { f: box(46, 56, 8, 24) },
      { f: box(38, 64, 24, 8) },
    ],
    line: 'M34 8L66 8L66 20L34 20ZM38 20L38 30C26 34 22 42 22 54L22 94L78 94L78 54C78 42 74 34 62 30L62 20M50 54L50 82M36 68L64 68',
  },
  bed: {
    name: '旅館的床',
    solid: [
      { f: box(6, 26, 8, 62) },
      { f: box(86, 52, 8, 36) },
      { f: box(6, 66, 88, 11) },
      { f: 'M36 48L78 48C86 48 90 53 90 60L90 63L36 63Z' },
      { f: ring(24, 54, 9) },
    ],
    line: `M8 26L8 88M92 88L92 60C92 52 88 48 80 48L38 48L38 66M8 68L92 68${ring(23, 54, 8)}`,
  },
  star: {
    name: '星星',
    solid: [{ f: spikes(5, 50, 53, 47, 19) }],
    line: spikes(5, 50, 53, 46, 19),
  },
  arrow: {
    name: '箭頭',
    solid: [{ f: 'M5 38L56 38L56 18L95 50L56 82L56 62L5 62Z' }],
    line: 'M6 38L56 38L56 18L94 50L56 82L56 62L6 62Z',
  },
  book: {
    name: '書',
    solid: [
      {
        f: 'M48 26C36 17 20 15 6 19L6 80C20 76 36 78 48 87ZM52 26C64 17 80 15 94 19L94 80C80 76 64 78 52 87Z',
      },
      { s: 'M15 34C24 33 32 35 40 39M15 48C24 47 32 49 40 53', w: 3.4, x: true },
      { s: 'M85 34C76 33 68 35 60 39M85 48C76 47 68 49 60 53', w: 3.4, x: true },
    ],
    line: 'M50 28C38 18 22 15 6 19L6 80C22 76 38 78 50 88C62 78 78 76 94 80L94 19C78 15 62 18 50 28L50 88',
  },
  clock: {
    name: '時鐘',
    solid: [
      { f: ring(50, 52, 42) },
      { f: ring(50, 52, 34), x: true },
      { s: 'M50 52L50 28', w: 7 },
      { s: 'M50 52L67 61', w: 6 },
      { f: ring(50, 52, 5) },
      { f: box(47, 19, 6, 7) + box(47, 78, 6, 7) + box(17, 49, 7, 6) + box(76, 49, 7, 6) },
      { f: 'M40 3L60 3L57 11L43 11Z' },
    ],
    line: `${ring(50, 52, 40)}M50 28L50 53L67 62M42 5L58 5`,
  },
  tile: {
    name: '麻將牌',
    solid: [
      {
        f: 'M24 8L76 8C82 8 85 11 85 17L85 83C85 89 82 92 76 92L24 92C18 92 15 89 15 83L15 17C15 11 18 8 24 8Z',
      },
      { f: box(23, 16, 54, 68), x: true },
      { s: 'M34 34L66 34L66 56L34 56Z', w: 6 },
      { s: 'M50 22L50 78', w: 6 },
    ],
    line: 'M24 8L76 8C82 8 85 11 85 17L85 83C85 89 82 92 76 92L24 92C18 92 15 89 15 83L15 17C15 11 18 8 24 8ZM33 34L67 34L67 57L33 57ZM50 22L50 78',
  },
  film: {
    name: '放映機',
    solid: [
      { f: ring(28, 26, 19) },
      { f: ring(64, 23, 16) },
      { f: ring(28, 26, 6) + ring(64, 23, 5), x: true },
      { f: 'M12 46L74 46L74 82L12 82Z' },
      { f: 'M77 58L94 48L94 80L77 70Z' },
      { f: 'M26 84L34 84L28 97L20 97ZM52 84L60 84L66 97L58 97Z' },
    ],
    line: `${ring(28, 26, 17)}${ring(64, 25, 14)}M12 48L74 48L74 82L12 82ZM74 60L93 50L93 80L74 70M28 83L20 96M58 83L66 96`,
  },
  bowl: {
    name: '湯麵',
    solid: [
      { f: 'M6 48L94 48C93 70 80 83 66 87L66 94L34 94L34 87C20 83 7 70 6 48Z' },
      { s: 'M12 58L88 58', w: 3.4, x: true },
      { s: 'M56 45L90 10', w: 4.5 },
      { s: 'M66 45L97 18', w: 4.5 },
      { s: 'M22 40C16 32 28 26 22 16', w: 5 },
      { s: 'M38 40C32 32 44 26 38 14', w: 5 },
    ],
    line: 'M6 50L94 50C93 74 78 88 50 88C22 88 7 74 6 50ZM34 95L66 95M58 42L90 10M22 40C16 32 28 26 22 16M39 40C33 32 45 26 39 14',
  },
  moon: {
    name: '月亮',
    solid: [
      { f: 'M58 6C30 12 18 40 28 64C38 88 66 96 88 80C62 84 44 70 40 48C37 30 44 14 58 6Z' },
      { f: spikes(4, 74, 32, 15, 4.5) },
    ],
    line: `M58 8C30 14 18 40 28 64C38 86 64 94 86 80C62 82 46 68 42 48C39 32 46 16 58 8Z${spikes(4, 76, 34, 15, 5)}`,
  },
  note: {
    name: '音符',
    solid: [
      { f: ring(24, 80, 15, 11) + ring(74, 70, 15, 11) },
      { f: 'M32 20L89 8L89 70L82 70L82 30L39 39L39 80L32 80Z' },
    ],
    line: `M37 79L37 22L86 11L86 69M37 38L86 27${ring(25, 80, 12, 9)}${ring(74, 70, 12, 9)}`,
  },
  gem: {
    name: '寶石',
    solid: [
      { f: 'M24 16L76 16L96 42L50 92L4 42Z' },
      { s: 'M5 42L95 42', w: 3.6, x: true },
      { s: 'M24 17L36 42L50 90L64 42L76 17', w: 3.6, x: true },
      { s: 'M36 41L50 17L64 41', w: 3.6, x: true },
    ],
    line: 'M24 16L76 16L95 42L50 91L5 42ZM5 42L95 42M36 42L50 90L64 42L50 17Z',
  },
  flower: {
    name: '梅花',
    solid: [
      { f: petals(5, 50, 52, 26, 19) },
      { f: ring(50, 52, 13), x: true },
      { f: ring(50, 52, 7) },
    ],
    line: petals(5, 50, 52, 27, 17) + ring(50, 52, 8),
  },
  candy: {
    name: '糖果',
    solid: [
      { f: ring(50, 50, 24) },
      { f: 'M28 44L6 28C10 40 10 60 6 72L28 56Z' },
      { f: 'M72 44L94 28C90 40 90 60 94 72L72 56Z' },
      { s: 'M40 31C50 40 50 58 39 69M58 29C68 40 68 58 58 71', w: 4, x: true },
    ],
    line: `${ring(50, 50, 23)}M29 42L7 28C11 42 11 58 7 72L29 58M71 42L93 28C89 42 89 58 93 72L71 58M44 28C54 42 54 58 44 72`,
  },
  crown: {
    name: '皇冠',
    solid: [
      { f: 'M8 28L28 52L50 14L72 52L92 28L84 76L16 76Z' },
      { f: box(16, 81, 68, 11) },
      { f: ring(8, 24, 6) + ring(50, 10, 6) + ring(92, 24, 6) },
    ],
    line: 'M8 28L28 52L50 14L72 52L92 28L84 76L16 76ZM17 90L83 90',
  },
  phone: {
    name: '電話',
    solid: [
      {
        f: 'M8 36C8 18 26 12 50 12C74 12 92 18 92 36L92 46L70 46L68 34C58 30 42 30 32 34L30 46L8 46Z',
      },
      { f: 'M36 42L64 42L86 78C88 86 84 92 78 92L22 92C16 92 12 86 14 78Z' },
      { f: ring(50, 68, 15), x: true },
      { f: ring(50, 68, 8) },
    ],
    line: `M8 36C8 18 26 12 50 12C74 12 92 18 92 36L92 45L70 45L68 34C58 30 42 30 32 34L30 45L8 45ZM36 40L16 78C12 86 16 92 22 92L78 92C84 92 88 86 84 78L64 40${ring(50, 68, 14)}`,
  },
  sun: {
    name: '山與日出',
    solid: [
      { f: ring(50, 40, 21) },
      { f: 'M2 88L38 40C42 35 46 34 50 39L55 45L60 40L98 88Z', x: true },
      { f: 'M6 88L36 48L44 54L51 48L58 55L63 49L94 88Z' },
      {
        s: 'M50 14L50 3M28 21L20 11M72 21L80 11M16 38L4 34M84 38L96 34',
        w: 5.5,
      },
    ],
    line: 'M4 88L40 44C46 38 54 38 60 44L96 88ZM30 40C28 14 72 14 70 40M50 14L50 4M27 21L20 12M73 21L80 12',
  },
} as const satisfies Record<string, Icon>;

export type IconId = keyof typeof ICONS;
export const ICON_IDS = Object.keys(ICONS) as IconId[];
export const isIcon = (v: unknown): v is IconId => typeof v === 'string' && v in ICONS;
export const iconOf = (id: IconId): Icon => ICONS[id];

/* ---------- 路徑 → 折線 ---------- */

export type Point = readonly [number, number];

export interface Line {
  points: Point[];
  closed: boolean;
}

/** M、L、C、Q、Z（絕對座標）換成折線；曲線切成 segments 段 */
export function pathLines(d: string, segments = 10): Line[] {
  const out: Line[] = [];
  let line: { points: [number, number][]; closed: boolean } | null = null;
  for (const [, op, args] of d.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) {
    const v = (args.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
    if (op === 'Z') {
      if (line) line.closed = true;
      line = null;
      continue;
    }
    if (op === 'M') {
      line = { points: [[v[0], v[1]]], closed: false };
      out.push(line);
      for (let i = 2; i + 1 < v.length; i += 2) line.points.push([v[i], v[i + 1]]);
      continue;
    }
    if (!line) continue;
    const [x0, y0] = line.points[line.points.length - 1];
    if (op === 'L') for (let i = 0; i + 1 < v.length; i += 2) line.points.push([v[i], v[i + 1]]);
    else
      for (let i = 1; i <= segments; i++) {
        const t = i / segments;
        const u = 1 - t;
        if (op === 'C')
          line.points.push([
            u * u * u * x0 + 3 * u * u * t * v[0] + 3 * u * t * t * v[2] + t * t * t * v[4],
            u * u * u * y0 + 3 * u * u * t * v[1] + 3 * u * t * t * v[3] + t * t * t * v[5],
          ]);
        else
          line.points.push([
            u * u * x0 + 2 * u * t * v[0] + t * t * v[2],
            u * u * y0 + 2 * u * t * v[1] + t * t * v[3],
          ]);
      }
  }
  /* 收尾回到起點的那一點和起點重疊 */
  for (const l of out) {
    const a = l.points[0];
    const b = l.points[l.points.length - 1];
    if (l.closed && l.points.length > 2 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01)
      l.points.pop();
  }
  return out;
}
