/**
 * CCFOLIA 每人一個房間（規格 F116、3.19；原作沒有這段，版面本站自己設計）。
 *
 * 兩位玩家不能看到對方的地圖，所以 A、B 各一個房間 ZIP（GM 在 CCFOLIA 開兩個房間各讀一個），內容只有那一位的資料：
 * - 盤面：左邊是那一位的地圖（1440 × 1656），右邊 720 px 是說明板（標題、地圖幾、FILE 代碼、怎麼用這個房間）；
 *   整張 2160 × 1656＝60 × 46 格（每格 36 px），前景「拉伸」（fill），盤面的比例和圖一樣，不會裁掉。
 *   PNG 超過 CCFOLIA 的 5 MB 時整張縮成 75%、50% 再試（格數不變）。
 * - 場景：「地圖」；那一位有 UV 訊息時多一個「UV 燈」（地圖換成 UV 版）。第一個場景套用到房間；
 *   背景用和前景同一張（room-zip 匯入時的做法，CCFOLIA 會模糊顯示）。
 * - 劇本文字（シナリオテキスト）：開場、怎麼玩、卡住的話 1、2（和玩家的 HTML 同樣的兩段）。不放答案、路線、結局、
 *   GM 備忘、對方的地圖與房間名、UV 訊息的文字。
 *
 * 欄位只用本站其他工具已經寫過的值（cross-section 的 room 與 scenes、scenario-text 與 room-zip 的 notes）；
 * 沒用 items（螢幕面板）、markers、characters。寫完用 `checkRoomZip` 自我檢查。在 CCFOLIA 實際讀入的結果等使用者核對（D49）。
 */
import {
  type CcfoliaNote,
  type CcfoliaRoomData,
  type CcfoliaScene,
  createNote,
  createRoom,
  createRoomData,
  createScene,
  newRoomEntityId,
} from '@/ccfolia/room';
import { buildRoomZip, checkRoomZip, packRoomImage, type RoomImageFile } from '@/ccfolia/roomZip';
import { CCFOLIA_IMAGE_MAX_BYTES } from '@/ccfolia/targets';
import { canvasToBlob, makeCanvas } from '@/core/image';
import type { PaperCache } from '@/core/paperAging';
import { type Doc, SHEET_H, SHEET_W, type Side, sideLetter } from './model';
import { playerHints } from './playerHtml';
import { roomGuide, sheetPlay } from './puzzle';
import { type Ctx, drawSheet, FACES, type MapBitmap } from './render';
import { S } from './strings';
import { sheetColors } from './themes';
import { hasUv } from './uv';
import { wrapText } from './wrap';

/** 說明板的寬（px） */
export const ROOM_PANEL_W = 720;
/** 盤面整張（px） */
export const ROOM_W = SHEET_W + ROOM_PANEL_W;
export const ROOM_H = SHEET_H;
/** 每格幾 px（scale 1 時） */
export const ROOM_CELL = 36;
/** CCFOLIA 的盤面（格） */
export const ROOM_FIELD = { width: ROOM_W / ROOM_CELL, height: ROOM_H / ROOM_CELL } as const;
/** PNG 太大時依序縮小 */
const ROOM_SCALES = [1, 0.75, 0.5] as const;

/* ---------- 房間資料（純函式） ---------- */

/** 劇本文字：開場、怎麼玩、卡住的話 1、2 */
export function roomNotes(d: Doc, side: Side): { name: string; text: string }[] {
  const play = sheetPlay(d, side);
  const era = d.eras[side] || S.sheet.empty;
  const intro = d.story.intro.trim() || S.room.noIntro(d.title || S.sheet.empty, era);
  const how = [
    play.role,
    '',
    ...play.cycle.map((c, k) => `${k + 1}. ${c}`),
    S.player.loop(play.loop),
    '',
    play.example,
    play.note,
  ].join('\n');
  const [h1, h2] = playerHints(d);
  return [
    { name: S.room.notes.intro, text: intro },
    { name: S.room.notes.how, text: how },
    { name: S.room.notes.hint(1), text: h1 },
    { name: S.room.notes.hint(2), text: h2 },
  ];
}

/** 場景（名稱與用的圖：地圖、UV 版） */
export function roomScenes(d: Doc, side: Side): { name: string; uv: boolean }[] {
  const list = [{ name: S.room.scenes.map, uv: false }];
  if (hasUv(d, side)) list.push({ name: S.room.scenes.uv, uv: true });
  return list;
}

/** `__data.json`（圖片已經算好檔名：map＝地圖、uv＝UV 版〔沒有 UV 訊息時 null〕） */
export function roomDataOf(
  d: Doc,
  side: Side,
  img: { map: string; uv: string | null },
): CcfoliaRoomData {
  const scenes: Record<string, CcfoliaScene> = {};
  const list = roomScenes(d, side).filter((s) => !s.uv || img.uv);
  const ids = list.map(() => newRoomEntityId());
  list.forEach((sc, i) => {
    const file = sc.uv && img.uv ? img.uv : img.map;
    scenes[ids[i]] = createScene({
      name: sc.name,
      order: i + 1,
      backgroundUrl: file,
      foregroundUrl: file,
      fieldObjectFit: 'fill',
      fieldWidth: ROOM_FIELD.width,
      fieldHeight: ROOM_FIELD.height,
      displayGrid: false,
      gridSize: 1,
    });
  });
  const notes: Record<string, CcfoliaNote> = {};
  roomNotes(d, side).forEach((n, i) => {
    notes[newRoomEntityId()] = createNote({ name: n.name, text: n.text, order: i + 1 });
  });
  const room = createRoom({
    backgroundUrl: img.map,
    foregroundUrl: img.map,
    fieldObjectFit: 'fill',
    fieldWidth: ROOM_FIELD.width,
    fieldHeight: ROOM_FIELD.height,
    sceneId: ids[0],
    backgroundColor: sheetColors(d, side).deep,
  });
  return createRoomData({ room, scenes, notes });
}

