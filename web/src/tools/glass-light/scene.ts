/** 引擎吃的資料：全部是數字，長度是公分。由 build.ts 從設定換算出來。 */
export type V3 = [number, number, number];
export type V4 = [number, number, number, number];
export type P2 = [number, number];

export interface Prop {
  pos: V3;
  rot: V4;
  /** 外框（自己的座標）：半寬、半高、半深，與中心的高度 */
  half: V3;
  middle: number;
  /** 剖面的範圍：最寬、最低、最高 */
  dom: V3;
  /** 外形、上面敞開的外形、瓶塞 */
  paths: [P2[], P2[], P2[]];
  /** 高度 → 橫切面有多方（或多厚） */
  depths: P2[];
  /** 給著色器的 27 組數字，順序見 shaders.ts 的 load() */
  rows: number[][];
}
export interface Item {
  pos: V3;
  rot: V4;
  size: number;
  kind: number;
  color: V3;
  color2: V3;
}
export interface Panel {
  /** 方位、高度、半寬、半高（度）；方位 0 是正後方 */
  az: number;
  alt: number;
  w: number;
  h: number;
  color: V3;
  soft: number;
  /** 窗格 */
  cols: number;
  rows: number;
  turn: number;
  round?: boolean;
}
export interface Scene {
  props: Prop[];
  items: Item[];
  studio: {
    panels: Panel[];
    artPower: number;
    power: number;
    /** 背景模糊的程度 */
    blur: number;
    /** 自己的照片：佔多寬、多高、放在哪裡（整圈的比例）；寬是 0 就鋪滿一圈 */
    photo: V4;
  };
  sun: {
    az: number;
    alt: number;
    /** 光源離多遠、多大（度） */
    dist: number;
    size: number;
    color: V3;
    goboSize: number;
  };
  table: {
    on: boolean;
    kind: number;
    a: V3;
    b: V3;
    size: number;
    gloss: number;
    rough: number;
    bump: number;
    edge: number;
  };
  wall: { on: boolean; z: number; color: V3 };
  lens: {
    exposure: number;
    bloom: number;
    vignette: number;
    saturation: number;
    contrast: number;
  };
  bounces: number;
  /** 會動的東西走到一圈的哪裡（0～1） */
  clock: number;
  moving: boolean;
}
export interface Cam {
  yaw: number;
  pitch: number;
  dist: number;
  target: V3;
  /** 短邊看得到幾度 */
  fov: number;
  /** 光圈（公分）與對焦距離（0 是中心） */
  lens: number;
  focus: number;
}
