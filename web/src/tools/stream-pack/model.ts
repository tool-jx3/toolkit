/**
 * 直播畫面包的資料：整理（自動儲存、專案檔都是任何人能改的輸入）、每個場景要的資料（SceneSpec）、用到的圖。
 */
import type { AssetImageRef } from '@/core/assets';
import { DEFAULT_FONT_FAMILY, type FontValue, findGoogleFont, nearestWeight } from '@/core/fonts';
import type { Session } from '@/core/sessions/book';
import {
  asRecord,
  CLOCK_DEFAULT,
  type ClockSpec,
  COUNT_DEFAULT,
  type CountSpec,
  cleanClock,
  cleanCount,
  cleanLive,
  cleanSpec,
  flag,
  fontName,
  hexColor,
  isLiveScene,
  LINK_KINDS,
  LIVE_DEFAULT,
  type LinkKind,
  type LiveSpec,
  LOOK_IDS,
  type LookId,
  MAX,
  oneLine,
  pick,
  ROLES,
  type Role,
  SCENE_IDS,
  type SceneId,
  type SceneImages,
  type SceneSpec,
  type TopicEntry,
  wholeIn,
} from './scene/spec';

export const TOOL_ID = 'stream-pack';
export const DATA_VERSION = 1;
export const HISTORY_LIMIT = 100;
/** 背景圖、頭像存進瀏覽器時的長邊上限 */
export const PHOTO_MAX_SIDE = 1920;
export const FACE_MAX_SIDE = 640;
export const PASTE_CSS_MAX = 2_000_000;
export const URL_MAX = 2000;
export const FOLDER_MAX = 400;

export type FullSceneId = 'opening' | 'break' | 'ending';
export type LiveSceneId = 'play' | 'talk';
export const FULL_IDS: readonly FullSceneId[] = ['opening', 'break', 'ending'];
export const LIVE_IDS: readonly LiveSceneId[] = ['play', 'talk'];

export interface CastRow {
  id: string;
  role: Role;
  name: string;
  pc: string;
  face: AssetImageRef | null;
}
export interface LinkRow {
  id: string;
  kind: LinkKind;
  text: string;
}
export interface FullScene {
  title: string;
  line: string;
  showCast: boolean;
  count: CountSpec;
}
export interface LiveScene extends LiveSpec {
  /** 雜談的標籤第二段；跑團中用劇本名，不用這個 */
  title: string;
}
/** 接上本站別的工具做的 CSS（場景群組裡多一個瀏覽器來源） */
export interface Hookup {
  /** 聊天視窗：CCFOLIA 的房間網址；通話立繪：Streamkit 的網址 */
  url: string;
  css: string;
  play: boolean;
  talk: boolean;
}

export interface Pack {
  name: string;
  scenario: string;
  system: string;
  cast: CastRow[];
  links: LinkRow[];
  on: Record<SceneId, boolean>;
  full: Record<FullSceneId, FullScene>;
  live: Record<LiveSceneId, LiveScene>;
  topics: TopicEntry[];
  clock: ClockSpec;
  look: LookId;
  /** 主色（空白＝照風格） */
  accent: string;
  /** family 空白＝照風格 */
  font: FontValue;
  motion: boolean;
  photo: AssetImageRef | null;
  /** 背景圖上蓋多濃的風格底色（%） */
  shade: number;
  facesInFrames: boolean;
  chat: Hookup;
  voice: Hookup;
  /** 離線包解壓縮之後放在哪個資料夾（選填） */
  folder: string;
}

export const LOOK_FONT: FontValue = { source: 'local', family: '', weight: 400 };

const NO_HOOKUP: Hookup = { url: '', css: '', play: true, talk: true };

/** 帶入一團：名單換成這一團的人；同名的人的頭像留著 */
export function fillFrom(d: Pack, s: Session): void {
  const cut = (v: string, max: number) => Array.from(v).slice(0, max).join('');
  const old = new Map(d.cast.filter((c) => c.name).map((c) => [c.name, c]));
  const row = (role: Role, name: string, pc: string): CastRow => ({
    id: newId(),
    role,
    name: cut(name, MAX.person),
    pc: cut(pc, MAX.person),
    face: old.get(name)?.face ?? null,
  });
  d.scenario = cut(s.title, MAX.scenario);
  if (s.system) d.system = cut(s.system, MAX.system);
  const cast = [
    ...(s.gm ? [row(/coc|克蘇魯/i.test(s.system) ? 'KP' : 'GM', s.gm, '')] : []),
    ...s.players.map((p) => row('PL', p.pl, p.pc)),
  ];
  if (cast.length) d.cast = cast.slice(0, MAX.cast);
}

