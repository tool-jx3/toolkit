/**
 * 名字從哪裡來：「只要名字」那一頁的完整資料（用到才下載），或速寫自己的小名單。
 * 還沒下載好就先用小名單，所以抽人是不用等的純函式。
 */
import { drawName, loadedNameData, loadNameData, type NameRegion } from '@/core/names';
import {
  type CorpusRegion,
  corpusPack,
  corpusPackInfo,
  drawCorpusName,
  loadCorpus,
  loadedCorpus,
} from '@/core/names/corpus';
import type { Random } from '@/core/timeline/random';
import type { Era, Gender } from './model';
import { NAMES } from './tables';

export const NAME_SETS = [
  'short',
  'tw-now',
  'tw-japanese',
  'jp-modern',
  'jp-taisho',
  'us-1920',
  'us-modern',
  'uk-modern',
  'fantasy-human',
  'fantasy-elf',
  'fantasy-dwarf',
  'fantasy-orc',
  'fantasy-halfling',
] as const;
export type NameSet = (typeof NAME_SETS)[number];

/** 依人數的名單：地區與年代；其他的是考據語料，id 就是包的 id */
const COUNTED: Partial<Record<NameSet, readonly [NameRegion, string]>> = {
  'tw-now': ['tw', 'now'],
  'jp-modern': ['jp', 'modern'],
  'jp-taisho': ['jp', 'taisho'],
  'us-1920': ['us', 'adult1920'],
};

/** 每個年代可以選的，第一個是預設 */
export const ERA_NAMES: Record<Era, readonly NameSet[]> = {
  modern: ['tw-now', 'jp-modern', 'us-modern', 'uk-modern'],
  twenties: ['short', 'us-1920', 'jp-taisho', 'tw-japanese'],
  fantasy: [
    'short',
    'fantasy-human',
    'fantasy-elf',
    'fantasy-dwarf',
    'fantasy-orc',
    'fantasy-halfling',
  ],
  scifi: ['short', 'tw-now', 'jp-modern', 'us-modern', 'uk-modern'],
};
export const nameSetLabel = (set: NameSet, era: Era): string =>
  set === 'short'
    ? era === 'scifi'
      ? '綽號'
      : '中譯名'
    : {
        'tw-now': '台灣',
        'tw-japanese': '台灣（日治時代）',
        'jp-modern': '日本',
        'jp-taisho': '日本（大正）',
        'us-1920': '美國（英文）',
        'us-modern': '美國（英文）',
        'uk-modern': '英國（英文）',
        'fantasy-human': '人類（英文）',
        'fantasy-elf': '精靈（英文）',
        'fantasy-dwarf': '矮人（英文）',
        'fantasy-orc': '獸人（英文）',
        'fantasy-halfling': '半身人（英文）',
      }[set];
/** 換了年代、選的不適用時，用那個年代的第一個 */
export const nameSetOf = (set: NameSet, era: Era): NameSet =>
  ERA_NAMES[era].includes(set) ? set : (ERA_NAMES[era][0] as NameSet);

const regionOfPack = (set: NameSet): CorpusRegion | undefined => corpusPackInfo(set)?.region;

/** 先把資料拿下來；拿不到就繼續用小名單 */
export async function loadNames(set: NameSet): Promise<void> {
  const counted = COUNTED[set];
  const region = regionOfPack(set);
  try {
    if (counted) await loadNameData(counted[0]);
    else if (region) await loadCorpus(region);
  } catch {
    /* 沒有網路：小名單照樣能用 */
  }
}

function shortName(era: Era, gender: Gender, r: Random): string {
  const t = NAMES[era];
  const [family, given] = [r.pick(t.family), r.pick(t[gender])];
  return t.style === 'cn'
    ? `${family}${given}`
    : t.style === 'west'
      ? `${given}・${family}`
      : `${given}${family}`;
}

export function pickName(set: NameSet, era: Era, gender: Gender, r: Random): string {
  const counted = COUNTED[set];
  if (counted) {
    const data = loadedNameData(counted[0]);
    if (data) return drawName(data, { era: counted[1], gender }, r.next).text;
  }
  const region = regionOfPack(set);
  const corpus = region ? loadedCorpus(region) : null;
  const pack = corpus && corpusPack(corpus, set);
  if (pack) return drawCorpusName(pack, { gender }, r.next).text;
  return shortName(era, gender, r);
}
