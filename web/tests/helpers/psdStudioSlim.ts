/**
 * psd-studio 壓小（F120～F130）的測試檔：房間 ZIP（各種判定都有一張）、BOOTH 式的雙層 ZIP（外層與裡面的檔名用 Shift_JIS、沒有 UTF-8 旗標）。
 * 全部現做（雜訊、色塊、自己寫的 GIF），不用任何原作的素材。JPEG、WebP 在 Node 做不出來，由 e2e 在瀏覽器裡做好再傳進來。
 */
import { encodePng } from '../../src/core/encode/png';
import { zipFiles } from '../../src/core/files';
import { writeGif } from './gifWriter';
import { ballApng, sha, solidPng } from './psdStudio';

/** 決定性的雜訊 RGBA（alpha：每隔幾格放一個半透明的點） */
export function noiseRgba(w: number, h: number, seed: number, alpha = false) {
  const px = new Uint8ClampedArray(w * h * 4);
  let x = seed >>> 0 || 1;
  for (let i = 0; i < w * h; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    px[i * 4] = x & 0xff;
    px[i * 4 + 1] = (x >>> 8) & 0xff;
    px[i * 4 + 2] = (x >>> 16) & 0xff;
    px[i * 4 + 3] = alpha && i % 7 === 0 ? 128 : 255;
  }
  return px;
}

export const noisePng = async (w: number, h: number, seed: number, alpha = false) =>
  encodePng(noiseRgba(w, h, seed, alpha), w, h);

/** 兩格的 GIF 動畫（16 × 16） */
export const animGif = (): Uint8Array =>
  writeGif({
    width: 16,
    height: 16,
    palette: [255, 0, 0, 0, 0, 255],
    loop: 0,
    frames: [
      { indices: new Uint8Array(256).fill(0), delayCs: 10 },
      { indices: new Uint8Array(256).fill(1), delayCs: 10 },
    ],
  });

/** 一格的 GIF（16 × 16） */
export const stillGif = (): Uint8Array =>
  writeGif({
    width: 16,
    height: 16,
    palette: [0, 200, 0, 0, 0, 0],
    frames: [{ indices: new Uint8Array(256).fill(0), delayCs: null }],
  });

/** Shift_JIS：「説明.txt」「メモ.png」「部屋データ.zip」「背景.png」「立ち絵.png」「角色/」 */
export const SJIS = {
  bg: { name: '背景.png', raw: [0x94, 0x77, 0x8c, 0x69], stand: 'QJBG' },
  tachie: { name: '立ち絵.png', raw: [0x97, 0xa7, 0x82, 0xbf, 0x8a, 0x47], stand: 'QJTACH' },
  folder: { name: '角色', raw: [0x8a, 0x70, 0x90, 0x46], stand: 'QJKS' },
  readme: { name: '説明.txt', raw: [0x90, 0xe0, 0x96, 0xbe], stand: 'QJXZ' },
  memo: { name: 'メモ.png', raw: [0x83, 0x81, 0x83, 0x82], stand: 'QJXY' },
  roomA: {
    name: '部屋データ.zip',
    raw: [0x95, 0x94, 0x89, 0xae, 0x83, 0x66, 0x81, 0x5b, 0x83, 0x5e],
    stand: 'QQJJXXZZYY',
  },
} as const;

/** zipFiles 寫的 ASCII 檔名（同長度的代號）換成 Shift_JIS 的位元組：沒有 UTF-8 旗標的 ZIP */
export function patchNames(
  zip: Uint8Array,
  list: readonly { raw: readonly number[]; stand: string }[],
) {
  const out = zip.slice();
  for (const { raw, stand } of list) {
    const ph = new TextEncoder().encode(stand);
    let found = 0;
    for (let i = 0; i + ph.length <= out.length; i++) {
      if (ph.every((b, k) => out[i + k] === b)) {
        out.set(raw, i);
        found++;
      }
    }
    /* 每個檔名在本地檔頭與中央目錄各出現一次（資料夾名會出現在好幾個項目裡） */
    if (!found || found % 2) throw new Error(`${stand} 出現 ${found} 次`);
  }
  return out;
}

export interface SlimFixture {
  zip: Uint8Array;
  /** 圖片 → ZIP 裡的檔名 */
  names: Record<string, string>;
  data: Record<string, Uint8Array>;
  token: string;
  json: Record<string, unknown>;
}

