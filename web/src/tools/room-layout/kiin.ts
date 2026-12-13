/**
 * 讀原作（KIIN Room Atelier v1.0.0）的作業檔 `.kiinroom.json`（規格 F96、3.12）。
 *
 * 原作的作業檔是 JSON：骨架、人數、主題、強調色、自動配色、房間（前景格數、背景、圖片以 data URL 內嵌）、Scene Pack、
 * 探索地圖、部件。這裡換成本站的版面：主題換成最接近的本站主題、外框與字樣換成對應的樣式、圖片存進資產庫
 * （背景與前景照樣壓到 1 MB 以下）。沒有對應的欄位列在 skipped（讀入後告訴使用者）。
 * 只當資料讀：字串限長、數值夾範圍、看不懂的部件略過（normalizeDoc 再整理一次）。
 */
import { normalizeDoc } from './doc';
import { addPhoto, addRawImage } from './images';
import {
  type Doc,
  type ImageRef,
  type ItemRole,
  normalizePalette,
  type Palette,
  type RuleKey,
  type ThemeId,
  type TimeBand,
} from './model';
import { THEME_PALETTES } from './themes';

type Json = Record<string, unknown>;
const obj = (v: unknown): Json =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : {};

const KIIN_SKELETON_IDS: Record<string, string> = {
  wide_16_9: 'wide',
  compact_4_3: 'compact',
  vertical_magazine: 'portrait',
  map_hybrid: 'mapMix',
};
const PLAYERS: Record<string, string> = {
  taiman: 'duo',
  '2pl': 'two',
  '4pl': 'four',
  free: 'free',
};
export const KIIN_THEMES: Record<string, ThemeId> = {
  light: 'paper',
  dark: 'deepsea',
  mono_y2k: 'neon',
  black_gold: 'gold',
  wa_modern: 'vermilion',
  antique_letter: 'parchment',
  cinema_noir: 'noir',
};
const FRAMES: Record<string, string> = {
  editorial_clean: 'hairline',
  gallery_shadow: 'gallery',
  y2k_editorial: 'grid',
  gold_double: 'double',
  wa_modern: 'lattice',
  antique_letter: 'letter',
  cinema_poster: 'cinema',
  magazine_vertical: 'magazine',
  glass_vertical: 'glass',
};
const RULE_STYLES: Record<string, string> = {
  editorial_serif: 'serif',
  modern_sans: 'sans',
  magazine: 'tag',
};
const SLOTS: Record<string, string> = { editorial: 'bracket', glass: 'glass', minimal: 'minimal' };
const FONTS: Record<string, string> = {
  mincho: 'serif',
  gothic: 'sans',
  editorial: 'latinSerif',
  modern: 'latinSans',
  rounded: 'rounded',
};
const RULE_KEYS: Record<string, RuleKey> = {
  house_rule: 'house',
  insanity: 'sanity',
  battle: 'combat',
  growth: 'growth',
  dice: 'dice',
  other: 'other',
};
const BANDS: Record<string, TimeBand> = {
  sunset: 'dusk',
  midnight: 'midnight',
  blackout: 'blackout',
  anomaly: 'eerie',
  sepia: 'flashback',
};
const SCOPES: Record<string, string> = { auto: 'auto', scene1_marker: 'cover', all_scenes: 'all' };
const KINDS: Record<string, string> = {
  cutoutFrame: 'frame',
  title: 'title',
  ruleBar: 'rules',
  memoZone: 'memo',
  card: 'card',
  standeeSlot: 'standee',
  mapSlot: 'mapSlot',
  polaroid: 'polaroid',
  uploadedImage: 'image',
};
/** 原作的骨架部件的 id → 本站的角色（換骨架時找回內容用） */
function roleOf(id: string): ItemRole | undefined {
  if (id === 'main_frame') return 'frame';
  if (id === 'title_block') return 'title';
  if (id === 'rule_bar') return 'rules';
  if (id === 'memo_synopsis' || id === 'memo_map_hint') return 'memo';
  if (id === 'info_glass') return 'info';
  if (id === 'map_slot') return 'map';
  if (/^standee_(\d+|free)$/.test(id)) return 'player';
  return undefined;
}

/** 看起來是不是原作的作業檔 */
export function looksLikeKiin(v: unknown): boolean {
  const r = obj(v);
  return (
    typeof r.skeletonId === 'string' &&
    Array.isArray(r.items) &&
    !!r.room &&
    typeof r.room === 'object'
  );
}

