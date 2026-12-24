/** 從量到的數字挑出該看一下的地方（純計算）。說明的文字在 strings.ts，這裡只給代號、時間和一個數字。 */
import { type Measures, median, rateOf } from './measure';
import { backTo, limitOf } from './shots';

export type Level = 'error' | 'warning' | 'info';
export const CODES = [
  'black',
  'white',
  'flash',
  'gap',
  'freeze',
  'stutter',
  'repeat',
  'still',
  'jump',
  'strobe',
  'short',
  'bright',
  'dark',
  'color',
  'bars',
  'silence',
  'clip',
  'oneside',
  'quiet',
  'loud',
  'length',
] as const;
export type Code = (typeof CODES)[number];
export interface Finding {
  /** 代號＋時間：重看一次時，同一個問題還是同一個 id */
  id: string;
  code: Code;
  level: Level;
  start: number;
  end: number;
  value: number;
  /** 使用者按了「沒關係」 */
  hidden: boolean;
}
export type NewFinding = Omit<Finding, 'id' | 'hidden'>;
export const findingId = (f: Pick<Finding, 'code' | 'start'>): string =>
  `${f.code}@${f.start.toFixed(2)}`;

export interface ShotInput {
  start: number;
  end: number;
  /** 從第幾格到第幾格（不含） */
  from: number;
  to: number;
  scene: number;
  luma: number;
  cb: number;
  cr: number;
  bright: number;
  dark: number;
}
/** 幾乎沒變：壓縮的雜訊也會有一點點差 */
const STILL_MOVE = 0.55;
const STILL_BLOCK = 1.6;

/** 連續的一段一段（條件成立的格） */
function runs(from: number, to: number, on: (i: number) => boolean): [number, number][] {
  const out: [number, number][] = [];
  let s = -1;
  for (let i = from; i <= to; i++) {
    const v = i < to && on(i);
    if (v && s < 0) s = i;
    if (!v && s >= 0) {
      out.push([s, i]);
      s = -1;
    }
  }
  return out;
}

export function lookAtPicture(
  m: Measures,
  shots: readonly ShotInput[],
  sense: number,
): NewFinding[] {
  const out: NewFinding[] = [];
  const at = (i: number) => (i < m.count ? m.times[i]! : m.end);
  const add = (code: Code, level: Level, start: number, end: number, value: number) =>
    out.push({ code, level, start, end, value });
  const { fps } = rateOf(m);
  const step = fps > 0 ? 1 / fps : 0.04;

  /* 整張黑、整張白 */
  const flat = (i: number) =>
    m.dark[i]! > 0.985 ? 'black' : m.bright[i]! > 0.985 ? 'white' : null;
  for (const code of ['black', 'white'] as const)
    for (const [a, b] of runs(0, m.count, (i) => flat(i) === code)) {
      const edge = a === 0 || b === m.count;
      add(code, edge ? 'info' : 'warning', at(a), at(b), b - a);
    }

  const [t, b, l, r] = m.bars;
  if (Math.max(t, b) > 0.03 || Math.max(l, r) > 0.03)
    add('bars', 'info', 0, m.end, Math.max(t, b) >= Math.max(l, r) ? 0 : 1);

  if (!m.rough) {
    /* 閃一兩格 */
    const limit = limitOf(sense);
    const flashes: number[] = [];
    for (let i = 1; i < m.count - 1; i++) {
      if (m.diff1[i]! < limit * 0.9 || !backTo(m, i, limit)) continue;
      const n = m.diff1[i + 1]! >= limit * 0.9 ? 1 : 2;
      flashes.push(i);
      if (!flat(i)) add('flash', 'error', at(i), at(i + n), n);
      i += n;
    }
    /* 少掉的格：兩格之間隔太久 */
    if (rateOf(m).even)
      for (let i = 1; i < m.count; i++) {
        const lost = Math.round((m.times[i]! - m.times[i - 1]!) / step) - 1;
        if (lost >= 1) add('gap', 'warning', at(i - 1), at(i), lost);
      }
    for (const s of shots) motion(m, s, step, flashes, add, at);
    strobe(m, add, at);
  }

  for (const [i, s] of shots.entries()) {
    const seconds = s.end - s.start;
    if (seconds < 0.4 && shots.length > 1 && !flat(s.from))
      add('short', 'info', s.start, s.end, seconds);
    if (s.bright > 0.14 && s.bright < 0.985) add('bright', 'warning', s.start, s.end, s.bright);
    if (s.dark > 0.5 && s.dark < 0.985) add('dark', 'warning', s.start, s.end, s.dark);
    /* 同一場的上一個鏡頭 */
    for (let k = i - 1; k >= 0; k--) {
      const p = shots[k]!;
      if (p.scene !== s.scene) continue;
      const far = Math.hypot((s.luma - p.luma) * 0.55, (s.cb - p.cb) * 1.6, (s.cr - p.cr) * 1.6);
      if (far > 13) add('color', far > 24 ? 'warning' : 'info', s.start, s.end, far);
      break;
    }
  }
  return out;
}

