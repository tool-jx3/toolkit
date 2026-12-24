/** 找示範、組指令、出題（不碰畫面；測試與 e2e 也用） */
import { CHAPTERS } from './demos';
import type { Demo, Vals } from './types';

export const DEMOS: readonly Demo[] = CHAPTERS.flatMap((c) => c.demos);
const BY_ID = new Map(DEMOS.map((d) => [d.id, d]));
export const demoOf = (id: string): Demo => BY_ID.get(id) ?? DEMOS[0]!;
export const chapterOf = (id: string) =>
  CHAPTERS.find((c) => c.demos.some((d) => d.id === id)) ?? CHAPTERS[0]!;
export const defaults = (d: Demo): Vals =>
  Object.fromEntries(Object.entries(d.params).map(([k, p]) => [k, p.v]));
/** 前一個、後一個（頭尾相接） */
export const beside = (id: string, by: 1 | -1): Demo =>
  DEMOS[(DEMOS.findIndex((d) => d.id === id) + by + DEMOS.length) % DEMOS.length]!;

/* ---------- 找 ---------- */
const tidy = (s: string) => s.toLowerCase().replace(/[\s，。、！？「」]/g, '');
const pairs = (s: string) => {
  const t = tidy(s);
  return new Set(Array.from({ length: Math.max(0, t.length - 1) }, (_, i) => t.slice(i, i + 2)));
};
export interface Sign {
  text: string;
  demo: Demo;
}
export const SIGNS: readonly Sign[] = DEMOS.flatMap((demo) =>
  demo.signs.map((text) => ({ text, demo })),
);
/** 依輸入的感覺排：整句找得到的在前面，不然看有幾個連著的字一樣 */
export function findSigns(query: string): Sign[] {
  const words = query.split(/\s+/).map(tidy).filter(Boolean);
  if (!words.length) return [...SIGNS];
  const want = pairs(query);
  const found = SIGNS.map((s, i) => {
    const near = tidy(s.text);
    const all = tidy(`${s.text}${s.demo.name}${s.demo.tag}`);
    let score = 0;
    for (const w of words) score += near.includes(w) ? 40 : all.includes(w) ? 20 : 0;
    for (const p of want) score += near.includes(p) ? 3 : all.includes(p) ? 1 : 0;
    return { s, i, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i);
  /* 只有「起來」這種字一樣的不算像 */
  const least = (found[0]?.score ?? 0) * 0.5;
  return found.filter((x) => x.score >= least).map((x) => x.s);
}
/** 主題的搜尋：每個詞都要在名字、說明或毛病裡 */
export function findDemos(query: string): Demo[] {
  const words = query.split(/\s+/).map(tidy).filter(Boolean);
  return DEMOS.filter((d) => {
    const looks = d.presets?.map((p) => p.name + p.about) ?? [];
    const all = tidy([d.name, d.tag, ...d.signs, ...looks, chapterOf(d.id).name].join(' '));
    return words.every((w) => all.includes(w));
  });
}

/* ---------- 給 AI 的指令 ---------- */
export const ENGINES = ['any', 'unity', 'godot', 'unreal', 'web', 'rmmz'] as const;
export type Engine = (typeof ENGINES)[number];
export const ENGINE_LABEL: Record<Engine, string> = {
  any: '不指定',
  unity: 'Unity',
  godot: 'Godot 4',
  unreal: 'Unreal Engine 5',
  web: '網頁',
  rmmz: 'RPG Maker MZ',
};
const ENGINE_TIP: Record<Engine, string> = {
  any: '先看我的專案用什麼引擎和語言，照它的習慣寫。',
  unity: '用 C#。單位是公尺，把下面的 100 px 當成 1 公尺換算。',
  godot: '用 GDScript。2D 的單位就是 px，可以直接用下面的數字；3D 把 100 px 當成 1 公尺。',
  unreal: '用 C++ 或藍圖，跟著專案現在的做法。單位是公分，把下面的 1 px 當成 1 公分。',
  web: '用 TypeScript 或 JavaScript，跟著專案用的畫面函式庫（canvas、Phaser、PixiJS…）。單位就是 px。',
  rmmz: '寫成 JavaScript 外掛，不要改核心檔案；數字做成外掛參數。一格是 48 px。',
};
export function promptFor(d: Demo, v: Vals, engine: Engine): string {
  return [
    `我在做遊戲${engine === 'any' ? '' : `（${ENGINE_LABEL[engine]}）`}，想做好「${d.name}」：${d.tag}。`,
    ENGINE_TIP[engine],
    '',
    '【要做的事】',
    d.ask(v),
    '',
    '【參考的寫法（虛擬碼）】',
    d.code(v),
    '',
    '【容易做錯的地方】',
    ...d.trap.map((t) => `- ${t}`),
    '',
    '【做好之後這樣檢查】',
    d.check,
    '',
    '先讀我現在的程式再動手，只改和這件事有關的部分。會需要調的數字集中放在同一個地方，並告訴我每個數字變大會怎樣。',
  ].join('\n');
}

/* ---------- 小測驗 ---------- */
export type Question =
  /** 兩格順序可能對調，選用了技巧的那一格 */
  | { kind: 'look'; demo: Demo; flip: boolean }
  /** 這個毛病先試哪一招 */
  | { kind: 'sign'; demo: Demo; sign: string; picks: readonly Demo[] };
/** 種子（日期或亂數）決定題目：一半看畫面、一半選解法 */
export function makeQuiz(seed: number, count = 5): Question[] {
  let s = (Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ (seed >>> 13)) >>> 0;
  const rnd = (n: number) => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
  const shuffle = <T>(list: readonly T[]): T[] => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = rnd(i + 1);
      [out[i], out[j]] = [out[j]!, out[i]!];
    }
    return out;
  };
  const pool = shuffle(DEMOS.filter((d) => d.lanes.length === 2));
  return pool.slice(0, count).map((demo, i) => {
    if (i % 2 === 0) return { kind: 'look', demo, flip: rnd(2) === 1 };
    /* 同一章的常常也說得通，錯的選項從別章拿 */
    const others = shuffle(pool.filter((d) => chapterOf(d.id) !== chapterOf(demo.id)));
    return {
      kind: 'sign',
      demo,
      sign: demo.signs[rnd(demo.signs.length)]!,
      picks: shuffle([demo, ...others.slice(0, 3)]),
    };
  });
}
export const dayseed = (d: Date): number =>
  d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
