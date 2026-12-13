/**
 * 4 種骨架 × 窗的尺寸變化 × 4 種人數（規格 F10～F16、3.2）。
 *
 * 位置、大小、堆疊順序照原作（KIIN Room Atelier v1.0.0）的格數；範例的標題、說明、規則的內容是本站自己寫的。
 * 換骨架時保留使用者加的部件與改過的內容（`rebuildForSkeleton`），換人數時只換立繪位（`switchPlayers`）。
 */
import type { GridRect } from '@/ccfolia';
import {
  type CardItem,
  type Doc,
  type FrameItem,
  type Item,
  type MapSlotItem,
  type MemoItem,
  newId,
  type PlayerMode,
  type RuleEntry,
  type RulesItem,
  type SkeletonId,
  type SlotStyle,
  type StandeeItem,
  type ThemeId,
  type TitleItem,
  type WindowVariant,
} from './model';
import { S } from './strings';
import { frameStyleFor, ruleStyleFor } from './themes';

const R = (x: number, y: number, width: number, height: number): GridRect => ({
  x,
  y,
  width,
  height,
});

interface Layout {
  /** 前景窗（格） */
  field: [number, number];
  frame: GridRect;
  title: GridRect & { vertical?: boolean; tracking: number };
  rules: GridRect;
  memo: GridRect;
  info?: GridRect;
  map?: GridRect;
  /** 2 人（タイマン、2 人）的兩個立繪位 */
  pair: [GridRect, GridRect];
  /** 4 人的四個立繪位（x 各自、y 與大小相同） */
  four: { xs: [number, number, number, number]; y: number; width: number; height: number };
  /** 不限人數的擺放區 */
  free: GridRect & { glass?: boolean; radius: number; opacity: number };
  slotStyle: SlotStyle;
}

/** 骨架 × 窗的格數（照原作） */
const LAYOUTS: Record<SkeletonId, Partial<Record<WindowVariant, Layout>> & { main: Layout }> = {
  wide: {
    main: {
      field: [48, 27],
      frame: R(-40, -22, 80, 45),
      title: { ...R(-24, -21, 48, 7), tracking: 6 },
      rules: R(-24, 16, 48, 3),
      memo: R(-24, 12, 48, 2),
      pair: [R(-38, -12, 12, 27), R(26, -12, 12, 27)],
      four: { xs: [-36, -17, 2, 21], y: 24, width: 15, height: 32 },
      free: { ...R(-36, 24, 72, 14), radius: 6, opacity: 0.72 },
      slotStyle: 'bracket',
    },
    alt: {
      field: [32, 18],
      frame: R(-40, -22, 80, 45),
      title: { ...R(-24, -21, 48, 7), tracking: 6 },
      rules: R(-24, 16, 48, 3),
      memo: R(-16, 10, 32, 2),
      pair: [R(-38, -12, 12, 27), R(26, -12, 12, 27)],
      four: { xs: [-36, -17, 2, 21], y: 24, width: 15, height: 32 },
      free: { ...R(-36, 24, 72, 14), radius: 6, opacity: 0.72 },
      slotStyle: 'bracket',
    },
  },
  compact: {
    main: {
      field: [36, 22],
      frame: R(-29, -18, 58, 39),
      title: { ...R(-20, -17, 40, 5), tracking: 5 },
      rules: R(-24, 16, 48, 3),
      memo: R(-18, 12, 36, 2),
      pair: [R(-28, -11, 8, 24), R(20, -11, 8, 24)],
      four: { xs: [-28, -14, 0, 14], y: 22, width: 13, height: 26 },
      free: { ...R(-28, 22, 56, 12), radius: 4, opacity: 0.72 },
      slotStyle: 'minimal',
    },
  },
  portrait: {
    /* 雜誌：75×88 的外框、50×86 的窗 */
    main: {
      field: [50, 86],
      frame: R(-37, -44, 75, 88),
      title: { ...R(-36, -40, 10, 36), vertical: true, tracking: 6 },
      rules: R(-24, 36, 48, 3),
      memo: R(-22, -29, 44, 3),
      info: R(-22, -40, 44, 10),
      pair: [R(-23, -2, 20, 34), R(3, -2, 20, 34)],
      four: { xs: [-24, -12, 0, 12], y: 4, width: 11, height: 28 },
      free: { ...R(-24, 12, 48, 20), glass: true, radius: 10, opacity: 0.78 },
      slotStyle: 'glass',
    },
    /* 玻璃：55×99 的外框、55×30 的窗 */
    alt: {
      field: [55, 30],
      frame: R(-27, -36, 55, 99),
      title: { ...R(-25, -34, 9, 18), vertical: true, tracking: 3 },
      rules: R(-24, 54, 48, 3),
      memo: R(-14, -21, 39, 3),
      info: R(-14, -33, 39, 11),
      pair: [R(-24, 18, 22, 32), R(2, 18, 22, 32)],
      four: { xs: [-25, -12, 1, 14], y: 18, width: 12, height: 30 },
      free: { ...R(-24, 20, 48, 24), glass: true, radius: 10, opacity: 0.78 },
      slotStyle: 'glass',
    },
  },
  mapMix: {
    main: {
      field: [24, 16],
      frame: R(-40, -22, 80, 45),
      title: { ...R(-20, -20, 40, 6), tracking: 4 },
      rules: R(-36, 17, 48, 3),
      memo: R(14, 11, 24, 3),
      map: R(14, -14, 24, 24),
      pair: [R(-38, -10, 11, 24), R(-26, -10, 11, 24)],
      four: { xs: [-36, -17, 2, 21], y: 24, width: 15, height: 30 },
      free: { ...R(-36, 24, 72, 12), radius: 4, opacity: 0.72 },
      slotStyle: 'bracket',
    },
  },
};

