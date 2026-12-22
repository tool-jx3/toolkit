/**
 * 地點清單（規格 F50～F54）：每個地點的描述、出沒、標籤與通到哪裡，做成一份資料，再寫成純文字、Markdown、
 * 劇本排版台的 markdown、列印用的 HTML。只吃 Edition（edition.ts）：玩家版的資料裡本來就沒有未公開的東西。
 */
import { escapeHtml } from '@/core/html';
import { mdCell, mdHead, mdLabel, mdLines, mdPara } from '@/core/scenarioMarkdown';
import { type Edition, type Exit, exitsOf } from './edition';
import type { Page, Place } from './model';
import { S } from './strings';

export interface ExitEntry {
  arrow: string;
  /** 「4 淹水的洞穴」 */
  target: string;
  /** 「爬行通道」「地下室，樓梯」… */
  notes: string[];
  /** GM 對這條路線的備註 */
  memo: string;
}

export interface PlaceEntry {
  id: string;
  /** 不顯示編號時空字串 */
  no: string;
  name: string;
  /** 「3 圖書室」 */
  title: string;
  /** 標題後面的註記：未公開、玩家版幾號 */
  flags: string[];
  tags: readonly string[];
  text: string;
  memo: string;
  people: { name: string; stats: string }[];
  exits: ExitEntry[];
}

export interface PageEntry {
  id: string;
  name: string;
  flags: string[];
  text: string;
  memo: string;
  places: PlaceEntry[];
}

export interface Listing {
  title: string;
  gm: boolean;
  pages: PageEntry[];
}

/** 頁名沒寫時：「第 2 頁」 */
export const pageTitle = (page: Pick<Page, 'name'>, index: number): string =>
  page.name.trim() || S.page.untitled(index + 1);

const nameOf = (p: Place): string => p.name.trim() || S.list.noName;

/** 「3 圖書室」；不顯示編號時只有名字 */
export const placeTitle = (ed: Edition, p: Place): string =>
  ed.showNo ? `${ed.no.get(p.id) ?? '?'} ${nameOf(p)}` : nameOf(p);

const ARROWS = { up: '↑', down: '↓', side: '⇒' } as const;

/** 一條路線從這個地點看過去的樣子 */
export function toExitEntry(ed: Edition, e: Exit): ExitEntry {
  const r = e.route;
  const notes: string[] = [];
  if (e.heading) notes.push(pageTitle(e.toPage, ed.pages.indexOf(e.toPage)));
  if (r.kind !== 'walk') notes.push(S.kinds[r.kind]);
  if (r.label.trim()) notes.push(r.label.trim());
  if (!e.back) notes.push(S.list.oneWayOut);
  if (!e.out) notes.push(S.list.oneWayIn);
  if (r.secret) notes.push(S.list.hidden);
  return {
    arrow: e.out ? (e.heading ? ARROWS[e.heading] : '→') : '←',
    target: placeTitle(ed, e.to),
    notes: notes.filter(Boolean),
    memo: r.memo.trim(),
  };
}

export function buildListing(ed: Edition): Listing {
  const gm = ed.audience === 'gm';
  const exits = exitsOf(ed);
  const pageNames = new Map(ed.pages.map((p, i) => [p.id, pageTitle(p, i)]));
  return {
    title: ed.title.trim(),
    gm,
    pages: ed.pages.map((page) => ({
      id: page.id,
      name: pageNames.get(page.id) as string,
      flags: page.secret ? [S.list.hidden] : [],
      text: page.text.trim(),
      memo: page.memo.trim(),
      places: page.places.map((p) => {
        const no = ed.showNo ? String(ed.no.get(p.id) ?? '') : '';
        const pub = ed.playerNo.get(p.id);
        const hidden = p.secret || page.secret;
        return {
          id: p.id,
          no,
          name: nameOf(p),
          title: placeTitle(ed, p),
          flags: [
            ...(hidden ? [S.list.hidden] : []),
            ...(!hidden && pub !== undefined && String(pub) !== no ? [S.list.playerNo(pub)] : []),
          ],
          tags: p.tags,
          text: p.text.trim(),
          memo: p.memo.trim(),
          people: p.people
            .map((q) => ({ name: q.name.trim(), stats: q.stats.trim() }))
            .filter((q) => q.name || q.stats),
          exits: (exits.get(p.id) ?? []).map((e) => toExitEntry(ed, e)),
        };
      }),
    })),
  };
}

