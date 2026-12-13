/**
 * 謎題的規則（純函式，不依賴 React 與畫布；規格 3.2～3.5）：
 * - 答案的整理、房間名的比對鍵；
 * - 路線：6 個地點的順序取前 n 個（n＝答案位數），第 k 位放在「先開口的人的對方、自己、對方…」輪流的那一邊；
 *   路線上的牌寫答案的數字、「下一個」指向下一站；其他牌是假的數字與假的「下一個」（不會指向自己）；
 * - 檢算：照名字實際解一遍，答案與路線都要對上；另外列出錯誤與提醒；
 * - 地點牌的大小、位置、夾在地圖裡、配合圖片排列、原位；
 * - 每張地圖下方的規則、三段提示、FILE 代碼。
 */

import { crowdedMarks } from './crossMarks';
import { cardCenter, cardSize, imageFrame, pinsOf } from './geometry';
import {
  ANSWER_MAX,
  ANSWER_MIN,
  ASPECT_TOLERANCE,
  CARD_GAP,
  CARD_H_TRACE,
  CARD_W,
  copyPins,
  type Decoy,
  type Doc,
  defaultPins,
  MAP_BOX,
  type MapImage,
  otherSide,
  type Pin,
  PLACE_COUNT,
  PLACE_INDEXES,
  ROOM_NAME_LONG,
  SIDES,
  SIZE_ARRANGE_MAX,
  SIZE_DEFAULT,
  SIZE_MIN,
  SIZE_SMALL,
  SIZE_WITH_IMAGE,
  type Side,
  sideLetter,
} from './model';
import { S } from './strings';

/* ---------- 答案與名稱 ---------- */

/** 數字之間的連字號（半形、各種破折號、減號） */
const DIGIT_JOINERS = new Set(['-', '‐', '‑', '‒', '–', '—', '−', 'ー']);

/**
 * 答案欄的整理：全形轉半形（NFKC）、去掉空白、去掉夾在數字之間的連字號。
 * 整理後全是數字時回傳整理後的；不是時原樣回傳（讓使用者看到自己打的字，檢算報錯）。
 */
export function cleanAnswer(input: string): string {
  const chars = Array.from(input.normalize('NFKC')).filter((c) => !/\s/u.test(c));
  const kept: string[] = [];
  chars.forEach((c, i) => {
    const between =
      DIGIT_JOINERS.has(c) &&
      /[0-9]/.test(kept[kept.length - 1] ?? '') &&
      /[0-9]/.test(chars[i + 1] ?? '');
    if (!between) kept.push(c);
  });
  const out = kept.join('');
  return /^[0-9]*$/.test(out) ? out : input;
}

export const isValidAnswer = (a: string): boolean =>
  a.length >= ANSWER_MIN && a.length <= ANSWER_MAX && /^[0-9]+$/.test(a);

/** 看不見的字元：空白、格式字元（零寬等）、組合用的不可見字元（U+034F）、點字空白（U+2800）、異體字選擇符 */
function invisible(ch: string): boolean {
  if (/[\p{White_Space}\p{Cf}]/u.test(ch)) return true;
  const cp = ch.codePointAt(0) ?? 0;
  return cp === 0x034f || cp === 0x2800 || (cp >= 0xfe00 && cp <= 0xfe0f);
}

/** 房間名、痕跡的比對鍵：全形半形（NFKC）、大小寫、空白與看不見的字元都不算差別 */
export const nameKey = (s: string): string =>
  Array.from(s.normalize('NFKC').toLowerCase())
    .filter((ch) => !invisible(ch))
    .join('');

/* ---------- 亂數 ---------- */

/** 0 ～ n−1 的整數 */
export type Rand = (n: number) => number;

export const cryptoRand: Rand = (n) => {
  const a = new Uint32Array(1);
  globalThis.crypto.getRandomValues(a);
  return Math.floor((a[0] / 4294967296) * n);
};

/** 固定種子的亂數（範例與測試用；mulberry32） */
export function seededRand(seed: number): Rand {
  let s = seed >>> 0;
  return (n) => {
    s = (s + 0x6d2b79f5) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    const x = ((z ^ (z >>> 14)) >>> 0) / 4294967296;
    return Math.floor(x * n);
  };
}

/* ---------- 路線 ---------- */