/** 骨架有沒有第二種窗 */
export const hasVariant = (skeleton: SkeletonId): boolean => !!LAYOUTS[skeleton].alt;

function layoutOf(skeleton: SkeletonId, variant: WindowVariant): Layout {
  const l = LAYOUTS[skeleton];
  return (variant === 'alt' ? l.alt : undefined) ?? l.main;
}

/** 這個骨架與窗的前景格數 */
export function skeletonField(skeleton: SkeletonId, variant: WindowVariant): [number, number] {
  return layoutOf(skeleton, variant).field;
}

/** 這個骨架與窗的外框大小（格） */
export function skeletonFrame(skeleton: SkeletonId, variant: WindowVariant): GridRect {
  return layoutOf(skeleton, variant).frame;
}

const base = {
  lock: 'decor' as const,
  active: true,
  flipH: false,
  flipV: false,
  memo: '',
  sceneScope: 'auto' as const,
};

export function defaultRules(): RuleEntry[] {
  return S.rules.defaults.map((r) => ({ key: r.key, label: '', enabled: true, memo: r.memo }));
}

/** 骨架的部件（立繪位以外） */
function coverItems(skeleton: SkeletonId, variant: WindowVariant, theme: ThemeId): Item[] {
  const l = layoutOf(skeleton, variant);
  const preset = S.samples.skeletons[skeleton];
  const sub = variant === 'alt' ? (preset.altSub ?? preset.sub) : preset.sub;
  const items: Item[] = [];
  const frame: FrameItem = {
    ...base,
    id: newId('f'),
    kind: 'frame',
    role: 'frame',
    name: S.parts.names.frame(l.frame.width, l.frame.height),
    ...l.frame,
    z: 1,
    style: frameStyleFor(theme, skeleton, variant),
    hole: true,
    folio: true,
    folioTop: preset.folioTop,
    folioBottom:
      variant === 'alt' ? (preset.altFolioBottom ?? preset.folioBottom) : preset.folioBottom,
  };
  items.push(frame);
  const title: TitleItem = {
    ...base,
    id: newId('t'),
    kind: 'title',
    role: 'title',
    name: l.title.vertical ? S.parts.names.titleV : S.parts.names.title,
    x: l.title.x,
    y: l.title.y,
    width: l.title.width,
    height: l.title.height,
    z: 4,
    text: preset.title,
    sub,
    font: 'serif',
    vertical: !!l.title.vertical,
    tracking: l.title.tracking,
    align: 'center',
    shadow: true,
    stroke: false,
    memo: preset.titleMemo,
  };
  items.push(title);
  if (l.info) {
    const info: CardItem = {
      ...base,
      id: newId('c'),
      kind: 'card',
      role: 'info',
      name: S.parts.names.info,
      ...l.info,
      z: 4,
      style: 'glass',
      label: S.samples.info.label,
      sub: S.samples.info.sub,
      opacity: 0.85,
      radius: 12,
      memo: S.samples.info.memo,
    };
    items.push(info);
  }
  const memo: MemoItem = {
    ...base,
    id: newId('m'),
    kind: 'memo',
    role: 'memo',
    name: S.parts.names.memo,
    ...l.memo,
    z: 5,
    guide: preset.memoGuide,
    memo: preset.memo,
  };
  if (l.map) {
    const map: MapSlotItem = {
      ...base,
      id: newId('a'),
      kind: 'mapSlot',
      role: 'map',
      name: S.parts.names.mapSlot(l.map.width, l.map.height),
      ...l.map,
      z: 3,
      label: S.samples.map.label,
      image: null,
      memo: S.samples.map.memo,
    };
    items.push(map);
  }
  const rules: RulesItem = {
    ...base,
    id: newId('r'),
    kind: 'rules',
    role: 'rules',
    name: S.parts.names.rules,
    ...l.rules,
    z: 5,
    lang: 'en',
    style:
      ruleStyleFor(theme) ?? (skeleton === 'portrait' || skeleton === 'mapMix' ? 'sans' : 'serif'),
    vertical: false,
    rules: defaultRules(),
  };
  /* 照原作的順序：寬窗是標題 → 規則 → 備忘，其他是標題 → 備忘 → 規則 */
  if (skeleton === 'wide') items.push(rules, memo);
  else items.push(memo, rules);
  return items;
}

