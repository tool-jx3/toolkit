/**
 * 村鎮建築的資料表：每種建築的權重、大小、屋頂、隔間（房間的比例與用途）、每種房間的擺設、屋外的擺設、二樓的形式。
 * 由 furnish.ts 的配置器照表執行。規則與數字參考 eugea-map-maker 的建築產生器（MIT）；
 * 區域座標：x 沿著臨街的那一面（0…寬）、y 從街道往裡（0…深）；「慣用側」是每棟建築決定一次的左或右
 * （壁爐、鍛爐、畜欄在那一側，見 handedness）。
 */
import type { Dice } from './dice';
import type { BuildingKind, FloorId, PropKind, RoofKind } from './types';

/* ---------- 共用的型別 ---------- */

export type Facing = 'street' | 'back' | 'right' | 'left';
/** 房間的牆：前（臨街那一側）、後、左、右、慣用側、另一側 */
export type WallSide = 'front' | 'rear' | 'left' | 'right' | 'hand' | 'offhand';

/** 區域座標的範圍（格；右、下界不含） */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** 擺設時看得到的情況 */
export interface Scene {
  /** 建築的寬（沿街）、深 */
  w: number;
  d: number;
  /** 正在佈置的房間 */
  room: Box;
  /** 慣用側 */
  hand: 'left' | 'right';
  /** 大門的位置（x） */
  door: number;
  /** 有二樓 */
  upper: boolean;
  /** 室內擺設的密度（最少 0.2） */
  density: number;
  dice: Dice;
}

type Num = number | ((s: Scene) => number);
type Size = readonly [number, number] | ((s: Scene) => readonly [number, number]);

/** 一項擺設的規則 */
export type Fixture =
  /** 背靠一面牆：at 是沿牆的位置（0…1、或 [下限, 上限] 隨機）；沒給 at 時在 on 的幾面牆上依序找放得下的地方 */
  | {
      put: 'wall';
      item: PropKind | readonly PropKind[];
      on: readonly WallSide[];
      at?: number | readonly [number, number];
      size?: Size;
      odds?: number;
      when?: (s: Scene) => boolean;
      /** 放不下時改用這一項 */
      orElse?: Fixture;
    }
  /** 指定的中心點（區域座標）與方向 */
  | {
      put: 'spot';
      item: PropKind;
      x: Num;
      y: Num;
      face: Facing;
      size?: Size;
      odds?: number;
      when?: (s: Scene) => boolean;
    }
  /** 角落的雜物：數量 × 密度 */
  | { put: 'heap'; count: number; items?: readonly PropKind[] }
  /** 一組桌椅，放在離 (x, y) 最近、放得下的地方 */
  | { put: 'dining'; x: Num; y: Num; long: (s: Scene) => boolean; benches: number }
  /** 配置器裡寫好的固定配置 */
  | {
      put: 'pattern';
      name:
        | 'bar'
        | 'tables'
        | 'front-stairs'
        | 'corner-stairs'
        | 'aisle'
        | 'benches'
        | 'stalls'
        | 'goods';
      when?: (s: Scene) => boolean;
    }
  /** 臥室（床、衣櫃、寶箱、地毯） */
  | { put: 'bedroom'; double: boolean | ((s: Scene) => boolean) };

/* ---------- 房間的用途與擺設 ---------- */

export type RoomUse =
  | 'parlour'
  | 'bedroom'
  | 'pantry'
  | 'taproom'
  | 'kitchen'
  | 'cellar'
  | 'smithy-floor'
  | 'quarters'
  | 'shopfront'
  | 'stockroom'
  | 'nave'
  | 'byre'
  | 'depot';

const half = (s: Scene) => s.w / 2;
const roomDepth = (s: Scene) => s.room.y1 - s.room.y0;
const onLeft = (s: Scene) => s.hand === 'left';

