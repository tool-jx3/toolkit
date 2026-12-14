/**
 * 依寬度斷行（UV 訊息、便利貼上的字、CCFOLIA 房間的說明板）：用目前的字型量寬度。
 */
import type { Ctx } from './render';

/** 不放在行首的標點（接在前一個字後面）與不放在行尾的標點（接在後一個字前面） */
const NO_START = new Set(Array.from('，。、；：！？）」』》〉…—,.;:!?)]'));
const NO_END = new Set(Array.from('（「『《〈([“‘'));

/** 斷行的最小單位：英數字連在一起的一段、空白、一個字；標點黏在旁邊的字上 */
function wrapUnits(para: string): string[] {
  const raw = para.match(/[A-Za-z0-9][A-Za-z0-9'’.%-]*|\s+|./gu) ?? [];
  const out: string[] = [];
  let carry = '';
  for (const t of raw) {
    if (NO_START.has(t) && out.length && !/^\s+$/.test(out[out.length - 1])) {
      out[out.length - 1] += t;
      continue;
    }
    if (NO_END.has(t)) {
      carry += t;
      continue;
    }
    out.push(carry + t);
    carry = '';
  }
  if (carry) out.push(carry);
  return out;
}

/**
 * 把文字拆成行（用目前的字型量；UV 訊息與房間的說明板用）：先照換行，每一行再依寬度拆——
 * 中文逐字、英數字整段不拆開、標點不放在行首或行尾；一段英數字比一行還長時才逐字拆。
 */
export function wrapText(ctx: Ctx, text: string, max: number): string[] {
  const out: string[] = [];
  const fits = (s: string) => ctx.measureText(s).width <= max;
  for (const para of text.trim().split(/\r?\n/)) {
    let line = '';
    for (const unit of wrapUnits(para)) {
      if (!line && /^\s+$/.test(unit)) continue;
      if (fits(line + unit)) {
        line += unit;
        continue;
      }
      if (line) out.push(line.trimEnd());
      line = '';
      if (/^\s+$/.test(unit)) continue;
      if (fits(unit)) {
        line = unit;
        continue;
      }
      for (const ch of Array.from(unit)) {
        if (line && !fits(line + ch)) {
          out.push(line);
          line = '';
        }
        line += ch;
      }
    }
    out.push(line.trimEnd());
  }
  return out.filter((l, i, all) => l !== '' || (i > 0 && i < all.length - 1));
}
