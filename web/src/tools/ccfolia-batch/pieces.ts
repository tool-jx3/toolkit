/**
 * 角色卡網站匯出給 CCFOLIA 的角色資料（CCFOLIA 的剪貼簿格式 `{"kind":"character","data":{…}}`）→ 棋子（規格 3.5）。
 *
 * 貼上的文字可能是：一個、放在陣列裡的好幾個、前後接著貼的好幾個、整段被包成一個 JSON 字串。
 * 做法：整段能當 JSON 讀時只看它；不能時把最外層的 `{…}` 一段一段切出來各自讀（共用的 `jsonObjectsIn`：
 * 試算表公式拼出來的壞 JSON 先修補、試算表的一欄一格一個）。讀到的值往裡面找 `kind: "character"` 的物件
 * （陣列逐項、字串再當 JSON 讀一次）。
 * `iconUrl` 不讀（CCFOLIA 的棋子不收別的網站的圖），只記下有沒有，讓畫面提醒「立繪要放進圖片庫」。
 * 可以讀的寫法參考原作（shiki365／キャラクター一括メーカー，MIT）。
 */
import { isCharacterColor, type JsonFix, jsonObjectsIn, mentionsCharacter } from '@/ccfolia';
import { clampPieceSize, newPiece, type Piece } from './model';
import { isRecord, type JsonRecord, readNumber, recordsIn } from './text';

export interface PastedPieces {
  pieces: Piece[];
  /** 原本帶了立繪網址的個數 */
  withIcon: number;
  /** JSON 有錯、修補過才讀到的：修了什麼（沒有＝空的） */
  repairs: JsonFix[];
  /** 有角色資料讀不懂、沒有放進 pieces */
  broken: boolean;
}

const parseOrUndefined = (json: string): unknown => {
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
};

/** 讀到的值裡的角色資料（data 部分），依出現的順序 */
function* charactersIn(value: unknown): Generator<JsonRecord> {
  if (typeof value === 'string') {
    const inner = parseOrUndefined(value);
    if (inner !== undefined) yield* charactersIn(inner);
  } else if (Array.isArray(value)) {
    for (const item of value) yield* charactersIn(item);
  } else if (isRecord(value) && value.kind === 'character' && isRecord(value.data)) {
    yield value.data;
  }
}

/** 貼上的文字 → 每一個角色資料、修了什麼、有沒有讀不懂的 */
function characterData(text: string): {
  found: JsonRecord[];
  repairs: JsonFix[];
  broken: boolean;
} {
  const s = String(text ?? '').trim();
  const whole = parseOrUndefined(s);
  if (whole !== undefined) return { found: [...charactersIn(whole)], repairs: [], broken: false };
  const found: JsonRecord[] = [];
  const repairs = new Set<JsonFix>();
  const { objects, broken } = jsonObjectsIn(s);
  for (const { value, fixes } of objects) {
    const got = [...charactersIn(value)];
    found.push(...got);
    if (got.length) for (const f of fixes) repairs.add(f);
  }
  return { found, repairs: [...repairs], broken: broken.some(mentionsCharacter) };
}

const textOf = (v: unknown): string => (typeof v === 'string' ? v : '');
const flagOrNull = (v: unknown): boolean | null => (typeof v === 'boolean' ? v : null);

/** 一個角色資料 → 棋子（數值寫成文字的「11」也讀；顏色不是 #rrggbb 時用預設） */
function pieceFromExport(d: JsonRecord): Piece {
  const width = typeof d.width === 'number' && Number.isFinite(d.width) ? d.width : null;
  const piece = newPiece({
    line: null,
    from: 'paste',
    name: textOf(d.name),
    memo: textOf(d.memo),
    commands: textOf(d.commands),
    externalUrl: textOf(d.externalUrl),
    initiative: readNumber(d.initiative) ?? 0,
    size: width === null ? null : clampPieceSize(width),
    secret: flagOrNull(d.secret),
    hideStatus: flagOrNull(d.hideStatus),
    invisible: d.invisible === true,
    status: recordsIn(d.status).map((s) => ({
      label: String(s.label ?? ''),
      value: readNumber(s.value) ?? 0,
      max: readNumber(s.max) ?? 0,
    })),
    params: recordsIn(d.params).map((p) => ({
      label: String(p.label ?? ''),
      value: String(p.value ?? ''),
    })),
  });
  if (isCharacterColor(d.color)) piece.color = d.color;
  return piece;
}

/** 讀貼上的角色資料 */
export function readSheetExport(text: string): PastedPieces {
  const { found, repairs, broken } = characterData(text);
  return {
    pieces: found.map(pieceFromExport),
    withIcon: found.reduce((n, d) => (d.iconUrl ? n + 1 : n), 0),
    repairs,
    broken,
  };
}
