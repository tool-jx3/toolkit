/**
 * psd-studio 房間 ZIP 的壓小（F120～F130、3.11）：引用的判斷、存檔、判定、改名、輸出的 ZIP 讀得回來（checkRoomZip）。
 * Node 沒有瀏覽器的 WebP 編碼：換成假的編碼器（大小＝(寬＋高) ÷ 4＋20 的 RIFF／WEBP 檔頭）。真的 WebP 在 e2e。
 */
import { describe, expect, it, vi } from 'vitest';
import { checkRoomZip, findNestedRoomZips, readRoomZip, readRoomZipDecoded } from '@/ccfolia';
import { type ZipEntry, zipFiles } from '@/core/files';
import { defaultAssetAdjust, defaultGlobalAdjust } from '@/tools/psd-studio/adjust';
import { slimZipName } from '@/tools/psd-studio/naming';
import {
  DEFAULT_SLIM_OPTIONS,
  dropRoomSaves,
  fitLongEdge,
  imageKindOf,
  roomImageUsage,
  type SlimAsset,
  type SlimDeps,
  type SlimJob,
  type SlimOptions,
  type SlimResult,
  sanitizeSlimOptions,
  slimRoomZip,
} from '@/tools/psd-studio/slim';
import { importRoomZip } from '@/tools/room-zip/roomImport';
import { ballApng, sha } from '../helpers/psdStudio';
import {
  animGif,
  bundleZip,
  noisePng,
  SJIS,
  slimRoomZip as slimFixture,
  stillGif,
} from '../helpers/psdStudioSlim';

/** 假的 WebP：RIFF＋WEBP 的檔頭，長度＝(寬＋高) ÷ 4＋20（比原圖小）；記下每次的參數 */
function fakeWebp(log: { w: number; h: number; q: number; alpha: boolean }[] = []): SlimDeps {
  return {
    webpSupported: async () => true,
    encodeWebp: async (rgba, w, h, q) => {
      let alpha = false;
      for (let i = 3; i < rgba.length; i += 4) if (rgba[i] < 255) alpha = true;
      log.push({ w, h, q, alpha });
      const out = new Uint8Array(Math.round((w + h) / 4) + 20);
      out.set([0x52, 0x49, 0x46, 0x46], 0);
      new DataView(out.buffer).setUint32(4, out.length - 8, true);
      out.set([0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x4c], 8);
      out[out.length - 1] = (w * 7 + h) & 0xff;
      /* 內容不同的圖得到不同的檔（像素的第一個值） */
      out[16] = rgba[0];
      return out;
    },
  };
}

const output = { compress: true, targetBytes: 4_800_000, skip: true, compressStatic: false };

function jobFor(
  zip: Uint8Array,
  options: Partial<SlimOptions> = {},
  assets: (a: SlimAsset) => SlimAsset = (a) => a,
): SlimJob {
  const read = readRoomZipDecoded(zip);
  return {
    zip: { entries: read.entries, dataPath: read.dataPath, json: read.json },
    global: defaultGlobalAdjust(),
    output,
    assets: read.images.map((img) =>
      assets({
        zipPath: img.path,
        bytes: img.data,
        adjust: null,
        visible: true,
        modified: false,
        plays: 0,
      }),
    ),
    options: { ...DEFAULT_SLIM_OPTIONS, ...options },
  };
}

/** 輸出 → 位元組（原封不動的項目從原 ZIP 拿） */
function pack(job: SlimJob, r: SlimResult): Uint8Array {
  const entries: ZipEntry[] = r.out.map((e) =>
    'data' in e
      ? { name: e.name, data: e.data, level: e.level ?? 0 }
      : { name: e.name, data: job.zip.entries[e.from].data, level: 0 },
  );
  return zipFiles(entries, { mtime: new Date(2026, 0, 2) });
}

const rowOf = (r: SlimResult, name: string) => r.rows.find((x) => x.name === name)!;

