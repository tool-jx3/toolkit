import type { SpecKey, SpecProblem, View } from './checks';
import type { Code, Finding, Level } from './findings';
import type { NameProblem } from './names';
import type { ItemState } from './status';

export const S = {
  name: '影片交件檢查',
  usage: [
    '在「影片」放一支或好幾支影片（MP4、WebM、MOV，會動的 GIF、APNG、WebP 也可以）。影片只在這個瀏覽器裡看，不會上傳。',
    '程式會一格一格看過去，自動切出每個鏡頭，把停住、少格、閃一格、死白、破音、顏色突然不一樣的地方列在「該看的」。它只負責挑出可疑的地方，要不要改由你決定。',
    '照「檢查表」一項一項看。臉和衣服像不像、動作自不自然，機器看不出來，用「接點」和「對設定圖」並排著看比較快。',
    '看到要改的就按「記下這一格」，選是哪一項、寫要怎麼改，也可以在畫面上圈起來。',
    '全部看完，在「匯出」複製要改的清單給做的人，或存成 A4 的 PDF。改好之後按「放新的一版」，清單會留著讓你一項一項確認。',
  ],
  empty: '放影片進來，或先用範例看看它會抓出什麼。',
  gone: '這支影片要再放一次才能播放。影片不會存在瀏覽器裡，記下來的東西都還在。',
  rough:
    '這個瀏覽器讀不到這支影片的每一格，只能跳著看：停格、少格、閃一格這幾種沒有檢查。換成 Chrome 或 Edge 的最新版，或轉成 MP4（H.264）再試。',
} as const;

export const VIEW_LABEL: Record<View, string> = {
  play: '播放',
  shots: '鏡頭',
  joints: '接點',
  compare: '對設定圖',
  pages: '報告',
};
export const STATE_LABEL: Record<ItemState, string> = {
  todo: '還沒看',
  ok: '過關',
  auto: '自動檢查過了',
  skip: '不用看',
  look: '該看一下',
  bad: '要改',
};
export const LEVEL_LABEL: Record<Level, string> = {
  error: '很可能有問題',
  warning: '看一下',
  info: '知道就好',
};

export function clockText(t: number): string {
  const s = Math.max(0, t);
  const m = Math.floor(s / 60 + 1e-9);
  return `${m}:${(s - m * 60).toFixed(2).padStart(5, '0')}`;
}
export const secondsText = (t: number): string =>
  t >= 60 ? `${Math.floor(t / 60)} 分 ${Math.round(t % 60)} 秒` : `${Math.round(t * 100) / 100} 秒`;
export const sizeText = (bytes: number): string =>
  bytes >= 1e9
    ? `${(bytes / 1e9).toFixed(2)} GB`
    : bytes >= 1e6
      ? `${(bytes / 1e6).toFixed(bytes >= 1e7 ? 1 : 2)} MB`
      : `${Math.max(1, Math.round(bytes / 1e3))} KB`;
const CODEC: Record<string, string> = {
  avc: 'H.264',
  hevc: 'H.265',
  vp8: 'VP8',
  vp9: 'VP9',
  av1: 'AV1',
  prores: 'ProRes',
  aac: 'AAC',
  opus: 'Opus',
  mp3: 'MP3',
  vorbis: 'Vorbis',
  flac: 'FLAC',
};
export const codecText = (c: string): string => CODEC[c] ?? c.toUpperCase();

const percent = (v: number): string => `${Math.round(v * 100)}%`;
/** 標題（短）與說明 */
export const FINDING: Record<
  Code,
  { title: string; text: (f: Pick<Finding, 'value' | 'start' | 'end'>) => string }
