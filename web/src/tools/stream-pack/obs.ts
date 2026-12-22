/**
 * OBS Studio 的場景群組 JSON（場景群組 → 匯入）：每個場景一個 1920 × 1080 的瀏覽器來源，跑團中、雜談再疊上聊天視窗與通話立繪。
 *
 * 欄位照 z00mggwp/obs-overlay-wizard（MIT）與 OBS 讀檔的程式要的事實（規格 3.4）：
 * - 匯入時只看 `sources`、`name`、`current_scene` 在不在；場景裡的項目先用 `source_uuid` 找來源，找不到再用 `name`。
 * - `resolution` 是畫布大小：OBS 31 起讀到它就把座標換算到使用者的畫布（不是 1920 × 1080 也對得上），更早的版本忽略。
 * - 匯入時字串開頭是「./」的，OBS 會試著換成 JSON 旁邊的檔，但路徑接成「資料夾./檔名」：Windows 會去掉資料夾名稱結尾的句點，
 *   找得到；macOS、Linux 找不到，字串原樣留著，切過去時跳出「檔案遺失」視窗讓使用者選資料夾（OBS 27 起）。
 *
 * 這個環境沒有 OBS，結構用單元測試鎖住，實機匯入等使用者確認（規格第 5 節）。
 */
import { createRandom } from '@/core/timeline';
import type { Box } from './scene/areas';
import { STAGE_H, STAGE_W } from './scene/spec';

/** 畫面的來源：線上的網址，或離線包裡的檔案 */
export type SourceAt = { url: string } | { file: string };

export interface OverlayScene {
  /** OBS 裡的場景名 */
  name: string;
  /** 畫面的來源名 */
  source: string;
  at: SourceAt;
  /** 疊在畫面上面的其他瀏覽器來源（依序由下往上） */
  extras: OverlayExtra[];
}
export interface OverlayExtra {
  name: string;
  url: string;
  css: string;
  box: Box;
}

const PAGE_CSS = 'body { background-color: rgba(0, 0, 0, 0); margin: 0px auto; overflow: hidden; }';

/** 由名稱算出固定的 UUID（v4 的格式；同一份設定每次匯出相同） */
export function stableUuid(seed: string): string {
  const random = createRandom(`stream-pack/${seed}`);
  const hex = Array.from({ length: 32 }, (_, i) => {
    const v = random.int(0, 15);
    if (i === 12) return '4';
    return (i === 16 ? (v & 3) | 8 : v).toString(16);
  }).join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}

/** 來源與場景共同的欄位 */
const sourceBase = (id: string, name: string) => ({
  id,
  versioned_id: id,
  name,
  uuid: stableUuid(`${id}/${name}`),
  enabled: true,
  muted: false,
  flags: 0,
  volume: 1,
  balance: 0.5,
  sync: 0,
  monitoring_type: 0,
  hotkeys: {},
  private_settings: {},
});

interface BrowserOptions {
  at: SourceAt;
  width: number;
  height: number;
  css: string;
  /** 切到這個場景時重新載入（倒數從頭開始） */
  restart: boolean;
}

function webSource(name: string, o: BrowserOptions) {
  const local = 'file' in o.at;
  return {
    ...sourceBase('browser_source', name),
    mixers: 255,
    settings: {
      is_local_file: local,
      ...('file' in o.at ? { local_file: o.at.file } : { url: o.at.url }),
      width: o.width,
      height: o.height,
      fps_custom: false,
      shutdown: false,
      restart_when_active: o.restart,
      reroute_audio: false,
      css: o.css,
    },
  };
}
type ObsSource = ReturnType<typeof webSource>;

/** 場景裡的項目都一樣的欄位：不裁切、不旋轉、不用外框、一般混合 */
const PLAIN_ITEM = {
  private_settings: {},
  blend_type: 'normal',
  blend_method: 'default',
  scale_filter: 'disable',
  bounds_type: 0,
  bounds_align: 0,
  crop_top: 0,
  crop_right: 0,
  crop_bottom: 0,
  crop_left: 0,
  rot: 0,
  visible: true,
};

