/** 考證資料的寫法。查證的規則與加一樣東西的步驟：docs/refactor/specs/era-check.md 第 5 節 */

/** 舞台：各以都市的一般人為準。uk 英國；eu 歐洲大陸，以法國、德國等西歐國家為主 */
export const PLACES = ['tw', 'jp', 'cn', 'uk', 'eu', 'us'] as const;
export type PlaceId = (typeof PLACES)[number];

/**
 * none 還沒有；seen 已經有了，但查不到多普及；rare 有，但少見（貴、只有少數人或少數地方有）；
 * common 常見；gone 已經少見（被取代、停辦）；unknown 沒查到
 */
export const STATES = ['none', 'seen', 'rare', 'common', 'gone', 'unknown'] as const;
export type State = (typeof STATES)[number];

/** 年份怎麼來的：不寫＝資料寫明那一年；about＝資料只寫年代；guess＝照資料推估 */
export type YearMark = 'about' | 'guess';

/** 從哪一年起變成什麼樣子：年、狀態、說明、出處（用空格分開）、年份怎麼來的 */
export type Phase = readonly [
  year: number,
  state: State,
  note: string,
  sources: string,
  mark?: YearMark,
];

/** 資料只查得到「這一年已經有」時，放在最前面：在那之前不能說還沒有 */
export const EARLIER: Phase = [0, 'unknown', '下面這一年以前就有了，從哪一年開始沒查到。', ''];

export const TOPICS = [
  'light',
  'comm',
  'media',
  'move',
  'case',
  'arms',
  'food',
  'home',
  'wear',
  'desk',
  'town',
] as const;
export type TopicId = (typeof TOPICS)[number];

export interface Item {
  id: string;
  name: string;
  topic: TopicId;
  /** 文章裡會出現的寫法（名稱本身不用寫） */
  words: readonly string[];
  /** 這裡指的是什麼，和容易弄混的東西 */
  what: string;
  /** 還沒有的時候可以改寫成什麼 */
  instead: string;
  /** 已經看不到的時候可以改寫成什麼 */
  after?: string;
  /** 最早出現在哪裡。那裡的第一年以前，別的舞台就算沒查到，也可以說還沒有 */
  first?: PlaceId;
  /** 最早的地方沒有列在 at 裡、或那裡的起點不好寫成一段時：全世界最早哪一年、在哪裡、出處。那以前哪裡都還沒有 */
  since?: readonly [year: number, note: string, sources: string, mark?: YearMark];
  /** 沒列的舞台＝還沒查到。第一段以前是 none；第一段以前也不知道的，第一段寫 unknown */
  at: Partial<Record<PlaceId, readonly Phase[]>>;
}
