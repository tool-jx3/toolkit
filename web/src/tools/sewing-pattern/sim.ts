/** 一件衣服的模擬：照紙型縫起來 → 穿在人台上 → 垂到不動。純計算，Worker 與測試都能跑。 */
import { FABRICS, type FabricId, Solver } from '@/core/cloth';
import { type Body, bodyOf } from './body';
import type { Design } from './design';
import { type Draft, draftOf } from './draft';
import type { P2 } from './geom';
import { outlineOf } from './pattern';
import { areaTotal, type Made, sewUp } from './sew3d';
import { MEASURES, type Measures, type Who } from './sizes';

export interface Job {
  d: Design;
  who: Who;
  m: Measures;
  fabric: FabricId;
}
/** 布上的一點：在哪個三角形、三個角各佔多少 */
export interface Spot {
  t: number;
  w: [number, number, number];
}
/** 畫面要的：形狀不會變的部分 */
export interface Garment {
  tris: Uint32Array;
  uv: Float32Array;
  /** 每個三角形是第幾片；每一片是哪個部位（PARTS 的編號） */
  piece: Uint8Array;
  parts: number[];
  /** 車縫線 */
  lines: number[][];
  /** 釦子 */
  buttons: Spot[];
  /** 開口：沿著中心從上到下 */
  opening: { kind: 'zip' | 'slit' | 'lap'; spots: Spot[] } | null;
  count: number;
}
export interface Shown {
  x: Float32Array;
  still: boolean;
}
/** 放大到胸圍 84 的比例 */
export function bodyFor(who: Who, m: Measures): Body {
  const k = 84 / m.bust;
  return bodyOf(
    Object.fromEntries(MEASURES.map((id) => [id, m[id] * k])) as unknown as Measures,
    who,
  );
}
/** 布多粗的格子：衣服越大格子越大，點數才不會太多 */
export const stepFor = (v: Draft): number =>
  Math.min(3.6, Math.max(2.1, Math.sqrt(areaTotal(v) / 3600)));

const SORT = 24;
const REST = 66;
const CALM = 45;
const MOST = 170;

export class Sim {
  readonly garment: Garment;
  readonly solver: Solver;
  readonly made: Made;
  private readonly body: Body;
  private tick = 0;

  constructor(job: Job) {
    const v = draftOf(job.d, job.who, job.m);
    this.body = bodyFor(job.who, job.m);
    const step = stepFor(v);
    const made = sewUp(v, this.body, step);
    this.made = made;
    this.solver = new Solver(
      [
        {
          cloth: made.cloth,
          fabric: FABRICS[job.fabric],
          layer: (i) => made.layer[i]!,
          stiff: (i) => made.stiff[i]!,
          pins: made.pins,
          gap: made.gap,
          thick: 0.3,
        },
      ],
      { step, movers: this.body.movers, bones: 3, floor: this.body.floor },
    );
    this.solver.setPose(this.body.pose);
    this.garment = {
      tris: made.cloth.tris,
      uv: made.cloth.uv,
      piece: made.cloth.part,
      parts: made.parts,
      lines: made.lines,
      ...details(v, made),
      count: made.cloth.rest.length / 3,
    };
  }
  frame(): Shown {
    const s = this.solver;
    const still = this.tick >= MOST || (this.tick > REST + 14 && s.speed < 1.5);
    if (!still) {
      s.sorting = this.tick < SORT;
      s.calm = Math.min(1, Math.max(0, (this.tick - REST) / CALM));
      s.setPose(this.body.pose);
      s.advance();
      this.tick++;
    }
    return { x: s.x, still };
  }
}
/** 釦子、開口在布的哪裡 */
function details(v: Draft, made: Made): Pick<Garment, 'buttons' | 'opening'> {
  const k = 1 / v.s;
  const { uv, tris, part } = made.cloth;
  /* core 的第幾片：和 sewUp 放的順序一樣（左右分開的算兩片） */
  const ids = v.cores.flatMap((c) => (c.fold ? [c.id] : [c.id, `${c.id}/R`]));
  const spot = (core: string, at: P2): Spot | null => {
    const id = ids.indexOf(core);
    const [px, py] = [at[0] * k + 0.01, at[1] * k - 0.01];
    let best: Spot | null = null;
    let slack = -0.35;
    for (let t = 0; t < tris.length / 3; t++) {
      if (part[t] !== id) continue;
      const g = (c: number, a: number) => uv[t * 6 + c * 2 + a]!;
      const [ax, ay, bx, by, cx, cy] = [g(0, 0), g(0, 1), g(1, 0), g(1, 1), g(2, 0), g(2, 1)];
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(area) < 1e-9) continue;
      const w1 = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / area;
      const w2 = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / area;
      const low = Math.min(w1, w2, 1 - w1 - w2);
      if (low > slack) {
        slack = low;
        best = { t, w: [1 - w1 - w2, w1, w2] };
      }
    }
    return best;
  };
  const real = (l: (Spot | null)[]) => l.filter((q) => q !== null);
  const { side, mode, len } = v.opening;
  const where = mode === 'slit' ? 'F' : side;
  const spots: (Spot | null)[] = [];
  if (where && mode !== 'fold') {
    const names =
      where === 'F'
        ? ['frontYoke', 'front', 'skirtF', 'skirtF2', 'skirtF3']
        : ['backYoke', 'back', 'skirtB', 'skirtB2', 'skirtB3'];
    let left = len;
    for (const id of names) {
      const core = v.cores.find((c) => c.id === id);
      if (!core) continue;
      const ys = outlineOf(core.edges)
        .filter((p) => Math.abs(p[0]) < 1e-6)
        .map((p) => p[1]);
      const [top, low] = [Math.max(...ys), Math.min(...ys)];
      const go = Math.min(left, top - low);
      const n = Math.max(1, Math.round((go * k) / 1.4));
      for (let i = 0; i <= n; i++) spots.push(spot(id, [0, top - (go * i) / n]));
      left -= go;
      if (left < 0.1) break;
    }
  }
  return {
    buttons: real(v.buttonsAt.map((b) => spot(b.core, b.at))),
    opening: spots.length ? { kind: mode as 'zip' | 'slit' | 'lap', spots: real(spots) } : null,
  };
}

export function createHost() {
  let sim: Sim | null = null;
  return {
    load(job: Job): Garment {
      sim = new Sim(job);
      return sim.garment;
    },
    /** 往前算 most 格；花超過 budget 毫秒就先交出去（至少一格） */
    frame(most: number, budget: number): Shown | null {
      if (!sim) return null;
      const start = performance.now();
      let f = sim.frame();
      for (let i = 1; i < most && !f.still && performance.now() - start < budget; i++)
        f = sim.frame();
      return { x: f.x.slice(), still: f.still };
    },
  };
}
