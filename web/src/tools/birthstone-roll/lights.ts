/** 光：照進來的方向與顏色，還有寶石映出來的攝影棚（幾塊燈箱）。方向以畫面為準：0°＝右，90°＝上。 */
export interface Lamp {
  /** 燈箱在哪個方向（度）、多高（度） */
  at: number;
  high: number;
  /** 半寬、半高（離中心 1 遠時）、邊緣多柔 */
  wide: number;
  tall: number;
  soft: number;
  color: string;
  power: number;
}
export interface LightDef {
  id: string;
  name: string;
  /** 主光 */
  color: string;
  from: number;
  alt: number;
  power: number;
  size: number;
  /** 沒有燈的地方：上面與四周 */
  top: string;
  rim: string;
  /** 紙整體的亮度與偏色 */
  paper: string;
  lamps: readonly Lamp[];
}
const lamp = (
  at: number,
  high: number,
  wide: number,
  tall: number,
  power: number,
  color = '#ffffff',
  soft = 0.1,
): Lamp => ({ at, high, wide, tall, soft, color, power });

export const LIGHTS: readonly LightDef[] = [
  {
    id: 'studio',
    name: '柔和棚燈',
    color: '#fff6ea',
    from: 128,
    alt: 55,
    power: 100,
    size: 28,
    top: '#8b8f9c',
    rim: '#2b2d38',
    paper: '#fdfbf8',
    lamps: [
      lamp(128, 52, 0.62, 0.42, 3.4),
      lamp(20, 30, 0.2, 0.75, 1.9, '#e6efff'),
      lamp(250, 38, 0.45, 0.16, 1.5, '#fff0e2'),
      lamp(310, 58, 0.14, 0.42, 1.8),
      lamp(75, 14, 0.7, 0.1, 1.2),
    ],
  },
  {
    id: 'window',
    name: '窗邊早晨',
    color: '#ffe9c4',
    from: 150,
    alt: 34,
    power: 112,
    size: 12,
    top: '#a5b2c4',
    rim: '#3a4252',
    paper: '#fff8ec',
    lamps: [
      lamp(150, 40, 0.2, 0.46, 4.4, '#fff4da', 0.05),
      lamp(118, 40, 0.2, 0.46, 3.6, '#fff4da', 0.05),
      lamp(300, 24, 0.9, 0.3, 0.9, '#cfe0ff'),
      lamp(20, 62, 0.3, 0.2, 1.4),
    ],
  },
  {
    id: 'noon',
    name: '正午陽光',
    color: '#fffaf0',
    from: 100,
    alt: 62,
    power: 135,
    size: 5,
    top: '#8fbdf0',
    rim: '#4d6076',
    paper: '#ffffff',
    lamps: [
      lamp(100, 62, 0.16, 0.16, 7, '#fffbe8', 0.03),
      lamp(280, 28, 0.8, 0.22, 1.6, '#eaf4ff'),
      lamp(10, 45, 0.34, 0.24, 1.6),
      lamp(190, 45, 0.2, 0.34, 1.6),
    ],
  },
  {
    id: 'dusk',
    name: '夕陽',
    color: '#ffb277',
    from: 172,
    alt: 24,
    power: 120,
    size: 10,
    top: '#7d6aa0',
    rim: '#3b2740',
    paper: '#ffe9d8',
    lamps: [
      lamp(172, 26, 0.5, 0.2, 5, '#ffb46a', 0.12),
      lamp(172, 10, 1.2, 0.12, 2.4, '#ff7a5a', 0.2),
      lamp(350, 45, 0.5, 0.4, 0.9, '#a7a0ff'),
      lamp(80, 55, 0.2, 0.3, 1.2, '#ffd6c0'),
    ],
  },
  {
    id: 'moon',
    name: '月光',
    color: '#bcd2ff',
    from: 60,
    alt: 52,
    power: 105,
    size: 8,
    top: '#27345e',
    rim: '#0b1024',
    paper: '#aebfe6',
    lamps: [
      lamp(60, 54, 0.2, 0.2, 6, '#e6efff', 0.05),
      lamp(240, 32, 0.6, 0.12, 1, '#6f8cff'),
      lamp(150, 40, 0.12, 0.5, 1.3, '#b9ceff'),
      lamp(330, 30, 0.12, 0.5, 1, '#94b0ff'),
    ],
  },
  {
    id: 'candle',
    name: '燭光',
    color: '#ffbf70',
    from: -145,
    alt: 32,
    power: 112,
    size: 22,
    top: '#3a2417',
    rim: '#140b07',
    paper: '#f3d3a6',
    lamps: [
      lamp(215, 34, 0.12, 0.34, 7, '#ffd48a', 0.14),
      lamp(40, 24, 0.1, 0.26, 3.4, '#ffb45e', 0.14),
      lamp(130, 30, 0.08, 0.22, 2.6, '#ffc67a', 0.14),
      lamp(300, 60, 0.4, 0.3, 0.7, '#ff9a4a'),
    ],
  },
  {
    id: 'stage',
    name: '舞台聚光',
    color: '#ffffff',
    from: 90,
    alt: 56,
    power: 130,
    size: 6,
    top: '#14141f',
    rim: '#06060c',
    paper: '#d9dbe6',
    lamps: [
      lamp(90, 58, 0.14, 0.14, 9, '#ffffff', 0.04),
      lamp(200, 46, 0.12, 0.12, 6, '#cfe0ff', 0.04),
      lamp(340, 46, 0.12, 0.12, 6, '#ffe2cf', 0.04),
      lamp(270, 20, 0.9, 0.06, 1.4),
    ],
  },
  {
    id: 'neon',
    name: '霓虹',
    color: '#ff9ae8',
    from: 140,
    alt: 40,
    power: 118,
    size: 14,
    top: '#2a1a4a',
    rim: '#0c0820',
    paper: '#d8c8f0',
    lamps: [
      lamp(140, 44, 0.08, 0.7, 5, '#ff5fd2', 0.05),
      lamp(320, 40, 0.08, 0.7, 4.6, '#3fe6ff', 0.05),
      lamp(50, 50, 0.6, 0.07, 3.4, '#a77bff', 0.05),
      lamp(230, 34, 0.5, 0.07, 3, '#ffe066', 0.05),
    ],
  },
];
export const lightOf = (id: string): LightDef =>
  LIGHTS.find((l) => l.id === id) ?? (LIGHTS[0] as LightDef);
export const MAX_LAMPS = 5;
