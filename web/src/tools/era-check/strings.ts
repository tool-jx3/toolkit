import { type Era, yearText } from '@/core/civilDate';
import type { Item, Phase, PlaceId, State, TopicId } from './data';
import { firstPhase, type Look, lookAt } from './lookup';
import type { Filter, Mode } from './model';
import type { Question } from './quiz';
import type { SceneId } from './scenes';

export const S = {
  name: '年代考證查詢',
  usage: [
    '先選故事在哪裡、哪一年，下面就列出那時候哪些東西還沒有、有但少見、已經常見。點一樣東西，可以看它在各地的變化、出處，還有可以改寫成什麼。',
    '「檢查文字」：把大綱、劇本貼進去，寫到的東西會標顏色，右邊列出那一年還沒有的。文字只留在你的瀏覽器。',
    '「每日十題」：猜那一年有沒有那樣東西，每天換一組。',
    '都以都市的一般人為準。鄉下通常晚很多，有錢人和外國人會早一點。',
    '年份前面寫「大約」的，是資料只寫到年代；寫「推估」的，是照普及率之類的數字推出來的。「沒查到」就是真的沒查到，不代表沒有。',
    '重要的情節請再查一次出處。每一條都寫了資料的名稱。',
  ],
  place: '在哪裡',
  year: '哪一年',
  yearUnit: '年',
  modes: '想怎麼查',
  search: '找東西',
  searchHint: '例如：電話、手錶、指紋',
  kinds: '照種類',
  scenes: '照場面',
  all: '全部',
  states: '那時候的樣子',
  empty: '找不到符合的東西。換一個種類，或清掉「找東西」的字。',
  copyTitle: '這一年的清單',
  now: '那時候',
  instead: '可以改寫成',
  timeline: '各地的變化',
  world: '全世界最早',
  missing: (places: readonly PlaceId[]) =>
    `還沒查到：${places.map((p) => PLACE_LABEL[p]).join('、')}。`,
  sources: '出處：',
  goYear: (y: number) => `改看 ${y} 年`,
  basis: (known: number, all: number) =>
    `以都市的一般人為準。這裡查到 ${known} 樣，另外 ${all - known} 樣還沒查到。`,
  text: {
    label: '要檢查的文字',
    placeholder: '把大綱或劇本貼在這裡。例如：1925 年的東京，刑警用手電筒照著牆角，掏出手機報警……',
    empty: '貼上文字，就會列出裡面提到的東西。',
    none: '沒有找到這裡有收錄的東西。',
    found: (n: number) => `提到 ${n} 樣東西`,
    ok: '沒有寫到那一年還沒有的東西。',
    yearHint: (as: string) => `文字裡寫了「${as}」`,
    limit: '只認得這裡收錄的東西，沒標出來的不代表沒問題。',
    clear: '清空',
    times: (n: number) => `寫了 ${n} 次`,
    copyTitle: '檢查結果',
  },
  quiz: {
    title: (set: string) =>
      /^\d{4}-/.test(set) ? `${set.replaceAll('-', '/')} 的十題` : '加練十題',
    ask: (q: Question) => `${q.year} 年的${PLACE_LABEL[q.place]}，有「${q.item.name}」了嗎？`,
    yes: '有了',
    no: '還沒有',
    right: '答對了',
    wrong: '答錯了',
    next: '下一題',
    finish: '看成績',
    done: (n: number) => `十題答對 ${n} 題`,
    again: '再來十題',
    retry: '這一組重來',
    copy: '複製成績',
    copied: '複製好了',
    failed: '複製失敗，瀏覽器擋住了剪貼簿',
    review: '看說明',
    progress: (i: number) => `第 ${i} 題，共 10 題`,
  },
} as const;

