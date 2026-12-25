/**
 * 合併的工具（registry 的 `parts`）：現在看的是哪一個部分，以及在部分之間交專案檔（2026-12-25）。
 * 哪一個部分寫在網址的 `#<部分的 id>`；畫面在 `@/ui/ToolParts`。
 */
import { getTool, type ToolEntry } from '@/registry';

const key = (toolId: string) => `trpg-toolkit:layout:${toolId}:part`;

function remembered(toolId: string): string | null {
  try {
    return localStorage.getItem(key(toolId));
  } catch {
    return null;
  }
}

export function rememberPart(toolId: string, part: string): void {
  try {
    localStorage.setItem(key(toolId), part);
  } catch {
    /* 記不住就算了 */
  }
}

/** 要打開哪一個部分：網址寫的 → 上次看的 → 第一個 */
export function partFromUrl(tool: Pick<ToolEntry, 'id' | 'parts'>, hash: string): string {
  const ids = (tool.parts ?? []).map((p) => p.id);
  const asked = hash.replace(/^#/, '').split('&', 1)[0] ?? '';
  if (ids.includes(asked)) return asked;
  const last = remembered(tool.id);
  return last && ids.includes(last) ? last : (ids[0] ?? tool.id);
}

/** 切換到另一個部分 */
export function openPart(part: string): void {
  location.hash = part;
}

/* ---------- 專案檔 ---------- */

let waiting: { part: string; file: File } | null = null;

/**
 * 在這個部分打開了另一個部分的專案檔：切過去，由那邊的 ProjectMenu 打開。
 * 不是同一個工具的部分時不處理，傳回 false。
 */
export function passProject(from: string, to: string, file: File): boolean {
  const tool = getTool(from);
  if (from === to || !tool?.parts?.some((p) => p.id === to)) return false;
  waiting = { part: to, file };
  openPart(to);
  return true;
}

/** 交給這個部分的專案檔（拿一次就沒了） */
export function takeProject(part: string): File | null {
  if (waiting?.part !== part) return null;
  const { file } = waiting;
  waiting = null;
  return file;
}

/* ---------- 兩邊都有的東西跟著走 ---------- */

/** 一個部分裡，和別的部分共通的東西：讀出來、寫進去（沒有的欄位不給） */
export interface PartLink<S extends object> {
  read: () => Partial<S>;
  /** 只給在另一邊改過的欄位；要自己夾在這邊的範圍裡 */
  write: (changed: Partial<S>) => void | Promise<void>;
}

export interface PartLinks {
  /** 打開一個部分時呼叫：記下現在的樣子 */
  enter: (part: string) => Promise<void>;
  /** 切換之前呼叫：把在 `from` 改過的帶到 `to` */
  carry: (from: string, to: string) => Promise<void>;
}

/**
 * 切換部分時，把**這一次開頁之後改過**的共通設定帶過去（格子大小、技能值、角色的顏色…），
 * 有三個以上的部分時，中間經過別的部分也帶得到。
 * 沒有改過的不帶，另一邊原本存的內容不會被範例蓋掉。寫進去是一般的修改，在那一邊可以復原。
 */
export function linkParts<S extends object>(
  links: Readonly<Record<string, () => Promise<PartLink<S>>>>,
): PartLinks {
  type Key = keyof S & string;
  let before: Partial<S> = {};
  /** 改過的共通設定，最後一次的值 */
  const latest = new Map<Key, unknown>();
  /** 每個部分已經拿到的值（夾過範圍的不必再寫一次） */
  const given = new Map<string, Map<Key, string>>();
  const givenTo = (part: string) => {
    const map = given.get(part) ?? new Map<Key, string>();
    given.set(part, map);
    return map;
  };
  const read = async (part: string): Promise<Partial<S>> =>
    structuredClone((await links[part]?.())?.read() ?? {});
  return {
    enter: async (part) => {
      before = await read(part);
    },
    carry: async (from, to) => {
      for (const [key, value] of Object.entries(await read(from)) as [Key, unknown][]) {
        const text = JSON.stringify(value);
        if (value === undefined || text === JSON.stringify(before[key])) continue;
        latest.set(key, value);
        givenTo(from).set(key, text);
      }
      const got = givenTo(to);
      const news = [...latest].filter(([key, value]) => got.get(key) !== JSON.stringify(value));
      if (news.length) {
        await (await links[to]?.())?.write(structuredClone(Object.fromEntries(news)) as Partial<S>);
        for (const [key, value] of news) got.set(key, JSON.stringify(value));
      }
      before = await read(to);
    },
  };
}
