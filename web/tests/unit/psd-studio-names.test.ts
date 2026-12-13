/**
 * psd-studio：ZIP 裡的 Shift_JIS 檔名（規格 F09、3.11.1、D14，2026-12-12）。
 * - `readRoomZipDecoded`：沒有 UTF-8 旗標的檔名照 Shift_JIS 解讀；有旗標或全部 ASCII 的和 `readRoomZip` 完全相同；
 * - 「下載成品」：房間資料裡用 Shift_JIS 檔名引用的圖照常改名、引用改好（以前引用與 resources 對不上 ZIP 裡的檔）；寫回的檔名是 UTF-8（加旗標），ASCII 的檔名不變；
 * - 只有圖片的 ZIP（圖片模式）：資料夾與檔名照解讀後的寫回；
 * - 以前存的作業（素材名稱是以前的讀法）還原時換成解讀後的名字。
 */
import { describe, expect, it } from 'vitest';
import { checkRoomZip, readRoomZip, readRoomZipDecoded } from '@/ccfolia';
import { readZipNames, unzipFiles, zipFiles } from '@/core/files';
import { defaultGlobalAdjust } from '@/tools/psd-studio/adjust';
import { type ExportAsset, type ExportJob, exportZip } from '@/tools/psd-studio/process';
import { deserializeWorkspace, type SavedSession, ZIP_FILE } from '@/tools/psd-studio/session';
import { roomZip, solidPng } from '../helpers/psdStudio';
import { patchNames, SJIS, sjisImagesZip, sjisRoomZip } from '../helpers/psdStudioSlim';

const OFF = { compress: false, targetBytes: 4_800_000, skip: true, compressStatic: false };
const mtime = new Date(2026, 0, 3).getTime();

function roomJob(read: ReturnType<typeof readRoomZip>, mode: ExportJob['mode']): ExportJob {
  return {
    mode,
    global: defaultGlobalAdjust(),
    output: OFF,
    assets: read.images.map(
      (img): ExportAsset => ({
        name: img.path,
        zipPath: img.path,
        bytes: img.data,
        asset: null,
        visible: true,
        plays: 0,
      }),
    ),
    zip: { entries: read.entries, dataPath: read.dataPath, json: read.json },
    mtime,
  };
}

describe('readRoomZipDecoded', () => {
  it('Shift_JIS 的檔名讀得出來：entries、images、資料檔都換成解讀後的名字', async () => {
    const fx = await sjisRoomZip();
    const read = readRoomZipDecoded(fx.zip);
    expect(read.isRoom).toBe(true);
    expect(read.dataPath).toBe('__data.json');
    expect(read.entries.map((e) => e.name)).toEqual([
      '__data.json',
      '.token',
      SJIS.bg.name,
      SJIS.tachie.name,
      fx.hashName,
      SJIS.readme.name,
    ]);
    expect(read.images.map((i) => i.path)).toEqual([SJIS.bg.name, SJIS.tachie.name, fx.hashName]);
    /* 以前的讀法（每個位元組一個字）是亂碼 */
    expect(readRoomZip(fx.zip).images[0].path).not.toBe(SJIS.bg.name);
  });

  it('兩個沒有旗標的檔名解讀後同名（Shift_JIS 與 UTF-8 位元組的「背景.png」）：後面那筆保留原本的名字', async () => {
    const png = await solidPng(4, 4, [1, 2, 3, 255]);
    const utf8 = [...new TextEncoder().encode('背景')];
    expect(utf8).toHaveLength(6);
    const zip = patchNames(
      zipFiles(
        [
          { name: `${SJIS.bg.stand}.png`, data: png },
          { name: 'QQQQQQ.png', data: png },
        ],
        { mtime: new Date(2026, 0, 1) },
      ),
      [SJIS.bg, { raw: utf8, stand: 'QQQQQQ' }],
    );
    const raw = readRoomZip(zip);
    const read = readRoomZipDecoded(zip);
    expect(read.entries.map((e) => e.name)).toEqual([SJIS.bg.name, raw.entries[1].name]);
    expect(read.images.map((i) => i.path)).toEqual([SJIS.bg.name, raw.images[1].path]);
    expect(new Set(read.entries.map((e) => e.name)).size).toBe(2);
  });

  it('有 UTF-8 旗標或全部 ASCII 的 ZIP：和 readRoomZip 完全相同', async () => {
    const fx = await roomZip();
    expect(readRoomZipDecoded(fx.zip)).toEqual(readRoomZip(fx.zip));
    const sub = await roomZip(undefined, '房間');
    expect(readRoomZipDecoded(sub.zip)).toEqual(readRoomZip(sub.zip));
  });
});

