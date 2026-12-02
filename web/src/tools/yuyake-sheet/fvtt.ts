/**
 * 讀 fvtt-gss（Foundry VTT 的 Golden Sky Stories 系統，MIT）匯出的角色 JSON（規格 2.2）：只做欄位的對應。
 * Foundry 的「匯出資料」是一個角色物件：`{ name, type, system | data, items: [{ name, type, system | data }] }`
 * （v10 以後是 `system`，以前是 `data`）。欄位照 fvtt-gss 的 template.json。
 */
import {
  type Character,
  type Connection,
  clampDepth,
  clampResource,
  clampStat,
  newCharacter,
  newConnection,
  newExtra,
  newPower,
  ROW_LIMIT,
} from './model';
import { S } from './strings';

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown): string =>
  typeof v === 'string' ? v : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
/** 數字或數字的文字（fvtt-gss 的深度、花費欄是文字輸入） */
function int(v: unknown): number {
  const n = typeof v === 'number' ? v : Number.parseInt(text(v).normalize('NFKC'), 10);
  return Number.isFinite(n) ? Math.round(n) : 0;
}
const field = (rec: unknown, key: string): unknown => (isRecord(rec) ? rec[key] : undefined);
const value = (rec: unknown, key: string): number => int(field(field(rec, key), 'value'));

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/** HTML（介紹是 Foundry 的富文本）→ 純文字：換行保留、標籤拿掉 */
export function htmlToText(html: string): string {
  return html
    .replace(/\r\n?/g, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|blockquote|tr)>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === '#') {
        const code =
          e[1] === 'x' || e[1] === 'X' ? Number.parseInt(e.slice(2), 16) : Number(e.slice(1));
        return Number.isFinite(code) && code > 0 && code < 0x110000
          ? String.fromCodePoint(code)
          : m;
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** 是不是 fvtt-gss 的角色（type 是 character 或 npc，資料裡有 fvtt-gss 的欄位） */
export function isFvttGssActor(raw: unknown): boolean {
  if (!isRecord(raw)) return false;
  const sys = raw.system ?? raw.data;
  if (!isRecord(sys)) return false;
  if (raw.type !== 'character' && raw.type !== 'npc') return false;
  return 'trueform' in sys || isRecord(sys.attributes) || isRecord(sys.resources);
}

/** fvtt-gss 的角色 → 本站的角色（不是 fvtt-gss 的資料時 null） */
export function fromFvttGss(raw: unknown): Character | null {
  if (!isFvttGssActor(raw) || !isRecord(raw)) return null;
  const sys = (raw.system ?? raw.data) as Record<string, unknown>;
  const c = newCharacter(text(raw.name));
  c.trueForm = text(sys.trueform);
  c.age = text(sys.age);
  c.gender = text(sys.gender);
  c.player = text(sys.player);
  c.intro = htmlToText(text(sys.biography));
  c.dreamShare = sys.isdreamed !== false;
  const attrs = sys.attributes;
  c.stats = {
    henge: clampStat(value(attrs, 'henge')),
    kemono: clampStat(value(attrs, 'animal')),
    otona: clampStat(value(attrs, 'adult')),
    kodomo: clampStat(value(attrs, 'child')),
  };
  const res = sys.resources;
  c.resources = {
    wonder: clampResource(value(res, 'wonder')),
    feelings: clampResource(value(res, 'feelings')),
    dreams: clampResource(value(res, 'dream')),
    memories: 0,
  };
  /* 小鎮：你→小鎮（town.contents、town.value）、小鎮→你（town.by；內容固定是接納） */
  const town = c.connections[0];
  if (isRecord(sys.town)) {
    town.mine = { content: text(sys.town.contents), depth: clampDepth(int(sys.town.value)) };
    town.theirs = { content: S.model.accept, depth: clampDepth(int(sys.town.by)) };
  }
  const items = Array.isArray(raw.items) ? raw.items : [];
  for (const item of items) {
    if (!isRecord(item)) continue;
    const d = item.system ?? item.data;
    if (item.type === 'power' && c.powers.length < ROW_LIMIT) {
      c.powers.push({
        ...newPower(),
        name: text(item.name),
        cost: text(field(d, 'cost')),
        effect: htmlToText(text(field(d, 'description'))),
      });
    } else if (item.type === 'additionals' && c.extras.length < ROW_LIMIT) {
      const addi = field(d, 'addi');
      const weak = field(d, 'weak');
      c.extras.push({
        ...newExtra(),
        name: text(field(addi, 'name')) || text(item.name),
        cost: text(field(d, 'cost')),
        effect: htmlToText(text(field(addi, 'description'))),
        weakness: text(field(weak, 'name')),
        weaknessEffect: htmlToText(text(field(weak, 'description'))),
      });
    } else if (item.type === 'connection' && c.connections.length <= ROW_LIMIT) {
      const to = field(d, 'to');
      const by = field(d, 'by');
      const conn: Connection = {
        ...newConnection(text(item.name)),
        mine: { content: text(field(to, 'contents')), depth: clampDepth(int(field(to, 'value'))) },
        theirs: {
          content: text(field(by, 'contents')),
          depth: clampDepth(int(field(by, 'value'))),
        },
        memo: text(field(d, 'memo')),
      };
      c.connections.push(conn);
    }
  }
  return c;
}
