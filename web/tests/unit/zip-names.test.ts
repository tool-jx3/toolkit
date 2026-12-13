import { describe, expect, it } from 'vitest';
import {
  decodeZipFileName,
  readZipNames,
  unzipFiles,
  zipBlobs,
  zipFiles,
  zipNameFixes,
} from '@/core/files';

/** Shift_JIS 的「部屋データ.zip」「説明.txt」（日本的 Windows 內建壓縮寫出來的位元組） */
const SJIS_ROOM = [0x95, 0x94, 0x89, 0xae, 0x83, 0x66, 0x81, 0x5b, 0x83, 0x5e];
const SJIS_README = [0x90, 0xe0, 0x96, 0xbe];

/** 改掉 zipFiles 寫的檔名（同長度）並清掉 UTF-8 旗標：模擬沒有旗標的 ZIP */
function withRawName(zip: Uint8Array, placeholder: string, raw: number[]): Uint8Array {
  const out = zip.slice();
  const ph = new TextEncoder().encode(placeholder);
  expect(ph.length).toBe(raw.length);
  let found = 0;
  for (let i = 0; i + ph.length <= out.length; i++) {
    if (ph.every((b, k) => out[i + k] === b)) {
      out.set(raw, i);
      found++;
    }
  }
  expect(found).toBe(2);
  return out;
}

describe('ZIP 的檔名（中央目錄）', () => {
  it('沒有 UTF-8 旗標的 Shift_JIS 檔名讀得出來；raw 對得上 unzipFiles 的名字', () => {
    const zip = withRawName(
      withRawName(
        zipFiles(
          [
            { name: 'AAAAAAAAAA.zip', data: 'inner' },
            { name: 'BBBB.txt', data: 'readme' },
            { name: '說明/角色.png', data: 'x' },
          ],
          { mtime: new Date(2026, 0, 1) },
        ),
        'AAAAAAAAAA',
        SJIS_ROOM,
      ),
      'BBBB',
      SJIS_README,
    );
    const names = readZipNames(zip);
    expect(names.map((n) => n.name)).toEqual(['部屋データ.zip', '説明.txt', '說明/角色.png']);
    expect(names.map((n) => n.utf8)).toEqual([false, false, true]);
    expect(names.map((n) => n.size)).toEqual([5, 6, 1]);
    const fflate = unzipFiles(zip).map((e) => e.name);
    expect(names.map((n) => n.raw)).toEqual(fflate);
    const fixes = zipNameFixes(zip);
    expect(fixes.size).toBe(2);
    expect(fixes.get(fflate[0])).toBe('部屋データ.zip');
    expect(fixes.has('說明/角色.png')).toBe(false);
  });

  it('沒有旗標但其實是 UTF-8 的照 UTF-8；ASCII 照原樣；資料夾項目', () => {
    expect(decodeZipFileName(new TextEncoder().encode('角色/a.png'), false)).toBe('角色/a.png');
    expect(decodeZipFileName(new TextEncoder().encode('a/b.png'), false)).toBe('a/b.png');
    const zip = zipFiles([{ name: 'dir/', data: new Uint8Array(0) }], {
      mtime: new Date(2026, 0, 1),
    });
    expect(readZipNames(zip)).toEqual([
      { raw: 'dir/', name: 'dir/', utf8: false, size: 0, directory: true },
    ]);
  });

  it('ZIP64（zipBlobs 調低門檻寫出來的）：名字、大小照樣讀得出來', async () => {
    const big = new Uint8Array(300).fill(7);
    const zip = new Uint8Array(
      await (
        await zipBlobs(
          [
            { name: '大檔.bin', data: new Blob([big]) },
            { name: 'b.txt', data: new Blob(['hi']) },
          ],
          { mtime: new Date(2026, 0, 1), zip64From: 1 },
        )
      ).arrayBuffer(),
    );
    expect(readZipNames(zip).map((n) => [n.name, n.size, n.utf8])).toEqual([
      ['大檔.bin', 300, true],
      ['b.txt', 2, false],
    ]);
  });

  it('不是 ZIP 時丟錯；zipNameFixes 回傳空的對照', () => {
    expect(() => readZipNames(new Uint8Array([1, 2, 3]))).toThrow();
    expect(zipNameFixes(new Uint8Array(30)).size).toBe(0);
  });
});