export const ROOM_KITS: Readonly<Record<RoomUse, readonly Fixture[]>> = {
  /* 民宅的起居室 */
  parlour: [
    { put: 'wall', item: 'hearth', on: ['hand'], at: 0.5, size: [2, 0.9] },
    { put: 'pattern', name: 'corner-stairs', when: (s) => s.upper },
    {
      put: 'dining',
      x: (s) => half(s) + (onLeft(s) ? 0.4 : -0.4),
      y: (s) => s.room.y0 + Math.max(1.6, roomDepth(s) / 2),
      long: (s) => s.w >= 7,
      benches: 0.5,
    },
    { put: 'wall', item: 'shelf', on: ['rear', 'offhand'], size: [1.6, 0.45] },
    { put: 'wall', item: ['worktable', 'cauldron'], on: ['front', 'rear'] },
    { put: 'heap', count: 2 },
  ],
  bedroom: [{ put: 'bedroom', double: false }],
  pantry: [
    { put: 'wall', item: 'shelf', on: ['rear', 'right'], size: [1.6, 0.45] },
    { put: 'heap', count: 4, items: ['barrel', 'sacks', 'crate', 'sacks'] },
  ],
  /* 酒館的大廳 */
  taproom: [
    { put: 'pattern', name: 'bar' },
    { put: 'pattern', name: 'front-stairs', when: (s) => s.upper },
    { put: 'wall', item: 'hearth', on: ['hand'], at: 0.35, size: [2, 0.9] },
    { put: 'pattern', name: 'tables' },
    {
      put: 'spot',
      item: 'rug',
      x: half,
      y: (s) => roomDepth(s) / 2,
      face: 'street',
      size: (s) => [Math.min(3, s.w / 3), 2],
      odds: 0.7,
    },
    { put: 'wall', item: 'candles', on: ['left', 'right'], size: [0.45, 0.45] },
  ],
  kitchen: [
    { put: 'wall', item: 'oven', on: ['rear'], at: 0, size: [1.4, 1.4] },
    { put: 'wall', item: 'worktable', on: ['rear'], at: 0.85, size: [1.8, 0.85] },
    { put: 'wall', item: 'cauldron', on: ['left', 'rear'], size: [0.9, 0.9] },
    { put: 'wall', item: 'shelf', on: ['left', 'front'], size: [1.6, 0.45] },
    { put: 'heap', count: 2, items: ['barrel', 'sacks'] },
  ],
  cellar: [
    { put: 'wall', item: 'keg', on: ['rear', 'right'], size: [1.2, 0.75] },
    { put: 'heap', count: 5, items: ['barrel', 'barrel', 'crate', 'sacks'] },
  ],
  /* 鐵匠鋪的工坊 */
  'smithy-floor': [
    {
      put: 'wall',
      item: 'forge',
      on: ['hand'],
      at: 0.7,
      size: [1.5, 1.5],
      orElse: { put: 'wall', item: 'forge', on: ['rear'], at: 0.2, size: [1.5, 1.5] },
    },
    {
      put: 'spot',
      item: 'anvil',
      x: (s) => half(s) + (onLeft(s) ? -0.6 : 0.6),
      y: (s) => Math.max(1.8, roomDepth(s) / 2),
      face: 'street',
      size: [1, 0.7],
    },
    {
      put: 'spot',
      item: 'barrel',
      x: (s) => half(s) + (onLeft(s) ? -1.8 : 1.8),
      y: (s) => Math.max(1.8, roomDepth(s) / 2) + 0.6,
      face: 'street',
      size: [0.8, 0.8],
    },
    { put: 'wall', item: 'rack', on: ['rear', 'offhand'], size: [1.6, 0.5] },
    { put: 'wall', item: 'worktable', on: ['rear', 'offhand'], size: [1.8, 0.85] },
    { put: 'heap', count: 2, items: ['sacks', 'crate', 'barrel'] },
  ],
  /* 鐵匠的住處 */
  quarters: [
    {
      put: 'wall',
      item: 'bed',
      on: ['rear'],
      at: 0.1,
      size: [1, 2],
      when: onLeft,
      orElse: { put: 'wall', item: 'bed', on: ['left', 'right'], size: [1, 2] },
    },
    {
      put: 'wall',
      item: 'bed',
      on: ['rear'],
      at: 0.9,
      size: [1, 2],
      when: (s) => !onLeft(s),
      orElse: { put: 'wall', item: 'bed', on: ['left', 'right'], size: [1, 2] },
    },
    { put: 'wall', item: 'chest', on: ['rear', 'left', 'right'], size: [0.9, 0.9] },
    { put: 'wall', item: 'table', on: ['rear'], size: [1.6, 0.8] },
  ],
  /* 商店的店面 */
  shopfront: [
    {
      put: 'spot',
      item: 'bar',
      x: (s) => half(s) + (s.door < half(s) ? 0.7 : -0.7),
      y: (s) => roomDepth(s) - 1.6,
      face: 'street',
      size: (s) => [Math.max(2, s.w - 3), 0.75],
    },
    {
      put: 'wall',
      item: 'shelf',
      on: ['rear'],
      at: 0.5,
      size: (s) => [Math.min(3, s.w - 1), 0.45],
    },
    { put: 'wall', item: 'shelf', on: ['left'], at: 0.25, size: [1.6, 0.45] },
    { put: 'wall', item: 'shelf', on: ['right'], at: 0.25, size: [1.6, 0.45] },
    {
      put: 'wall',
      item: ['crate', 'sacks', 'barrel'],
      on: ['front'],
      at: 0.2,
      size: [0.9, 0.9],
      odds: 0.7,
    },
    {
      put: 'wall',
      item: ['crate', 'sacks', 'barrel'],
      on: ['front'],
      at: 0.8,
      size: [0.9, 0.9],
      odds: 0.7,
    },
    { put: 'pattern', name: 'corner-stairs', when: (s) => s.upper },
  ],
  stockroom: [
    { put: 'wall', item: 'shelf', on: ['rear', 'left', 'right'], size: [1.6, 0.45] },
    { put: 'heap', count: 6, items: ['crate', 'crate', 'sacks', 'barrel'] },
  ],
  /* 禮拜堂 */
  nave: [
    { put: 'pattern', name: 'aisle' },
    { put: 'spot', item: 'altar', x: half, y: (s) => s.d - 1.3, face: 'street', size: [2, 1] },
    {
      put: 'spot',
      item: 'candles',
      x: (s) => half(s) - 1.5,
      y: (s) => s.d - 1.3,
      face: 'street',
      size: [0.5, 0.5],
    },
    {
      put: 'spot',
      item: 'candles',
      x: (s) => half(s) + 1.5,
      y: (s) => s.d - 1.3,
      face: 'street',
      size: [0.5, 0.5],
    },
    {
      put: 'spot',
      item: 'statue',
      x: () => 0.7,
      y: (s) => s.d - 0.7,
      face: 'street',
      size: [1, 1],
      when: (s) => s.w >= 7,
    },
    {
      put: 'spot',
      item: 'statue',
      x: (s) => s.w - 0.7,
      y: (s) => s.d - 0.7,
      face: 'street',
      size: [1, 1],
      when: (s) => s.w >= 7,
    },
    {
      put: 'spot',
      item: 'lectern',
      x: (s) => half(s) + 1.6,
      y: (s) => s.d - 2.7,
      face: 'left',
      size: [0.7, 0.7],
    },
    { put: 'pattern', name: 'benches' },
  ],
  /* 穀倉 */
  byre: [
    { put: 'pattern', name: 'stalls' },
    { put: 'wall', item: 'trough', on: ['hand', 'rear'], size: [1.8, 0.55] },
    { put: 'wall', item: 'hay', on: ['rear', 'offhand'], size: [1, 1] },
    { put: 'wall', item: 'hay', on: ['rear', 'offhand'], size: [1, 1] },
    { put: 'wall', item: 'hay', on: ['rear', 'offhand'], size: [1, 1] },
    { put: 'wall', item: 'hay', on: ['rear', 'offhand'], size: [1, 1] },
    { put: 'spot', item: 'cart', x: half, y: (s) => s.d / 2, face: 'street', size: [1.6, 2.4] },
    { put: 'wall', item: 'ladder', on: ['rear'], size: [0.6, 1] },
    { put: 'heap', count: 3, items: ['sacks', 'barrel'] },
  ],
  /* 倉庫 */
  depot: [
    { put: 'pattern', name: 'goods' },
    { put: 'wall', item: 'shelf', on: ['left', 'right'], size: [1.8, 0.45] },
  ],
};