/* ---------- 文字 ---------- */

/** 「→ 4 淹水的洞穴（爬行通道）」 */
export const exitText = (e: ExitEntry): string =>
  `${e.arrow} ${e.target}${e.notes.length ? `（${e.notes.join('，')}）` : ''}`;

const flagText = (flags: readonly string[]) => (flags.length ? `（${flags.join('，')}）` : '');
const personText = (p: { name: string; stats: string }) =>
  [p.name, p.stats].filter(Boolean).join('　');
const documentTitle = (l: Listing) => `${l.title || S.list.untitled}${l.gm ? S.list.gmSuffix : ''}`;

const linesOf = (t: string) => t.replace(/\r\n?/g, '\n').split('\n');

/** 純文字 */
export function listingText(l: Listing): string {
  const out: string[] = [documentTitle(l)];
  const indent = (label: string, text: string) => {
    if (!text) return;
    linesOf(text).forEach((ln, i) => {
      out.push(ln.trim() ? `　${i ? '' : label}${ln}` : '');
    });
  };
  for (const page of l.pages) {
    out.push('', `【${page.name}】${flagText(page.flags)}`);
    if (page.text) out.push(page.text);
    if (page.memo) out.push(`${S.list.memo}：${page.memo}`);
    for (const p of page.places) {
      out.push(
        '',
        `${p.title}${flagText(p.flags)}${p.tags.length ? `　${p.tags.map((t) => `［${t}］`).join('')}` : ''}`,
      );
      indent('', p.text);
      indent(`${S.list.memo}：`, p.memo);
      for (const q of p.people) out.push(`　${S.list.people}：${personText(q)}`);
      for (const e of p.exits) {
        out.push(`　${exitText(e)}`);
        if (e.memo) out.push(`　　${S.list.memo}：${e.memo.replace(/\s*\n\s*/g, ' ')}`);
      }
      if (l.gm && !p.exits.length) out.push(`　${S.list.noExit}`);
    }
  }
  return `${out.join('\n')}\n`;
}

/** 一般的 Markdown 裡有意思的符號前面加反斜線 */
const esc = (t: string) =>
  t
    .replace(/[\\`*_[\]<>|~]/g, (c) => `\\${c}`)
    .replace(/^(\s*)([#+-]|\d+[.)])(?=\s|$)/gm, (_, sp: string, m: string) =>
      /^\d/.test(m) ? `${sp}${m.slice(0, -1)}\\${m.slice(-1)}` : `${sp}\\${m}`,
    );
const inline = (t: string) => esc(t.replace(/\s*\n\s*/g, ' '));
/** 段落裡的換行也要換行 */
const block = (t: string) =>
  linesOf(t)
    .map((ln) => esc(ln))
    .join('  \n')
    .replace(/(?: {2}\n){2,}/g, '\n\n');
const quote = (label: string, t: string) =>
  linesOf(`**${label}**：${block(t)}`)
    .map((ln) => `> ${ln}`)
    .join('\n');

/** Markdown（HackMD、Discord、筆記軟體） */
export function listingMarkdown(l: Listing): string {
  const out: string[] = [`# ${inline(documentTitle(l))}`];
  for (const page of l.pages) {
    out.push(`## ${inline(page.name)}${flagText(page.flags)}`);
    if (page.text) out.push(block(page.text));
    if (page.memo) out.push(quote(S.list.memo, page.memo));
    for (const p of page.places) {
      out.push(`### ${inline(p.title)}${flagText(p.flags)}`);
      if (p.tags.length) out.push(p.tags.map((t) => `\`${t.replace(/`/g, "'")}\``).join(' '));
      if (p.text) out.push(block(p.text));
      if (p.memo) out.push(quote(S.list.memo, p.memo));
      const items = [
        ...p.people.map((q) => `- **${S.list.people}** ${inline(personText(q))}`),
        ...p.exits.map(
          (e) => `- ${inline(exitText(e))}${e.memo ? `　*${S.list.memo}：${inline(e.memo)}*` : ''}`,
        ),
      ];
      if (items.length) out.push(items.join('\n'));
    }
  }
  return `${out.join('\n\n')}\n`;
}

