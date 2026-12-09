/**
 * `@/core/storage` 的寫完就提交（idbWriteNow、idbSetNow；內部改善 idb，2026-12-09）：
 * 排好寫入之後呼叫 IDBTransaction.commit()、交易完成才 resolve；不支援 commit() 的瀏覽器照舊等自動提交；
 * 某一筆放不進去時整個交易放棄；交易被放棄時 reject。
 * 本站沒有 fake-indexeddb，用一個只記錄要求的假儲存區（UseStore）。
 */
import { describe, expect, it } from 'vitest';
import { idbSetNow, idbWriteNow, type UseStore } from '@/core/storage';

type Op =
  | ['put', unknown, IDBValidKey]
  | ['delete', IDBValidKey]
  | ['commit']
  | ['abort']
  | ['mode', IDBTransactionMode];

interface FakeOptions {
  /** 瀏覽器支援 commit()（預設 true） */
  commit?: boolean;
  /** 這個鍵的 put 丟出錯誤（值不能複製之類） */
  failKey?: IDBValidKey;
  /** 提交時被放棄（容量不足之類） */
  abortError?: DOMException;
}

/**
 * 假的儲存區：記下每個要求。支援 commit() 時只有呼叫 commit() 才會完成（沒呼叫就永遠不完成）；
 * 不支援時（交易沒有 commit 這個函式）在這一輪工作結束後自動完成，和真的瀏覽器相同。
 */
function fakeStore(opts: FakeOptions = {}): { store: UseStore; log: Op[] } {
  const log: Op[] = [];
  const store = (<T>(mode: IDBTransactionMode, cb: (os: IDBObjectStore) => T | PromiseLike<T>) =>
    Promise.resolve().then(() => {
      log.push(['mode', mode]);
      let ended = false;
      const tx = { error: null as DOMException | null } as unknown as IDBTransaction & {
        oncomplete: (() => void) | null;
        onabort: (() => void) | null;
      };
      const finish = () => {
        if (ended) return;
        ended = true;
        setTimeout(() => {
          if (opts.abortError) {
            (tx as { error: DOMException | null }).error = opts.abortError;
            tx.onabort?.();
          } else tx.oncomplete?.();
        });
      };
      Object.assign(tx, {
        abort() {
          if (ended) throw new DOMException('done', 'InvalidStateError');
          ended = true;
          log.push(['abort']);
          setTimeout(() => {
            (tx as { error: DOMException | null }).error = new DOMException(
              'aborted',
              'AbortError',
            );
            tx.onabort?.();
          });
        },
        ...(opts.commit === false
          ? {}
          : {
              commit() {
                log.push(['commit']);
                finish();
              },
            }),
      });
      const os = {
        transaction: tx,
        put(value: unknown, key: IDBValidKey) {
          if (opts.failKey !== undefined && key === opts.failKey)
            throw new DOMException('cannot clone', 'DataCloneError');
          log.push(['put', value, key]);
          return {} as IDBRequest;
        },
        delete(key: IDBValidKey) {
          log.push(['delete', key]);
          return {} as IDBRequest;
        },
      } as unknown as IDBObjectStore;
      const out = cb(os);
      /* 不支援 commit()：這一輪工作結束、沒有要求了才自動提交 */
      if (opts.commit === false) finish();
      return out;
    })) as UseStore;
  return { store, log };
}

describe('idbWriteNow／idbSetNow（寫完就提交）', () => {
  it('寫入、刪除依序排進同一個交易，最後 commit()；交易完成才 resolve', async () => {
    const { store, log } = fakeStore();
    let resolved = false;
    const p = idbWriteNow(
      {
        set: [
          ['a', 1],
          ['b', { x: 2 }],
        ],
        del: ['old'],
      },
      store,
    ).then(() => {
      resolved = true;
    });
    await Promise.resolve();
    await Promise.resolve();
    /* commit() 之後交易還沒完成時不算寫好 */
    expect(log.at(-1)).toEqual(['commit']);
    expect(resolved).toBe(false);
    await p;
    expect(log).toEqual([
      ['mode', 'readwrite'],
      ['put', 1, 'a'],
      ['put', { x: 2 }, 'b'],
      ['delete', 'old'],
      ['commit'],
    ]);
  });

  it('idbSetNow：一筆，參數同 idbSet', async () => {
    const { store, log } = fakeStore();
    await idbSetNow('workspace', { name: '地城' }, store);
    expect(log).toEqual([
      ['mode', 'readwrite'],
      ['put', { name: '地城' }, 'workspace'],
      ['commit'],
    ]);
  });

  it('沒有要寫的：照樣開一個交易、提交', async () => {
    const { store, log } = fakeStore();
    await idbWriteNow({}, store);
    expect(log).toEqual([['mode', 'readwrite'], ['commit']]);
  });

  it('不支援 commit() 的瀏覽器：不呼叫，等自動提交，結果相同', async () => {
    const { store, log } = fakeStore({ commit: false });
    await idbWriteNow({ set: [['a', 1]], del: ['b'] }, store);
    expect(log).toEqual([
      ['mode', 'readwrite'],
      ['put', 1, 'a'],
      ['delete', 'b'],
    ]);
    const one = fakeStore({ commit: false });
    await idbSetNow('k', 'v', one.store);
    expect(one.log).toEqual([
      ['mode', 'readwrite'],
      ['put', 'v', 'k'],
    ]);
  });

  it('某一筆放不進去：整個交易放棄（已經排進去的也不寫）、丟出那個錯誤、不提交', async () => {
    const { store, log } = fakeStore({ failKey: 'bad' });
    await expect(
      idbWriteNow(
        {
          set: [
            ['a', 1],
            ['bad', 2],
            ['c', 3],
          ],
        },
        store,
      ),
    ).rejects.toMatchObject({ name: 'DataCloneError' });
    expect(log).toEqual([['mode', 'readwrite'], ['put', 1, 'a'], ['abort']]);
    /* 放棄的事件在之後才來，不會變成沒處理的錯誤 */
    await new Promise((r) => setTimeout(r, 5));
  });

  it('提交時被放棄（容量不足等）：reject 交易的錯誤', async () => {
    const quota = new DOMException('full', 'QuotaExceededError');
    const { store } = fakeStore({ abortError: quota });
    await expect(idbSetNow('k', new Uint8Array(8), store)).rejects.toBe(quota);
  });
});
