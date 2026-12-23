import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';

export const TOOL_ID = 'playing-cards';
export const LAYOUTS = ['fan', 'row', 'loose'] as const;
export type Layout = (typeof LAYOUTS)[number];
export interface CardsDoc {
  hand: string;
  layout: Layout;
  players: number;
  each: number;
  /** 桌上共用幾張 */
  table: number;
  jokers: boolean;
  names: string;
  /** 只有第一個人的牌打開 */
  hide: boolean;
  /** 發牌的號碼 */
  deal: number;
  backEmblem: EmblemId;
  back: string;
  red: string;
  black: string;
  paper: string;
  felt: string;
  wear: number;
}
export const MAX_PLAYERS = 8;
export const initialDoc = (): CardsDoc => ({
  hand: '♠A ♠K ♠Q ♠J ♥2',
  layout: 'fan',
  players: 4,
  each: 5,
  table: 0,
  jokers: false,
  names: '夏目澄\n林志明\n九條薰\n沒有臉的客人',
  hide: false,
  deal: 1,
  backEmblem: 'raven',
  back: '#8f2430',
  red: '#c02a2a',
  black: '#1c1d22',
  paper: '#fdfbf4',
  felt: '#1f5a43',
  wear: 0,
});
export function normalize(raw: unknown): CardsDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    hand: asText(d.hand, f.hand, 200),
    layout: asOneOf(d.layout, LAYOUTS, f.layout),
    players: asInt(d.players, f.players, 1, MAX_PLAYERS),
    each: asInt(d.each, f.each, 1, 13),
    table: asInt(d.table, f.table, 0, 7),
    jokers: asBool(d.jokers, f.jokers),
    names: asText(d.names, f.names, 200),
    hide: asBool(d.hide, f.hide),
    deal: asInt(d.deal, f.deal, 1, 99999),
    backEmblem: asOneOf(d.backEmblem, EMBLEM_IDS, f.backEmblem),
    back: asHex(d.back, f.back),
    red: asHex(d.red, f.red),
    black: asHex(d.black, f.black),
    paper: asHex(d.paper, f.paper),
    felt: asHex(d.felt, f.felt),
    wear: asInt(d.wear, f.wear, 0, 100),
  };
}
export const tool = createDocTool<CardsDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