/** 空白的一份（範例都從這裡改） */
export function emptyPack(): Pack {
  return {
    name: '',
    scenario: '',
    system: '',
    cast: [],
    links: [],
    on: { opening: true, break: true, ending: true, play: true, talk: true },
    full: {
      opening: {
        title: '即將開始',
        line: '',
        showCast: true,
        count: { ...COUNT_DEFAULT, mode: 'minutes', done: '馬上開始' },
      },
      break: {
        title: '休息一下',
        line: '',
        showCast: false,
        count: { ...COUNT_DEFAULT, done: '就快回來了' },
      },
      ending: { title: '感謝觀看', line: '', showCast: true, count: COUNT_DEFAULT },
    },
    live: {
      play: { ...LIVE_DEFAULT, title: '' },
      talk: {
        ...LIVE_DEFAULT,
        cams: 2,
        plan: 'grid',
        topics: false,
        title: '雜談',
      },
    },
    topics: [],
    clock: CLOCK_DEFAULT,
    look: 'tome',
    accent: '',
    font: LOOK_FONT,
    motion: true,
    photo: null,
    shade: 45,
    facesInFrames: false,
    chat: NO_HOOKUP,
    voice: NO_HOOKUP,
    folder: '',
  };
}

/* ---------- 整理 ---------- */

