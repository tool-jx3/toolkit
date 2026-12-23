import type { Placement } from '@/core/scene';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { estimateTextWidth } from '@/core/vector';
import {
  BACK_IDS,
  BLUSH_IDS,
  BODY_IDS,
  drawAnimal,
  EAR_IDS,
  EYE_IDS,
  HAIR_IDS,
  HAND_IDS,
  HAT_IDS,
  HOLD_IDS,
  type Look,
  MOUTH_IDS,
  NECK_IDS,
  NOSE_IDS,
  PATTERN_IDS,
  TAIL_IDS,
  WEAR_IDS,
} from './animal';
import { DOODLE_IDS, type DoodleId, drawDoodle } from './doodles';
import { drawItem, ITEM_IDS, type ItemId, itemSpec } from './items';
import type { Mark } from './marks';
import { type Box, markBox } from './paint';

export const TOOL_ID = 'crayon-art';

/* ---------- 東西 ---------- */

export interface Place {
  /** 中心（圖的 px） */
  x: number;
  y: number;
  /** 百分比 */
  scale: number;
  turn: number;
  flip: boolean;
}
export const BRUSHES = {
  crayon: '蠟筆',
  shape: '圈起來塗色',
  wash: '水彩',
  blush: '腮紅',
  chalk: '白筆',
  erase: '橡皮擦',
} as const;
export type BrushId = keyof typeof BRUSHES;
export const BRUSH_IDS = Object.keys(BRUSHES) as BrushId[];
export interface Stroke {
  b: BrushId;
  c: string;
  w: number;
  /** x, y, x, y…（東西自己的座標，整數） */
  p: number[];
}
export const FONTS = {
  pixel: ['點陣', 'DotGothic16'],
  round: ['粉圓', 'Huninn'],
  hand: ['芫荽', 'Iansui'],
  marker: ['麥克筆', 'Yusei Magic'],
  kai: ['楷書', 'LXGW WenKai TC'],
} as const;
export type FontId = keyof typeof FONTS;
export type Thing =
  | { kind: 'animal'; look: Look }
  | { kind: 'item'; item: ItemId; a: string; b: string }
  | { kind: 'doodle'; shape: DoodleId; color: string }
  | {
      kind: 'text';
      text: string;
      font: FontId;
      size: number;
      color: string;
      wobble: boolean;
      edge: boolean;
    }
  | { kind: 'draw'; strokes: Stroke[]; solid: boolean };
export type Obj = Thing & Place & { id: string; name: string; hidden: boolean };
export type Kind = Thing['kind'];

export const KIND_NAMES: Record<Kind, string> = {
  animal: '角色',
  item: '小物',
  doodle: '塗鴉',
  text: '文字',
  draw: '自己畫的',
};

/* ---------- 整張圖 ---------- */

export const SIZES = {
  square: ['正方形 1:1', 1000, 1000],
  tall: ['直式 3:4', 900, 1200],
  story: ['限時動態 9:16', 900, 1600],
  wide: ['橫式 16:9', 1600, 900],
  header: ['橫幅 3:1', 1500, 500],
  icon: ['頭像', 600, 600],
} as const;
export type SizeId = keyof typeof SIZES;
export const BACKDROPS = {
  card: '圓角方框',
  circle: '圓形',
  cloud: '雲朵框',
  full: '鋪滿',
  none: '透明',
} as const;
export const PATTERNS_BG = {
  none: '沒有',
  dots: '點點',
  check: '格紋',
  stripes: '條紋',
  stars: '小星星',
  snow: '下雪',
} as const;
export const GROUNDS = {
  none: '沒有',
  hill: '小山丘',
  hills: '兩層山丘',
  floor: '平地',
  wave: '波浪',
} as const;

export interface ArtDoc {
  name: string;
  size: SizeId;
  backdrop: keyof typeof BACKDROPS;
  color: string;
  /** 框外面：白紙或透明 */
  outside: 'paper' | 'clear';
  margin: number;
  fuzz: number;
  fleck: number;
  pattern: keyof typeof PATTERNS_BG;
  ground: keyof typeof GROUNDS;
  groundColor: string;
  line: string;
  pen: number;
  rough: number;
  wash: number;
  /** 貼紙白邊（px） */
  edge: number;
  edgeColor: string;
  scatter: boolean;
  scatterKinds: DoodleId[];
  scatterAmount: number;
  scatterSize: number;
  /** 散多遠：0 緊貼著東西、100 整張圖 */
  scatterSpread: number;
  scatterColor: string;
  seed: number;
  objs: Obj[];
}
export const MAX_OBJS = 40;
export const MAX_STROKES = 400;
export const MAX_POINTS = 600;

