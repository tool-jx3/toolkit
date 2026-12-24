/**
 * 內建的錄音（CC0，出處見 UPSTREAM_LICENSE）：全部接成一個檔案 foley.mp3，這裡記每一段的起點與長度（48 kHz 的取樣數）。
 * 檔案最前面有一聲短促的「嗒」用來對時：MP3 解碼後前面會多出一小段，每個瀏覽器不一樣。
 */
export const RATE = 48000;
/** 「嗒」在第幾個取樣、錄音從第幾個取樣開始 */
export const TICK = 4800;
export const HEAD = 14400;
const LENGTHS = {
  splinter: 39360,
  fracture: 53760,
  chip: 41760,
  shatter: 51840,
  hail: 58080,
  clap: 36000,
  crack: 42240,
  thunder: 183360,
  current: 98400,
  rock: 59040,
  rubble: 76800,
  hammer: 44160,
  wood: 30720,
  blade: 52320,
  anvil: 91680,
  whip: 27360,
  pass: 49920,
  gust: 48480,
  flow: 138720,
  forest: 150240,
  leaves: 49920,
  rustle: 43680,
  splash: 63360,
  plunge: 83040,
  drops: 37920,
  river: 137760,
  rain: 149760,
  spark: 35520,
  glint: 46560,
  chimes: 89280,
  halo: 115680,
  charge: 60000,
  embers: 142080,
  fire: 148800,
  ignite: 39840,
  blast: 67200,
  boom: 73920,
  thud: 27360,
  punch: 30240,
  rumble: 78720,
  flare: 48960,
  vacuum: 72000,
} as const;
export type Clip = keyof typeof LENGTHS;
export const CLIPS = Object.keys(LENGTHS) as Clip[];
/** 首尾接得起來、可以一直播的 */
const LOOPS: ReadonlySet<Clip> = new Set([
  'current',
  'flow',
  'forest',
  'river',
  'rain',
  'halo',
  'embers',
  'fire',
]);
export const loopsOver = (c: Clip) => LOOPS.has(c);
export const secondsOf = (c: Clip) => LENGTHS[c] / RATE;
const starts = new Map<Clip, number>();
let total = 0;
for (const c of CLIPS) {
  starts.set(c, total);
  total += LENGTHS[c];
}
export const TOTAL = total;
export type Bank = (c: Clip) => Float32Array;
/** 解好的整段聲音（已經是 48 kHz）→ 每一段 */
export function openBank(pcm: Float32Array): Bank {
  let tick = 0;
  let loudest = 0;
  for (let i = 0; i < Math.min(HEAD, pcm.length); i++) {
    const v = Math.abs(pcm[i]!);
    if (v > loudest) {
      loudest = v;
      tick = i;
    }
  }
  const from = HEAD + tick - TICK;
  return (c) => pcm.subarray(from + starts.get(c)!, from + starts.get(c)! + LENGTHS[c]);
}