function motion(
  m: Measures,
  s: ShotInput,
  step: number,
  flashes: readonly number[],
  add: (code: Code, level: Level, start: number, end: number, value: number) => void,
  at: (i: number) => number,
): void {
  const from = s.from + 1;
  const n = s.to - from;
  if (n < 6) return;
  /* 重複的格：和前一格幾乎一樣，而附近的格明顯在動（取附近比較大的那些來比，一半是重複的也看得出來） */
  const around = (i: number) => {
    const near = Array.from(m.block.subarray(Math.max(from, i - 6), Math.min(s.to, i + 7)));
    near.sort((a, b) => a - b);
    return near[Math.floor(near.length * 0.75)]!;
  };
  const still = (i: number) => {
    if (m.move[i]! >= STILL_MOVE || m.block[i]! >= STILL_BLOCK) return false;
    const usual = around(i);
    return usual > 4 && m.block[i]! < usual * 0.15;
  };
  /* 擺動到盡頭、慢慢停下來也會有一兩格幾乎不動：前後緊鄰的格都還在動才算卡住 */
  const sudden = (a: number, b: number) =>
    (a <= from || m.block[a - 1]! > around(a) * 0.5) &&
    (b >= s.to || m.block[b]! > around(a) * 0.5);
  const flat = (i: number) => m.dark[i]! > 0.985 || m.bright[i]! > 0.985;
  if (flat(s.from) && flat(s.to - 1)) return;
  const long = runs(from, s.to, (i) => !!m.hold[i]).filter(([a, b]) => (b - a) * step >= 0.4);
  if (long.reduce((a, [x, y]) => a + y - x, 0) > n * 0.95) {
    if (s.end - s.start > 1.5) add('still', 'info', s.start, s.end, s.end - s.start);
  } else
    for (const [a, b] of long)
      if (!flat(a)) add('freeze', 'warning', at(a - 1), at(b), at(b) - at(a - 1));
  const brief = runs(from, s.to, still).filter(
    ([a, b]) =>
      (b - a) * step < 0.4 &&
      !long.some(([x, y]) => a < y + 4 && b > x - 4) &&
      !flashes.some((f) => a <= f + 3 && b >= f - 3),
  );
  const count = brief.reduce((a, [x, y]) => a + y - x, 0);
  const moving = n - long.reduce((a, [x, y]) => a + y - x, 0);
  if (count && moving > 8) {
    const part = count / moving;
    /* 每隔固定幾格就重複：本來就是比較少格的動畫，不是卡住 */
    const starts = brief.map(([a]) => a);
    const gaps = starts.slice(1).map((v, i) => v - starts[i]!);
    const usual = median(gaps);
    const regular =
      gaps.length >= 4 && gaps.filter((g) => Math.abs(g - usual) <= 1).length >= gaps.length * 0.7;
    if (part > 0.12 && regular) {
      const same = median(brief.map(([a, b]) => b - a));
      add('repeat', 'info', s.start, s.end, Math.round((usual - same) / usual / step));
    } else if (part <= 0.12)
      for (const [a, b] of brief.filter((r) => sudden(...r)).slice(0, 12))
        add('stutter', 'warning', at(a), at(b), b - a);
  }
  /* 突然跳一下：比旁邊幾格大很多，又沒有大到算換鏡頭 */
  let last = -1;
  for (let i = from + 1; i < s.to - 1; i++) {
    const near: number[] = [];
    for (let k = Math.max(from, i - 5); k <= Math.min(s.to - 1, i + 5); k++)
      if (k !== i) near.push(m.move[k]!);
    const usual = median(near);
    if (m.move[i]! < 5 || m.move[i]! < usual * 4.5) continue;
    if (flashes.some((f) => Math.abs(f - i) <= 2)) continue;
    if (last >= 0 && at(i) - at(last) < 0.5) continue;
    add('jump', 'warning', at(i), at(i + 1), m.move[i]! / Math.max(0.2, usual));
    last = i;
  }
}

