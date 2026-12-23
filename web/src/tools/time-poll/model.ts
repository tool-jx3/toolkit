import { addDays, weekdayOf } from '@/core/holidays';
import { asArray, asBool, asHex, asRecord, asText, createDocTool } from '@/core/storage';
import {
  cleanDates,
  cleanMarks,
  cleanSlots,
  FORM_ID,
  type Form,
  keyOf,
  LEN,
  MAX_PEOPLE,
  type Mark,
  newId,
  type Person,
} from './rules';

export const TOOL_ID = 'time-poll';
export interface PollDoc extends Form {
  people: Person[];
  color: string;
}
export const today = (): string => {
  const d = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};
/** 接下來兩週多的五、六、日 */
export const weekends = (from: string, days = 18): string[] =>
  Array.from({ length: days }, (_, i) => addDays(from, i + 1)).filter((d) =>
    [0, 5, 6].includes(weekdayOf(d)),
  );
export const initialDoc = (): PollDoc => ({
  /* 產生連結時才取，換一份調查就換一個 */
  formId: '',
  title: '下一團什麼時候？',
  note: '',
  dates: weekends(today()),
  slots: [
    { id: 'a', name: '下午 14–18' },
    { id: 'b', name: '晚上 20–24' },
  ],
  people: [],
  color: '#0f8a6d',
});
/** 看看有人回覆之後的樣子 */
export function samplePeople(d: Form): Person[] {
  const rows: [string, string, boolean, string][] = [
    ['主持人小夜', '022220122012', true, ''],
    ['阿哲', '221202202112', false, '週日要早點散。'],
    ['Mira', '002212022021', false, ''],
    ['老貓', '120120022202', false, ''],
    ['冬冬', '022201021222', false, '可能會晚 10 分鐘。'],
  ];
  return rows.map(([name, code, must, note], n) => ({
    id: `sample${n + 1}`,
    name,
    must,
    note,
    marks: Object.fromEntries(
      d.dates.flatMap((date, i) =>
        d.slots.map((s, j) => [
          keyOf(date, s.id),
          Number(code[(i * d.slots.length + j) % code.length]) as Mark,
        ]),
      ),
    ),
  }));
}
export function normalize(raw: unknown): PollDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const ids = new Set<string>();
  const slots = cleanSlots(d.slots);
  const formId = asText(d.formId, '', 16);
  return {
    formId: FORM_ID.test(formId) ? formId : '',
    title: asText(d.title, f.title, LEN.title),
    note: asText(d.note, f.note, LEN.note),
    dates: Array.isArray(d.dates) ? cleanDates(d.dates) : f.dates,
    slots: slots.length ? slots : f.slots,
    people: asArray(d.people)
      .slice(0, MAX_PEOPLE)
      .map((v): Person => {
        const p = asRecord(v);
        let id = asText(p.id, '', 16);
        while (!FORM_ID.test(id) || ids.has(id)) id = newId();
        ids.add(id);
        return {
          id,
          name: asText(p.name, '', LEN.name),
          marks: cleanMarks(p.marks),
          note: asText(p.note, '', LEN.message),
          must: asBool(p.must, false),
        };
      }),
    color: asHex(d.color, f.color),
  };
}
export const tool = createDocTool<PollDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
