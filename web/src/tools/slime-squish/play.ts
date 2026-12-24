/**
 * 玩：手勢、動作、錄影、表情，把身體的計算和畫面接起來。工具的預覽、匯出、玩家的網頁都用這一份。
 * `playKit` 是自給自足的函式，匯出時用 `toString()` 放進玩家的 HTML；裡面不可以用到函式外面的東西（型別除外）。
 */
import type { SlimeEngine } from './engine';
import type { Mood } from './face';
import type { Feel, GripMode, Jelly, JellyKit, V3 } from './jelly';
import type { Camera, Shot, SlimeLook, ViewKind } from './look';
import type { Body, Mesh, ShapeKit } from './shapes';

export const TOOLS = ['poke', 'pull', 'pinch', 'slap', 'press'] as const;
export type ToolKind = (typeof TOOLS)[number];
export const MOVES = [
  'still',
  'breathe',
  'sway',
  'bounce',
  'hops',
  'jiggle',
  'stretch',
  'poked',
  'pat',
  'squash',
  'cheer',
  'spin',
  'attack',
  'hurt',
  'drop',
  'melt',
] as const;
export type MoveKind = (typeof MOVES)[number];
/** 錄下來的操作：第幾格、做什麼、數字 */
export type Step = number[];
export interface Take {
  /** 幾格（一秒 60 格） */
  ticks: number;
  steps: Step[];
}
export interface MoveInfo {
  loop: boolean;
  seconds: number;
}
export interface Hit {
  /** 站好時的座標 */
  rest: V3;
  at: V3;
  normal: V3;
}
export interface Toy {
  body: Body;
  mesh: Mesh;
  jelly: Jelly;
  /** 造型變了傳回 true */
  setLook(look: SlimeLook): boolean;
  setFeel(feel: Feel): void;
  /** 0～100：動作的幅度、碰到時換表情 */
  setPlay(move: MoveKind, amount: number, react: boolean): void;
  /** 做一次某個動作，做完回到原本的 */
  once(move: MoveKind): void;
  tick(): void;
  shot(cam: Camera, view: ViewKind): Shot;
  hit(from: V3, dir: V3): Hit | null;
  down(id: number, tool: ToolKind, hit: Hit, dir: V3, power: number, radius: number): void;
  drag(id: number, to: V3): void;
  up(id: number): void;
  gaze(x: number, y: number): void;
  busy(): boolean;
  /** 靜止、沒有動作：可以不用重畫 */
  calm(): boolean;
  record(on: boolean): Take | null;
  reset(): void;
  bake(plan: BakePlan): Shot[];
  /** 這一格的外圍（留邊用） */
  edge(shot: Shot): V3[];
}
export interface BakePlan {
  move: MoveKind;
  take: Take | null;
  fps: number;
  /** 動作的長度倍數（循環幾次） */
  laps: number;
  cam: Camera;
}
export interface SteerHooks {
  engine: SlimeEngine;
  cam: () => Camera;
  setCam: (c: Camera) => void;
  tool: () => { kind: ToolKind; power: number; radius: number };
  /** 戳到了 */
  touched?: (at: V3, tool: ToolKind) => void;
  changed: () => void;
}
export interface PlayKit {
  moves: Record<MoveKind, MoveInfo>;
  create(shapes: ShapeKit, jellies: JellyKit): Toy;
  /** 整段動畫都放得下的鏡頭 */
  fit(toy: Toy, engine: SlimeEngine, shots: Shot[], aspect: number): void;
  steer(el: HTMLElement, toy: Toy, hooks: SteerHooks): () => void;
  /** 畫多細：畫不動的裝置先降低細緻度 */
  quality(): (seconds: number) => number;
}

