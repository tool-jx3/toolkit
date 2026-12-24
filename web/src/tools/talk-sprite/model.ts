/** 說話立繪的文件（規格 1）：表情的圖、會動的方式、畫面、OBS */
import { type AssetImageRef, createAssetStore } from '@/core/assets';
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
import { asImageRef } from '@/ui/DocImage';
import type { TalkMotion } from './core';
import { MOUTH_IDS, type MouthId } from './mouth';
import type { TalkLook } from './player';

export const TOOL_ID = 'talk-sprite';
export const assets = createAssetStore(TOOL_ID);
export const MAX_FACES = 12;
/** 一個表情的五張圖，順序和播放程式一樣 */
export const PICS = ['closed', 'half', 'open', 'shut', 'shutOpen'] as const;
export type PicKey = (typeof PICS)[number];
export const SAMPLES = ['calm', 'happy', 'angry', 'shock', 'sad', 'sly'] as const;
export type SampleId = (typeof SAMPLES)[number];
export const STAGES = ['square', 'tall', 'wide'] as const;
export type StageId = (typeof STAGES)[number];
export const STAGE_SIZE: Record<StageId, readonly [number, number]> = {
  square: [900, 900],
  tall: [720, 1080],
  wide: [1280, 720],
};
export const TALKS = ['bounce', 'hop', 'nod', 'shake', 'grow', 'none'] as const;
export const IDLES = ['breathe', 'sway', 'float', 'none'] as const;
export const LOUDS = ['jump', 'shake', 'zoom', 'none'] as const;
export const MOUTH_MODES = ['volume', 'flap'] as const;

/** 只有一張圖的人：嘴巴由工具畫上去 */
export interface DrawnMouth {
  on: boolean;
  kind: MouthId;
  /** 中心在圖上的位置（%） */
  x: number;
  y: number;
  /** 寬是圖寬的幾 % */
  size: number;
  turn: number;
  line: string;
  inside: string;
  /** 蓋掉原本嘴巴的膚色；patch 是大小（0＝不蓋） */
  skin: string;
  patch: number;
  /** 閉嘴的時候也用畫的 */
  shut: boolean;
}
export interface Face {
  id: string;
  name: string;
  /** 還沒放圖時用內建的人物 */
  sample: SampleId;
  pics: Record<PicKey, AssetImageRef | null>;
  mouth: DrawnMouth;
}
export interface TalkDoc {
  title: string;
  /** 內建人物是第幾個 */
  who: number;
  faces: Face[];
  motion: TalkMotion;
  /** 大聲的時候有沒有反應、換成哪個表情 */
  loudOn: boolean;
  loudFace: string;
  look: TalkLook;
  glowOn: boolean;
  stage: StageId;
  obs: { port: number; input: string };
  /** 影片的背景 */
  back: string;
}

export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newMouth = (): DrawnMouth => ({
  on: false,
  kind: 'round',
  x: 50,
  y: 40,
  size: 8,
  turn: 0,
  line: '#5a2a33',
  inside: '#b8404f',
  skin: '#fbe3d6',
  patch: 0,
  shut: false,
});
export const NO_PICS = (): Record<PicKey, AssetImageRef | null> => ({
  closed: null,
  half: null,
  open: null,
  shut: null,
  shutOpen: null,
});
export const newFace = (name: string, sample: SampleId = 'calm', mouth = newMouth()): Face => ({
  id: uid(),
  name,
  sample,
  pics: NO_PICS(),
  mouth,
});
/** 這個表情有沒有放自己的圖 */
export const hasPicture = (f: Face): boolean => !!(f.pics.closed ?? f.pics.open);

export const initialDoc = (): TalkDoc => ({
  title: '',
  who: 5,
  faces: [
    { ...newFace('平常', 'calm'), id: 'calm' },
    { ...newFace('開心', 'happy'), id: 'happy' },
    { ...newFace('生氣', 'angry'), id: 'angry' },
    { ...newFace('嚇到', 'shock'), id: 'shock' },
  ],
  motion: {
    gain: 1,
    gate: 35,
    hold: 160,
    mouth: 'volume',
    half: true,
    talk: 'bounce',
    talkAmount: 45,
    idle: 'breathe',
    idleAmount: 50,
    loudAt: 88,
    loud: 'jump',
    blink: 14,
  },
  loudOn: true,
  loudFace: '',
  look: { dim: 15, glow: '#8fd3ff', glowSize: 24, mirror: false, scale: 86 },
  glowOn: false,
  stage: 'square',
  obs: { port: 4455, input: '' },
  back: '#00b140',
});

