/** 時間 → 一格完整的畫面（預覽、圖片、影片、動圖共用） */

import { type Spark, sparkKit } from './fx';
import type { Ctx } from './looks';
import type { MusicBoxDoc } from './model';
import { HIGH, LOW } from './music';
import type { Plan } from './plan';
import { MOOD } from './skies';
import type { BoxStage, Pose } from './stage';

const kit = sparkKit();
export interface Moment {
  pose: Pose;
  sparks: { age: number; p: number; seed: number }[];
}
const ease = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
/** 蓋子、鑰匙、每根齒在第 t 秒的樣子；extra：不照時間表的音（自己彈的） */
export function momentAt(
  d: Pick<MusicBoxDoc, 'end' | 'wind' | 'beats'>,
  plan: Plan,
  t: number,
  extra: readonly { age: number; p: number }[] = [],
): Moment {
  const loop = d.end === 'loop';
  const lead = plan.lead;
  const ages = new Map<number, number>();
  const sparks: Moment['sparks'] = [];
  const hit = (age: number, p: number, seed: number) => {
    if (age < 0) return;
    if (age < (ages.get(p) ?? Number.POSITIVE_INFINITY)) ages.set(p, age);
    if (age < kit.LIFE) sparks.push({ age, p, seed });
  };
  plan.hits.forEach((h, i) => {
    if (h.at > t && !loop) return;
    /* 循環：上一輪的尾巴還在飛 */
    const age = loop ? (((t - h.at) % plan.total) + plan.total) % plan.total : t - h.at;
    if (age < kit.LIFE + 0.1) hit(age, h.p, i * 7 + h.p);
  });
  extra.forEach((x, i) => {
    hit(x.age, x.p, 5000 + i * 3 + x.p);
  });
  /* 上發條：鑰匙轉三次；然後蓋子打開 */
  let key = 0;
  if (d.wind && !loop)
    for (let i = 0; i < 3; i++) key += ease((t - 0.1 - i * 0.62) / 0.5) * Math.PI * 0.75;
  const lid = loop ? 1 : lead > 1 ? ease((t - 0.25) / (lead * 0.8)) : 1;
  const lidded = loop || lead <= 1 ? 1 : 0.06 + 0.94 * lid;
  return { pose: { beat: plan.beatAt(t), lid: lidded, key, ages }, sparks };
}
export function paintMoment(
  g: Ctx,
  stage: BoxStage,
  d: MusicBoxDoc,
  w: number,
  h: number,
  m: Moment,
  /** 空中飄的東西用的時間；span 是循環多長 */
  air: { t: number; span?: number },
): void {
  stage.paint(g, w, h, m.pose);
  kit.air(g, w, h, air.t, MOOD[d.back].air, air.span ?? 0);
  if (d.star === 'none' || !m.sparks.length) return;
  const tips = stage.tips(w, h);
  const list: Spark[] = [];
  for (const s of m.sparks) {
    const at = tips.get(s.p) ?? tips.get(nearest(tips, s.p));
    if (at)
      list.push({
        age: s.age,
        x: at[0],
        y: at[1],
        high: Math.min(1, Math.max(0, (s.p - LOW) / (HIGH - LOW))),
        seed: s.seed,
      });
  }
  kit.draw(g, w, h, list, d.star, d.starColor);
}
const nearest = (tips: ReadonlyMap<number, unknown>, p: number): number => {
  let best = -1;
  for (const k of tips.keys()) if (best < 0 || Math.abs(k - p) < Math.abs(best - p)) best = k;
  return best;
};
