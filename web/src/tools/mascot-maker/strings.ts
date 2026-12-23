import { type CcfoliaCharacterData, serializeCharacterClipboard } from '@/ccfolia/characterData';
import { FACES, type FaceId, type MascotDoc, type MascotLook } from './model';

export const BODY_LABEL: Record<MascotLook['body'], string> = {
  sit: '坐著',
  bean: '站著',
  float: '飄著',
  round: '圓滾滾',
};
export const EAR_LABEL: Record<MascotLook['ears'], string> = {
  cat: '貓',
  rabbit: '兔子',
  fox: '狐狸',
  bear: '熊',
  lop: '垂耳',
  horn: '角',
  leaf: '葉子',
  none: '沒有',
};
export const TAIL_LABEL: Record<MascotLook['tail'], string> = {
  cat: '細長',
  fox: '蓬鬆',
  puff: '毛球',
  dragon: '龍尾',
  ribbon: '緞帶',
  none: '沒有',
};
export const WING_LABEL: Record<MascotLook['wings'], string> = {
  none: '沒有',
  feather: '羽毛',
  bat: '蝙蝠',
  fairy: '妖精',
};
export const EYE_LABEL: Record<MascotLook['eyes'], string> = {
  round: '圓眼',
  sparkle: '閃亮',
  button: '豆豆眼',
  slit: '豎瞳',
};
export const PATTERN_LABEL: Record<MascotLook['pattern'], string> = {
  plain: '單色',
  belly: '肚子',
  mask: '面罩',
  spots: '斑點',
  stripes: '條紋',
  socks: '襪子',
};
export const WEAR_LABEL: Record<MascotLook['wear'], string> = {
  ribbon: '蝴蝶結',
  bell: '鈴鐺',
  scarf: '圍巾',
  cape: '披風',
  none: '沒有',
};
export const HAT_LABEL: Record<MascotLook['hat'], string> = {
  none: '沒有',
  crown: '皇冠',
  witch: '尖帽',
  flower: '花',
  halo: '光環',
  bow: '蝴蝶結',
};
export const MARK_LABEL: Record<MascotLook['mark'], string> = {
  forehead: '額頭',
  chest: '胸口',
  none: '沒有',
};
export const FACE_LABEL: Record<FaceId, string> = {
  smile: '微笑',
  plain: '平常',
  joy: '開心',
  angry: '生氣',
  sad: '難過',
  shock: '驚訝',
  smug: '得意',
  wink: '眨眼',
  blank: '空洞',
};
export const S = {
  name: '契約吉祥物',
  usage: [
    '按「隨機來一隻」，或在「外形」一項一項選耳朵、尾巴、翅膀和花紋。',
    '「表情」選現在的表情；「表情表」把九種排在一起看。',
    '匯出分頁的 ZIP 會把九種表情各存成一張透明圖，拿來當差分。',
    '「台詞」填語尾，句子最後會自動加上去；「複製成棋子」後到 CCFOLIA 房間按 Ctrl＋V，台詞會放進聊天面板。',
    '「空洞」是沒有笑容、眼睛沒有光的版本，留給契約的真相揭曉的時候。',
  ],
} as const;
const END = /[。！？!?…～~]+$/;
/** 句子最後加上語尾（標點留在最後面） */
export function withEnding(line: string, ending: string): string {
  const t = line.trim();
  const e = ending.trim();
  if (!t || !e) return t;
  const mark = t.match(END)?.[0] ?? '';
  const bare = mark ? t.slice(0, -mark.length) : t;
  return `${bare.endsWith(e) ? bare : bare + e}${mark || '。'}`;
}
export function ccfoliaMascot(d: MascotDoc): string {
  const data: CcfoliaCharacterData = {
    name: d.name.trim() || S.name,
    memo: `差分：${FACES.map((f) => `@${FACE_LABEL[f]}`).join(' ')}`,
    commands: d.lines
      .filter((l) => l.trim())
      .map((l) => `「${withEnding(l, d.ending)}」`)
      .join('\n'),
  };
  return serializeCharacterClipboard(data);
}