export interface RouteStep {
  /** 第幾位（0 起算） */
  k: number;
  /** 地點 */
  place: number;
  /** 念這一位數字的人 */
  side: Side;
  digit: string;
}

/** 第 k 位由誰念：先開口的人只說線索，第一位由對方念，之後輪流 */
export const readerOf = (first: Side, k: number): Side => ((first + k + 1) % 2) as Side;

export function routeSteps(d: Doc): RouteStep[] {
  const n = Math.min(PLACE_COUNT, d.answer.length);
  return d.order.slice(0, n).map((place, k) => ({
    k,
    place,
    side: readerOf(d.first, k),
    digit: d.answer[k],
  }));
}

/** 每張牌上寫的東西 */
export interface CardFace {
  digit: string;
  next: number;
}

/** 兩邊 6 張牌：先放假的，路線上的牌換成答案的數字與下一站 */
export function buildCards(d: Doc): [CardFace[], CardFace[]] {
  const out: [CardFace[], CardFace[]] = [
    d.decoys[0].map((x) => ({ digit: x.digit, next: x.next })),
    d.decoys[1].map((x) => ({ digit: x.digit, next: x.next })),
  ];
  const steps = routeSteps(d);
  for (const st of steps) {
    const face = out[st.side][st.place];
    face.digit = st.digit;
    const after = steps[st.k + 1];
    if (after) face.next = after.place;
  }
  return out;
}

/**
 * 照名字實際解一遍：從先開口的人說的那一間開始，念的人念牌上的數字，
 * 再用牌上「下一個」寫的房間名在自己的圖上找到那一間，換對方念。
 */
export function simulateRoute(
  d: Doc,
  cards: [CardFace[], CardFace[]] = buildCards(d),
): { read: string; path: number[] } {
  let at = d.order[0];
  let got = '';
  const path: number[] = [];
  const n = Math.min(PLACE_COUNT, d.answer.length);
  for (let k = 0; k < n; k++) {
    const side = readerOf(d.first, k);
    const face = cards[side][at];
    if (!face) break;
    got += face.digit;
    path.push(at);
    const want = nameKey(d.rooms[side][face.next] ?? '');
    at = d.rooms[side].findIndex((r) => nameKey(r) === want);
  }
  return { read: got, path };
}

/** 假的數字與「下一個」：數字 0～9，「下一個」是自己以外的 5 個地點之一 */
export function randomDecoys(rand: Rand): [Decoy[], Decoy[]] {
  const oneSide = (): Decoy[] =>
    PLACE_INDEXES.map((i) => ({
      digit: String(rand(10)),
      next: (i + 1 + rand(PLACE_COUNT - 1)) % PLACE_COUNT,
    }));
  return [oneSide(), oneSide()];
}

/**
 * 重新洗牌：6 個地點重排，前面 n 站（n＝答案位數，至少 1、最多 6）一定和原本不同。
 * 亂數一直抽到同樣的順序時（壞掉的亂數），改成把原本的順序轉一格。
 */
export function reshuffleRoute(order: readonly number[], length: number, rand: Rand): number[] {
  const n = Math.min(PLACE_COUNT, Math.max(1, length));
  const before = order.slice(0, n).join(',');
  for (let tries = 0; tries < 200; tries++) {
    const next = [...PLACE_INDEXES];
    for (let i = next.length - 1; i > 0; i--) {
      const j = rand(i + 1);
      [next[i], next[j]] = [next[j], next[i]];
    }
    if (next.slice(0, n).join(',') !== before) return next;
  }
  return [...order.slice(1), order[0]];
}

/** 手動指定：第 k 站改成 place（和 place 原本所在的那一站對調） */
export function assignStep(order: readonly number[], k: number, place: number): number[] {
  const out = [...order];
  const j = out.indexOf(place);
  if (j < 0 || k < 0 || k >= out.length) return out;
  [out[k], out[j]] = [out[j], out[k]];
  return out;
}

/* ---------- 線索 ---------- */

/** 「只看位置」的說法：在預設位置時是「左上」等，不在時是九宮格的位置加上百分比 */
export function positionLabel(d: Doc, place: number): string {
  const [u, v] = d.pins.a[place];
  const [hu, hv] = defaultPins()[place];
  if (Math.abs(u - hu) < 1e-9 && Math.abs(v - hv) < 1e-9) return S.cells[place];
  const col = S.cols[Math.min(2, Math.floor(u * 3))];
  const band = S.rows[Math.min(2, Math.floor(v * 3))];
  return S.positionAt(col, band, Math.round(u * 100), Math.round(v * 100));
}

