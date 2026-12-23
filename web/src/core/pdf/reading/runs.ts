/**
 * PDF 引擎給的文字（core/pdf 的 PageTextRun）→ 版面分析用的段落：
 * - 換掉「長得一樣、其實是別的字」的字元（F19）；
 * - 補回 pdf.js 不給寬度的破折號（F20）。
 * 規則與對照表參考原作（MIT，見 tools/pdf-reader/UPSTREAM_LICENSE）；部首的字形依文件的語言選，是本站加的（D3）。
 */
import type { PageText } from '@/core/pdf';
import { quantile } from './columns';

/** 一段文字：x0～x1 是左右端，baseline 是基線，size 是字高（pt，左上角是原點） */
export interface Run {
  text: string;
  x0: number;
  x1: number;
  baseline: number;
  size: number;
  /** 直書或轉了方向的字：不列入橫書的行 */
  sideways: boolean;
  /** 每頁重複的頁首、頁尾、頁碼（markRunningHeads 標的） */
  head?: boolean;
}

export interface Sheet {
  /** 第幾頁（從 1 起） */
  number: number;
  width: number;
  height: number;
  runs: Run[];
}

/**
 * NFKC 換不回來、或換成舊字與半形的字元。左邊是 PDF 裡的，右邊是一般的寫法；一格兩個字。
 * Chrome、Edge 存的 PDF 常把漢字寫成同字形的部首（⽇ → 日），複製出來搜尋不到。
 */
const PAIRS =
  'ʻ‘ ʼ’ ‵｀ ∕／ ⺎兀 ⺐尢 ⺒巳 ⺓幺 ⺔彑 ⺙攵 ⺛旡 ⺠民 ⻁虎 ⻄西 ⻑長 ⻘青 ⻤鬼 ⻨麦 ⻩黄 ⻫斉 ⻭歯 ⻯竜 ⻲亀 ︓： ︔； ︕！ ︖？';
const LOOKALIKES = new Map(PAIRS.split(' ').map((p) => [p[0], p[1]]));
/** 日文和中文寫法不同的：日文的文件換成右邊的，其他照 NFKC（戶、黑；間隔號 ‧ 不動） */
const JAPANESE_ONLY = new Map([
  ['\u2f3e', '戸'],
  ['\u2fca', '黒'],
  ['\u2027', '・'],
]);

const SUSPECT =
  /[\u02bb\u02bc\u2027\u2035\u2215\u2329\u232a\u2e80-\u2fdf\uf900-\ufaff\ufe13-\ufe16]/g;

export function plainLetters(text: string, japanese: boolean): string {
  return text.replace(
    SUSPECT,
    (c) =>
      (japanese ? JAPANESE_ONLY.get(c) : undefined) ?? LOOKALIKES.get(c) ?? c.normalize('NFKC'),
  );
}

/** 有假名就當成日文的文件（譯本裡零星的假名不算：至少占全部字數的 5%） */
export function looksJapanese(pages: readonly PageText[]): boolean {
  let kana = 0;
  let all = 0;
  for (const page of pages) {
    for (const run of page.runs) {
      all += run.text.length;
      kana += run.text.match(/[ぁ-ゖァ-ヺ]/g)?.length ?? 0;
    }
  }
  return kana > 0 && kana >= all * 0.05;
}

/** 破折號有時寫成 U+0336（疊在前一個字上的刪除線） */
const STROKE = '\u0336';
/** 每個字後面都跟著一條：是真的刪除線，不是破折號 */
const STRUCK_THROUGH = /(?:(?!\u0336)[\s\S]\u0336){3}/;

export function toSheet(number: number, page: PageText, japanese: boolean): Sheet {
  const whole = page.runs.map((r) => r.text).join('');
  const strokesAreDashes = whole.includes(STROKE) && !STRUCK_THROUGH.test(whole);
  /* 前面的破折號讓後面的文字往左偏了多少；上一段（沒有補償前）的右端與基線 */
  let shift = 0;
  let before: { x: number; baseline: number } | null = null;

  const runs = page.runs.map((r): Run => {
    let { text, x } = r;
    let extra = 0;
    if (strokesAreDashes) {
      const follows =
        before !== null &&
        Math.abs(r.baseline - before.baseline) <= r.size * 0.1 &&
        x >= before.x - r.size &&
        x <= before.x + shift - r.size * 0.5;
      if (!follows) shift = 0;
      before = { x: x + r.length, baseline: r.baseline };
      x += shift;
      extra = (text.split(STROKE).length - 1) * r.size;
      shift += extra;
      text = text.replaceAll(STROKE, '—');
    }
    return {
      text: plainLetters(text, japanese),
      x0: x,
      x1: x + (r.sideways ? r.size : r.length + extra),
      baseline: r.baseline,
      size: r.size,
      sideways: r.sideways,
    };
  });
  return { number, width: page.widthPt, height: page.heightPt, runs };
}

/* ---------- 頁首、頁尾與頁碼（本站加的，F09） ---------- */

/** 只看頁面最上面與最下面這麼高的範圍（佔頁高的比例） */
const HEAD_ZONE = 0.12;
const FOOT_ZONE = 0.1;

/**
 * 標出每頁重複的文字：在頁面的上下端、同樣的高度、去掉數字之後一樣（所以頁碼也算）、出現在 3 頁以上
 * （5 頁以內的 PDF 是 2 頁）。左右頁的位置常不一樣，所以只比高度。字比內文大的是章名（「第 1 章」「第 2 章」去掉數字也一樣），不算。
 */
export function markRunningHeads(sheets: readonly Sheet[]): void {
  const body = quantile(
    sheets.flatMap((s) => s.runs.map((r) => r.size)),
    0.5,
  );
  const groups = new Map<string, { runs: Run[]; pages: Set<number> }>();
  for (const { number, height, runs } of sheets) {
    for (const r of runs) {
      if (r.size > body * 1.15) continue;
      if (r.baseline > height * HEAD_ZONE && r.baseline - r.size < height * (1 - FOOT_ZONE))
        continue;
      const words = r.text.normalize('NFKC').replace(/[\d\s\-–—.·|/]/g, '');
      const key = `${Math.round(r.baseline / 3)} ${words}`;
      const group = groups.get(key) ?? { runs: [], pages: new Set() };
      group.runs.push(r);
      group.pages.add(number);
      groups.set(key, group);
    }
  }
  const enough = sheets.length <= 5 ? 2 : 3;
  for (const { runs, pages } of groups.values()) {
    if (pages.size >= enough) for (const r of runs) r.head = true;
  }
}