export const PLACE_LABEL: Record<PlaceId, string> = {
  tw: '台灣',
  jp: '日本',
  cn: '中國',
  uk: '英國',
  eu: '歐洲大陸',
  us: '美國',
};
export const STATE_LABEL: Record<State, string> = {
  none: '還沒有',
  rare: '有，但少見',
  seen: '已經有了',
  common: '常見',
  gone: '已經少見',
  unknown: '沒查到',
};
export const STATE_NOTE: Record<State, string> = {
  none: '寫進去就穿幫了',
  rare: '貴，或只有少數人、少數地方有',
  seen: '有，但查不到多普及',
  common: '一般人都用得到',
  gone: '被別的東西取代了',
  unknown: '不代表沒有，請另外查',
};
export const MODE_LABEL: Record<Mode, string> = {
  look: '一樣一樣看',
  text: '檢查文字',
  quiz: '每日十題',
};
export const TOPIC_LABEL: Record<TopicId, string> = {
  light: '照明',
  comm: '通訊',
  media: '影音',
  move: '交通',
  case: '刑案與醫療',
  arms: '武器',
  food: '吃喝',
  home: '家裡',
  wear: '穿戴',
  desk: '文具',
  town: '街上與娛樂',
};
export const SCENE_LABEL: Record<SceneId, string> = {
  'crime-scene': '案發現場',
  hospital: '醫院',
  study: '書房與辦公室',
  'living-room': '客廳',
  kitchen: '廚房',
  bathroom: '浴室',
  street: '街上',
  cafe: '咖啡店與餐廳',
  journey: '出遠門',
  fight: '槍戰',
  outfit: '打扮',
};
export const filterLabel = (f: Filter): string =>
  f === 'all' ? S.all : ((TOPIC_LABEL as Record<string, string>)[f] ?? SCENE_LABEL[f as SceneId]);

const JP: readonly [number, Era][] = [
  [2019, 'reiwa'],
  [1989, 'heisei'],
  [1926, 'showa'],
  [1912, 'taisho'],
  [1868, 'meiji'],
];
const jpEra = (year: number): string => {
  const era = JP.find(([from]) => year >= from)?.[1];
  return era ? yearText(year, era) : '';
};
/** 那個地方當時用的年號（沒有就空白） */
export function localYear(place: PlaceId, year: number): string {
  if (place === 'jp') return jpEra(year);
  if (place === 'tw') return year > 1945 ? yearText(year, 'roc') : year >= 1895 ? jpEra(year) : '';
  if (place === 'cn') return year >= 1912 && year < 1949 ? yearText(year, 'roc') : '';
  return '';
}

/** 一段的開頭寫成「1925 年」「大約 1925 年」「推估 1925 年」 */
export const phaseYear = (p: Phase): string =>
  `${p[4] === 'about' ? '大約 ' : p[4] === 'guess' ? '推估 ' : ''}${p[0]} 年`;

export const sinceYear = ({ since }: Item): string =>
  since ? phaseYear([since[0], 'rare', '', '', since[3]]) : '';

/** 一句話：那一年在那裡是什麼樣子 */
export function lookLine(item: Item, place: PlaceId, look: Look): string {
  if (look.state === 'none') {
    if (look.viaFirst) {
      const first = firstPhase(item);
      return first ? `最早的${PLACE_LABEL[look.viaFirst]}，也要到 ${phaseYear(first)}才有。` : '';
    }
    if (look.viaWorld && item.since) return `${S.world}也要到 ${sinceYear(item)}：${item.since[1]}`;
    return look.next ? `${phaseYear(look.next)}才有：${look.next[2]}` : '';
  }
  if (look.phase) return `${phaseYear(look.phase)}起：${look.phase[2]}`;
  const first = firstPhase(item);
  if (!look.next && item.since) return `這裡沒查到。${S.world}是 ${sinceYear(item)}。`;
  if (look.next) return `${phaseYear(look.next)}已經有，更早的沒查到。`;
  return first && item.first !== place
    ? `這裡沒查到。${PLACE_LABEL[item.first as PlaceId]}是 ${phaseYear(first)}。`
    : '這裡沒查到。';
}

const LIST_ORDER: readonly State[] = ['none', 'rare', 'seen', 'common', 'gone'];
/** 貼到筆記、Discord 的清單 */
export function listText(items: readonly Item[], place: PlaceId, year: number): string {
  const rows = LIST_ORDER.flatMap((state) => {
    const hit = items
      .map((item) => ({ item, look: lookAt(item, place, year) }))
      .filter((r) => r.look.state === state);
    if (!hit.length) return [];
    return [
      '',
      `■ ${STATE_LABEL[state]}（${STATE_NOTE[state]}）`,
      ...hit.map(({ item, look }) =>
        state === 'none' && look.next
          ? `・${item.name}（${phaseYear(look.next)}才有）→ ${item.instead}`
          : state === 'none'
            ? `・${item.name} → ${item.instead}`
            : `・${item.name}`,
      ),
    ];
  });
  return [`${year} 年的${PLACE_LABEL[place]}`, ...rows].join('\n');
}
export const quizText = (quiz: readonly Question[], answers: readonly boolean[]): string => {
  const marks = quiz.map((q, i) => (answers[i] === q.answer ? '○' : '×')).join('');
  return `${S.name}：${S.quiz.done(marks.split('○').length - 1)}\n${marks}`;
};