describe('下載成品：Shift_JIS 的檔名', () => {
  it('房間模式：引用 Shift_JIS 檔名的圖照常改名、引用改好；其他檔名寫成 UTF-8（加旗標）', async () => {
    const fx = await sjisRoomZip();
    const r = await exportZip(roomJob(readRoomZipDecoded(fx.zip), 'room'));
    const check = await checkRoomZip(r.bytes);
    expect(check.problems).toEqual([]);
    const out = unzipFiles(r.bytes);
    const json = JSON.parse(
      new TextDecoder().decode(out.find((e) => e.name === '__data.json')!.data),
    );
    expect(json.entities.room.backgroundUrl).toMatch(/^[0-9a-f]{64}\.png$/);
    expect(json.entities.items.i1.imageUrl).toMatch(/^[0-9a-f]{64}\.png$/);
    expect(Object.keys(json.resources)).not.toContain(SJIS.bg.name);
    const names = readZipNames(r.bytes);
    expect(names.find((n) => n.name === SJIS.readme.name)).toMatchObject({ utf8: true });
    expect(names.find((n) => n.name === '.token')).toMatchObject({ utf8: false });
    expect(new TextDecoder().decode(out.find((e) => e.name === '.token')!.data)).toBe(fx.token);
    /* 以前的讀法：引用對不上檔名，resources 列的圖不在 ZIP 裡、ZIP 裡多出沒列的圖 */
    const old = await exportZip(roomJob(readRoomZip(fx.zip), 'room'));
    const oldCheck = await checkRoomZip(old.bytes);
    expect(oldCheck.problems.map((p) => p.code)).toEqual(['missing-image', 'orphan-image']);
  });

  it('只有圖片的 ZIP（圖片模式）：資料夾、檔名照解讀後的寫回', async () => {
    const zip = await sjisImagesZip();
    const read = readRoomZipDecoded(zip);
    expect(read.isRoom).toBe(false);
    expect(read.images.map((i) => i.path)).toEqual([`${SJIS.folder.name}/${SJIS.tachie.name}`]);
    const r = await exportZip(roomJob(read, 'image'));
    const names = readZipNames(r.bytes);
    expect(names.map((n) => [n.name, n.utf8])).toEqual([
      [`${SJIS.folder.name}/`, true],
      [`${SJIS.folder.name}/${SJIS.tachie.name}`, true],
      [SJIS.readme.name, true],
    ]);
  });
});

describe('還原以前存的作業', () => {
  it('素材名稱是以前的讀法（每個位元組一個字）：換成解讀後的名字，圖片照樣找得到', async () => {
    const fx = await sjisRoomZip();
    const oldRead = readRoomZip(fx.zip);
    const session: SavedSession = {
      version: 1,
      mode: 'room',
      origin: 'room',
      roomJson: oldRead.json,
      psd: null,
      selectedId: 'a1',
      tab: 'layout',
      camera: { x: 0, y: 0, zoom: 1 },
      hasZip: true,
      dataPath: oldRead.dataPath,
      assets: oldRead.images.map((img, i) => ({
        id: `a${i + 1}`,
        name: img.path,
        label: img.path,
        inZip: true,
        zipIntact: true,
        width: 1,
        height: 1,
        apng: false,
        frames: 1,
        delays: [0],
        plays: 0,
        layer: null,
        visible: true,
        solo: false,
        adjust: null,
        loopMode: 'global',
        loopCount: 1,
        rev: 0,
        file: null,
        mask: null,
      })),
      savedAt: 0,
    };
    const r = await deserializeWorkspace(session, async (name) =>
      name === ZIP_FILE ? fx.zip : undefined,
    );
    expect(r.missing).toEqual([]);
    expect(r.workspace.assets?.map((a) => [a.name, a.label])).toEqual([
      [SJIS.bg.name, SJIS.bg.name],
      [SJIS.tachie.name, SJIS.tachie.name],
      [fx.hashName, fx.hashName],
    ]);
    expect(r.workspace.zip?.entries.map((e) => e.name)).toContain(SJIS.readme.name);
  });
});
