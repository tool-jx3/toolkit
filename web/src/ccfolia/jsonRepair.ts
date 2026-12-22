/**
 * 壞掉的角色 JSON 的修補（2026-12-22）。用試算表公式把格子拼成 CCFOLIA 角色 JSON 時常見的錯誤：
 *
 * - `control`：文字裡直接換行、Tab 等控制字元（格子裡的 Alt＋Enter）→ 換成跳脫字元；
 * - `empty`：格子是空的，留下 `"value":,`、`"max":}` → `value`、`max` 補 0（參數的 `value` 是文字，補空字串），其他補 null；
 * - `comma`：`}`、`]` 前面多的逗號；
 * - `quotes`：複製試算表的一格時外面多一層引號、裡面的引號變兩個；
 * - `around`：BOM 與前後多的文字。
 *
 * 不可以默默丟掉角色資料：多了一個 `}` 時後面的欄位會跑到 `data` 外面（hasSpilled）或整個物件外面（hasLeftover），這種算修不好。
 *
 * 一律先照原樣讀，讀不了才修；修完還是讀不了就算了（不猜文字裡沒跳脫的引號、少掉的括號）。
 * 可以修哪些錯誤參考 756y/ccfolia_character_json_tool 的功能（未授權，做法自己寫）。
 */

/** 修補的種類（說明文字照這個順序列） */
export const JSON_FIXES = ['quotes', 'around', 'control', 'empty', 'comma'] as const;
export type JsonFix = (typeof JSON_FIXES)[number];

export interface RepairedJson {
  value: unknown;
  /** 修了什麼（沒修過＝空的） */
  fixes: readonly JsonFix[];
}

const FIX_TEXT: Record<JsonFix, string> = {
  quotes: '試算表多加的引號',
  around: '前後多的文字',
  control: '文字裡直接的換行或 Tab',
  empty: '空的格子（狀態與先攻補 0，文字留空）',
  comma: '多的逗號',
};

const inOrder = (fixes: Iterable<JsonFix>): JsonFix[] => {
  const set = new Set(fixes);
  return JSON_FIXES.filter((f) => set.has(f));
};

/** 給使用者看的一句（各工具的通知共用）：修了什麼、請核對 */
export const jsonRepairNote = (fixes: Iterable<JsonFix>): string =>
  `原本的 JSON 有錯，修補後讀入：${inOrder(fixes)
    .map((f) => FIX_TEXT[f])
    .join('、')}。請核對內容。`;

/** JSON 允許的空白 */
const isSpace = (ch: string | undefined): boolean =>
  ch === ' ' || ch === '\n' || ch === '\t' || ch === '\r';

/** at 起第一個不是空白的位置 */
function skipSpace(s: string, at: number): number {
  let i = at;
  while (isSpace(s[i])) i++;
  return i;
}

/** 空的格子補什麼：狀態的數值與上限 0、參數的值（文字）空字串、其他 null（讀的時候換成預設值） */
const blankValue = (key: string, list: string | undefined): string => {
  if (key === 'value' && list === 'params') return '""';
  return key === 'value' || key === 'max' ? '0' : 'null';
};

/**
 * 從 start 的「{」掃到對應的「}」，一路把可以修的地方改好。沒有收尾時回傳 null。
 * 合法的 JSON 掃過去一個字都不會變。`repeated`＝同一個物件裡有重複的鍵。
 */
