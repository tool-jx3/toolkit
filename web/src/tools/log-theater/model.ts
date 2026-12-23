import { type AssetImageRef, createAssetStore } from '@/core/assets';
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
import { SCENES, type SceneKind, type SceneTime, TIMES } from '@/core/vector/scenery';
import { asImageRef } from '@/ui/DocImage';
import { SIDES, type Side } from './script';

export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const BOXES = ['glass', 'paper', 'wa', 'candy', 'terminal', 'film', 'gothic'] as const;
export type BoxId = (typeof BOXES)[number];
export const RATIOS = ['16:9', '4:3', '1:1'] as const;
export type Ratio = (typeof RATIOS)[number];
export interface SoundRef {
  id: string;
  name: string;
}
export interface Pose {
  id: string;
  name: string;
  image: AssetImageRef | null;
}
export interface Cast {
  id: string;
  name: string;
  /** 對話框上的名字，空的用 name */
  label: string;
  color: string;
  narrator: boolean;
  hidden: boolean;
  side: Side;
  scale: number;
  dy: number;
  mirror: boolean;
  poses: Pose[];
  /** 範例小人；-1＝沒有 */
  sample: number;
}
export interface Back {
  id: string;
  name: string;
  image: AssetImageRef | null;
  scene: SceneKind;
  time: SceneTime;
}
export interface Music {
  id: string;
  name: string;
  sound: SoundRef | null;
}
export interface TheaterDoc {
  title: string;
  sub: string;
  script: string;
  cast: Cast[];
  backs: Back[];
  music: Music[];
  box: BoxId;
  accent: string;
  ratio: Ratio;
  crowd: number;
  page: number;
  speed: number;
  textSize: number;
  nameColor: boolean;
  dim: boolean;
  credit: string;
}
export const MAX = { script: 600_000, cast: 40, poses: 12, backs: 40, music: 12 };
export const newPose = (name = '平常'): Pose => ({ id: uid(), name, image: null });
const COLORS = [
  '#ff9db4',
  '#8fc4ff',
  '#ffd978',
  '#9fe0b4',
  '#c9b0ff',
  '#ffb98a',
  '#8fe0e0',
  '#f0a0dc',
];
export const colorAt = (i: number): string => COLORS[i % COLORS.length]!;
export const newCast = (name = '新的角色', i = 0): Cast => ({
  id: uid(),
  name,
  label: '',
  color: colorAt(i),
  narrator: false,
  hidden: false,
  side: 'auto',
  scale: 100,
  dy: 0,
  mirror: false,
  poses: [newPose()],
  sample: -1,
});
export const newBack = (n = 1): Back => ({
  id: uid(),
  name: `背景 ${n}`,
  image: null,
  scene: 'city',
  time: 'night',
});
export const newMusic = (n = 1): Music => ({ id: uid(), name: `音樂 ${n}`, sound: null });
const SCRIPT = `@章節 第一夜　閉館之後
@背景 海邊
燈塔的光每十二秒轉一圈。今晚，它在第七圈的時候停了。
@登場 茜 左
茜：……停了。你有看見嗎？
@登場 澪 右
澪：看見了。順便說，我也看見塔頂有人。
茜：這座島上只有我們兩個。
@效果 閃光
澪：現在是三個。
@章節 第二夜　廢墟
@背景 廢墟
@效果 黑幕
門是開著的。裡面很冷，像剛剛才有人離開。
澪：地上的水漬是新的。走在我後面。
茜：為什麼是你走前面？
澪：因為你會關門，而我只會開門。
@效果 震動
KP：遠方傳來石頭落下的聲音。請兩位做一次聆聽檢定。
茜：……它在數我們的腳步。
澪：那就不要讓它數完。
@退場 全部
（未完待續）`;
export const initialDoc = (): TheaterDoc => ({
  title: '第七圈的燈塔',
  sub: 'REPLAY THEATER',
  script: SCRIPT,
  cast: [
    { ...newCast('茜', 0), sample: 0, side: 'left' },
    { ...newCast('澪', 1), sample: 1, side: 'right' },
    { ...newCast('KP', 4), narrator: true },
  ],
  backs: [
    { ...newBack(), name: '海邊', scene: 'sea', time: 'night' },
    { ...newBack(), name: '廢墟', scene: 'ruins', time: 'storm' },
  ],
  music: [],
  box: 'glass',
  accent: '#e8c876',
  ratio: '16:9',
  crowd: 3,
  page: 80,
  speed: 40,
  textSize: 100,
  nameColor: true,
  dim: true,
  credit: '',
});
const asSound = (v: unknown): SoundRef | null => {
  const r = asRecord(v);
  return typeof r.id === 'string' && r.id
    ? { id: r.id.slice(0, 80), name: asText(r.name, '聲音', 200) }
    : null;
};
export function normalize(raw: unknown): TheaterDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const id = (v: unknown) => {
    let s = asText(v, '', 40);
    if (!s || seen.has(s)) s = uid();
    seen.add(s);
    return s;
  };
  const list = <T>(
    v: unknown,
    max: number,
    make: (r: Record<string, unknown>, i: number) => T,
  ): T[] | null =>
    Array.isArray(v)
      ? asArray(v)
          .slice(0, max)
          .map((x, i) => make(asRecord(x), i))
      : null;
  return {
    title: asText(d.title, f.title, 60),
    sub: asText(d.sub, f.sub, 60),
    script: asText(d.script, f.script, MAX.script),
    cast:
      list(d.cast, MAX.cast, (r, i): Cast => {
        const poses = list(
          r.poses,
          MAX.poses,
          (p, n): Pose => ({
            id: id(p.id),
            name: asText(p.name, `表情 ${n + 1}`, 20),
            image: asImageRef(p.image),
          }),
        );
        return {
          id: id(r.id),
          name: asText(r.name, '角色', 24),
          label: asText(r.label, '', 24),
          color: asHex(r.color, colorAt(i)),
          narrator: asBool(r.narrator, false),
          hidden: asBool(r.hidden, false),
          side: asOneOf(r.side, SIDES, 'auto'),
          scale: asInt(r.scale, 100, 30, 300),
          dy: asInt(r.dy, 0, -80, 80),
          mirror: asBool(r.mirror, false),
          poses: poses?.length ? poses : [newPose()],
          sample: asInt(r.sample, -1, -1, 3),
        };
      }) ?? f.cast,
    backs:
      list(
        d.backs,
        MAX.backs,
        (r, i): Back => ({
          id: id(r.id),
          name: asText(r.name, `背景 ${i + 1}`, 30),
          image: asImageRef(r.image),
          scene: asOneOf(r.scene, SCENES, 'city'),
          time: asOneOf(r.time, TIMES, 'night'),
        }),
      ) ?? f.backs,
    music:
      list(
        d.music,
        MAX.music,
        (r, i): Music => ({
          id: id(r.id),
          name: asText(r.name, `音樂 ${i + 1}`, 30),
          sound: asSound(r.sound),
        }),
      ) ?? [],
    box: asOneOf(d.box, BOXES, f.box),
    accent: asHex(d.accent, f.accent),
    ratio: asOneOf(d.ratio, RATIOS, f.ratio),
    crowd: asInt(d.crowd, f.crowd, 1, 5),
    page: asInt(d.page, f.page, 0, 400),
    speed: asInt(d.speed, f.speed, 0, 150),
    textSize: asInt(d.textSize, f.textSize, 60, 180),
    nameColor: asBool(d.nameColor, f.nameColor),
    dim: asBool(d.dim, f.dim),
    credit: asText(d.credit, '', 300),
  };
}
export const assets = createAssetStore('log-theater');
export const imageIds = (d: TheaterDoc) => [
  ...d.cast.flatMap((c) => c.poses.map((p) => p.image?.id)),
  ...d.backs.map((b) => b.image?.id),
];
export const assetIds = (d: TheaterDoc) => [...imageIds(d), ...d.music.map((m) => m.sound?.id)];
export const tool = createDocTool({ id: 'log-theater', initial: initialDoc, normalize });
