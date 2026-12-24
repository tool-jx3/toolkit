/** PSD 的圖層、圖檔的檔名 → 部位與零件（只看名字與結構，不碰像素） */
import type { PsdGroupInfo, PsdLayerInfo } from '@/core/decode';
import { BLENDS, type Blend } from './model';

export type LayerHead = Omit<PsdLayerInfo, 'rgba' | 'mask'>;
/** 一張要疊起來的圖層（在 PSD 清單的第幾個）；clip＝剪裁到同一個零件裡的第幾個（-1＝沒有） */
export interface PlanLayer {
  index: number;
  opacity: number;
  blend: Blend;
  clip: number;
  tint: boolean;
}
export interface PlanItem {
  name: string;
  shown: boolean;
  layers: PlanLayer[];
}
export interface PlanPart {
  name: string;
  /** 沒有放在群組裡的圖層：一直都在，選單裡看不到 */
  fixed: boolean;
  items: PlanItem[];
}

export const blendOf = (psd: string): Blend => {
  const v = psd.replace(/ /g, '-');
  if (v === 'linear-dodge') return 'lighter';
  if (v === 'linear-burn' || v === 'darker-color') return 'multiply';
  if (v === 'lighter-color') return 'lighten';
  return (BLENDS as readonly string[]).includes(v) ? (v as Blend) : 'source-over';
};
/** 「01_身體」→「身體」；只有數字的照舊 */
export const plainName = (raw: string, fallback: string): string => {
  const t = raw.trim();
  return (
    t.replace(/^\d+(?:[\s._\-、]+(?=[^\s._\-、])|(?=[^\s._\-、\d]))/, '') ||
    t ||
    fallback
  ).slice(0, 40);
};
/** 名字有「換色」：同一個零件裡只有這種圖層會換色 */
const TINT = /換色|可換|tint|recolou?r/i;
const NEED =
  /臉|脸|顔|頭部|衣服|服裝|服装|上衣|clothes|outfit|身體|身体|素體|素体|皮膚|肌|眼睛|^眼$|目|嘴|口|body|face|skin|eye|mouth|base/i;
export const needByName = (name: string): boolean =>
  NEED.test(name) && !/眼鏡|眼罩|面具|口罩|glass|mask|patch|裝飾|飾/i.test(name);

/** 整份都包在同一個群組裡（「角色」→ 每個部位）時，不算那一層 */
function depthOf(layers: readonly LayerHead[]): number {
  let depth = 0;
  for (;;) {
    const top = new Set<PsdGroupInfo | undefined>(layers.map((l) => l.groups[depth]));
    const next = new Set<PsdGroupInfo | undefined>(layers.map((l) => l.groups[depth + 1]));
    if (top.size !== 1 || top.has(undefined) || next.has(undefined) || next.size < 2) return depth;
    /* 只有一個部位、零件都是群組：下一層底下再也沒有群組時停住 */
    if (!layers.some((l) => l.groups[depth + 2]) && !manyInside(layers, depth + 1)) return depth;
    depth++;
  }
}
/** 下一層的群組裡大多不只一張圖（那一層是部位，不是零件） */
function manyInside(layers: readonly LayerHead[], depth: number): boolean {
  const count = new Map<PsdGroupInfo, number>();
  for (const l of layers) {
    const g = l.groups[depth];
    if (g) count.set(g, (count.get(g) ?? 0) + 1);
  }
  const many = [...count.values()].filter((n) => n > 1).length;
  return many * 2 >= count.size;
}

