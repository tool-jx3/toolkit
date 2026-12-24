/** 把用語、步驟、共通規則組成給 AI 的指令；還有「自己寫指令」的檢查。全部在瀏覽器裡用文字比對，不呼叫 AI。 */
import {
  type AppId,
  fillNumbers,
  type ModelDoc,
  type Rules,
  type Step,
  type Unit,
  type Up,
  valuesOf,
} from './model';
import { type Term, termOf } from './terms';

export const APP_NAME: Record<Exclude<AppId, 'any'>, string> = {
  blender: 'Blender',
  maya: 'Maya',
  three: 'three.js',
};
const APP_AT = { blender: 0, maya: 1, three: 2 } as const;
/** 各軟體慣用的朝上與朝前 */
const AXES: Record<Exclude<Up, 'auto'>, string> = {
  z: 'Z 軸朝上，正面朝 -Y（Blender 的慣例）',
  y: 'Y 軸朝上，正面朝 +Z（Maya、three.js 的慣例）',
};
export const upOf = (r: Pick<Rules, 'up'>, app: AppId): Exclude<Up, 'auto'> | null =>
  r.up !== 'auto' ? r.up : app === 'any' ? null : app === 'blender' ? 'z' : 'y';
const UNIT_TEXT: Record<Unit, string> = {
  m: '1 單位＝1 公尺，用真實的尺寸做',
  cm: '1 單位＝1 公分，用真實的尺寸做',
  mm: '1 單位＝1 公釐，用成品的實際尺寸做',
};
const ORIGIN_TEXT: Record<Rules['origin'], string | null> = {
  floor: '每個物件的原點放在底部中心，底部貼齊高度 0',
  center: '每個物件的原點放在自己的正中心',
  free: null,
};
const NAMING_TEXT: Record<Rules['naming'], string | null> = {
  en: '物件用英文小寫命名，加底線和編號，例如 chest_lid_01；不要留下 Cube.001 這種名字',
  zh: '物件用中文命名，看名字就知道是哪個部位',
  free: null,
};

/** 共通規則一條一條（空的不列） */
export function ruleLines(r: Rules, app: AppId): string[] {
  const up = upOf(r, app);
  return [
    `單位：${UNIT_TEXT[r.unit]}。`,
    up
      ? `座標：${AXES[up]}。`
      : '座標：先告訴我你用的是哪一軸朝上、正面朝哪裡，之後都照同一個方向。',
    ORIGIN_TEXT[r.origin] && `原點：${ORIGIN_TEXT[r.origin]}。`,
    '縮放與旋轉：做完套用，縮放要是 1、旋轉要是 0。',
    NAMING_TEXT[r.naming] && `命名：${NAMING_TEXT[r.naming]}。`,
    r.parts && '零件：會動的、材質不同的分開做，用父子階層組起來。',
    r.only && '範圍：只做我寫的，沒提到的裝飾、燈光、背景不要自己加；不確定就先問。',
    r.pause && '進度：每做完一步先停下來，給我看截圖，我說可以再繼續。',
    r.report && '回報：做完列出整體的長寬高、三角形數量，以及有沒有破洞或反過來的面。',
    ...r.extra
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean),
  ].filter((x): x is string => !!x);
}
const bullets = (list: readonly string[]) => list.map((x) => `- ${x}`).join('\n');
const appLine = (app: AppId): string | null =>
  app === 'any'
    ? null
    : app === 'three'
      ? '用 three.js 寫，附上可以直接執行的程式。'
      : `在 ${APP_NAME[app]} 裡做。`;
export const appCommand = (t: Term, app: AppId): string | null =>
  app === 'any' ? null : t.apps[APP_AT[app]];

/** 一個用語的指令 */
export function termPrompt(
  t: Term,
  d: Pick<ModelDoc, 'app' | 'withRules' | 'withTrap' | 'values' | 'subjects' | 'rules'>,
): string {
  const command = appCommand(t, d.app);
  const out = [
    `請用「${t.zh}（${t.en}）」處理下面的對象。${appLine(d.app) ?? ''}`,
    '',
    `對象：${d.subjects[t.id]?.trim() || t.on}`,
    `手法：${t.how}`,
    `數值：${fillNumbers(t.num, valuesOf(d, t))}`,
    `完成的樣子：${t.done}`,
  ];
  if (command) out.push(`${APP_NAME[d.app as Exclude<AppId, 'any'>]} 的對應功能：${command}`);
  if (d.withTrap) out.push(`要避開的錯：${t.trap}`);
  if (d.withRules) out.push('', '共通規則：', bullets(ruleLines(d.rules, d.app)));
  return out.join('\n');
}

