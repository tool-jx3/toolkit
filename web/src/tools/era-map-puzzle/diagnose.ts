/**
 * 帶團進行的診斷（規格 F106、3.12）：GM 把玩家這一位說的（誰念的、找到哪一間、念了什麼數字）填進來，
 * 判斷是哪裡出了錯。判斷的順序照原作的做法：
 *   1. 念的人反了（這一位該由另一個人念）；
 *   2. 找到的房間不是這一位的那一間；
 *   3. 念的數字不對，而且剛好是對方圖上同一個位置那張牌的數字（看成對方的牌、或把對方念的當成自己的）；
 *   4. 數字不對；
 *   5. 沒有錯：只填了數字／只填了房間（另一項還要對一下）／兩項都對；兩項都沒填時不判斷。
 * 說明文字本站自己寫（strings.ts 的 S.diag）。
 */
import type { Doc, Side } from './model';
import { buildCards, cleanAnswer, type RouteStep, routeSteps } from './puzzle';

export type DiagKind =
  | 'empty'
  | 'reader'
  | 'room'
  | 'otherMap'
  | 'digit'
  | 'digitOnly'
  | 'roomOnly'
  | 'ok';

export interface DiagInput {
  /** 第幾位（0 起算） */
  k: number;
  /** 念的人 */
  side: Side;
  /** 找到的房間（那個人的圖上的地點；−1＝沒說） */
  place: number;
  /** 念的數字（空字串＝沒說；全形、空白照答案的規則整理） */
  digit: string;
}

export interface DiagResult {
  kind: DiagKind;
  /** 這一位應該是什麼 */
  step: RouteStep;
  /** 兩項都對（可以往下一位） */
  matched: boolean;
  /** 這一位是最後一位 */
  last: boolean;
}

/** 診斷一位；k 超出路線時回傳 null */
export function diagnoseStep(d: Doc, input: DiagInput): DiagResult | null {
  const steps = routeSteps(d);
  const step = steps[input.k];
  if (!step) return null;
  const cards = buildCards(d);
  const digit = cleanAnswer(input.digit).slice(0, 1);
  const roomWrong = input.place >= 0 && input.place !== step.place;
  const digitWrong = digit !== '' && digit !== step.digit;
  let kind: DiagKind;
  if (input.side !== step.side) kind = 'reader';
  else if (roomWrong) kind = 'room';
  else if (digitWrong && cards[step.side === 0 ? 1 : 0][step.place].digit === digit)
    kind = 'otherMap';
  else if (digitWrong) kind = 'digit';
  else if (input.place < 0 && !digit) kind = 'empty';
  else if (input.place < 0) kind = 'digitOnly';
  else if (!digit) kind = 'roomOnly';
  else kind = 'ok';
  return { kind, step, matched: kind === 'ok', last: input.k === steps.length - 1 };
}
