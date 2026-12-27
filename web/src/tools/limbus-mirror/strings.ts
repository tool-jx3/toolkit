import {
  type Boss,
  DAMAGE,
  type Fusion,
  type Gift,
  giftById,
  KEYWORDS,
  type MirrorEvent,
  type Pack,
  packById,
  SINS,
  sourcesOf,
} from './data';
import { stillNeeded, wantedIn } from './lookup';
import {
  type Difficulty,
  type EventKind,
  FLOORS,
  type MirrorDoc,
  type Mode,
  type SourceFilter,
} from './model';

export const MODE_LABEL: Record<Mode, string> = {
  gifts: '飾品',
  packs: '卡包',
  events: '事件',
  fusion: '合成',
  guide: '恩惠與苦難',
  plan: '我的計畫',
};
export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  N: '普通',
  H: '困難',
  I: '平行疊加',
  X: '極限平行疊加',
};
export const SOURCE_LABEL: Record<SourceFilter, string> = {
  all: '全部',
  common: '一般',
  pack: '卡包限定',
  event: '事件會給',
  fusion: '合成',
  start: '起始飾品',
  wish: '我想要的',
};
export const EVENT_KIND_LABEL: Record<EventKind, string> = {
  all: '全部',
  common: '一般事件',
  pack: '卡包專屬',
  boss: '頭目戰裡的選擇',
};
export const LEVEL_LABEL = ['一般', '＋', '＋＋'] as const;
export const GRACE_LEVEL = ['I', 'II', 'III'] as const;

/** 遊戲版本（資料是哪一版的） */
export const DATA_DATE = '2026 年 12 月 24 日';

