/** 狀態：查哪裡、哪一年，篩選，要檢查的文字，今天答了幾題 */
import { asArray, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { PLACES, type PlaceId, STATES, type State, TOPICS, type TopicId } from './data';
import { SCENES, type SceneId } from './scenes';

export const TOOL_ID = 'era-check';
export const MIN_YEAR = 1000;
/** 今年（資料整理到 2026 年） */
export const MAX_YEAR = Math.max(2026, new Date().getFullYear());
export const MAX_TEXT = 40_000;
export const MODES = ['look', 'text', 'quiz'] as const;
export type Mode = (typeof MODES)[number];
export type Filter = 'all' | TopicId | SceneId;
export const FILTERS: readonly Filter[] = ['all', ...TOPICS, ...SCENES.map((s) => s.id)];
export type StateFilter = 'all' | State;

export interface EraDoc {
  place: PlaceId;
  year: number;
  mode: Mode;
  filter: Filter;
  show: StateFilter;
  text: string;
  /** 每日十題：哪一組、答了什麼（true＝選「已經有了」） */
  quiz: { set: string; answers: boolean[] };
}

export const QUIZ_LENGTH = 10;

/** 今天是哪一組題目（照使用者的時區） */
export const todaySet = (d = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const initialDoc = (): EraDoc => ({
  place: 'jp',
  year: 1925,
  mode: 'look',
  filter: 'all',
  show: 'all',
  text: '',
  quiz: { set: '', answers: [] },
});

export function normalize(raw: unknown): EraDoc {
  const d = asRecord(raw);
  const q = asRecord(d.quiz);
  return {
    place: asOneOf(d.place, PLACES, 'jp'),
    year: asInt(d.year, 1925, MIN_YEAR, MAX_YEAR),
    mode: asOneOf(d.mode, MODES, 'look'),
    filter: asOneOf(d.filter, FILTERS, 'all'),
    show: asOneOf(d.show, ['all', ...STATES] as const, 'all'),
    text: asText(d.text, '', MAX_TEXT),
    quiz: {
      set: asText(q.set, '', 40),
      answers: asArray(q.answers)
        .slice(0, QUIZ_LENGTH)
        .map((a) => a === true),
    },
  };
}

export const tool = createDocTool<EraDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/** 現在要答的是哪一組：沒答過，或存的是前幾天的，就換成今天的 */
export function activeQuiz(quiz: EraDoc['quiz'], today: string): EraDoc['quiz'] {
  const old = !quiz.set || (/^\d{4}-\d\d-\d\d$/.test(quiz.set) && quiz.set !== today);
  return old ? { set: today, answers: [] } : quiz;
}
