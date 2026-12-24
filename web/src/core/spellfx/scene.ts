/** 某一刻的整個畫面：一層一層變成要畫的東西。和顯示卡無關，可以單獨測試。 */
import { localView, type View } from './camera';
import { type Moment, moment, schedule, shiftAt, type Timed } from './clock';
import { emitGas, Puffs } from './fog';
import { gasOrigin } from './gas';
import { add, dot, ease, mixRgb, rgbOf, TAU, times, unit } from './math';
import { emitDebris, emitGrowth, emitParticles, type Shot } from './particles';
import { placed, placeOf, Quads, turned } from './quads';
import { emitBeam, emitBlade } from './ribbons';
import { isParticles, isSteady, type Rgb, type Spell, type Vec3 } from './types';

export type Ink = 'spark' | 'ribbon' | 'growth' | 'mark' | 'shard';
/** 一串四邊形 */
export interface Run {
  type: 'quads';
  ink: Ink;
  from: number;
  count: number;
  /** 要在煙的下面 */
  under?: boolean;
}
/** 一張曲面 */
export interface Sheet {
  type: 'sheet';
  form: 'shell' | 'petals' | 'plane';
  /** 光紋；'ring'、'veil' 是衝擊波 */
  skin: { code: string } | { pic: number } | 'ring' | 'veil';
  center: Vec3;
  axes: readonly [Vec3, Vec3, Vec3];
  depth: number;
  phase: number;
  spin: number;
  tint: Rgb;
  energy: number;
  time: number;
  /** 自己的圖：幾格、一輪往右往上流幾格、漣漪 */
  flow?: readonly [number, number, number, number];
}
export interface Rock {
  type: 'rock';
  /** 石紋的程式，'' 是原本的石頭 */
  code: string;
  seed: number;
  rough: number;
  center: Vec3;
  /** 三個軸 */
  turn: readonly [Vec3, Vec3, Vec3];
  size: number;
  tint: Rgb;
  energy: number;
  time: number;
}
export interface Scene {
  quads: Quads;
  /** 會擋住後面的：石頭與碎塊 */
  solids: (Rock | Run)[];
  /** 其他的照圖層順序 */
  lights: (Sheet | Run)[];
  puffs: Puffs;
  /** 煙的顆粒大小（第一層煙） */
  grain: number;
  /** 光暈收斂一點（有曲面、煙、石頭這類的） */
  deep: boolean;
}
export const createScene = (): Scene => ({
  quads: new Quads(),
  solids: [],
  lights: [],
  puffs: new Puffs(),
  grain: 0,
  deep: false,
});

/** 試放的時候：從哪裡放、打到哪裡（原點是打到的地方） */
export interface Cast {
  /** 出手的位置（相對於目標） */
  from: Vec3;
}
export interface SceneOptions {
  /** 取得光紋的程式；不能用的回傳 null（整層不畫） */
  code: (l: Timed) => string | null;
  /** 自己的圖是第幾張；沒有的回傳 −1 */
  pic: (l: Timed) => number;
  cast?: Cast | null;
  /** 只畫這一層 */
  only?: number | null;
}
const STILL: readonly [Vec3, Vec3, Vec3] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
/** 黑洞吸積盤的軸 */
const DISK: Vec3 = [-0.2471, -0.1224, 0.9612];
export const diskSlope = (v: View) => Math.abs(dot(v.eye, DISK));

/** 平面、球殼朝哪裡：星＝平躺、菱形＝朝左右、霧＝面向鏡頭（只有平面）、其他＝直立 */
function mount(l: Timed, right: Vec3, up: Vec3): readonly [Vec3, Vec3, Vec3] {
  if (l.motion === 'wave' ? l.shape !== 'mist' : l.shape === 'star') return STILL;
  if (l.motion !== 'wave' && l.shape === 'shard')
    return [
      [0, 1, 0],
      [0, 0, 1],
      [1, 0, 0],
    ];
  if (l.shape === 'mist' && l.surface === 'plane') return [right, up, [0, 0, 0]];
  return [
    [1, 0, 0],
    [0, 0, 1],
    [0, 1, 0],
  ];
}
const tintAt = (l: Timed, m: Moment, clock: number): Rgb =>
  mixRgb(rgbOf(l.color), rgbOf(l.endColor), m.color ?? unit(clock));

