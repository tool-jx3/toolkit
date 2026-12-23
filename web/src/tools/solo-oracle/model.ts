import { asArray, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { parseWeighted, pickWeighted } from '@/core/weighted';
import { NOUNS, TWISTS, VERBS } from './words';

export const TOOL_ID = 'solo-oracle';
export const ODDS = { sure: 90, likely: 70, even: 50, unlikely: 30, slim: 10 } as const;
export type Odds = keyof typeof ODDS;
export const ODDS_IDS = Object.keys(ODDS) as Odds[];
export const KINDS = ['ask', 'scene', 'twist', 'words', 'table', 'note'] as const;
export type Kind = (typeof KINDS)[number];
export const MAX_LOG = 500;
export const MAX_TENSION = 6;
export interface Entry {
  id: string;
  kind: Kind;
  /** 問了什麼、期待什麼 */
  ask: string;
  /** 結果（大字） */
  answer: string;
  /** 補充：轉折、擲骰 */
  more: string;
}
export interface Table {
  id: string;
  name: string;
  list: string;
}
export interface SoloDoc {
  title: string;
  /** 0～6：越高越容易有轉折 */
  tension: number;
  scene: number;
  people: string;
  threads: string;
  tables: Table[];
  /** 新的在後面 */
  log: Entry[];
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newTable = (): Table => ({ id: uid(), name: '', list: '' });
export const initialDoc = (): SoloDoc => ({
  title: '一個人的北谷',
  tension: 2,
  scene: 1,
  people: '林醫師\n旅館老闆\n穿雨衣的小孩',
  threads: '找到失蹤的妹妹\n查出電話是誰打的',
  tables: [
    {
      id: 't1',
      name: '這裡有什麼',
      list: '一扇不該在這裡的門\n有人剛剛離開的痕跡 *2\n會發出聲音的東西\n一封沒寄出的信\n什麼都沒有 *2\n別人的生活用品',
    },
    {
      id: 't2',
      name: '他是什麼態度',
      list: '急著要你離開\n客氣，但是沒說實話 *2\n把你認成別人\n想拿東西跟你換\n害怕，一直看門口\n真的很想幫忙',
    },
  ],
  log: [],
});
const lines = (t: string) =>
  t
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
export function normalize(raw: unknown): SoloDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const unique = (v: unknown) => {
    let id = asText(v, '', 40) || uid();
    if (seen.has(id)) id = uid();
    seen.add(id);
    return id;
  };
  return {
    title: asText(d.title, f.title, 60),
    tension: asInt(d.tension, f.tension, 0, MAX_TENSION),
    scene: asInt(d.scene, 1, 1, 9999),
    people: asText(d.people, f.people, 2000),
    threads: asText(d.threads, f.threads, 2000),
    tables: Array.isArray(d.tables)
      ? asArray(d.tables)
          .slice(0, 20)
          .map((v) => {
            const r = asRecord(v);
            return {
              id: unique(r.id),
              name: asText(r.name, '', 24),
              list: asText(r.list, '', 4000),
            };
          })
      : f.tables,
    log: asArray(d.log)
      .slice(-MAX_LOG)
      .map((v) => {
        const r = asRecord(v);
        return {
          id: unique(r.id),
          kind: asOneOf(r.kind, KINDS, 'note'),
          ask: asText(r.ask, '', 400),
          answer: asText(r.answer, '', 2000),
          more: asText(r.more, '', 600),
        };
      }),
  };
}
export const tool = createDocTool<SoloDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

export type Rng = () => number;
const die = (n: number, rng: Rng) => 1 + Math.floor(rng() * n);
const pick = <T>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length)]!;

export interface Verdict {
  yes: boolean;
  /** and：更進一步；but：打了折扣 */
  extra: 'and' | 'but' | '';
  roll: number;
}
/** 擲 1～100，不超過可能性就是「是」；離門檻很近是「但是」，離得很遠是「而且」 */
export function judge(chance: number, roll: number): Verdict {
  const yes = roll <= chance;
  const far = yes ? roll <= Math.ceil(chance / 5) : roll > 100 - Math.ceil((100 - chance) / 5);
  const near = yes ? roll > chance - 5 : roll <= chance + 5;
  return { yes, extra: far ? 'and' : near ? 'but' : '', roll };
}
export const verdictText = (v: Verdict): string =>
  `${v.yes ? '是' : '不是'}${v.extra === 'and' ? '，而且……' : v.extra === 'but' ? '，但是……' : ''}`;
export const twoWords = (rng: Rng): string => `${pick(VERBS, rng)}・${pick(NOUNS, rng)}`;
export function twist(d: Pick<SoloDoc, 'people' | 'threads'>, rng: Rng): string {
  const t = pick(TWISTS, rng);
  const list = t.about ? lines(d[t.about]) : [];
  const who = list.length ? `「${pick(list, rng)}」` : '';
  return `${t.text}${who ? `：${who}` : ''}（${twoWords(rng)}）`;
}
const entry = (kind: Kind, ask: string, answer: string, more = ''): Entry => ({
  id: uid(),
  kind,
  ask: ask.trim(),
  answer,
  more,
});
export function ask(d: SoloDoc, question: string, odds: Odds, rng: Rng = Math.random): Entry {
  const v = judge(ODDS[odds], die(100, rng));
  const t = die(10, rng);
  return entry('ask', question, verdictText(v), t <= d.tension ? `轉折：${twist(d, rng)}` : '');
}
/** 場景檢查：照預期、變了樣、被打斷 */
export function openScene(d: SoloDoc, plan: string, rng: Rng = Math.random): Entry {
  const t = die(10, rng);
  const title = `第 ${d.scene} 幕：${plan.trim() || '（沒有寫）'}`;
  if (t > d.tension) return entry('scene', title, '照你想的開始。');
  return t % 2
    ? entry('scene', title, '有點不一樣。', `哪裡不同：${twoWords(rng)}`)
    : entry('scene', title, '還沒開始就被打斷。', twist(d, rng));
}
export const rollTwist = (d: SoloDoc, rng: Rng = Math.random): Entry =>
  entry('twist', '', twist(d, rng));
export const rollWords = (question: string, rng: Rng = Math.random): Entry =>
  entry('words', question, twoWords(rng));
export function rollTable(t: Table, rng: Rng = Math.random): Entry | null {
  const list = parseWeighted(t.list);
  const i = pickWeighted(list, rng());
  return i < 0 ? null : entry('table', t.name.trim() || '隨機表', list[i]!.text);
}
export const note = (text: string): Entry => entry('note', '', text.trim());
export function push(d: SoloDoc, e: Entry): void {
  d.log.push(e);
  if (d.log.length > MAX_LOG) d.log.splice(0, d.log.length - MAX_LOG);
}
/** 日誌的文字 */
export function logText(d: SoloDoc): string {
  const body = d.log.map((e) => {
    if (e.kind === 'note') return e.answer;
    if (e.kind === 'scene') return `\n■ ${e.ask}\n${e.answer}${e.more ? `${e.more}` : ''}`;
    const head =
      e.kind === 'ask'
        ? `問：${e.ask || '（沒有寫問題）'}\n答：`
        : e.kind === 'twist'
          ? '轉折：'
          : `${e.ask || '靈感詞'}：`;
    return `${head}${e.answer}${e.more ? `\n${e.more}` : ''}`;
  });
  return [d.title.trim(), ...body].filter(Boolean).join('\n').trim();
}