/**
 * 壓小用的房間 ZIP：
 * - tiny：雜訊圖全部縮成幾十 px（只看結構的測試用，例如雙層 ZIP）；
 * - big：大張的雜訊 PNG（不透明）→ 轉 WebP；alpha：有透明的雜訊 PNG → 轉 WebP（有透明）；wide：長邊 2600 → 轉 WebP 時縮到 2400；
 * - small：小的 PNG → 未滿門檻；apng、gifAnim：動態圖不動；gifStill：一格的 GIF（未滿門檻）；
 * - unused：沒被引用 → 刪掉；memo（Shift_JIS 的「メモ.png」）：沒被引用 → 刪掉；
 * - snapOnly：只有快照用到 → 刪掉存檔時刪掉；
 * - custom：未知的類別（entities.customThing）用到 → 不動；text：螢幕面板的備註也寫到 → 不動；
 * - photo（e2e 傳進來的 JPEG）、webp（e2e 傳進來的靜態 WebP）；
 * - `.token`、Shift_JIS 的「説明.txt」原封不動；room.initialSavedata 指到存檔 save1。
 */
export async function slimRoomZip(
  extra: { photo?: Uint8Array; webp?: Uint8Array } = {},
  {
    big = [640, 480] as [number, number],
    wide = [2600, 64] as [number, number],
    tiny = false,
  }: { big?: [number, number]; wide?: [number, number]; tiny?: boolean } = {},
): Promise<SlimFixture> {
  /* tiny：所有雜訊圖都縮成幾十 px（只看結構、不看大小的測試用；結構與件數不變） */
  const [bw, bh] = tiny ? [32, 24] : big;
  const [ww, wh] = tiny ? [40, 4] : wide;
  const noise = tiny ? 16 : 300;
  const imgs: Record<string, { data: Uint8Array; ext: string; type: string }> = {
    big: { data: await noisePng(bw, bh, 7), ext: 'png', type: 'image/png' },
    alpha: {
      data: await noisePng(tiny ? 16 : 400, tiny ? 12 : 300, 8, true),
      ext: 'png',
      type: 'image/png',
    },
    wide: { data: await noisePng(ww, wh, 9), ext: 'png', type: 'image/png' },
    small: { data: await solidPng(48, 48, [40, 160, 60, 255]), ext: 'png', type: 'image/png' },
    apng: { data: new Uint8Array(await ballApng()), ext: 'png', type: 'image/png' },
    gifAnim: { data: animGif(), ext: 'gif', type: 'image/gif' },
    gifStill: { data: stillGif(), ext: 'gif', type: 'image/gif' },
    unused: { data: await solidPng(24, 24, [10, 200, 200, 255]), ext: 'png', type: 'image/png' },
    snapOnly: { data: await solidPng(30, 30, [200, 10, 10, 255]), ext: 'png', type: 'image/png' },
    custom: { data: await noisePng(noise, noise, 11), ext: 'png', type: 'image/png' },
    text: { data: await noisePng(noise, noise, 12), ext: 'png', type: 'image/png' },
  };
  if (extra.photo) imgs.photo = { data: extra.photo, ext: 'jpeg', type: 'image/jpeg' };
  if (extra.webp) imgs.webp = { data: extra.webp, ext: 'webp', type: 'image/webp' };
  const names: Record<string, string> = {};
  const data: Record<string, Uint8Array> = {};
  for (const [k, v] of Object.entries(imgs)) {
    names[k] = `${sha(v.data)}.${v.ext}`;
    data[k] = v.data;
  }
  const memo = await solidPng(20, 20, [1, 2, 3, 255]);
  names.memo = SJIS.memo.name;
  data.memo = memo;
  const json = {
    meta: { version: '1.1.0' },
    entities: {
      room: {
        name: '壓小測試',
        backgroundUrl: names.big,
        foregroundUrl: names.alpha,
        fieldWidth: 20,
        fieldHeight: 12,
        initialSavedata: 'save1',
        markers: {
          m1: { x: 0, y: 0, z: 1, width: 2, height: 2, imageUrl: names.small, text: '' },
        },
      },
      items: {
        i1: { x: 1, y: 1, z: 2, width: 2, height: 2, imageUrl: names.apng, memo: '' },
        i2: { x: 2, y: 1, z: 3, width: 2, height: 2, imageUrl: names.gifAnim, memo: '' },
        i3: {
          x: 3,
          y: 1,
          z: 4,
          width: 2,
          height: 2,
          imageUrl: names.text,
          memo: `備註：${names.text}`,
        },
        i4: { x: 4, y: 1, z: 5, width: 4, height: 1, imageUrl: names.wide, memo: '' },
        ...(extra.photo
          ? { i5: { x: 5, y: 1, z: 6, width: 4, height: 3, imageUrl: names.photo, memo: '' } }
          : {}),
        ...(extra.webp
          ? { i6: { x: 6, y: 1, z: 7, width: 2, height: 2, imageUrl: names.webp, memo: '' } }
          : {}),
      },
      characters: {
        c1: {
          name: '艾琳',
          iconUrl: names.gifStill,
          faces: [{ label: '笑', iconUrl: names.gifStill }],
        },
      },
      scenes: {
        s1: { name: '場景一', backgroundUrl: names.big, foregroundUrl: null, markers: {} },
      },
      effects: {},
      notes: {},
      decks: {},
      savedatas: { save1: { name: '開場', data: { room: { backgroundUrl: names.big } } } },
      snapshots: { snap1: { name: '快照', items: { x: { imageUrl: names.snapOnly } } } },
      customThing: { a: { pic: names.custom } },
    },
    resources: Object.fromEntries(
      Object.entries(imgs).map(([k, v]) => [names[k], { type: v.type }]),
    ),
  };
  const token = `0.${'cd'.repeat(32)}`;
  const entries = [
    { name: '__data.json', data: JSON.stringify(json) },
    { name: '.token', data: token },
    ...Object.keys(imgs).map((k) => ({ name: names[k], data: data[k] })),
    { name: `${SJIS.memo.stand}.png`, data: memo },
    { name: `${SJIS.readme.stand}.txt`, data: 'readme' },
  ];
  const zip = patchNames(zipFiles(entries, { mtime: new Date(2026, 0, 1) }), [
    SJIS.memo,
    SJIS.readme,
  ]);
  return { zip, names, data, token, json };
}

