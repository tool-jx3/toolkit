/**
 * 輸出（規格 3.7）：CCFOLIA 角色剪貼簿 JSON（狀態、參數、聊天面板、備註）、列印（看不見的 iframe）、
 * 匯出 PNG（SVG foreignObject）。列印與 PNG 直接用預覽排好的角色卡（SheetView），版面相同。
 */
import { type CcfoliaCharacterData, serializeCharacterClipboard } from '@/ccfolia';
import { canvasToBlob } from '@/core/image';
import { PAPER_SIZES, paperFileName, printPages, rasterizeElement } from '@/core/paged';
import { type Character, numericCost, RESOURCE_KEYS, STAT_KEYS } from './model';
import { SHEET_CSS, SHEET_ROOT_CLASS } from './sheetCss';
import { RESOURCE_LABELS, S, STAT_LABELS } from './strings';

/** 檔名與列印標題：名字 →「夕色染空角色卡」 */
export function outputTitle(c: Character): string {
  return c.name.trim() || S.ccfolia.unnamed;
}

/** 一行的文字（聊天面板一行一個指令：換行與連續空白換成一個空白） */
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();

/** 聊天面板（每行一個） */
export function chatPalette(c: Character): string {
  const C = S.ccfolia;
  const lines: string[] = STAT_KEYS.map((k) => `【${STAT_LABELS[k]}】{${STAT_LABELS[k]}}`);
  const power = (name: string, cost: string, effect: string) => {
    const n = oneLine(name);
    if (!n) return;
    const c0 = oneLine(cost);
    const e = oneLine(effect);
    lines.push(`《${n}》${c0 ? C.costLine(c0) : ''}${e ? (c0 ? e : ` ${e}`) : ''}`);
    const amount = numericCost(cost);
    if (amount !== null) lines.push(`:${RESOURCE_LABELS.wonder}-${amount}`);
  };
  for (const p of c.powers) power(p.name, p.cost, p.effect);
  for (const x of c.extras) power(x.name, x.cost, x.effect);
  for (const x of c.extras) {
    const n = oneLine(x.weakness);
    if (!n) continue;
    const e = oneLine(x.weaknessEffect);
    lines.push(`${C.weakness}《${n}》${e ? ` ${e}` : ''}`);
  }
  lines.push(C.geta);
  return lines.join('\n');
}

/** 名字下方的備註：真身、年齡、性別、PL（空白的不寫） */
export function ccfoliaMemo(c: Character): string {
  const M = S.ccfolia.memo;
  return [
    c.trueForm.trim() && `${M.trueForm}：${c.trueForm.trim()}`,
    c.age.trim() && `${M.age}：${c.age.trim()}`,
    c.gender.trim() && `${M.gender}：${c.gender.trim()}`,
    c.player.trim() && `${M.player}：${c.player.trim()}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/** CCFOLIA 角色資料（剪貼簿 JSON 的 data） */
export function ccfoliaData(c: Character): CcfoliaCharacterData {
  return {
    name: outputTitle(c),
    initiative: 0,
    externalUrl: '',
    /* 這些點數沒有上限：最大值寫現在的值（狀態條從滿的開始、用掉多少看得出來） */
    status: RESOURCE_KEYS.map((k) => ({
      label: RESOURCE_LABELS[k],
      value: c.resources[k],
      max: c.resources[k],
    })),
    params: STAT_KEYS.map((k) => ({ label: STAT_LABELS[k], value: String(c.stats[k]) })),
    commands: chatPalette(c),
    memo: ccfoliaMemo(c),
  };
}

/** 輸出的欄位與順序（同 coc-sheet） */
export const CCFOLIA_FIELDS = Object.freeze([
  'name',
  'initiative',
  'externalUrl',
  'status',
  'params',
  'commands',
  'memo',
] as const);

export function ccfoliaJson(c: Character): string {
  return serializeCharacterClipboard(ccfoliaData(c), { fields: CCFOLIA_FIELDS });
}

/* ---------- 列印、PNG ---------- */

/** 列印：角色卡（A4；內容超過一頁時瀏覽器自動分頁） */
export function printSheet(
  c: Character,
  page: HTMLElement,
  dryRun = false,
): Promise<HTMLIFrameElement> {
  return printPages({
    title: outputTitle(c),
    css: SHEET_CSS,
    pages: [page.outerHTML],
    size: PAPER_SIZES.A4,
    bodyClass: SHEET_ROOT_CLASS,
    dryRun,
  });
}

/** PNG 檔名：「名字_角色卡.png」 */
export function pngFileName(c: Character): string {
  return paperFileName(`${outputTitle(c)}_${S.png.fileSuffix}`, 'png', 'sheet');
}

/** 匯出 PNG：寬 A4（scale 1 是 794 px），高度跟著內容 */
export async function sheetPng(
  page: HTMLElement,
  scale: number,
): Promise<{ blob: Blob; width: number; height: number }> {
  const canvas = await rasterizeElement(page, {
    css: SHEET_CSS,
    rootClass: SHEET_ROOT_CLASS,
    scale,
  });
  const blob = await canvasToBlob(canvas, 'image/png');
  return { blob, width: canvas.width, height: canvas.height };
}