/* ---------- 隔間 ---------- */

/** 切在哪裡：沿切的方向的長度 len → 第一塊的大小 */
export type CutAt = (len: number) => number;
/** 隔間牆上的門（沿牆的格子，絕對的區域座標）；null＝不開門 */
export type DoorAt = (s: Scene, from: number, to: number) => number | null;

export type Zone =
  | {
      /** 用途（可以依情況決定） */
      use: RoomUse | ((s: Scene) => RoomUse);
      floor?: FloorId;
      /** 臥室：雙人床 */
      double?: boolean | ((s: Scene) => boolean);
    }
  | {
      /** depth＝前後切（隔間牆橫的）、width＝左右切（隔間牆直的） */
      cut: 'depth' | 'width';
      at: CutAt;
      first: Zone;
      second: Zone;
      door: DoorAt;
      /** 不成立時整塊照 otherwise */
      when?: (s: Scene) => boolean;
      otherwise?: Zone;
    };

const ratioUp =
  (k: number): CutAt =>
  (len) =>
    Math.ceil(len * k);
const fromBack =
  (rule: (len: number) => number): CutAt =>
  (len) =>
    len - rule(len);
/** 隨機的一格：from＋lo … to－gap */
const randomDoor =
  (lo: number, gap: number): DoorAt =>
  (s, from, to) =>
    s.dice.roll(from + lo, to - gap);

