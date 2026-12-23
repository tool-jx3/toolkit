/**
 * 伴奏、貝斯、鼓的節奏型：一個字是十六分音符，十六個字一小節。
 * 都是各種曲風共用的基本型，改寫自かんたんBGMメーカー（MIT，見 UPSTREAM_LICENSE）；〔本站〕的是另外加的。
 */
export type CompPattern =
  /** x 彈、X 重彈、- 延長、. 休息；strum 的 D／U 是往下、往上刷 */
  | { type: 'block' | 'strum'; beats: string; gate: number }
  /** 分解和弦：order 是和弦的第幾個音，超過就高八度 */
  | { type: 'arp'; step: number; order: readonly number[]; ring: boolean; wide?: boolean };
const block = (beats: string, gate: number): CompPattern => ({ type: 'block', beats, gate });
const strum = (beats: string, gate: number): CompPattern => ({ type: 'strum', beats, gate });
const arp = (step: number, order: number[], ring: boolean, wide?: boolean): CompPattern => ({
  type: 'arp',
  step,
  order,
  ring,
  wide,
});
const WAVE = [0, 1, 2, 3, 4, 3, 2, 1];
export const COMP = {
  sustain: block('x---------------', 1),
  half: block('x-------x-------', 0.97),
  quarters: block('x---x---x---x---', 0.88),
  eighths: block('X-x-x-x-X-x-x-x-', 0.75),
  push: block('x--x--x-x--x--x-', 0.85),
  offbeat: block('..x...x...x...x.', 0.5),
  stabs: block('X..x..x...x.....', 0.45),
  oompah: block('....x.......x...', 0.5),
  lazy: block('x-------..x-----', 0.95),
  charleston: block('x-----x---------', 0.9),
  strumSlow: strum('D-------D---U---', 1),
  strum8: strum('D---D-U---U-D-U-', 1),
  strum16: strum('D-DUD-DUD-DUD-DU', 0.9),
  arpSlow: arp(4, [0, 1, 2, 3], true),
  arpUp: arp(2, [0, 1, 2, 3], true),
  arpWave: arp(2, WAVE, true),
  arpBallad: arp(2, WAVE, true, true),
  arpFast: arp(1, WAVE, false),
  /* 〔本站〕 */
  tick: block('x.x.....x.x.....', 0.4),
  gate: block('X.xx.xX.xx.xX.x.', 0.6),
} as const satisfies Record<string, CompPattern>;
export type CompName = keyof typeof COMP;

/** R 根音、5 五度、8 高八度、3 三度、A 往下一個和弦靠近的音 */
export const BASS = {
  whole: 'R---------------',
  half: 'R-------R-------',
  rootFifth: 'R-------5-------',
  eighths: 'R-R-R-R-R-R-R-R-',
  pop: 'R--R--R-R---5-A-',
  octave: 'R-8-R-8-R-8-R-8-',
  offbeat: '..R-..R-..R-..R-',
  gallop: 'R-RRR-RRR-RRR-RR',
  drive: 'R.R.R.R.R.R.R.R.',
  walking: 'R---3---5---A---',
  oompah: 'R-......5-......',
  lofi: 'R-----R-..R---A-',
  ballad: 'R-------5---R---',
  chip: 'R-8-R-8-5-8-R-A-',
  wafu: 'R-------R---5---',
  steady: 'R---5---R---5---',
  huayno: 'R--R-5--R--R-5--',
  /* 〔本站〕 */
  heartbeat: 'R.R.............',
  sneak: 'R-..5-..R-..A-..',
} as const;
export type BassName = keyof typeof BASS;

/**
 * 鼓：K 大鼓、S 小鼓、H 銅鈸、O 開的銅鈸、C 碎音鈸、T／M／L 三個通鼓、P 拍手、W 木頭、Z 沙鈴；
 * X 重、x 普通、o 輕。三種熱鬧程度；fills 是小節後半的過門。
 */