/** 某一邊、某一個地點的線索（玩家要說出口的那個） */
export function clueText(d: Doc, side: Side, place: number): string {
  if (d.clue === 'emblem') return S.emblems[place];
  if (d.clue === 'trace') return d.traces[side][place];
  return positionLabel(d, place);
}

/* ---------- 地點牌 ---------- */

export { cardCenter, cardSize, imageFrame, pinsOf } from './geometry';

/** 把牌夾在地圖裡（size 是牌的大小 %） */
export function clampPin(d: Doc, [u, v]: Pin): Pin {
  const [w, h] = cardSize(d);
  const lu = w / 2 / MAP_BOX.w;
  const lv = h / 2 / MAP_BOX.h;
  return [Math.min(1 - lu, Math.max(lu, u)), Math.min(1 - lv, Math.max(lv, v))];
}

/** 所有牌夾在地圖裡（改了大小之後；直接改 draft） */
export function clampAllPins(d: Doc): void {
  d.pins.a = d.pins.a.map((p) => clampPin(d, p));
  if (d.pins.b) d.pins.b = d.pins.b.map((p) => clampPin(d, p));
}

/** 原位（連動時兩邊都用 A 的原位） */
export function homePin(d: Doc, side: Side, place: number): Pin {
  return clampPin(d, d.pins.homes[d.pins.b ? side : 0][place]);
}

/** 把目前的位置設成原位 */
export function setHomesNow(d: Doc): void {
  d.pins.homes = [copyPins(pinsOf(d, 0)), copyPins(pinsOf(d, 1))];
}

/**
 * 配合圖片排列：用兩張圖都看得到的範圍（寬、高各取小的），橫長的圖先試 3／2／6／1 欄，
 * 直長的先試 2／3／1／6 欄，選牌可以放最大的排法；牌的大小 48～70%。直接改 draft。
 */
export function arrangeForImages(d: Doc): void {
  const frames = d.map.images.filter((x): x is MapImage => !!x).map(imageFrame);
  const width = Math.min(MAP_BOX.w, ...frames.map((f) => f.w));
  const height = Math.min(MAP_BOX.h, ...frames.map((f) => f.h));
  const tryCols = width > height * 1.15 ? [3, 2, 6, 1] : [2, 3, 1, 6];
  let best = { cols: tryCols[0], rows: PLACE_COUNT / tryCols[0], fit: -Infinity };
  for (const cols of tryCols) {
    const rows = PLACE_COUNT / cols;
    const fit = Math.min(
      SIZE_ARRANGE_MAX / 100,
      (width / cols - 10) / CARD_W,
      (height / rows - 10) / CARD_H_TRACE,
    );
    if (fit > best.fit) best = { cols, rows, fit };
  }
  const size = Math.min(SIZE_ARRANGE_MAX, Math.max(SIZE_MIN, Math.floor(best.fit * 100)));
  d.pins.size = size;
  const needW = ((CARD_W * size) / 100 + 6) * best.cols;
  const needH = ((CARD_H_TRACE * size) / 100 + 6) * best.rows;
  const spanU = Math.min(MAP_BOX.w, Math.max(Math.min(needW, MAP_BOX.w), width)) / MAP_BOX.w;
  const spanV = Math.min(MAP_BOX.h, Math.max(Math.min(needH, MAP_BOX.h), height)) / MAP_BOX.h;
  d.pins.a = PLACE_INDEXES.map((i) => [
    0.5 + (((i % best.cols) + 0.5) / best.cols - 0.5) * spanU,
    0.5 + ((Math.floor(i / best.cols) + 0.5) / best.rows - 0.5) * spanV,
  ]);
  if (d.pins.b) d.pins.b = copyPins(d.pins.a);
  setHomesNow(d);
}

/** 重設配置：回到 3 × 2 的預設位置；有自己的圖時牌 70%，沒有時 100% */
export function resetPinsNow(d: Doc): void {
  d.pins.size = d.map.images.some(Boolean) ? SIZE_WITH_IMAGE : SIZE_DEFAULT;
  d.pins.a = defaultPins();
  if (d.pins.b) d.pins.b = defaultPins();
  setHomesNow(d);
}

