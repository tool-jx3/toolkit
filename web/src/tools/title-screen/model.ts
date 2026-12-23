import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { SCENES, type SceneKind, type SceneTime, TIMES } from '@/core/vector/scenery';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'title-screen';
export const [W, H] = [1280, 720];
export const KINDS = ['title', 'load', 'ending', 'over'] as const;
export type Kind = (typeof KINDS)[number];
export const LOOKS = ['novel', 'fantasy', 'retro', 'horror', 'future'] as const;
export type Look = (typeof LOOKS)[number];
export const LOOK_ACCENT: Record<Look, string> = {
  novel: '#f2c879',
  fantasy: '#e3b655',
  retro: '#ffd23f',
  horror: '#c5202a',
  future: '#4fd6e8',
};
export const AIRS = ['none', 'dust', 'snow', 'petals', 'embers'] as const;
export type Air = (typeof AIRS)[number];
/** 每種畫面自己的字 */
export interface ScreenText {
  head: string;
  sub: string;
  /** 選單，或讀檔的一格一格（「章節｜地點｜時間」） */
  list: string;
  foot: string;
}
export interface TitleDoc extends ScreenText {
  kind: Kind;
  look: Look;
  accent: string;
  /** 選到第幾個，從 1 開始；0 是都沒選 */
  pick: number;
  scene: SceneKind;
  time: SceneTime;
  image: AssetImageRef | null;
  /** 背景壓暗 */
  dim: number;
  air: Air;
  /** 從黑畫面淡入 */
  fade: boolean;
  /** 秒 */
  loop: number;
  seed: number;
}
export const PRESET: Record<
  Kind,
  ScreenText & Pick<TitleDoc, 'look' | 'scene' | 'time' | 'dim' | 'air' | 'pick' | 'fade'>
> = {
  title: {
    head: '渡鴉港的燈',
    sub: 'The Light of Ravenmoor',
    list: '開始遊戲\n繼續\n回想\n設定\n離開',
    foot: '© 2026 夜鳴工房　Ver. 1.04',
    look: 'novel',
    scene: 'sea',
    time: 'night',
    dim: 18,
    air: 'dust',
    pick: 1,
    fade: false,
  },
  load: {
    head: '讀取進度',
    sub: '',
    list: '第一章　來信｜渡鴉港旅館 210 號房｜10/09 21:14\n第三章　燈塔｜螺旋樓梯｜10/10 03:47\n第？章　■■■｜你還沒有到過這裡｜??/?? ??:??\n',
    foot: '選擇要讀取的進度',
    look: 'fantasy',
    scene: 'village',
    time: 'night',
    dim: 58,
    air: 'none',
    pick: 3,
    fade: false,
  },
  ending: {
    head: '第三個結局',
    sub: '沒有人記得的人',
    list: '燈塔的燈再也沒有亮過。\n鎮上的人都說，那裡從來沒有住過一對兄妹。',
    foot: '結局 3 / 7',
    look: 'novel',
    scene: 'mountain',
    time: 'dawn',
    dim: 40,
    air: 'petals',
    pick: 0,
    fade: false,
  },
  over: {
    head: 'GAME OVER',
    sub: '你打開了那扇門。',
    list: '從上一個進度開始\n回到標題',
    foot: '',
    look: 'horror',
    scene: 'forest',
    time: 'blood',
    dim: 55,
    air: 'embers',
    pick: 1,
    fade: false,
  },
};
export const applyPreset = (d: TitleDoc, kind: Kind): void => {
  Object.assign(d, PRESET[kind], { kind, accent: LOOK_ACCENT[PRESET[kind].look] });
};
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: TitleDoc) => [d.image?.id];
export const initialDoc = (): TitleDoc => ({
  kind: 'title',
  accent: LOOK_ACCENT.novel,
  image: null,
  loop: 6,
  seed: 1,
  ...PRESET.title,
});
export function normalize(raw: unknown): TitleDoc {
  const d = asRecord(raw);
  const kind = asOneOf(d.kind, KINDS, 'title');
  const f = PRESET[kind];
  const look = asOneOf(d.look, LOOKS, f.look);
  return {
    kind,
    look,
    head: asText(d.head, f.head, 30),
    sub: asText(d.sub, f.sub, 60),
    list: asText(d.list, f.list, 500),
    foot: asText(d.foot, f.foot, 60),
    accent: asHex(d.accent, LOOK_ACCENT[look]),
    pick: asInt(d.pick, f.pick, 0, 8),
    scene: asOneOf(d.scene, SCENES, f.scene),
    time: asOneOf(d.time, TIMES, f.time),
    image: asImageRef(d.image),
    dim: asInt(d.dim, f.dim, 0, 100),
    air: asOneOf(d.air, AIRS, f.air),
    fade: asBool(d.fade, f.fade),
    loop: asInt(d.loop, 6, 2, 12),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<TitleDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
