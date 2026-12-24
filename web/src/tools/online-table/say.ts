/**
 * 一句發言怎麼變成聊天裡的一則：換掉 {名稱}、結尾的 @差分、改數值的 `:HP-3`、擲骰。
 * 在開房的瀏覽器執行，骰子也在那裡擲。
 */
import type { Roll } from '@/core/bcdice';
import {
  fillValues,
  MAIN_TAB,
  MAX_TEXT,
  type Member,
  type Message,
  type Piece,
  standImage,
  type Tables,
} from './model';

export interface Speech {
  tab: string;
  /** 用哪個棋子說話；空＝用自己的名字 */
  piece: string;
  text: string;
  /** 密語的對象；空＝大家 */
  to: string[];
}

/** 改數值的指令：`:HP-3`、`:HP+1D6`、`:HP=10`（數值裡可以寫 {名稱}） */
export interface StatChange {
  name: string;
  sign: '+' | '-' | '=';
  amount: string;
}
export function readStatChange(text: string): StatChange | null {
  const m =
    /^[:：]\s*([^\s:：+\-=＋－＝]{1,20})\s*([+\-=＋－＝])\s*([\w+\-*/()＋－\s]{1,40})$/.exec(
      text.trim(),
    );
  if (!m) return null;
  const sign = m[2]!.replace('＋', '+').replace('－', '-').replace('＝', '=') as StatChange['sign'];
  return { name: m[1]!, sign, amount: m[3]!.trim() };
}

/** 結尾的「@差分名稱」；沒有這個差分時當成普通的字 */
export function readFace(text: string, p: Piece | null): { text: string; face: string | null } {
  if (!p) return { text, face: null };
  const m = /[@＠]([^\s@＠]{1,20})\s*$/.exec(text);
  if (!m) return { text, face: null };
  const label = m[1]!;
  const normal = label === '通常' || label === '一般';
  if (!normal && !p.faces.some((f) => f.label === label)) return { text, face: null };
  return { text: text.slice(0, m.index).trimEnd(), face: normal ? '' : label };
}

/** 看起來像擲骰指令才去問 BCDice（中文開頭的一般句子不用） */
export const looksLikeDice = (text: string): boolean =>
  /^[Ss]?[\x21-\x7e]/.test(text) && /[0-9A-Za-z]/.test(text) && !/^https?:/i.test(text);

export type RollDice = (system: string, command: string) => Promise<Roll | null>;
export type RollTable = (text: string) => Promise<string | null>;

export interface Spoken {
  message: Omit<Message, 'n' | 'at' | 'id'>;
  /** 換成哪個差分 */
  face: string | null;
  /** 改了哪個數值 */
  stat: { id: string; name: string; to: number } | null;
}

/** 能用這個棋子說話：自己的、或沒有主人的（藏起來的只有 GM） */
export const canSpeakAs = (p: Piece, who: Pick<Member, 'id' | 'role'>): boolean =>
  who.role === 'gm' || (who.role === 'player' && (p.owner === who.id || (!p.owner && !p.hidden)));

export async function speak(
  t: Tables,
  who: Member,
  s: Speech,
  dice: { roll: RollDice; table: RollTable },
): Promise<Spoken | null> {
  const p = t.pieces[s.piece] ?? null;
  const piece = p && canSpeakAs(p, who) ? p : null;
  const raw = String(s.text ?? '')
    .slice(0, MAX_TEXT)
    .trim();
  if (!raw) return null;
  const { text: cut, face } = readFace(raw, piece);
  const text = fillValues(cut, piece);
  const base: Spoken['message'] = {
    tab: t.tabs[s.tab] ? s.tab : MAIN_TAB,
    by: who.id,
    name: piece?.name ?? who.name,
    color: piece?.color ?? who.color,
    image: piece ? standImage(piece, face ?? piece.face) : '',
    spot: piece?.spot ?? 0,
    text,
    to: s.to.filter((id) => t.members[id] && id !== who.id),
    dice: null,
    secret: false,
    masked: false,
  };
  const out: Spoken = { message: base, face, stat: null };

  const change = piece ? readStatChange(text) : null;
  if (change && piece) {
    const stat = piece.stats.find((v) => v.name === change.name);
    if (stat) {
      let amount = Number(change.amount);
      let how = '';
      if (!Number.isFinite(amount)) {
        const r = await dice.roll('DiceBot', `C(${change.amount})`).catch(() => null);
        const d = await dice.roll('DiceBot', change.amount).catch(() => null);
        const last = /(-?\d+)\D*$/.exec((d ?? r)?.text ?? '');
        if (!last) return out;
        amount = Number(last[1]);
        how = `（${change.amount}）`;
        base.dice = d ? { text: '', outcome: 'plain', faces: facesOf(d) } : null;
      }
      const to = change.sign === '=' ? amount : stat.now + (change.sign === '-' ? -amount : amount);
      out.stat = { id: piece.id, name: stat.name, to };
      base.text = `${stat.name}：${stat.now} → ${to}${how}`;
      base.spot = 0;
      if (base.dice) base.dice.text = `${change.sign === '-' ? '−' : change.sign}${amount}`;
      return out;
    }
  }
  const own = Object.values(t.dice).find((d) => d.cmd && d.cmd === text);
  if (own) {
    const result = await dice.table(own.text).catch(() => null);
    base.dice = { text: result ?? '這張表讀不出來', outcome: 'plain', faces: [] };
    return out;
  }
  if (looksLikeDice(text)) {
    const r = await dice.roll(t.meta.room.system, text);
    if (r) {
      /* CHOICE 是抽籤，不滾骰子 */
      const faces = /^S?CHOICE/i.test(text) ? [] : facesOf(r);
      base.dice = { text: r.text, outcome: r.outcome, faces };
      base.secret = r.secret;
    }
  }
  return out;
}
const facesOf = (r: Roll) => r.dice.slice(0, 200).map((d) => ({ sides: d.sides, value: d.value }));