export function playKit(): PlayKit {
  const { max, min, sin, cos, PI, round, floor, exp, hypot } = Math;
  const TOOL_LIST: ToolKind[] = ['poke', 'pull', 'pinch', 'slap', 'press'];
  const LIST: MoveKind[] = [
    'still',
    'breathe',
    'sway',
    'bounce',
    'hops',
    'jiggle',
    'stretch',
    'poked',
    'pat',
    'squash',
    'cheer',
    'spin',
    'attack',
    'hurt',
    'drop',
    'melt',
  ];
  const moves: Record<MoveKind, MoveInfo> = {
    still: { loop: true, seconds: 3 },
    breathe: { loop: true, seconds: 2.4 },
    sway: { loop: true, seconds: 2 },
    bounce: { loop: true, seconds: 1.2 },
    hops: { loop: true, seconds: 2.4 },
    jiggle: { loop: true, seconds: 1 },
    stretch: { loop: true, seconds: 2.6 },
    poked: { loop: true, seconds: 2.4 },
    pat: { loop: true, seconds: 1.8 },
    squash: { loop: true, seconds: 2 },
    cheer: { loop: true, seconds: 1.6 },
    spin: { loop: true, seconds: 5 },
    attack: { loop: false, seconds: 1.8 },
    hurt: { loop: false, seconds: 1.6 },
    drop: { loop: false, seconds: 2.4 },
    melt: { loop: false, seconds: 2.4 },
  };
  const ease = (t: number) => {
    const x = max(0, min(1, t));
    return x * x * (3 - 2 * x);
  };
  const span = (p: number, a: number, b: number) => ease((p - a) / (b - a));
  const bell = (p: number, a: number, b: number) =>
    p > a && p < b ? sin((PI * (p - a)) / (b - a)) : 0;
  const r3 = (v: number) => round(v * 1000) / 1000;

  const create = (shapes: ShapeKit, jellies: JellyKit): Toy => {
    let look: SlimeLook | null = null;
    let key = '';
    let feel: Feel = { firm: 40, damp: 30, sag: 20, sticky: false };
    let main: MoveKind = 'still';
    let amount = 0.5;
    let react = true;
    /** 現在在做的動作與做到第幾格 */
    let doing: { move: MoveKind; k: number; once: boolean } = { move: 'still', k: 0, once: false };
    let wait = 0;
    let clock = 0;
    let dizzy = 0;
    let yaw = 0;
    let mood: Mood = 'normal';
    let look2 = [0, 0];
    let gaze: [number, number] = [0, 0];
    let log: { from: number; steps: Step[] } | null = null;
    /** 站在台上的手：戳與壓是慢慢用力的 */
    interface Hand {
      tool: ToolKind;
      base: V3;
      dir: V3;
      power: number;
      since: number;
    }
    const hands = new Map<number, Hand>();
    /** 動作自己伸出來的手用的編號 */
    const GHOST = 900;

    const toy = {
      body: null as unknown as Body,
      mesh: null as unknown as Mesh,
      jelly: null as unknown as Jelly,
    };
    const J = () => toy.jelly;

    /* ---------- 動作 ---------- */
    const run = (move: MoveKind, k: number, n: number, amp: number) => {
      const j = J();
      const { push } = j;
      const p = k / n;
      const H = toy.body.hi[1];
      const W = toy.body.hi[0];
      const m = (6 * 1.75 ** (feel.firm / 50)) ** 2 / H;
      const at = (f: number) => k === round(f * n);
      const wave = (times: number) => sin(2 * PI * p * times);
      const poke = (
        id: number,
        rest: V3,
        to: V3,
        power: number,
        radius: number,
        mode: GripMode,
      ) => {
        j.grips.set(GHOST + id, { mode, at: rest, to, out: [0, 1, 0], power, radius });
      };
      let face: Mood | null = null;
      switch (move) {
        case 'breathe':
          push.swell = 0.2 * amp * wave(1);
          push.top = [0, 0.7 * m * amp * wave(1), 0];
          break;
        case 'spin':
          push.swell = 0.08 * amp * wave(2);
          break;
        case 'sway':
          push.stuck = true;
          push.top = [1.7 * m * amp * wave(1), 0, 0.3 * m * amp * wave(2)];
          break;
        case 'jiggle':
          push.top = [6.4 * m * amp * wave(8), 0, 3 * m * amp * wave(7)];
          break;
        case 'bounce':
          push.top = [0, -m * amp * (1.5 * bell(p, 0, 0.26) + 1.9 * bell(p, 0.62, 0.8)), 0];
          if (at(0.26)) j.hit([0, 0, 0], [0, 1.4 + 2.6 * amp, 0], 0);
          break;
        case 'cheer':
          push.top = [
            0.3 * m * amp * wave(2),
            -1.6 * m * amp * (bell(p, 0, 0.14) + bell(p, 0.5, 0.64)),
            0,
          ];
          if (at(0.15) || at(0.65)) j.hit([0, 0, 0], [0, 1.3 + 2 * amp, 0], 0);
          face = 'happy';
          break;
        case 'hops': {
          const side = p < 0.5 ? 1 : -1;
          const q = (p * 2) % 1;
          push.top = [side * 0.6 * m * amp * bell(q, 0, 0.3), -1.5 * m * amp * bell(q, 0, 0.26), 0];
          push.home = [
            side * 0.36 * W * amp * (q > 0.26 ? 1 : 0) - (q > 0.26 ? 0 : side * 0.36 * W * amp),
            0,
          ];
          if (at(0.13) || at(0.63))
            j.hit([0, 0, 0], [side * 1.45 * amp * W, 1.4 + 2.2 * amp, 0], 0);
          break;
        }
        case 'stretch': {
          const up = span(p, 0.08, 0.5) * (p < 0.58 ? 1 : 0);
          if (up > 0) {
            const top: V3 = [0, H * 0.92, 0];
            poke(1, top, [0, H * (0.92 + 0.62 * amp * up), 0], 0.55, 0.42, 'pull');
          }
          push.stuck = true;
          if (p < 0.62) face = 'blink';
          break;
        }
        case 'poked': {
          const first = p < 0.5;
          const q = (p * 2) % 1;
          if (q > 0.12 && q < 0.42) {
            const s = first ? 1 : -1;
            push.stuck = true;
            const rest: V3 = [s * W * 0.8, H * (first ? 0.45 : 0.62), W * 0.3];
            const deep = 1.5 * amp * span(q, 0.12, 0.26);
            poke(
              first ? 1 : 2,
              rest,
              [rest[0] - s * deep, rest[1], rest[2] - deep * 0.4],
              0.6,
              0.27,
              'poke',
            );
            face = 'ouch';
          }
          break;
        }
        case 'pat': {
          const q = (p * 2) % 1;
          const deep = bell(q, 0.05, 0.6);
          if (deep > 0) poke(1, [0, H, 0], [0, H - 0.62 * H * amp * deep, 0], 0.35, 0.46, 'poke');
          face = 'happy';
          break;
        }
        case 'squash':
          if (p > 0.08 && p < 0.5) push.plate = H * (1.02 - 0.86 * amp * span(p, 0.08, 0.3));
          if (p > 0.12 && p < 0.55) face = 'ouch';
          break;
        case 'attack': {
          const back = bell(p, 0, 0.36);
          push.top = [0, -1.3 * m * amp * back, -1.9 * m * amp * back];
          push.stuck = p < 0.3;
          if (at(0.33)) j.hit([0, 0, 0], [0, 1.6 + 1.4 * amp, 7 * amp], 0);
          push.home = [0, p > 0.33 && p < 0.6 ? 1.6 * amp : 0];
          if (p < 0.72) face = 'angry';
          break;
        }
        case 'hurt':
          if (at(0.04)) {
            j.hit([0, H * 0.55, toy.body.hi[2]], [7 * amp, 1, -26 * amp], 0.5);
            j.hit([0, 0, 0], [0, 1.2, -4 * amp], 0);
          }
          push.top = [3 * m * amp * wave(9) * max(0, 1 - p * 1.8), 0, 0];
          if (p > 0.03 && p < 0.72) face = 'ouch';
          break;
        case 'drop':
          if (k === 0) {
            j.rest();
            j.shift([0, H * 1.1 + 1.2, 0]);
          }
          if (p < 0.3) face = 'surprise';
          else if (p < 0.6) face = 'dizzy';
          break;
        case 'melt': {
          const d = span(p, 0.06, 0.6);
          push.soft = 1 - 0.9 * d;
          push.plate = p > 0.06 ? H * (1.02 - (0.3 + 0.4 * amp) * d) : 0;
          face = p > 0.08 ? 'dizzy' : 'ouch';
          break;
        }
        default:
          break;
      }
      yaw = move === 'spin' ? 360 * p : 0;
      return face;
    };

    /* ---------- 操作（錄影與重播用同一個入口） ---------- */
    const act = (s: Step) => {
      const [, type, id, ...v] = s;
      const j = J();
      if (type === 0) {
        const [t, ax, ay, az, bx, by, bz, dx, dy, dz, power, radius] = v;
        const tool = TOOL_LIST[t] ?? 'poke';
        const at: V3 = [ax, ay, az];
        const base: V3 = [bx, by, bz];
        const dir: V3 = [dx, dy, dz];
        if (tool === 'slap') {
          const q = 5 + 15 * power;
          j.hit(at, [dir[0] * q, dir[1] * q + q * 0.12, dir[2] * q], radius * 1.5);
          j.hit([0, 0, 0], [dir[0] * q * 0.12, q * 0.07, dir[2] * q * 0.12], 0);
          dizzy = 54;
          return;
        }
        hands.set(id, { tool, base, dir, power, since: 0 });
        if (tool !== 'press')
          j.grips.set(id, {
            mode: tool,
            at,
            to: base,
            out: [-dir[0], -dir[1], -dir[2]],
            power: tool === 'pull' ? 0.25 + 0.5 * power : 0.12 + 0.5 * power,
            radius,
          });
      } else if (type === 1) {
        const h = hands.get(id);
        if (h) h.base = [v[0], v[1], v[2]];
      } else if (type === 2) {
        hands.delete(id);
        j.grips.delete(id);
      } else if (type === 3) {
        doing = { move: LIST[v[0]] ?? 'still', k: 0, once: true };
      }
    };
    let ticks = 0;
    const send = (type: number, id: number, ...v: number[]) => {
      const s = [ticks, type, id, ...v.map(r3)];
      if (log) log.steps.push([s[0] - log.from, ...s.slice(1)]);
      act(s);
    };

    /** 走一格；scripted 是正在做的動作（匯出時自己指定） */
    const advance = (move: MoveKind, k: number, n: number, amp: number) => {
      const j = J();
      const { push } = j;
      push.all = [0, 0, 0];
      push.top = [0, 0, 0];
      push.swell = 0;
      push.plate = 0;
      push.soft = 1;
      push.home = [0, 0];
      push.stuck = false;
      for (const id of [GHOST + 1, GHOST + 2]) j.grips.delete(id);
      const face = run(move, k, n, amp);
      let held: Mood | null = null;
      for (const [id, h] of hands) {
        h.since++;
        const on = 1 - exp(-h.since * 0.16);
        if (h.tool === 'press') {
          const H = toy.body.hi[1];
          const y = H * (1.02 - (0.3 + 0.62 * h.power) * on);
          push.plate = push.plate ? min(push.plate, y) : y;
          held = 'ouch';
          continue;
        }
        const g = j.grips.get(id);
        if (!g) continue;
        const deep =
          h.tool === 'poke' ? (0.35 + 1.05 * h.power) * on : h.tool === 'pinch' ? -0.12 * on : 0;
        g.to = [0, 1, 2].map((i) => h.base[i] + h.dir[i] * deep) as V3;
        held = h.tool === 'pull' ? 'surprise' : 'ouch';
      }
      j.tick();
      if (dizzy) dizzy--;
      const flying = !j.onFloor() && move === 'still' && j.speed() > 2.4;
      mood = !react
        ? 'normal'
        : (held ?? (dizzy ? 'dizzy' : null) ?? face ?? (flying ? 'surprise' : 'normal'));
    };
    const lengthOf = (move: MoveKind) => round(moves[move].seconds * 60);

    const setLook = (next: SlimeLook) => {
      look = next;
      const k = [next.body, next.wide, next.tall].join();
      if (k === key) return false;
      key = k;
      toy.body = shapes.body(next.body, next.wide, next.tall);
      toy.mesh = shapes.mesh(toy.body.sdf, toy.body.lo, toy.body.hi, 46);
      toy.jelly = jellies.create(toy.body.sdf, toy.body.lo, toy.body.hi);
      toy.jelly.setFeel(feel);
      toy.jelly.rest();
      hands.clear();
      doing = { move: main, k: 0, once: false };
      return true;
    };

    /* ---------- 要畫的東西 ---------- */
    const upright = (f: number[]) => {
      let a: V3 = [f[0], f[1], f[2]];
      let b: V3 = [f[3], f[4], f[5]];
      const lb = hypot(...b) || 1;
      b = [b[0] / lb, b[1] / lb, b[2] / lb];
      const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      a = [a[0] - d * b[0], a[1] - d * b[1], a[2] - d * b[2]];
      const la = hypot(...a) || 1;
      a = [a[0] / la, a[1] / la, a[2] / la];
      return [
        ...a,
        ...b,
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
      ];
    };
    /** 轉一個角度（繞自己的 y 與 z） */
    const twist = (m: number[], ya: number, za: number) => {
      const c = cos(ya);
      const s = sin(ya);
      const r = [c, 0, -s, 0, 1, 0, s, 0, c];
      const cz = cos(za);
      const sz = sin(za);
      const q = [cz, sz, 0, -sz, cz, 0, 0, 0, 1];
      const by = (a: number[], b: number[]) =>
        [0, 1, 2].flatMap((col) =>
          [0, 1, 2].map(
            (row) =>
              a[row] * b[col * 3] + a[3 + row] * b[col * 3 + 1] + a[6 + row] * b[col * 3 + 2],
          ),
        );
      return by(by(m, r), q);
    };
    const fizz = (phase: number, seconds: number): Float32Array => {
      const list: number[] = [];
      const l = look as SlimeLook;
      const b = toy.body;
      const all = round((l.bubbles / 100) * 46);
      /* 同一條路上排好幾顆，走完一段剛好接到下一顆的位置，循環才接得起來 */
      const row = max(1, round(8 / seconds));
      for (let i = 0; i < all; i++) {
        const lane = floor(i / row);
        const h = (k: number) => {
          const v = sin((lane + 1) * 127.1 + k * 311.7) * 43758.5453;
          return v - floor(v);
        };
        const up = (h(2) + ((i % row) + phase) / row) % 1;
        const a = h(3) * 2 * PI;
        const r = Math.sqrt(h(4)) * 0.82;
        const p: V3 = [cos(a) * r * b.hi[0], (0.06 + up * 0.9) * b.hi[1], sin(a) * r * b.hi[2]];
        const big = (0.035 + 0.075 * h(5) * h(5)) * min(1, up * 8, (1 - up) * 8);
        if (b.sdf(...p) > -big * 1.3) continue;
        list.push(...toy.jelly.where(p), big);
      }
      return Float32Array.from(list);
    };
    const picture = (cam: Camera, view: ViewKind, phase: number, seconds: number): Shot => {
      const j = J();
      j.write();
      const b = toy.body;
      const l = look as SlimeLook;
      const turn = 2 * PI * phase;
      const mid: V3 = [0, b.core.y + 0.05 * sin(turn) * b.core.size, 0];
      return {
        lattice: j.lattice,
        cam: { ...cam, yaw: cam.yaw + yaw },
        twinkle: turn * max(1, round(seconds / 2.4)),
        mood,
        gaze: [gaze[0], gaze[1]],
        view,
        core: {
          at: j.where(mid),
          turn: twist(upright(j.frame(mid)), 0.42 * sin(turn), 0.1 * cos(turn)),
        },
        hat: { at: j.where(b.hat.at), turn: upright(j.frame(b.hat.at)) },
        bubbles: view === 'skin' && l.bubbles > 0 && l.clear > 0 ? fizz(phase, seconds) : null,
      };
    };

    /** 表面的點現在在哪裡；every 是幾點取一點 */
    const spread = ({ data, size, origin, step }: Shot['lattice'], every: number) => {
      const { pos } = toy.mesh;
      const n = pos.length / 3;
      const now = new Float32Array(n * 3);
      for (let i = 0; i < n; i += every) {
        const g = [0, 1, 2].map((a) => (pos[i * 3 + a] - origin[a]) / step);
        const b = g.map(floor);
        const f = g.map((v, a) => v - b[a]);
        for (let c = 0; c < 8; c++) {
          const w =
            (c & 1 ? f[0] : 1 - f[0]) * (c & 2 ? f[1] : 1 - f[1]) * (c & 4 ? f[2] : 1 - f[2]);
          const e =
            (b[0] + (c & 1) + size[0] * (b[1] + ((c >> 1) & 1) + size[1] * (b[2] + (c >> 2)))) * 4;
          for (let a = 0; a < 3; a++) now[i * 3 + a] += data[e + a] * w;
        }
      }
      return now;
    };
    const edge: Toy['edge'] = (s) => {
      const now = spread(s.lattice, 9);
      const list: V3[] = [];
      for (let i = 0; i < now.length; i += 27) list.push([now[i], now[i + 1], now[i + 2]]);
      const l = look as SlimeLook;
      /* 地上的影子也要放得下 */
      if (l.shadow > 0)
        for (let i = 0, n = list.length; i < n; i++)
          if (list[i][1] < 0.5) list.push([list[i][0] * 1.16, 0, list[i][2] * 1.16]);
      if (l.hat !== 'none') {
        const k = toy.body.hat.size * (l.hatSize / 100);
        const { at, turn } = s.hat;
        for (const [x, y, z] of [
          [0, 1.05, 0],
          [0.6, 0.4, 0],
          [-0.6, 0.4, 0],
        ])
          list.push(
            [0, 1, 2].map(
              (a) => at[a] + k * (turn[a] * x + turn[3 + a] * y + turn[6 + a] * z),
            ) as V3,
          );
      }
      return list;
    };
    const hit: Toy['hit'] = (from, dir) => {
      J().write();
      const { pos, idx } = toy.mesh;
      const now = spread(J().lattice, 1);
      let best = 1e9;
      let found: Hit | null = null;
      const v = (t: Float32Array, i: number): V3 => [t[i * 3], t[i * 3 + 1], t[i * 3 + 2]];
      for (let i = 0; i < idx.length; i += 3) {
        const a = v(now, idx[i]);
        const b = v(now, idx[i + 1]);
        const c = v(now, idx[i + 2]);
        const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const nx = e1[1] * e2[2] - e1[2] * e2[1];
        const ny = e1[2] * e2[0] - e1[0] * e2[2];
        const nz = e1[0] * e2[1] - e1[1] * e2[0];
        const det = -(dir[0] * nx + dir[1] * ny + dir[2] * nz);
        if (det < 1e-12) continue;
        const o = [from[0] - a[0], from[1] - a[1], from[2] - a[2]];
        const t = (o[0] * nx + o[1] * ny + o[2] * nz) / det;
        if (t < 0 || t >= best) continue;
        const qx = o[1] * dir[2] - o[2] * dir[1];
        const qy = o[2] * dir[0] - o[0] * dir[2];
        const qz = o[0] * dir[1] - o[1] * dir[0];
        const u = (e2[0] * qx + e2[1] * qy + e2[2] * qz) / det;
        const w = -(e1[0] * qx + e1[1] * qy + e1[2] * qz) / det;
        if (u < 0 || w < 0 || u + w > 1) continue;
        best = t;
        const l = hypot(nx, ny, nz);
        const pa = v(pos, idx[i]);
        const pb = v(pos, idx[i + 1]);
        const pc = v(pos, idx[i + 2]);
        found = {
          rest: [0, 1, 2].map((q) => pa[q] * (1 - u - w) + pb[q] * u + pc[q] * w) as V3,
          at: [0, 1, 2].map((q) => from[q] + dir[q] * t) as V3,
          normal: [nx / l, ny / l, nz / l],
        };
      }
      return found;
    };

    const reset = () => {
      hands.clear();
      J().rest();
      doing = { move: main, k: 0, once: false };
      wait = 0;
      dizzy = 0;
      yaw = 0;
      mood = 'normal';
    };

    const bake: Toy['bake'] = ({ move, take, fps, laps, cam }) => {
      const l = look as SlimeLook;
      /* 另外做一個身體來算，不動到正在玩的那一個 */
      const live = {
        jelly: toy.jelly,
        hands: new Map(hands),
        doing,
        mood,
        dizzy,
        yaw,
        gaze,
        ticks,
      };
      toy.jelly = jellies.create(toy.body.sdf, toy.body.lo, toy.body.hi);
      toy.jelly.setFeel(feel);
      toy.jelly.rest();
      hands.clear();
      dizzy = 0;
      yaw = 0;
      gaze = [0, 0];
      const shots: Shot[] = [];
      try {
        const info = moves[move];
        const n = take ? take.ticks : lengthOf(move);
        const times = take || !info.loop ? 1 : max(1, laps);
        const seconds = (n * times) / 60;
        const frames = max(1, round(seconds * fps));
        let next = 0;
        doing = { move: 'still', k: 0, once: false };
        const step = (k: number) => {
          if (!take) {
            advance(move, k % n, n, amount);
            return;
          }
          while (next < take.steps.length && take.steps[next][0] <= k) act(take.steps[next++]);
          if (doing.once) {
            const m = lengthOf(doing.move);
            advance(doing.move, doing.k, m, amount);
            if (++doing.k >= m) doing = { move: 'still', k: 0, once: false };
          } else advance('still', k, n, amount);
        };
        /* 循環的動作先做幾輪，等它穩定下來 */
        if (!take && info.loop && move !== 'still')
          for (let k = 0; k < Math.ceil(150 / n) * n; k++) step(k);
        const keep = (phase: number) => {
          const s = picture(cam, 'skin', phase, seconds);
          return { ...s, lattice: { ...s.lattice, data: s.lattice.data.slice() } };
        };
        if (!take && !info.loop) step(0);
        let done = take || info.loop ? 0 : 1;
        for (let i = 0; i <= frames; i++) {
          const want = round((i / frames) * n * times);
          while (done < want) step(done++);
          const s = keep(i / frames);
          if (!take && i % frames && seconds >= 2 && s.mood === 'normal') {
            const q = (i / frames) * seconds;
            if (Math.abs(q - seconds * 0.7) < 0.075) s.mood = 'blink';
          }
          shots.push(s);
        }
        /* 頭尾接起來：循環的動作把一點點誤差攤開；做一次的在最後回到開頭 */
        const last = shots.pop() as Shot;
        if (move !== 'melt' || take) {
          const a = shots[0].lattice.data;
          const b = last.lattice.data;
          shots.forEach((s, i) => {
            const p = i / frames;
            const w = info.loop && !take ? p : ease((p - 0.78) / 0.2);
            if (w <= 0) return;
            const d = s.lattice.data;
            if (info.loop && !take) for (let q = 0; q < d.length; q++) d[q] += (a[q] - b[q]) * w;
            else if (move !== 'drop' || take)
              for (let q = 0; q < d.length; q++) d[q] += (a[q] - d[q]) * w;
          });
        }
        return shots;
      } finally {
        toy.jelly = live.jelly;
        hands.clear();
        for (const [k, h] of live.hands) hands.set(k, h);
        ({ doing, mood, dizzy, yaw, gaze, ticks } = live);
        look = l;
      }
    };

    return Object.assign(toy, {
      setLook,
      setFeel(f: Feel) {
        feel = f;
        toy.jelly?.setFeel(f);
      },
      setPlay(move: MoveKind, a: number, r: boolean) {
        amount = a / 100;
        react = r;
        if (move === main) return;
        main = move;
        doing = { move, k: 0, once: false };
        wait = 0;
      },
      once: (move: MoveKind) => send(3, 0, LIST.indexOf(move)),
      tick() {
        /* 有人在玩的時候，動作先停下來 */
        if (hands.size) wait = 50;
        else if (wait) wait--;
        const paused = !doing.once && (wait > 0 || log !== null);
        const move = paused ? 'still' : doing.move;
        const n = lengthOf(move);
        advance(move, paused ? 0 : min(doing.k, n - 1), n, amount);
        if (paused) doing.k = 0;
        else {
          doing.k++;
          if (doing.once ? doing.k >= n : doing.k >= n + (moves[move].loop ? 0 : 60))
            doing = { move: main, k: 0, once: false };
          else if (!moves[move].loop && doing.k >= n && !doing.once) doing.k = max(doing.k, n);
        }
        clock++;
        ticks++;
        gaze = [gaze[0] + (look2[0] - gaze[0]) * 0.12, gaze[1] + (look2[1] - gaze[1]) * 0.12];
        if (mood === 'normal' && clock % 214 < 9) mood = 'blink';
      },
      shot: (cam: Camera, view: ViewKind) => picture(cam, view, (clock / 480) % 1, 8),
      hit,
      down(id: number, tool: ToolKind, h: Hit, dir: V3, power: number, radius: number) {
        send(
          0,
          id,
          TOOL_LIST.indexOf(tool),
          ...h.rest,
          ...h.at,
          ...dir,
          power / 100,
          0.16 + (radius / 100) * 0.55,
        );
      },
      drag: (id: number, to: V3) => hands.has(id) && send(1, id, ...to),
      up: (id: number) => hands.has(id) && send(2, id),
      gaze(x: number, y: number) {
        look2 = [x, y];
      },
      busy: () => hands.size > 0,
      calm: () =>
        !hands.size && !doing.once && main === 'still' && !dizzy && toy.jelly.speed() < 0.004,
      record(on: boolean) {
        if (on) {
          reset();
          log = { from: ticks, steps: [] };
          return null;
        }
        if (!log) return null;
        const take = { ticks: ticks - log.from, steps: log.steps };
        for (const id of hands.keys()) take.steps.push([take.ticks, 2, id]);
        log = null;
        return take;
      },
      reset,
      bake,
      edge,
    }) as Toy;
  };

  const fit: PlayKit['fit'] = (toy, engine, shots, aspect) => {
    const edges = shots.map((s) => toy.edge(s));
    let zoom = 1;
    let lift = 0;
    let slide = 0;
    const own = shots[0]?.cam.zoom ?? 1;
    for (let round2 = 0; round2 < 4; round2++) {
      const lo = [9, 9];
      const hi = [-9, -9];
      let far = 0;
      shots.forEach((s, i) => {
        const cam = { ...s.cam, zoom, lift, slide };
        for (const p of edges[i]) {
          const q = engine.project(p, cam, aspect);
          far = max(far, q[2]);
          for (const a of [0, 1]) {
            lo[a] = min(lo[a], q[a]);
            hi[a] = max(hi[a], q[a]);
          }
        }
      });
      /* 畫面高是 1；換回空間裡的長度 */
      const tall = 2 * Math.tan((14 * PI) / 180) * far * 0.92;
      lift += (0.5 - (lo[1] + hi[1]) / 2) * tall;
      if (!shots.some((s) => s.cam.yaw !== shots[0].cam.yaw))
        slide += ((lo[0] + hi[0]) / 2 - 0.5) * tall * aspect;
      zoom *= max(0.4, min(1.6, 0.88 / max(hi[0] - lo[0], hi[1] - lo[1])));
    }
    for (const s of shots) s.cam = { ...s.cam, zoom: zoom * own, lift, slide };
  };

  /* ---------- 滑鼠、手指 ---------- */
  const steer: PlayKit['steer'] = (el, toy, hooks) => {
    /** 每根手指在做什麼：抓著身體（離鏡頭多遠），或在轉鏡頭 */
    const fingers = new Map<number, { x: number; y: number; far: number; grab: boolean }>();
    const spot = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) / max(1, r.width),
        y: (e.clientY - r.top) / max(1, r.height),
        aspect: r.width / max(1, r.height),
      };
    };
    const press = (e: PointerEvent) => {
      if (e.button > 0) return;
      const { x, y, aspect } = spot(e);
      const cam = hooks.cam();
      const { from, dir } = hooks.engine.ray(x, y, cam, aspect);
      const h = toy.hit(from, dir);
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* 測試時送的事件沒有真的指標 */
      }
      const grab = !!h;
      let far = 0;
      if (h) {
        const t = hooks.tool();
        far = hooks.engine.project(h.at, cam, aspect)[2];
        /* 戳的方向：一半照看的方向，一半照表面 */
        const d = dir.map((v, i) => v * 0.6 - h.normal[i] * 0.4) as V3;
        const l = hypot(...d) || 1;
        toy.down(e.pointerId, t.kind, h, d.map((v) => v / l) as V3, t.power, t.radius);
        hooks.touched?.(h.at, t.kind);
      }
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, far, grab });
      hooks.changed();
    };
    const move = (e: PointerEvent) => {
      const { x, y, aspect } = spot(e);
      if (e.pointerType === 'mouse' || fingers.has(e.pointerId))
        toy.gaze(max(-1, min(1, x * 2 - 1)), max(-1, min(1, 1 - y * 2)));
      const f = fingers.get(e.pointerId);
      if (!f) return;
      const cam = hooks.cam();
      if (f.grab) {
        const { from, dir } = hooks.engine.ray(x, y, cam, aspect);
        /* 沿著和畫面平行的平面移動 */
        const mid = hooks.engine.ray(0.5, 0.5, cam, aspect).dir;
        const t = f.far / (dir[0] * mid[0] + dir[1] * mid[1] + dir[2] * mid[2]);
        toy.drag(e.pointerId, from.map((v, i) => v + dir[i] * t) as V3);
      } else {
        const turning = [...fingers.values()].filter((q) => !q.grab);
        const dx = e.clientX - f.x;
        const dy = e.clientY - f.y;
        if (turning.length > 1) {
          const other = turning.find((q) => q !== f) ?? f;
          const was = hypot(f.x - other.x, f.y - other.y);
          const now = hypot(e.clientX - other.x, e.clientY - other.y);
          if (was > 0) hooks.setCam({ ...cam, zoom: cam.zoom * (now / was) });
        } else {
          const k = 220 / max(1, el.clientHeight);
          hooks.setCam({ ...cam, yaw: cam.yaw - dx * k, pitch: cam.pitch + dy * k });
        }
        f.x = e.clientX;
        f.y = e.clientY;
      }
      hooks.changed();
    };
    const lift = (e: PointerEvent) => {
      if (!fingers.delete(e.pointerId)) return;
      toy.up(e.pointerId);
      hooks.changed();
    };
    const leave = () => toy.gaze(0, 0);
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const cam = hooks.cam();
      const d = max(-120, min(120, e.deltaY * (e.deltaMode ? 30 : 1)));
      hooks.setCam({ ...cam, zoom: cam.zoom * exp(-d * 0.0015) });
      hooks.changed();
    };
    el.addEventListener('pointerdown', press);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', lift);
    el.addEventListener('pointercancel', lift);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      for (const id of fingers.keys()) toy.up(id);
      el.removeEventListener('pointerdown', press);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', lift);
      el.removeEventListener('pointercancel', lift);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('wheel', wheel);
    };
  };
  const quality: PlayKit['quality'] = () => {
    let kept = 1;
    let sum = 0;
    let n = 0;
    let warm = 0;
    return (seconds) => {
      if (++warm < 12) return kept;
      sum += min(1, seconds);
      if (++n < 14) return kept;
      const each = sum / n;
      sum = 0;
      n = 0;
      if (each > 0.036 && kept > 0.36) kept = max(0.35, kept * (each > 0.1 ? 0.6 : 0.8));
      return kept;
    };
  };
  return { moves, create, fit, steer, quality };
}
