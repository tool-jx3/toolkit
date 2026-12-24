/**
 * BCDice（npm `bcdice`，日本線上跑團通用的擲骰程式，Ruby 轉成的 JS）的外層：載入一個系統、擲一次、連擲很多次、擲自己的表。
 * 放在 Worker 裡跑（dice.worker.ts）；單元測試直接用這一個檔案，系統檔從磁碟讀。
 *
 * 系統檔（每個系統一個 .js，只靠全域的 Opal）和文字檔用到才拿：由呼叫端給 `load`。
 */
import * as baseModule from 'bcdice/lib/base';
import * as loaderModule from 'bcdice/lib/loader/loader';
import * as tableModule from 'bcdice/lib/user_defined_dice_table';

/** 這些是 CommonJS：打包後與在 Node 裡，預設匯出包的層數不一樣 */
const unwrap = <T>(m: unknown): T => {
  let v = m as { default?: unknown };
  while (v && typeof v === 'object' && 'default' in v) v = v.default as { default?: unknown };
  return v as T;
};
interface RawRand {
  kind: string;
  sides: number;
  value: number;
}
interface RawResult {
  text: string;
  secret: boolean;
  success: boolean;
  failure: boolean;
  critical: boolean;
  fumble: boolean;
  detailedRands: RawRand[];
}
interface SystemClass {
  eval(command: string): RawResult | null;
  HELP_MESSAGE: string;
}
export interface SystemInfo {
  id: string;
  name: string;
  className: string;
  sortKey: string;
  locale: string;
}
interface LoaderLike {
  listAvailableGameSystems(): SystemInfo[];
  dynamicLoad(id: string): Promise<SystemClass>;
  dynamicImport(className: string): Promise<void>;
  dynamicImportI18n(base: string, locale: string): Promise<unknown>;
}
void unwrap(baseModule);
const Loader = unwrap<new () => LoaderLike>(loaderModule);
const Table =
  unwrap<new (text: string) => { roll(): RawResult | null; validate(): boolean }>(tableModule);

export interface Sources {
  /** 系統檔的原始碼 */
  system(className: string): Promise<string>;
  /** 文字檔（已經是物件） */
  text(base: string, locale: string): Promise<unknown>;
}
/** 一次擲骰的結果 */
export type Outcome = 'critical' | 'success' | 'failure' | 'fumble' | 'plain';
export interface Roll {
  text: string;
  outcome: Outcome;
  secret: boolean;
  dice: { sides: number; value: number; tens?: boolean }[];
}
export interface Trial {
  times: number;
  outcomes: Record<Outcome, number>;
  /** 最後的數字 → 出現幾次；沒有數字的指令是空的 */
  values: [number, number][];
}
const MAX_DICE = 60;
export function outcomeOf(
  r: Pick<RawResult, 'success' | 'failure' | 'critical' | 'fumble'>,
): Outcome {
  /* 有些系統骰出最大面就標 critical，但不是判定：要同時是成功（失敗）才算大成功（大失敗） */
  if (r.fumble && (r.failure || !r.success)) return r.failure ? 'fumble' : 'plain';
  if (r.critical && r.success) return 'critical';
  return r.success ? 'success' : r.failure ? 'failure' : 'plain';
}
const toRoll = (r: RawResult): Roll => ({
  text: r.text,
  outcome: outcomeOf(r),
  secret: r.secret,
  dice: r.detailedRands.slice(0, MAX_DICE).map((d) => ({
    sides: d.sides,
    value: d.value,
    ...(d.kind === 'tens_d10' ? { tens: true } : {}),
  })),
});
/** 結果裡最後一個「只有數字」的部分：(2D6+3>=9) ＞ 7[3,4]+3 ＞ 10 ＞ 成功 → 10 */
export function lastNumber(text: string): number | null {
  const parts = text.split('＞').map((x) => x.trim());
  for (let i = parts.length - 1; i > 0; i--) {
    const m = /^(?:成功数|成功數|成功数:|達成値)?\s*:?\s*(-?\d+)(?:\s*(?:成功|失敗))?$/.exec(
      parts[i]!,
    );
    if (m) return Number(m[1]);
  }
  return null;
}
/** 說明文字裡像指令的字（還沒確認能不能用） */
export function commandsIn(help: string): string[] {
  const found = new Set<string>();
  const t = help.replace(/[（）]/g, (c) => (c === '（' ? '(' : ')')).replace(/，/g, ', ');
  for (const m of t.matchAll(
    /(?<![A-Za-z0-9_])(?:choice\[[^\]\n]{1,40}\]|[0-9]{0,2}[A-Z][A-Z0-9]{0,9}(?:[-+@#$<>=*/0-9]|\([-+0-9,x]{1,12}\)|\[[-+0-9,]{1,12}\]|[A-Z])*)(?![a-z_])/g,
  )) {
    const c = m[0].replace(/[-+@#$<>=*/]+$/, '');
    if (c.length > 1 && c.length <= 24) found.add(c);
    if (found.size >= 160) break;
  }
  return [...found];
}

export function createEngine(src: Sources) {
  const loaded = new Map<string, Promise<SystemClass>>();
  const ran = new Set<string>();
  const loader = new Loader();
  loader.dynamicImport = async (className) => {
    if (ran.has(className)) return;
    const code = await src.system(className);
    ran.add(className);
    /* 系統檔第一行的 require('./../opal')：核心已經載好了，不用做事 */
    new Function('require', code)(() => undefined);
  };
  loader.dynamicImportI18n = (base, locale) => src.text(base, locale);
  const open = (id: string): Promise<SystemClass> => {
    const old = loaded.get(id);
    if (old) return old;
    const p = loader.dynamicLoad(id);
    loaded.set(id, p);
    p.catch(() => loaded.delete(id));
    return p;
  };
  const run = (g: SystemClass, command: string): RawResult | null => {
    try {
      return g.eval(command);
    } catch {
      /* 有些系統遇到奇怪的指令會丟錯：當作看不懂 */
      return null;
    }
  };
  return {
    list: (): SystemInfo[] => loader.listAvailableGameSystems(),
    /** 載入一個系統：說明、從說明裡找到而且真的能擲的指令 */
    async open(id: string): Promise<{ help: string; commands: string[] }> {
      const g = await open(id);
      const help = String(g.HELP_MESSAGE ?? '').trim();
      return {
        help,
        commands: commandsIn(help)
          .filter((c) => run(g, c) !== null)
          .slice(0, 60),
      };
    },
    async roll(id: string, command: string): Promise<Roll | null> {
      const r = run(await open(id), command);
      return r && toRoll(r);
    },
    async trial(id: string, command: string, times: number): Promise<Trial | null> {
      const g = await open(id);
      const outcomes = { critical: 0, success: 0, failure: 0, fumble: 0, plain: 0 };
      const values = new Map<number, number>();
      for (let i = 0; i < times; i++) {
        const r = run(g, command);
        if (!r) return null;
        outcomes[outcomeOf(r)]++;
        const v = lastNumber(r.text);
        if (v !== null) values.set(v, (values.get(v) ?? 0) + 1);
      }
      return { times, outcomes, values: [...values].sort((a, b) => a[0] - b[0]) };
    },
    /** 自己的表；格式不對時 null */
    async table(text: string): Promise<Roll | null> {
      const t = new Table(text);
      if (!t.validate()) return null;
      const r = t.roll();
      return r && toRoll(r);
    },
  };
}
export type DiceEngine = ReturnType<typeof createEngine>;
