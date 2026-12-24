/** 編譯、自動試玩（在 Worker 裡跑；測試直接呼叫） */
import { Compiler, CompilerOptions, type Story } from 'inkjs/full';
import { type Problem, translate } from './problems';
import { scan } from './scan';

export interface Compiled {
  /** 編譯好的 ink JSON；有錯時 null */
  json: string | null;
  problems: Problem[];
}
export interface TestEnd {
  name: string;
  count: number;
  /** 最少選幾次 */
  steps: number;
  /** 那一次選了哪些（照這條路走） */
  picks: number[];
  seed: number;
}
export interface TestReport {
  runs: number;
  ends: TestEnd[];
  /** 玩到一半出錯、沒路、停不下來 */
  bad: (TestEnd & { line: number })[];
  /** 沒走到過的節 */
  never: string[];
  /** 選了太多次還沒結束的次數 */
  long: number;
  /** 平均選幾次 */
  steps: number;
}
export function compile(source: string): Compiled & { story: Story | null } {
  const problems: Problem[] = [];
  const seen = new Set<string>();
  const add = (message: string) => {
    if (/^TODO/i.test(message)) return;
    const p = translate(message);
    const key = `${p.line}|${p.text}`;
    if (!seen.has(key)) problems.push(p);
    seen.add(key);
  };
  try {
    const c = new Compiler(source, new CompilerOptions(null, [], true, add, null));
    const story = c.Compile() as Story | null;
    if (!story || problems.some((p) => p.serious)) return { json: null, problems, story: null };
    return { json: String(story.ToJson()), problems, story };
  } catch (e) {
    if (!problems.some((p) => p.serious)) add(`ERROR: ${e instanceof Error ? e.message : e}`);
    return { json: null, problems, story: null };
  }
}
/** 往下走到選項；回傳最後一句與結局的名字 */
export function runOn(
  story: Story,
  each?: (text: string, tags: string[]) => void,
): { last: string; ending: string } {
  let last = '';
  let ending = '';
  const stop = Date.now() + 2500;
  for (let i = 0; story.canContinue; i++) {
    do {
      story.ContinueAsync(100);
      if (Date.now() > stop || i > 5000) throw new Error('infinite');
    } while (!story.asyncContinueComplete);
    const text = (story.currentText ?? '').trim();
    const tags = story.currentTags ?? [];
    each?.(text, tags);
    if (text) last = text;
    for (const t of tags) {
      const m = /^\s*(?:結局|ending)\s*[:：]\s*(.+)$/i.exec(t);
      if (m) ending = m[1]!.trim();
    }
  }
  return { last, ending };
}
export function autoplay(
  source: string,
  runs = 200,
  limit = 300,
  budget = 12_000,
): TestReport | null {
  const { story } = compile(source);
  if (!story) return null;
  const nodes = scan(source).filter((n) => n.id && !n.isFunction);
  const met = new Set<string>();
  const ends = new Map<string, TestEnd>();
  const bad = new Map<string, TestReport['bad'][number]>();
  /** 每個選項選過幾次：先選少選的，才會走遍 */
  const used = new Map<string, number>();
  let long = 0;
  let total = 0;
  let done = 0;
  const until = Date.now() + budget;
  let rnd = 12345;
  const random = () => {
    rnd = (Math.imul(rnd, 1103515245) + 12345) & 0x7fffffff;
    return rnd / 0x7fffffff;
  };
  for (let r = 0; r < runs && Date.now() < until; r++) {
    const seed = r + 1;
    const errors: string[] = [];
    story.onError = (m) => errors.push(m);
    story.ResetState();
    story.state.storySeed = seed;
    story.state.previousRandom = 0;
    const picks: number[] = [];
    let last = '';
    let ending = '';
    let problem = '';
    for (;;) {
      try {
        const got = runOn(story);
        last = got.last || last;
        ending = got.ending || ending;
      } catch (e) {
        problem = e instanceof Error ? e.message : String(e);
      }
      problem ||= errors.find((m) => !/^(RUNTIME )?WARNING/i.test(m)) ?? '';
      if (problem) break;
      const list = story.currentChoices;
      if (!list.length) break;
      if (picks.length >= limit) {
        long++;
        break;
      }
      let best = 0;
      let low = Number.POSITIVE_INFINITY;
      list.forEach((c, i) => {
        const key = `${c.sourcePath}`;
        const v = (used.get(key) ?? 0) + random() * (r % 3 === 0 ? 50 : 2);
        if (v < low) {
          low = v;
          best = i;
        }
      });
      const key = `${list[best]!.sourcePath}`;
      used.set(key, (used.get(key) ?? 0) + 1);
      picks.push(best);
      story.ChooseChoiceIndex(best);
    }
    done++;
    total += picks.length;
    for (const n of nodes)
      if (!met.has(n.id)) {
        try {
          if ((story.state.VisitCountAtPathString(n.id) ?? 0) > 0) met.add(n.id);
        } catch {
          /* 這一節沒有自己的內容 */
          met.add(n.id);
        }
      }
    const note = (map: Map<string, TestEnd>, name: string, more: object = {}) => {
      const old = map.get(name);
      if (!old) map.set(name, { name, count: 1, steps: picks.length, picks, seed, ...more });
      else {
        old.count++;
        if (picks.length < old.steps) Object.assign(old, { steps: picks.length, picks, seed });
      }
    };
    if (problem) {
      const p = translate(problem);
      note(bad, p.line ? `第 ${p.line} 行：${p.text}` : p.text, { line: p.line });
      /* 停不下來的時候內部狀態壞掉，不再繼續 */
      if (problem === 'infinite') break;
    } else if (picks.length < limit || !story.currentChoices.length)
      note(ends, ending || `${last.slice(0, 24)}${last.length > 24 ? '…' : ''}`);
  }
  return {
    runs: done,
    ends: [...ends.values()].sort((a, b) => b.count - a.count),
    bad: [...bad.values()].sort((a, b) => b.count - a.count) as TestReport['bad'],
    never: nodes.filter((n) => !met.has(n.id)).map((n) => n.id),
    long,
    steps: done ? Math.round(total / done) : 0,
  };
}