function mendObject(
  s: string,
  start: number,
): { json: string; end: number; fixes: Set<JsonFix>; repeated: boolean } | null {
  const fixes = new Set<JsonFix>();
  let json = '';
  /** 這之前的都已經寫進 json */
  let done = start;
  const replace = (at: number, length: number, text: string, fix: JsonFix) => {
    json += s.slice(done, at) + text;
    done = at + length;
    fixes.add(fix);
  };
  /** 開著的 `{`、`[`：在哪個鍵底下（清單裡的物件跟著清單）、看過的鍵 */
  const open: { list: string; keys: Set<string> }[] = [];
  let repeated = false;
  /** 目前的字串從哪裡開始（-1＝不在字串裡）；最近一個字串的內容（冒號前面的就是鍵） */
  let opened = -1;
  let latest = '';
  let afterColon = false;
  for (let i = start; i < s.length; i++) {
    const ch = s[i];
    if (opened >= 0) {
      if (ch === '"') {
        latest = s.slice(opened + 1, i);
        opened = -1;
      } else if (ch === '\\') {
        /* 反斜線後面直接換行：反斜線是文字的一部分 */
        if (s[i + 1] >= ' ') i++;
        else replace(i, 1, '\\\\', 'control');
      } else if (ch < ' ') {
        const crlf = ch === '\r' && s[i + 1] === '\n';
        const text = ch === '\r' ? '\n' : ch;
        replace(i, crlf ? 2 : 1, JSON.stringify(text).slice(1, -1), 'control');
        if (crlf) i++;
      }
      continue;
    }
    if (ch === '"') opened = i;
    else if (ch === '{' || ch === '[') {
      open.push({ list: afterColon ? latest : (open.at(-1)?.list ?? ''), keys: new Set() });
      afterColon = false;
    } else if (ch === '}' || ch === ']') {
      open.pop();
      if (!open.length) return { json: json + s.slice(done, i + 1), end: i + 1, fixes, repeated };
    } else if (ch === ':' || ch === ',') {
      afterColon = ch === ':';
      if (afterColon) {
        const keys = open.at(-1)?.keys;
        if (keys?.has(latest)) repeated = true;
        keys?.add(latest);
      }
      const next = s[skipSpace(s, i + 1)];
      const closes = next === '}' || next === ']';
      if (ch === ',' && closes) replace(i, 1, '', 'comma');
      else if (ch === ':' && (closes || next === ','))
        replace(i + 1, 0, blankValue(latest, open.at(-1)?.list), 'empty');
    }
  }
  return null;
}

/** at 的「{」是不是在試算表的一格裡（引號都變成兩個）：是的話解開到這一格結束的那個引號 */
function unquoteCell(s: string, at: number): { text: string; end: number } | null {
  const q = skipSpace(s, at + 1);
  /* 「{""kind""」：空的鍵「{"":」不算 */
  if (s[q] !== '"' || s[q + 1] !== '"' || s[skipSpace(s, q + 2)] === ':') return null;
  let text = '';
  let from = at;
  for (let i = q; ; i++) {
    i = s.indexOf('"', i);
    if (i < 0) return { text: text + s.slice(from), end: s.length };
    text += s.slice(from, i);
    if (s[i + 1] !== '"') return { text, end: i + 1 };
    from = ++i;
  }
}

/** 文字裡有沒有角色剪貼簿 JSON 的開頭（試算表的一格引號變兩個也算）；分辨聊天面板的文字、提醒讀不懂的角色資料用 */
export const mentionsCharacter = (text: string): boolean =>
  /"kind"{1,2}\s*:\s*"{1,2}character"/.test(text);

/** 去掉最後的「"名字":」：外面用名字包起來的角色（`"甲": {…}`），名字不是角色資料 */
const dropWrapper = (before: string): string => before.replace(/"[^"\n]*"\s*:\s*$/, '');

/** 物件外面的文字裡是不是還有角色資料：略過開頭的括號與逗號之後，還有「"鍵":」或「}」（這個物件提早收尾了） */
function hasLeftover(outside: string): boolean {
  const t = outside.replace(/^[\s[\]},]+/, '');
  return t.includes('}') || /"[^"\n]*"\s*:/.test(t);
}

interface Read {
  value: unknown;
  fixes: Set<JsonFix>;
}

