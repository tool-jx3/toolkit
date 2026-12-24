import { createAssetStore } from '@/core/assets';
import {
  type Camera,
  FRONT,
  MAX_LAYERS,
  MAX_PITCH,
  normalizeLayer,
  normalizeLook,
} from '@/core/spellfx';
import {
  asArray,
  asBool,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { AIM_SIDE, MAX_HOLD, rangeOf } from './cast';
import {
  type Combo,
  type FxLayer,
  type FxSpell,
  marksOf,
  type Part,
  SHOWS,
  type Show,
  spellOf,
} from './catalog';
import { comboSpell, isEndless, partSpell, turnHue } from './fit';
import {
  MAX_SPIN,
  type Marks,
  type Mix,
  normalizeMarks,
  normalizeSound,
  OUTCOMES,
  type Outcome,
  PLAIN_MIX,
  STYLES,
  TAKES,
  TOOL_ID,
} from './rules';
import type { Imported } from './tsubu';

export interface FxCamera extends Camera {
  /** 播完一次繞幾圈 */
  spin: number;
  /** 慢慢移到這個角度；null＝不動 */
  to: Camera | null;
}
export interface SkillDoc {
  /** 現在這份特效叫什麼（檔名用） */
  title: string;
  spell: FxSpell;
  /** 招式的六段；沒有就不能試放 */
  marks: Marks | null;
  loop: boolean;
  speed: number;
  hue: number;
  camera: FxCamera;
  width: number;
  height: number;
  /** 畫面邊緣淡掉的寬度 */
  fade: number;
  /** 播整條時間軸，還是一次試放 */
  play: 'whole' | 'cast';
  cast: { outcome: Outcome; hold: number; cancel: boolean; aim: [number, number, number] | null };
  mix: Mix;
}
export const LOOK_AT: FxCamera = { ...FRONT, spin: 0, to: null };
export const CAMERA_LIMITS = {
  yaw: [-Math.PI, Math.PI],
  pitch: [-MAX_PITCH, MAX_PITCH],
  zoom: [0.2, 6],
  x: [-1.5, 1.5],
  y: [-1.5, 1.5],
} as const;
const PLAIN = {
  marks: null,
  loop: false,
  speed: 1,
  hue: 0,
  camera: LOOK_AT,
  width: 800,
  height: 800,
  fade: 0.04,
  play: 'whole',
  cast: { outcome: 'hit', hold: 1, cancel: false, aim: null },
  mix: PLAIN_MIX,
} as const satisfies Omit<SkillDoc, 'title' | 'spell'>;

/** 換上現成的特效時一起換掉的東西；鏡頭、尺寸、聲音的設定留著 */
type Fresh = Pick<SkillDoc, 'title' | 'spell' | 'marks' | 'loop' | 'play' | 'hue' | 'speed'>;
const fresh = (title: string, spell: FxSpell, extra: Partial<Fresh> = {}): Fresh => ({
  title,
  spell,
  marks: null,
  loop: isEndless(spell.layers),
  play: 'whole',
  hue: 0,
  speed: 1,
  ...extra,
});
export const fromPart = (p: Part) => fresh(p.name, partSpell(p));
export const fromCombo = (c: Combo) => fresh(c.name, comboSpell(c));
export const fromShow = (s: Show) => {
  const marks = marksOf(s);
  return fresh(s.name, spellOf(s), { marks, loop: s.loop, play: marks ? 'cast' : 'whole' });
};
/** 讀進來的專案檔；沒有帶名字時用檔名 */
export const fromFile = (i: Imported, name: string) =>
  fresh(
    i.name || name,
    {
      ...i.spell,
      layers: i.spell.layers.map((l, n) => ({ ...l, sound: i.sounds[n]!, image: null })),
    },
    { marks: i.marks, loop: i.loop, play: i.marks ? 'cast' : 'whole' },
  );
export function wear(d: SkillDoc, next: Fresh): void {
  Object.assign(d, next);
  if (!next.marks) return;
  const range = rangeOf(next.spell, next.marks);
  d.cast = { ...d.cast, hold: range?.full ?? 1, cancel: false, aim: null };
}
export const initialDoc = (): SkillDoc => {
  const d = { ...structuredClone(PLAIN), title: '', spell: null } as unknown as SkillDoc;
  wear(d, fromShow(SHOWS[3]!));
  return d;
};

function readCamera(raw: unknown): Camera {
  const d = asRecord(raw);
  const num = (k: keyof typeof CAMERA_LIMITS) =>
    asNumber(d[k], FRONT[k], CAMERA_LIMITS[k][0], CAMERA_LIMITS[k][1]);
  return {
    yaw: num('yaw'),
    pitch: num('pitch'),
    zoom: num('zoom'),
    x: num('x'),
    y: num('y'),
    flat: asBool(d.flat, false),
  };
}
export function normalize(raw: unknown): SkillDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const s = asRecord(d.spell);
  const ids = new Set<number>();
  const layers = asArray(s.layers)
    .slice(0, MAX_LAYERS)
    .map((l, i): FxLayer => {
      const r = asRecord(l);
      let id = asInt(r.id, i + 1, 1, 999999);
      while (ids.has(id)) id++;
      ids.add(id);
      return {
        ...normalizeLayer(r, id),
        sound: normalizeSound(r.sound),
        image: asImageRef(r.image),
      };
    });
  if (!layers.length) return f;
  const duration = asNumber(s.duration, 4, 0.5, 30);
  const marks = normalizeMarks(d.marks, duration);
  const c = asRecord(d.cast);
  const m = asRecord(d.mix);
  const cam = asRecord(d.camera);
  const amount = (k: 'attack' | 'body' | 'detail' | 'space') => asNumber(m[k], 1, 0, 2);
  const [ax, ay, az] = asArray(c.aim);
  return {
    title: asText(d.title, '', 60),
    spell: {
      seed: asInt(s.seed, 1, 0, 999999),
      duration,
      focus: asNumber(s.focus, 80, -500, 500),
      span: asNumber(s.span, 300, 20, 2000),
      look: normalizeLook(s.look),
      layers,
    },
    marks,
    loop: asBool(d.loop, false),
    speed: asNumber(d.speed, 1, 0.25, 4),
    hue: asInt(d.hue, 0, -180, 180),
    camera: {
      ...readCamera(cam),
      spin: asNumber(cam.spin, 0, -MAX_SPIN, MAX_SPIN),
      to: cam.to ? readCamera(cam.to) : null,
    },
    width: asInt(d.width, f.width, 64, 1920),
    height: asInt(d.height, f.height, 64, 1920),
    fade: asNumber(d.fade, PLAIN.fade, 0, 0.5),
    play: marks && d.play === 'cast' ? 'cast' : 'whole',
    cast: {
      outcome: asOneOf(c.outcome, OUTCOMES, 'hit'),
      hold: asNumber(c.hold, 1, 0.1, MAX_HOLD),
      cancel: asBool(c.cancel, false),
      aim: Array.isArray(c.aim)
        ? [
            asNumber(ax, 200, 0, 600),
            asNumber(ay, 0, -AIM_SIDE, AIM_SIDE),
            asNumber(az, 0, -91, 114),
          ]
        : null,
    },
    mix: {
      on: asBool(m.on, true),
      style: asOneOf(m.style, STYLES, PLAIN_MIX.style),
      take: asInt(m.take, 0, 0, TAKES - 1),
      attack: amount('attack'),
      body: amount('body'),
      detail: amount('detail'),
      space: amount('space'),
    },
  };
}
export const tool = createDocTool<SkillDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: SkillDoc) => d.spell.layers.map((l) => l.image?.id);