/** 一秒裡忽亮忽暗超過三次（刺眼，可能引發光敏感的不適） */
function strobe(
  m: Measures,
  add: (code: Code, level: Level, start: number, end: number, value: number) => void,
  at: (i: number) => number,
): void {
  /* 亮度折返的格：離上一個高點或低點差 25 以上才算 */
  const turns: number[] = [];
  let peak = m.luma[0] ?? 0;
  let up = true;
  for (let i = 1; i < m.count; i++) {
    const v = m.luma[i]!;
    if (up ? v >= peak : v <= peak) peak = v;
    else if (Math.abs(v - peak) >= 25) {
      turns.push(i);
      up = !up;
      peak = v;
    }
  }
  /* 亮一次暗一次算閃一下 */
  let from = -1;
  let to = -1;
  let most = 0;
  const flush = () => {
    if (from >= 0) add('strobe', 'error', at(from), at(to), most);
    from = -1;
    most = 0;
  };
  for (let a = 0; a + 6 < turns.length; a++) {
    const b = a + 6;
    if (at(turns[b]!) - at(turns[a]!) > 1.05) continue;
    if (from >= 0 && at(turns[a]!) > at(to) + 0.5) flush();
    if (from < 0) from = turns[a]!;
    to = turns[b]!;
    let n = 0;
    for (let k = a; k < turns.length && at(turns[k]!) - at(turns[a]!) <= 1; k++) n++;
    most = Math.max(most, Math.round(n / 2));
  }
  flush();
}

export interface Loudness {
  /** 整段的響度（LUFS）；太安靜量不到時 −Infinity 存成 −99 */
  lufs: number;
  /** 最大的一個取樣（dB，0＝滿） */
  peak: number;
}
export interface SoundData extends Loudness {
  /** 每 0.1 秒最大的取樣（0～1） */
  peaks: Float32Array;
  /** 每 0.1 秒的平均能量（dB） */
  levels: Float32Array;
  /** 破音的時間（秒） */
  clips: number[];
  /** 只有一邊有聲音：−1 左、1 右、0 兩邊都有 */
  side: number;
  seconds: number;
}
export function lookAtSound(s: SoundData, videoEnd: number): NewFinding[] {
  const out: NewFinding[] = [];
  const add = (code: Code, level: Level, start: number, end: number, value: number) =>
    out.push({ code, level, start, end, value });
  const n = s.levels.length;
  const quiet = runs(0, n, (i) => s.levels[i]! < -60);
  const all = quiet.length === 1 && quiet[0]![1] - quiet[0]![0] >= n - 1;
  if (all) add('silence', 'warning', 0, videoEnd, -1);
  else {
    for (const [a, b] of quiet)
      if (b - a >= 20) add('silence', 'info', a / 10, Math.min(videoEnd, b / 10), (b - a) / 10);
    if (s.lufs > -90) {
      if (s.lufs < -24) add('quiet', 'warning', 0, videoEnd, s.lufs);
      if (s.lufs > -9) add('loud', 'warning', 0, videoEnd, s.lufs);
    }
    if (s.side) add('oneside', 'warning', 0, videoEnd, s.side);
  }
  /* 0.5 秒內的併成一處 */
  let from = -1;
  let to = -1;
  let count = 0;
  for (const t of [...s.clips, Number.POSITIVE_INFINITY]) {
    if (from >= 0 && t - to > 0.5) {
      if (count >= 2 || s.clips.length < 3) add('clip', 'warning', from, to + 0.05, count);
      from = -1;
    }
    if (from < 0) {
      from = t;
      count = 0;
    }
    to = t;
    count++;
  }
  if (Math.abs(s.seconds - videoEnd) > 0.35)
    add(
      'length',
      'info',
      Math.min(s.seconds, videoEnd),
      Math.max(s.seconds, videoEnd),
      s.seconds - videoEnd,
    );
  return out;
}