function placed(source: ObsSource, id: number, x: number, y: number) {
  return {
    id,
    source_uuid: source.uuid,
    name: source.name,
    /* 畫面鎖住，免得在 OBS 裡拖到；疊上去的聊天視窗、立繪可以再調位置 */
    locked: id === 1,
    /* 5＝左上角對齊 */
    align: 5,
    pos: { x, y },
    bounds: { x: 0, y: 0 },
    scale: { x: 1, y: 1 },
    ...PLAIN_ITEM,
  };
}

/** 場景群組裡和畫面無關的欄位 */
const EMPTY_SHELL = {
  transition_duration: 300,
  current_transition: 'Fade',
  groups: [],
  quick_transitions: [],
  transitions: [],
  saved_projectors: [],
  scaling_enabled: false,
  preview_locked: false,
};

/** 場景群組。name：OBS 裡的名稱；scenes 依序就是場景的順序（第一個是開檔後的場景） */
export function obsCollection(name: string, list: readonly OverlayScene[]) {
  const inputs = new Map<string, ObsSource>();
  const scenes = list.map((s) => {
    const screen = webSource(s.source, {
      at: s.at,
      width: STAGE_W,
      height: STAGE_H,
      css: PAGE_CSS,
      restart: true,
    });
    inputs.set(s.source, screen);
    const items = [placed(screen, 1, 0, 0)];
    for (const x of s.extras) {
      /* 同名的來源（兩個場景的大小相同）只建一個，兩個場景共用 */
      const extra =
        inputs.get(x.name) ??
        webSource(x.name, {
          at: { url: x.url },
          width: x.box.w,
          height: x.box.h,
          css: x.css,
          restart: false,
        });
      inputs.set(x.name, extra);
      items.push(placed(extra, items.length + 1, x.box.x, x.box.y));
    }
    return {
      ...sourceBase('scene', s.name),
      mixers: 0,
      settings: { custom_size: false, id_counter: items.length, items },
    };
  });
  const opening = list[0]?.name ?? '';
  return {
    ...EMPTY_SHELL,
    name,
    resolution: { x: STAGE_W, y: STAGE_H },
    sources: [...inputs.values(), ...scenes],
    scene_order: list.map((s) => ({ name: s.name })),
    current_program_scene: opening,
    current_scene: opening,
  };
}
export type ObsCollection = ReturnType<typeof obsCollection>;

/* ---------- 離線包的資料夾 ---------- */

/**
 * 使用者貼上的資料夾路徑 → OBS 用的寫法（「/」分隔、沒有結尾的「/」）；空白時空字串，看不出是完整路徑時 null。
 * 收：Windows 的 `C:\…`（檔案總管「複製路徑」帶的引號拿掉）、網路資料夾 `\\主機\…`、macOS／Linux 的 `/…`。
 */
export function folderPath(raw: string): string | null {
  const s = raw
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim();
  if (!s) return '';
  if (/^[a-z]:[\\/]/i.test(s) || /^\\\\[^\\]/.test(s))
    return s.replace(/\\/g, '/').replace(/(.)\/+$/, '$1');
  return s.startsWith('/') ? s.replace(/(.)\/+$/, '$1') : null;
}

export type Desktop = 'windows' | 'macos' | 'linux';

/**
 * 這台電腦的系統；手機、平板、看不出來時 null。OBS 不一定裝在這台，只拿來決定要不要提醒填資料夾、範例怎麼寫。
 */
export function desktopSystem(
  nav: Pick<Navigator, 'platform' | 'userAgent' | 'maxTouchPoints'> & {
    userAgentData?: { platform?: string };
  } = navigator,
): Desktop | null {
  const name = nav.userAgentData?.platform || nav.platform;
  if (/android|iphone|ipad|ipod|cros/i.test(`${name} ${nav.userAgent}`)) return null;
  if (/^win/i.test(name)) return 'windows';
  /* iPad 會自稱 MacIntel，但是有多點觸控 */
  if (/^mac/i.test(name)) return nav.maxTouchPoints > 1 ? null : 'macos';
  return /linux/i.test(name) ? 'linux' : null;
}

/** 離線包裡的檔案在 JSON 裡怎麼寫：有資料夾時寫完整路徑，沒有時寫「./檔名」（Windows 匯入時換成 JSON 旁邊的檔） */
export const localFile = (folder: string | null, file: string): string =>
  folder ? `${folder}/${file}` : `./${file}`;
