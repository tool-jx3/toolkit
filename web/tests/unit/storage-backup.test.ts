// @vitest-environment jsdom
/** 工具存檔的備份、讀回、清除（core/storage/backup.ts，2026-12-23）；localStorage 的部分（IndexedDB 的由 e2e 驗證）。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SHARED_ID } from '@/core/mine/shelf';
import {
  BackupError,
  backupFileName,
  clearSaved,
  createBackup,
  listSaved,
  readBackup,
  toolOfDb,
  toolOfKey,
} from '@/core/storage/backup';
import { registerLive } from '@/core/storage/live';

const IDS = ['coc-sheet', 'coc', 'tile-map'];
const put = (k: string, v: string) => localStorage.setItem(`trpg-toolkit:${k}`, v);
const got = (k: string) => localStorage.getItem(`trpg-toolkit:${k}`);

/** 改備份檔的標頭（模擬被改過的檔案） */
async function tamper(file: Blob, change: (h: { tools: unknown[] }) => void): Promise<Blob> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const at = 'TKBACKUP1\n'.length;
  const size = new DataView(bytes.buffer).getUint32(at, true);
  const header = JSON.parse(new TextDecoder().decode(bytes.slice(at + 4, at + 4 + size)));
  change(header);
  const next = new TextEncoder().encode(JSON.stringify(header));
  const length = new Uint8Array(4);
  new DataView(length.buffer).setUint32(0, next.length, true);
  return new Blob([bytes.slice(0, at), length, next, bytes.slice(at + 4 + size)]);
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

it('鍵與資料庫屬於哪個工具；共用的設定、別的網站的鍵不屬於任何工具', () => {
  expect(toolOfKey('trpg-toolkit:coc-sheet', IDS)).toBe('coc-sheet');
  expect(toolOfKey('trpg-toolkit:coc-sheet:x:y', IDS)).toBe('coc-sheet');
  expect(toolOfKey('trpg-toolkit:section:coc:基本', IDS)).toBe('coc');
  expect(toolOfKey('trpg-toolkit:theme', IDS)).toBeNull();
  expect(toolOfKey('coc-sheet', IDS)).toBeNull();
  expect(toolOfDb('trpg-toolkit:tool:tile-map:maps', IDS)).toBe('tile-map');
  expect(toolOfDb('trpg-toolkit:assets', IDS)).toBeNull();
  /* 上傳的字型：和「我的圖」一起算共用的 */
  expect(toolOfDb('trpg-toolkit:fonts', IDS)).toBeNull();
  expect(toolOfDb('trpg-toolkit:fonts', [SHARED_ID, ...IDS])).toBe(SHARED_ID);
});

it('備份檔名帶工具與日期', () => {
  expect(backupFileName('coc-sheet', new Date(2026, 0, 5))).toBe('trpg-toolkit_coc-sheet_20260105');
});

it('列出每個工具用掉的空間，多的在前面', async () => {
  put('coc', '1');
  put('coc-sheet', 'x'.repeat(100));
  put('theme', 'dark');
  const list = await listSaved(IDS);
  expect(list.map((t) => t.id)).toEqual(['coc-sheet', 'coc']);
  expect(list[0]?.chars).toBe('trpg-toolkit:coc-sheet'.length + 100);
});

describe('備份與讀回', () => {
  it('讀回時整份換掉：備份之後多出來的鍵清掉，別的工具不動', async () => {
    put('coc-sheet', '{"名字":"甲"}');
    put('section:coc-sheet:a', '1');
    put('coc', 'keep');
    const file = await createBackup(['coc-sheet']);
    put('coc-sheet', '壞掉');
    put('coc-sheet:extra', '後來的');
    const b = await readBackup(file, IDS);
    expect(b.toolIds).toEqual(['coc-sheet']);
    expect(got('coc-sheet')).toBe('壞掉');
    await b.restore();
    expect(got('coc-sheet')).toBe('{"名字":"甲"}');
    expect(got('section:coc-sheet:a')).toBe('1');
    expect(got('coc-sheet:extra')).toBeNull();
    expect(got('coc')).toBe('keep');
  });

  it('存不進瀏覽器時，備份的是畫面上的內容，不是上一次存進去的', async () => {
    put('tile-map', '舊的');
    registerLive('trpg-toolkit:tile-map', () => '畫面上的');
    const b = await readBackup(await createBackup(['tile-map']), IDS);
    await b.restore();
    expect(got('tile-map')).toBe('畫面上的');
  });

  it('沒有內容、不是備份檔、檔案不完整：說明原因', async () => {
    await expect(createBackup(['coc'])).rejects.toBeInstanceOf(BackupError);
    await expect(readBackup(new Blob(['{}']), IDS)).rejects.toBeInstanceOf(BackupError);
    put('coc', 'x');
    const file = await createBackup(['coc']);
    await expect(readBackup(file.slice(0, 20), IDS)).rejects.toBeInstanceOf(BackupError);
  });

  it('被改過的備份檔不能寫到別的鍵', async () => {
    put('coc', 'x');
    const file = await tamper(await createBackup(['coc']), (h) => {
      (h.tools[0] as { local: Record<string, string> }).local['trpg-toolkit:theme'] = 'evil';
    });
    await expect(readBackup(file, IDS)).rejects.toBeInstanceOf(BackupError);
  });

  it('空間不夠寫到一半：設定還原成原本的', async () => {
    put('coc', '一');
    put('coc:b', '二');
    const file = await createBackup(['coc']);
    put('coc', '現在的');
    localStorage.removeItem('trpg-toolkit:coc:b');
    const set = Storage.prototype.setItem;
    let full = true;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k, v) {
      if (full && k.endsWith(':b')) {
        full = false;
        throw new DOMException('full', 'QuotaExceededError');
      }
      set.call(this, k, v);
    });
    const b = await readBackup(file, IDS);
    await expect(b.restore()).rejects.toThrow();
    expect(got('coc')).toBe('現在的');
    expect(got('coc:b')).toBeNull();
  });
});

it('清掉一個工具的設定，別的工具不動', async () => {
  put('coc', '1');
  put('coc-sheet', '2');
  const [a] = (await listSaved(IDS)).filter((t) => t.id === 'coc');
  if (!a) throw new Error('沒有列出');
  await clearSaved(a, 'settings');
  expect(got('coc')).toBeNull();
  expect(got('coc-sheet')).toBe('2');
});
