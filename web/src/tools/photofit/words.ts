/** 把臉寫成證詞，和「哪裡記錯了」的清單 */
import { createRandom } from '@/core/timeline/random';
import type { Face, Mood, NumKey, PartKey } from './model';
import { MARKS, NUMS, PART_KEYS } from './model';
import { MARK_LABEL, NUM_LABEL, PART_LABEL, VALUE_LABEL } from './strings';

const HAIR: Record<Face['hair'], string> = {
  bald: '頭上沒有頭髮',
  buzz: '頭髮剃得很短',
  receding: '髮線很高',
  side: '頭髮旁分',
  center: '頭髮中分',
  slick: '頭髮全部往後梳',
  messy: '頭髮亂翹',
  fringe: '短髮，瀏海蓋到眉毛',
  bob: '頭髮到下巴那麼長',
  long: '一頭長直髮，有瀏海',
  longpart: '長髮，中間分開',
  wavy: '長長的捲髮',
  afro: '一大團捲髮',
  pony: '綁馬尾',
  twin: '綁兩條馬尾',
  bun: '頭髮盤起來',
  mohawk: '只有中間一排頭髮豎起來',
};
const EYES: Record<Face['eyes'], string> = {
  almond: '眼睛很普通',
  round: '眼睛圓圓的',
  narrow: '眼睛細長',
  hooded: '眼窩很深',
  droopy: '眼尾往下垂',
  single: '單眼皮',
  sleepy: '好像沒睡飽',
};
const NOSE: Record<Face['nose'], string> = {
  straight: '鼻子很挺',
  button: '鼻子小小的',
  hooked: '鷹鉤鼻',
  broad: '鼻子很大',
  thin: '鼻子又細又窄',
  broken: '鼻子歪歪的，好像斷過',
};
const BEARD: Record<Face['beard'], string> = {
  none: '',
  stubble: '下巴有鬍渣',
  mustache: '留八字鬍',
  handlebar: '鬍子兩邊翹起來',
  goatee: '留山羊鬍',
  chinstrap: '從鬢角到下巴都是鬍子',
  full: '滿臉鬍子',
  long: '鬍子很長，垂到胸前',
};
const START: Record<Mood, readonly string[]> = {
  plain: ['我有看到。', '他從我前面走過去。', '我記得的大概是這樣。'],
  afraid: ['我現在想到還會發抖。', '拜託不要說是我講的。', '他看了我一眼，我就不敢動了。'],
  fond: ['其實他人滿好的。', '他還跟我說了謝謝。', '這種長相很難忘記吧。'],
};
const END: Record<Mood, readonly string[]> = {
  plain: ['其他的就不太確定了。', '大概就這些。', '如果再看到，應該認得出來。'],
  afraid: ['那個表情絕對不是普通人。', '我不想再看到那張臉。', '一定就是他。'],
  fond: ['他不像會做壞事的人。', '你們是不是找錯人了？', '找到他的話，可以告訴我嗎？'],
};
/** 他記得的樣子 → 一段話 */
export function testimony(f: Face, mood: Mood, seed: number): string {
  const r = createRandom(`words-${seed}`);
  const pick = (l: readonly string[]) => l[r.int(0, l.length - 1)]!;
  const shape = [
    f.faceL > 62 ? '臉很長' : f.faceL < 36 ? '臉很短' : '',
    f.faceW > 64 ? '臉很寬' : f.faceW < 34 ? '臉很窄' : '',
    f.jaw > 68 ? '下顎很方' : f.jaw < 30 ? '下巴尖尖的' : '',
    f.cheek > 68 ? '臉頰都凹進去了' : '',
  ].filter(Boolean);
  const lines = [
    pick(START[mood]),
    `${shape.slice(0, 2).join('、') || '臉型沒什麼特別'}，${HAIR[f.hair]}。`,
    `${EYES[f.eyes]}，${NOSE[f.nose]}。`,
  ];
  const age = f.age > 68 ? '看起來有點年紀了' : f.age < 26 ? '很年輕' : '';
  const extra = [
    BEARD[f.beard],
    f.glasses === 'none'
      ? ''
      : f.glasses === 'patch'
        ? '一隻眼睛戴著眼罩'
        : `戴${VALUE_LABEL.glasses[f.glasses]}${f.glasses === 'sun' || f.glasses === 'monocle' ? '' : '眼鏡'}`,
    f.hat === 'none' ? '' : f.hat === 'hood' ? '用兜帽蓋著頭' : `戴${VALUE_LABEL.hat[f.hat]}`,
    f.cover === 'mask' ? '還戴著口罩' : f.cover === 'scarf' ? '嘴巴用圍巾遮住' : '',
    age,
  ].filter(Boolean);
  if (extra.length) lines.push(`${extra.slice(0, 3).join('，')}。`);
  if (f.marks.length)
    lines.push(
      `${f.marks
        .slice(0, 2)
        .map((m) => MARK_LABEL[m])
        .join('和')}，這個我很確定。`,
    );
  lines.push(pick(END[mood]));
  return lines.join('');
}
const LOOK_AT: readonly NumKey[] = NUMS.filter((k) => !['neck', 'skin', 'hairTone'].includes(k));
/** 和本人差在哪裡（給 KP 看的） */
export function mistakes(face: Face, seen: Face): string[] {
  const out: string[] = [];
  for (const k of PART_KEYS as PartKey[])
    if (face[k] !== seen[k])
      out.push(`${PART_LABEL[k]}：${VALUE_LABEL[k][face[k]]}，記成${VALUE_LABEL[k][seen[k]]}`);
  for (const m of MARKS)
    if (face.marks.includes(m) !== seen.marks.includes(m))
      out.push(`${MARK_LABEL[m]}：${face.marks.includes(m) ? '沒注意到' : '其實沒有'}`);
  const far = LOOK_AT.map((k) => ({ k, by: seen[k] - face[k] }))
    .filter((x) => Math.abs(x.by) >= 18)
    .sort((a, b) => Math.abs(b.by) - Math.abs(a.by))
    .slice(0, 4);
  for (const { k, by } of far) out.push(`${NUM_LABEL[k]}：記得偏${by > 0 ? '大' : '小'}`);
  return out;
}