/** 每一層自己的亂數起點；順序變了也不變，所以用編號 */
const seedOf = (spell: Spell, l: Timed) => (spell.seed + l.id * 1000003) >>> 0;

function sheet(l: Timed, m: Moment, view: View, o: SceneOptions): Sheet | null {
  const clock = (m.time - l.delay) / l.life;
  if (clock < 0 || clock >= 1) return null;
  const wave = l.motion === 'wave';
  let skin: Sheet['skin'];
  if (wave) skin = l.shape === 'mist' ? 'veil' : 'ring';
  else if (l.pattern === 'pic') {
    const pic = o.pic(l);
    if (pic < 0) return null;
    skin = { pic };
  } else {
    const code = o.code(l);
    if (code === null) return null;
    skin = { code };
  }
  const d = 1 - clock;
  const radius = wave ? m.radius * 1.12 * (1 - d * d * d) : m.radius;
  const energy = wave ? m.glow * ease(clock * 45) * d * d : m.glow;
  if (radius <= 0 || energy <= 0) return null;
  const { right, up } = l.pose ? localView(view, placeOf(l, null).axes) : view;
  const place = placeOf(l, shiftAt(l, m.time));
  const axes = mount(l, right, up).map((a) => turned(place, times(a, radius)));
  return {
    type: 'sheet',
    form: l.surface,
    skin,
    center: placed(place, [0, 0, l.offset]),
    axes: axes as unknown as Sheet['axes'],
    depth: l.depth,
    phase: clock * TAU,
    spin: clock * TAU * l.turns,
    tint: wave ? mixRgb(rgbOf(l.color), rgbOf(l.endColor), clock) : tintAt(l, m, clock),
    energy,
    time: clock,
    ...(l.pic ? { flow: [l.pic.tiles, l.pic.u, l.pic.v, l.pic.ripple] as const } : {}),
  };
}
/** 石頭：沿著路徑走、自己轉 */
function rock(l: Timed, m: Moment, seed: number, o: SceneOptions): Rock | null {
  const clock = (m.time - l.delay) / l.life;
  if (clock < 0 || clock >= 1 || m.size <= 0) return null;
  const code = l.pattern ? o.code(l) : '';
  if (code === null) return null;
  const place = placeOf(l, null);
  const a = TAU * clock * l.turns;
  const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(0.73 * a), Math.sin(0.73 * a)];
  const turn = [
    [ca * cb, ca * sb, sa],
    [-sb, cb, 0],
    [-sa * cb, -sa * sb, ca],
  ].map((v) => times(turned(place, v as unknown as Vec3), 1 / place.scale));
  return {
    type: 'rock',
    code,
    seed,
    rough: l.spread,
    center: placed(place, gasOrigin(l, clock)),
    turn: turn as unknown as Rock['turn'],
    size: m.size * place.scale,
    tint: tintAt(l, m, clock),
    energy: m.glow,
    time: clock,
  };
}

