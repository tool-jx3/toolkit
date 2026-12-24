/** 時間表：每一段從第幾秒到第幾秒。純計算 */
import { createRandom } from '@/core/timeline/random';
import { MOVES, type Move, type ReelDoc } from './model';
import { AUTO_CHAT } from './strings';

export interface Shot {
  /** 第幾張 */
  i: number;
  from: number;
  /** 淡出結束 */
  to: number;
  move: Exclude<Move, 'auto'>;
}
export interface Plan {
  /** 倒數「3 2 1」佔幾秒；0 是沒有 */
  leader: number;
  opening: [from: number, to: number] | null;
  shots: Shot[];
  /** 照片那一段 */
  photos: [from: number, to: number];
  ending: [from: number, to: number] | null;
  /** 收尾的效果（燒掉、變白、變黑）從第幾秒開始 */
  close: number;
  fade: number;
  duration: number;
}
const CLOSE = { fade: 1.2, white: 1.4, burn: 1.7, cut: 0.5 } as const;
export const secondsOf = (d: ReelDoc, i: number): number => d.slides[i]?.seconds || d.seconds;
export function planOf(d: ReelDoc): Plan {
  let t = 0;
  const leader = d.leader ? 3 : 0;
  t += leader;
  const opening: Plan['opening'] = d.opening.trim() ? [t, t + d.openSeconds] : null;
  if (opening) t = opening[1];
  /* 重疊不可以比照片的時間還長 */
  const least = Math.min(...d.slides.map((_, i) => secondsOf(d, i)));
  const fade = Math.min(d.fade, least * 0.45);
  const from = t;
  let before: Move = 'still';
  const shots = d.slides.map((s, i): Shot => {
    const r = createRandom(`move-${i}-${s.id}`);
    const list = MOVES.filter((m) => m !== 'auto' && m !== 'still' && m !== before);
    const move = (s.move === 'auto' ? list[r.int(0, list.length - 1)] : s.move) as Shot['move'];
    before = move;
    const shot = { i, from: t, to: t + secondsOf(d, i) + fade, move };
    t += secondsOf(d, i);
    return shot;
  });
  t += fade;
  const photos: Plan['photos'] = [from, t];
  /* 收尾燒的是最後一張照片；結尾的字在那之後才出來 */
  const len = CLOSE[d.last];
  const close = Math.max(from, t - len);
  const ending: Plan['ending'] = d.ending.trim() ? [t, t + d.endSeconds] : null;
  t = ending ? ending[1] : t + 0.4;
  return {
    leader,
    opening,
    shots,
    photos,
    ending,
    close,
    fade,
    duration: Math.round(t * 100) / 100,
  };
}

export interface Comment {
  text: string;
  from: number;
  /** 第幾排 */
  lane: number;
  /** 顏色的編號，0 是白的 */
  tint: number;
  /** 飛過去，或停在上面、下面 */
  kind: 'fly' | 'top' | 'bottom';
  size: number;
}
export const FLY = 5;
export const LANES = 11;
/** 彈幕：自己的先放（「12 哭了」這樣寫就在第 12 秒出現），其餘自動排；同一排不會追撞 */
export function commentsOf(d: ReelDoc, p: Plan): Comment[] {
  if (!d.chat.on) return [];
  const r = createRandom(`chat-${d.chat.seed}`);
  const [from, to] = [p.photos[0], p.duration - 0.5];
  const free = Array.from({ length: LANES }, () => -9);
  const lines = d.chat.own
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 80);
  const jobs = lines.map((x) => {
    const m = /^(\d+(?:\.\d+)?)\s+(.+)$/.exec(x);
    return m
      ? { t: Number(m[1]), text: m[2]!, own: true }
      : { t: r.range(from, Math.max(from, to - 2)), text: x, own: true };
  });
  if (!d.chat.onlyOwn) {
    const total = Math.round(((to - from) * d.chat.amount) / 13);
    for (let i = 0; i < total; i++) {
      /* 前面慢慢多起來，最後一段最多 */
      const k = r.next() ** 0.7;
      jobs.push({
        t: from + k * (to - from),
        text: AUTO_CHAT[r.int(0, AUTO_CHAT.length - 1)]!,
        own: false,
      });
    }
  }
  jobs.sort((a, b) => a.t - b.t);
  const out: Comment[] = [];
  for (const j of jobs) {
    if (j.t > p.duration) continue;
    const kind = r.next() < 0.07 ? (r.next() < 0.5 ? 'top' : 'bottom') : 'fly';
    const text = [...j.text].slice(0, 40).join('');
    let lane = 0;
    if (kind === 'fly') {
      const open = free.flatMap((t, i) => (t <= j.t ? [i] : []));
      if (!open.length) {
        if (!j.own) continue;
        lane = free.indexOf(Math.min(...free));
      } else lane = open[r.int(0, open.length - 1)]!;
      free[lane] = j.t + 0.9 + [...text].length * 0.14;
    }
    out.push({
      text,
      from: j.t,
      lane,
      tint: r.next() < 0.8 ? 0 : r.int(1, 4),
      kind,
      size: r.next() < 0.08 ? 1.35 : 1,
    });
  }
  return out;
}