export const S = {
  name: '鏡牢攻略查詢',
  usage: [
    '查《Limbus Company》鏡像迷宮的飾品、主題卡包、事件選項、合成配方。上面選要查哪一類，再打字找；也可以用英文、韓文、日文名稱找。',
    '點任何一個飾品、卡包、事件的名字，右邊會打開說明，裡面的名字可以再點下去。',
    '事件的「判定」寫的是目標值與優勢罪孽。用沒有優勢罪孽的人格去判定，目標值是兩倍。',
    '「我的計畫」：在飾品的說明按「想要」，這裡會列出去哪裡拿、還缺哪些合成材料；選每一層的卡包時，拿得到最多的排在前面。內容自動存在這台裝置。',
    `資料是 ${DATA_DATE}的遊戲版本。遊戲更新後數字可能會變，實際以遊戲畫面為準。`,
    '遊戲文字用 limbus-translate 的繁體中文翻譯。標「本站取名」的事件，遊戲裡沒有名稱。',
    '這是玩家做的非官方工具，與 Project Moon 無關。遊戲的名稱與文字是 Project Moon 的著作。',
  ],
  modes: '要查什麼',
  search: '找什麼',
  searchHint: {
    gifts: '名稱或效果，例如：燒傷 完全共鳴',
    packs: '卡包、頭目、飾品的名稱',
    events: '事件的開頭、選項或飾品',
    fusion: '合成出來的，或材料的名稱',
  },
  filter: '篩選',
  keyword: '關鍵字',
  tier: '等級',
  sin: '罪孽',
  source: '哪裡來的',
  difficulty: '難度',
  floor: '第幾層',
  eventKind: '哪一種',
  checkSin: '判定的優勢罪孽',
  all: '全部',
  empty: '找不到符合的。少打幾個字，或把篩選改回「全部」。',
  more: (n: number) => `再看 ${n} 個`,
  count: (n: number, unit: string) => `${n} ${unit}`,
  tierName: (t: number) => `${t} 級`,
  floorName: (n: number) => `第 ${n} 層`,
  price: (n: number) => `${n} 經費`,
  observe: (n: number) => `觀測要 ${n} 星芒`,
  hardOnly: '困難以上才有',
  starting: '可以當起始飾品',
  material: '合成．出售專用',
  level: '強化',
  effect: '效果',
  statuses: '說明裡的狀態',
  where: '從哪裡拿',
  whereCommon: '商店、戰鬥獎勵。',
  whereVestige: '商店、戰鬥獎勵不會出現；有些星之恩惠在進商店時會給。',
  whereUnknown: '還查不到怎麼拿。',
  whereReward: '打完這個卡包一定會拿到',
  whereTurns: '帶著這個打贏 6 場戰鬥，就會變成它',
  recipe: '合成配方',
  recipeAny: '下面任何一組都可以',
  recipeNeed: (n: number) => `下面選 ${n} 個`,
  usedIn: '可以拿來合成',
  wish: '想要',
  own: '拿到了',
  back: '回上一個',
  otherNames: '其他名稱',
  packGifts: '限定飾品',
  packReward: '打完一定會拿到',
  packBoss: '頭目',
  packBossNote: '數字是受到的傷害倍率。有好幾個部位的，只列第一個部位。',
  packOwnEvents: '專屬事件',
  packEvents: '會遇到的一般事件',
  packNowhere: '現在任何一層都不會出現',
  packHard: '高難度',
  none: '沒有',
  weak: '弱點',
  resist: '抗性',
  mine: '本站取名',
  eventPacks: '在哪些卡包',
  eventPacksUnknown: '還查不到會在哪些卡包遇到。',
  check: '判定',
  target: (n: number) => `目標值 ${n}`,
  success: '成功',
  fail: '失敗',
  result: '結果',
  need: '條件',
  next: '接著',
  bonus: '加成',
  hint: '遊戲的提示',
  unknown: '還查不到選了會怎樣。',
  calc: '合成計算',
  calcMaterials: '材料的等級',
  addMaterial: '加一個材料',
  removeMaterial: (i: number) => `拿掉第 ${i} 個材料`,
  materialName: (i: number) => `第 ${i} 個材料`,
  superShop: '在特殊商店',
  points: (n: number) => `共 ${n} 點`,
  calcResult: (t: number) => `會合成出 ${t} 級`,
  chance: (n: number) => `選了關鍵字時，${n}% 會是那個關鍵字`,
  tooFew: '至少要兩個材料',
  cheapest: '最省的材料',
  cheapestRow: (t: number) => `合成 ${t} 級`,
  recipes: '固定配方',
  readyOnly: '現在合得出來的',
  readyEmpty: '還沒有。在飾品的說明按「拿到了」，材料齊了就會出現。',
  graces: '星之恩惠',
  gracesNote: '開始前花星芒買，每一級取代前一級。',
  starlight: (n: number) => `${n} 星芒`,
  trials: '苦難',
  trialsNote: '打完那一層的頭目之後，從這些裡面選。',
  trialFloor: (n: number) => `打完第 ${n} 層`,
  numbers: '常用的數字',
  planDifficulty: '打到哪裡',
  planWish: '想要的飾品',
  planWishEmpty: '還沒有。到「飾品」點一個飾品，按「想要」。',
  planGo: '去挑飾品',
  planNeed: '還要找的',
  planNeedDone: '都拿到了。',
  planMaterial: '材料',
  planRoute: '每一層的卡包',
  planPick: '選卡包',
  planChange: '換一個',
  planClear: (n: number) => `清掉第 ${n} 層`,
  planPickTitle: (n: number) => `第 ${n} 層選哪個卡包`,
  planUsed: (n: number) => `已經排在第 ${n} 層`,
  planGives: (n: number) => `有 ${n} 個要找的`,
  planNote: '筆記',
  planNotePlaceholder: '隊伍、換人的順序、要記得的事',
  planText: '整理成文字',
  planReset: '全部標成還沒拿到',
} as const;

/** 節點經費與商店費用 */
export const NUMBERS: { title: string; rows: [string, string][] }[] = [
  {
    title: '戰鬥勝利的經費（普通／困難）',
    rows: [
      ['一般遭遇戰', '75／85'],
      ['集中遭遇戰', '100／120'],
      ['菁英遭遇戰', '120／150'],
      ['異想體遭遇戰', '150／180'],
      ['頭目，第 1 層', '200／250'],
      ['頭目，第 2 層', '240／300'],
      ['頭目，第 3 層', '300／375'],
      ['頭目，第 4 層以後', '400／500'],
    ],
  },
  {
    title: '商店的費用',
    rows: [
      ['普通刷新', '15 起，每次多 15'],
      ['關鍵字刷新', '90 起，每次多 15'],
      ['恢復（每一項）', '100'],
      ['替換技能 1 → 2', '45'],
      ['替換技能 2 → 3', '75'],
      ['替換技能 1 → 3', '120'],
    ],
  },
  {
    title: '難度',
    rows: [
      ['普通', '5 層，人格固定 60 級'],
      ['困難', '5 層'],
      ['平行疊加', '困難打完後繼續，到第 10 層'],
      ['極限平行疊加', '到第 15 層'],
      ['一開始的經費', '200'],
    ],
  },
];

