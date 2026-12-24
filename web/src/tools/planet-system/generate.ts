/** 隨機恆星系：間距、種類照離太陽的遠近挑，看起來合理；名字用自己寫的字表拼。 */
import { createRandom, type Random } from '@/core/timeline/random';
import {
  type BodyDoc,
  bodyOf,
  lightOf,
  massOf,
  type StarDoc,
  type SystemDoc,
  starOf,
} from './model';
import { warmth } from './physics';
import { RING, STAR_START, WORLD_LOOK, type WorldKind } from './worlds';

const HEAD = '阿埃伊歐烏凱薩塔納瑪拉希費賀諾貝德葛維瑟莫洛蕾菲芙黎艾'.split('');
const BODY = [
  '爾',
  '里',
  '洛',
  '塔',
  '瑞',
  '倫',
  '納',
  '西',
  '達',
  '蘭',
  '特',
  '維',
  '羅',
  '米',
  '拉',
];
const TAIL = ['斯', '亞', '恩', '姆', '爾', '昂', '娜', '洛', '多', '蒂', '夫', '瑟'];
const WORD_A = [
  '白',
  '黑',
  '赤',
  '青',
  '金',
  '銀',
  '灰',
  '遠',
  '靜',
  '長',
  '孤',
  '舊',
  '新',
  '深',
  '空',
  '霜',
];
const WORD_B = [
  '燈',
  '鈴',
  '門',
  '砂',
  '海',
  '塔',
  '影',
  '羽',
  '弦',
  '鐘',
  '橋',
  '井',
  '針',
  '舟',
  '骨',
  '花',
];
const BELTS = ['碎石帶', '鐵砂帶', '斷鏈', '灰環', '礫海', '殘骸帶'];

const pick = <T>(r: Random, list: readonly T[]): T => list[Math.floor(r.next() * list.length)];
const range = (r: Random, a: number, b: number) => a + r.next() * (b - a);
export function nameOf(r: Random, used: Set<string>): string {
  for (let i = 0; i < 40; i++) {
    const v =
      r.next() < 0.45
        ? pick(r, WORD_A) + pick(r, WORD_B)
        : pick(r, HEAD) + pick(r, BODY) + (r.next() < 0.6 ? pick(r, TAIL) : '');
    if (used.has(v)) continue;
    used.add(v);
    return v;
  }
  return pick(r, HEAD) + pick(r, BODY) + pick(r, TAIL);
}

/** 這個溫度適合哪些種類（攝氏，只看距離與亮度） */
const small = (t: number): readonly WorldKind[] =>
  t > 260
    ? ['lava', 'rock', 'lava', 'ash']
    : t > 70
      ? ['venus', 'rock', 'desert', 'ash', 'toxic']
      : t > 15
        ? ['desert', 'savanna', 'jungle', 'ocean', 'earth', 'fungus']
        : t > -45
          ? ['earth', 'ocean', 'steppe', 'mars', 'earth', 'aether']
          : t > -100
            ? ['mars', 'snow', 'steppe', 'rock', 'snow']
            : ['snow', 'crack', 'rock', 'snow'];
const MOONS: readonly WorldKind[] = ['moon', 'rock', 'crack', 'snow', 'moon', 'ash'];

