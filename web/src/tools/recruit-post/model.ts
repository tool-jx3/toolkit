import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import { hoursOf, type Session, whenText } from '@/core/sessions/book';
import { asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'recruit-post';
export const FIELDS = [
  ['system', '系統', 'CoC 7 版'],
  ['date', '時間', '1/10（六）19:00 開始'],
  ['length', '時數', '約 4 小時，一次結束'],
  ['seats', '名額', '3～4 人（已有 1 人）'],
  ['platform', '平台', 'CCFOLIA＋Discord 語音'],
  ['level', '適合', '新手歡迎，會帶著建卡'],
  ['deadline', '截止', '1/5（一）前'],
  ['contact', '報名', '私訊，或在下面留言'],
] as const;
export type FieldId = (typeof FIELDS)[number][0];
export const SIZES = {
  portrait: { w: 1080, h: 1350 },
  square: { w: 1080, h: 1080 },
  wide: { w: 1600, h: 900 },
} as const;
export interface RecruitDoc {
  style: 'fantasy' | 'horror' | 'neon' | 'fresh' | 'news';
  size: keyof typeof SIZES;
  /** 最上面的小字 */
  head: string;
  title: string;
  gm: string;
  intro: string;
  values: Record<FieldId, string>;
  /** 注意事項，一行一項 */
  notes: string;
  tags: string;
  image: AssetImageRef | null;
  /** 圖片裁切的位置（%） */
  focus: number;
}
export const initialDoc = (): RecruitDoc => ({
  style: 'horror',
  size: 'portrait',
  head: '招募玩家',
  title: '第三天的潮汐',
  gm: '主持人：小風',
  intro: '北谷鎮的燈塔熄滅了三天，沒有人願意說看守人去了哪裡。你們接到委託時，窗外的海正在退潮。',
  values: Object.fromEntries(FIELDS.map(([id, , v]) => [id, v])) as Record<FieldId, string>,
  notes: '有恐怖與溺水的描寫\n調查員可能會死亡\n缺席請提前一天說',
  tags: '#TRPG #CoC #招團',
  image: null,
  focus: 50,
});
export function normalize(raw: unknown): RecruitDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const v = asRecord(d.values);
  return {
    style: asOneOf(d.style, ['fantasy', 'horror', 'neon', 'fresh', 'news'] as const, f.style),
    size: asOneOf(d.size, ['portrait', 'square', 'wide'] as const, f.size),
    head: asText(d.head, f.head, 16),
    title: asText(d.title, f.title, 40),
    gm: asText(d.gm, f.gm, 30),
    intro: asText(d.intro, f.intro, 200),
    values: Object.fromEntries(
      FIELDS.map(([id]) => [id, asText(v[id], f.values[id], 50)]),
    ) as Record<FieldId, string>,
    notes: asText(d.notes, f.notes, 200),
    tags: asText(d.tags, f.tags, 80),
    image: asImageRef(d.image),
    focus: asInt(d.focus, 50, 0, 100),
  };
}
/** 帶入一團：知道的才換，其他（名額、平台、報名）照舊 */
export function fillFrom(d: RecruitDoc, s: Session): void {
  const hours = hoursOf(s);
  const put = (id: FieldId, v: string) => {
    if (v) d.values[id] = v.slice(0, 50);
  };
  d.title = s.title.slice(0, 40);
  if (s.gm) d.gm = `主持人：${s.gm}`.slice(0, 30);
  put('system', s.system);
  put('date', whenText(s) && `${whenText({ ...s, endTime: '' })}${s.startTime ? ' 開始' : ''}`);
  put('length', hours ? `約 ${hours} 小時` : '');
}
export const tool = createDocTool(
  withPolish<RecruitDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: RecruitDoc) => [d.image?.id];
export const rowsOf = (d: RecruitDoc): [string, string][] =>
  FIELDS.flatMap(([id, label]): [string, string][] => {
    const v = d.values[id].trim();
    return v ? [[label, v]] : [];
  });
export const notesOf = (d: RecruitDoc): string[] =>
  d.notes
    .split('\n')
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 8);

/** 貼到 Discord 的文字 */
export function discordText(d: RecruitDoc): string {
  const notes = notesOf(d);
  return [
    d.head.trim() && `**【${d.head.trim()}】**`,
    d.title.trim() && `# ${d.title.trim()}`,
    d.gm.trim(),
    '',
    ...d.intro
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((t) => `> ${t}`),
    '',
    ...rowsOf(d).map(([k, v]) => `**${k}**：${v}`),
    ...(notes.length ? ['', '**注意事項**', ...notes.map((t) => `- ${t}`)] : []),
  ]
    .filter((v, i, a) => v !== '' || (i > 0 && a[i - 1] !== ''))
    .join('\n')
    .trim();
}
/** 貼到 X 的短版 */
export function xText(d: RecruitDoc): string {
  const pick: FieldId[] = ['system', 'date', 'seats', 'platform', 'contact'];
  return [
    `${d.head.trim() ? `【${d.head.trim()}】` : ''}${d.title.trim()}`,
    ...pick.flatMap((id) =>
      d.values[id].trim()
        ? [`・${FIELDS.find((x) => x[0] === id)![1]}：${d.values[id].trim()}`]
        : [],
    ),
    d.tags.trim(),
  ]
    .filter(Boolean)
    .join('\n');
}
