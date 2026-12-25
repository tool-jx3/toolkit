import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { indexZip } from '@/core/files/zipIndex';

const blobOf = (b: Uint8Array) => new Blob([b as Uint8Array<ArrayBuffer>]);
const text = (b: Uint8Array) => new TextDecoder().decode(b);

describe('只讀目錄的 ZIP', () => {
  const zip = zipSync({
    'data/一.txt': strToU8('你好'.repeat(500)),
    'stored.bin': [new Uint8Array([1, 2, 3]), { level: 0 }],
    'empty/': new Uint8Array(),
  });
  it('列出路徑與大小，資料夾不列；壓縮和不壓縮的都解得開', async () => {
    const items = await indexZip(blobOf(zip));
    expect(items.map((i) => [i.path, i.size])).toEqual([
      ['data/一.txt', 3000],
      ['stored.bin', 3],
    ]);
    expect(text(await items[0]!.read())).toBe('你好'.repeat(500));
    expect([...(await items[1]!.read())]).toEqual([1, 2, 3]);
  });
  it('ZIP64 的目錄位置', async () => {
    /* 一般的結尾換成 ZIP64 的三段：真的目錄、指路牌、填滿 0xffffffff 的結尾 */
    const end = zip.length - 22;
    const old = new DataView(zip.buffer, zip.byteOffset + end, 22);
    const tail = new DataView(new ArrayBuffer(56 + 20 + 22));
    tail.setUint32(0, 0x06064b50, true);
    tail.setBigUint64(40, BigInt(old.getUint32(12, true)), true);
    tail.setBigUint64(48, BigInt(old.getUint32(16, true)), true);
    tail.setUint32(56, 0x07064b50, true);
    tail.setBigUint64(56 + 8, BigInt(end), true);
    tail.setUint32(76, 0x06054b50, true);
    tail.setUint32(76 + 12, 0xffffffff, true);
    tail.setUint32(76 + 16, 0xffffffff, true);
    const items = await indexZip(
      new Blob([zip.slice(0, end) as Uint8Array<ArrayBuffer>, tail.buffer as ArrayBuffer]),
    );
    expect(items.map((i) => i.path)).toEqual(['data/一.txt', 'stored.bin']);
    expect([...(await items[1]!.read())]).toEqual([1, 2, 3]);
  });
  it('不是 ZIP、下載到一半的，說清楚', async () => {
    await expect(indexZip(blobOf(strToU8('hello')))).rejects.toThrow('不是 ZIP');
    await expect(indexZip(blobOf(zip.slice(0, zip.length - 30)))).rejects.toThrow('不是 ZIP');
  });
});