export function randomSystem(seed: number, now: SystemDoc): SystemDoc {
  const r = createRandom(seed);
  const used = new Set<string>();
  const roll = r.next();
  const stars: StarDoc[] = [];
  if (roll < 0.06)
    stars.push(starOf('giant', { size: range(r, 15, 60), temp: range(r, 3000, 4300) }));
  else if (roll < 0.1) stars.push(starOf('hole'));
  else {
    const size = r.next() < 0.3 ? range(r, 0.15, 0.6) : range(r, 0.65, 1.7);
    const temp =
      Math.round((2500 + 3300 * Math.min(1, size) ** 0.9 + Math.max(0, size - 1) * 3200) / 10) * 10;
    stars.push(
      starOf('star', {
        size: Number(size.toFixed(2)),
        temp,
        activity: Math.round(range(r, 15, 80)),
      }),
    );
    if (r.next() < 0.2) {
      const s2 = size * range(r, 0.4, 0.9);
      stars.push(
        starOf('star', {
          size: Number(s2.toFixed(2)),
          temp: Math.round(2500 + 3300 * Math.min(1, s2)),
        }),
      );
    }
  }
  for (const [i, s] of stars.entries()) {
    s.id = i ? `sun${i + 1}` : 'sun';
    s.name = nameOf(r, used);
    s.tilt = Math.round(range(r, 0, 20));
  }
  const light = lightOf({ stars });
  const heavy = massOf({ stars });
  const gap = Number((0.12 * Math.sqrt(Math.max(0.2, heavy))).toFixed(2));
  const bodies: BodyDoc[] = [];
  const near = Math.max(
    0.16 * Math.sqrt(light),
    stars.length > 1 ? gap * 3 : 0,
    stars[0].kind === 'giant' ? stars[0].size * 0.0075 : 0,
    stars[0].kind === 'hole' ? 0.5 : 0,
  );
  let au = near * range(r, 1, 1.6);
  const count = 4 + Math.floor(r.next() * 6);
  let n = 0;
  let giants = 0;
  for (let i = 0; i < count; i++) {
    const cold = warmth(light, au, { air: 0, clouds: 0 });
    const outer = cold < -110;
    const seedLook = 1 + Math.floor(r.next() * 9999);
    if (
      outer &&
      giants === 0 &&
      i > 1 &&
      r.next() < 0.5 &&
      !bodies.some((b) => b.type === 'belt')
    ) {
      bodies.push(
        bodyOf('rock', {
          id: `b${++n}`,
          type: 'belt',
          name: pick(r, BELTS),
          au: Number(au.toPrecision(3)),
          width: Math.round(range(r, 15, 40)),
          amount: Math.round(range(r, 35, 80)),
        }),
      );
      au *= range(r, 1.4, 1.8);
      continue;
    }
    const gas = outer && r.next() < 0.7;
    const kind = gas
      ? pick(
          r,
          giants < 2 ? (['jupiter', 'saturn', 'storm'] as const) : (['neptune', 'uranus'] as const),
        )
      : pick(r, small(cold + 33));
    if (gas) giants++;
    const big = kind === 'neptune' || kind === 'uranus' ? range(r, 3, 5) : range(r, 7, 13);
    const p = bodyOf(kind, {
      id: `b${++n}`,
      name: nameOf(r, used),
      size: Number((gas ? big : range(r, 0.35, 1.6)).toFixed(2)),
      au: Number(au.toPrecision(3)),
      e: Number((r.next() ** 2 * 0.12).toFixed(3)),
      inc: Number((r.next() ** 2 * 6).toFixed(1)),
      phase: Math.round(r.next() * 360),
      tilt: Math.round(r.next() < 0.12 ? range(r, 60, 120) : range(r, 0, 34)),
      hours: Number((gas ? range(r, 9, 18) : range(r, 14, 60)).toFixed(1)),
      locked: !gas && au < 0.09 * heavy ** 0.4 + near * 0.2,
      ring:
        r.next() < (kind === 'saturn' ? 0.95 : gas ? 0.4 : 0.06)
          ? {
              ...RING,
              inner: Number(range(r, 1.25, 1.6).toFixed(2)),
              outer: Number(range(r, 1.9, 2.8).toFixed(2)),
              density: Math.round(range(r, 30, 90)),
              seed: seedLook,
            }
          : null,
      look: { ...WORLD_LOOK[kind], seed: seedLook },
    });
    if (
      ['earth', 'ocean', 'savanna', 'jungle'].includes(kind) &&
      !bodies.some((b) => b.look.lights)
    )
      p.look.lights = Math.round(range(r, 25, 70));
    bodies.push(p);
    let far = gas ? range(r, 300, 450) * Math.max(0.5, p.size / 10) : range(r, 150, 420) * p.size;
    const moons = gas
      ? 1 + Math.floor(r.next() * 4)
      : r.next() < 0.45
        ? 1 + Math.floor(r.next() * 2)
        : 0;
    for (let m = 0; m < moons; m++) {
      const mk = pick(r, MOONS);
      bodies.push(
        bodyOf(mk, {
          id: `b${++n}`,
          name: nameOf(r, used),
          host: p.id,
          size: Number(Math.min(p.size * 0.4, range(r, 0.1, 0.45)).toFixed(2)),
          far: Math.round(far),
          inc: Number((r.next() ** 2 * 14).toFixed(1)),
          phase: Math.round(r.next() * 360),
          tilt: Math.round(range(r, 0, 8)),
          locked: true,
          look: { ...WORLD_LOOK[mk], seed: 1 + Math.floor(r.next() * 9999) },
        }),
      );
      far *= range(r, 1.5, 2.1);
    }
    au *= range(r, 1.4, 2);
  }
  if (r.next() < 0.6)
    bodies.push(
      bodyOf('snow', {
        id: `b${++n}`,
        type: 'comet',
        name: nameOf(r, used),
        size: 0.002,
        au: Number((au * 0.5).toPrecision(3)),
        e: Number(range(r, 0.8, 0.95).toFixed(3)),
        inc: Math.round(range(r, 5, 50)),
        phase: Math.round(range(r, 345, 355)),
        tail: Math.round(range(r, 60, 100)),
      }),
    );
  const hue = Math.floor(r.next() * 360);
  const tone = (h: number, l: number) => {
    const f = (k: number) => {
      const q = (k + h / 30) % 12;
      const v = l - 0.6 * Math.min(l, 1 - l) * Math.max(-1, Math.min(q - 3, 9 - q, 1));
      return Math.round(v * 255)
        .toString(16)
        .padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  };
  return {
    ...now,
    title: `${stars[0].name}星系`,
    intro: '',
    stars,
    gap,
    bodies,
    backdrop: {
      seed: 1 + Math.floor(r.next() * 9999),
      stars: Math.round(range(r, 45, 80)),
      galaxy: Math.round(range(r, 30, 85)),
      nebula: Math.round(r.next() * 70),
      colorA: tone(hue, 0.32),
      colorB: tone((hue + 90 + r.next() * 120) % 360, 0.34),
    },
  };
}
export const starFrom = (s: StarDoc): StarDoc => {
  const k = STAR_START[s.kind];
  return { ...s, ...k, mass: starOf(s.kind).mass };
};
