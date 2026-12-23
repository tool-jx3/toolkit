import { asBool, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';

export const TOOL_ID = 'spirit-board';
export interface SpiritDoc {
  message: string;
  letters: 'latin' | 'zhuyin' | 'custom';
  /** 自己排的字，一列一行 */
  custom: string;
  yes: string;
  no: string;
  bye: string;
  title: string;
  digits: boolean;
  board: 'wood' | 'black' | 'paper';
  pointer: 'heart' | 'coin' | 'glass';
  /** 移動的快慢（%） */
  speed: number;
  /** 停在字上幾毫秒 */
  hold: number;
  /** 發抖 */
  shake: number;
  /** 猶豫（先滑錯再改）的機會 */
  doubt: number;
  caption: boolean;
  seed: number;
}
export const initialDoc = (): SpiritDoc => ({
  message: 'BEHIND YOU [再見]',
  letters: 'latin',
  custom: '你我他她誰家門窗\n死活生來去不要快\n火水冷暗血夜後面',
  yes: '是',
  no: '否',
  bye: '再見',
  title: '',
  digits: true,
  board: 'wood',
  pointer: 'heart',
  speed: 100,
  hold: 550,
  shake: 30,
  doubt: 20,
  caption: true,
  seed: 1,
});
export function normalize(raw: unknown): SpiritDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    message: asText(d.message, f.message, 60),
    letters: asOneOf(d.letters, ['latin', 'zhuyin', 'custom'] as const, f.letters),
    custom: asText(d.custom, f.custom, 120),
    yes: asText(d.yes, f.yes, 6),
    no: asText(d.no, f.no, 6),
    bye: asText(d.bye, f.bye, 10),
    title: asText(d.title, f.title, 20),
    digits: asBool(d.digits, f.digits),
    board: asOneOf(d.board, ['wood', 'black', 'paper'] as const, f.board),
    pointer: asOneOf(d.pointer, ['heart', 'coin', 'glass'] as const, f.pointer),
    speed: asInt(d.speed, f.speed, 30, 300),
    hold: asInt(d.hold, f.hold, 100, 3000),
    shake: asInt(d.shake, f.shake, 0, 100),
    doubt: asInt(d.doubt, f.doubt, 0, 100),
    caption: asBool(d.caption, f.caption),
    seed: asInt(d.seed, 1, 1, 9999),
  };
}
export const tool = createDocTool<SpiritDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
