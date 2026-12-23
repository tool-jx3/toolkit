import { asArray, asBool, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import {
  type Cells,
  GO_SIZES,
  type GoSize,
  gridOf,
  KINDS,
  type Kind,
  type Move,
  PIECES,
  setupOf,
} from './rules';

export const TOOL_ID = 'board-game';
export const LOOKS = ['wood', 'paper', 'night'] as const;
export type Look = (typeof LOOKS)[number];
export const MARKS = ['ring', 'cross', 'spot'] as const;
export type Mark = (typeof MARKS)[number];
export interface BoardDoc {
  title: string;
  note: string;
  kind: Kind;
  go: GoSize;
  cells: Cells;
  marks: { at: number; kind: Mark }[];
  /** 正確的走法：玩家、對手輪流，第一步是玩家的 */
  moves: Move[];
  look: Look;
  coords: boolean;
  /** 從後手那一邊看 */
  flip: boolean;
  intro: string;
  win: string;
  /** 走錯時說的 */
  wrong: string;
  /** 走錯幾次就重來；0 是不限 */
  tries: number;
}
export const initialDoc = (): BoardDoc => ({
  title: '會客室的殘局',
  kind: 'chess',
  go: '9',
  ...setupOf('chess', '9', 'puzzle'),
  marks: [],
  look: 'wood',
  coords: true,
  flip: false,
  intro: '壁爐旁的棋盤停在下到一半的地方。棋盤底下壓著一張紙條：「替我下完它。」',
  win: '最後一枚棋子放下，棋盤底下的抽屜彈了開來。',
  wrong: '棋子自己滑回了原位。',
  tries: 0,
});
export function normalize(raw: unknown): BoardDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const kind = asOneOf(d.kind, KINDS, f.kind);
  const go = asOneOf(d.go, GO_SIZES, f.go);
  const g = gridOf(kind, go);
  const n = g.w * g.h;
  const known = new Set(PIECES[kind]);
  const list = Array.isArray(d.cells) && d.cells.length === n ? d.cells : null;
  const base = list ? null : setupOf(kind, go, 'puzzle');
  const cells = list
    ? list.map((p) => (typeof p === 'string' && known.has(p) ? p : ''))
    : base!.cells;
  return {
    title: asText(d.title, f.title, 40),
    note: asText(d.note, base?.note ?? '', 80),
    kind,
    go,
    cells,
    marks: asArray(d.marks)
      .slice(0, 60)
      .flatMap((v) => {
        const m = asRecord(v);
        const at = asInt(m.at, -1, -1, n - 1);
        return at < 0 ? [] : [{ at, kind: asOneOf(m.kind, MARKS, 'ring') }];
      }),
    moves: base
      ? base.moves
      : asArray(d.moves)
          .slice(0, 40)
          .flatMap((v): Move[] => {
            const m = asRecord(v);
            const to = asInt(m.to, -1, -1, n - 1);
            const from = asInt(m.from, -1, -1, n - 1);
            const as = typeof m.as === 'string' && known.has(m.as) ? m.as : undefined;
            return to < 0 || (from < 0 && !as) ? [] : [as ? { from, to, as } : { from, to }];
          }),
    look: asOneOf(d.look, LOOKS, f.look),
    coords: asBool(d.coords, f.coords),
    flip: asBool(d.flip, f.flip),
    intro: asText(d.intro, f.intro, 300),
    win: asText(d.win, f.win, 600),
    wrong: asText(d.wrong, f.wrong, 120),
    tries: asInt(d.tries, f.tries, 0, 20),
  };
}
export const tool = createDocTool<BoardDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
