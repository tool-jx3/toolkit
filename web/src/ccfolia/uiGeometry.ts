/**
 * CCFOLIA 房間畫面的介面會蓋住盤面的哪裡（2026-12-12，room-layout 新增；規格 room-layout 3.6）。
 *
 * **這些數字是原作（KIIN Room Atelier v1.0.0，依 CCFOLIA v1.37.6 製作）的估計值**：原作標「実測」，但自己的介面寫
 * 「目安」，前後也不一致（評估報告第 3 節）；本站沒有在 CCFOLIA 核對過。用到的介面一律標「估計」，不要拿來當事實輸出。
 * CCFOLIA 改版或核對出不同的數字時改這裡。
 *
 * 座標：盤面的 px（1 格＝24 px，原點在盤面中央、往右往下為正），縮放 100% 的畫面。
 * - 盤面原點在畫面上的位置：((畫面寬 − 聊天欄寬) ÷ 2, 畫面高 ÷ 2)。
 * - 介面的各部分在畫面上的位置見 `ccfoliaUiRects`。
 *
 * 純資料與計算，不依賴 DOM；介面上的名稱由工具自己寫。
 */
import { GRID_PX, type GridRect } from './board';

export type CcfoliaScreenId =
  | 'fhd'
  | 'fhd-wide-chat'
  | 'fhd-no-chat'
  | 'laptop'
  | 'small-laptop'
  | 'phone-portrait'
  | 'phone-landscape';

/** 畫面預設：寬高、頁首高、聊天欄寬（0＝沒有聊天欄）、是不是手機 */
export interface CcfoliaScreen {
  id: CcfoliaScreenId;
  width: number;
  height: number;
  header: number;
  chat: number;
  mobile: boolean;
}

/** 7 種畫面（原作的估計值） */
export const CCFOLIA_SCREENS: readonly CcfoliaScreen[] = [
  { id: 'fhd', width: 1920, height: 1080, header: 64, chat: 375, mobile: false },
  { id: 'fhd-wide-chat', width: 1920, height: 1080, header: 64, chat: 600, mobile: false },
  { id: 'fhd-no-chat', width: 1920, height: 1080, header: 64, chat: 0, mobile: false },
  { id: 'laptop', width: 1440, height: 900, header: 64, chat: 375, mobile: false },
  { id: 'small-laptop', width: 1366, height: 768, header: 64, chat: 375, mobile: false },
  { id: 'phone-portrait', width: 390, height: 844, header: 56, chat: 0, mobile: true },
  { id: 'phone-landscape', width: 844, height: 390, header: 64, chat: 375, mobile: true },
];

export const CCFOLIA_SCREEN_IDS: readonly CcfoliaScreenId[] = [
  'fhd',
  'fhd-wide-chat',
  'fhd-no-chat',
  'laptop',
  'small-laptop',
  'phone-portrait',
  'phone-landscape',
];

export function ccfoliaScreen(id: string | null | undefined): CcfoliaScreen {
  return CCFOLIA_SCREENS.find((s) => s.id === id) ?? CCFOLIA_SCREENS[0];
}

/** 介面的各部分（原作的估計值，px） */
export const CCFOLIA_UI_SIZES = {
  /** 左上角色清單：寬，1 人時高，每多 1 人加高；從 y＝charListTop 開始 */
  charListWidth: 280,
  charListBase: 74,
  charListStep: 46,
  charListTop: 64,
  /** 手機的角色清單：一個方塊（離左邊 8、離頁首 8） */
  charListMobile: 42,
  charListMobileInset: 8,
  /** BGM 列：寬高；離右邊＝聊天欄寬＋8、離上面＝頁首＋5 */
  bgmWidth: 276,
  bgmHeight: 31,
  bgmRight: 8,
  bgmTop: 5,
  /** 右下操作列：寬高；離右邊＝聊天欄寬＋16、離下面 16 */
  controlsWidth: 72,
  controlsHeight: 264,
  controlsRight: 16,
  controlsBottom: 16,
  /** 安全範圍的上緣：電腦是 charListTop＋charListBase（1 人的角色清單底），手機是頁首＋這個值 */
  safeTopMobileExtra: 50,
} as const;

