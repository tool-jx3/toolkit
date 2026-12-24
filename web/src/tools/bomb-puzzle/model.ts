import { asArray, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { OPENING_PICKS, type OpeningPick } from '@/core/vector/openingIds';
import {
  type Bomb,
  type Manual,
  MODULE_KINDS,
  type Module,
  type ModuleKind,
  makeBomb,
  makeManual,
  makeModule,
} from './rules';

export const TOOL_ID = 'bomb-puzzle';
export const MAX_MODULES = 9;
export interface BombDoc {
  title: string;
  intro: string;
  /** 開場與結束畫面的圖 */
  opening: OpeningPick;
  /** 拆掉之後、爆炸之後的字 */
  win: string;
  lose: string;
  minutes: number;
  seconds: number;
  /** 失誤幾次就爆炸 */
  strikes: number;
  modules: { id: string; kind: ModuleKind }[];
  bomb: number;
  manual: number;
  accent: string;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const initialDoc = (): BombDoc => ({
  title: '地下車站的炸彈',
  intro: '箱子的蓋子打開了，裡面的計時器開始倒數。',
  opening: 'tunnel',
  win: '倒數停了。所有的燈一起熄滅，你終於能好好呼吸。',
  lose: '白光淹沒了一切。',
  minutes: 5,
  seconds: 0,
  strikes: 3,
  modules: [
    { id: 'm1', kind: 'wires' },
    { id: 'm2', kind: 'symbols' },
    { id: 'm3', kind: 'letters' },
    { id: 'm4', kind: 'switches' },
  ],
  bomb: 1,
  manual: 1,
  accent: '#ff5a3c',
});
export function normalize(raw: unknown): BombDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const modules = asArray(d.modules)
    .slice(0, MAX_MODULES)
    .map((v) => {
      const m = asRecord(v);
      let id = asText(m.id, '', 40) || uid();
      if (seen.has(id)) id = uid();
      seen.add(id);
      return { id, kind: asOneOf(m.kind, MODULE_KINDS, 'wires') };
    });
  const minutes = asInt(d.minutes, f.minutes, 0, 60);
  const seconds = asInt(d.seconds, f.seconds, 0, 59);
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    opening: asOneOf(d.opening, OPENING_PICKS, f.opening),
    win: asText(d.win, f.win, 300),
    lose: asText(d.lose, f.lose, 300),
    minutes,
    seconds: minutes || seconds >= 10 ? seconds : 10,
    strikes: asInt(d.strikes, f.strikes, 1, 9),
    modules: modules.length ? modules : f.modules,
    bomb: asInt(d.bomb, 1, 1, 99999),
    manual: asInt(d.manual, 1, 1, 99999),
    accent: asHex(d.accent, f.accent),
  };
}
export const tool = createDocTool<BombDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

export interface Built {
  bomb: Bomb;
  manual: Manual;
  modules: Module[];
}
export function build(d: Pick<BombDoc, 'bomb' | 'manual' | 'modules'>): Built {
  const bomb = makeBomb(d.bomb);
  const manual = makeManual(d.manual);
  return {
    bomb,
    manual,
    modules: d.modules.map((m, i) => makeModule(m.kind, manual, bomb, `${d.bomb}-${i}`)),
  };
}
/** 手冊要印哪幾頁（用到的機關各一頁） */
export const pagesOf = (d: BombDoc): ModuleKind[] =>
  MODULE_KINDS.filter((k) => d.modules.some((m) => m.kind === k));