export function normalize(raw: unknown): TalkDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const m = asRecord(d.motion);
  const l = asRecord(d.look);
  const o = asRecord(d.obs);
  const seen = new Set<string>();
  const faces = asArray(d.faces)
    .slice(0, MAX_FACES)
    .map((v, i): Face => {
      const x = asRecord(v);
      let id = asText(x.id, '', 20) || uid();
      if (seen.has(id)) id = uid();
      seen.add(id);
      const p = asRecord(x.pics);
      const h = asRecord(x.mouth);
      const n = newMouth();
      return {
        id,
        name: asText(x.name, `表情 ${i + 1}`, 12),
        sample: asOneOf(x.sample, SAMPLES, 'calm'),
        pics: {
          closed: asImageRef(p.closed),
          half: asImageRef(p.half),
          open: asImageRef(p.open),
          shut: asImageRef(p.shut),
          shutOpen: asImageRef(p.shutOpen),
        },
        mouth: {
          on: asBool(h.on, false),
          kind: asOneOf(h.kind, MOUTH_IDS, n.kind),
          x: asNumber(h.x, n.x, 0, 100),
          y: asNumber(h.y, n.y, 0, 100),
          size: asNumber(h.size, n.size, 1, 60),
          turn: asNumber(h.turn, 0, -90, 90),
          line: asHex(h.line, n.line),
          inside: asHex(h.inside, n.inside),
          skin: asHex(h.skin, n.skin),
          patch: asNumber(h.patch, n.patch, 0, 300),
          shut: asBool(h.shut, false),
        },
      };
    });
  const list = faces.length ? faces : f.faces;
  const loudFace = asText(d.loudFace, '', 20);
  return {
    title: asText(d.title, '', 40),
    who: asInt(d.who, f.who, 0, 99),
    faces: list,
    motion: {
      gain: asNumber(m.gain, f.motion.gain, 0.25, 8),
      gate: asNumber(m.gate, f.motion.gate, 5, 95),
      hold: asNumber(m.hold, f.motion.hold, 0, 800),
      mouth: asOneOf(m.mouth, MOUTH_MODES, f.motion.mouth),
      half: true,
      talk: asOneOf(m.talk, TALKS, f.motion.talk),
      talkAmount: asNumber(m.talkAmount, f.motion.talkAmount, 0, 100),
      idle: asOneOf(m.idle, IDLES, f.motion.idle),
      idleAmount: asNumber(m.idleAmount, f.motion.idleAmount, 0, 100),
      loudAt: asNumber(m.loudAt, f.motion.loudAt, 10, 100),
      loud: asOneOf(m.loud, LOUDS, f.motion.loud),
      blink: asNumber(m.blink, f.motion.blink, 0, 60),
    },
    loudOn: asBool(d.loudOn, f.loudOn),
    loudFace: list.some((x) => x.id === loudFace) ? loudFace : '',
    look: {
      dim: asNumber(l.dim, f.look.dim, 0, 90),
      glow: asHex(l.glow, f.look.glow),
      glowSize: asNumber(l.glowSize, f.look.glowSize, 4, 80),
      mirror: asBool(l.mirror, false),
      scale: asNumber(l.scale, f.look.scale, 30, 100),
    },
    glowOn: asBool(d.glowOn, false),
    stage: asOneOf(d.stage, STAGES, f.stage),
    obs: {
      port: asInt(o.port, f.obs.port, 1, 65535),
      input: asText(o.input, '', 80),
    },
    back: asHex(d.back, f.back),
  };
}
export const tool = createDocTool<TalkDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

export const imageIds = (d: TalkDoc): string[] =>
  d.faces.flatMap((f) => PICS.flatMap((k) => f.pics[k]?.id ?? []));

/** 播放程式用的動作：沒開「大聲的反應」時永遠到不了；沒有半開的圖時不用半開 */
export const motionOf = (d: TalkDoc, half: boolean): TalkMotion => ({
  ...d.motion,
  half,
  loudAt: d.loudOn ? d.motion.loudAt : 101,
});
export const lookOf = (d: TalkDoc): TalkLook => ({ ...d.look, glow: d.glowOn ? d.look.glow : '' });
