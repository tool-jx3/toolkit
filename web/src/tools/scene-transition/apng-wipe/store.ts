/** 輕量小圖的設定：這次開頁有效、不存檔；放在元件外面，另一個部分才帶得過來 */
import { create } from 'zustand';
import { DEFAULT_SETTINGS, type WipeSettings } from './wipe';

export const useWipe = create<WipeSettings>(() => ({ ...DEFAULT_SETTINGS }));