describe('壓小：選項與小工具', () => {
  it('選項整理成合法的值；長邊上限只縮不放大', () => {
    expect(sanitizeSlimOptions(undefined)).toEqual(DEFAULT_SLIM_OPTIONS);
    expect(DEFAULT_SLIM_OPTIONS).toEqual({
      dropUnused: true,
      webp: '300k',
      maxEdge: 2400,
      dropSaves: false,
    });
    expect(
      sanitizeSlimOptions({ webp: 'x' as never, maxEdge: 1000 as never, dropSaves: 1 as never }),
    ).toEqual({ ...DEFAULT_SLIM_OPTIONS, dropSaves: true });
    expect(fitLongEdge(2600, 64, 2400)).toEqual({ width: 2400, height: 59 });
    expect(fitLongEdge(1000, 3000, 1920)).toEqual({ width: 640, height: 1920 });
    expect(fitLongEdge(800, 600, 2400)).toEqual({ width: 800, height: 600 });
    expect(fitLongEdge(5000, 10, 0)).toEqual({ width: 5000, height: 10 });
    expect(slimZipName('部屋/data', 'ccfolia_room')).toBe('部屋_data_slim.zip');
  });

  it('圖片的種類看檔頭：APNG（2 格以上）、GIF 動畫、動態 WebP、靜態', async () => {
    expect(imageKindOf(new Uint8Array(await ballApng()))).toEqual({ kind: 'apng', frames: 6 });
    expect(imageKindOf(await noisePng(4, 4, 1))).toEqual({ kind: 'png', frames: 1 });
    expect(imageKindOf(animGif())).toEqual({ kind: 'gif-anim', frames: 2 });
    expect(imageKindOf(stillGif())).toEqual({ kind: 'gif', frames: 1 });
    const vp8x = new Uint8Array(30);
    vp8x.set([0x52, 0x49, 0x46, 0x46, 22, 0, 0, 0, 0x57, 0x45, 0x42, 0x50], 0);
    vp8x.set([0x56, 0x50, 0x38, 0x58, 10, 0, 0, 0, 0x02], 12);
    expect(imageKindOf(vp8x).kind).toBe('webp-anim');
    vp8x[20] = 0;
    expect(imageKindOf(vp8x).kind).toBe('webp');
    expect(imageKindOf(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])).kind).toBe('jpeg');
    expect(imageKindOf(new Uint8Array([1, 2, 3])).kind).toBe('unknown');
  });

  it('引用的判斷：圖片欄位裡的就是「認得的」；文字、未知類別、鍵、大小寫不同、一個值提到兩張 → 不動', () => {
    const h = (c: string) => c.repeat(64);
    const json = {
      entities: {
        room: { backgroundUrl: `${h('a')}.png`, markers: { m: { imageUrl: `./${h('b')}.webp` } } },
        items: {
          i: { imageUrl: `${h('c')}.png`, memo: `看 ${h('c')}.png` },
          j: { imageUrl: `${h('d')}.PNG` },
          k: { imageUrl: `${h('e')}.png ${h('f')}.png` },
        },
        snapshots: { s: { items: { x: { imageUrl: `${h('g')}.png` } } } },
        mystery: { z: { imageUrl: `${h('1')}.png` } },
      },
      resources: { [`${h('9')}.png`]: { type: 'image/png' } },
      [`${h('8')}.png`]: 'key',
    };
    const paths = ['a', 'b', 'c', 'd', 'e', 'f', 'g', '1', '9', '8', '7'].map(
      (c) => `${h(c)}.${c === 'b' ? 'webp' : 'png'}`,
    );
    const u = roomImageUsage(json, paths);
    expect([...u.values()]).toEqual([
      'known',
      'known',
      'other',
      'other',
      'other',
      'other',
      'known',
      'other',
      'none',
      'other',
      'none',
    ]);
    expect(roomImageUsage(json, paths, { skipSaves: true }).get(paths[6])).toBe('none');
  });

  it('刪掉存檔：兩類換成空物件、initialSavedata 指到刪掉的那筆才改成 null', () => {
    const json = {
      entities: {
        room: { initialSavedata: 's1' },
        savedatas: { s1: {}, s2: {} },
        snapshots: { n1: {} },
      },
    };
    expect(dropRoomSaves(json)).toEqual({ snapshots: 1, savedatas: 2, initialCleared: true });
    expect(json.entities).toEqual({
      room: { initialSavedata: null },
      savedatas: {},
      snapshots: {},
    });
    const other = { entities: { room: { initialSavedata: 'nope' }, savedatas: { s1: {} } } };
    expect(dropRoomSaves(other).initialCleared).toBe(false);
    expect(other.entities.room.initialSavedata).toBe('nope');
    expect(other.entities).not.toHaveProperty('snapshots');
  });
});