/** 兩邊的位置是否完全相同（含原位） */
export function sameLayouts(d: Doc): boolean {
  if (!d.pins.b) return true;
  const eq = (x: readonly Pin[], y: readonly Pin[]) =>
    x.every((p, i) => p[0] === y[i][0] && p[1] === y[i][1]);
  return eq(d.pins.a, d.pins.b) && eq(d.pins.homes[0], d.pins.homes[1]);
}

/** 改成連動：兩邊都用 side 的位置與原位 */
export function linkPinsTo(d: Doc, side: Side): void {
  const keep = copyPins(pinsOf(d, side));
  const home = copyPins(d.pins.homes[d.pins.b ? side : 0]);
  d.pins.a = keep;
  d.pins.b = null;
  d.pins.homes = [home, copyPins(home)];
  clampAllPins(d);
}

/* ---------- 檢算 ---------- */

export type IssueTarget =
  | { kind: 'field'; id: string }
  | { kind: 'pin'; side: Side; place: number };

export interface PuzzleIssue {
  level: 'error' | 'warning';
  code: string;
  message: string;
  target?: IssueTarget;
}

export interface PuzzleCheck {
  issues: PuzzleIssue[];
  errors: number;
  warnings: number;
  /** 有問題的地點（地點分頁的列） */
  badPlaces: Set<number>;
  /** 有問題的牌（A、B） */
  badPins: [Set<number>, Set<number>];
  /** 路線檢算通過（有其他錯誤時不跑） */
  verified: boolean;
}

/** 介面上的欄位 id（檢算的「前往要修的地方」用） */
export const FIELD_IDS = {
  answer: 'emp-answer',
  title: 'emp-title',
  era: (s: Side) => `emp-era-${s}`,
  room: (s: Side, i: number) => `emp-room-${s}-${i}`,
  trace: (s: Side, i: number) => `emp-trace-${s}-${i}`,
  /** 結局（共用）與各自的結局 */
  ending: 'emp-ending',
  endingFor: (s: Side) => `emp-ending-${s}`,
  /** 第三批：UV 訊息、跨時代的記號的種類與便利貼的字 */
  uv: (s: Side) => `emp-uv-${s}`,
  markKind: (i: number) => `emp-mark-${i}`,
  markText: (i: number) => `emp-note-${i}`,
};

/** 公開的文字拿掉這些分隔字元之後含答案時提醒（例：2024-0417、4/17） */
const SEPARATORS = /[-‐‑‒–—−/／.．:：年月日\s]/gu;