/** 角色（棋子）的基準堆疊順序（原作的估計值）：堆疊順序比它大的面板畫在角色前面 */
export const CHARACTER_BASE_Z = 101;

/** 立繪假人：寬高比 1 : 2.4；名牌 128 × 20 px，上緣在棋子底邊往上 8 px、往下凸出 12 px（原作的估計值） */
export const STANDEE_DUMMY = {
  ratio: 2.4,
  minCells: 4,
  nameWidth: 128,
  nameHeight: 20,
  nameInside: 8,
  nameBelow: 12,
} as const;

export type CcfoliaUiPartKind =
  | 'header'
  | 'chat'
  | 'charList'
  | 'bgm'
  | 'controls'
  | 'phoneChatCover';

/** 盤面 px 的矩形 */
export interface PxRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CcfoliaUiPart extends PxRect {
  kind: CcfoliaUiPartKind;
}

export interface CcfoliaUiLayout {
  /** 盤面原點在畫面上的位置（px） */
  origin: { x: number; y: number };
  /** 整個畫面（盤面 px） */
  screen: PxRect;
  /** 盤面看得到的範圍（頁首下面、聊天欄左邊） */
  board: PxRect;
  /** 安全範圍：避開頁首、聊天欄、1 人的角色清單、右下操作列 */
  safe: PxRect;
  /** 介面的各部分（畫的順序） */
  parts: CcfoliaUiPart[];
}

export interface CcfoliaUiOptions {
  /** 角色清單的人數（1～4；預設 2） */
  players?: number;
  /** 手機直式剛進房間時整個畫面的聊天（要關掉才看得到盤面；只有手機直式） */
  phoneChatCover?: boolean;
}

/** 人數夾在 1～4 */
export const clampPlayers = (n: number): number =>
  Number.isFinite(n) ? Math.min(4, Math.max(1, Math.round(n))) : 2;

/** 左上角色清單的高（電腦）：74＋46 ×（人數 − 1） */
export const charListHeight = (players: number): number =>
  CCFOLIA_UI_SIZES.charListBase + CCFOLIA_UI_SIZES.charListStep * (clampPlayers(players) - 1);

/** 縮放 100% 時，畫面上的介面在盤面上的位置（盤面 px） */
export function ccfoliaUiRects(
  screen: CcfoliaScreen,
  opts: CcfoliaUiOptions = {},
): CcfoliaUiLayout {
  const U = CCFOLIA_UI_SIZES;
  const players = clampPlayers(opts.players ?? 2);
  const ox = (screen.width - screen.chat) / 2;
  const oy = screen.height / 2;
  const at = (x: number, y: number, width: number, height: number): PxRect => ({
    x: x - ox,
    y: y - oy,
    width,
    height,
  });
  const parts: CcfoliaUiPart[] = [];
  const add = (kind: CcfoliaUiPartKind, r: PxRect) => parts.push({ kind, ...r });
  add('header', at(0, 0, screen.width, screen.header));
  if (screen.chat > 0) add('chat', at(screen.width - screen.chat, 0, screen.chat, screen.height));
  if (screen.mobile) {
    add(
      'charList',
      at(
        U.charListMobileInset,
        screen.header + U.charListMobileInset,
        U.charListMobile,
        U.charListMobile,
      ),
    );
  } else {
    add('charList', at(0, U.charListTop, U.charListWidth, charListHeight(players)));
  }
  add(
    'bgm',
    at(
      screen.width - screen.chat - U.bgmRight - U.bgmWidth,
      screen.header + U.bgmTop,
      U.bgmWidth,
      U.bgmHeight,
    ),
  );
  add(
    'controls',
    at(
      screen.width - screen.chat - U.controlsRight - U.controlsWidth,
      screen.height - U.controlsBottom - U.controlsHeight,
      U.controlsWidth,
      U.controlsHeight,
    ),
  );
  if (screen.id === 'phone-portrait' && opts.phoneChatCover) {
    add('phoneChatCover', at(0, screen.header, screen.width, screen.height - screen.header));
  }
  const safeRight = screen.width - screen.chat - U.controlsWidth;
  const safeTop = screen.mobile
    ? screen.header + U.safeTopMobileExtra
    : U.charListTop + U.charListBase;
  return {
    origin: { x: ox, y: oy },
    screen: at(0, 0, screen.width, screen.height),
    board: at(
      0,
      screen.header,
      Math.max(0, screen.width - screen.chat),
      screen.height - screen.header,
    ),
    safe: at(0, safeTop, Math.max(0, safeRight), Math.max(0, screen.height - safeTop)),
    parts,
  };
}