/* ---------- 盤面的圖（瀏覽器） ---------- */

/** 說明板（盤面右邊 720 px；座標是整張盤面） */
export function drawRoomPanel(ctx: Ctx, d: Doc, side: Side, code: string): void {
  const c = sheetColors(d, side);
  const x0 = SHEET_W;
  const pad = 56;
  const left = x0 + pad;
  const width = ROOM_PANEL_W - pad * 2;
  ctx.save();
  ctx.fillStyle = c.deep;
  ctx.fillRect(x0, 0, ROOM_PANEL_W, ROOM_H);
  ctx.fillStyle = c.panel;
  ctx.strokeStyle = c.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x0 + 28, 28, ROOM_PANEL_W - 56, ROOM_H - 56, 22);
  ctx.fill();
  ctx.stroke();
  ctx.textBaseline = 'top';
  /* 地圖幾的圓章與時代 */
  ctx.fillStyle = c.accent;
  ctx.beginPath();
  ctx.arc(left + 46, 120, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.bg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = FACES.serif(700, 60);
  ctx.fillText(sideLetter(side), left + 46, 124);
  ctx.textAlign = 'left';
  ctx.fillStyle = c.accent;
  ctx.font = FACES.sans(700, 30);
  ctx.fillText(S.room.board.side(sideLetter(side)), left + 116, 100, width - 116);
  ctx.fillStyle = c.ink;
  ctx.font = FACES.serif(600, 34);
  ctx.fillText(d.eras[side] || S.sheet.empty, left + 116, 142, width - 116);
  /* 標題（最多兩行） */
  ctx.textBaseline = 'top';
  ctx.font = FACES.serif(700, 44);
  let y = 200;
  for (const line of wrapText(ctx, d.title || S.sheet.empty, width).slice(0, 2)) {
    ctx.fillText(line, left, y, width);
    y += 60;
  }
  ctx.fillStyle = c.line;
  ctx.font = FACES.mono(600, 24);
  ctx.fillText(`${S.sheet.file}  ${code}`, left, y + 6, width);
  y += 60;
  ctx.strokeStyle = c.muted;
  ctx.beginPath();
  ctx.moveTo(left, y);
  ctx.lineTo(left + width, y);
  ctx.stroke();
  y += 34;
  /* 條列 */
  ctx.font = FACES.sans(500, 28);
  for (const item of roomGuide(d, side)) {
    const lines = wrapText(ctx, item, width - 34);
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.arc(left + 8, y + 19, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.ink;
    for (const line of lines) {
      ctx.fillText(line, left + 34, y, width - 34);
      y += 44;
    }
    y += 22;
  }
  ctx.fillStyle = c.line;
  ctx.font = FACES.sans(600, 22);
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(S.room.board.foot, left, ROOM_H - 64, width);
  ctx.restore();
}

/** 盤面的 PNG：地圖（或 UV 版）＋說明板；超過 5 MB 時縮小 */
export async function roomBoardPng(
  d: Doc,
  side: Side,
  image: MapBitmap | null,
  { uv, code, cache }: { uv: boolean; code: string; cache?: PaperCache },
): Promise<Blob> {
  let last: Blob | null = null;
  for (const k of ROOM_SCALES) {
    const canvas = makeCanvas(Math.round(ROOM_W * k), Math.round(ROOM_H * k));
    const ctx = canvas.getContext('2d') as Ctx;
    ctx.scale(k, k);
    drawSheet(ctx, d, side, image, { uv, code, cache });
    drawRoomPanel(ctx, d, side, code);
    last = await canvasToBlob(canvas, 'image/png');
    if (last.size <= CCFOLIA_IMAGE_MAX_BYTES) return last;
  }
  return last as Blob;
}

export class RoomCheckError extends Error {}

/** 一位玩家的房間 ZIP（寫完自我檢查；不過時丟 RoomCheckError） */
export async function buildPlayerRoom(
  d: Doc,
  side: Side,
  image: MapBitmap | null,
  code: string,
): Promise<Uint8Array> {
  const images: RoomImageFile[] = [];
  const cache: PaperCache = new Map();
  const add = async (blob: Blob): Promise<string> => {
    const f = await packRoomImage(new Uint8Array(await blob.arrayBuffer()), 'image/png');
    if (!images.some((x) => x.name === f.name)) images.push(f);
    return f.name;
  };
  const map = await add(await roomBoardPng(d, side, image, { uv: false, code, cache }));
  const uv = hasUv(d, side)
    ? await add(await roomBoardPng(d, side, image, { uv: true, code, cache }))
    : null;
  const built = buildRoomZip(roomDataOf(d, side, { map, uv }), images, { level: 0 });
  const check = await checkRoomZip(built.bytes);
  if (!check.ok || built.missing.length) throw new RoomCheckError(S.room.checkFailed);
  return built.bytes;
}