export const BASE_LOOK: Look = {
  body: 'bean',
  ears: 'rabbit',
  tail: 'none',
  back: 'none',
  pattern: 'none',
  hair: 'none',
  eyes: 'dot',
  mouth: 'w',
  nose: 'none',
  blush: 'round',
  hat: 'none',
  neck: 'none',
  wear: 'none',
  hands: 'front',
  hold: 'none',
  main: '#fff6ea',
  second: '#f2c79a',
  pink: '#f3a097',
  hairColor: '#a5785c',
  hatColor: '#e8756a',
  neckColor: '#e8756a',
  wearColor: '#8fb6d8',
  holdColor: '#f08d8d',
};
const PLACE: Place = { x: 500, y: 520, scale: 100, turn: 0, flip: false };

export const uid = (): string => Math.random().toString(36).slice(2, 9);
export const make = (t: Thing, name: string, at: Partial<Place> = {}): Obj =>
  ({ id: uid(), name, hidden: false, ...PLACE, ...at, ...t }) as Obj;
export const newItem = (item: ItemId): Thing => {
  const s = itemSpec(item);
  return { kind: 'item', item, a: s.a, b: s.b };
};
export const newText = (text = '12'): Thing => ({
  kind: 'text',
  text,
  font: 'pixel',
  size: 110,
  color: '#ffffff',
  wobble: false,
  edge: false,
});

export const emptyDoc = (): ArtDoc => ({
  name: '蠟筆插圖',
  size: 'square',
  backdrop: 'card',
  color: '#cfe3ea',
  outside: 'paper',
  margin: 44,
  fuzz: 60,
  fleck: 50,
  pattern: 'none',
  ground: 'none',
  groundColor: '#fffdf8',
  line: '#6b3b30',
  pen: 9,
  rough: 60,
  wash: 80,
  edge: 16,
  edgeColor: '#ffffff',
  scatter: true,
  scatterKinds: ['star', 'starLine', 'snow', 'dot', 'ring'],
  scatterAmount: 14,
  scatterSize: 100,
  scatterSpread: 30,
  scatterColor: '#ffffff',
  seed: 1,
  objs: [],
});
export const initialDoc = (): ArtDoc => ({
  ...emptyDoc(),
  objs: [
    {
      ...make(
        {
          kind: 'animal',
          look: {
            ...BASE_LOOK,
            tail: 'puff',
            neck: 'scarf',
            hold: 'star',
            holdColor: '#fbd36b',
            second: '#ffffff',
          },
        },
        '白兔',
        { x: 500, y: 550, scale: 105 },
      ),
      id: 'first',
    },
  ],
});

/* ---------- 讀回 ---------- */