/** 盤面 px 的矩形換成格（不取整） */
export function pxRectToCells(r: PxRect): GridRect {
  return {
    x: r.x / GRID_PX,
    y: r.y / GRID_PX,
    width: r.width / GRID_PX,
    height: r.height / GRID_PX,
  };
}

/** 安全範圍的格數讀數：左右上下的邊（格，兩位小數）與寬高（格，一位小數） */
export interface SafeAreaCells {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

/** 四捨五入到 digits 位小數，剛好 .5 時往絕對值大的方向（−8.125 → −8.13，和 toFixed 的顯示一致） */
const round = (v: number, digits: number) => {
  const k = 10 ** digits;
  return (Math.sign(v) * Math.round(Math.abs(v) * k)) / k || 0;
};

export function safeAreaCells(layout: CcfoliaUiLayout): SafeAreaCells {
  const c = pxRectToCells(layout.safe);
  return {
    left: round(c.x, 2),
    right: round(c.x + c.width, 2),
    top: round(c.y, 2),
    bottom: round(c.y + c.height, 2),
    width: round(c.width, 1),
    height: round(c.height, 1),
  };
}

/** 矩形 r（盤面 px）有沒有整個在 outer 裡面 */
export const pxRectInside = (r: PxRect, outer: PxRect): boolean =>
  r.x >= outer.x &&
  r.y >= outer.y &&
  r.x + r.width <= outer.x + outer.width &&
  r.y + r.height <= outer.y + outer.height;

/** 兩個矩形（盤面 px）有沒有重疊（只碰到邊不算） */
export const pxRectsOverlap = (a: PxRect, b: PxRect): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** 立繪假人（盤面 px）：放在立繪位（格）的底邊中央 */
export interface StandeeDummy {
  /** 棋子的格數（正方形） */
  cells: number;
  /** 棋子（正方形，底邊對齊立繪位的底邊） */
  token: PxRect;
  /** 立繪（寬＝棋子寬、高＝寬 × 2.4，從棋子底邊往上凸出） */
  portrait: PxRect;
  /** 名牌（128 × 20，水平置中，上緣在底邊往上 8 px） */
  name: PxRect;
}

/**
 * 立繪位（左上角＋寬高，格）上的立繪假人：棋子格數＝max(4, min(寬, floor(高 ÷ 2.4)))，
 * 底邊對齊、水平置中（原作的估計值）。
 */
export function standeeDummy(slot: GridRect): StandeeDummy {
  const S = STANDEE_DUMMY;
  const cells = Math.max(S.minCells, Math.min(slot.width, Math.floor(slot.height / S.ratio)));
  const size = cells * GRID_PX;
  const bottom = (slot.y + slot.height) * GRID_PX;
  const cx = (slot.x + slot.width / 2) * GRID_PX;
  const left = cx - size / 2;
  const tall = Math.round(size * S.ratio);
  return {
    cells,
    token: { x: left, y: bottom - size, width: size, height: size },
    portrait: { x: left, y: bottom - tall, width: size, height: tall },
    name: {
      x: cx - S.nameWidth / 2,
      y: bottom - S.nameInside,
      width: S.nameWidth,
      height: S.nameHeight,
    },
  };
}
