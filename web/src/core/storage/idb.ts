/**
 * IndexedDB 小工具（idb-keyval）。localStorage 只放小設定；圖片、字型、大型專案資料放這裡。
 */
import { clear, createStore, del, entries, get, keys, set, type UseStore } from 'idb-keyval';

export type { UseStore } from 'idb-keyval';

const stores = new Map<string, UseStore>();

/** 取得（或建立）一個鍵值儲存區。每個名稱對應一個 IndexedDB 資料庫。 */
export function idbStore(name: string): UseStore {
  let s = stores.get(name);
  if (!s) {
    s = createStore(`trpg-toolkit:${name}`, 'kv');
    stores.set(name, s);
  }
  return s;
}

/** 工具專用的儲存區：toolDb('battlemap') */
export const toolDb = (toolId: string): UseStore => idbStore(`tool:${toolId}`);

export const idbGet = <T>(key: IDBValidKey, store?: UseStore): Promise<T | undefined> =>
  get<T>(key, store);
export const idbSet = (key: IDBValidKey, value: unknown, store?: UseStore): Promise<void> =>
  set(key, value, store);
export const idbDel = (key: IDBValidKey, store?: UseStore): Promise<void> => del(key, store);
export const idbKeys = (store?: UseStore): Promise<IDBValidKey[]> => keys(store);
export const idbEntries = <V>(store?: UseStore): Promise<[IDBValidKey, V][]> =>
  entries<IDBValidKey, V>(store);
/** 鍵的開頭是 `prefix` 的值；只讀這些，不會把整個資料庫讀出來 */
export const idbValuesOf = <V>(prefix: string, store: UseStore): Promise<V[]> =>
  store(
    'readonly',
    (os) =>
      new Promise<V[]>((resolve, reject) => {
        const req = os.getAll(IDBKeyRange.bound(prefix, `${prefix}\uffff`));
        req.onsuccess = () => resolve(req.result as V[]);
        req.onerror = () => reject(req.error);
      }),
  );
export const idbClear = (store?: UseStore): Promise<void> => clear(store);

/** `idbWriteNow` 的寫入：`set` 依序 put（[鍵, 值]），之後 `del` 依序刪 */
export interface IdbWriteOps {
  set?: Iterable<readonly [IDBValidKey, unknown]>;
  del?: Iterable<IDBValidKey>;
}

/**
 * 寫完就提交：好幾筆寫入與刪除放進一個交易，排好之後馬上 `IDBTransaction.commit()`；交易完成時 resolve，
 * 失敗或被放棄時 reject（某一筆放不進去〔例：值不能複製〕時整個交易放棄，一筆也不寫）。
 *
 * idbSet 等（idb-keyval）不呼叫 commit()，交易要等瀏覽器自己判斷「沒有要求了」才提交；離開頁面
 * （關分頁、重新整理、換到別的網址）時頁面接著被拿掉，還沒提交的交易會被放棄，資料就沒寫進去。
 * 自動存檔、離開頁面時的寫入用這個。不支援 commit() 的瀏覽器照舊等自動提交（和 idbSet 相同）。
 */
export function idbWriteNow(ops: IdbWriteOps, store: UseStore): Promise<void> {
  return store('readwrite', (os) => {
    const tx = os.transaction;
    const done = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? new DOMException('Transaction aborted', 'AbortError'));
    });
    try {
      for (const [key, value] of ops.set ?? []) os.put(value, key);
      for (const key of ops.del ?? []) os.delete(key);
    } catch (e) {
      /* 已經排進去的也不寫（整批一起成功或一起放棄） */
      done.catch(() => {});
      try {
        tx.abort();
      } catch {
        /* 交易已經結束 */
      }
      throw e;
    }
    if (typeof tx.commit === 'function') tx.commit();
    return done;
  });
}

/** 寫一筆、寫完就提交（`idbWriteNow` 的一筆版；參數同 idbSet，但一定要給儲存區） */
export const idbSetNow = (key: IDBValidKey, value: unknown, store: UseStore): Promise<void> =>
  idbWriteNow({ set: [[key, value]] }, store);

/** 這個環境有沒有 IndexedDB（無痕模式的部分瀏覽器、測試環境沒有） */
export function hasIndexedDb(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
  } catch {
    return false;
  }
}
