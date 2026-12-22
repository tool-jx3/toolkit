/** 光束機關的設定與目前這一題 */
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import {
  type Angle,
  type Dir,
  entryCell,
  FLOOR,
  GLASS,
  lit,
  type Mirror,
  type Move,
  mirrorGrid,
  PILLAR,
  PIT,
  type Puzzle,
  replay,
  type Spot,
  WALL,
} from './core';
import { type GenOptions, generate, LEVELS, MODES } from './generate';

export const LIMITS = {
  cols: [10, 26],
  rows: [8, 18],
  traps: [0, 4],
  pits: [0, 8],
  decoys: [0, 4],
} as const;

export const THEMES = {
  print: {
    label: '白底',
    paper: '#ffffff',
    floor: '#ffffff',
    line: '#c9ccd1',
    wall: '#3a3f47',
    ink: '#1d2025',
  },
  stone: {
    label: '石室',
    paper: '#15171b',
    floor: '#4a4d52',
    line: '#3c3f44',
    wall: '#1f2226',
    ink: '#e8e6e0',
  },
  sand: {
    label: '羊皮紙',
    paper: '#eadfc3',
    floor: '#f3ead2',
    line: '#d3c39b',
    wall: '#6b5432',
    ink: '#3a2b1c',
  },
} as const;
export type ThemeId = keyof typeof THEMES;

export const BEAMS = [
  { id: 'light', label: '光', color: '#f2a516' },
  { id: 'acid', label: '酸液', color: '#5bb52b' },
  { id: 'fire', label: '火焰', color: '#e8502a' },
  { id: 'ice', label: '寒氣', color: '#3a9ad9' },
  { id: 'dark', label: '暗影', color: '#8a4fd0' },
] as const;

export interface BeamDoc {
  options: GenOptions;
  puzzle: Puzzle;
  title: string;
  /** 光束是什麼（酸液、火焰…），用在說明裡 */
  beamName: string;
  beamColor: string;
  theme: ThemeId;
  labels: boolean;
  legend: boolean;
  /** 起始圖要不要畫光束 */
  startBeam: boolean;
  /** 互動版的文字 */
  intro: string;
  winText: string;
  trapText: string;
}

const OPTIONS: GenOptions = {
  seed: 7,
  cols: 18,
  rows: 12,
  level: 'normal',
  mode: 'mix',
  traps: 2,
  pits: 3,
  decoys: 1,
};

let sample: Puzzle | null = null;
export const initialDoc = (): BeamDoc => {
  sample ??= generate(OPTIONS);
  return {
    options: { ...OPTIONS },
    puzzle: structuredClone(sample),
    title: '石像的凝視',
    beamName: '酸液',
    beamColor: '#5bb52b',
    theme: 'stone',
    labels: true,
    legend: true,
    startBeam: true,
    intro: '石像的嘴裡不停噴出酸液。把它引到牆上的水晶，另一邊的門就會打開。',
    winText: '水晶亮了，門慢慢打開。',
    trapText: '牆上的陷阱水晶亮了一下。',
  };
};

const mirrorOf = (v: unknown, cols: number, rows: number): Mirror => {
  const o = asRecord(v);
  return {
    x: asInt(o.x, 1, 1, cols - 2),
    y: asInt(o.y, 1, 1, rows - 2),
    o: (o.o === 1 ? 1 : 0) as Angle,
    kind: asOneOf(o.kind, ['turn', 'push', 'free', 'fixed'] as const, 'fixed'),
  };
};

/** 讀回的題目：照做一遍，解不開就當作壞的 */
export function checkPuzzle(raw: unknown): Puzzle | null {
  const o = asRecord(raw);
  const cols = asInt(o.cols, 0, 0, LIMITS.cols[1]);
  const rows = asInt(o.rows, 0, 0, LIMITS.rows[1]);
  const cells = asText(o.cells, '', cols * rows);
  if (cols < 5 || rows < 5 || cells.length !== cols * rows) return null;
  if ([...cells].some((c) => ![WALL, FLOOR, PILLAR, PIT, GLASS].includes(c))) return null;
  const spot = (v: unknown): Spot => {
    const s = asRecord(v);
    return { x: asInt(s.x, 0, 0, cols - 1), y: asInt(s.y, 0, 0, rows - 1) };
  };
  const start = asArray(o.start)
    .slice(0, 14)
    .map((v) => mirrorOf(v, cols, rows));
  const p: Puzzle = {
    cols,
    rows,
    cells,
    emitter: { ...spot(o.emitter), dir: asInt(asRecord(o.emitter).dir, 0, 0, 3) as Dir },
    target: spot(o.target),
    traps: asArray(o.traps).slice(0, LIMITS.traps[1]).map(spot),
    entry: spot(o.entry),
    exit: spot(o.exit),
    start,
    solved: asArray(o.solved)
      .slice(0, 14)
      .map((v) => mirrorOf(v, cols, rows)),
    moves: asArray(o.moves)
      .slice(0, 80)
      .map((v): Move => {
        const m = asRecord(v);
        const i = asInt(m.m, 0, 0, Math.max(0, start.length - 1));
        return m.type === 'push'
          ? { m: i, type: 'push', dir: asInt(m.dir, 0, 0, 3) as Dir, n: asInt(m.n, 1, 1, 30) }
          : { m: i, type: 'turn' };
      }),
    unsafe: asBool(o.unsafe, false),
    least: asInt(o.least, 1, 1, 14),
  };
  try {
    if (!start.length || p.solved.length !== start.length || entryCell(p) < 0) return null;
    const steps = replay(p);
    const last = steps[steps.length - 1];
    if (!last || !lit(p, last.beam)) return null;
    /* 解答圖照步驟的結果 */
    const g = mirrorGrid(p, last.mirrors);
    if (mirrorGrid(p, p.solved).some((v, i) => v !== g[i])) return null;
  } catch {
    return null;
  }
  return p;
}

function normalize(raw: unknown): BeamDoc {
  const f = initialDoc();
  const r = asRecord(raw);
  const o = asRecord(r.options);
  const puzzle = checkPuzzle(r.puzzle);
  const size = (k: keyof typeof LIMITS) => asInt(o[k], OPTIONS[k], LIMITS[k][0], LIMITS[k][1]);
  return {
    options: {
      seed: asInt(o.seed, OPTIONS.seed, 0, 999999),
      cols: size('cols'),
      rows: size('rows'),
      level: asOneOf(o.level, LEVELS, OPTIONS.level),
      mode: asOneOf(o.mode, MODES, OPTIONS.mode),
      traps: size('traps'),
      pits: size('pits'),
      decoys: size('decoys'),
    },
    puzzle: puzzle ?? f.puzzle,
    title: asText(r.title, f.title, 60),
    beamName: asText(r.beamName, f.beamName, 12),
    beamColor: asHex(r.beamColor, f.beamColor),
    theme: asOneOf(r.theme, Object.keys(THEMES) as ThemeId[], f.theme),
    labels: asBool(r.labels, f.labels),
    legend: asBool(r.legend, f.legend),
    startBeam: asBool(r.startBeam, f.startBeam),
    intro: asText(r.intro, f.intro, 400),
    winText: asText(r.winText, f.winText, 200),
    trapText: asText(r.trapText, f.trapText, 200),
  };
}

export const tool = createDocTool<BeamDoc>({ id: 'beam-puzzle', initial: initialDoc, normalize });