export function checkPuzzle(d: Doc): PuzzleCheck {
  const issues: PuzzleIssue[] = [];
  const badPlaces = new Set<number>();
  const badPins: [Set<number>, Set<number>] = [new Set(), new Set()];
  const err = (code: string, message: string, target?: IssueTarget) => {
    if (!issues.some((x) => x.message === message))
      issues.push({ level: 'error', code, message, target });
  };
  const warn = (code: string, message: string, target?: IssueTarget, front = false) => {
    if (issues.some((x) => x.message === message)) return;
    const item: PuzzleIssue = { level: 'warning', code, message, target };
    if (front) {
      const at = issues.findIndex((x) => x.level === 'warning');
      issues.splice(at < 0 ? issues.length : at, 0, item);
    } else issues.push(item);
  };

  if (!isValidAnswer(d.answer))
    err('answer', d.answer ? S.check.answer(d.answer) : S.check.answerEmpty, {
      kind: 'field',
      id: FIELD_IDS.answer,
    });
  if (!nameKey(d.title)) err('title', S.check.titleEmpty, { kind: 'field', id: FIELD_IDS.title });
  for (const s of SIDES) {
    const L = sideLetter(s);
    if (!nameKey(d.eras[s])) err('era', S.check.era(L), { kind: 'field', id: FIELD_IDS.era(s) });
    const lists = [
      {
        list: d.rooms[s],
        code: 'rooms',
        empty: (i: number) => S.check.roomEmpty(L, i + 1),
        twice: (name: string, i: number, j: number) => S.check.roomTwice(L, name, i + 1, j + 1),
        id: (i: number) => FIELD_IDS.room(s, i),
      },
    ];
    if (d.clue === 'trace')
      lists.push({
        list: d.traces[s],
        code: 'traces',
        empty: (i: number) => S.check.traceEmpty(L, i + 1),
        twice: (name: string, i: number, j: number) => S.check.traceTwice(L, name, i + 1, j + 1),
        id: (i: number) => FIELD_IDS.trace(s, i),
      });
    for (const { list, code, empty, twice, id } of lists) {
      const keys = list.map(nameKey);
      let first = -1;
      keys.forEach((k, i) => {
        if (!k || keys.indexOf(k) !== keys.lastIndexOf(k)) {
          badPlaces.add(i);
          badPins[s].add(i);
          if (first < 0) first = i;
        }
      });
      if (first < 0) continue;
      /* 一張圖只報第一個（空白或第一組重複），其他的列都已經標紅框 */
      const k = keys[first];
      const message = k
        ? twice(list[first].trim(), first, keys.indexOf(k, first + 1))
        : empty(first);
      err(code, message, { kind: 'field', id: id(first) });
    }
  }

  /*
   * 結局（規格 F102、D13，第二批補上）：玩家的 HTML 有號碼鎖時，開鎖之後要給玩家看的結局不能空白。
   * 各自的結局時，空白的那一邊各報一則。
   */
  if (d.story.autoUnlock) {
    if (!d.story.separateEndings) {
      if (!d.story.ending.trim())
        err('ending', S.check.endingEmpty, { kind: 'field', id: FIELD_IDS.ending });
    } else
      for (const s of SIDES)
        if (!d.story.endings[s].trim())
          err('ending', S.check.endingEmptyFor(sideLetter(s)), {
            kind: 'field',
            id: FIELD_IDS.endingFor(s),
          });
  }

  /* 牌超出地圖、重疊（連動時只看 A，兩邊都標） */
  const [w, h] = cardSize(d);
  const layouts: Side[] = d.pins.b ? [0, 1] : [0];
  for (const s of layouts) {
    const where = d.pins.b ? S.check.whereSide(sideLetter(s)) : '';
    const mark = (i: number) => {
      badPins[s].add(i);
      if (!d.pins.b) badPins[otherSide(s)].add(i);
    };
    const centers = PLACE_INDEXES.map((i) => cardCenter(d, s, i));
    const outside: number[] = [];
    const pairs: [number, number][] = [];
    centers.forEach(([x, y], i) => {
      if (
        x - w / 2 < MAP_BOX.x - 1 ||
        x + w / 2 > MAP_BOX.x + MAP_BOX.w + 1 ||
        y - h / 2 < MAP_BOX.y - 1 ||
        y + h / 2 > MAP_BOX.y + MAP_BOX.h + 1
      ) {
        mark(i);
        outside.push(i);
      }
      for (let j = 0; j < i; j++) {
        const [x2, y2] = centers[j];
        if (Math.abs(x - x2) < w + CARD_GAP && Math.abs(y - y2) < h + CARD_GAP) {
          mark(i);
          mark(j);
          pairs.push([j, i]);
        }
      }
    });
    if (outside.length)
      err('outside', S.check.outside(outside.map((i) => i + 1).join('、'), where), {
        kind: 'pin',
        side: s,
        place: outside[0],
      });
    if (pairs.length) {
      const shown = pairs.slice(0, 3).map(([i, j]) => S.check.overlapPair(i + 1, j + 1));
      if (pairs.length > 3) shown.push('…');
      err('overlap', S.check.overlap(shown.join('、'), where), {
        kind: 'pin',
        side: s,
        place: pairs[0][1],
      });
    }
  }

  /* 提醒 */
  for (const s of SIDES) {
    const img = d.map.images[s];
    if (!img) continue;
    const f = imageFrame(img);
    const off = PLACE_INDEXES.filter((i) => {
      const [u, v] = pinsOf(d, s)[i];
      return Math.abs(u - 0.5) * MAP_BOX.w > f.w / 2 || Math.abs(v - 0.5) * MAP_BOX.h > f.h / 2;
    });
    if (off.length) {
      warn('offImage', S.check.offImage(sideLetter(s), off.map((i) => i + 1).join('、')), {
        kind: 'pin',
        side: s,
        place: off[0],
      });
      break;
    }
  }
  const longName = d.rooms.flat().find((r) => Array.from(r.trim()).length > ROOM_NAME_LONG);
  if (d.pins.size < SIZE_SMALL) warn('small', S.check.smallSize(d.pins.size));
  else if (longName)
    warn('small', S.check.longName(longName.trim(), Array.from(longName.trim()).length));
  const imgs = d.map.images;
  if (imgs.some(Boolean) && imgs.some((x) => !x)) {
    const has: Side = imgs[0] ? 0 : 1;
    warn(
      'oneImage',
      S.check.oneImage(sideLetter(has), sideLetter(otherSide(has)), S.plans[d.map.plan]),
    );
  }
  if (d.clue === 'position' && imgs.some(Boolean)) warn('positionImage', S.check.positionImage);
  /*
   * 跨時代的記號擠不下（D47）：試過上方、下方、4 種偏移、3 種大小都會蓋到牌或超出圖時提醒（記號畫在牌的下面，
   * 牌上的字照樣看得到，所以只是提醒）。兩張圖分開看，只報第一張。
   */
  for (const s of SIDES) {
    const crowded = crowdedMarks(d, s);
    if (!crowded.length) continue;
    warn('crowdedMark', S.check.crowdedMark(sideLetter(s), crowded.map((i) => i + 1).join('、')), {
      kind: 'field',
      id: FIELD_IDS.markKind(crowded[0]),
    });
    break;
  }
  if (imgs[0] && imgs[1] && imgs[0].id !== imgs[1].id) {
    const ra = imgs[0].width / imgs[0].height;
    const rb = imgs[1].width / imgs[1].height;
    if (Math.abs(ra - rb) > ASPECT_TOLERANCE)
      warn('aspect', S.check.aspect(ra.toFixed(2), rb.toFixed(2)));
  }
  if (d.clue === 'trace') {
    const ka = d.traces[0].map(nameKey);
    const kb = d.traces[1].map(nameKey);
    const i = ka.findIndex((x, i0) => !!x && kb.some((y, j) => j !== i0 && y === x));
    if (i >= 0) {
      const j = kb.indexOf(ka[i]);
      warn('sameTrace', S.check.sameTrace(d.traces[0][i].trim(), i + 1, j + 1), undefined, true);
    }
    warn('traceMeaning', S.check.traceMeaning);
  }

  /*
   * 路線（沒有其他錯誤時才跑）：介面上房間名空白或重複會先報錯，路線又是工具排的，正常操作不會走到這個錯誤；
   * 這是給手改過的專案檔或存檔的保險（規格 3.5）。
   */
  let verified = false;
  if (!issues.some((x) => x.level === 'error')) {
    const trial = simulateRoute(d);
    const want = d.order.slice(0, d.answer.length).join(',');
    if (trial.read !== d.answer || trial.path.join(',') !== want) err('route', S.check.route);
    else verified = true;
  }

  /* 公開的文字裡有答案：寫出在哪裡（第一個） */
  if (d.answer.length >= ANSWER_MIN && /^[0-9]+$/.test(d.answer)) {
    const shown: [string, string][] = [
      [S.check.shownTitle, d.title],
      ...SIDES.map((s): [string, string] => [S.check.shownEra(sideLetter(s)), d.eras[s]]),
      ...SIDES.flatMap((s) =>
        PLACE_INDEXES.map((i): [string, string] => [
          S.check.shownRoom(sideLetter(s), i + 1),
          d.rooms[s][i],
        ]),
      ),
      ...(d.clue === 'trace'
        ? SIDES.flatMap((s) =>
            PLACE_INDEXES.map((i): [string, string] => [
              S.check.shownTrace(sideLetter(s), i + 1),
              d.traces[s][i],
            ]),
          )
        : []),
      [S.check.shownIntro, d.story.intro],
      ...SIDES.map((s): [string, string] => [S.check.shownUv(sideLetter(s)), d.uv[s]]),
      ...PLACE_INDEXES.filter((i) => d.marks.list[i].kind === 'note').map((i): [string, string] => [
        S.check.shownNote(i + 1),
        d.marks.list[i].text,
      ]),
    ];
    const hit = shown.find(([, x]) => nameKey(x).replace(SEPARATORS, '').includes(d.answer));
    if (hit) warn('answerShown', S.check.answerShown(d.answer, hit[0]));
  }

  const errors = issues.filter((x) => x.level === 'error').length;
  /* 錯誤排在提醒前面 */
  issues.sort((a, b) => (a.level === b.level ? 0 : a.level === 'error' ? -1 : 1));
  return {
    issues,
    errors,
    warnings: issues.length - errors,
    badPlaces,
    badPins,
    verified,
  };
}

