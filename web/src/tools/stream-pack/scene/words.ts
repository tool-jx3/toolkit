/** 畫面上固定的字（使用者填的字在 SceneSpec 裡）；`../strings.ts` 也用它，字只寫一次 */
import type { LinkKind, LookId } from './spec';

export const LINK_NAMES: Record<LinkKind, string> = {
  twitch: 'Twitch',
  youtube: 'YouTube',
  x: 'X',
  plurk: '噗浪',
  facebook: 'Facebook',
  instagram: 'Instagram',
  threads: 'Threads',
  bluesky: 'Bluesky',
  discord: 'Discord',
  web: '網站',
};

export const SCENE_WORDS = {
  live: 'LIVE',
  chat: '聊天',
  stamp: '機密',
  timeUp: '00:00',
  untilUnknown: '--:--',
} as const;

/** 網址讀不出來時畫面上的說明 */
export const ADDRESS_WORDS = {
  empty: '這個網址沒有畫面的設定。請到「直播畫面包產生器」重新複製網址。',
  newer: '這個網址是比較新的版本做的。請在 OBS 這個來源的屬性按「更新當前頁面快取」再試一次。',
  broken: '這個網址不完整，讀不出設定。請到「直播畫面包產生器」重新複製整段網址。',
} as const;

/** 有前景掃描線的風格 */
export const BEAM_LOOKS: readonly LookId[] = ['terminal'];