const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
let serial = 0;
/** 清單每一列的 id（只在這份資料裡不重複） */
export const newId = (): string =>
  `r${Date.now().toString(36)}${(serial++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

function rowId(v: unknown, used: Set<string>): string {
  const id = typeof v === 'string' && /^[\w-]{1,40}$/.test(v) && !used.has(v) ? v : newId();
  used.add(id);
  return id;
}

function imageRef(v: unknown): AssetImageRef | null {
  const o = asRecord(v);
  if (typeof o.id !== 'string' || !/^[\w-]{1,80}$/.test(o.id)) return null;
  return {
    id: o.id,
    name: oneLine(o.name, 120),
    width: wholeIn(o.width, 1, 20000, 1),
    height: wholeIn(o.height, 1, 20000, 1),
  };
}

function cleanFontValue(v: unknown): FontValue {
  const o = asRecord(v);
  const web = o.source === 'google';
  const family = fontName(o.family, web);
  if (!family || (web && !findGoogleFont(family))) return LOOK_FONT;
  return {
    source: web ? 'google' : 'local',
    family,
    weight: Math.round(wholeIn(o.weight, 100, 900, 400) / 100) * 100,
  };
}

function cleanHookup(v: unknown): Hookup {
  const o = asRecord(v);
  return {
    url: oneLine(o.url, URL_MAX),
    css: typeof o.css === 'string' ? o.css.slice(0, PASTE_CSS_MAX) : '',
    play: flag(o.play, true),
    talk: flag(o.talk, true),
  };
}

export function normalizePack(raw: unknown, fallback: Pack = emptyPack()): Pack {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fallback;
  const o = asRecord(raw);
  const castIds = new Set<string>();
  const linkIds = new Set<string>();
  const on = asRecord(o.on);
  const full = asRecord(o.full);
  const live = asRecord(o.live);
  const textOr = (v: unknown, max: number, or: string) =>
    typeof v === 'string' ? oneLine(v, max) : or;
  const fixedOn = Object.fromEntries(
    SCENE_IDS.map((id) => [id, flag(on[id], fallback.on[id])]),
  ) as Record<SceneId, boolean>;
  /* 至少要有一個場景 */
  if (!SCENE_IDS.some((id) => fixedOn[id])) fixedOn.opening = true;
  return {
    name: textOr(o.name, MAX.name, fallback.name),
    scenario: textOr(o.scenario, MAX.scenario, fallback.scenario),
    system: textOr(o.system, MAX.system, fallback.system),
    cast: list(o.cast)
      .slice(0, MAX.cast)
      .map((c) => {
        const r = asRecord(c);
        return {
          id: rowId(r.id, castIds),
          role: pick(ROLES, r.role, 'PL'),
          name: oneLine(r.name, MAX.person),
          pc: oneLine(r.pc, MAX.person),
          face: imageRef(r.face),
        };
      }),
    links: list(o.links)
      .slice(0, MAX.links)
      .map((l) => {
        const r = asRecord(l);
        return {
          id: rowId(r.id, linkIds),
          kind: pick(LINK_KINDS, r.kind, 'web'),
          text: oneLine(r.text, MAX.link),
        };
      }),
    on: fixedOn,
    full: Object.fromEntries(
      FULL_IDS.map((id) => {
        const s = asRecord(full[id]);
        const base = fallback.full[id];
        const count = cleanCount(s.count, base.count);
        return [
          id,
          {
            title: textOr(s.title, MAX.title, base.title),
            line: textOr(s.line, MAX.line, base.line),
            showCast: flag(s.showCast, base.showCast),
            /* 時間到的字打到一半的空白要留著（cleanCount 會去掉前後空白） */
            count: {
              ...count,
              done: textOr(asRecord(s.count).done, MAX.done, base.count.done),
              mode: id === 'ending' ? 'off' : count.mode,
            },
          },
        ];
      }),
    ) as Record<FullSceneId, FullScene>,
    live: Object.fromEntries(
      LIVE_IDS.map((id) => {
        const s = asRecord(live[id]);
        const { title, ...base } = fallback.live[id];
        return [id, { ...cleanLive(s, base), title: textOr(s.title, MAX.title, title) }];
      }),
    ) as Record<LiveSceneId, LiveScene>,
    topics: list(o.topics)
      .slice(0, MAX.topics)
      .map((t) => {
        const r = asRecord(t);
        return { label: oneLine(r.label, MAX.topicLabel), text: oneLine(r.text, MAX.topicText) };
      }),
    clock: cleanClock(o.clock),
    look: pick(LOOK_IDS, o.look, fallback.look),
    accent: hexColor(o.accent),
    font: cleanFontValue(o.font),
    motion: flag(o.motion, true),
    photo: imageRef(o.photo),
    shade: wholeIn(o.shade, 0, 90, fallback.shade),
    facesInFrames: flag(o.facesInFrames, false),
    chat: cleanHookup(o.chat),
    voice: cleanHookup(o.voice),
    folder: oneLine(o.folder, FOLDER_MAX),
  };
}

/* ---------- 每個場景要的資料 ---------- */

/** 畫面上會出現的名單（名字與角色名都空白的列不算） */
export const shownCast = (d: Pack): CastRow[] => d.cast.filter((c) => c.name.trim() || c.pc.trim());

export const enabledScenes = (d: Pack): SceneId[] => SCENE_IDS.filter((id) => d.on[id]);

export function specOf(d: Pack, scene: SceneId): SceneSpec {
  const live = isLiveScene(scene);
  const full = live ? null : d.full[scene as FullSceneId];
  const { title, ...liveSpec } = d.live[scene === 'talk' ? 'talk' : 'play'];
  const web = d.font.source === 'google';
  const cast = shownCast(d);
  return cleanSpec({
    scene,
    look: d.look,
    accent: d.accent,
    font: d.font.family
      ? {
          family: d.font.family,
          /* 網址直接寫實有的字重（畫面頁沒有字型目錄可查；要了沒有的字重 Google Fonts 會回錯誤） */
          weight: web ? realWeight(d.font) : d.font.weight,
          web,
        }
      : null,
    motion: d.motion,
    name: d.name,
    scenario: d.scenario,
    system: d.system,
    /* 只放這個場景看得到的，網址比較短 */
    cast: (live ? cast.slice(0, liveSpec.cams) : full?.showCast ? cast : []).map(
      ({ role, name, pc }) => ({ role, name, pc }),
    ),
    links: live && !liveSpec.links ? [] : d.links,
    title: live ? (scene === 'talk' ? title : '') : full?.title,
    line: full?.line ?? '',
    showCast: full?.showCast ?? true,
    count: full?.count ?? COUNT_DEFAULT,
    live: live ? liveSpec : LIVE_DEFAULT,
    topics: live && liveSpec.topics ? d.topics : [],
    clock: live && liveSpec.clock ? d.clock : CLOCK_DEFAULT,
  });
}

/** 字型實有的字重裡最接近的 */
export function realWeight(font: FontValue): number {
  const entry = findGoogleFont(font.family || DEFAULT_FONT_FAMILY);
  return entry ? nearestWeight(entry.weights, font.weight) : 400;
}

/** 用到的圖片 id */
export const packImageIds = (d: Pack): string[] =>
  [d.photo?.id, ...d.cast.map((c) => c.face?.id)].filter((id): id is string => !!id);

/** 有自己的圖（網址裝不下：網址與線上的場景群組停用） */
export const hasOwnImages = (d: Pack): boolean => packImageIds(d).length > 0;

/** 這個場景的圖（urlOf：id → 網址或 data URL；還沒讀好的是 undefined） */
export function sceneImages(
  d: Pack,
  scene: SceneId,
  urlOf: (id: string) => string | undefined,
): SceneImages {
  const faces = shownCast(d).map((c) => (c.face ? urlOf(c.face.id) : undefined));
  if (isLiveScene(scene)) return { faces, facesInFrames: d.facesInFrames };
  return { photo: d.photo ? urlOf(d.photo.id) : undefined, shade: d.shade / 100, faces };
}