/* ---------- 地圖上的規則、提示、念的位數 ---------- */

/** 每張地圖下方的玩法：這一張的角色、四格的流程、例子、小字（本站自己的寫法，規格 3.8） */
export interface SheetPlay {
  role: string;
  cycle: readonly [string, string, string, string];
  loop: string;
  example: string;
  note: string;
}

export function sheetPlay(d: Doc, side: Side): SheetPlay {
  const word = S.clue.word[d.clue];
  const room = d.rooms[side][d.order[0]] || S.sheet.empty;
  return {
    role:
      side === d.first
        ? S.play.roleStarter(room, word)
        : S.play.roleListener(sideLetter(otherSide(side))),
    cycle: S.play.cycle(word, S.sheet.next),
    loop: S.play.loop,
    example: S.play.example[d.clue],
    note: S.play.note(Math.max(ANSWER_MIN, Math.min(ANSWER_MAX, d.answer.length))),
  };
}

/** 卡住時的 4 段提示：誰念、「下一個」在自己的圖上、怎麼對線索、起點在哪兩間（最後一段可以自己寫） */
export function hintLines(d: Doc): [string, string, string, string] {
  const reader = otherSide(d.first);
  const start = d.order[0];
  return [
    S.hints.turns(sideLetter(reader), sideLetter(d.first)),
    S.hints.ownMap,
    d.pins.b ? `${S.hints[d.clue]}${S.hints.separate}` : S.hints[d.clue],
    d.story.hint.trim() ||
      S.hints.start(
        sideLetter(d.first),
        d.rooms[d.first][start] || S.sheet.empty,
        sideLetter(reader),
        d.rooms[reader][start] || S.sheet.empty,
      ),
  ];
}

