/** 把整叢礦石變成三角形（公釐、y 朝上），給 GLB 與 STL 用。 */
import type { GemLook } from './look';
import { sceneryKit } from './scenery';
import { type Crystal, crystalKit, type Plane, type Solid, type Vec3 } from './solids';

export interface Shell {
  crystal: Crystal;
  solid: Solid;
  /** 每三個數字一個點、每三個點一個三角形 */
  points: number[];
  /** 每個點在晶體上的高度 0～1 */
  rise: number[];
  /** 圓球：每個點的法線，看起來才會光滑；有稜有角的沒有 */
  smooth: number[] | null;
}
export interface GemMesh {
  shells: Shell[];
  /** 石頭：10 個數字一個頂點（見 scenery.ts） */
  rock: Float32Array;
  /** 1 個單位是幾公釐；`mm` 是最低點到最高點 */
  scale: number;
}
/** 地面以下的切掉，底是平的（和畫面一樣；列印時才站得住） */
const GROUND = -0.07;
export function gemMesh(look: GemLook, mm: number): GemMesh {
  const kit = crystalKit();
  const group = kit.cluster(look);
  const loose = look.arrange === 'float' || group.shell > 0;
  const ground = loose ? -Infinity : GROUND;
  const shells: Shell[] = [];
  for (const c of group.crystals)
    for (const s of c.solids) {
      const points: number[] = [];
      const rise: number[] = [];
      const smooth: number[] = [];
      const [lo, hi] = c.span;
      const put = (p: Vec3) => {
        const v = kit.spun(c.turn, [p[0] + s.center[0], p[1] + s.center[1], p[2] + s.center[2]]);
        const y = v[1] * c.scale + c.at[1];
        points.push(v[0] * c.scale + c.at[0], Math.max(ground, y), v[2] * c.scale + c.at[2]);
        if (s.round)
          smooth.push(...(y < ground ? ([0, -1, 0] as const) : kit.unit(kit.spun(c.turn, p))));
        rise.push(Math.min(1, Math.max(0, (p[1] + s.center[1] - lo) / Math.max(0.05, hi - lo))));
      };
      if (s.round) {
        const [rows, cols] = [24, 40];
        const at = (j: number, i: number): Vec3 => {
          const f = (j / rows) * Math.PI;
          const a = ((i % cols) / cols) * Math.PI * 2;
          const r = j === 0 || j === rows ? 0 : Math.sin(f);
          return [r * Math.cos(a) * s.round, Math.cos(f) * s.round, r * Math.sin(a) * s.round];
        };
        for (let j = 0; j < rows; j++)
          for (let i = 0; i < cols; i++) {
            if (j) for (const p of [at(j, i), at(j, i + 1), at(j + 1, i)]) put(p);
            if (j < rows - 1)
              for (const p of [at(j, i + 1), at(j + 1, i + 1), at(j + 1, i)]) put(p);
          }
      } else {
        const t = c.turn;
        const up: Vec3 = [t[1] as number, t[4] as number, t[7] as number];
        const floor = (c.at[1] - ground) / c.scale + kit.dot(up, s.center);
        const planes: Plane[] = loose
          ? [...s.planes]
          : [...s.planes, [-up[0], -up[1], -up[2], floor]];
        for (const f of kit.faces(planes))
          for (let k = 1; k + 1 < f.ring.length; k++)
            for (const p of [f.ring[0], f.ring[k], f.ring[k + 1]] as Vec3[]) put(p);
      }
      if (points.length)
        shells.push({ crystal: c, solid: s, points, rise, smooth: s.round ? smooth : null });
    }
  const color: Record<string, string> = {
    granite: '#8d8786',
    lime: '#cfc4ae',
    basalt: '#413e48',
    sand: '#c4965f',
    rust: '#8a4a32',
    moss: '#6d6860',
    ice: '#b9dcf2',
  };
  const rock = sceneryKit(kit).rocks(
    group.lumps,
    group.shell,
    color[look.rock] ?? '#8b8580',
    look.rock === 'moss' ? '#6e9c3f' : null,
  );
  for (let i = 1; i < rock.length; i += 10) rock[i] = Math.max(ground, rock[i] as number);
  let low = Infinity;
  let high = -Infinity;
  const see = (y: number) => {
    low = Math.min(low, y);
    high = Math.max(high, y);
  };
  for (const s of shells) for (let i = 1; i < s.points.length; i += 3) see(s.points[i] as number);
  for (let i = 1; i < rock.length; i += 10) see(rock[i] as number);
  return { shells, rock, scale: mm / Math.max(0.1, high - low) };
}
