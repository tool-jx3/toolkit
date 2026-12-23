/** 選單裡的縮圖：現在這個人物換上那一個零件、那一種表情的樣子 */
import { drawPicture, type Shape } from '@/core/vector';
import { group } from './brush';
import { HAIR_KEYS, makeLook, makeMood } from './character';
import { type Acting, figure, type Who } from './figure';
import type { Colors, Look, Mood, PartKey, PoseId, PropId } from './parts';
import { prop } from './props';

export const THUMB = 132;
/** 人物的座標：縮圖當成 640 px 的一張，臉的中心在 (x, y) */
const SIDE = 640;
export interface View {
  zoom: number;
  x?: number;
  y: number;
}
/** 看哪裡 */
export const VIEWS = {
  close: { zoom: 96, x: 326, y: 346 },
  head: { zoom: 78, x: 326, y: 350 },
  bust: { zoom: 66, y: 280 },
  full: { zoom: 52, y: 312 },
  mood: { zoom: 104, x: 326, y: 326 },
} as const satisfies Record<string, View>;
const VIEW: Record<PartKey, View> = {
  face: { zoom: 96, x: 326, y: 346 },
  ear: { zoom: 72, y: 340 },
  shape: { zoom: 116, x: 326, y: 296 },
  iris: { zoom: 116, x: 326, y: 296 },
  lash: { zoom: 116, x: 326, y: 296 },
  bangs: { zoom: 90, x: 326, y: 372 },
  side: { zoom: 78, y: 330 },
  backHair: { zoom: 60, y: 300 },
  top: { zoom: 76, y: 420 },
  shine: { zoom: 90, x: 326, y: 390 },
  hat: { zoom: 62, y: 410 },
  horn: { zoom: 64, y: 410 },
  gear: { zoom: 76, y: 400 },
  glasses: { zoom: 90, x: 326, y: 330 },
  clothes: { zoom: 84, y: 120 },
  neck: { zoom: 96, y: 110 },
  behind: { zoom: 58, y: 260 },
};
export interface ThumbBase extends Who {
  line: number;
}
export const drawShapes = (
  ctx: CanvasRenderingContext2D,
  items: readonly Shape[],
  { zoom, x = SIDE / 2, y }: View,
): void =>
  drawPicture(
    ctx,
    { width: SIDE, height: SIDE, items: [group(items, { x, y, scale: zoom / 100 })] },
    THUMB / SIDE,
  );
export const drawWho = (
  ctx: CanvasRenderingContext2D,
  a: ThumbBase,
  view: View,
  act: Partial<Acting> = {},
): void =>
  drawShapes(
    ctx,
    figure(
      a,
      { mood: makeMood(), pose: 'down', flip: false, turn: 0, eyeSize: 100, ...act },
      a.line,
    ),
    view,
  );

/**
 * 某一種零件的選單要用的資料，寫成字串：不管那一種零件自己選了什麼，
 * 這樣選了一個零件之後，沒受影響的選單不用整排重畫。背後的東西只在它自己的選單畫。
 */
export const thumbKey = (who: Who, line: number, k: PartKey): string => {
  const hair = (HAIR_KEYS as readonly string[]).includes(k);
  const head = ['horn', 'gear', 'top'].includes(k);
  return JSON.stringify({
    look: {
      ...who.look,
      behind: 'none',
      /* 選頭髮、頭飾時先把帽子拿掉，不然看不到 */
      ...(hair || head ? { hat: 'none' } : {}),
      ...(hair ? { gear: 'none', glasses: 'none', horn: 'none' } : {}),
      ...(k === 'shape' || k === 'iris' || k === 'lash'
        ? { glasses: 'none', bangs: who.look.bangs === 'oneeye' ? 'center' : who.look.bangs }
        : {}),
      [k]: undefined,
    },
    colors: who.colors,
    line,
  });
};
export const parseThumb = (key: string): ThumbBase => JSON.parse(key) as ThumbBase;

export const drawPart = (
  ctx: CanvasRenderingContext2D,
  a: ThumbBase,
  k: PartKey,
  value: string,
): void =>
  drawWho(ctx, { ...a, look: makeLook({ ...a.look, [k]: value } as Partial<Look>) }, VIEW[k], {
    mood: makeMood({ mouth: 'cat', brow: 'none' }),
  });
/** 表情的零件：眼睛、嘴巴、眉毛…（帽子、眼鏡先拿掉） */
export const drawMood = (ctx: CanvasRenderingContext2D, a: ThumbBase, mood: Mood): void =>
  drawWho(
    ctx,
    {
      ...a,
      look: {
        ...a.look,
        hat: 'none',
        glasses: 'none',
        gear: 'none',
        horn: 'none',
        top: 'none',
        bangs: ['oneeye', 'long'].includes(a.look.bangs) ? 'center' : a.look.bangs,
      },
    },
    VIEWS.mood,
    { mood },
  );
export const drawPose = (ctx: CanvasRenderingContext2D, a: ThumbBase, pose: PoseId): void =>
  drawWho(ctx, a, VIEWS.bust, { pose });
export const drawProp = (
  ctx: CanvasRenderingContext2D,
  a: { colors: Colors; line: number },
  kind: PropId,
  color: string,
): void =>
  drawPicture(
    ctx,
    {
      width: THUMB,
      height: THUMB,
      items: [group(prop({ c: a.colors, o: a.line }, kind, color), { x: THUMB / 2, y: THUMB / 2 })],
    },
    1,
  );