export function asLook(raw: unknown): Look {
  const d = asRecord(raw);
  const f = BASE_LOOK;
  return {
    body: asOneOf(d.body, BODY_IDS, f.body),
    ears: asOneOf(d.ears, EAR_IDS, f.ears),
    tail: asOneOf(d.tail, TAIL_IDS, f.tail),
    back: asOneOf(d.back, BACK_IDS, f.back),
    pattern: asOneOf(d.pattern, PATTERN_IDS, f.pattern),
    hair: asOneOf(d.hair, HAIR_IDS, f.hair),
    eyes: asOneOf(d.eyes, EYE_IDS, f.eyes),
    mouth: asOneOf(d.mouth, MOUTH_IDS, f.mouth),
    nose: asOneOf(d.nose, NOSE_IDS, f.nose),
    blush: asOneOf(d.blush, BLUSH_IDS, f.blush),
    hat: asOneOf(d.hat, HAT_IDS, f.hat),
    neck: asOneOf(d.neck, NECK_IDS, f.neck),
    wear: asOneOf(d.wear, WEAR_IDS, f.wear),
    hands: asOneOf(d.hands, HAND_IDS, f.hands),
    hold: asOneOf(d.hold, HOLD_IDS, f.hold),
    main: asHex(d.main, f.main),
    second: asHex(d.second, f.second),
    pink: asHex(d.pink, f.pink),
    hairColor: asHex(d.hairColor, f.hairColor),
    hatColor: asHex(d.hatColor, f.hatColor),
    neckColor: asHex(d.neckColor, f.neckColor),
    wearColor: asHex(d.wearColor, f.wearColor),
    holdColor: asHex(d.holdColor, f.holdColor),
  };
}
function asThing(d: Record<string, unknown>): Thing | null {
  switch (d.kind) {
    case 'animal':
      return { kind: 'animal', look: asLook(d.look) };
    case 'item': {
      const item = asOneOf(d.item, ITEM_IDS, 'star');
      const s = itemSpec(item);
      return { kind: 'item', item, a: asHex(d.a, s.a), b: asHex(d.b, s.b) };
    }
    case 'doodle':
      return {
        kind: 'doodle',
        shape: asOneOf(d.shape, DOODLE_IDS, 'star'),
        color: asHex(d.color, '#ffffff'),
      };
    case 'text':
      return {
        kind: 'text',
        text: asText(d.text, '', 60),
        font: asOneOf(d.font, Object.keys(FONTS) as FontId[], 'pixel'),
        size: asInt(d.size, 110, 24, 400),
        color: asHex(d.color, '#ffffff'),
        wobble: asBool(d.wobble, false),
        edge: asBool(d.edge, false),
      };
    case 'draw':
      return {
        kind: 'draw',
        solid: asBool(d.solid, true),
        strokes: asArray(d.strokes)
          .slice(0, MAX_STROKES)
          .map((v) => {
            const s = asRecord(v);
            const p = asArray(s.p)
              .slice(0, MAX_POINTS * 2)
              .map((n) => asInt(n, 0, -4000, 4000));
            return {
              b: asOneOf(s.b, BRUSH_IDS, 'crayon'),
              c: asHex(s.c, '#6b3b30'),
              w: asNumber(s.w, 9, 1, 200),
              p: p.length % 2 ? p.slice(0, -1) : p,
            };
          })
          .filter((s) => s.p.length >= 2),
      };
    default:
      return null;
  }
}
export function normalize(raw: unknown): ArtDoc {
  const d = asRecord(raw);
  const f = emptyDoc();
  const seen = new Set<string>();
  return {
    name: asText(d.name, f.name, 30),
    size: asOneOf(d.size, Object.keys(SIZES) as SizeId[], f.size),
    backdrop: asOneOf(d.backdrop, Object.keys(BACKDROPS) as ArtDoc['backdrop'][], f.backdrop),
    color: asHex(d.color, f.color),
    outside: asOneOf(d.outside, ['paper', 'clear'] as const, f.outside),
    margin: asInt(d.margin, f.margin, 0, 160),
    fuzz: asInt(d.fuzz, f.fuzz, 0, 100),
    fleck: asInt(d.fleck, f.fleck, 0, 100),
    pattern: asOneOf(d.pattern, Object.keys(PATTERNS_BG) as ArtDoc['pattern'][], f.pattern),
    ground: asOneOf(d.ground, Object.keys(GROUNDS) as ArtDoc['ground'][], f.ground),
    groundColor: asHex(d.groundColor, f.groundColor),
    line: asHex(d.line, f.line),
    pen: asNumber(d.pen, f.pen, 3, 20),
    rough: asInt(d.rough, f.rough, 0, 100),
    wash: asInt(d.wash, f.wash, 0, 100),
    edge: asInt(d.edge, f.edge, 0, 40),
    edgeColor: asHex(d.edgeColor, f.edgeColor),
    scatter: asBool(d.scatter, f.scatter),
    scatterKinds: Array.isArray(d.scatterKinds)
      ? [...new Set(asArray(d.scatterKinds))].filter((v): v is DoodleId =>
          (DOODLE_IDS as readonly unknown[]).includes(v),
        )
      : f.scatterKinds,
    scatterAmount: asInt(d.scatterAmount, f.scatterAmount, 1, 80),
    scatterSize: asInt(d.scatterSize, f.scatterSize, 40, 250),
    scatterSpread: asInt(d.scatterSpread, f.scatterSpread, 0, 100),
    scatterColor: asHex(d.scatterColor, f.scatterColor),
    seed: asInt(d.seed, f.seed, 1, 99999),
    objs: Array.isArray(d.objs)
      ? asArray(d.objs)
          .slice(0, MAX_OBJS)
          .flatMap((v): Obj[] => {
            const o = asRecord(v);
            const t = asThing(o);
            if (!t) return [];
            let id = asText(o.id, '', 20) || uid();
            if (seen.has(id)) id = uid();
            seen.add(id);
            return [
              {
                ...t,
                id,
                name: asText(o.name, KIND_NAMES[t.kind], 20),
                hidden: asBool(o.hidden, false),
                x: asNumber(o.x, 500, -2000, 4000),
                y: asNumber(o.y, 500, -2000, 4000),
                scale: asNumber(o.scale, 100, 5, 600),
                turn: asNumber(o.turn, 0, -360, 360),
                flip: asBool(o.flip, false),
              },
            ];
          })
      : f.objs,
  };
}
export const tool = createDocTool<ArtDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/* ---------- 形狀與範圍 ---------- */

