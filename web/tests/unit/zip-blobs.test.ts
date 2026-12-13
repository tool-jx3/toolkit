import { unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { ZIP_READ_CHUNK_BYTES, type ZipEntry, zipBlobs, zipFiles } from '@/core/files';
import { sameBytes } from '../helpers/frames';

const mtime = new Date(2026, 11, 10, 9, 30, 15);

/** 決定性的雜訊（CRC 不會碰巧一樣） */
function noise(length: number, seed: number): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(length);
  let x = seed >>> 0 || 1;
  for (let i = 0; i < length; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    out[i] = x & 0xff;
  }
  return out;
}

const bytesOf = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer());

/** 同一份內容：zipFiles（位元組）與 zipBlobs（Blob） */
function both(list: { name: string; data: Uint8Array<ArrayBuffer> }[]) {
  const entries: ZipEntry[] = list.map((e) => ({ name: e.name, data: e.data, level: 0 }));
  const blobs = list.map((e) => ({ name: e.name, data: new Blob([e.data]) }));
  return { entries, blobs };
}

describe('zipBlobs（不壓縮、內容不複製的 ZIP）', () => {
  it('和 zipFiles 的不壓縮輸出逐位元組相同（中文檔名、子資料夾、空檔、跨過讀取的段落）', async () => {
    const { entries, blobs } = both([
      { name: 'a_壓縮.pdf', data: noise(1000, 1) },
      { name: 'report.pdf', data: noise(ZIP_READ_CHUNK_BYTES * 2 + 3, 2) },
      { name: '角色/艾琳 (2).pdf', data: noise(17, 3) },
      { name: 'empty.pdf', data: new Uint8Array(0) },
    ]);
    const expected = zipFiles(entries, { level: 0, mtime });
    const zip = await zipBlobs(blobs, { mtime });
    expect(zip.type).toBe('application/zip');
    expect(zip.size).toBe(expected.length);
    expect(sameBytes(await bytesOf(zip), expected)).toBe(true);
  });

  it('沒有 stream() 的 Blob 改成一段一段 slice 來讀，結果相同', async () => {
    const { entries, blobs } = both([
      { name: 'a.pdf', data: noise(ZIP_READ_CHUNK_BYTES + 5, 11) },
      { name: 'b.pdf', data: noise(9, 12) },
    ]);
    for (const b of blobs) Object.defineProperty(b.data, 'stream', { value: undefined });
    const zip = await zipBlobs(blobs, { mtime });
    expect(sameBytes(await bytesOf(zip), zipFiles(entries, { level: 0, mtime }))).toBe(true);
  });

  it('沒有項目、開頭的「/」、預設的檔案時間也和 zipFiles 相同', async () => {
    expect(sameBytes(await bytesOf(await zipBlobs([], { mtime })), zipFiles([], { mtime }))).toBe(
      true,
    );
    const { entries, blobs } = both([{ name: '//x/y.pdf', data: noise(5, 4) }]);
    expect(
      sameBytes(
        await bytesOf(await zipBlobs(blobs, { mtime })),
        zipFiles(entries, { level: 0, mtime }),
      ),
    ).toBe(true);
    expect(Object.keys(unzipSync(await bytesOf(await zipBlobs(blobs))))).toEqual(['x/y.pdf']);
  });

  it('結果的內容就是原本的 Blob（不複製）：解開來和原檔相同', async () => {
    const a = noise(70_000, 5);
    const b = noise(3, 6);
    const files = unzipSync(
      await bytesOf(
        await zipBlobs([
          { name: '劇本_壓縮.pdf', data: new Blob([a]) },
          { name: 'b.pdf', data: new File([b], 'b.pdf') },
        ]),
      ),
    );
    expect(Object.keys(files)).toEqual(['劇本_壓縮.pdf', 'b.pdf']);
    expect(sameBytes(files['劇本_壓縮.pdf'], a)).toBe(true);
    expect(sameBytes(files['b.pdf'], b)).toBe(true);
  });

  it('檔名空的、重複的丟錯（同 zipFiles）', async () => {
    const one = new Blob(['1']);
    await expect(zipBlobs([{ name: '/', data: one }])).rejects.toThrow(/不可為空/);
    await expect(
      zipBlobs([
        { name: 'a.pdf', data: one },
        { name: '/a.pdf', data: one },
      ]),
    ).rejects.toThrow(/重複/);
  });

  it('ZIP64：調低門檻後所有項目與結尾都寫 ZIP64 的欄位，fflate 讀得回來', async () => {
    const a = noise(300, 7);
    const b = noise(40, 8);
    const zip = await bytesOf(
      await zipBlobs(
        [
          { name: '大檔.pdf', data: new Blob([a]) },
          { name: 'b.pdf', data: new Blob([b]) },
        ],
        { mtime, zip64From: 1 },
      ),
    );
    const view = new DataView(zip.buffer);
    /* 一般的結尾：數量 0xFFFF、目錄的大小與位置 0xFFFFFFFF；前面是 ZIP64 的定位與結尾 */
    const end = zip.length - 22;
    expect(view.getUint32(end, true)).toBe(0x06054b50);
    expect(view.getUint16(end + 8, true)).toBe(0xffff);
    expect(view.getUint32(end + 16, true)).toBe(0xffffffff);
    expect(view.getUint32(end - 20, true)).toBe(0x07064b50);
    const end64 = Number(view.getBigUint64(end - 12, true));
    expect(view.getUint32(end64, true)).toBe(0x06064b50);
    expect(Number(view.getBigUint64(end64 + 32, true))).toBe(2);
    /* 第一個本地檔頭：版本 4.5、大小 0xFFFFFFFF，ZIP64 的欄位放兩個大小 */
    expect(view.getUint16(4, true)).toBe(45);
    expect(view.getUint32(18, true)).toBe(0xffffffff);
    expect(view.getUint16(28, true)).toBe(20);
    const files = unzipSync(zip);
    expect(Object.keys(files)).toEqual(['大檔.pdf', 'b.pdf']);
    expect(sameBytes(files['大檔.pdf'], a)).toBe(true);
    expect(sameBytes(files['b.pdf'], b)).toBe(true);
  });

  it('ZIP64 只用在放不下的項目：前面的小檔照一般的寫法，位置超過的那一筆才在目錄寫 ZIP64', async () => {
    const a = noise(100, 9);
    const b = noise(100, 10);
    /* 門檻 120：a 的檔頭在 0、b 的在 30＋5＋100＝135（目錄要 ZIP64）；兩個的大小都放得下，本地檔頭都是一般的 */
    const zip = await bytesOf(
      await zipBlobs(
        [
          { name: 'a.pdf', data: new Blob([a]) },
          { name: 'b.pdf', data: new Blob([b]) },
        ],
        { mtime, zip64From: 120 },
      ),
    );
    const view = new DataView(zip.buffer);
    expect(view.getUint16(4, true)).toBe(20);
    expect(view.getUint16(28, true)).toBe(0);
    expect(view.getUint16(135 + 4, true)).toBe(20);
    expect(view.getUint32(135 + 18, true)).toBe(100);
    expect(view.getUint16(135 + 28, true)).toBe(0);
    /* 目錄從 270 開始：a 一般（46＋5），b 版本 4.5、位置 0xFFFFFFFF、ZIP64 的欄位 28 位元組 */
    expect(view.getUint32(270, true)).toBe(0x02014b50);
    expect(view.getUint16(270 + 6, true)).toBe(20);
    expect(view.getUint16(270 + 30, true)).toBe(0);
    expect(view.getUint32(321, true)).toBe(0x02014b50);
    expect(view.getUint16(321 + 6, true)).toBe(45);
    expect(view.getUint32(321 + 42, true)).toBe(0xffffffff);
    expect(view.getUint16(321 + 30, true)).toBe(28);
    expect(Number(view.getBigUint64(321 + 46 + 5 + 20, true))).toBe(135);
    const files = unzipSync(zip);
    expect(sameBytes(files['a.pdf'], a)).toBe(true);
    expect(sameBytes(files['b.pdf'], b)).toBe(true);
  });

  it('有給壓縮等級的項目以 DEFLATE 壓縮：和 zipFiles 每項各自的等級逐位元組相同，解得回來（2026-12-12）', async () => {
    const json = new TextEncoder().encode(JSON.stringify({ a: '房間'.repeat(500), b: [1, 2, 3] }));
    const img = noise(2000, 21);
    const entries: ZipEntry[] = [
      { name: '__data.json', data: json, level: 6 },
      { name: '.token', data: new TextEncoder().encode(`0.${'ab'.repeat(32)}`), level: 0 },
      { name: `${'c'.repeat(64)}.png`, data: img, level: 0 },
      { name: '空的.json', data: new Uint8Array(0), level: 9 },
    ];
    const expected = zipFiles(entries, { mtime });
    const zip = await zipBlobs(
      entries.map((e) => ({
        name: e.name,
        data: new Blob([e.data as Uint8Array<ArrayBuffer>]),
        level: e.level,
      })),
      { mtime },
    );
    const bytes = await bytesOf(zip);
    expect(sameBytes(bytes, expected)).toBe(true);
    const view = new DataView(bytes.buffer);
    expect(view.getUint16(8, true)).toBe(8);
    expect(view.getUint32(18, true)).toBeLessThan(json.length);
    expect(view.getUint32(22, true)).toBe(json.length);
    const files = unzipSync(bytes);
    expect(sameBytes(files['__data.json'], json)).toBe(true);
    expect(sameBytes(files[`${'c'.repeat(64)}.png`], img)).toBe(true);
  });

  it('壓縮的項目碰到 ZIP64：兩個大小依序放解開後、壓縮後的大小', async () => {
    const json = new TextEncoder().encode('x'.repeat(500));
    const zip = await bytesOf(
      await zipBlobs([{ name: 'a.json', data: new Blob([json]), level: 6 }], {
        mtime,
        zip64From: 1,
      }),
    );
    const view = new DataView(zip.buffer);
    expect(view.getUint16(8, true)).toBe(8);
    expect(view.getUint32(18, true)).toBe(0xffffffff);
    const extra = 30 + 'a.json'.length;
    expect(view.getUint16(extra, true)).toBe(1);
    expect(Number(view.getBigUint64(extra + 4, true))).toBe(500);
    expect(Number(view.getBigUint64(extra + 12, true))).toBeLessThan(500);
    expect(sameBytes(unzipSync(zip)['a.json'], json)).toBe(true);
  });
});
