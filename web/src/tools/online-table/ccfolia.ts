/** CCFOLIA 的角色 → 棋子；聊天紀錄 → CCFOLIA 格式的 HTML（站上讀紀錄的工具都讀得進去） */
import { parseCharacterClipboard } from '@/ccfolia/characterData';
import type { MyCharacter } from '@/core/characters';
import { normalizeHex } from '@/core/color';
import { addPicture } from './files';
import { blank, type Message, type Piece, type Tables } from './model';

/** 圖放在 CCFOLIA 的網站上：下載得到就收進來，下載不到就留空 */
async function fetchPicture(url: string | null): Promise<string> {
  if (!url || !/^https:\/\//.test(url)) return '';
  try {
    const r = await fetch(url, {
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(15000),
    });
    const blob = await r.blob();
    return r.ok && blob.type.startsWith('image/') ? await addPicture(blob) : '';
  } catch {
    return '';
  }
}
export async function pieceFromCcfolia(
  text: string,
): Promise<{ piece: Omit<Piece, 'id'>; missing: number } | null> {
  const read = parseCharacterClipboard(text);
  if (!read.ok) return null;
  const c = read.character;
  const faces = c.faces.filter((f) => f.label).slice(0, 30);
  const [image, ...rest] = await Promise.all([
    fetchPicture(c.iconUrl),
    ...faces.map((f) => fetchPicture(f.iconUrl)),
  ]);
  const missing =
    (c.iconUrl && !image ? 1 : 0) + rest.filter((r, i) => !r && faces[i]!.iconUrl).length;
  const label = (s: string) =>
    s
      .replace(/^[@＠]/, '')
      .replace(/[\s@＠]/g, '')
      .slice(0, 20);
  return {
    piece: {
      ...blank('pieces'),
      name: c.name || '棋子',
      image: image!,
      faces: faces
        .map((f, i) => ({ label: label(f.label), image: rest[i]! }))
        .filter((f) => f.label && f.image),
      color: normalizeHex(c.color, '#3b82c4', false),
      size: Math.min(4, Math.max(1, Math.round(c.width / 4) || 1)),
      init: c.initiative || null,
      stats: c.status
        .slice(0, 20)
        .map((s) => ({ name: s.label, now: Number(s.value) || 0, max: Number(s.max) || null })),
      params: c.params.slice(0, 200).map((p) => ({ name: p.label, value: String(p.value ?? '') })),
      palette: c.commands,
      note: c.memo,
      shy: c.hideStatus,
      hidden: c.secret || c.invisible,
    },
    missing,
  };
}

/** 「我的角色」→ 棋子：HP 放在狀態，能力值放在參數（擲骰的 `{STR}` 就會換成數字） */
export const pieceFromCharacter = (c: MyCharacter, image: string): Omit<Piece, 'id'> => ({
  ...blank('pieces'),
  name: c.name.slice(0, 60),
  image,
  color: c.color || '#3b82c4',
  stats: c.hp === null ? [] : [{ name: 'HP', now: c.hp, max: c.hp }],
  params: c.stats.slice(0, 200).map((s) => ({ name: s.label, value: String(s.value) })),
});

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const lineOf = (m: Message): string =>
  [m.text, m.masked ? '（祕密擲骰）' : (m.dice?.text ?? '')].filter(Boolean).join('\n');
const whom = (t: Tables, m: Message): string =>
  m.to.length ? `（只給 ${m.to.map((id) => t.members[id]?.name ?? '離開的人').join('、')}）` : '';

export function logHtml(t: Tables, list: readonly Message[]): string {
  const rows = list
    .map(
      (m) =>
        `    <p style="color:${m.color};">\n      <span> [${esc(t.tabs[m.tab]?.name ?? '')}]</span>\n      <span>${esc((m.name || 'system') + whom(t, m))}</span> :\n      <span>\n        ${esc(lineOf(m)).replace(/\n/g, '<br>')}\n      </span>\n    </p>\n`,
    )
    .join('\n');
  return `<!DOCTYPE html>\n<html lang="zh-Hant">\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <title>${esc(t.meta.room.name)} 的聊天紀錄</title>\n  </head>\n  <body>\n${rows}  </body>\n</html>\n`;
}
export function logText(t: Tables, list: readonly Message[]): string {
  return list
    .map(
      (m) =>
        `[${t.tabs[m.tab]?.name ?? ''}] ${new Date(m.at).toLocaleString('zh-TW', { hour12: false })} ${m.name || '系統'}${whom(t, m)}：${lineOf(m)}`,
    )
    .join('\n');
}