/* ---------- 每種建築 ---------- */

export interface Blueprint {
  /** 村莊、城鎮的權重（0＝不出現） */
  weight: { village: number; town: number };
  /** 村莊、城鎮各自最多幾間（不限＝Infinity） */
  cap: { village: number; town: number };
  /** 大小：[寬的下限, 上限]、[深的下限, 上限]；town＝城鎮另外加的 */
  size: (town: boolean, dice: Dice) => [number, number];
  /** 整棟的地板（擺設密度 0 時只鋪這個） */
  floor: FloorId;
  /** 慣用側怎麼決定：隨機、吧台的另一側、離大門遠的一側 */
  handedness: 'coin' | 'bar' | 'far-from-door';
  /** 大門在臨街那一面的中央 */
  centeredDoor?: boolean;
  /** 大門旁再開一扇（工坊、穀倉、倉庫） */
  doubleDoor?: boolean;
  /** 不開後門 */
  noRearDoor?: boolean;
  /** 大門前留的走道：寬（從門的左邊 0.1 格起）、深 */
  lane: { width: number; depth: (d: number) => number };
  rooms: Zone;
  /** 二樓的形式 */
  upstairs: 'inn' | 'home';
  /** 會不會有二樓：always＝一定、share＝依「有二樓的建築」的比例、never */
  floors: 'always' | 'share' | 'never';
  roof: (town: boolean, dice: Dice) => RoofKind;
}

const sized =
  (w: readonly [number, number], d: readonly [number, number], townW = w, townD = d) =>
  (town: boolean, dice: Dice): [number, number] => {
    const [ws, ds] = town ? [townW, townD] : [w, d];
    return [dice.roll(ws[0], ws[1]), dice.roll(ds[0], ds[1])];
  };

const ordinary = sized([5, 8], [5, 7], [6, 9], [5, 8]);
const large = sized([5, 10], [5, 9], [6, 11], [5, 10]);

