/** 第一次要出聲時才下載錄音（約 0.6 MB）並解碼成 48 kHz */

import { type Bank, openBank, RATE } from './clips';
import url from './foley.mp3?url';

let loading: Promise<Bank> | null = null;
export function loadBank(): Promise<Bank> {
  loading ??= (async () => {
    const res = await fetch(url);
    if (!res.ok) throw new Error('音效檔下載失敗，請檢查網路後再試一次。');
    /* 離線的 AudioContext 會順便轉成指定的取樣率 */
    const ctx = new OfflineAudioContext(1, 1, RATE);
    const decoded = await ctx.decodeAudioData(await res.arrayBuffer());
    return openBank(decoded.getChannelData(0));
  })();
  /* 失敗的不要記住，下次再試 */
  loading.catch(() => {
    loading = null;
  });
  return loading;
}
