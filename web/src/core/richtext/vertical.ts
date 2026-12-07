/**
 * 直書排版（2026-12-07，線索道具產生器的古文書・手記與報紙直書加的；以後別的工具也能用）。
 *
 * 字從上往下排成一行、行從右往左（行的 x 由呼叫端決定）。規則照台灣的直排（W3C「中文排版需求」的繁體中文）：
 * - **正立**：中日韓文字、全形符號；句讀（，。、．；！？）放在字格正中央——繁中字型的句讀本來就置中，所以不位移。
 * - **轉 90°**：括號、引號、破折號、刪節號、冒號、分號、波浪號等（`core/typeset` 的 `ROTATE_V`），
 *   以及半形英數與符號（一串一串沿著行轉 90°，沿行的長度＝橫寫時的寬度）。
 * - **縱中橫**：前後都不是半形英數的 1～`tcy` 位半形數字（預設 2），橫排在一個字格裡（呼叫端放不下時橫向壓縮，`tcyScaleX`）。
 * - **換行**同橫書的 'word' 規則（`./breaks`）：句讀不放行首、左括號不放行尾、英數字詞不拆開（比整行還長時才逐字切）、
 *   空白掛在行尾不換行。每一段（原文的換行）從新的一行開始。
 *
 * ```ts
 * const cols = layoutVertical(doc, { height: 400, size: 16, measure: (t) => ctx.measureText(t).width });
 * cols.forEach((col, i) => {
 *   const cx = right - i * pitch - 8;               // 第 i 行的中心 x（從右往左）
 *   for (const c of col.cells) drawCell(c, cx, top + c.y + c.adv / 2);
 * });
 * ```
 */
import { isWide, ROTATE_V } from '../typeset/chars';
import { type BreakItem, isBreakSpace, wordBreaks } from './breaks';
import type { RichDoc, RichRun } from './index';

/** 一格的方向：正立、轉 90°（順時針）、縱中橫 */
export type VerticalOrient = 'upright' | 'rotate' | 'tcy';

export interface VerticalCell {
  /** 這一格的字（縱中橫是好幾個字） */
  text: string;
  run: RichRun;
  orient: VerticalOrient;
  /** 從行首量的起點（含前面的字距與留白） */
  y: number;
  /** 沿著行佔的長度（含字距、前後的留白） */
  adv: number;
  /** 字畫在 y + before 開始的 (adv − before − after − 字距) 範圍的中央 */
  before: number;
  /** 字本身沿著行的長度（不含字距、留白） */
  body: number;
}

export interface VerticalColumn {
  cells: VerticalCell[];
  /** 這一行的長度（不含行尾的空白） */
  length: number;
  /** 屬於第幾段（doc.lines 的索引） */
  line: number;
  /** 是不是這一段的最後一行 */
  last: boolean;
}

export interface VerticalLayoutOptions {
  /** 一行的長度上限（px） */
  height: number;
  /** 字級：正立的字、縱中橫各佔一格 */
  size: number;
  /** 一段字橫寫時的寬度（轉 90° 的字沿著行佔這個長度；縱中橫用來算壓縮） */
  measure: (text: string, run: RichRun) => number;
  /** 每一格後面的字距 */
  spacing?: number;
  /** 縱中橫最多幾位數（預設 2；0＝不用，數字也轉 90°） */
  tcy?: number;
  /** 片段的第一格前、最後一格後多留的長度（例：塗黑頭尾的留白） */
  pad?: (run: RichRun) => { before: number; after: number };
}

/** 半形英數（縱中橫的判斷用） */
const HALF_ALNUM = /^[0-9A-Za-z]$/;
const DIGIT = /^[0-9]$/;

/** 一個字在直書時的方向（縱中橫另外判斷） */
export function verticalOrient(ch: string): 'upright' | 'rotate' {
  if (ch === '　') return 'upright';
  if (!isWide(ch)) return 'rotate';
  return ROTATE_V.has(ch) ? 'rotate' : 'upright';
}

