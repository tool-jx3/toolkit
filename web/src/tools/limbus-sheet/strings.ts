import { type CcfoliaCharacterData, serializeCharacterClipboard } from '@/ccfolia/characterData';
import {
  type Attack,
  type Guard,
  HURTS,
  type Hurt,
  type PassiveKind,
  type Resist,
  type SheetDoc,
  type Sin,
  type Sinner,
  type Tactic,
} from './model';

export const HURT_LABEL: Record<Hurt, string> = {
  slash: '斬擊',
  pierce: '突刺',
  blunt: '打擊',
  mind: '精神',
};
export const RESIST_LABEL: Record<Resist, string> = {
  resist: '抵抗',
  normal: '普通',
  weak: '弱點',
  fatal: '脆弱',
};
export const ATTACK_LABEL: Record<Attack, string> = {
  none: '無',
  slash: '斬擊',
  pierce: '突刺',
  blunt: '打擊',
};
export const GUARD_LABEL: Record<Guard, string> = {
  none: '不是防守',
  guard: '防禦',
  evade: '迴避',
  counter: '反擊',
};
export const SIN_LABEL: Record<Sin, string> = {
  none: '沒有',
  wrath: '憤怒',
  lust: '色慾',
  sloth: '怠惰',
  gluttony: '暴食',
  gloom: '憂鬱',
  pride: '傲慢',
  envy: '嫉妒',
};
export const PASSIVE_LABEL: Record<PassiveKind, string> = {
  passive: '被動',
  support: '支援被動',
  death: '死亡後被動',
  unique: '固有',
};
export const S = {
  name: 'LimbusTRPG 角色卡',
  usage: [
    '給玩 LimbusTRPG（同人規則）的人用的角色卡：填好之後，按「複製成 CCFOLIA 棋子」，到房間按 Ctrl＋V 就是一顆棋子。',
    'HP 和 SAN 變成狀態；速度和效果裡寫的骰子（例如 2d7、3d5、2d11+2、19-1d9）自動變成聊天面板的指令。',
    '人格、戰術、E.G.O 的內容不附在這裡，請照規則書或自己做的角色填。範例的角色是本站自己寫的。',
    '一桌的角色可以放在一起，最多 12 人；「正面」是能力和戰術，「背面」是 E.G.O 和持有的東西。',
    '這是粉絲做的工具，和遊戲官方、規則的作者都沒有關係。',
  ],
} as const;
export const nameOf = (c: Pick<Sinner, 'name' | 'persona'>): string =>
  c.name.trim() || c.persona.trim() || '沒有名字的角色';

const DICE = /(?:\d+\s*[+\-*]\s*)*\d*[dD]\d+(?:\s*[+\-*]\s*\d*[dD]?\d+)*/g;
/** 文字裡的骰子算式（全形也認得），照出現的順序，不重複 */
export function diceIn(t: string): string[] {
  const s = t.normalize('NFKC').replace(/[−–—]/g, '-');
  const found = (s.match(DICE) ?? []).map((x) => x.replace(/\s/g, '').toLowerCase());
  return [...new Set(found)].map((x) => (x.startsWith('d') ? `1${x}` : x));
}
const flat = (t: string) =>
  t
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
    .join(' ');
export const tacticTitle = (t: Tactic): string =>
  [t.no.trim() && `戰術 ${t.no.trim()}`, t.name.trim()].filter(Boolean).join(' ') || '戰術';
export const tacticTags = (t: Tactic): string[] =>
  [
    t.guard === 'none' ? '' : GUARD_LABEL[t.guard],
    t.attack === 'none' ? '' : ATTACK_LABEL[t.attack],
    t.sin === 'none' ? '' : SIN_LABEL[t.sin],
    t.clash ? '' : '不可拼點',
  ].filter(Boolean);

/** 聊天面板 */
export function palette(c: Sinner, withText: boolean): string {
  const out: string[] = [];
  const add = (title: string, tags: readonly string[], ...texts: string[]) => {
    for (const dice of diceIn(texts.join('\n'))) out.push(`${dice} 【${title}】`);
    const words = texts.map(flat).filter(Boolean).join('／');
    if (withText && words)
      out.push(`【${title}】${tags.length ? `（${tags.join('・')}）` : ''}${words}`);
  };
  for (const dice of diceIn(c.speed)) out.push(`${dice} 【速度】`);
  for (const t of c.tactics)
    if (t.name.trim() || t.effect.trim()) add(tacticTitle(t), tacticTags(t), t.effect);
  for (const p of c.passives)
    if (p.name.trim() || p.effect.trim())
      add(`${PASSIVE_LABEL[p.kind]} ${p.name.trim()}`.trim(), [], p.when, p.effect);
  for (const e of c.egos) {
    if (!e.name.trim() && !e.effect.trim() && !e.awake.trim() && !e.corrode.trim()) continue;
    const title = `${e.tier} ${e.name.trim()}`.trim();
    add(title, [], e.when, e.effect);
    if (e.awake.trim()) add(`${title}・覺醒`, [], e.awake);
    if (e.corrode.trim()) add(`${title}・侵蝕`, [], e.corrode);
  }
  return out.join('\n');
}
export function memoOf(c: Sinner): string {
  return [
    c.persona.trim() && `人格：${c.persona.trim()}`,
    c.player.trim() && `PL：${c.player.trim()}`,
    `抗性：${HURTS.map((h) => `${HURT_LABEL[h]} ${RESIST_LABEL[c.resist[h]]}`).join('、')}`,
    c.mindText.trim() && `精神效果：${flat(c.mindText)}`,
    c.items.trim() && `持有物品：${c.items.trim().split('\n').join('、')}`,
    c.notes.trim(),
  ]
    .filter(Boolean)
    .join('\n');
}
export function ccfoliaSinner(c: Sinner, d: Pick<SheetDoc, 'withText'>): string {
  const data: CcfoliaCharacterData = {
    name: nameOf(c),
    memo: memoOf(c),
    initiative: 0,
    status: [
      { label: 'HP', value: c.hp, max: c.hp },
      { label: 'SAN', value: c.san, max: c.san },
    ],
    params: [
      { label: '速度', value: c.speed.trim() },
      ...HURTS.map((h) => ({ label: HURT_LABEL[h], value: RESIST_LABEL[c.resist[h]] })),
      { label: 'LP', value: String(c.lp) },
      { label: '自我碎片', value: String(c.shards) },
    ],
    color: c.color,
    commands: palette(c, d.withText),
  };
  return serializeCharacterClipboard(data);
}