> = {
  black: { title: '全黑', text: (f) => `連續 ${f.value} 格是黑的。` },
  white: { title: '全白', text: (f) => `連續 ${f.value} 格是白的。` },
  flash: { title: '閃一格', text: (f) => `突然出現 ${f.value} 格不一樣的畫面，又變回來。` },
  gap: { title: '少格', text: (f) => `這裡少了 ${f.value} 格，播起來會頓一下。` },
  freeze: {
    title: '停住',
    text: (f) => `畫面停了 ${secondsText(f.end - f.start)}，這個鏡頭其他時候都在動。`,
  },
  stutter: { title: '卡一下', text: (f) => `重複了 ${f.value} 格，其他地方都在動。` },
  repeat: {
    title: '重複的格',
    text: (f) => `固定隔幾格就重複一次，實際大約每秒只有 ${f.value} 格在動。刻意的就沒關係。`,
  },
  still: { title: '整個鏡頭沒有動', text: (f) => `${secondsText(f.value)}都是同一張畫面。` },
  jump: { title: '跳一下', text: () => '這一格的變化比前後大很多，可能是動作接不上。' },
  strobe: {
    title: '閃爍太快',
    text: (f) => `一秒閃 ${f.value} 次。一秒超過 3 次可能引發光敏感的不適。`,
  },
  short: { title: '鏡頭很短', text: (f) => `只有 ${secondsText(f.value)}，可能來不及看。` },
  bright: { title: '死白', text: (f) => `平均有 ${percent(f.value)} 的畫面白到看不出細節。` },
  dark: { title: '死黑', text: (f) => `平均有 ${percent(f.value)} 的畫面黑到看不出細節。` },
  color: { title: '顏色不一致', text: () => '和同一場的上一個鏡頭比，亮度或顏色差很多。' },
  bars: { title: '黑邊', text: (f) => `從頭到尾${f.value ? '左右' : '上下'}都有黑邊。` },
  silence: {
    title: '沒有聲音',
    text: (f) =>
      f.value < 0 ? '有聲音的軌道，但是從頭到尾沒有聲音。' : `安靜了 ${secondsText(f.value)}。`,
  },
  clip: { title: '破音', text: (f) => `音量頂到最大，有 ${f.value} 處被切平。` },
  oneside: { title: '只有一邊有聲音', text: (f) => `聲音只在${f.value < 0 ? '左' : '右'}邊。` },
  quiet: {
    title: '整體太小聲',
    text: (f) => `響度 ${f.value.toFixed(1)} LUFS；影音平台大多在 −14 左右。`,
  },
  loud: {
    title: '整體太大聲',
    text: (f) => `響度 ${f.value.toFixed(1)} LUFS；影音平台大多在 −14 左右，太大聲會被自動調低。`,
  },
  length: {
    title: '聲音和畫面不一樣長',
    text: (f) => `聲音比畫面${f.value > 0 ? '長' : '短'} ${secondsText(Math.abs(f.value))}。`,
  },
};
export const SPEC_TEXT: Record<SpecKey, string> = {
  size: '尺寸不對',
  ratio: '長寬比不對',
  fps: '每秒格數不對',
  uneven: '每一格的間隔不一樣長（可變格率），剪輯軟體裡聲音可能會對不上',
  seconds: '太長',
  weight: '檔案太大',
  format: '檔案格式不對',
  sound: '沒有聲音',
  mute: '有聲音，要求是不要',
  loop: '頭尾接不起來',
  alpha: '沒有透明的地方',
  odd: '寬或高是單數，有些播放器會不能播',
};
export const specText = (p: SpecProblem): string => SPEC_TEXT[p.key];
export function nameText(p: NameProblem): string {
  switch (p.kind) {
    case 'pattern':
      return `「${p.file}」不照格式`;
    case 'letters':
      return `「${p.file}」有「${p.found}」，換一台電腦可能打不開或排序會錯`;
    case 'space':
      return `「${p.file}」有空白`;
    case 'leftover':
      return `「${p.file}」還留著「${p.found}」`;
    case 'same':
      return `編號 ${p.number} 有 ${p.files.length} 個檔：${p.files.join('、')}`;
    case 'missing':
      return `少了編號 ${p.numbers.slice(0, 12).join('、')}${p.numbers.length > 12 ? ` 等 ${p.numbers.length} 個` : ''}`;
  }
}