/** 立繪位的名牌：タイマン KPC／PC、2 人 PC1／PC2、4 人 HO1～HO4 */
export function playerTags(mode: PlayerMode): string[] {
  if (mode === 'duo') return ['KPC', 'PC'];
  if (mode === 'two') return ['PC1', 'PC2'];
  if (mode === 'four') return ['HO1', 'HO2', 'HO3', 'HO4'];
  return [];
}

/** 人數對應的立繪位（不限人數是一張擺放區的卡片） */
export function playerItems(
  skeleton: SkeletonId,
  variant: WindowVariant,
  mode: PlayerMode,
  standby: boolean,
): Item[] {
  const l = layoutOf(skeleton, variant);
  const sub = S.samples.skeletons[skeleton].slotSub;
  if (mode === 'free') {
    const card: CardItem = {
      ...base,
      id: newId('c'),
      kind: 'card',
      role: 'player',
      name: S.parts.names.freeArea,
      x: l.free.x,
      y: l.free.y,
      width: l.free.width,
      height: l.free.height,
      z: 2,
      style: l.free.glass ? 'glass' : 'hairline',
      label: S.samples.free.label,
      sub: S.samples.free.sub,
      opacity: l.free.opacity,
      radius: l.free.radius,
      memo: S.samples.free.memo,
    };
    return [card];
  }
  const tags = playerTags(mode);
  const rects =
    mode === 'four'
      ? l.four.xs.map((x) => R(x, l.four.y, l.four.width, l.four.height))
      : [l.pair[0], l.pair[1]];
  return rects.map(
    (r, i): StandeeItem => ({
      ...base,
      id: newId('s'),
      kind: 'standee',
      role: 'player',
      name: S.parts.names.standeeOf(tags[i]),
      ...r,
      z: 2,
      lock: 'moveOnly',
      active: mode === 'four' ? !standby : true,
      tag: tags[i],
      sub,
      style: l.slotStyle,
      memo: S.parts.standeeMemo(tags[i]),
    }),
  );
}

