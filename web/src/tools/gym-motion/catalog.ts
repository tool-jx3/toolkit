/** 動作庫（規格 3.5）：分類、肌肉、部位、器材的中文名稱與搜尋。純計算。 */
import { LIST } from './library';
import { MISTAKES, NAMES } from './names';

/** 分類：代號與原作的分組 */
const SETS = {
  squat: ['a_squat'],
  lunge: ['b_lunge'],
  legs: ['c_legs'],
  hinge: ['d_hinge'],
  glutes: ['e_glutes'],
  bench: ['f_bench'],
  push: ['g_push'],
  press: ['h_press'],
  raise: ['i_raise'],
  arms: ['j_arms', 'c_pull'],
  rows: ['k_rows'],
  pulls: ['l_pulls'],
  core: ['m_core'],
  power: ['n_power'],
  straps: ['p_straps'],
  mobility: ['q_mobility'],
  cardio: ['r_cardio'],
} as const;
export type GroupId = keyof typeof SETS;
export const GROUPS = Object.keys(SETS) as GroupId[];
export const GROUP_LABEL: Record<GroupId, string> = {
  squat: '深蹲',
  lunge: '弓步與單腳',
  legs: '腿部器械',
  hinge: '硬舉與臀推',
  glutes: '臀與小腿',
  bench: '臥推',
  push: '伏地挺身與撐體',
  press: '推舉與夾胸',
  raise: '肩膀',
  arms: '手臂',
  rows: '划船',
  pulls: '引體向上與下拉',
  core: '核心',
  power: '爆發與跳躍',
  straps: '懸吊訓練',
  mobility: '伸展與活動度',
  cardio: '有氧與運動',
};
const groupOf = new Map<string, GroupId>(
  GROUPS.flatMap((g) => SETS[g].map((s) => [s, g] as [string, GroupId])),
);

const MUSCLE_ZH: Record<string, string> = {
  Quads: '股四頭肌',
  Glutes: '臀肌',
  Adductors: '大腿內側',
  Hamstrings: '大腿後側',
  'Lower Back': '下背',
  Core: '腹肌',
  'Upper Back': '上背',
  Forearms: '前臂',
  Traps: '斜方肌',
  'Front Delts': '前三角肌',
  Triceps: '肱三頭肌',
  'Side Delts': '中三角肌',
  'Hip Flexors': '髖屈肌',
  Biceps: '肱二頭肌',
  Calves: '小腿',
  Abductors: '臀部外側',
  Obliques: '側腹',
  'Rear Delts': '後三角肌',
  Tibialis: '小腿前側',
  Chest: '胸肌',
  Lats: '背闊肌',
  Neck: '頸部',
};
const REGION_ZH: Record<string, string> = {
  arms: '手臂',
  back: '背',
  chest: '胸口',
  elbows: '手肘',
  feet: '腳',
  hips: '髖部',
  knees: '膝蓋',
  neck: '脖子',
  shoulders: '肩膀',
  torso: '軀幹',
  wrists: '手腕',
};
const TOOL_ZH: Record<string, string> = {
  body: '徒手',
  barbell: '槓鈴',
  dumbbell: '啞鈴',
  kettlebell: '壺鈴',
  cable: '滑輪',
  machine: '機器',
  band: '彈力帶',
  strap: '懸吊帶',
  other: '其他',
};
export const MUSCLES: readonly string[] = LIST.muscles.map((m) => MUSCLE_ZH[m] ?? m);
export const REGIONS: readonly string[] = LIST.regions.map((m) => REGION_ZH[m] ?? m);
export const TOOLS: readonly string[] = LIST.tools.map((m) => TOOL_ZH[m] ?? m);

/** 做得太快：沒有另外的動作，用正確的動作播兩倍快 */
export const FAST = 'tempo';
export interface Mistake {
  id: string;
  name: string;
  region: number;
}
export interface Clip {
  id: string;
  name: string;
  en: string;
  group: GroupId;
  /** 一輪幾秒 */
  seconds: number;
  /** 離起點最遠的是第幾秒 */
  peak: number;
  /** 最用力的排前面 */
  muscles: readonly (readonly [index: number, share: number])[];
  mistakes: readonly Mistake[];
  tools: readonly number[];
}
export const CLIPS: readonly Clip[] = LIST.clips.map((c) => {
  const seconds = c.frames / 30;
  return {
    id: c.id,
    name: NAMES[c.id] ?? c.en,
    en: c.en,
    group: groupOf.get(c.set)!,
    seconds,
    peak: Math.round(seconds * c.peak * 100) / 100,
    muscles: [...c.muscles].sort((a, b) => b[1] - a[1]),
    mistakes: c.mistakes.map(([id, region, label]) => ({
      id,
      region,
      name: MISTAKES[label] ?? label,
    })),
    tools: c.tools,
  };
});
const byId = new Map(CLIPS.map((c) => [c.id, c]));
export const clipOf = (id: string): Clip | undefined => byId.get(id);
export const FIRST = 'barbell-squat';

/** 練得到這塊肌肉：至少用三成的力 */
export const trains = (c: Clip, muscle: number): boolean =>
  c.muscles.some(([i, share]) => i === muscle && share >= 0.3);
const words = new Map(
  CLIPS.map((c) => [
    c.id,
    [
      c.name,
      c.en,
      c.id,
      GROUP_LABEL[c.group],
      ...c.muscles.map(([i]) => `${MUSCLES[i]} ${LIST.muscles[i]}`),
      ...c.tools.map((i) => TOOLS[i]),
    ]
      .join(' ')
      .toLowerCase(),
  ]),
);
/** 打的每個字都要有（中文、英文、肌肉、器材都找） */
export const finds = (c: Clip, query: string): boolean =>
  query
    .toLowerCase()
    .split(/\s+/)
    .every((w) => words.get(c.id)!.includes(w));