export const BLUEPRINTS: Readonly<Record<BuildingKind, Blueprint>> = {
  house: {
    weight: { village: 6, town: 4 },
    cap: { village: Number.POSITIVE_INFINITY, town: Number.POSITIVE_INFINITY },
    size: ordinary,
    floor: 'wood',
    handedness: 'coin',
    lane: { width: 1.2, depth: () => 1.3 },
    rooms: {
      cut: 'depth',
      at: ratioUp(0.55),
      when: (s) => s.d >= 6,
      first: { use: 'parlour' },
      otherwise: { use: 'parlour' },
      /* 寬 8 格以上：後面再隔成臥室與儲藏室（門在左半邊） */
      second: {
        cut: 'width',
        at: (len) => Math.floor(len / 2),
        when: (s) => s.w >= 8,
        first: { use: 'bedroom', double: (s) => s.dice.odds(0.5) },
        second: { use: 'pantry' },
        door: (s, from, to) => s.dice.roll(from, to - 1),
        otherwise: { use: 'bedroom', double: (s) => s.w >= 6 },
      },
      door: (s, from, to) =>
        s.w >= 8 ? s.dice.roll(from + 1, Math.floor(s.w / 2) - 2) : s.dice.roll(from + 1, to - 2),
    },
    upstairs: 'home',
    floors: 'share',
    roof: (town, dice) =>
      town
        ? dice.choose<RoofKind>(['tiles', 'tiles', 'slate'])
        : dice.choose<RoofKind>(['thatch', 'thatch', 'shingle']),
  },
  tavern: {
    weight: { village: 1, town: 1.5 },
    cap: { village: 1, town: 2 },
    size: (_town, dice) => [dice.roll(10, 13), dice.roll(8, 10)],
    floor: 'wood',
    handedness: 'bar',
    lane: { width: 1.2, depth: () => 1.6 },
    rooms: {
      cut: 'depth',
      at: fromBack((len) => Math.min(3, Math.max(2, Math.floor(len * 0.33)))),
      first: { use: 'taproom', floor: 'wood' },
      second: {
        cut: 'width',
        at: ratioUp(0.55),
        first: { use: 'kitchen', floor: 'tiles' },
        second: { use: 'cellar', floor: 'wood' },
        door: (_s, from, to) => from + Math.floor((to - from) / 2),
      },
      /* 大廳與後面之間的門：在廚房那一段的中間 */
      door: (s) => {
        const kitchen = Math.ceil(s.w * 0.55);
        return Math.max(1, Math.min(kitchen - 2, Math.floor(kitchen / 2)));
      },
    },
    upstairs: 'inn',
    floors: 'always',
    roof: (town, dice) => (town ? 'tiles' : dice.choose<RoofKind>(['tiles', 'shingle'])),
  },
  smithy: {
    weight: { village: 1, town: 1 },
    cap: { village: 1, town: 2 },
    size: ordinary,
    floor: 'stone',
    handedness: 'coin',
    doubleDoor: true,
    lane: { width: 2.2, depth: () => 1.4 },
    rooms: {
      cut: 'depth',
      at: fromBack(() => 2),
      when: (s) => s.d >= 6,
      first: { use: 'smithy-floor', floor: 'stone' },
      second: { use: 'quarters', floor: 'wood' },
      door: (s) => (s.hand === 'left' ? s.w - 2 : 1),
      otherwise: { use: 'smithy-floor', floor: 'stone' },
    },
    upstairs: 'home',
    floors: 'never',
    roof: () => 'slate',
  },
  shop: {
    weight: { village: 1, town: 3 },
    cap: { village: Number.POSITIVE_INFINITY, town: Number.POSITIVE_INFINITY },
    size: ordinary,
    floor: 'wood',
    handedness: 'coin',
    lane: { width: 1.2, depth: () => 1.4 },
    rooms: {
      cut: 'depth',
      at: ratioUp(0.6),
      when: (s) => s.d >= 6,
      first: { use: 'shopfront' },
      /* 後面：有二樓或一半的機率是倉庫，否則是（單人）臥室 */
      second: {
        use: (s) => (s.upper || s.dice.odds(0.5) ? 'stockroom' : 'bedroom'),
        double: false,
      },
      door: randomDoor(1, 2),
      otherwise: { use: 'shopfront' },
    },
    upstairs: 'home',
    floors: 'share',
    roof: (town, dice) => (town ? 'tiles' : dice.choose<RoofKind>(['tiles', 'shingle'])),
  },
  chapel: {
    weight: { village: 0.5, town: 0.6 },
    cap: { village: 1, town: 2 },
    size: (_town, dice) => [dice.roll(7, 9), dice.roll(10, 13)],
    floor: 'stone',
    handedness: 'coin',
    centeredDoor: true,
    noRearDoor: true,
    lane: { width: 0, depth: () => 0 },
    rooms: { use: 'nave' },
    upstairs: 'home',
    floors: 'never',
    roof: () => 'slate',
  },
  barn: {
    weight: { village: 1.5, town: 0 },
    cap: { village: Number.POSITIVE_INFINITY, town: Number.POSITIVE_INFINITY },
    size: large,
    floor: 'dirt',
    handedness: 'far-from-door',
    doubleDoor: true,
    lane: { width: 2.2, depth: (d) => d - 2.5 },
    rooms: { use: 'byre' },
    upstairs: 'home',
    floors: 'never',
    roof: (town) => (town ? 'shingle' : 'thatch'),
  },
  warehouse: {
    weight: { village: 0, town: 1 },
    cap: { village: Number.POSITIVE_INFINITY, town: Number.POSITIVE_INFINITY },
    size: large,
    floor: 'wood',
    handedness: 'coin',
    doubleDoor: true,
    lane: { width: 2.2, depth: (d) => d - 1 },
    rooms: { use: 'depot' },
    upstairs: 'home',
    floors: 'never',
    roof: () => 'shingle',
  },
};

/* ---------- 屋外 ---------- */

