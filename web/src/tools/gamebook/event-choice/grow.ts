/**
 * 把一個抉擇事件長成遊戲書：場面與每一種結果各是一段，檢定換成遊戲書的擲骰。純計算，不碰畫面。
 * - 擲骰：照原本的骰子；加值是讀的人的能力，能力變成書裡的數值。
 * - 百分比、丟硬幣、超過 10 顆的骰子：換成 1D100 在成功率以下（讀的人的能力已經算進去）；一定成功、一定失敗的不用擲。
 */
import {
  type Choice as BookChoice,
  type BookDoc,
  type Look as BookLook,
  freshId,
  MAX_STATS,
  newChoice,
  newPart,
  type Part,
  type Stat,
} from '../model';
import { BACK, type Choice, type EventDoc, type Look, nextOf } from './model';
import { bonusOf, checkOdds, parsePeople } from './rules';

const LOOK_OF: Record<Look, BookLook> = { ember: 'night', clinic: 'paper', story: 'parchment' };

/** 遊戲書一次最多擲幾顆 */
const MAX_DICE = 10;

/** reader：誰來讀（`people` 的第幾個）；沒有寫人時能力都是 0 */
export function growBook(d: EventDoc, reader = 0): BookDoc {
  const person = parsePeople(d.people)[reader];
  const stats: Stat[] = [];
  /** 擲骰用到的能力變成書裡的數值；放不下的把加值直接算進目標裡 */
  const statOf = (skill: string): Stat | undefined => {
    const name = skill.trim().slice(0, 10);
    const start = bonusOf(person, skill);
    if (!name || start < 0) return undefined;
    const old = stats.find((s) => s.name === name);
    if (old || stats.length >= MAX_STATS) return old;
    const made = { id: freshId('s'), name, start, max: Math.max(10, start), zero: '' };
    stats.push(made);
    return made;
  };
  const scenes = d.scenes.map(
    (s, i): Part =>
      newPart(s.name.trim() || `場面 ${i + 1}`, { text: s.text, image: s.image, ending: '' }),
  );
  const sceneAt = new Map(d.scenes.map((s, i) => [s.id, scenes[i]!]));
  const parts: Part[] = [];

  d.scenes.forEach((s, i) => {
    const here = scenes[i]!;
    parts.push(here);
    if (!s.choices.length) here.ending = 'normal';
    here.choices = s.choices.map((c, k) => {
      const checked = c.check.kind !== 'none';
      /** 結果的那一段；沒寫文字又還有下文時直接接過去 */
      const result = (ok: boolean): string => {
        const text = (ok ? c.okText : c.badText).trim();
        const next = nextOf(d, ok ? c.okTo : c.badTo);
        const to = next === BACK ? here.id : (sceneAt.get(next)?.id ?? '');
        if (!text && to) return to;
        const what = c.text.trim().slice(0, 14) || `選項 ${k + 1}`;
        const part = newPart(`${what}${checked ? (ok ? '：成功' : '：失敗') : ''}`, {
          text: text || '（這裡還沒寫）',
          ending: to ? '' : checked ? (ok ? 'good' : 'bad') : 'normal',
          choices: to ? [newChoice(to, next === BACK ? '重新選擇' : '繼續')] : [],
        });
        parts.push(part);
        return part.id;
      };
      return { ...newChoice('', c.text.trim() || '繼續'), ...rollOf(c, result) };
    });
  });

  function rollOf(c: Choice, result: (ok: boolean) => string): Partial<BookChoice> {
    const { check } = c;
    const bonus = bonusOf(person, c.skill);
    const p = checkOdds(check, bonus);
    if (check.kind === 'none') return { to: result(true) };
    if (check.kind === 'dice' && check.n <= MAX_DICE) {
      const stat = statOf(c.skill);
      return {
        roll: 'sum',
        dice: check.n,
        sides: check.sides,
        bonus: stat?.id ?? '',
        target: Math.min(999, Math.max(1, check.target - check.mod - (stat ? 0 : bonus))),
        to: result(true),
        fail: result(false),
      };
    }
    if (p >= 1 || p <= 0) return { to: result(p >= 1) };
    return {
      roll: 'under',
      target: Math.min(99, Math.max(1, Math.round(p * 100))),
      to: result(true),
      fail: result(false),
    };
  }

  return {
    title: d.title,
    author: '',
    intro: d.intro,
    opening: 'none',
    look: LOOK_OF[d.look],
    stats,
    bag: '',
    parts,
    showLocked: true,
    back: false,
    seed: 1,
    shuffle: true,
  };
}
