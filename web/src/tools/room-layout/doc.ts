/**
 * 新的版面與讀回時的整理（規格 3.1、3.10）。
 */
import {
  type BandChoice,
  between,
  cleanText,
  type Doc,
  FIELD_MAX,
  FIELD_MIN,
  HARMONY_IDS,
  type Harmony,
  ITEM_MAX,
  type Item,
  normalizeImageRef,
  normalizeItem,
  normalizePalette,
  opaque,
  PLAYER_MODE_IDS,
  SKELETON_IDS,
  THEME_IDS,
  TIME_BANDS,
  type TimeBand,
} from './model';
import { buildLayout, hasVariant } from './skeletons';
import { S } from './strings';
import { THEME_PALETTES } from './themes';

/** 開頁的預設：16:9 寬窗（48×27）、2 人、深海 */
export function initialDoc(): Doc {
  const theme = 'deepsea';
  const { items, field } = buildLayout('wide', 'main', 'two', false, theme);
  return {
    skeleton: 'wide',
    variant: 'main',
    players: 'two',
    standby: false,
    theme,
    accent: THEME_PALETTES[theme].accent,
    palette: null,
    harmonies: [],
    room: {
      fieldWidth: field[0],
      fieldHeight: field[1],
      bgMode: 'solid',
      bgColor: THEME_PALETTES[theme].bg,
      bgPhoto: null,
      fgPhoto: null,
    },
    scenePack: { preview: 'none', include: [], start: 'none' },
    mapScene: {
      enabled: false,
      name: S.mapScene.defaultName,
      image: null,
      fieldWidth: 32,
      fieldHeight: 24,
    },
    items,
  };
}

const oneOf = <T extends string>(v: unknown, list: readonly T[], fallback: T): T =>
  typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : fallback;
const int = (v: unknown, fallback: number, lo: number, hi: number): number =>
  between(Math.round(typeof v === 'number' && Number.isFinite(v) ? v : fallback), lo, hi);

const BANDS: readonly BandChoice[] = ['none', ...TIME_BANDS];

/** 存檔、專案檔讀回來的資料：缺的欄位補預設、看不懂的值換成預設、數值夾在範圍內 */
export function normalizeDoc(v: unknown): Doc {
  const init = initialDoc();
  if (!v || typeof v !== 'object') return init;
  const r = v as Record<string, unknown>;
  const skeleton = oneOf(r.skeleton, SKELETON_IDS, init.skeleton);
  const theme = oneOf(r.theme, THEME_IDS, init.theme);
  const room = (r.room && typeof r.room === 'object' ? r.room : {}) as Record<string, unknown>;
  const sp = (r.scenePack && typeof r.scenePack === 'object' ? r.scenePack : {}) as Record<
    string,
    unknown
  >;
  const ms = (r.mapScene && typeof r.mapScene === 'object' ? r.mapScene : {}) as Record<
    string,
    unknown
  >;
  const used = new Set<string>();
  const items: Item[] = [];
  if (Array.isArray(r.items)) {
    for (const raw of r.items) {
      if (items.length >= ITEM_MAX) break;
      const it = normalizeItem(raw, used);
      if (it) items.push(it);
    }
  }
  const harmonies: Harmony[] = [];
  if (Array.isArray(r.harmonies)) {
    for (const h of r.harmonies) {
      if (!h || typeof h !== 'object') continue;
      const id = oneOf((h as Harmony).id, HARMONY_IDS, 'deep');
      if (harmonies.some((x) => x.id === id)) continue;
      harmonies.push({
        id,
        palette: normalizePalette((h as Harmony).palette, THEME_PALETTES[theme]),
      });
    }
  }
  const include = Array.isArray(sp.include)
    ? TIME_BANDS.filter((b) => (sp.include as unknown[]).includes(b))
    : [];
  return {
    skeleton,
    variant: hasVariant(skeleton) && r.variant === 'alt' ? 'alt' : 'main',
    players: oneOf(r.players, PLAYER_MODE_IDS, init.players),
    standby: r.standby === true,
    theme,
    accent: opaque(r.accent, THEME_PALETTES[theme].accent),
    palette:
      r.palette && typeof r.palette === 'object'
        ? normalizePalette(r.palette, THEME_PALETTES[theme])
        : null,
    harmonies,
    room: {
      fieldWidth: int(room.fieldWidth, init.room.fieldWidth, FIELD_MIN, FIELD_MAX),
      fieldHeight: int(room.fieldHeight, init.room.fieldHeight, FIELD_MIN, FIELD_MAX),
      bgMode: room.bgMode === 'photo' ? 'photo' : 'solid',
      bgColor: opaque(room.bgColor, THEME_PALETTES[theme].bg),
      bgPhoto: normalizeImageRef(room.bgPhoto),
      fgPhoto: normalizeImageRef(room.fgPhoto),
    },
    scenePack: {
      preview: oneOf(sp.preview, BANDS, 'none'),
      include: include as TimeBand[],
      start: oneOf(sp.start, BANDS, 'none'),
    },
    mapScene: {
      enabled: ms.enabled === true,
      name: cleanText(ms.name, 60, S.mapScene.defaultName),
      image: normalizeImageRef(ms.image),
      fieldWidth: int(ms.fieldWidth, 32, FIELD_MIN, FIELD_MAX),
      fieldHeight: int(ms.fieldHeight, 24, FIELD_MIN, FIELD_MAX),
    },
    items,
  };
}