/** 屋外的位置用的情況（flank＝建築左或右邊 0.7 格外，每棟隨機一邊；out＝再往外的方向 ±1） */
export interface YardScene {
  w: number;
  d: number;
  door: number;
  flank: number;
  out: number;
}

/** 屋外的一項：位置用區域座標 */
export interface YardItem {
  item: PropKind | readonly PropKind[];
  odds?: number;
  x: (s: YardScene) => number;
  y: (s: YardScene) => number;
  /** street＝正面朝街；flank＝面向建築 */
  face: 'street' | 'flank';
  size?: readonly [number, number] | ((s: YardScene) => readonly [number, number]);
}

const graves = Array.from(
  { length: 6 },
  (_, k): YardItem => ({
    item: 'grave',
    x: (s) => (s.out < 0 ? -1.2 - (k % 2) * 1.4 : s.w + 1.2 + (k % 2) * 1.4),
    y: () => 1.5 + Math.floor(k / 2) * 1.5,
    face: 'street',
    size: [0.9, 0.45],
  }),
);

export const YARDS: Readonly<Record<BuildingKind, readonly YardItem[]>> = {
  house: [
    {
      item: 'veg-patch',
      odds: 0.6,
      x: (s) => s.w / 2,
      y: (s) => s.d + 1.6,
      face: 'street',
      size: (s) => [Math.min(4, s.w - 1), 2],
    },
    {
      item: 'logs',
      odds: 0.6,
      x: (s) => s.flank,
      y: (s) => s.d / 2,
      face: 'flank',
      size: [1.4, 0.7],
    },
    {
      item: 'pot-plant',
      odds: 0.5,
      x: (s) => s.door + 1.8,
      y: () => -0.5,
      face: 'street',
      size: [0.5, 0.5],
    },
    {
      item: 'barrel',
      odds: 0.35,
      x: (s) => s.flank,
      y: (s) => s.d - 0.8,
      face: 'flank',
      size: [0.8, 0.8],
    },
  ],
  tavern: [
    { item: 'signpost', x: (s) => s.door + 1.8, y: () => -0.55, face: 'street', size: [0.8, 0.8] },
    { item: 'trough', x: (s) => s.flank, y: (s) => s.d / 2 - 1, face: 'flank', size: [1.8, 0.55] },
    { item: 'barrel', x: (s) => s.flank, y: (s) => s.d / 2 + 1.2, face: 'flank', size: [0.8, 0.8] },
    {
      item: 'cart',
      odds: 0.6,
      x: (s) => s.flank + s.out * 1.2,
      y: (s) => s.d - 1.5,
      face: 'street',
    },
  ],
  smithy: [
    { item: 'logs', x: (s) => s.flank, y: (s) => s.d / 2, face: 'flank', size: [1.4, 0.7] },
    { item: 'barrel', x: (s) => s.flank, y: (s) => s.d - 0.8, face: 'flank', size: [0.8, 0.8] },
    { item: 'cart', odds: 0.5, x: (s) => s.flank + s.out * 1.3, y: () => 1.2, face: 'street' },
  ],
  shop: [
    {
      item: ['crate', 'sacks', 'pot-plant'],
      odds: 0.6,
      x: (s) => s.door - 1.5,
      y: () => -0.5,
      face: 'street',
      size: [0.8, 0.8],
    },
    {
      item: ['crate', 'sacks', 'pot-plant'],
      odds: 0.6,
      x: (s) => s.door + 1.8,
      y: () => -0.5,
      face: 'street',
      size: [0.8, 0.8],
    },
  ],
  chapel: graves,
  barn: [
    { item: 'trough', x: (s) => s.w / 2, y: (s) => s.d + 1.2, face: 'street', size: [1.8, 0.55] },
    { item: 'hay', x: (s) => s.flank, y: () => 1.5, face: 'flank' },
    { item: 'hay', x: (s) => s.flank, y: (s) => s.d - 1.5, face: 'flank' },
  ],
  warehouse: [
    { item: 'crate', x: (s) => s.flank, y: () => 1.5, face: 'flank', size: [0.9, 0.9] },
    { item: 'barrel', x: (s) => s.flank, y: () => 2.5, face: 'flank', size: [0.8, 0.8] },
    { item: 'cart', odds: 0.6, x: (s) => s.flank + s.out * 1.3, y: (s) => s.d / 2, face: 'street' },
  ],
};