/**
 * 劇本排版台的 markdown（在它的文字欄貼上就變成段落）：標題是主標題、每一頁是標題 1、每個地點是標題 2，
 * GM 備註是注釋、出沒是表格、通到哪裡是情報區塊。
 */
export function listingForEditor(l: Listing): string {
  const out: string[] = [':::title', ...mdLines(documentTitle(l)), ':::', ''];
  const note = (label: string, text: string) => {
    if (text) out.push(`:::note[${mdLabel(label)}]`, ...mdLines(text), ':::', '');
  };
  for (const page of l.pages) {
    out.push(`# ${mdHead(page.name)}${flagText(page.flags)}`, '', ...mdPara('', page.text));
    note(S.list.memo, page.memo);
    for (const p of page.places) {
      const tags = p.tags.length ? `　${mdHead(p.tags.map((t) => `［${t}］`).join(''))}` : '';
      out.push(`## ${mdHead(p.title)}${flagText(p.flags)}${tags}`, '');
      out.push(...mdPara('', p.text));
      note(S.list.memo, p.memo);
      if (p.people.length)
        out.push(
          `:::table[${S.list.people}]`,
          `|${S.list.personHead.join('|')}|`,
          '|---|---|',
          ...p.people.map((q) => `|${mdCell(q.name)}|${mdCell(q.stats)}|`),
          ':::',
          '',
        );
      if (p.exits.length)
        out.push(
          `:::info[${S.list.exits}]`,
          ...p.exits.flatMap((e) =>
            mdLines(
              `${exitText(e)}${e.memo ? `　${S.list.memo}：${e.memo.replace(/\s*\n\s*/g, ' ')}` : ''}`,
            ),
          ),
          ':::',
          '',
        );
    }
  }
  return `${out.join('\n').trimEnd()}\n`;
}

/* ---------- 列印用的 HTML ---------- */

const h = (t: string) => escapeHtml(t);
const para = (t: string) => h(t).replace(/\r?\n/g, '<br>');

/** 一頁的清單（列印） */
export function pageListHtml(page: PageEntry): string {
  const places = page.places.map((p) => {
    const rows = [
      p.text ? `<p>${para(p.text)}</p>` : '',
      p.memo ? `<p class="memo"><b>${S.list.memo}</b>${para(p.memo)}</p>` : '',
      ...p.people.map(
        (q) =>
          `<p class="who"><b>${h(q.name || S.list.people)}</b>${q.stats ? h(q.stats) : ''}</p>`,
      ),
      p.exits.length
        ? `<ul>${p.exits
            .map(
              (e) =>
                `<li>${h(exitText(e))}${e.memo ? `<span class="memo">${h(e.memo)}</span>` : ''}</li>`,
            )
            .join('')}</ul>`
        : '',
    ].join('');
    const flags = flagText(p.flags);
    return `<section class="place"><h3>${p.no ? `<i>${h(p.no)}</i>` : ''}${h(p.name)}${
      flags ? `<small>${h(flags)}</small>` : ''
    }${p.tags.map((t) => `<em>${h(t)}</em>`).join('')}</h3>${rows}</section>`;
  });
  return `<div class="list">${places.join('')}</div>`;
}
