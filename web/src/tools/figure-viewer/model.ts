/** 3D 角色檢視器的資料。規格 docs/refactor/specs/figure-viewer.md */
import { createAssetStore } from '@/core/assets';
import { ASPECTS, type Aspect, frameSize } from '@/core/doll/doc';
import {
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { SAMPLE_IDS, type SampleId } from '@/tools/motion-capture/samples';
import { type Fit, fitOf } from './fit/joints';

export { ASPECTS, type Aspect, SAMPLE_IDS, type SampleId };
export const TOOL_ID = 'figure-viewer';

/** 誰：附的角色、自己的單一檔案（存在瀏覽器裡）、DAZ 素材裡的（檔案太大，不存） */
export type Who =
  | { kind: 'demo'; id: string }
  /** bones：檔案本來沒有骨架，在這裡裝上的（規格 3.10） */
  | { kind: 'file'; id: string; name: string; bones?: Fit }
  | { kind: 'daz'; path: string };
export type MoveRef =
  | { kind: 'stand' }
  | { kind: 'sample'; id: SampleId }
  | { kind: 'pose'; id: string }
  /** 角色檔裡附的 */
  | { kind: 'own'; name: string }
  | { kind: 'daz'; path: string }
  | { kind: 'file'; id: string; name: string; clip: string };
export const LIGHTS = ['studio', 'soft', 'side', 'back', 'dusk', 'night'] as const;
export type LightId = (typeof LIGHTS)[number];

export interface FigureDoc {
  title: string;
  who: Who;
  /** DAZ：另外穿上的、換上的材質（素材庫裡的路徑） */
  wears: string[];
  looks: string[];
  /** 藏起來的部分 */
  hidden: string[];
  dials: Record<string, number>;
  /** 衣服放鬆（公釐） */
  puff: number;
  move: MoveRef;
  /** 百分比 */
  speed: number;
  stay: boolean;
  /** 站著不動、擺姿勢時一輪幾秒 */
  seconds: number;
  blink: boolean;
  gravity: boolean;
  muscle: number;
  sway: boolean;
  soft: number;
  wind: number;
  light: LightId;
  sun: number;
  sunHeight: number;
  /** 百分比 */
  sunPower: number;
  shadow: boolean;
  grid: boolean;
  backdrop: boolean;
  background: string;
  aspect: Aspect;
  long: number;
}
export const initialDoc = (): FigureDoc => ({
  title: '',
  who: { kind: 'demo', id: 'witch' },
  wears: [],
  looks: [],
  hidden: [],
  dials: {},
  puff: 0,
  move: { kind: 'sample', id: 'idle' },
  speed: 100,
  stay: true,
  seconds: 4,
  blink: true,
  gravity: false,
  muscle: 60,
  sway: true,
  soft: 50,
  wind: 0,
  light: 'studio',
  sun: 35,
  sunHeight: 45,
  sunPower: 100,
  shadow: true,
  grid: false,
  backdrop: true,
  background: '#e9ebee',
  aspect: '3:4',
  long: 720,
});

const texts = (raw: unknown, most: number): string[] =>
  Array.isArray(raw)
    ? [...new Set(raw.filter((v): v is string => typeof v === 'string' && v !== ''))]
        .slice(0, most)
        .map((v) => v.slice(0, 400))
    : [];
function whoOf(raw: unknown, or: Who): Who {
  const r = asRecord(raw);
  const id = asText(r.id, '', 80);
  if (r.kind === 'file' && id) {
    const bones = fitOf(r.bones);
    return { kind: 'file', id, name: asText(r.name, '', 200), ...(bones ? { bones } : {}) };
  }
  const path = asText(r.path, '', 400);
  if (r.kind === 'daz' && path) return { kind: 'daz', path };
  return r.kind === 'demo' && id ? { kind: 'demo', id } : or;
}
function moveOf(raw: unknown, or: MoveRef): MoveRef {
  const r = asRecord(raw);
  const id = asText(r.id, '', 80);
  switch (r.kind) {
    case 'stand':
      return { kind: 'stand' };
    case 'sample':
      return { kind: 'sample', id: asOneOf(r.id, SAMPLE_IDS, 'idle') };
    case 'pose':
      return id ? { kind: 'pose', id } : or;
    case 'own':
      return { kind: 'own', name: asText(r.name, '', 200) };
    case 'daz':
      return { kind: 'daz', path: asText(r.path, '', 400) };
    case 'file':
      return id
        ? { kind: 'file', id, name: asText(r.name, '', 200), clip: asText(r.clip, '', 200) }
        : or;
    default:
      return or;
  }
}
export function normalizeDoc(raw: unknown): FigureDoc {
  const r = asRecord(raw);
  const d = initialDoc();
  const num = (key: keyof FigureDoc, min: number, max: number) =>
    asNumber(r[key], d[key] as number, min, max);
  const yes = (key: keyof FigureDoc) => asBool(r[key], d[key] as boolean);
  const dials: Record<string, number> = {};
  for (const [k, v] of Object.entries(asRecord(r.dials)).slice(0, 400))
    if (typeof v === 'number' && Number.isFinite(v))
      dials[k.slice(0, 200)] = Math.max(-5, Math.min(5, v));
  return {
    title: asText(r.title, '', 40),
    who: whoOf(r.who, d.who),
    wears: texts(r.wears, 30),
    looks: texts(r.looks, 30),
    hidden: texts(r.hidden, 200),
    dials,
    puff: num('puff', 0, 20),
    move: moveOf(r.move, d.move),
    speed: num('speed', 25, 300),
    stay: yes('stay'),
    seconds: num('seconds', 1, 20),
    blink: yes('blink'),
    gravity: yes('gravity'),
    muscle: num('muscle', 0, 100),
    sway: yes('sway'),
    soft: num('soft', 0, 100),
    wind: num('wind', 0, 100),
    light: asOneOf(r.light, LIGHTS, d.light),
    sun: num('sun', -180, 180),
    sunHeight: num('sunHeight', 5, 90),
    sunPower: num('sunPower', 20, 200),
    shadow: yes('shadow'),
    grid: yes('grid'),
    backdrop: yes('backdrop'),
    background: asHex(r.background, d.background),
    aspect: asOneOf(r.aspect, ASPECTS, d.aspect),
    long: asInt(r.long, d.long, 128, 1920),
  };
}
export const tool = createDocTool<FigureDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize: normalizeDoc,
});
export const assets = createAssetStore(TOOL_ID);
export const fileIds = (d: FigureDoc): (string | undefined)[] => [
  d.who.kind === 'file' ? d.who.id : undefined,
  d.move.kind === 'file' ? d.move.id : undefined,
];
export const sizeOf = (d: Pick<FigureDoc, 'aspect' | 'long'>) => frameSize(d);

/** 換人：衣服、滑桿都從頭開始 */
export function setWho(d: FigureDoc, who: Who): void {
  d.who = who;
  d.wears = [];
  d.looks = [];
  d.hidden = [];
  d.dials = {};
  if (d.move.kind === 'own' || (d.move.kind === 'daz' && who.kind !== 'daz'))
    d.move = { kind: 'sample', id: 'idle' };
}