/** 找不到時給最後一層（剛拿掉的時候） */
export const layerOf = (d: SkillDoc, id: number): FxLayer =>
  d.spell.layers.find((l) => l.id === id) ?? d.spell.layers.at(-1)!;
/** 畫的時候才整份轉色相 */
export const tinted = (spell: FxSpell, hue: number): FxSpell =>
  hue
    ? {
        ...spell,
        layers: spell.layers.map((l) => ({
          ...l,
          color: turnHue(l.color, hue),
          endColor: turnHue(l.endColor, hue),
        })),
      }
    : spell;
/** 播到幾成的時候鏡頭在哪裡 */
export function cameraAt(cam: FxCamera, u: number): Camera {
  const yaw = cam.yaw + cam.spin * Math.PI * 2 * u;
  if (!cam.to) return { ...cam, yaw };
  const t = u * u * (3 - 2 * u);
  const go = (k: 'yaw' | 'pitch' | 'x' | 'y') => cam[k] + (cam.to![k] - cam[k]) * t;
  return {
    yaw: go('yaw') + yaw - cam.yaw,
    pitch: go('pitch'),
    x: go('x'),
    y: go('y'),
    zoom: cam.zoom * (cam.to.zoom / cam.zoom) ** t,
    flat: cam.flat,
  };
}
export const turnYaw = (v: number) => v - Math.PI * 2 * Math.round(v / (Math.PI * 2));

export function newLayer(d: SkillDoc, make: (id: number) => FxLayer): number {
  const id = Math.max(0, ...d.spell.layers.map((l) => l.id)) + 1;
  d.spell.layers.push(make(id));
  return id;
}
export function dropLayer(d: SkillDoc, id: number): void {
  const gone = d.spell.layers.find((l) => l.id === id);
  if (!gone || d.spell.layers.length < 2) return;
  d.spell.layers = d.spell.layers.filter((l) => l.id !== id);
  /* 接在它後面的改成自己開始 */
  for (const l of d.spell.layers)
    if (l.after === id) {
      l.after = 0;
      l.event = 'start';
    }
}