/** 原作的配色 → 本站的配色 */
function paletteOf(v: unknown, fallback: Palette): Palette {
  const p = obj(v);
  const m: Json = {
    bg: p.bg,
    panel: p.frameBg,
    line: p.frameBorder,
    lineSoft: p.frameSubBorder,
    text: p.text,
    textSub: p.subText,
    accent: p.accent,
    accent2: p.secondaryAccent ?? p.accent,
    card: p.cardFill,
    cardLine: p.cardBorder,
    glass: p.glassFill,
    glassLine: p.glassBorder,
    slot: p.slotFill,
    slotLine: p.slotBorder,
    shadow: p.shadowColor,
    dark: p.isDark,
  };
  return normalizePalette(m, fallback);
}

const DATA_URL = /^data:image\/(?:png|apng|jpe?g|webp|gif);base64,/i;

async function blobOf(v: unknown): Promise<Blob | null> {
  if (typeof v !== 'string' || !DATA_URL.test(v)) return null;
  try {
    return await (await fetch(v)).blob();
  } catch {
    return null;
  }
}

export interface KiinImport {
  doc: Doc;
  /** 沒帶進來的東西（給使用者看） */
  skipped: string[];
  failedImages: number;
  notPersisted: boolean;
}

/** 讀原作的作業檔（已解析的 JSON）→ 本站的版面 */
export async function importKiin(raw: unknown): Promise<KiinImport> {
  const r = obj(raw);
  if (!looksLikeKiin(r)) throw new Error('not a kiinroom project');
  const skipped = new Set<string>();
  let failedImages = 0;
  let notPersisted = false;
  const theme: ThemeId = KIIN_THEMES[String(r.themeId)] ?? 'deepsea';
  if (!(String(r.themeId) in KIIN_THEMES))
    skipped.add(`主題「${String(r.themeId).slice(0, 30)}」（換成深海）`);
  const room = obj(r.room);

  const raw2ref = async (v: unknown, photo: boolean, label: string): Promise<ImageRef | null> => {
    if (v === null || v === undefined || v === '') return null;
    const blob = await blobOf(v);
    if (!blob) {
      failedImages++;
      skipped.add(label);
      return null;
    }
    try {
      const out = photo ? await addPhoto(blob, label) : await addRawImage(blob, label);
      if (!out.persisted) notPersisted = true;
      return out.ref;
    } catch {
      failedImages++;
      return null;
    }
  };

  const bgPhoto = await raw2ref(
    room.bgPhotoDataUrl,
    true,
    String(room.bgPhotoName ?? '背景照片').slice(0, 80) || '背景照片',
  );
  const fgPhoto = await raw2ref(
    room.fgPhotoDataUrl,
    true,
    String(room.fgPhotoName ?? '前景圖').slice(0, 80) || '前景圖',
  );
  const ms = obj(r.mapScene);
  const mapImage = await raw2ref(
    ms.imageDataUrl,
    false,
    String(ms.imageName ?? '探索地圖').slice(0, 80) || '探索地圖',
  );
  if (room.fgPlaceholderText) skipped.add('前景的佔位文字');

  const items: Json[] = [];
  const rawItems = Array.isArray(r.items) ? r.items.slice(0, 400) : [];
  let unknownKinds = 0;
  for (const v of rawItems) {
    const it = obj(v);
    const kind = KINDS[String(it.kind)];
    if (!kind) {
      unknownKinds++;
      continue;
    }
    const id = typeof it.id === 'string' ? it.id : '';
    const lock =
      it.locked === true && it.freezed !== false
        ? 'decor'
        : it.freezed === true
          ? 'moveOnly'
          : 'free';
    const base: Json = {
      id,
      kind,
      name: it.name,
      x: it.x,
      y: it.y,
      width: it.width,
      height: it.height,
      z: it.z,
      lock,
      active: it.active !== false,
      flipH: it.flipH === true,
      flipV: it.flipV === true,
      memo: it.memo,
      sceneScope: SCOPES[String(it.sceneScope)] ?? 'auto',
      role: roleOf(id),
    };
    if (kind === 'frame') {
      Object.assign(base, {
        style: FRAMES[String(it.frameStyle)] ?? 'hairline',
        hole: it.hasCutout !== false,
        folio: it.showFolio !== false,
        folioTop: it.folioTop,
        folioBottom: it.folioBottom,
      });
    } else if (kind === 'title') {
      Object.assign(base, {
        text: it.titleText,
        sub: it.subtitleText,
        font: FONTS[String(it.fontId)] ?? 'serif',
        vertical: it.vertical === true,
        tracking: it.tracking,
        align: it.align,
        shadow: it.shadow !== false,
        stroke: it.stroke === true,
      });
    } else if (kind === 'rules') {
      const rules = (Array.isArray(it.rules) ? it.rules : []).map((e) => {
        const x = obj(e);
        return {
          key: RULE_KEYS[String(x.key)] ?? 'other',
          label: '',
          enabled: x.enabled !== false,
          memo: x.memo,
        };
      });
      Object.assign(base, {
        lang: it.lang === 'jp' || it.lang === 'ko' ? 'zh' : 'en',
        style: RULE_STYLES[String(it.vectorStyle)] ?? 'serif',
        vertical: it.orientation === 'vertical',
        rules,
      });
      if (it.lang === 'jp' || it.lang === 'ko') skipped.add('規則帶的日文／韓文標籤（換成中文）');
    } else if (kind === 'memo') {
      Object.assign(base, {
        guide:
          typeof it.guideLabel === 'string'
            ? it.guideLabel.replace(/\s*\(imageUrl: null\)\s*$/, '')
            : '',
      });
    } else if (kind === 'card') {
      Object.assign(base, {
        style: ['glass', 'hairline', 'shadow', 'solid'].includes(String(it.cardStyle))
          ? it.cardStyle
          : 'glass',
        label: it.label,
        sub: it.subLabel,
        opacity: it.opacity,
        radius: it.radius,
      });
    } else if (kind === 'standee') {
      Object.assign(base, {
        tag: it.tag,
        sub: it.subLabel,
        style: SLOTS[String(it.slotStyle)] ?? 'bracket',
      });
    } else if (kind === 'mapSlot') {
      Object.assign(base, {
        label: it.label,
        image: await raw2ref(it.imageDataUrl, false, String(it.name ?? '地圖')),
      });
    } else if (kind === 'polaroid') {
      Object.assign(base, {
        tone: it.frameTone,
        caption: it.captionText,
        date: it.dateText,
        tilt: it.tiltDeg,
        image: await raw2ref(it.imageDataUrl, false, String(it.name ?? '照片')),
      });
    } else if (kind === 'image') {
      const image = await raw2ref(it.imageDataUrl, false, String(it.name ?? '圖片'));
      if (!image) continue;
      const edited = it.editedDataUrl
        ? await raw2ref(it.editedDataUrl, false, String(it.name ?? '圖片'))
        : null;
      Object.assign(base, { image, edited, opacity: it.opacity });
    }
    items.push(base);
  }
  if (unknownKinds) skipped.add(`看不懂的部件 ${unknownKinds} 個`);

  const sp = obj(r.scenePack);
  const enabled = obj(sp.enabledVariants);
  const include = Object.keys(BANDS)
    .filter((k) => enabled[k] === true)
    .map((k) => BANDS[k]);
  const harmoniesRaw = Array.isArray(r.extractedHarmonies) ? r.extractedHarmonies : [];
  const harmonies = harmoniesRaw.slice(0, 3).map((h) => {
    const x = obj(h);
    const id = x.harmonyId === 'light' ? 'light' : x.harmonyId === 'cinema' ? 'contrast' : 'deep';
    return { id, palette: paletteOf(x, THEME_PALETTES[theme]) };
  });

  const draft = {
    skeleton: KIIN_SKELETON_IDS[String(r.skeletonId)] ?? 'wide',
    variant: r.windowVariant === 'alt' ? 'alt' : 'main',
    players: PLAYERS[String(r.playerMode)] ?? 'two',
    standby: r.standby4pl === true,
    theme,
    accent: r.accentColor,
    palette: r.customPalette ? paletteOf(r.customPalette, THEME_PALETTES[theme]) : null,
    harmonies,
    room: {
      fieldWidth: room.fieldWidth,
      fieldHeight: room.fieldHeight,
      bgMode: room.bgMode === 'photo' ? 'photo' : 'solid',
      bgColor: room.bgColor,
      bgPhoto,
      fgPhoto,
    },
    scenePack: {
      preview: BANDS[String(sp.previewVariant)] ?? 'none',
      include,
      /* 原作讀進 CCFOLIA 時一開始用預覽中的時段 */
      start: BANDS[String(sp.previewVariant)] ?? 'none',
    },
    mapScene: {
      enabled: ms.enabled === true,
      name: ms.name,
      image: mapImage,
      fieldWidth: ms.fieldWidth,
      fieldHeight: ms.fieldHeight,
    },
    items,
  };
  skipped.add('CCFOLIA 的 type、freezed（鎖定換成三種之一）');
  if (r.customPalette || harmoniesRaw.length) skipped.add('自動配色的名稱');
  return { doc: normalizeDoc(draft), skipped: [...skipped], failedImages, notPersisted };
}
