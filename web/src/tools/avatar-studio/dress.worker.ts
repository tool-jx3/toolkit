/** 在背景做衣服 */
import { exposeApi } from '@/core/worker';
import { setModelFile } from './anime/person';
import { dressUp, type Order } from './dress';
import { setRaw } from './pieces/now';
import type { Raw } from './pieces/raw';
import { setRealFile } from './real/person';
import { setVroidFile } from './vroid/person';
import type { Sex } from './vroid/sizes';

const api = {
  /** 身體做好會留著下次用，所以用複製的，不把記憶體交出去 */
  dress: (order: Order, coarse: boolean) => dressUp(order, coarse),
  /** 使用者載入的人體模型檔；null＝拿掉 */
  model: (bytes: Uint8Array | null) => setModelFile(bytes),
  /** 寫實人體的資料 */
  real: (bytes: Uint8Array | null) => setRealFile(bytes),
  /** VRoid 素體的資料 */
  vroid: (sex: Sex, bytes: Uint8Array) => setVroidFile(sex, bytes),
  /** 使用者載入的服裝檔；null＝拿掉 */
  piece: (id: string, raw: Raw | null) => setRaw(id, raw),
};
export type DressApi = typeof api;
exposeApi(api);
