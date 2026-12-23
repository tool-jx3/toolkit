/** 收容檔案的規則（純計算；端對端測試也用） */

/** 比對用的授權碼：全形變半形、大寫、拿掉空白與連字號；會用 `toString()` 放進玩家的 HTML */
export const tidyCode = (t: string): string =>
  t
    .normalize('NFKC')
    .toUpperCase()
    .replace(/[\s\-‐-―_]/g, '');

/** `||字||` 是永遠塗黑的字：給玩家的換成等長的 █，主持人的拿掉記號 */
export const inkOut = (t: string, open: boolean): string =>
  t.replace(/\|\|([\s\S]+?)\|\|/g, (_, s: string) =>
    open ? s : Array.from(s, (c) => (c === '\n' ? c : '█')).join(''),
  );

/** 塗黑的長條：每一條的寬度（0～1）；看得出大概多長，看不出內容 */
export function barWidths(text: string, perLine: number, max = 6): number[] {
  const n = Array.from(text.replace(/\s/g, '')).length;
  const rows = Math.min(max, Math.max(1, Math.ceil(n / perLine)));
  return Array.from({ length: rows }, (_, i) =>
    i === rows - 1 ? 0.35 + ((n * 7) % 40) / 100 : 0.86 + ((n * 3 + i * 5) % 14) / 100,
  );
}
/** 「標籤：內容」一行一項；沒有冒號的整行都是內容 */
export const parseFacts = (t: string): { label: string; value: string }[] =>
  t
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 12)
    .map((l) => {
      const m = /^([^：:]{1,12})[：:]\s*(.*)$/.exec(l);
      return m ? { label: m[1]!.trim(), value: m[2]!.trim() } : { label: '', value: l };
    });