/** 新的版面（骨架、窗、人數、主題）：部件＋前景窗的格數 */
export function buildLayout(
  skeleton: SkeletonId,
  variant: WindowVariant,
  mode: PlayerMode,
  standby: boolean,
  theme: ThemeId,
): { items: Item[]; field: [number, number] } {
  const v = hasVariant(skeleton) ? variant : 'main';
  return {
    items: [...coverItems(skeleton, v, theme), ...playerItems(skeleton, v, mode, standby)],
    field: layoutOf(skeleton, v).field,
  };
}

/**
 * 換骨架（或窗）：重新排骨架的部件，保留——
 * - 使用者自己加的部件（沒有角色的）原樣留著；
 * - 標題的文字、副標、字型、陰影、外框字；規則帶的語言、字樣、每一項的開關、標籤與備忘；地圖窗的圖與標籤；
 *   外框的上下小字與樣式（主題沒有專屬樣式時照新骨架）；
 * - 背景、前景、配色、時間帶（Doc 的其他欄位不動）。
 * 前景窗的格數換成新骨架的。
 */
export function rebuildForSkeleton(d: Doc, skeleton: SkeletonId, variant: WindowVariant): void {
  const v = hasVariant(skeleton) ? variant : 'main';
  const prevRole = (role: string) => d.items.find((it) => it.role === role);
  const next = buildLayout(skeleton, v, d.players, d.standby, d.theme);
  const oldTitle = prevRole('title');
  const prevRules = prevRole('rules');
  const oldMap = prevRole('map');
  const prevFrame = prevRole('frame');
  for (const it of next.items) {
    if (it.kind === 'title' && oldTitle?.kind === 'title') {
      it.text = oldTitle.text;
      it.sub = oldTitle.sub;
      it.font = oldTitle.font;
      it.shadow = oldTitle.shadow;
      it.stroke = oldTitle.stroke;
      it.memo = oldTitle.memo;
    } else if (it.kind === 'rules' && prevRules?.kind === 'rules') {
      it.lang = prevRules.lang;
      it.style = prevRules.style;
      it.rules = prevRules.rules.map((r) => ({ ...r }));
    } else if (it.kind === 'mapSlot' && oldMap?.kind === 'mapSlot') {
      it.image = oldMap.image;
      it.label = oldMap.label;
      it.memo = oldMap.memo;
    } else if (it.kind === 'frame' && prevFrame?.kind === 'frame') {
      it.folio = prevFrame.folio;
      it.hole = prevFrame.hole;
    }
  }
  const own = d.items.filter((it) => !it.role);
  d.skeleton = skeleton;
  d.variant = v;
  d.room.fieldWidth = next.field[0];
  d.room.fieldHeight = next.field[1];
  d.items = [...next.items, ...own];
}

/** 換人數：拿掉舊的立繪位（含不限人數的擺放區），換成新的 */
export function switchPlayers(d: Doc, mode: PlayerMode): void {
  const seated = playerItems(d.skeleton, d.variant, mode, d.standby);
  const firstPlayer = d.items.findIndex((it) => it.role === 'player');
  const rest = d.items.filter((it) => it.role !== 'player');
  const at = firstPlayer < 0 ? rest.length : Math.min(firstPlayer, rest.length);
  d.players = mode;
  d.items = [...rest.slice(0, at), ...seated, ...rest.slice(at)];
}

/** 4 人先隱藏待機：骨架的立繪位一起隱藏或顯示 */
export function setStandby(d: Doc, on: boolean): void {
  d.standby = on;
  for (const it of d.items) if (it.role === 'player' && it.kind === 'standee') it.active = !on;
}

/** 換主題時外框與規則帶的樣式跟著換 */
export function applyThemeStyles(d: Doc): void {
  for (const it of d.items) {
    if (it.kind === 'frame') it.style = frameStyleFor(d.theme, d.skeleton, d.variant);
    else if (it.kind === 'rules') {
      const s = ruleStyleFor(d.theme);
      if (s) it.style = s;
    }
  }
}

export type { Layout as SkeletonLayout };
