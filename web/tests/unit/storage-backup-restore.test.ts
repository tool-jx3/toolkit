// @vitest-environment jsdom
/**
 * 讀回備份（core/storage/backup.ts，2026-12-24）：全部換成功，或全部維持原本的；等於密碼的欄位不進備份檔。
 * Node 沒有 IndexedDB：換成記憶體裡的假資料庫，可以指定哪一個寫不進去。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SHARED_ID } from '@/core/mine/shelf';
import {
  createBackup,
  RestoreHalfDoneError,
  readBackup,
  type SavedTool,
} from '@/core/storage/backup';
import { PREFS, usePrefs } from '@/tools/scenario-desk/send';

const disk = vi.hoisted(() => ({
  dbs: new Map<string, Map<IDBValidKey, unknown>>(),
  /** 寫這個資料庫時要不要失敗（第幾次寫，從 1 開始） */
  fails: (_name: string, _nth: number): boolean => false,
  writes: 0,
}));

vi.mock('@/core/storage/idb', async (orig) => {
  const db = (name: string) => {
    const m = disk.dbs.get(name) ?? new Map<IDBValidKey, unknown>();
    disk.dbs.set(name, m);
    return m;
  };
  return {
    ...(await orig<typeof import('@/core/storage/idb')>()),
    hasIndexedDb: () => true,
    idbStore: (name: string) => name,
    idbEntries: async (name: string) => [...db(name)],
    idbKeys: async (name: string) => [...db(name).keys()],
    idbWriteNow: async (
      ops: { set: [IDBValidKey, unknown][]; del: IDBValidKey[] },
      name: string,
    ) => {
      disk.writes++;
      if (disk.fails(name, disk.writes)) throw new DOMException('full', 'QuotaExceededError');
      for (const k of ops.del) db(name).delete(k);
      for (const [k, v] of ops.set) db(name).set(k, v);
    },
  };
});

const IDS: SavedTool['id'][] = ['coc', 'tile-map', 'scenario-desk'];
const put = (k: string, v: string) => localStorage.setItem(`trpg-toolkit:${k}`, v);
const got = (k: string) => localStorage.getItem(`trpg-toolkit:${k}`);
const setDb = (id: string, v: string) => disk.dbs.set(`tool:${id}`, new Map([['a', v]]));
const inDb = (id: string) => disk.dbs.get(`tool:${id}`)?.get('a');

beforeEach(() => {
  localStorage.clear();
  disk.dbs.clear();
  disk.fails = () => false;
  disk.writes = 0;
  vi.stubGlobal('indexedDB', {
    databases: async () => [...disk.dbs.keys()].map((n) => ({ name: `trpg-toolkit:${n}` })),
  });
});

/** 兩個工具都有設定與資料庫；備份之後都改掉 */
async function backupThenChange() {
  for (const id of ['coc', 'tile-map']) {
    put(id, '備份的');
    setDb(id, '備份的');
  }
  const file = await createBackup(['coc', 'tile-map']);
  for (const id of ['coc', 'tile-map']) {
    put(id, '現在的');
    setDb(id, '現在的');
  }
  put('coc:extra', '現在的');
  return readBackup(file, IDS);
}

describe('讀回失敗', () => {
  it('後面的工具換不進去：前面換好的設定與資料庫都還原', async () => {
    const b = await backupThenChange();
    disk.fails = (name, nth) => name === 'tool:tile-map' && nth === 2;
    await expect(b.restore()).rejects.toThrow('full');
    for (const id of ['coc', 'tile-map']) {
      expect(got(id)).toBe('現在的');
      expect(inDb(id)).toBe('現在的');
    }
    expect(got('coc:extra')).toBe('現在的');
    /* 再讀一次就成功 */
    disk.fails = () => false;
    await b.restore();
    for (const id of ['coc', 'tile-map']) {
      expect(got(id)).toBe('備份的');
      expect(inDb(id)).toBe('備份的');
    }
    expect(got('coc:extra')).toBeNull();
  });

  it('連還原都做不到：說得出哪些工具變了', async () => {
    const b = await backupThenChange();
    disk.fails = (_name, nth) => nth >= 2;
    const e = await b.restore().then(
      () => null,
      (x: unknown) => x,
    );
    expect(e).toBeInstanceOf(RestoreHalfDoneError);
    expect((e as RestoreHalfDoneError).toolIds).toContain('coc');
    expect(got('coc')).toBe('現在的');
  });
});

describe('等於密碼的欄位（劇本主持台的 Webhook）', () => {
  const HOOK = 'https://discord.com/api/webhooks/1/secret-token';
  const saved = (data: object) => JSON.stringify({ state: { data }, version: 1 });
  const hooksNow = () => JSON.parse(got('scenario-desk:prefs') ?? '{}').state?.data?.hooks;

  it('存的地方和工具一致（工具改名或搬家時這個測試會提醒）', () => {
    expect(usePrefs.storageKey).toBe('trpg-toolkit:scenario-desk:prefs');
    expect(PREFS).toHaveProperty('hooks');
  });

  it('備份檔裡沒有網址，其他設定都在', async () => {
    usePrefs.getState().patch({ hooks: { 'a:b': HOOK }, fontSize: 22 });
    const file = await createBackup(['scenario-desk']);
    const text = await file.text();
    expect(text).not.toContain('secret-token');
    expect(text).toContain('22');
  });

  it('讀回時留著這個瀏覽器原本的網址，不採用備份檔裡的', async () => {
    put('scenario-desk', '劇本');
    put('scenario-desk:prefs', saved({ fontSize: 22 }));
    usePrefs.getState().patch({ hooks: {}, fontSize: 22 });
    const file = await createBackup(['scenario-desk']);
    put('scenario-desk:prefs', saved({ hooks: { 'a:b': HOOK }, fontSize: 14 }));
    const b = await readBackup(file, IDS);
    await b.restore();
    expect(hooksNow()).toEqual({ 'a:b': HOOK });
    expect(JSON.parse(got('scenario-desk:prefs') ?? '').state.data.fontSize).toBe(22);
  });
});

describe('自己上傳的字型', () => {
  const ids = [SHARED_ID, ...IDS];
  const fonts = () => disk.dbs.get('fonts');

  it('和共用的東西一起備份、讀回', async () => {
    disk.dbs.set('fonts', new Map([['meta:a', { family: '甲' }]]));
    const file = await createBackup([SHARED_ID]);
    disk.dbs.set('fonts', new Map([['meta:b', { family: '乙' }]]));
    await (await readBackup(file, ids)).restore();
    expect([...(fonts()?.values() ?? [])]).toEqual([{ family: '甲' }]);
  });

  it('以前的備份檔沒有字型：讀回時留著現在的', async () => {
    put(`${SHARED_ID}:colors`, '["#fff"]');
    const file = await createBackup([SHARED_ID]);
    disk.dbs.set('fonts', new Map([['meta:b', { family: '乙' }]]));
    await (await readBackup(file, ids)).restore();
    expect(fonts()?.size).toBe(1);
  });
});