/**
 * BOOTH 式的雙層 ZIP：外層有 Shift_JIS 的「説明.txt」與兩個房間 ZIP（「部屋データ.zip」與 room-b/second.zip），
 * 另外一個不是房間的 ZIP（images.zip）。
 */
export async function bundleZip(roomA: Uint8Array, roomB: Uint8Array): Promise<Uint8Array> {
  const images = zipFiles([{ name: 'a.png', data: await solidPng(8, 8, [1, 1, 1, 255]) }], {
    mtime: new Date(2026, 0, 1),
  });
  return patchNames(
    zipFiles(
      [
        { name: `${SJIS.readme.stand}.txt`, data: 'readme' },
        { name: `${SJIS.roomA.stand}.zip`, data: roomA },
        { name: 'room-b/', data: new Uint8Array(0) },
        { name: 'room-b/second.zip', data: roomB },
        { name: 'images.zip', data: images },
        { name: '__MACOSX/._second.zip', data: 'junk' },
      ],
      { mtime: new Date(2026, 0, 1), level: 0 },
    ),
    [SJIS.readme, SJIS.roomA],
  );
}

/**
 * 檔名是 Shift_JIS（沒有 UTF-8 旗標）的房間 ZIP：背景「背景.png」與螢幕面板的「立ち絵.png」由房間資料以檔名引用，
 * 另有「説明.txt」與一張 SHA-256 檔名的圖（ASCII）。房間資料本身是 UTF-8 的 JSON。
 */
export async function sjisRoomZip(): Promise<{ zip: Uint8Array; token: string; hashName: string }> {
  const bg = await solidPng(48, 48, [30, 60, 90, 255]);
  const tachie = await solidPng(24, 48, [200, 120, 80, 255]);
  const icon = await solidPng(24, 24, [10, 200, 10, 255]);
  const hashName = `${sha(icon)}.png`;
  const json = {
    meta: { version: '1.1.0' },
    entities: {
      room: {
        name: '日文檔名',
        backgroundUrl: SJIS.bg.name,
        foregroundUrl: null,
        fieldWidth: 8,
        fieldHeight: 8,
        markers: {},
      },
      items: {
        i1: { x: 0, y: 0, z: 1, width: 1, height: 2, imageUrl: SJIS.tachie.name, memo: '' },
      },
      characters: { c1: { name: '艾琳', iconUrl: hashName } },
    },
    resources: {
      [SJIS.bg.name]: { type: 'image/png' },
      [SJIS.tachie.name]: { type: 'image/png' },
      [hashName]: { type: 'image/png' },
    },
  };
  const token = `0.${'ef'.repeat(32)}`;
  const zip = patchNames(
    zipFiles(
      [
        { name: '__data.json', data: JSON.stringify(json) },
        { name: '.token', data: token },
        { name: `${SJIS.bg.stand}.png`, data: bg },
        { name: `${SJIS.tachie.stand}.png`, data: tachie },
        { name: hashName, data: icon },
        { name: `${SJIS.readme.stand}.txt`, data: 'readme' },
      ],
      { mtime: new Date(2026, 0, 1) },
    ),
    [SJIS.bg, SJIS.tachie, SJIS.readme],
  );
  return { zip, token, hashName };
}

/** 只有圖片的 ZIP（不是房間），資料夾與檔名是 Shift_JIS：「角色/」「角色/立ち絵.png」「説明.txt」 */
export async function sjisImagesZip(): Promise<Uint8Array> {
  return patchNames(
    zipFiles(
      [
        { name: `${SJIS.folder.stand}/`, data: new Uint8Array(0) },
        {
          name: `${SJIS.folder.stand}/${SJIS.tachie.stand}.png`,
          data: await solidPng(24, 48, [200, 120, 80, 255]),
        },
        { name: `${SJIS.readme.stand}.txt`, data: 'readme' },
      ],
      { mtime: new Date(2026, 0, 1) },
    ),
    [SJIS.folder, SJIS.tachie, SJIS.readme],
  );
}
