/**
 * 技能卡產生器的假素材包（測試用，本站自己產生）：資料夾結構與檔名規則和 limbus-id-creator 的圖片資料夾相同，
 * 圖是程式畫的單色色塊（每一類一種顏色，測試用像素判斷畫的是哪一類的圖）。原作的圖不進 repo、不用在測試。
 */
import { zipSync, zlibSync } from 'fflate';

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

/** RGBA 的 PNG：每一點的顏色由 pixel(x, y) 決定（null＝透明） */
function encodePng(
  w: number,
  h: number,
  pixel: (x: number, y: number) => readonly number[] | null,
): Uint8Array {
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, w);
  dv.setUint32(4, h);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = new Uint8Array(h * (1 + w * 4));
  for (let y = 0; y < h; y++) {
    const o = y * (1 + w * 4);
    for (let x = 0; x < w; x++) {
      const c = pixel(x, y);
      if (c) raw.set(c, o + 1 + x * 4);
    }
  }
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlibSync(raw)),
    chunk('IEND', new Uint8Array(0)),
  ];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

/** 單色的 RGBA PNG */
export function solidPng(
  w: number,
  h: number,
  rgba: readonly [number, number, number, number],
): Uint8Array {
  return encodePng(w, h, () => rgba);
}

/** 中間透明的框（技能框：中間要看得到技能圖） */
export function framePng(
  w: number,
  h: number,
  rgba: readonly [number, number, number, number],
): Uint8Array {
  const bw = Math.max(1, Math.round(w * 0.12));
  return encodePng(w, h, (x, y) => (x < bw || y < bw || x >= w - bw || y >= h - bw ? rgba : null));
}

/** 各類的顏色（純色，容易從畫面上分辨） */
export const PACK_COLORS = {
  attack: [255, 0, 255, 255],
  defense: [0, 255, 255, 255],
  affinity: [0, 255, 0, 255],
  frame: [255, 128, 0, 255],
  stat: [0, 0, 255, 255],
  rarity: [255, 255, 0, 255],
  grade: [128, 0, 255, 255],
  sinner: [255, 0, 128, 255],
  status: [0, 128, 255, 255],
  coinMark: [255, 64, 64, 255],
  root: [128, 255, 0, 255],
} as const satisfies Record<string, readonly [number, number, number, number]>;

/** Images 資料夾裡的檔案（相對路徑 → 內容） */
export function fakePackFiles(): Record<string, Uint8Array> {
  const f: Record<string, Uint8Array> = {};
  const add = (path: string, color: keyof typeof PACK_COLORS, w = 24, h = 24) => {
    f[path] =
      color === 'frame' ? framePng(w, h, PACK_COLORS[color]) : solidPng(w, h, PACK_COLORS[color]);
  };
  for (const t of ['Slash', 'Pierce', 'Blunt']) add(`attack/attackt_${t}.png`, 'attack', 34, 34);
  for (const t of ['Block', 'Dodge', 'Counter']) add(`defense/defense_${t}.png`, 'defense', 40, 40);
  for (const s of ['Wrath', 'Lust', 'Sloth', 'Gluttony', 'Gloom', 'Pride', 'Envy'])
    add(`sin-affinity/affinity_${s}_big.png`, 'affinity', 30, 30);
  for (const s of ['Wrath', 'Gloom']) {
    for (const n of [1, 2, 3]) add(`skill-frame/${s}${n}.png`, 'frame', 40, 40);
  }
  add('skill-frame/SlothFrame.png', 'frame', 40, 40);
  add('skill-frame/NoneFrame.png', 'frame', 40, 40);
  for (const s of ['stat_hp', 'stat_speed', 'stat_def', 'stat_attack', 'stat_defense'])
    add(`stat/${s}.png`, 'stat', 20, 20);
  for (const n of [1, 2, 3]) add(`rarity/IDNumber${n}.png`, 'rarity', 10 + n * 10, 20);
  for (const g of ['ZAYIN', 'TETH', 'HE']) add(`ego-level/${g}_Level.png`, 'grade', 50, 20);
  add('ego-level/undef.png', 'grade', 50, 20);
  add('sinner-icon/Test_Icon.png', 'sinner', 40, 48);
  add('sinner-icon/Other_Icon.png', 'sinner', 40, 48);
  for (const s of ['Burn', 'Shield_Up', 'Ember_Mark'])
    add(`status-effect/${s}.png`, 'status', 24, 24);
  for (const n of [1, 2, 3]) add(`status-effect/Coin_Effect_${n}.png`, 'coinMark', 24, 24);
  add('Coin.png', 'root', 24, 24);
  add('Sanity.png', 'root', 24, 24);
  return f;
}

/** 整個 repo 的 ZIP（GitHub 的 Download ZIP 的樣子：最上層一個資料夾，Images 在 id-creator/public 底下，另外有雜檔） */
export function fakePackZip(): Uint8Array {
  const entries: Record<string, Uint8Array> = {};
  const root = 'limbus-id-creator-main/';
  const enc = new TextEncoder();
  entries[`${root}README.md`] = enc.encode('# fake');
  entries[`${root}id-creator/src/assets/images/Logo.png`] = solidPng(8, 8, [1, 2, 3, 255]);
  entries[`${root}id-creator/public/icons/icon-192.png`] = solidPng(8, 8, [1, 2, 3, 255]);
  for (const [p, data] of Object.entries(fakePackFiles()))
    entries[`${root}id-creator/public/Images/${p}`] = data;
  return zipSync(entries, { level: 0 });
}

/** 任何結構的圖（「我的圖示」用）：子資料夾、非圖片的檔混在一起 */
export function fakeLooseZip(): Uint8Array {
  return zipSync(
    {
      'icons/fire.png': solidPng(16, 16, [255, 60, 0, 255]),
      'icons/sub/water.png': solidPng(16, 16, [0, 60, 255, 255]),
      'icons/readme.txt': new TextEncoder().encode('not an image'),
      '__MACOSX/icons/._fire.png': new Uint8Array([0, 1, 2]),
    },
    { level: 0 },
  );
}