export type DrumKey = 'K' | 'S' | 'H' | 'O' | 'C' | 'T' | 'M' | 'L' | 'P' | 'W' | 'Z';
export type DrumBar = Partial<Record<DrumKey, string>>;
export interface DrumStyle {
  levels: readonly [DrumBar, DrumBar, DrumBar];
  fills: readonly DrumBar[];
}
const E8 = 'x.x.x.x.x.x.x.x.';
const BACK = '....x.......x...';
const OFF = '..x...x...x...x.';
const FOUR = 'x...x...x...x...';
const HALVES = 'x.......x.......';
export const DRUMS = {
  pop: {
    levels: [
      { K: HALVES, H: 'o...o...o...o...' },
      { K: 'x.......x.x.....', S: BACK, H: E8 },
      { K: 'x.....x.x.x.....', S: '....X.......X...', H: E8, O: '..............x.' },
    ],
    fills: [
      { K: 'x.......', S: 'xx......', T: '..xx....', M: '....xx..', L: '......xX' },
      { K: 'x...x...', S: '..x.xxxX' },
    ],
  },
  four: {
    levels: [
      { K: FOUR, H: '..o...o...o...o.' },
      { K: FOUR, P: BACK, O: OFF },
      { K: FOUR, P: BACK, O: OFF, H: '.o.o.o.o.o.o.o.o' },
    ],
    fills: [
      { K: 'x...x...', P: 'x.x.xxxx' },
      { K: 'x...x...', S: 'xxxxxxXX' },
    ],
  },
  ballad: {
    levels: [
      { K: 'x...............', H: 'o...o...o...o...' },
      { K: 'x.........x.....', S: '........x.......', H: E8 },
      { K: 'x.....x...x.....', S: '........X.......', H: E8, O: '..............o.' },
    ],
    fills: [
      { K: 'x.......', S: 'x.......', T: '....xx..', L: '......xx' },
      { K: 'x.......', S: 'x...x.xx' },
    ],
  },
  shuffle: {
    levels: [
      { Z: E8, W: BACK },
      { K: 'x.....x.x.......', W: BACK, Z: E8 },
      { K: 'x.....x.x.....x.', S: BACK, H: E8 },
    ],
    fills: [{ K: 'x.......', S: '..x.x.xx' }],
  },
  boombap: {
    levels: [
      { K: HALVES, H: 'o.o.o.o.o.o.o.o.' },
      { K: 'x......x..x.....', S: BACK, H: E8 },
      { K: 'x......x..x...x.', S: '....x.......x..o', H: 'x.xox.x.x.xox.x.' },
    ],
    fills: [{ K: 'x.x.....', S: '....x..o' }],
  },
  battle: {
    levels: [
      { K: FOUR, H: E8 },
      { K: 'x..x..x.x..x..x.', S: BACK, H: 'xoxoxoxoxoxoxoxo' },
      { K: 'x.xxx.x.x.xxx.x.', S: '....X.......X...', H: 'XoxoXoxoXoxoXoxo' },
    ],
    fills: [
      { K: 'x.x.x.x.', S: 'xxxxXXXX' },
      { K: 'x.......', S: 'xx......', T: '..xx....', M: '....xx..', L: '......XX' },
    ],
  },
  epic: {
    levels: [
      { L: HALVES },
      { K: HALVES, L: 'x..x..x.x..x..x.', S: BACK },
      { K: 'x..x..x.x..x..x.', S: '....X..x....X.xx', L: 'x..x..x.x..x..x.' },
    ],
    fills: [{ K: 'x.......', S: 'xxxxxxxX', L: 'x.x.x.x.' }],
  },
  chip: {
    levels: [
      { K: HALVES, H: OFF },
      { K: 'x.......x.x.....', S: BACK, H: E8 },
      { K: 'x...x...x.x.x...', S: '....x.......x.x.', H: 'xoxoxoxoxoxoxoxo' },
    ],
    fills: [
      { K: 'x.......', S: 'x.x.xxxx' },
      { T: 'xx......', M: '..xx....', L: '....xx..', S: '......xx' },
    ],
  },
  calm: {
    levels: [
      {},
      { K: 'o...............', Z: 'o.o.o.o.o.o.o.o.' },
      { K: HALVES, Z: 'x.o.x.o.x.o.x.o.', W: '....o.......o...' },
    ],
    fills: [],
  },
  horror: {
    levels: [
      { K: 'o..o............' },
      { K: 'x..o............', L: '........o.......' },
      { K: 'x..o....x..o....', L: 'x.......o.......' },
    ],
    fills: [],
  },
  oompah: {
    levels: [
      { W: BACK },
      { K: HALVES, W: BACK, Z: '..o...o...o...o.' },
      { K: HALVES, S: BACK, W: OFF },
    ],
    fills: [{ K: 'x.......', S: 'x.x.x.xx' }, { W: 'x.x.xxxx' }],
  },
  taiko: {
    levels: [
      { K: HALVES, W: BACK },
      { K: 'x.....x.x.......', S: OFF, H: FOUR },
      { K: 'x..x..x.x..x..x.', S: E8, H: FOUR },
    ],
    fills: [
      { K: 'x.x.x.x.', S: 'xxxxXXXX' },
      { K: 'X..X..X.', T: '.x..x..x' },
    ],
  },
  jazz: {
    levels: [
      { H: 'x...x.x.x...x.x.' },
      { H: 'x...x.x.x...x.x.', O: BACK, K: 'o.......o.......' },
      { H: 'x...x.x.x...x.x.', O: BACK, K: 'o...o...o...o...', S: '..........o...o.' },
    ],
    fills: [
      { H: 'x...x.x.', S: 'o.x.o.xX' },
      { H: 'x.......', S: '..x..x.x', K: 'x.......' },
    ],
  },
  sleigh: {
    levels: [
      { Z: E8 },
      { K: HALVES, S: BACK, Z: E8 },
      { K: 'x.......x.x.....', S: BACK, Z: 'xoxoxoxoxoxoxoxo', O: '..............x.' },
    ],
    fills: [
      { K: 'x.......', S: 'x.x.xxxx' },
      { Z: 'x.......', S: '..x.x.x.', T: '......xx' },
    ],
  },
  celtic: {
    levels: [
      { K: HALVES, H: BACK },
      { K: 'x..x..x.x..x..x.', H: E8 },
      { K: 'x.oxx.oxx.oxx.ox', S: BACK, H: E8 },
    ],
    fills: [{ K: 'x.x.xxxx' }, { K: 'x.......', T: '..xx....', M: '....xx..', L: '......xx' }],
  },
  andes: {
    levels: [
      { H: E8 },
      { K: 'x..x.x..x..x.x..', H: E8 },
      { K: 'x..x.x..x..x.x..', H: 'xoxoxoxoxoxoxoxo', W: OFF },
    ],
    fills: [
      { K: 'x..x.x..', O: '......x.' },
      { K: 'x.......', T: 'x.x.....', M: '....x.x.', L: '......xx' },
    ],
  },
  /* 〔本站〕 */
  ritual: {
    levels: [
      { L: 'x...............', W: '........o.......' },
      { K: 'x.....x.........', L: '..........x...x.' },
      { K: 'x.....x.x.....x.', L: '...x......x..x..', W: BACK },
    ],
    fills: [{ L: 'x.x.xxxx', K: 'x...x...' }],
  },
  ticking: {
    levels: [
      { W: 'x...o...x...o...' },
      { W: 'x...o...x...o...', K: 'x..........x....' },
      { W: 'x.o.x.o.x.o.x.o.', K: 'x......x...x....', S: '............o...' },
    ],
    fills: [{ W: 'x.x.x.x.', S: '....o.oo' }],
  },
} as const satisfies Record<string, DrumStyle>;
export type DrumStyleName = keyof typeof DRUMS;
