/** 12 種星球：預設的顏色與可以調的東西 */
export const KINDS = [
  'terran',
  'ocean',
  'dry',
  'ice',
  'lava',
  'moon',
  'gas',
  'ringed',
  'star',
  'asteroid',
  'galaxy',
  'hole',
] as const;
export type Kind = (typeof KINDS)[number];
export interface KindInfo {
  label: string;
  /** 顏色的名字與預設；順序就是程式裡用的順序 */
  colors: readonly (readonly [name: string, color: string])[];
  /** 影子的顏色 */
  shade: string;
  /** 「水的多寡」這一類滑桿的名字；沒有就不顯示 */
  amount?: string;
  clouds: boolean;
  ring: boolean;
  /** 有實體的球（可以加環、衛星、調光線） */
  ball: boolean;
}
export const KIND: Readonly<Record<Kind, KindInfo>> = {
  terran: {
    label: '地球型',
    colors: [
      ['深海', '#23477f'],
      ['淺海', '#3f86b8'],
      ['平原', '#7fb353'],
      ['森林', '#46873f'],
      ['山', '#9a8a68'],
      ['冰', '#eef5fa'],
      ['雲', '#ffffff'],
    ],
    shade: '#120f2c',
    amount: '海的多寡',
    clouds: true,
    ring: false,
    ball: true,
  },
  ocean: {
    label: '群島與海',
    colors: [
      ['深海', '#0f5f86'],
      ['淺海', '#2fb3ad'],
      ['沙灘', '#f0dda0'],
      ['叢林', '#3f9b5a'],
      ['山', '#5f6f4a'],
      ['冰', '#e8fbf6'],
      ['雲', '#ffffff'],
    ],
    shade: '#0b1636',
    amount: '海的多寡',
    clouds: true,
    ring: false,
    ball: true,
  },
  dry: {
    label: '乾燥',
    colors: [
      ['沙地', '#e8a55c'],
      ['岩石', '#c4703d'],
      ['高原', '#f5cf8d'],
      ['峽谷', '#7c3526'],
      ['極冠', '#fbeedd'],
      ['沙塵', '#ffe2b0'],
    ],
    shade: '#2a0f22',
    amount: '峽谷的多寡',
    clouds: true,
    ring: false,
    ball: true,
  },
  ice: {
    label: '冰封',
    colors: [
      ['雪', '#f4fbff'],
      ['冰', '#bfe3f2'],
      ['裂縫', '#5a93c4'],
      ['冰湖', '#3c63a8'],
      ['極光雪', '#d9f2ff'],
      ['雲', '#ffffff'],
    ],
    shade: '#1a1f52',
    amount: '裂縫的多寡',
    clouds: true,
    ring: false,
    ball: true,
  },
  lava: {
    label: '熔岩',
    colors: [
      ['岩殼', '#5a3a42'],
      ['焦岩', '#3a2430'],
      ['火山', '#86564c'],
      ['熔岩', '#ff6a21'],
      ['最燙的', '#ffd35a'],
      ['煙', '#7a6470'],
    ],
    shade: '#120714',
    amount: '熔岩的多寡',
    clouds: true,
    ring: false,
    ball: true,
  },
  moon: {
    label: '沒有大氣',
    colors: [
      ['地面', '#b9bcc4'],
      ['暗處', '#8a8d9a'],
      ['亮處', '#dcdde0'],
      ['隕石坑', '#6a6b7c'],
    ],
    shade: '#14142a',
    amount: '隕石坑的多寡',
    clouds: false,
    ring: false,
    ball: true,
  },
  gas: {
    label: '氣態巨星',
    colors: [
      ['條紋一', '#f2dcb4'],
      ['條紋二', '#d99b62'],
      ['條紋三', '#a9583c'],
      ['條紋四', '#f7efdd'],
      ['風暴', '#c8472f'],
    ],
    shade: '#2b0f26',
    amount: '條紋的多寡',
    clouds: false,
    ring: false,
    ball: true,
  },
  ringed: {
    label: '有環的巨星',
    colors: [
      ['條紋一', '#cfd6f0'],
      ['條紋二', '#8d97d4'],
      ['條紋三', '#5a61ad'],
      ['條紋四', '#eef0fb'],
      ['風暴', '#ffffff'],
    ],
    shade: '#160f3a',
    amount: '條紋的多寡',
    clouds: false,
    ring: true,
    ball: true,
  },
  star: {
    label: '恆星',
    colors: [
      ['最亮', '#fffbe0'],
      ['亮', '#ffd95a'],
      ['表面', '#ff9d2e'],
      ['黑子', '#d8501f'],
      ['火焰', '#ff7a2a'],
    ],
    shade: '#5a1020',
    amount: '火焰的多寡',
    clouds: false,
    ring: false,
    ball: false,
  },
  asteroid: {
    label: '小行星',
    colors: [
      ['岩石', '#a39a92'],
      ['暗處', '#7b7078'],
      ['亮處', '#cfc7b8'],
    ],
    shade: '#17131f',
    amount: '坑洞的多寡',
    clouds: false,
    ring: false,
    ball: false,
  },
  galaxy: {
    label: '星系',
    colors: [
      ['最外面', '#3a2a6e'],
      ['外圍', '#5a4aa8'],
      ['旋臂', '#6f86dc'],
      ['亮的旋臂', '#a8d2f2'],
      ['核心外', '#ffe9c0'],
      ['核心', '#ffffff'],
    ],
    shade: '#0d0820',
    amount: '星塵的多寡',
    clouds: false,
    ring: false,
    ball: false,
  },
  hole: {
    label: '黑洞',
    colors: [
      ['黑洞', '#0a0810'],
      ['光環', '#fff6dc'],
      ['最燙的', '#ffe08a'],
      ['吸積盤', '#ff9a3c'],
      ['外圍', '#c4482c'],
      ['最外面', '#6a2036'],
    ],
    shade: '#0a0810',
    amount: '吸積盤的多寡',
    clouds: false,
    ring: false,
    ball: false,
  },
};
/** 其他的配色：和預設的顏色一樣多，照順序換 */
export const RECOLORS: Readonly<Record<Kind, readonly (readonly [string, readonly string[]])[]>> = {
  terran: [
    ['秋天', ['#1f3f66', '#4b87a6', '#d9a441', '#b0522c', '#7d6a58', '#f7f2e8', '#fff8ec']],
    ['紫色植物', ['#2b2a5e', '#4b63b0', '#b27bd0', '#7a3f99', '#6b5a7a', '#f2ecff', '#ffffff']],
    ['毒霧', ['#2c4a22', '#5d8a2f', '#c4c24a', '#8a8f2e', '#5f5636', '#eef0c0', '#e3ee9a']],
  ],
  ocean: [
    ['夕陽', ['#4a2a6a', '#c4567a', '#ffd9a0', '#e08a4a', '#8a4a5a', '#fff0e0', '#ffe3d0']],
    ['深藍', ['#0b2a5a', '#1f6ab0', '#e8e0c0', '#5a8a7a', '#48586a', '#eaf6ff', '#ffffff']],
  ],
  dry: [
    ['火星', ['#c4623a', '#94402a', '#dd8a5a', '#5a2018', '#f4e6dc', '#e8a888']],
    ['鹽湖', ['#e6e2d0', '#c4b8a0', '#f8f6ec', '#8a7a78', '#ffffff', '#fffaf0']],
    ['銅綠', ['#6fae94', '#3f7a6c', '#a8d8bc', '#7a4a2c', '#eaf6ee', '#c8ead8']],
  ],
  ice: [
    ['粉雪', ['#fff4f8', '#f4cfdf', '#c47aa8', '#8a4a94', '#ffe6ef', '#ffffff']],
    ['甲烷', ['#f0fbe8', '#c4e4b8', '#5aa884', '#2f6e74', '#e2f6d8', '#ffffff']],
  ],
  lava: [
    ['藍焰', ['#3a3f58', '#23263c', '#586080', '#2f8cff', '#bff2ff', '#5a6078']],
    ['毒岩漿', ['#40443a', '#262a24', '#626a50', '#8be02f', '#f2ffa0', '#5c6650']],
  ],
  moon: [
    ['鏽月', ['#c09a84', '#94685c', '#e0c4ac', '#6e4448']],
    ['夜藍', ['#7f8fb8', '#566290', '#b0bede', '#3e4670']],
  ],
  gas: [
    ['海王', ['#6ab4e8', '#3f7fd0', '#2c55a4', '#a8dcf6', '#f0fbff']],
    ['草莓', ['#ffd4dc', '#f294a8', '#c4587c', '#fff0ee', '#a83a5e']],
    ['抹茶', ['#dbe8b8', '#a8c47a', '#6f9454', '#f4f8e4', '#4e7040']],
  ],
  ringed: [
    ['土星', ['#ecd8a4', '#d0ac70', '#a8804c', '#f8edcc', '#fff8e4']],
    ['玫瑰金', ['#f4ccc4', '#d89a98', '#a4646e', '#fde8e0', '#ffffff']],
  ],
  star: [
    ['藍巨星', ['#ffffff', '#c4ecff', '#6ab4ff', '#3a6ae0', '#7ac4ff']],
    ['紅矮星', ['#ffd0a0', '#ff8a5a', '#e0462f', '#94202c', '#ff5a3a']],
    ['白矮星', ['#ffffff', '#f2f4ff', '#d4daf4', '#9aa4d0', '#e4e8ff']],
  ],
  asteroid: [
    ['鐵', ['#9a8478', '#6c5450', '#c8b4a0']],
    ['冰塊', ['#a8c4d8', '#7490b4', '#e0f0f8']],
    ['金', ['#d8a83c', '#a4702c', '#fbe08a']],
  ],
  galaxy: [
    ['火紅', ['#4a1a2c', '#8a2c3c', '#d85a3c', '#ffa85a', '#ffe8b0', '#ffffff']],
    ['翠綠', ['#143a40', '#1f6a64', '#3aa884', '#a0e8b0', '#f4ffd0', '#ffffff']],
  ],
  hole: [
    ['冰藍', ['#06080f', '#f0fbff', '#bfeaff', '#5ab0ff', '#3560c4', '#241f6a']],
    ['紫電', ['#0a0612', '#fff0ff', '#f0c0ff', '#b86aff', '#7430c0', '#3a1a6a']],
  ],
};
