/**
 * 跑團中、雜談的版面：鏡頭框、名字條、聊天區、盤面、話題條的位置（1920 × 1080 的整數座標）。
 * 畫面的 CSS 用絕對座標照這裡放，OBS 場景群組裡的聊天視窗、Discord 立繪也照這裡放，兩邊才對得上。
 */
import { type LiveSpec, RATIO_VALUE, STAGE_H, STAGE_W } from './spec';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Areas {
  /** 上方那一列（標籤、社群、時鐘）的位置；都沒有時 null */
  head: Box | null;
  topics: Box[];
  cams: Box[];
  /** 名字條的高度（在每個框的正下方） */
  plateH: number;
  /** 全部鏡頭框的外接範圍（不含名字條）；沒有鏡頭時 null */
  camsAll: Box | null;
  chat: Box | null;
  /** 聊天區裡面放聊天視窗的範圍（扣掉標題與邊） */
  chatInner: Box | null;
  /** 剩下給遊戲畫面（盤面）的範圍；大格的排法沒有 */
  board: Box | null;
}

export const SIDE_X = 40;
export const SIDE_Y = 32;
export const GAP = 20;
export const HEAD_H = 60;
export const TOPIC_H = 46;
export const CHAT_W = 440;
const CHAT_MIN_H = 320;
/** 一排的鏡頭框最高 */
const ROW_MAX_H = 236;

const whole = (b: Box): Box => {
  const x = Math.round(b.x);
  const y = Math.round(b.y);
  return { x, y, w: Math.round(b.x + b.w) - x, h: Math.round(b.y + b.h) - y };
};

/** 把 n 個框放進 area：欄數 cols、間隔 gap，框下面留 plate；回傳能放的最大寬 */
function widest(area: Box, n: number, cols: number, ratio: number, plate: number, gap: number) {
  const rows = Math.ceil(n / cols);
  const byW = (area.w - (cols - 1) * gap) / cols;
  const byH = ((area.h - (rows - 1) * gap) / rows - plate) * ratio;
  return Math.min(byW, byH);
}

/** 依寬度 w 排成格子：整組在 area 裡置中（最後一列也置中）；alignTop 時靠上 */
function placeGrid(
  area: Box,
  n: number,
  cols: number,
  w: number,
  ratio: number,
  plate: number,
  gap: number,
  alignTop = false,
): Box[] {
  const h = w / ratio;
  const rows = Math.ceil(n / cols);
  const total = rows * (h + plate) + (rows - 1) * gap;
  const top = area.y + (alignTop ? 0 : (area.h - total) / 2);
  return Array.from({ length: n }, (_, i) => {
    const r = Math.floor(i / cols);
    const inRow = r === rows - 1 ? n - r * cols : cols;
    const rowW = inRow * w + (inRow - 1) * gap;
    return whole({
      x: area.x + (area.w - rowW) / 2 + (i % cols) * (w + gap),
      y: top + r * (h + plate + gap),
      w,
      h,
    });
  });
}

export function boundsOf(boxes: readonly Box[]): Box | null {
  if (!boxes.length) return null;
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  return {
    x,
    y,
    w: Math.max(...boxes.map((b) => b.x + b.w)) - x,
    h: Math.max(...boxes.map((b) => b.y + b.h)) - y,
  };
}

export interface AreaInput {
  live: LiveSpec;
  /** 要顯示的話題條數（關掉時 0） */
  topics: number;
  /** 上方那一列有沒有東西 */
  head: boolean;
  /** 名字條的高度（沒有名字時 0） */
  plateH: number;
}

export function areasOf({ live, topics, head, plateH }: AreaInput): Areas {
  const n = live.cams;
  const ratio = RATIO_VALUE[live.ratio];
  let top = SIDE_Y;
  const headBox = head ? { x: SIDE_X, y: top, w: STAGE_W - SIDE_X * 2, h: HEAD_H } : null;
  if (head) top += HEAD_H + 16;
  const topicBoxes = Array.from({ length: topics }, (_, i) => ({
    x: SIDE_X,
    y: top + i * (TOPIC_H + 8),
    w: STAGE_W - SIDE_X * 2,
    h: TOPIC_H,
  }));
  if (topics) top += topics * (TOPIC_H + 8) + 8;
  const region: Box = {
    x: SIDE_X,
    y: top,
    w: STAGE_W - SIDE_X * 2,
    h: STAGE_H - SIDE_Y - top,
  };

  const hasSide = live.chat || (live.plan === 'side' && n > 0);
  const side: Box = {
    x: live.left ? region.x : region.x + region.w - CHAT_W,
    y: region.y,
    w: CHAT_W,
    h: region.h,
  };
  const main: Box = hasSide
    ? {
        x: live.left ? region.x + CHAT_W + GAP : region.x,
        y: region.y,
        w: region.w - CHAT_W - GAP,
        h: region.h,
      }
    : region;

  let cams: Box[] = [];
  let chat: Box | null = live.chat ? side : null;
  let board: Box | null = main;

  if (n > 0 && live.plan === 'side') {
    const room = { ...side, h: side.h - (live.chat ? CHAT_MIN_H + GAP : 0) };
    const gap = 14;
    let cols = 1;
    for (const c of [2, 3])
      if (
        c <= n &&
        widest(room, n, c, ratio, plateH, gap) > widest(room, n, cols, ratio, plateH, gap)
      )
        cols = c;
    const w = widest(room, n, cols, ratio, plateH, gap);
    cams = placeGrid(room, n, cols, w, ratio, plateH, gap, true);
    if (live.chat) {
      const last = cams[cams.length - 1];
      const y = last.y + last.h + plateH + GAP;
      chat = { ...side, y, h: side.y + side.h - y };
    }
  } else if (n > 0 && live.plan === 'grid') {
    let cols = 1;
    /* 列數變少、大小差不多時排成橫的（兩格左右並排）；列數一樣就用比較少的欄（六格排 3＋3，不排 4＋2） */
    for (let c = 2; c <= n; c++)
      if (
        Math.ceil(n / c) < Math.ceil(n / cols) &&
        widest(main, n, c, ratio, plateH, GAP) > widest(main, n, cols, ratio, plateH, GAP) * 0.9
      )
        cols = c;
    cams = placeGrid(main, n, cols, widest(main, n, cols, ratio, plateH, GAP), ratio, plateH, GAP);
    board = null;
  } else if (n > 0) {
    const w = Math.min((main.w - (n - 1) * GAP) / n, ROW_MAX_H * ratio);
    const h = w / ratio + plateH;
    const y = live.plan === 'top' ? main.y : main.y + main.h - h;
    cams = placeGrid({ ...main, y, h }, n, n, w, ratio, plateH, GAP);
    board = {
      ...main,
      y: live.plan === 'top' ? main.y + h + GAP : main.y,
      h: main.h - h - GAP,
    };
  }

  const chatBox = chat && whole(chat);
  return {
    head: headBox,
    topics: topicBoxes,
    cams,
    plateH,
    camsAll: boundsOf(cams),
    chat: chatBox,
    chatInner: chatBox && {
      x: chatBox.x + 12,
      y: chatBox.y + 52,
      w: chatBox.w - 24,
      h: chatBox.h - 64,
    },
    board: board && whole(board),
  };
}
