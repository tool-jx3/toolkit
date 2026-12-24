/** 影片動作捕捉的資料。規格 docs/refactor/specs/motion-capture.md */
import { createAssetStore } from '@/core/assets';
import {
  ASPECTS,
  type Aspect,
  BODY_RANGE,
  bodyOf,
  type DollDoc,
  EMPTY,
  FIGURE_COLORS,
  frameSize,
  initialDoc as initialDoll,
  PROP_COLOR,
  plainFigure,
  SHADES,
  type Shade,
} from '@/core/doll/doc';
import { HELD, type Held } from '@/core/doll/props';
import { type Body, metricsOf, STANDARD } from '@/core/doll/skeleton';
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
import { jointsOf, type Moment } from './motion';
import { SAMPLE_IDS, type SampleId } from './samples';

export { ASPECTS, type Aspect, BODY_RANGE, SHADES, type Shade };
export const TOOL_ID = 'motion-capture';
export const MAX_SECONDS = 60;

/** 放在資產庫裡的檔案：抓下來的動作、VRM 角色 */
export interface FileRef {
  id: string;
  name: string;
}
export interface TakeRef extends FileRef {
  seconds: number;
}
export interface MotionDoc {
  title: string;
  /** null＝用附的動作 */
  take: TakeRef | null;
  sample: SampleId;
  /* 整理 */
  smooth: number;
  autoPitch: boolean;
  pitch: number;
  lock: boolean;
  jump: boolean;
  fingers: boolean;
  /* 剪 */
  start: number;
  /** 0＝到最後 */
  end: number;
  loop: boolean;
  /** 頭尾用幾秒接起來 */
  blend: number;
  stay: boolean;
  mirror: boolean;
  /** 百分比 */
  speed: number;
  /* 角色 */
  actor: 'doll' | 'vrm';
  vrm: FileRef | null;
  body: Body;
  color: string;
  heldL: Held | 'none';
  heldR: Held | 'none';
  propColor: string;
  shade: Shade;
  lines: boolean;
  /** 表情放大多少（百分比） */
  face: number;
  blink: boolean;
  /* 畫面 */
  sun: number;
  sunHeight: number;
  sunPower: number;
  shadow: boolean;
  grid: boolean;
  /** 有底色；關掉＝透明 */
  backdrop: boolean;
  background: string;
  aspect: Aspect;
  long: number;
}

export const initialDoc = (): MotionDoc => ({
  title: '',
  take: null,
  sample: 'walk',
  smooth: 35,
  autoPitch: true,
  pitch: 0,
  lock: true,
  jump: true,
  fingers: true,
  start: 0,
  end: 0,
  loop: true,
  blend: 0.5,
  stay: true,
  mirror: false,
  speed: 100,
  actor: 'doll',
  vrm: null,
  body: { ...STANDARD },
  color: FIGURE_COLORS[0],
  heldL: 'none',
  heldR: 'none',
  propColor: PROP_COLOR,
  shade: 'clay',
  lines: true,
  face: 100,
  blink: true,
  sun: 325,
  sunHeight: 50,
  sunPower: 100,
  shadow: false,
  grid: false,
  backdrop: false,
  background: '#ffffff',
  aspect: '3:4',
  long: 640,
});

const fileRef = (raw: unknown): FileRef | null => {
  const r = asRecord(raw);
  return typeof r.id === 'string' && r.id
    ? { id: r.id.slice(0, 80), name: asText(r.name, '', 200) }
    : null;
};
export function normalizeDoc(raw: unknown): MotionDoc {
  const r = asRecord(raw);
  const d = initialDoc();
  const num = (key: keyof MotionDoc, min: number, max: number) =>
    asNumber(r[key], d[key] as number, min, max);
  const yes = (key: keyof MotionDoc) => asBool(r[key], d[key] as boolean);
  const held = (key: 'heldL' | 'heldR') => asOneOf(r[key], ['none', ...HELD] as const, 'none');
  const take = fileRef(r.take);
  const vrm = fileRef(r.vrm);
  const start = num('start', 0, 600);
  const end = num('end', 0, 600);
  return {
    title: asText(r.title, '', 40),
    take: take && { ...take, seconds: asNumber(asRecord(r.take).seconds, 1, 0, 600) },
    sample: asOneOf(r.sample, SAMPLE_IDS, d.sample),
    smooth: num('smooth', 0, 100),
    autoPitch: yes('autoPitch'),
    pitch: num('pitch', -60, 80),
    lock: yes('lock'),
    jump: yes('jump'),
    fingers: yes('fingers'),
    start,
    end: end > start ? end : 0,
    loop: yes('loop'),
    blend: num('blend', 0, 2),
    stay: yes('stay'),
    mirror: yes('mirror'),
    speed: num('speed', 25, 300),
    actor: vrm ? asOneOf(r.actor, ['doll', 'vrm'] as const, d.actor) : 'doll',
    vrm,
    body: bodyOf(r.body),
    color: asHex(r.color, d.color),
    heldL: held('heldL'),
    heldR: held('heldR'),
    propColor: asHex(r.propColor, d.propColor),
    shade: asOneOf(r.shade, SHADES, d.shade),
    lines: yes('lines'),
    face: num('face', 0, 200),
    blink: yes('blink'),
    sun: num('sun', 0, 360),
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
export const tool = createDocTool<MotionDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize: normalizeDoc,
});
export const assets = createAssetStore(TOOL_ID);
export const fileIds = (d: MotionDoc): (string | undefined)[] => [d.take?.id, d.vrm?.id];

export const sizeOf = (d: Pick<MotionDoc, 'aspect' | 'long'>) => frameSize(d);

const legs = (b: Body): number => {
  const m = metricsOf(b);
  return m.rest.hips.y * m.scale;
};
/** 腿長是標準的幾倍：走動、跳高照這個換算，腳才不會滑 */
export const strideOf = (b: Body): number => legs(b) / legs(STANDARD);

/** 這一刻的人偶 */
export function figureAt(d: MotionDoc, m: Moment) {
  const k = strideOf(d.body);
  const hold = (kind: Held | 'none') => ({ ...EMPTY, turn: [...EMPTY.turn] as [0, 0, 0], kind });
  return {
    ...plainFigure('actor', d.color),
    joints: jointsOf(m),
    hands: m.hands,
    held: { L: hold(d.heldL), R: hold(d.heldR) },
    x: m.root[0] * k,
    z: m.root[1] * k,
    lift: m.root[2] * k,
    body: d.body,
    propColor: d.propColor,
  };
}
/** 人偶的畫法 */
export function dollDoc(d: MotionDoc, m: Moment): DollDoc {
  return {
    ...initialDoll(),
    figures: [figureAt(d, m)],
    things: [],
    shade: d.shade,
    lines: d.lines,
    sun: d.sun,
    sunHeight: d.sunHeight,
    sunPower: d.sunPower,
    shadow: d.shadow,
    grid: d.grid,
    backdrop: d.backdrop,
    background: d.background,
  };
}
