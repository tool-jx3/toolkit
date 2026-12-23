/**
 * 反應的按鍵：存成「Ctrl+S」「Enter」「Mouse1」這樣的字。
 * 網頁上的按鍵用 KeyboardEvent.code，OBS 的 input-overlay 外掛用 Windows 的虛擬鍵碼（rawcode），兩邊都換成同一套名字。
 */
const NAMED: Record<string, string> = {
  Enter: 'Enter',
  Backspace: '退格鍵',
  Space: '空白鍵',
  Tab: 'Tab',
  Escape: 'Esc',
  Delete: 'Delete',
  Insert: 'Insert',
  Home: 'Home',
  End: 'End',
  PageUp: 'Page Up',
  PageDown: 'Page Down',
  Up: '上',
  Down: '下',
  Left: '左',
  Right: '右',
  CapsLock: 'Caps Lock',
  Shift: 'Shift',
  Ctrl: 'Ctrl',
  Alt: 'Alt',
  Minus: '-',
  Equal: '=',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Semicolon: ';',
  Quote: '’',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Backquote: '`',
  Mouse1: '滑鼠左鍵',
  Mouse2: '滑鼠右鍵',
  Mouse3: '滑鼠中鍵',
  /** 只有網頁版：一陣子沒打字 */
  Idle: '30 秒沒打字',
};
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const DIGITS = [...'0123456789'];
const FKEYS = Array.from({ length: 12 }, (_, i) => `F${i + 1}`);
export const KEY_NAMES: readonly string[] = [
  ...Object.keys(NAMED),
  ...LETTERS,
  ...DIGITS,
  ...FKEYS,
];
const MODS = ['Ctrl', 'Alt', 'Shift'] as const;
const KNOWN = new Set(KEY_NAMES);
export const keyLabel = (trigger: string): string =>
  trigger
    ? trigger
        .split('+')
        .map((k) => NAMED[k] ?? k)
        .join(' + ')
    : '沒有設定';
/** 看不懂的整理成空的（不觸發） */
export function asTrigger(v: unknown): string {
  if (typeof v !== 'string') return '';
  const parts = v.split('+');
  const key = parts.pop()!;
  if (!KNOWN.has(key)) return '';
  const mods = MODS.filter((m) => parts.includes(m) && m !== key);
  if (/^Mouse|^Idle/.test(key) || (MODS as readonly string[]).includes(key)) return key;
  return [...mods, key].join('+');
}
/** KeyboardEvent.code → 名字；沒有列的是空字串（還是算打了一個字） */
export const codeName = (code: string): string => CODES[code] ?? '';
export const CODES: Record<string, string> = {
  ...Object.fromEntries(
    Object.keys(NAMED)
      .filter((k) => !/^(Mouse|Idle|Up|Down|Left|Right|Shift|Ctrl|Alt)/.test(k))
      .map((k) => [k, k]),
  ),
  ...Object.fromEntries(LETTERS.map((l) => [`Key${l}`, l])),
  ...Object.fromEntries(DIGITS.flatMap((d) => [`Digit${d}`, `Numpad${d}`].map((k) => [k, d]))),
  ...Object.fromEntries(FKEYS.map((f) => [f, f])),
  ...Object.fromEntries(['Up', 'Down', 'Left', 'Right'].map((a) => [`Arrow${a}`, a])),
  ...Object.fromEntries(
    ['Left', 'Right'].flatMap((s) => [
      [`Shift${s}`, 'Shift'],
      [`Alt${s}`, 'Alt'],
      [`Control${s}`, 'Ctrl'],
      [`Meta${s}`, 'Ctrl'],
    ]),
  ),
  NumpadEnter: 'Enter',
};
/** Windows 虛擬鍵碼 → 名字 */
export const VK: Record<number, string> = {
  8: 'Backspace',
  9: 'Tab',
  13: 'Enter',
  16: 'Shift',
  17: 'Ctrl',
  18: 'Alt',
  20: 'CapsLock',
  27: 'Escape',
  32: 'Space',
  33: 'PageUp',
  34: 'PageDown',
  35: 'End',
  36: 'Home',
  37: 'Left',
  38: 'Up',
  39: 'Right',
  40: 'Down',
  45: 'Insert',
  46: 'Delete',
  160: 'Shift',
  161: 'Shift',
  162: 'Ctrl',
  163: 'Ctrl',
  164: 'Alt',
  165: 'Alt',
  186: 'Semicolon',
  187: 'Equal',
  188: 'Comma',
  189: 'Minus',
  190: 'Period',
  191: 'Slash',
  192: 'Backquote',
  219: 'BracketLeft',
  220: 'Backslash',
  221: 'BracketRight',
  222: 'Quote',
  ...Object.fromEntries(LETTERS.map((l) => [l.charCodeAt(0), l])),
  ...Object.fromEntries(DIGITS.map((d) => [48 + Number(d), d])),
  ...Object.fromEntries(DIGITS.map((d) => [96 + Number(d), d])),
  ...Object.fromEntries(FKEYS.map((f, i) => [112 + i, f])),
};
/** 選單裡列出來的常用按鍵（其他的用「按一下鍵盤」設定） */
export const COMMON_KEYS: readonly string[] = [
  'Enter',
  'Backspace',
  'Space',
  'Tab',
  'Escape',
  'Delete',
  'CapsLock',
  'Shift',
  'Ctrl',
  'Alt',
  'Up',
  'Down',
  'Left',
  'Right',
  'Ctrl+S',
  'Ctrl+C',
  'Ctrl+V',
  'Ctrl+X',
  'Ctrl+Z',
  'Ctrl+A',
  'Ctrl+F',
  'F5',
  'F12',
  'Mouse1',
  'Mouse2',
  'Mouse3',
  'Idle',
];