/** 把這一刻的東西填進 scene（重複使用同一個，不用一直要記憶體） */
export function buildScene(
  scene: Scene,
  spell: Spell,
  time: number,
  view: View,
  o: SceneOptions,
): Scene {
  const { quads, puffs } = scene;
  quads.reset();
  puffs.reset();
  scene.solids = [];
  scene.lights = [];
  scene.grain = 0;
  scene.deep = false;
  for (const base of schedule(spell.layers)) {
    if (!base.on || (o.only && base.id !== o.only)) continue;
    let l = base;
    let aim: Shot['aim'] = null;
    if (o.cast && l.role) {
      const { from } = o.cast;
      const flat = Math.hypot(from[0], from[1]);
      if (l.role === 'trail') {
        aim = { from, side: flat > 1e-3 ? [from[1] / flat, -from[0] / flat, 0] : [0, 1, 0] };
        l = { ...l, pose: null, travel: null };
      } else if (l.travel) {
        const still = l.role === 'origin';
        const [toX, toY, toZ] = still ? from : [0, 0, 0];
        l = {
          ...l,
          pose: null,
          travel: { ...l.travel, x: from[0], y: from[1], z: from[2], toX, toY, toZ },
        };
      }
    }
    if (!isParticles(l.motion) || l.motion === 'infall' || l.motion === 'gather') scene.deep = true;
    /* 一直冒的可以一直播；其他的演完就沒了 */
    if (time < l.delay || (time >= l.delay + l.life + l.linger && !isSteady(l.motion))) continue;
    const m = moment(l, time);
    const seed = seedOf(spell, l);
    if (l.motion === 'shader' || l.motion === 'wave') {
      const s = sheet(l, m, view, o);
      if (s) scene.lights.push(s);
      continue;
    }
    if (l.motion === 'rock') {
      const r = rock(l, m, seed, o);
      if (r) scene.solids.push(r);
      continue;
    }
    const place = placeOf(
      l,
      l.motion === 'volume' || l.motion === 'debris' ? null : shiftAt(l, time),
    );
    quads.place(place);
    const local = l.pose ? localView(view, place.axes) : view;
    const shot: Shot = {
      l,
      m,
      seed,
      right: local.right,
      up: local.up,
      pixel: view.span / view.height / place.scale,
      aim,
    };
    const from = quads.count;
    const done = (ink: Ink, under = false) => {
      const count = quads.count - from;
      if (count)
        (ink === 'shard' ? scene.solids : scene.lights).push({
          type: 'quads',
          ink,
          from,
          count,
          under,
        });
    };
    switch (l.motion) {
      case 'volume':
        scene.grain ||= l.size;
        emitGas(puffs, quads, shot, place);
        done('spark');
        break;
      case 'debris':
        emitDebris(quads, shot);
        done('shard');
        break;
      case 'ice':
      case 'fireball':
        emitGrowth(quads, shot);
        done('growth');
        break;
      case 'beam':
        emitBeam(quads, shot);
        done('ribbon');
        break;
      case 'blade':
        emitBlade(quads, shot);
        done('ribbon');
        break;
      case 'ground':
      case 'horizon':
        emitMark(quads, shot);
        done('mark', l.motion === 'ground');
        break;
      default:
        emitParticles(quads, shot);
        done('spark');
    }
  }
  return scene;
}

/** 地上的裂痕（平躺），或黑洞（永遠面向鏡頭，照吸積盤的方向轉） */
function emitMark(q: Quads, s: Shot) {
  const { l, m, right, up } = s;
  const clock = (m.time - l.delay) / l.life;
  if (clock < 0 || clock >= 1) return;
  const tint = mixRgb(rgbOf(l.color), rgbOf(l.endColor), m.color ?? clock);
  if (l.motion === 'ground') {
    const r = m.radius * (0.52 + 0.48 * ease(clock * 6));
    q.paint(...tint, m.glow * ease(clock * 9) * ease((1 - clock) * 1.6), 1, clock);
    q.card([0, 0, l.offset], [r, 0, 0], [0, r, 0]);
    return;
  }
  const mass = ease(clock * 6) * (1 - ease((clock - 0.745) / 0.255));
  const r = m.radius * 3.95 * mass;
  let x = dot(right, DISK);
  let y = dot(up, DISK);
  if (x * x + y * y < 1e-6) [x, y] = [0, 1];
  const k = r / Math.hypot(x, y);
  q.paint(...tint, m.glow * ease(mass * 8), 0, clock * unit(l.life * 0.29));
  q.card(
    [0, 0, l.offset],
    times(add(times(right, y), up, -x), k),
    times(add(times(up, y), right, x), k),
  );
}