/** 補過空的格子時，同一行緊接著的清單、物件或文字是被多的 `}` 擠出來的值（`"params":}}[{…`、`"params":}},[{…`） */
const isPushedOut = (after: string, fixes: Set<JsonFix>): boolean =>
  fixes.has('empty') && /^[}\] \t]*(,?[ \t]*(\[|\{\s*")|"[^\s"])/.test(after);

/**
 * `data` 外面還有別的欄位：剪貼簿 JSON 只有 kind 與 data，多的是 `data` 提早收尾（多了一個 `}`）漏出來的。
 * 只看修過的、或外面還有多的 `}` 的；本來就合法的照原樣。
 */
function hasSpilled({ value, fixes }: Read, outside: string): boolean {
  if (!fixes.size && !outside.includes('}')) return false;
  if (typeof value !== 'object' || value === null) return false;
  const { kind: _kind, data, ...others } = value as Record<string, unknown>;
  return typeof data === 'object' && data !== null && Object.keys(others).length > 0;
}

interface Piece {
  /** 讀到的值（null＝這一段修不好） */
  read: Read | null;
  start: number;
  end: number;
  /** 同一格裡物件後面的文字 */
  rest: string;
}

/** 文字裡最外層的每一段 `{…}`，依出現的順序；沒有收尾的那一段之後不再看 */
function* piecesOf(s: string): Generator<Piece> {
  let start = s.indexOf('{');
  while (start >= 0) {
    const cell = unquoteCell(s, start);
    const part = cell ? mendObject(cell.text, 0) : mendObject(s, start);
    const end = cell ? cell.end : (part?.end ?? s.length);
    let read: Piece['read'] = null;
    if (part && cell) part.fixes.add('quotes');
    /* 壞掉的 JSON 裡鍵重複：兩項之間少了「},{」黏在一起，讀了前一項會被蓋掉 */
    if (part && !(part.repeated && part.fixes.size)) {
      try {
        read = { value: JSON.parse(part.json), fixes: part.fixes };
      } catch {
        /* 修不好 */
      }
    }
    yield { read, start, end, rest: cell && part ? cell.text.slice(part.end) : '' };
    start = s.indexOf('{', end);
  }
}

export interface JsonObjects {
  objects: RepairedJson[];
  /** 修不好的那幾段原文（到下一個物件為止） */
  broken: string[];
}

/**
 * 一段文字裡的每一個 JSON 物件（前後接著貼的好幾個、試算表的一欄）；讀不了的先修補，修不好的放在 `broken`。
 * 物件之間的文字與逗號不算錯誤（沒有 `around`）；後面跟著這個物件的其他欄位時算修不好。
 */
export function jsonObjectsIn(text: string): JsonObjects {
  const out: JsonObjects = { objects: [], broken: [] };
  const pieces = [...piecesOf(text)];
  pieces.forEach(({ read, start, end, rest }, i) => {
    const next = pieces[i + 1]?.start ?? text.length;
    const between = rest + text.slice(end, next);
    /* 下一個角色的名字（`"乙": {…}`）不算；下一個不是角色時，連它一起是這個角色漏出來的欄位 */
    const follower = text.slice(next, pieces[i + 1]?.end);
    const isNext = mentionsCharacter(follower);
    const outside = isNext ? dropWrapper(between) : between;
    const lost =
      !read ||
      hasLeftover(outside) ||
      isPushedOut(isNext ? outside : outside + follower, read.fixes) ||
      hasSpilled(read, outside);
    if (read && !lost) out.objects.push({ value: read.value, fixes: inOrder(read.fixes) });
    else out.broken.push(text.slice(start, next));
  });
  return out;
}

const hasText = (s: string): boolean => skipSpace(s, 0) < s.length;

/**
 * 整段文字當一份 JSON 讀；讀不了時修補再讀一次（裡面剛好一個物件、外面沒有別的欄位才算；外面只剩逗號、括號、
 * 說明文字，或用名字包起來的照讀）。還是讀不了時 null
 */
export function parseJsonRepaired(text: string): RepairedJson | null {
  try {
    return { value: JSON.parse(text), fixes: [] };
  } catch {
    /* 往下修補 */
  }
  const [only, ...others] = piecesOf(text);
  if (!only?.read || others.length) return null;
  const { value, fixes } = only.read;
  /* 試算表的一格：開頭的引號算在 quotes，不算多的文字 */
  const lead = text.slice(0, only.start);
  const before = fixes.has('quotes') ? lead.replace(/"[ \t\r\n]*$/, '') : lead;
  const after = only.rest + text.slice(only.end);
  if (hasLeftover(dropWrapper(before)) || hasLeftover(after)) return null;
  if (isPushedOut(after, fixes) || hasSpilled(only.read, after)) return null;
  if (hasText(before) || hasText(after)) fixes.add('around');
  return { value, fixes: inOrder(fixes) };
}
