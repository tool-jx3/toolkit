/** OBS 開的頁面與控制面板上的字 */
import type { AddressResult } from './address';

export const CHANNEL = 'trpg-toolkit:countdown-clock';
export const ADDRESS_WORDS: Record<Extract<AddressResult, { ok: false }>['reason'], string> = {
  empty:
    '這一頁是給 OBS 用的時鐘，網址裡沒有設定。請到「直播倒數時鐘」按「複製網址」，再整條貼上。',
  newer: '這個網址是比較新的版本做的。請在 OBS 按「更新當前頁面快取」，再試一次。',
  broken: '這個網址的設定讀不懂，可能沒有貼完整。請到「直播倒數時鐘」重新複製一次。',
};
export const PANEL = {
  title: '倒數時鐘的控制面板',
  waiting: '還沒有找到時鐘。請先在 OBS 加好時鐘的來源，而且這個面板也要在 OBS 裡開。',
  found: (n: number) => (n > 1 ? `已連上 ${n} 個時鐘` : '已連上時鐘'),
  live: '正式倒數',
  test: '測試中',
  testTitle: '測試',
  fromRise: '從 70 秒前',
  fromFinal: '從 15 秒前',
  zero: '看歸零',
  back: '換回正式倒數',
  note: '測試會出現在直播畫面上。歸零 15 秒後會自己換回來。',
  earlyTitle: '提早歸零',
  earlyNote: '觀眾看到的畫面會慢幾秒。要讓觀眾的畫面剛好在零點歸零，就填慢了幾秒。',
  seconds: '秒',
  less: '少一秒',
  more: '多一秒',
} as const;