/** CCFOLIA 房間的說明板上的條列（room.ts；字型載入也讀，放在這裡讓 fonts.ts 不必載入房間 ZIP 的程式） */
export function roomGuide(d: Doc, side: Side): string[] {
  const lines = [S.room.board.own, S.room.board.talk(d.answer.length), S.room.board.notes];
  if (d.uv[side].trim()) lines.push(S.room.board.uv);
  lines.push(S.room.board.done);
  return lines;
}

/** 這一邊念第幾位（1 起算） */
export function readsOf(d: Doc, side: Side): number[] {
  return routeSteps(d)
    .filter((st) => st.side === side)
    .map((st) => st.k + 1);
}

/* ---------- FILE 代碼 ---------- */

/** 不容易看錯的 26 個字（沒有 0／O、1／I／L、5／S、8／B、Z） */
const CODE_CHARS = 'ACDEFGHJKMNPQRTUVWXY234679';

/** 這一邊的紙有沒有用到第三批的紙質與老化 */
export const finishUsed = (f: Doc['paper']['finish'][number]): boolean =>
  f.texture !== 'none' || f.sun > 0 || f.stain > 0 || f.fold !== 'none';

/**
 * 算代碼用的內容：第三批的紙質與老化、跨時代的記號、UV 都沒用到時拿掉那幾個欄位，
 * 第一、二批做的題目（存檔、專案檔）代碼和以前相同（D44）。
 */
function codeView(d: Doc): unknown {
  const finishOn = d.paper.finish.some(finishUsed);
  const marksOn = d.marks.list.some((m) => m.kind !== 'none');
  const uvOn = d.uv.some((t) => t.trim());
  if (finishOn && marksOn && uvOn) return d;
  const out: Record<string, unknown> = { ...d };
  if (!finishOn) {
    const { finish: _f, ...paper } = d.paper;
    out.paper = paper;
  }
  if (!marksOn) delete out.marks;
  if (!uvOn) delete out.uv;
  return out;
}

/**
 * FILE 代碼：5 個字，由整份題目（含 salt）算出來——內容一改就換，A、B 的代碼相同才是同一份。
 */
export function fileCodeOf(d: Doc): string {
  const s = JSON.stringify(codeView(d));
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  /* 再攪一次，讓相近的內容也差很多 */
  h = (h ^ (h >>> 16)) >>> 0;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  let out = '';
  for (let i = 0; i < 5; i++) {
    out += CODE_CHARS[h % CODE_CHARS.length];
    h = Math.floor(h / CODE_CHARS.length);
  }
  return out;
}