export function planPsd(layers: readonly LayerHead[]): PlanPart[] {
  const base = layers.length ? depthOf(layers) : 0;
  const parts: PlanPart[] = [];
  const partAt = new Map<PsdGroupInfo, PlanPart>();
  const itemAt = new Map<PsdGroupInfo, PlanItem>();
  /** 上一個圖層放進哪裡（剪裁的圖層跟著它） */
  const last: { part?: PlanPart; item?: PlanItem } = {};
  for (const l of layers) {
    const g = l.groups[base];
    const sub = l.groups[base + 1];
    let part: PlanPart;
    let item: PlanItem;
    /* 藏起來的零件照樣收；零件「裡面」藏起來的圖層不要 */
    const inner = sub ? l.groups.slice(base + 2) : [];
    if (sub && (l.hidden || inner.some((x) => x.hidden))) continue;
    if (!g) {
      if (l.hidden) continue;
      const prev = parts[parts.length - 1];
      part = prev?.fixed ? prev : { name: plainName(l.name, '底圖'), fixed: true, items: [] };
      if (part !== prev) parts.push(part);
      item = part.items[0] ?? { name: part.name, shown: true, layers: [] };
      if (!part.items.length) part.items.push(item);
    } else {
      part = partAt.get(g) ?? { name: plainName(g.name, '部位'), fixed: false, items: [] };
      if (!partAt.has(g)) {
        partAt.set(g, part);
        parts.push(part);
      }
      if (sub) {
        item = itemAt.get(sub) ?? {
          name: plainName(sub.name, `${part.items.length + 1}`),
          shown: !sub.hidden,
          layers: [],
        };
        if (!itemAt.has(sub)) {
          itemAt.set(sub, item);
          part.items.push(item);
        }
      } else if (l.clipping && last.item && last.part === part) item = last.item;
      else {
        item = {
          name: plainName(l.name, `${part.items.length + 1}`),
          shown: !l.hidden,
          layers: [],
        };
        part.items.push(item);
      }
    }
    let clip = -1;
    if (l.clipping)
      for (let i = item.layers.length - 1; i >= 0; i--)
        if (item.layers[i]!.clip < 0) {
          clip = i;
          break;
        }
    item.layers.push({
      index: l.index,
      opacity: l.groups.slice(base).reduce((n, x) => n * x.opacity, l.opacity),
      blend: blendOf(l.blendMode),
      clip,
      tint: true,
    });
    Object.assign(last, { part, item });
  }
  /* 只要有一層的名字寫了「換色」，其他層就不換 */
  const nameAt = new Map(
    layers.map((l) => [
      l.index,
      `${l.name} ${l.groups
        .slice(base + 2)
        .map((x) => x.name)
        .join(' ')}`,
    ]),
  );
  for (const p of parts)
    for (const i of p.items)
      if (i.layers.length > 1 && i.layers.some((x) => TINT.test(nameAt.get(x.index) ?? '')))
        for (const x of i.layers) x.tint = TINT.test(nameAt.get(x.index) ?? '');
  return parts
    .map((p) => ({ ...p, items: p.items.filter((i) => i.layers.length) }))
    .filter((p) => p.items.length);
}

/** 「帽子後」「後髮」這種，跟著哪個部位：回傳在清單的第幾個，沒有＝-1 */
export function backOf(names: readonly string[], n: number): number {
  const m = /^(.+?)[\s_\-（(]*(?:的?後面|後|的?背面|back|behind)[）)]?$/i.exec(names[n] ?? '');
  if (!m) return -1;
  const lead = m[1]!.trim();
  return names.findIndex(
    (v, i) => i !== n && v.replace(/[\s_\-（(]*(?:的?前面|前|front)[）)]?$/i, '') === lead,
  );
}

export interface FileName {
  part: string;
  item: string;
}
/** 「身體/圓臉.png」「身體_圓臉.png」→ 部位與零件；都沒有的話部位是空的 */
export function readFileName(path: string): FileName {
  const dirs = path.split(/[\\/]/).filter(Boolean);
  const file = (dirs.pop() ?? '').replace(/\.[a-z0-9]+$/i, '');
  const dir = dirs.pop() ?? '';
  if (dir) return { part: dir, item: file };
  const bare = file.replace(/^\d+[\s._\-、]+(?=\S)/, '');
  const m = /^([^_\-＿－]+)[_\-＿－]+(.+)$/.exec(bare);
  if (!m) return { part: '', item: file };
  return { part: file.slice(0, file.length - bare.length) + m[1]!, item: m[2]! };
}
const byName = new Intl.Collator('zh-Hant-TW', { numeric: true });
/** 檔案照名字分組：部位照最前面的數字排，沒有數字的照出現的順序 */
export function planFiles<T>(files: readonly { path: string; file: T }[]): {
  part: string;
  items: { name: string; file: T }[];
}[] {
  const out = new Map<string, { raw: string; items: { raw: string; file: T }[] }>();
  for (const f of files) {
    const n = readFileName(f.path);
    const g = out.get(n.part) ?? { raw: n.part, items: [] };
    g.items.push({ raw: n.item, file: f.file });
    out.set(n.part, g);
  }
  const groups = [...out.values()];
  if (groups.every((g) => /^\d/.test(g.raw))) groups.sort((a, b) => byName.compare(a.raw, b.raw));
  return groups.map((g) => ({
    part: plainName(g.raw, '零件'),
    items: g.items
      .sort((a, b) => byName.compare(a.raw, b.raw))
      .map((i) => ({ name: plainName(i.raw, '零件'), file: i.file })),
  }));
}
