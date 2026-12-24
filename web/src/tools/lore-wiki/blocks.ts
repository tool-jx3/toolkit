/** 內文的特別區塊：屬性怎麼讀、讀起來是什麼樣子（能力圖、年表）。編輯畫面與閱讀畫面用同一份 */
import { escapeHtml, escapeHtmlAttr } from '@/core/html';
import { asArray, asHex, asNumber, asOneOf, asRecord, asText } from '@/core/storage';
import { num } from '@/core/vector';
import { type InlineContext, inlineHtml } from './inline';
import { KINDS, type Kind } from './model';

export const PANEL_KINDS = ['fold', 'box', 'secret'] as const;
export type PanelKind = (typeof PANEL_KINDS)[number];
export const PANEL_NAMES: Record<PanelKind, string> = {
  fold: '折疊',
  box: '框',
  secret: '作者筆記',
};

/* ---------- 能力圖 ---------- */
export const ABILITY_MAX = { labels: 12, sets: 3 } as const;
export interface AbilitySet {
  name: string;
  color: string;
  values: number[];
}
export interface Abilities {
  title: string;
  style: 'radar' | 'bars';
  max: number;
  labels: string[];
  sets: AbilitySet[];
}
export const SET_COLORS = ['#b5483f', '#2f6f9f', '#3f7d58'] as const;
export const newAbilities = (): Abilities => ({
  title: '能力',
  style: 'radar',
  max: 5,
  labels: ['力量', '速度', '智慧', '魅力', '運氣'],
  sets: [{ name: '', color: SET_COLORS[0], values: [3, 4, 5, 2, 3] }],
});
export function readAbilities(a: unknown): Abilities {
  const r = asRecord(a);
  const max = asNumber(r.max, 5, 1, 9999);
  const labels = asArray(r.labels)
    .slice(0, ABILITY_MAX.labels)
    .map((x) => asText(x, '', 20));
  while (labels.length < 1) labels.push('');
  const sets = asArray(r.sets)
    .slice(0, ABILITY_MAX.sets)
    .map((x, i) => {
      const s = asRecord(x);
      const values = asArray(s.values);
      return {
        name: asText(s.name, '', 40),
        color: asHex(s.color, SET_COLORS[i] ?? SET_COLORS[0]),
        values: labels.map((_, k) => asNumber(values[k], 0, 0, max)),
      };
    });
  return {
    title: asText(r.title, '', 60),
    style: asOneOf(r.style, ['radar', 'bars'] as const, 'radar'),
    max,
    labels,
    sets: sets.length ? sets : [{ name: '', color: SET_COLORS[0], values: labels.map(() => 0) }],
  };
}

const [CX, CY, R] = [170, 136, 96];
function radarSvg(a: Abilities): string {
  const n = a.labels.length;
  const at = (i: number, k: number): [number, number] => {
    const t = (i / n) * Math.PI * 2 - Math.PI / 2;
    return [CX + Math.cos(t) * R * k, CY + Math.sin(t) * R * k];
  };
  const ring = (k: (i: number) => number) =>
    `${a.labels.map((_, i) => `${i ? 'L' : 'M'}${at(i, k(i)).map(num).join(' ')}`).join('')}Z`;
  const rings = a.max <= 10 && Number.isInteger(a.max) ? a.max : 5;
  let s = '';
  for (let k = rings; k > 0; k--)
    s += `<path d="${ring(() => k / rings)}" class="${k === rings ? 'rim' : 'ring'}"/>`;
  s += `<path d="${a.labels.map((_, i) => `M${CX} ${CY}L${at(i, 1).map(num).join(' ')}`).join('')}" class="ring"/>`;
  for (const set of a.sets)
    s += `<path d="${ring((i) => (set.values[i] ?? 0) / a.max)}" fill="${set.color}" fill-opacity=".26" stroke="${set.color}" stroke-width="2.5" stroke-linejoin="round"/>`;
  a.labels.forEach((label, i) => {
    const [x, y] = at(i, 1.17);
    const c = Math.cos((i / n) * Math.PI * 2 - Math.PI / 2);
    const anchor = c > 0.25 ? 'start' : c < -0.25 ? 'end' : 'middle';
    const value =
      a.sets.length === 1
        ? `<tspan class="v" dx="5">${num(a.sets[0]?.values[i] ?? 0)}</tspan>`
        : '';
    s += `<text x="${num(x)}" y="${num(y)}" text-anchor="${anchor}" dominant-baseline="central">${escapeHtml(label)}${value}</text>`;
  });
  return `<svg viewBox="0 0 340 258" aria-hidden="true">${s}</svg>`;
}
function barsHtml(a: Abilities): string {
  return `<div class="bars">${a.labels
    .map(
      (label, i) =>
        `<span class="bl">${escapeHtml(label)}</span><span class="bt">${a.sets
          .map(
            (s) =>
              `<i style="width:${num(((s.values[i] ?? 0) / a.max) * 100)}%;background:${s.color}"></i>`,
          )
          .join(
            '',
          )}</span><span class="bv">${a.sets.map((s) => num(s.values[i] ?? 0)).join(' / ')}</span>`,
    )
    .join('')}</div>`;
}
export const abilitiesText = (a: Abilities): string =>
  a.sets
    .map(
      (s) =>
        `${s.name ? `${s.name}：` : ''}${a.labels.map((l, i) => `${l} ${num(s.values[i] ?? 0)}`).join('、')}`,
    )
    .join('；');
export function abilitiesHtml(a: Abilities): string {
  const names = a.sets.some((s) => s.name)
    ? `<p class="key">${a.sets.map((s) => `<span><i style="background:${s.color}"></i>${escapeHtml(s.name || '—')}</span>`).join('')}</p>`
    : '';
  /* 三項以下畫不出多邊形，改用長條 */
  const radar = a.style === 'radar' && a.labels.length >= 3;
  return `<figure class="abi ${radar ? 'radar' : 'bar'}" role="img" aria-label="${escapeHtmlAttr(`${a.title || '能力'}（最高 ${num(a.max)}）：${abilitiesText(a)}`)}">${a.title ? `<figcaption>${escapeHtml(a.title)}</figcaption>` : ''}${radar ? radarSvg(a) : barsHtml(a)}${names}</figure>`;
}

/* ---------- 年表 ---------- */
export interface TimeRow {
  when: string;
  what: string;
}
export const readTimeline = (a: unknown): TimeRow[] =>
  asArray(asRecord(a).rows)
    .slice(0, 100)
    .map((x) => {
      const r = asRecord(x);
      return { when: asText(r.when, '', 60), what: asText(r.what, '', 1000) };
    });
export const timelineHtml = (rows: readonly TimeRow[], c: InlineContext): string =>
  `<ol class="time">${rows
    .filter((r) => r.when || r.what)
    .map((r) => `<li><b>${escapeHtml(r.when)}</b><span>${inlineHtml(r.what, c)}</span></li>`)
    .join('')}</ol>`;

/* ---------- 頁面清單 ---------- */
export interface PageListAttrs {
  kind: Kind | 'all';
  tag: string;
}
export const readPageList = (a: unknown): PageListAttrs => {
  const r = asRecord(a);
  return {
    kind: asOneOf(r.kind, ['all', ...KINDS] as const, 'chara'),
    tag: asText(r.tag, '', 30),
  };
};
