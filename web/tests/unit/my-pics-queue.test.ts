// @vitest-environment jsdom
/** 「我的圖」（core/mine/pics）：資料庫出錯一次之後，下一張照樣收（2026-12-24） */
import { expect, it, vi } from 'vitest';
import { addPics } from '@/core/mine/pics';

const db = vi.hoisted(() => ({ broken: false, reads: 0 }));
vi.mock('@/core/storage/idb', async (orig) => ({
  ...(await orig<typeof import('@/core/storage/idb')>()),
  hasIndexedDb: () => true,
  idbStore: (name: string) => name,
  idbGet: async () => undefined,
  idbWriteNow: async () => undefined,
  idbEntries: async () => {
    db.reads++;
    if (db.broken) throw new DOMException('closing', 'InvalidStateError');
    return [];
  },
}));

it('資料庫出錯一次：不丟錯，之後的照樣處理', async () => {
  db.broken = true;
  await expect(addPics([], false)).resolves.toBeUndefined();
  db.broken = false;
  const before = db.reads;
  await addPics([], false);
  expect(db.reads).toBeGreaterThan(before);
});