const floors = (list: readonly number[]): string =>
  list.length > 1 && list.at(-1)! - list[0]! === list.length - 1
    ? `${list[0]}～${list.at(-1)} 層`
    : `${list.join('、')} 層`;
/** 卡包在哪裡出現：一種難度一句 */
export function packFloors(p: Pack): string[] {
  return [
    ...(p.N.length ? [`${DIFFICULTY_LABEL.N} ${floors(p.N)}`] : []),
    ...(p.H.length ? [`${DIFFICULTY_LABEL.H} ${floors(p.H)}`] : []),
    ...(p.I ? [`${DIFFICULTY_LABEL.I} 6～10 層`] : []),
    ...(p.X ? [`${DIFFICULTY_LABEL.X} 11～15 層`] : []),
  ];
}

const multiplier = (
  names: readonly string[],
  list: readonly number[],
  keep: (n: number) => boolean,
) => list.flatMap((n, i) => (keep(n) ? [`${names[i]} ×${n}`] : []));
export function bossLines(b: Boss): { weak: string; resist: string } | null {
  if (!b.p || !b.s) return null;
  const pick = (keep: (n: number) => boolean) =>
    [...multiplier(DAMAGE, b.p ?? [], keep), ...multiplier(SINS, b.s ?? [], keep)].join('、');
  return { weak: pick((n) => n > 1), resist: pick((n) => n < 1) };
}

export const giftLine = (g: Gift): string => `${KEYWORDS[g.k]} ${S.tierName(g.t)}`;
/** 效果的純文字：狀態與加強的記號拿掉 */
export const plainEffect = (s: string): string =>
  s.replace(/\[([^\]]+)\]/g, '$1').replace(/[«»]/g, '');

/** 遊戲沒給名稱的後續頁也有字可以叫 */
export const eventTitle = (e: MirrorEvent): string => e.n ?? S.next;

/** 從哪裡拿，一句話 */
const names = (ids: readonly number[], glue: string) =>
  ids.map((id) => giftById.get(id)?.n ?? '').join(glue);
/** 一行的合成配方：好幾組的用「或」，選幾個的寫「選 2 個」 */
const recipeText = (f: Fusion): string =>
  f.need
    ? f.need.map(([count, ...ids]) => `選 ${count} 個：${names(ids, '、')}`).join('；')
    : f.r.map((set) => names(set, '＋')).join(' 或 ');

export function whereText(id: number): string {
  const s = sourcesOf(id);
  const gift = giftById.get(id);
  const parts = [
    ...(s.rewards.length ? [`打完卡包「${s.rewards.map((p) => p.n).join('」「')}」`] : []),
    ...(s.packs.length ? [`卡包「${s.packs.map((p) => p.n).join('」「')}」`] : []),
    ...(gift?.u ? [`帶著「${giftById.get(gift.u)?.n}」打贏 6 場`] : []),
    ...(s.fusion ? [`合成（${recipeText(s.fusion)}）`] : []),
  ];
  if (!s.packs.length && s.events.length)
    parts.push(`事件「${s.events.map(eventTitle).join('」「')}」`);
  return parts.join('；') || (gift?.y ? '商店、戰鬥獎勵' : gift?.m ? '星之恩惠' : '還查不到');
}

/** 把計畫整理成可以貼到別處的文字 */
export function planText(plan: MirrorDoc['plan']): string {
  const needed = stillNeeded(plan);
  const lines = [`【鏡牢計畫】${DIFFICULTY_LABEL[plan.difficulty]}`];
  if (plan.wish.length) {
    lines.push('', '■ 想要的飾品');
    for (const id of plan.wish) {
      const g = giftById.get(id);
      if (g) lines.push(`${plan.own.includes(id) ? '☑' : '☐'} ${g.n}（${giftLine(g)}）`);
    }
  }
  if (needed.size) {
    lines.push('', '■ 還要找的');
    for (const id of needed) lines.push(`・${giftById.get(id)?.n}：${whereText(id)}`);
  }
  const route = plan.route.slice(0, FLOORS[plan.difficulty]);
  if (route.some(Boolean)) {
    lines.push('', '■ 卡包');
    route.forEach((id, i) => {
      const p = packById.get(id);
      if (!p) return;
      const wanted = wantedIn(p, needed).map((g) => giftById.get(g)?.n);
      lines.push(`${i + 1}. ${p.n}${wanted.length ? `（${wanted.join('、')}）` : ''}`);
    });
  }
  if (plan.note.trim()) lines.push('', '■ 筆記', plan.note.trim());
  return lines.join('\n');
}
