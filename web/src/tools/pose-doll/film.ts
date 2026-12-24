/** 動畫（規格 3.13）：現成的動作，或把幾個姿勢接起來；給時間，回傳那一刻的場面。純計算。 */
import {
  type DollDoc,
  type Figure,
  figureOf,
  MAX_FIGURES,
  normalizeDoc,
  type Thing,
} from '@/core/doll/doc';
import { MOTION_IDS, type MotionId, motionOf, moving } from '@/core/doll/motions';
import {
  type Beat,
  beatAt,
  beatsLength,
  between,
  ENDS,
  type End,
  type Moment,
  momentOf,
  smooth,
} from '@/core/doll/tween';
import { asArray, asBool, asNumber, asOneOf, asRecord, asText } from '@/core/storage';

export const SOURCES = ['ready', 'steps'] as const;
export type Source = (typeof SOURCES)[number];
export const MAX_STEPS = 24;

export interface Step extends Beat {
  id: string;
  /** 每個人各自的樣子（照順序對人） */
  figures: Moment[];
}
export interface Film {
  source: Source;
  motion: MotionId;
  /** 誰在動；'' ＝所有人 */
  who: string;
  /** 動作多大、多快（百分比） */
  power: number;
  speed: number;
  steps: Step[];
  end: End;
  /** 換姿勢時慢慢開始、慢慢停 */
  soft: boolean;
  /** 整個場面慢慢轉一圈 */
  orbit: boolean;
}
export const initialFilm = (): Film => ({
  source: 'ready',
  motion: 'walk',
  who: '',
  power: 100,
  speed: 100,
  steps: [],
  end: 'loop',
  soft: true,
  orbit: false,
});
const momentFrom = (raw: unknown): Moment => momentOf(figureOf(raw));
export function filmOf(raw: unknown): Film {
  const r = asRecord(raw);
  const d = initialFilm();
  const seen = new Set<string>();
  return {
    source: asOneOf(r.source, SOURCES, d.source),
    motion: asOneOf(r.motion, MOTION_IDS, d.motion),
    who: asText(r.who, '', 40),
    power: asNumber(r.power, d.power, 20, 160),
    speed: asNumber(r.speed, d.speed, 25, 300),
    steps: asArray(r.steps)
      .slice(0, MAX_STEPS)
      .map((v, i) => {
        const s = asRecord(v);
        let id = asText(s.id, '', 40);
        while (!id || seen.has(id)) id = `s${i}-${seen.size}`;
        seen.add(id);
        return {
          id,
          stay: asNumber(s.stay, 0.4, 0, 10),
          go: asNumber(s.go, 0.6, 0.05, 10),
          figures: asArray(s.figures).slice(0, MAX_FIGURES).map(momentFrom),
        };
      })
      .filter((s) => s.figures.length > 0),
    end: asOneOf(r.end, ENDS, d.end),
    soft: asBool(r.soft, d.soft),
    orbit: asBool(r.orbit, d.orbit),
  };
}
export interface PoseDoc extends DollDoc {
  film: Film;
}
export const normalizePose = (raw: unknown): PoseDoc => ({
  ...normalizeDoc(raw),
  film: filmOf(asRecord(raw).film),
});

/* ---------- 某個時間的樣子 ---------- */

/** 轉一圈至少要這麼久，太快看不清楚 */
const TURN_SECONDS = 4;
/** 動一輪幾秒、總共幾輪（邊動邊轉時，要剛好轉完一圈） */
export function filmTiming(f: Film): { round: number; rounds: number; total: number } {
  const round =
    f.source === 'ready'
      ? (motionOf(f.motion).seconds * 100) / f.speed
      : beatsLength(f.steps, f.end);
  if (round <= 0) return { round: 0, rounds: 1, total: f.orbit ? TURN_SECONDS : 1 };
  const rounds = f.orbit ? Math.max(1, Math.ceil(TURN_SECONDS / round - 0.01)) : 1;
  return { round, rounds, total: round * rounds };
}
/** 接起來的動畫，要兩個以上的姿勢才會動 */
export const filmMoves = (f: Film): boolean =>
  f.orbit || f.source === 'ready' || f.steps.length > 1;
/** 停在最後一個姿勢的，首尾接不起來 */
export const filmLoops = (f: Film): boolean => f.source === 'ready' || f.end !== 'stop';

const RAD = Math.PI / 180;
function around<T extends Figure | Thing>(v: T, deg: number): T {
  const [c, s] = [Math.cos(deg * RAD), Math.sin(deg * RAD)];
  return { ...v, x: v.x * c + v.z * s, z: v.z * c - v.x * s, turn: v.turn + deg };
}
export function filmAt(d: PoseDoc, time: number): Pick<DollDoc, 'figures' | 'things'> {
  const { film } = d;
  const { round, total } = filmTiming(film);
  let figures = d.figures;
  if (film.source === 'ready') {
    const m = motionOf(film.motion);
    figures = figures.map((f) =>
      film.who && film.who !== f.id && d.figures.some((v) => v.id === film.who)
        ? f
        : { ...f, ...moving(f, m, round ? time / round : 0, film.power / 100) },
    );
  } else if (film.steps.length) {
    const t = round ? (film.end === 'stop' ? time : time % round) : 0;
    const at = beatAt(film.steps, film.end, t);
    const k = film.soft ? smooth(at.k) : at.k;
    figures = figures.map((f, i) => {
      const a = film.steps[at.from]!.figures[i];
      const b = film.steps[at.to]!.figures[i];
      return a && b ? { ...f, ...between(a, b, k) } : a ? { ...f, ...a } : f;
    });
  }
  if (!film.orbit) return { figures, things: d.things };
  const deg = (360 * time) / total;
  return {
    figures: figures.map((f) => around(f, deg)),
    things: d.things.map((t) => around(t, deg)),
  };
}
/** 取景用：整段動作會到的地方 */
export const filmCrowd = (d: PoseDoc, samples = 16): Figure[] => {
  const { total } = filmTiming(d.film);
  return Array.from({ length: samples }, (_, i) => filmAt(d, (total * i) / samples).figures).flat();
};