/** 縱中橫的橫向壓縮：字寬超過字格的 0.92 時壓到剛好放下 */
export const tcyScaleX = (width: number, size: number): number =>
  width > size * 0.92 && width > 0 ? (size * 0.92) / width : 1;

interface Unit extends BreakItem {
  run: RichRun;
  orient: VerticalOrient;
  adv: number;
  before: number;
  body: number;
}

/** 一段的字切成格（縱中橫的數字合成一格） */
function unitsOf(
  runs: readonly RichRun[],
  o: VerticalLayoutOptions,
  spacing: number,
  tcyMax: number,
): Unit[] {
  const flat: { ch: string; run: RichRun; first: boolean; last: boolean }[] = [];
  for (const run of runs) {
    const cs = Array.from(run.text);
    cs.forEach((ch, i) => {
      flat.push({ ch, run, first: i === 0, last: i === cs.length - 1 });
    });
  }
  const out: Unit[] = [];
  for (let i = 0; i < flat.length; i++) {
    const f = flat[i];
    let text = f.ch;
    let orient: VerticalOrient = verticalOrient(f.ch);
    let lastIdx = i;
    if (tcyMax > 0 && DIGIT.test(f.ch)) {
      /* 同一個片段裡連續的半形英數；全部是數字、位數不超過上限、前後都不是半形英數時縱中橫 */
      let j = i;
      while (j + 1 < flat.length && flat[j + 1].run === f.run && HALF_ALNUM.test(flat[j + 1].ch))
        j++;
      const prevAlnum = i > 0 && HALF_ALNUM.test(flat[i - 1].ch);
      const seq = flat.slice(i, j + 1).map((x) => x.ch);
      if (!prevAlnum && seq.length <= tcyMax && seq.every((c) => DIGIT.test(c))) {
        text = seq.join('');
        orient = 'tcy';
        lastIdx = j;
      }
    }
    const run = f.run;
    const body =
      orient === 'upright' || orient === 'tcy'
        ? text === ' '
          ? o.measure(text, run)
          : o.size
        : isWide(f.ch)
          ? o.size
          : o.measure(text, run);
    const pad = o.pad?.(run);
    const before = f.first && pad ? pad.before : 0;
    const after = flat[lastIdx].last && pad ? pad.after : 0;
    out.push({
      ch: text,
      run,
      orient,
      adv: Math.max(0, body + spacing) + before + after,
      before,
      body,
    });
    i = lastIdx;
  }
  return out;
}

/**
 * 直書：排成好幾行（每一段至少一行；空段是一個空行）。行的長度不超過 `height`
 * （行首禁則的字掛在行尾時例外，同橫書）。
 */
export function layoutVertical(doc: RichDoc, o: VerticalLayoutOptions): VerticalColumn[] {
  const spacing = o.spacing ?? 0;
  const tcyMax = Math.max(0, Math.floor(o.tcy ?? 2));
  const height = Math.max(1, o.height);
  const cols: VerticalColumn[] = [];
  doc.lines.forEach((line, li) => {
    const units = unitsOf(line.runs, o, spacing, tcyMax);
    const sum = [0];
    for (const u of units) sum.push(sum[sum.length - 1] + u.adv);
    const starts = units.length
      ? wordBreaks(units, (from, to) => sum[to] - sum[from] <= height + 1e-6)
      : [0];
    starts.forEach((s, ri) => {
      const e = ri + 1 < starts.length ? starts[ri + 1] : units.length;
      const cells: VerticalCell[] = [];
      let y = 0;
      let trail = 0;
      for (let i = s; i < e; i++) {
        const u = units[i];
        cells.push({
          text: u.ch,
          run: u.run,
          orient: u.orient,
          y,
          adv: u.adv,
          before: u.before,
          body: u.body,
        });
        y += u.adv;
        trail = isBreakSpace(u.ch) ? trail + u.adv : 0;
      }
      cols.push({ cells, length: y - trail, line: li, last: ri === starts.length - 1 });
    });
  });
  return cols;
}
