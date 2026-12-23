/** 選單裡的縮圖：現在這個角色換上那一個零件、那一種表情的樣子 */
import { drawPicture } from '@/core/vector';
import { cardPicture } from './art';
import {
  type Card,
  type Character,
  type FrameId,
  HAIR_KEYS,
  initialDoc,
  makeCard,
  makeLook,
  SIZE,
  type Style,
} from './model';
import type { Look, Mood, PartKey, PropId } from './parts';
import type { Template } from './presets';
import { prop } from './props';

export const THUMB = 132;
type Who = Pick<Character, 'look' | 'colors'>;
/** 縮圖一律透明底、沒有白邊，線粗照使用者的 */
const PLAIN: Style = initialDoc().style;
const styleOf = (line: number): Style => ({ ...PLAIN, line });

/** 哪一種零件要看哪裡 */
const VIEW: Record<PartKey, Template['at'] & { frame: FrameId }> = {
  face: { frame: 'close' },
  ear: { frame: 'head', zoom: 72, y: 340 },
  shape: { frame: 'close', zoom: 116, y: 296 },
  iris: { frame: 'close', zoom: 116, y: 296 },
  lash: { frame: 'close', zoom: 116, y: 296 },
  bangs: { frame: 'close', zoom: 90, y: 372 },
  side: { frame: 'head', zoom: 78, y: 330 },
  backHair: { frame: 'bust', zoom: 60, y: 300 },
  top: { frame: 'head', zoom: 76, y: 420 },
  shine: { frame: 'close', zoom: 90, y: 390 },
  hat: { frame: 'bust', zoom: 62, y: 410 },
  horn: { frame: 'bust', zoom: 64, y: 410 },
  gear: { frame: 'head', zoom: 76, y: 400 },
  glasses: { frame: 'close', zoom: 90, y: 330 },
  clothes: { frame: 'bust', zoom: 84, y: 120 },
  neck: { frame: 'bust', zoom: 96, y: 110 },
  behind: { frame: 'full', zoom: 58, y: 260 },
};
/**
 * 某一種零件的選單要用的資料，寫成字串：不管那一種零件自己選了什麼，
 * 這樣選了一個零件之後，沒受影響的選單不用整排重畫。背後的東西只在它自己的選單畫。
 */
export const thumbKey = (d: Character & { style: Style }, k: PartKey): string => {
  const hair = (HAIR_KEYS as readonly string[]).includes(k);
  const head = ['horn', 'gear', 'top'].includes(k);
  return JSON.stringify({
    look: {
      ...d.look,
      behind: 'none',
      /* 選頭髮、頭飾時先把帽子拿掉，不然看不到 */
      ...(hair || head ? { hat: 'none' } : {}),
      ...(hair ? { gear: 'none', glasses: 'none', horn: 'none' } : {}),
      ...(k === 'shape' || k === 'iris' || k === 'lash'
        ? { glasses: 'none', bangs: d.look.bangs === 'oneeye' ? 'center' : d.look.bangs }
        : {}),
      [k]: undefined,
    },
    colors: d.colors,
    line: d.style.line,
  });
};
export interface ThumbBase extends Who {
  line: number;
}
export const parseThumb = (key: string): ThumbBase => JSON.parse(key) as ThumbBase;
const draw = (ctx: CanvasRenderingContext2D, who: Who, card: Card, line: number): void =>
  drawPicture(ctx, cardPicture(who, card, styleOf(line)), THUMB / SIZE);

export function drawPart(
  ctx: CanvasRenderingContext2D,
  a: ThumbBase,
  k: PartKey,
  value: string,
): void {
  const { frame, ...at } = VIEW[k];
  const look = makeLook({ ...a.look, [k]: value } as Partial<Look>);
  draw(
    ctx,
    { look, colors: a.colors },
    makeCard({ name: '', mood: { mouth: 'cat', brow: 'none' }, frame, at }, 't'),
    a.line,
  );
}
/** 表情的零件：眼睛、嘴巴、眉毛…（帽子拿掉、眼鏡拿掉） */
export function drawMood(ctx: CanvasRenderingContext2D, a: ThumbBase, mood: Mood): void {
  const look = {
    ...a.look,
    hat: 'none',
    glasses: 'none',
    gear: 'none',
    horn: 'none',
    top: 'none',
    bangs: ['oneeye', 'long'].includes(a.look.bangs) ? 'center' : a.look.bangs,
  } as Look;
  draw(
    ctx,
    { look, colors: a.colors },
    makeCard({ name: '', mood, frame: 'close', at: { zoom: 104, y: 326 } }, 't'),
    a.line,
  );
}
export const drawCard = (ctx: CanvasRenderingContext2D, who: Who, card: Card, style: Style): void =>
  drawPicture(ctx, cardPicture(who, card, style), THUMB / SIZE);
export const drawTemplate = (ctx: CanvasRenderingContext2D, a: ThumbBase, t: Template): void =>
  draw(ctx, a, makeCard(t, 't'), a.line);
export const drawProp = (
  ctx: CanvasRenderingContext2D,
  a: Pick<ThumbBase, 'colors' | 'line'>,
  kind: PropId,
  color: string,
): void =>
  drawPicture(
    ctx,
    {
      width: THUMB,
      height: THUMB,
      items: [
        {
          type: 'group',
          x: THUMB / 2,
          y: THUMB / 2,
          items: prop({ c: a.colors, o: a.line }, kind, color),
        },
      ],
    },
    1,
  );
