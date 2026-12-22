/** 畫一塊招牌要的資料，和每一種招牌交出來的東西。 */
import type { Doc, Wear } from '../model';
import type { Letters } from '../text';
import type { FaceText } from './face';
import type { Box, Sheet, Work } from './kit';

export interface Job {
  doc: Doc;
  /** 每單位幾 px */
  k: number;
  text: FaceText;
  name: Letters;
  small: Letters;
  seed: number;
  /** 這種痕跡現在的程度（0～1；關掉時 0） */
  wear: (id: Wear) => number;
}

/**
 * 一組同進退的燈：亮著的燈全部一組，忽明忽暗的每一盞自己一組，不亮的不在裡面。
 * 燈的編號：店名的第幾個字（從 0 起），圖案接在最後一個字後面，其他（小字、外框）再接一號。
 */
export interface Circuit {
  id: number;
  has: (lamp: number) => boolean;
}

/** 某一組燈亮起來的樣子（白色、最亮時） */
export interface Lit {
  circuit: number;
  art: Sheet;
}

export interface Glow {
  /** 從裡面透光的面：哪一層、光照在哪裡（顏色＝光的顏色與強度），乘在那一層的顏色上 */
  through?: { part: number; lits: Lit[] };
  /** 亮著的時候蓋在哪一層上（霓虹管；底板上被霓虹照亮的漆字） */
  over?: { part: number; lits: Lit[] }[];
  /** 照到牆上、散在空氣裡的光（低解析度） */
  halos: Lit[];
}

/** 上照的燈：燈具，和它照在牆與招牌上的光 */
export interface Beam {
  lamp: Sheet;
  light: Sheet;
  /** 燈具落在牆與招牌上的影子（側掛的燈後面沒有牆，不畫） */
  cast: Sheet | null;
}

/** 招牌的一層（由後往前） */
export interface Part {
  /** 白天、燈沒亮時的樣子 */
  art: Sheet;
  /** 離牆多遠（單位；影子的大小與位移）。0＝沒有影子 */
  lift: number;
  /** 從旁邊看時這一層往外多遠（預設同 lift） */
  out?: number;
  /** 實心的厚度：從旁邊看得到側面 */
  thick?: number;
}

export interface Made {
  parts: Part[];
  light?: (circuits: readonly Circuit[]) => Work<Glow>;
}

export interface Piece {
  /** 招牌的範圍（單位，含支架） */
  bounds: Box;
  /** 光暈散多遠（單位） */
  reach: number;
  /** 最前面的一層離牆多遠：從旁邊看時往旁邊移，畫面要多留一點 */
  stand: number;
  make: () => Work<Made>;
  /** 上照的燈要照的範圍、燈具固定在哪個高度（不寫就是 bounds、招牌上面的牆） */
  aim?: { box: Box; base: number };
  /** 側掛：牆在旁邊，和招牌的正面垂直。x 是牆面的位置，toward 是招牌往哪邊伸，face 是招牌的正面 */
  side?: { x: number; toward: 'left' | 'right'; face: Box };
}
