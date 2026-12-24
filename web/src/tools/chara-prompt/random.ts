/** 隨機搭一個（規格 3.3）：同一類現成角色裡的衣服、髮型、配件混著穿，不會湊出太空衣配木屐。 */
import { BACKDROP, keysOf, LIGHT } from './catalog';
import { EYE_TINTS, HAIR_TINTS, PALETTES, type Palette } from './colors';
import type { Slot } from './figure/clothes';
import { GARMENT_BY_ID } from './figure/clothes';
import { BANGS, EYES, HAIR_BY_ID, MOODS, type MoodId } from './figure/head';
import type { Chara, LockId, Piece, Shot } from './model';
import { PRESETS, type Preset, type Theme } from './presets';

export type Roll = <T>(list: readonly T[]) => T;
export const roller =
  (random: () => number): Roll =>
  (list) =>
    list[Math.min(list.length - 1, Math.floor(random() * list.length))]!;

/** 每一件照角色換色：主色給最大塊的，深色給鞋子和下身 */
const PLACE: Record<Slot, (p: Palette['c'], k: number) => [string, string]> = {
  outer: (p) => [p[0], p[4]],
  dress: (p) => [p[0], p[1]],
  top: (p, k) => (k ? [p[1], p[4]] : [p[2], p[1]]),
  bottom: (p, k) => (k ? [p[3], p[0]] : [p[0], p[3]]),
  legwear: (p) => [p[3], p[4]],
  shoes: (p) => [p[3], p[4]],
};
/** 整套換色；配件輪流用點綴色、主色 */
export function recolor(c: Chara, p: Palette): void {
  const coat = c.wear.outer ? 1 : 0;
  for (const [slot, w] of Object.entries(c.wear) as [Slot, Piece | null][]) {
    if (!w) continue;
    const g = GARMENT_BY_ID.get(w.id)!;
    const [a, b] = PLACE[slot](p.c, coat);
    w.c = a;
    /* 本來是單色的維持單色 */
    w.c2 = g.c === g.c2 && w.pattern === 'plain' ? a : b;
  }
  c.extras.forEach((e, i) => {
    if (/beard|mustache|goatee|stubble/.test(e.id)) return;
    e.c = i % 2 ? p.c[0] : p.c[4];
    e.c2 = i % 2 ? p.c[4] : p.c[3];
  });
}

const SAME: Partial<Record<Slot, 1>> = { legwear: 1, outer: 1 };
/** theme：''＝全部；locks 裡的不換 */
export function roll(
  now: { chara: Chara; shot: Shot },
  theme: Theme | '',
  locks: readonly LockId[],
  random: () => number = Math.random,
): { chara: Chara; shot: Shot } {
  const pick = roller(random);
  const pool = PRESETS.filter((p) => !theme || p.theme === theme);
  const keep = (k: LockId) => locks.includes(k);
  /* 身分不換時，衣服也照這個人的性別挑 */
  const same = keep('person') ? pool.filter((p) => p.chara.sex === now.chara.sex) : pool;
  const body = pick(same.length ? same : pool);
  /* 衣服只跟同一類、同性別的混；沒有就用原本那一套 */
  const mates = PRESETS.filter(
    (p) => p.theme === body.theme && (p.chara.sex === body.chara.sex || p.chara.sex === 'n'),
  );
  const one = (): Preset => (mates.length ? pick(mates) : body);
  const chara: Chara = structuredClone(now.chara);
  if (!keep('person')) {
    const p = one().chara;
    Object.assign(chara, {
      sex: body.chara.sex,
      age: p.age,
      build: p.build,
      race: body.chara.race,
      skin: body.chara.skin,
    });
    chara.name = '';
    chara.moreZh = '';
    chara.moreEn = '';
    chara.facts = [];
  }
  if (!keep('hair')) {
    const h = one().chara;
    chara.hair = h.hair;
    chara.bangs = HAIR_BY_ID.get(h.hair)?.bare ? 'none' : pick(BANGS);
    chara.hairColor = pick(HAIR_TINTS).hex;
    chara.hairTip = random() < 0.12 ? pick(HAIR_TINTS).hex : '';
  }
  if (!keep('face')) {
    chara.eyeShape = pick(EYES);
    chara.eye = pick(EYE_TINTS).hex;
    chara.eye2 = random() < 0.08 ? pick(EYE_TINTS).hex : '';
    chara.mood = pick(MOODS.filter((m: MoodId) => m !== 'cry'));
  }
  if (!keep('wear')) {
    const base = structuredClone(one().chara.wear);
    /* 襪子、外套換成別人的，上衣和下身各一半的機會 */
    for (const slot of ['top', 'bottom', 'outer', 'legwear', 'shoes'] as const) {
      const other = one().chara.wear;
      if (base.dress && (slot === 'top' || slot === 'bottom')) continue;
      if (random() < (SAME[slot] ? 0.35 : 0.5) && other[slot] && !other.dress)
        base[slot] = structuredClone(other[slot]);
    }
    chara.wear = base;
  }
  if (!keep('extras')) {
    const all = new Map(mates.flatMap((p) => p.chara.extras).map((e) => [e.id, e]));
    const own = structuredClone(one().chara.extras);
    const more = structuredClone([...all.values()]).filter((e) => !own.some((v) => v.id === e.id));
    if (more.length && random() < 0.5) own.push(pick(more));
    /* 鬍子跟著頭髮的顏色，也不長在女性、小孩臉上 */
    const beard = /beard|mustache|goatee|stubble/;
    chara.extras = own
      .filter(
        (e) =>
          !beard.test(e.id) || (chara.sex === 'm' && chara.age !== 'child' && chara.age !== 'teen'),
      )
      .map((e) => (beard.test(e.id) ? { ...e, c: chara.hairColor } : e));
  }
  if (!keep('wear') && random() < 0.45) {
    const kept = keep('extras') ? structuredClone(chara.extras) : null;
    recolor(chara, pick(PALETTES));
    if (kept) chara.extras = kept;
  }
  const shot: Shot = { ...now.shot };
  if (!keep('shot')) {
    const s = one();
    shot.pose = s.pose;
    shot.staged = null;
    shot.tone = s.tone;
    if (shot.aim === 'scene' || shot.aim === 'cast') {
      shot.backdrop = random() < 0.8 ? s.backdrop : pick(keysOf(BACKDROP));
      shot.light = random() < 0.8 ? s.light : pick(keysOf(LIGHT));
    }
  }
  return { chara, shot };
}
