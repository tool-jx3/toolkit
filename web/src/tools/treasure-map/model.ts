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

export const TOOL_ID = 'treasure-map';
export const W = 1200;
export const H = 850;
export const MARKS = [
  'x',
  'start',
  'skull',
  'cave',
  'peak',
  'forest',
  'palm',
  'village',
  'tower',
  'ruin',
  'lake',
  'stones',
  'cross',
  'ship',
  'wreck',
] as const;
export type MarkKind = (typeof MARKS)[number];
export interface Mark {
  id: string;
  kind: MarkKind;
  name: string;
  x: number;
  y: number;
  size: number;
  /** 路線經過這裡（照清單的順序） */
  route: boolean;
}
export const PAPERS = ['parchment', 'sea', 'blood'] as const;
export type Paper = (typeof PAPERS)[number];
export const PIECES = { '1': [1, 1], '2': [2, 1], '3': [3, 1], '4': [2, 2], '6': [3, 2] } as const;
export type Pieces = keyof typeof PIECES;
export interface MapDoc {
  title: string;
  /** 圖下面的字 */
  verse: string;
  marks: Mark[];
  seed: number;
  /** 海岸有多曲折 */
  rough: number;
  /** 島有多大（%） */
  land: number;
  scenery: boolean;
  compass: boolean;
  monster: boolean;
  grid: boolean;
  paper: Paper;
  ink: string;
  red: string;
  /** 舊的程度 */
  age: number;
  burnt: boolean;
  pieces: Pieces;
}
export const MAX_MARKS = 24;
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newMark = (kind: MarkKind = 'cave'): Mark => ({
  id: uid(),
  kind,
  name: '',
  x: W / 2,
  y: H / 2,
  size: 70,
  route: false,
});
const mark = (
  id: string,
  kind: MarkKind,
  name: string,
  x: number,
  y: number,
  route = true,
  size = 70,
): Mark => ({
  id,
  kind,
  name,
  x,
  y,
  size,
  route,
});
export const initialDoc = (): MapDoc => ({
  title: '獨眼婆婆的島',
  verse: '從沉船往骷髏的左眼看，退潮時走十三步。',
  marks: [
    mark('m1', 'wreck', '擱淺的信天翁號', 330, 640),
    mark('m2', 'palm', '三棵椰子樹', 420, 480),
    mark('m3', 'skull', '骷髏岩', 560, 330, true, 88),
    mark('m4', 'peak', '啞巴山', 700, 300, false, 110),
    mark('m5', 'lake', '鹹水湖', 640, 500, false, 90),
    mark('m6', 'cave', '回音洞', 800, 440),
    mark('m7', 'x', '', 775, 555, true, 64),
  ],
  seed: 3,
  rough: 45,
  land: 70,
  scenery: true,
  compass: true,
  monster: true,
  grid: false,
  paper: 'parchment',
  ink: '#3a2716',
  red: '#a8281c',
  age: 60,
  burnt: true,
  pieces: '1',
});
export function normalize(raw: unknown): MapDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  return {
    title: asText(d.title, f.title, 30),
    verse: asText(d.verse, f.verse, 80),
    marks: Array.isArray(d.marks)
      ? asArray(d.marks)
          .slice(0, MAX_MARKS)
          .map((v): Mark => {
            const m = asRecord(v);
            let id = asText(m.id, '', 40) || uid();
            if (seen.has(id)) id = uid();
            seen.add(id);
            return {
              id,
              kind: asOneOf(m.kind, MARKS, 'cave'),
              name: asText(m.name, '', 20),
              x: asInt(m.x, W / 2, 0, W),
              y: asInt(m.y, H / 2, 0, H),
              size: asInt(m.size, 70, 30, 200),
              route: asBool(m.route, false),
            };
          })
      : f.marks,
    seed: asInt(d.seed, f.seed, 1, 99999),
    rough: asInt(d.rough, f.rough, 0, 100),
    land: asInt(d.land, f.land, 30, 100),
    scenery: asBool(d.scenery, true),
    compass: asBool(d.compass, true),
    monster: asBool(d.monster, true),
    grid: asBool(d.grid, false),
    paper: asOneOf(d.paper, PAPERS, f.paper),
    ink: asHex(d.ink, f.ink),
    red: asHex(d.red, f.red),
    age: asInt(d.age, f.age, 0, 100),
    burnt: asBool(d.burnt, true),
    pieces: asOneOf(d.pieces, Object.keys(PIECES) as Pieces[], '1'),
  };
}
export const tool = createDocTool<MapDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
