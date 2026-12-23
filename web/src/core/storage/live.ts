/** 自動儲存的內容現在是什麼（記憶體裡的）：存不進瀏覽器時，備份要用這一份（backup.ts） */
const live = new Map<string, () => string>();

/** createToolStore 登記：這個鍵現在的內容 */
export function registerLive(key: string, read: () => string): void {
  live.set(key, read);
}

export const liveValues = (): Iterable<[string, () => string]> => live;