/** 整份步驟的指令 */
export function planPrompt(
  d: Pick<ModelDoc, 'app' | 'goal' | 'steps' | 'rules' | 'withTrap'>,
): string {
  if (!d.steps.length) return '';
  const steps = d.steps.map((s: Step, i) => {
    const t = termOf(s.term);
    const row = [`${i + 1}. ${t ? `${t.zh}（${t.en}）` : s.term}`];
    const add = (name: string, v: string | null | undefined) => {
      if (v?.trim()) row.push(`   - ${name}：${v.trim().replace(/\n+/g, ' ')}`);
    };
    add('對象', s.on);
    add('手法', s.how);
    add('數值', s.num);
    add('完成的樣子', s.done);
    if (t) add('對應功能', appCommand(t, d.app));
    if (t && d.withTrap) add('要避開的錯', t.trap);
    return row.join('\n');
  });
  return [
    `目標：${d.goal.trim() || '照下面的步驟做出模型。'}`,
    appLine(d.app),
    '',
    '共通規則：',
    bullets(ruleLines(d.rules, d.app)),
    '',
    '請照順序做：',
    steps.join('\n\n'),
  ]
    .filter((x) => x !== null)
    .join('\n');
}

/* ---------- 自己寫的指令：四個部分有沒有寫到 ---------- */

export const PARTS = ['on', 'how', 'num', 'done'] as const;
export type Part = (typeof PARTS)[number];
export type Grade = Record<Part, boolean>;

const CJK = /[\u4e00-\u9fff]/;
/** 太常見、看不出在講什麼的兩個字 */
const COMMON = new Set(
  '一個 這個 那個 上面 下面 左右 前後 中間 裡面 外面 所有 全部 其他 不要 可以 沒有 公分 公尺 公釐 三角 角形 模型 物件 東西'.split(
    ' ',
  ),
);
const pairs = (text: string): Set<string> => {
  const out = new Set<string>();
  for (let i = 0; i + 1 < text.length; i++) {
    const p = text.slice(i, i + 2);
    if (CJK.test(p[0]) && CJK.test(p[1]) && !COMMON.has(p)) out.add(p);
  }
  return out;
};
const shared = (a: string, b: string): number => {
  const x = pairs(a);
  let n = 0;
  for (const p of pairs(b)) if (x.has(p)) n++;
  return n;
};
const DONE_WORDS =
  /完成|做完|結果|最後|看起來|看得|看不|變成|維持|保持|仍然|還是|不會|沒有|不能有|應該|要是|必須|確認|檢查|一樣|對齊|平順|乾淨/;
/** 數字後面接單位、次數或比例；「一個」「兩邊」這種不算 */
const NUMBER =
  /[0-9０-９]|[一二兩三四五六七八九十百千半]+\s*(公分|公尺|公釐|段|度|倍|次|圈|層|階|級|像素|％|%|成|分之)/;

/** 名字的各種叫法（小寫） */
export const namesOf = (t: Term): string[] =>
  [
    ...t.zh.split(/[、與和]/),
    t.zh,
    ...t.en.split(/[/,()]/),
    t.en,
    ...t.alias,
    ...t.apps.flatMap((a) => a.match(/[A-Z][A-Za-z]+(?: [A-Z][A-Za-z]+)*/g) ?? []),
  ]
    .map((x) => x.trim().toLowerCase())
    .filter(
      (x) =>
        x.length > 1 &&
        ![
          'mesh',
          'edit mesh',
          'edge',
          'add',
          'object',
          'face',
          'modifier',
          'blender',
          'maya',
        ].includes(x),
    );

export function gradeAsk(t: Term, text: string): Grade {
  const low = text.toLowerCase();
  /* 把用語的名字拿掉再看對象，免得「倒角」被當成對象 */
  const rest = namesOf(t).reduce((s, n) => s.split(n).join(' '), low);
  return {
    on: shared(t.on, rest) > 0,
    how: namesOf(t).some((n) => low.includes(n)),
    num: NUMBER.test(text),
    done: DONE_WORDS.test(text) || shared(t.done, rest) > 1,
  };
}
export const passed = (g: Grade): boolean => PARTS.filter((p) => g[p]).length >= 3 && g.how;
