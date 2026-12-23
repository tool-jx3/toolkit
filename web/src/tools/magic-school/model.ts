import { asArray, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import type { Choice } from './rules';

export const TOOL_ID = 'magic-school';
export const MAX_HOUSES = 6;
export const MAX_QUESTIONS = 12;
export const MAX_OPTIONS = 5;
export interface House {
  id: string;
  name: string;
  trait: string;
  motto: string;
  color: string;
  sub: string;
  emblem: EmblemId;
  /** 通知書上的一段話 */
  letter: string;
}
export interface Option extends Choice {
  text: string;
  gain: [number, number, number];
}
export interface Question {
  id: string;
  text: string;
  options: Option[];
}
export const PAPERS = ['parchment', 'night', 'plain'] as const;
export type Paper = (typeof PAPERS)[number];
export interface SchoolDoc {
  school: string;
  motto: string;
  emblem: EmblemId;
  intro: string;
  headmaster: string;
  term: string;
  greeting: string;
  closing: string;
  talents: [string, string, string];
  houses: House[];
  questions: Question[];
  /** 預覽哪個學院、寫誰的名字 */
  look: number;
  student: string;
  paper: Paper;
  accent: string;
}
const o = (text: string, main: number, side: number, a: number, b: number, c: number): Option => ({
  text,
  main,
  side,
  gain: [a, b, c],
});
const q = (id: string, text: string, ...options: Option[]): Question => ({ id, text, options });
export const newOption = (): Option => o('', 0, -1, 0, 0, 0);
export const newQuestion = (): Question => ({
  id: crypto.randomUUID(),
  text: '新的題目',
  options: [o('第一個答案', 0, -1, 1, 0, 0), o('第二個答案', 1, -1, 0, 1, 0)],
});
export const newHouse = (): House => ({
  id: crypto.randomUUID(),
  name: '新的學院',
  trait: '',
  motto: '',
  color: '#5b6472',
  sub: '#d8dbe0',
  emblem: 'star8',
  letter: '歡迎加入我們。',
});
export const initialDoc = (): SchoolDoc => ({
  school: '星落魔法學院',
  motto: '燈滅之後，才看得見星星',
  emblem: 'star8',
  intro: '請寫下名字，憑直覺回答。這份測驗沒有正確答案，但是羽毛筆會記得你猶豫了多久。',
  headmaster: '奧蘿拉・維恩',
  term: '第 312 學年度',
  greeting: '經入學委員會與分院之鐘共同審議，我們很高興通知你，你已獲准進入本學院就讀，並分發至：',
  closing: '請於九月第一個滿月之前，帶著這封信到湖邊的碼頭。船不會等人，但是會等信。',
  talents: ['膽量', '學識', '感應'],
  houses: [
    {
      id: 'h1',
      name: '赤焰院',
      trait: '說做就做的人',
      motto: '先點火，再問路',
      color: '#a8321f',
      sub: '#f0b84a',
      emblem: 'lion',
      letter:
        '你總是第一個站起來的人，就算腿還在發抖。赤焰院的壁爐從來沒有熄過，也不打算為了你破例。請準備一件燒破也不心疼的外套。',
    },
    {
      id: 'h2',
      name: '蒼書院',
      trait: '什麼都想弄清楚的人',
      motto: '每一扇門都有說明書',
      color: '#1f4a7a',
      sub: '#cfd9e6',
      emblem: 'book',
      letter:
        '你在回答之前先看了題目的背面，我們注意到了。蒼書院的圖書館整夜開放，梯子會自己移動，請不要跟它爭論。',
    },
    {
      id: 'h3',
      name: '翠根院',
      trait: '不會丟下別人的人',
      motto: '慢慢長，長得深',
      color: '#2f6b45',
      sub: '#e3d9a8',
      emblem: 'tree',
      letter:
        '別人問路，你會陪他走到門口。翠根院的溫室需要這樣的手。這裡的植物大多友善，少數需要先自我介紹。',
    },
    {
      id: 'h4',
      name: '夜鴉院',
      trait: '看得見縫隙的人',
      motto: '影子也是光畫的',
      color: '#4a3568',
      sub: '#c9bfe0',
      emblem: 'raven',
      letter:
        '你注意到了別人沒說出口的那一句。夜鴉院的宿舍在鐘塔的背面，白天找不到入口；不用擔心，第一個晚上會有人敲你的窗。',
    },
  ],
  questions: [
    q(
      'q1',
      '半夜，走廊盡頭傳來唱歌的聲音。你會？',
      o('拿起最近的東西，過去看', 0, 3, 3, 0, 1),
      o('先記下時間和歌詞', 1, -1, 0, 3, 1),
      o('把室友叫醒，一起去', 2, 0, 1, 0, 2),
      o('關燈，等它自己經過', 3, 1, 1, 1, 3),
    ),
    q(
      'q2',
      '老師給你一顆不知道是什麼的蛋。',
      o('放在懷裡孵', 2, -1, 1, 0, 3),
      o('去圖書館查它是什麼', 1, 2, 0, 3, 0),
      o('敲敲看', 0, -1, 3, 0, 0),
      o('先問老師為什麼給我', 3, 1, 0, 2, 2),
    ),
    q(
      'q3',
      '你的掃帚只能再載一個人。',
      o('載受傷的那個', 2, -1, 1, 0, 2),
      o('載飛得最好的，讓他回來接人', 1, 3, 0, 3, 0),
      o('我留下，你們先走', 0, 2, 3, 0, 1),
      o('誰說只能載一個', 3, 0, 2, 1, 1),
    ),
    q(
      'q4',
      '你最想學會哪一種魔法？',
      o('讓火聽話', 0, -1, 3, 0, 1),
      o('讀懂所有的文字', 1, -1, 0, 3, 0),
      o('讓枯掉的東西再活一次', 2, -1, 0, 1, 3),
      o('從鏡子的另一邊走出來', 3, -1, 1, 0, 3),
    ),
    q(
      'q5',
      '禁書區的門沒有關好。',
      o('進去，看完再關好', 1, 3, 1, 3, 0),
      o('把門關上，告訴管理員', 2, 1, 0, 1, 1),
      o('進去，反正門開著', 0, -1, 3, 0, 0),
      o('躲起來，看是誰打開的', 3, -1, 1, 1, 3),
    ),
    q(
      'q6',
      '最後一題。你聽見有人在問：「你怕什麼？」',
      o('怕來不及', 0, 2, 2, 0, 1),
      o('怕永遠不知道答案', 1, -1, 0, 3, 1),
      o('怕剩下我一個人', 2, -1, 1, 0, 3),
      o('怕那個聲音是我自己的', 3, -1, 1, 1, 3),
    ),
  ],
  look: 0,
  student: '米菈・索恩',
  paper: 'parchment',
  accent: '#8a6a2c',
});
export function normalize(raw: unknown): SchoolDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const houses = (Array.isArray(d.houses) ? d.houses : f.houses)
    .slice(0, MAX_HOUSES)
    .map((v, i): House => {
      const h = asRecord(v);
      return {
        id: asText(h.id, `h${i}`, 60) || `h${i}`,
        name: asText(h.name, '', 14),
        trait: asText(h.trait, '', 30),
        motto: asText(h.motto, '', 30),
        color: asHex(h.color, '#5b6472'),
        sub: asHex(h.sub, '#d8dbe0'),
        emblem: asOneOf(h.emblem, EMBLEM_IDS, 'star8'),
        letter: asText(h.letter, '', 300),
      };
    });
  while (houses.length < 2) houses.push({ ...f.houses[houses.length]!, id: `x${houses.length}` });
  const questions = (Array.isArray(d.questions) ? d.questions : f.questions)
    .slice(0, MAX_QUESTIONS)
    .map((v, i): Question => {
      const r = asRecord(v);
      const options = asArray(r.options)
        .slice(0, MAX_OPTIONS)
        .map((w): Option => {
          const p = asRecord(w);
          const g = asArray(p.gain);
          return {
            text: asText(p.text, '', 60),
            main: asInt(p.main, 0, -1, MAX_HOUSES - 1),
            side: asInt(p.side, -1, -1, MAX_HOUSES - 1),
            gain: [asInt(g[0], 0, 0, 5), asInt(g[1], 0, 0, 5), asInt(g[2], 0, 0, 5)],
          };
        });
      while (options.length < 2) options.push(newOption());
      return { id: asText(r.id, `q${i}`, 60) || `q${i}`, text: asText(r.text, '', 120), options };
    });
  const t = asArray(d.talents);
  return {
    school: asText(d.school, f.school, 24),
    motto: asText(d.motto, f.motto, 40),
    emblem: asOneOf(d.emblem, EMBLEM_IDS, f.emblem),
    intro: asText(d.intro, f.intro, 300),
    headmaster: asText(d.headmaster, f.headmaster, 24),
    term: asText(d.term, f.term, 30),
    greeting: asText(d.greeting, f.greeting, 300),
    closing: asText(d.closing, f.closing, 300),
    talents: [
      asText(t[0], f.talents[0], 6),
      asText(t[1], f.talents[1], 6),
      asText(t[2], f.talents[2], 6),
    ],
    houses,
    questions,
    look: asInt(d.look, f.look, 0, MAX_HOUSES - 1),
    student: asText(d.student, f.student, 24),
    paper: asOneOf(d.paper, PAPERS, f.paper),
    accent: asHex(d.accent, f.accent),
  };
}
export const tool = createDocTool<SchoolDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const houseName = (d: Pick<SchoolDoc, 'houses'>, i: number): string =>
  d.houses[i]?.name.trim() || (d.houses[i] ? `第 ${i + 1} 院` : '沒有');