describe('壓小：整個房間 ZIP', () => {
  it('預設選項：判定、改名、引用與 resources 跟著改、.token 與其他檔原封不動，checkRoomZip 通過', async () => {
    const fx = await slimFixture();
    const job = jobFor(fx.zip);
    const log: { w: number; h: number; q: number; alpha: boolean }[] = [];
    const r = await slimRoomZip(job, undefined, undefined, fakeWebp(log));
    expect(r.webp).toBe(true);
    const verdicts = Object.fromEntries(
      Object.entries(fx.names).map(([k, n]) => [k, rowOf(r, n).verdict]),
    );
    expect(verdicts).toEqual({
      big: 'webp',
      alpha: 'webp',
      wide: 'webp',
      small: 'small',
      apng: 'animated',
      gifAnim: 'animated',
      gifStill: 'small',
      unused: 'unused',
      snapOnly: 'small',
      custom: 'protected',
      text: 'protected',
      memo: 'unused',
    });
    expect(rowOf(r, '.token').verdict).toBe('other');
    expect(rowOf(r, SJIS.readme.name)).toMatchObject({ verdict: 'other', before: 6, after: 6 });
    expect(rowOf(r, '__data.json')).toMatchObject({ verdict: 'data', renamed: 3, saves: null });
    /* WebP：不透明 0.85、有透明 0.88；長邊 2600 → 2400 */
    expect(log).toEqual([
      { w: 640, h: 480, q: 0.85, alpha: false },
      { w: 400, h: 300, q: 0.88, alpha: true },
      { w: 2400, h: 59, q: 0.85, alpha: false },
    ]);
    expect(rowOf(r, fx.names.wide)).toMatchObject({
      size: { width: 2600, height: 64 },
      outSize: { width: 2400, height: 59 },
    });
    /* 輸出的 ZIP */
    const out = pack(job, r);
    const check = await checkRoomZip(out);
    expect(check.problems).toEqual([]);
    const back = readRoomZip(out);
    const byName = new Map(back.entries.map((e) => [e.name, e.data]));
    expect(new TextDecoder().decode(byName.get('.token'))).toBe(fx.token);
    expect(new TextDecoder().decode(byName.get(SJIS.readme.name))).toBe('readme');
    const raw = new TextDecoder().decode(byName.get('__data.json'));
    expect(raw).not.toContain('\n');
    const json = JSON.parse(raw);
    const bg = json.entities.room.backgroundUrl as string;
    expect(bg).toMatch(/^[0-9a-f]{64}\.webp$/);
    expect(bg).toBe(`${sha(byName.get(bg)!)}.webp`);
    expect(json.entities.scenes.s1.backgroundUrl).toBe(bg);
    expect(json.entities.savedatas.save1.data.room.backgroundUrl).toBe(bg);
    expect(json.resources[bg]).toEqual({ type: 'image/webp' });
    expect(json.resources).not.toHaveProperty(fx.names.big);
    expect(json.resources).not.toHaveProperty(fx.names.unused);
    /* 不動的：原名、原內容 */
    for (const k of ['small', 'apng', 'gifAnim', 'gifStill', 'snapOnly', 'custom', 'text']) {
      expect(byName.get(fx.names[k]), k).toEqual(fx.data[k]);
    }
    expect(json.entities.items.i3.memo).toBe(`備註：${fx.names.text}`);
    expect(json.entities.customThing.a.pic).toBe(fx.names.custom);
    expect(json.entities.room.initialSavedata).toBe('save1');
    /* 刪掉的不在 ZIP 裡；ZIP 內的順序照原本的 */
    expect(byName.has(fx.names.unused)).toBe(false);
    expect(byName.has(SJIS.memo.name)).toBe(false);
    expect(back.entries[0].name).toBe('__data.json');
    expect(back.entries[1].name).toBe('.token');
    /* 其他欄位不變 */
    const orig = structuredClone(fx.json) as typeof json;
    expect({
      ...json,
      resources: null,
      entities: { ...json.entities, room: null, scenes: null, items: null, savedatas: null },
    }).toEqual({
      ...orig,
      resources: null,
      entities: { ...orig.entities, room: null, scenes: null, items: null, savedatas: null },
    });
  });

  it('壓小後的 ZIP 用 room-zip 的「讀入房間 ZIP」讀得回來：沒有找不到的圖、圖片都認得', async () => {
    const fx = await slimFixture();
    const job = jobFor(fx.zip, { dropSaves: true });
    const out = pack(job, await slimRoomZip(job, undefined, undefined, fakeWebp()));
    const before = await importRoomZip(fx.zip, { fileName: 'room.zip' });
    const after = await importRoomZip(out, { fileName: 'room_slim.zip' });
    expect(after.report.lost.missing).toEqual([]);
    expect(after.report.lost.images).toEqual([]);
    expect(after.report.roomName).toBe('壓小測試');
    /* 素材少了刪掉的三張（沒被引用的兩張、只有快照用到的一張）；其他件數相同 */
    expect(after.report.counts.materials).toBe(before.report.counts.materials - 3);
    expect({ ...after.report.counts, materials: 0 }).toEqual({
      ...before.report.counts,
      materials: 0,
    });
  });

  it('刪掉存檔：只有快照用到的圖也刪掉；initialSavedata 改成 null', async () => {
    const fx = await slimFixture();
    const job = jobFor(fx.zip, { dropSaves: true });
    const r = await slimRoomZip(job, undefined, undefined, fakeWebp());
    expect(rowOf(r, fx.names.snapOnly)).toMatchObject({
      verdict: 'unused',
      savesOnly: true,
      after: 0,
    });
    expect(rowOf(r, '__data.json').saves).toEqual({
      snapshots: 1,
      savedatas: 1,
      initialCleared: true,
    });
    const out = pack(job, r);
    expect((await checkRoomZip(out)).problems).toEqual([]);
    const json = readRoomZip(out).json as {
      entities: Record<string, Record<string, unknown>>;
    };
    expect(json.entities.savedatas).toEqual({});
    expect(json.entities.snapshots).toEqual({});
    expect(json.entities.room.initialSavedata).toBeNull();
  });

  it('不刪沒被引用的圖、門檻「全部」、不限長邊：沒被引用的照樣轉、不加進 resources', async () => {
    const fx = await slimFixture();
    const job = jobFor(fx.zip, { dropUnused: false, webp: 'all', maxEdge: 0 });
    const log: { w: number; h: number; q: number; alpha: boolean }[] = [];
    const r = await slimRoomZip(job, undefined, undefined, fakeWebp(log));
    expect(rowOf(r, fx.names.unused)).toMatchObject({ verdict: 'webp', unused: true });
    expect(rowOf(r, fx.names.small).verdict).toBe('webp');
    expect(rowOf(r, fx.names.wide).outSize).toEqual({ width: 2600, height: 64 });
    expect(log.some((l) => l.w === 2600)).toBe(true);
  });

  it('不轉、這個環境不能編 WebP、轉了沒有變小：保留原檔與原名', async () => {
    const fx = await slimFixture();
    const off = await slimRoomZip(
      jobFor(fx.zip, { webp: 'off' }),
      undefined,
      undefined,
      fakeWebp(),
    );
    expect(rowOf(off, fx.names.big).verdict).toBe('no-convert');
    expect(off.webp).toBe(false);
    const none = await slimRoomZip(jobFor(fx.zip), undefined, undefined, {
      webpSupported: async () => false,
      encodeWebp: async () => {
        throw new Error('x');
      },
    });
    expect(rowOf(none, fx.names.big).verdict).toBe('no-webp');
    const big = await slimRoomZip(jobFor(fx.zip), undefined, undefined, {
      webpSupported: async () => true,
      encodeWebp: async () => new Uint8Array(5_000_000),
    });
    expect(rowOf(big, fx.names.big)).toMatchObject({ verdict: 'larger', outName: fx.names.big });
    expect(rowOf(big, '__data.json').renamed).toBe(0);
  });

  it('調色與隱藏：有調色的靜態圖先套用、APNG 照下載成品的規則；隱藏的不動', async () => {
    const fx = await slimFixture();
    const job = jobFor(fx.zip, { webp: 'off' }, (a) =>
      a.zipPath === fx.names.small
        ? { ...a, adjust: { ...defaultAssetAdjust(), hue: 90 } }
        : a.zipPath === fx.names.apng
          ? { ...a, adjust: { ...defaultAssetAdjust(), brightness: 30 } }
          : a.zipPath === fx.names.big
            ? { ...a, visible: false }
            : a,
    );
    const r = await slimRoomZip(job, undefined, undefined, fakeWebp());
    expect(rowOf(r, fx.names.small)).toMatchObject({ verdict: 'recolor', recolored: true });
    expect(rowOf(r, fx.names.small).outName).toMatch(/^[0-9a-f]{64}\.png$/);
    expect(rowOf(r, fx.names.apng)).toMatchObject({ verdict: 'recolor', kind: 'apng', frames: 6 });
    expect(rowOf(r, fx.names.big)).toMatchObject({ verdict: 'hidden', outName: fx.names.big });
    expect((await checkRoomZip(pack(job, r))).problems).toEqual([]);
  });

  it('資料夾裡、不是雜湊檔名的圖（PNG、JPEG）轉成 WebP：改名、引用改好，resources 的鍵（檔名或路徑）與 type 一起改', async () => {
    /* Node 不能解碼 JPEG：換成假的解碼（64 × 48）；PNG 照常用純 JavaScript 解碼 */
    /* 每張解碼成不同的單色（第 n 張的值是 n × 40），轉出來的 WebP 才不會因為內容相同而合併 */
    let seq = 0;
    vi.stubGlobal('createImageBitmap', async () => ({
      width: 64,
      height: 48,
      shade: ++seq * 40,
      close() {},
    }));
    vi.stubGlobal(
      'OffscreenCanvas',
      class {
        shade = 0;
        getContext() {
          return {
            drawImage: (b: { shade: number }) => {
              this.shade = b.shade;
            },
            getImageData: (_x: number, _y: number, w: number, h: number) => ({
              data: new Uint8ClampedArray(w * h * 4).fill(this.shade),
            }),
          };
        }
      },
    );
    try {
      const png = await noisePng(400, 300, 21);
      const fakeJpeg = (n: number) => {
        const b = new Uint8Array(400_000);
        b.set([0xff, 0xd8, 0xff, 0xe0, n]);
        return b;
      };
      const json = {
        meta: { version: '1.1.0' },
        entities: {
          room: { backgroundUrl: 'assets/pics/子.png', markers: {} },
          items: {
            i1: { imageUrl: 'assets/pics/photo.jpg' },
            i2: { imageUrl: 'assets/pics/寫真.jpeg' },
          },
        },
        resources: {
          'assets/pics/子.png': { type: 'image/png' },
          'photo.jpg': { type: 'image/jpeg' },
          'assets/pics/寫真.jpeg': { type: 'image/jpeg' },
        },
      };
      const zip = zipFiles(
        [
          { name: '__data.json', data: JSON.stringify(json) },
          { name: 'assets/pics/子.png', data: png },
          { name: 'assets/pics/photo.jpg', data: fakeJpeg(1) },
          { name: 'assets/pics/寫真.jpeg', data: fakeJpeg(2) },
        ],
        { mtime: new Date(2026, 0, 1) },
      );
      const job = jobFor(zip);
      const r = await slimRoomZip(job, undefined, undefined, fakeWebp());
      for (const n of ['assets/pics/子.png', 'assets/pics/photo.jpg', 'assets/pics/寫真.jpeg'])
        expect(rowOf(r, n).verdict, n).toBe('webp');
      const out = readRoomZip(pack(job, r));
      const files = out.images.map((i) => i.path);
      expect(files).toHaveLength(3);
      for (const f of files) expect(f).toMatch(/^assets\/pics\/[0-9a-f]{64}\.webp$/);
      const data = out.json as typeof json;
      const [bg, p1, p2] = files;
      expect(data.entities.room.backgroundUrl).toBe(bg);
      expect(data.entities.items.i1.imageUrl).toBe(p1);
      expect(data.entities.items.i2.imageUrl).toBe(p2);
      expect(data.resources).toEqual({
        [bg]: { type: 'image/webp' },
        [p1.split('/').pop()!]: { type: 'image/webp' },
        [p2]: { type: 'image/webp' },
      });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('雙層 ZIP：外層的 Shift_JIS 檔名讀得出來、只列房間 ZIP（不是房間的、__MACOSX 不列）', async () => {
    const a = await slimFixture({}, { tiny: true });
    const b = await slimFixture({}, { tiny: true, big: [64, 64] });
    const outer = await bundleZip(a.zip, b.zip);
    const read = readRoomZip(outer);
    expect(read.isRoom).toBe(false);
    const nested = findNestedRoomZips(read.entries, outer);
    expect(nested.map((n) => [n.path, n.name])).toEqual([
      [SJIS.roomA.name, SJIS.roomA.name],
      ['room-b/second.zip', 'second.zip'],
    ]);
    expect(nested[0].counts).toEqual({ items: 4, images: 12, scenes: 1, characters: 1, saves: 2 });
    expect(nested[0].bytes).toEqual(a.zip);
    /* 不給外層的位元組時用 fflate 讀到的名字 */
    expect(findNestedRoomZips(read.entries)[0].path).not.toBe(SJIS.roomA.name);
  });
});