export const sizeOf = (d: Pick<ArtDoc, 'size'>): readonly [number, number] => [
  SIZES[d.size][1],
  SIZES[d.size][2],
];
/** 選零件的東西 → 一串 Mark（文字與自己畫的另外畫） */
export function marksOf(o: Thing): Mark[] | null {
  if (o.kind === 'animal') return drawAnimal(o.look);
  if (o.kind === 'item') return drawItem(o.item, o.a, o.b);
  if (o.kind === 'doodle') return drawDoodle(o.shape, o.color);
  return null;
}
export const textLines = (t: string): string[] => t.split('\n');
export const LINE_HEIGHT = 1.2;
function measure(o: Thing): Box {
  if (o.kind === 'text') {
    const lines = textLines(o.text || ' ');
    const w = Math.max(o.size * 0.4, ...lines.map((l) => estimateTextWidth(l, o.size)));
    const h = lines.length * o.size * LINE_HEIGHT;
    return { x: -w / 2, y: -h / 2, w, h };
  }
  if (o.kind === 'draw') {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const s of o.strokes) {
      if (s.b === 'erase') continue;
      for (let i = 0; i < s.p.length; i += 2) {
        x0 = Math.min(x0, s.p[i]! - s.w / 2);
        x1 = Math.max(x1, s.p[i]! + s.w / 2);
        y0 = Math.min(y0, s.p[i + 1]! - s.w / 2);
        y1 = Math.max(y1, s.p[i + 1]! + s.w / 2);
      }
    }
    return x1 < x0 ? { x: -40, y: -40, w: 80, h: 80 } : { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  return markBox(marksOf(o) ?? []);
}
/** 內容 → 範圍；同樣的內容不重算（拖曳時每一格都要用） */
const boxes = new WeakMap<object, Box>();
/** 內容沒變就是同一個物件：拿它當快取的鑰匙 */
const contentKey = (o: Thing): object | null =>
  o.kind === 'animal' ? o.look : o.kind === 'draw' ? o.strokes : null;
export function localBox(o: Thing): Box {
  const key = contentKey(o);
  if (!key) return measure(o);
  const hit = boxes.get(key);
  if (hit) return hit;
  const b = measure(o);
  boxes.set(key, b);
  return b;
}
const spin = (x: number, y: number, deg: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};
const middle = (o: Obj, b: Box, scale: number, turn: number): [number, number] =>
  spin((b.x + b.w / 2) * scale * (o.flip ? -1 : 1), (b.y + b.h / 2) * scale, turn);
/** 選取框 */
export function placementOf(o: Obj): Placement {
  const b = localBox(o);
  const s = o.scale / 100;
  const [dx, dy] = middle(o, b, s, o.turn);
  return { cx: o.x + dx, cy: o.y + dy, width: b.w * s, height: b.h * s, rotation: o.turn };
}
/** 拖曳選取框 → 東西的位置、大小、角度 */
export function applyPlacement(o: Obj, p: Placement): void {
  const b = localBox(o);
  const s = Math.min(6, Math.max(0.05, p.width / Math.max(1, b.w)));
  const turn = ((((p.rotation + 180) % 360) + 360) % 360) - 180;
  const [dx, dy] = middle(o, b, s, turn);
  o.scale = Math.round(s * 1000) / 10;
  o.turn = Math.round(turn * 10) / 10;
  o.x = Math.round((p.cx - dx) * 10) / 10;
  o.y = Math.round((p.cy - dy) * 10) / 10;
}
/** 圖上的點 → 東西自己的座標（自己畫的筆畫用） */
export function toLocal(o: Place, x: number, y: number): [number, number] {
  const [u, v] = spin(x - o.x, y - o.y, -o.turn);
  const s = o.scale / 100;
  return [(u / s) * (o.flip ? -1 : 1), v / s];
}

/* ---------- 換位置 ---------- */

/** 換尺寸：東西跟著中心與短邊縮放 */
export function resize(d: ArtDoc, size: SizeId): void {
  const [w, h] = sizeOf(d);
  d.size = size;
  const [w2, h2] = sizeOf(d);
  const k = Math.min(w2, h2) / Math.min(w, h);
  for (const o of d.objs) {
    o.x = Math.round(w2 / 2 + (o.x - w / 2) * k);
    o.y = Math.round(h2 / 2 + (o.y - h / 2) * k);
    o.scale = Math.round(o.scale * k * 10) / 10;
  }
}
