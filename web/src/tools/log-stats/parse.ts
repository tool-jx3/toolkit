/**
 * 從日誌的文字讀出擲骰（BCDice 的寫法）：
 * `CC<=60 【偵查】 (1D100<=60) ボーナス・ペナルティダイス[0] ＞ 23 ＞ 23 ＞ レギュラー成功`
 */
import { type CcfoliaLog, mergeCcfoliaLogs, parseCcfoliaLog } from '@/ccfolia';
import type { Outcome, Person, Roll } from './model';

/** 結果的說法（日、中、英、韓）：由特別的到一般的，先中先算 */
const WORDS: [Outcome, RegExp][] = [
  ['fumble', /ファンブル|致命的失敗|大失敗|fumble|대실패/i],
  ['critical', /クリティカル|決定的成功|決定性的?成功|大成功|critical|대성공/i],
  ['extreme', /イクストリーム|極限|スペシャル|特殊|extreme|special|극단|스페셜/i],
  ['hard', /ハード成功|困難的?成功|hard success|어려운/i],
  ['failure', /失敗|failure|실패/i],
  ['success', /成功|success|성공/i],
];
export const outcomeOf = (t: string): Outcome | null =>
  WORDS.find(([, re]) => re.test(t))?.[0] ?? null;

/** 技能名稱：拿掉括號、前後的符號 */
export function skillName(t: string): string {
  const m = /[【［[《「]\s*([^】］\]》」]+?)\s*[】］\]》」]/.exec(t);
  return (m?.[1] ?? t)
    .normalize('NFKC')
    .replace(/^[\s:：・\-－/]+|[\s:：・/]+$/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, 40);
}
/** 指令後面的名稱：「CC<=60 【偵查】」→「偵查」 */
function commandName(t: string): string {
  const line = t.trim().split('\n').at(-1) ?? '';
  const m =
    /^\s*(?:[x×]\d+\s+)?\S*?(?:<=|>=|=|<|>|\d*[dDｄＤ]\d+|CC|CBR|RES)[^\s【［[《「]*\s*(.*)$/i.exec(
      line,
    );
  return skillName(m ? m[1]! : '');
}

/** 一則訊息裡的擲骰（`x3` 的連續擲骰會有好幾個） */
export function rollsIn(message: string, speaker: string): Roll[] {
  const out: Roll[] = [];
  const all = message.normalize('NFKC').replace(/＞/g, '>');
  /* NFKC 會把「＞」變成「>」：結果的分隔是前後有空白的 >，比較符號沒有 */
  const at = all.search(/\([^()]*\d*D\d+[^()]*\)[^\n]*\s>\s/i);
  if (at < 0) return out;
  const name = commandName(all.slice(0, at).replace(/#\d+\s*$/, ''));
  for (const chunk of all.slice(at).split(/\n?\s*#\d+\s+/)) {
    const m = /^\s*\(([^()]*\d*D\d+[^()]*)\)([\s\S]*)$/i.exec(chunk);
    if (!m) continue;
    const expr = m[1]!.replace(/\s+/g, '');
    const parts = m[2]!.split(/\s>\s/).map((v) => v.trim());
    if (parts.length < 2) continue;
    const numbers = parts.filter((v) => /^-?\d+$/.test(v));
    /* 「(1D100<=50) > 23 成功」這種黏在一起的也讀 */
    const loose = parts
      .slice(1)
      .map((v) => /^(-?\d+)\D/.exec(v)?.[1])
      .find(Boolean);
    const value = Number(numbers.at(-1) ?? loose ?? Number.NaN);
    if (!Number.isFinite(value)) continue;
    const one = /^1?D(\d+)(?:[+-]\d+)*(?:[<>=]+-?\d+)?$/i.exec(expr);
    const dice = expr.match(/\d*D\d+/gi) ?? [];
    const sides = one && dice.length === 1 ? Number(one[1]) : 0;
    const bracket = parts.map((v) => /^\d+\[(\d+)\]/.exec(v)?.[1]).find(Boolean);
    const plain = /^1?D\d+(?:[<>=]+-?\d+)?$/i.test(expr);
    const target = /[<>=]+(-?\d+)/.exec(expr)?.[1];
    const bonus =
      /ダイス\s*\[(-?\d)\]|骰[^[\]>]*\[(-?\d)\]|dice\s*\[(-?\d)\]|주사위[^[\]>]*\[(-?\d)\]/i.exec(
        parts[0]!,
      );
    const b = Number(bonus?.slice(1).find((v) => v !== undefined) ?? 0);
    let outcome = outcomeOf(parts.slice(1).join(' '));
    const natural = !sides ? null : bracket ? Number(bracket) : plain ? value : null;
    if (sides === 20 && natural === 20) outcome = 'critical';
    if (sides === 20 && natural === 1) outcome = 'fumble';
    out.push({
      speaker,
      skill: name,
      sides,
      target: target === undefined ? null : Number(target),
      value,
      natural,
      bonus: Math.max(-2, Math.min(2, b)),
      outcome,
    });
  }
  return out;
}

export interface ReadResult {
  title: string;
  rolls: Roll[];
  /** 名字 → 顏色（日誌有寫的） */
  colors: Record<string, string>;
}
/** 日誌檔（HTML）：新格式好幾個分頁會合併、重複的不算兩次；舊格式依序接起來 */
export function readLogs(htmls: readonly string[]): ReadResult {
  const logs = htmls.map(parseCcfoliaLog);
  const v2 = logs.filter((l) => l.format === 'v2');
  const old = logs.filter((l) => l.format === 'legacy');
  const merged = v2.length ? mergeCcfoliaLogs(v2) : null;
  const messages: CcfoliaLog['messages'] = [
    ...(merged?.messages ?? []),
    ...old.flatMap((l) => l.messages),
  ];
  const colors: Record<string, string> = Object.create(null);
  for (const l of [merged, ...old])
    for (const [k, c] of Object.entries(l?.speakerColors ?? {})) colors[k] ??= c;
  return {
    title: merged?.roomName ?? '',
    rolls: messages.flatMap((m) =>
      m.system
        ? []
        : rollsIn(
            m.roll ? `${m.text}\n${m.roll}`.replace(/\n(?=[^\n]*$)/, ' ') : m.text,
            m.speaker.trim(),
          ),
    ),
    colors,
  };
}
/** 貼上的文字：「[main] 名字 : 內容」「名字：內容」；沒寫名字的擲骰算上一個人的 */
export function readText(text: string): ReadResult {
  const rolls: Roll[] = [];
  let who = '';
  for (const raw of text.split(/\r?\n/)) {
    const t = raw.trim();
    if (!t) continue;
    /* 時間那一行（- 今天 21:30）不是名字 */
    if (/^[-–—]?\s*\S*\s*\d{1,2}[:：]\d\d$/.test(t)) continue;
    const m = /^(?:\[[^\]]*\]\s*)?([^:：<>()＞]{1,40}?)\s*[:：]\s*(.*)$/.exec(t);
    const body = m ? m[2]! : t;
    if (m) who = m[1]!.trim();
    const got = rollsIn(body, who);
    rolls.push(...got);
    /* 從畫面複製的：名字自己一行，後面才是內容 */
    if (!m && !got.length && t.length <= 30 && !/^[-–]|\d:\d\d|[<>=]/.test(t)) who = t;
  }
  return { title: '', rolls, colors: {} };
}

const FALLBACK = [
  '#257de0',
  '#f47230',
  '#00b894',
  '#f2a600',
  '#8a5cc2',
  '#d1477a',
  '#0f7f88',
  '#7a6a55',
];
export const looksLikeGm = (n: string): boolean =>
  /^(kp|gm|dm|st|主持人?|守秘人|旁白|キーパー)$/i.test(n.trim());
/** 讀到的人：依第一次擲骰的順序；設定過的名字、顏色留著 */
export function peopleOf(r: ReadResult, old: readonly Person[]): Person[] {
  const names = [...new Set(r.rolls.map((v) => v.speaker))];
  return names.map(
    (from, i): Person =>
      old.find((p) => p.from === from) ?? {
        from,
        name: from.slice(0, 24) || '（沒有名字）',
        show: !looksLikeGm(from),
        color: r.colors[from] ?? FALLBACK[i % FALLBACK.length]!,
      },
  );
}
