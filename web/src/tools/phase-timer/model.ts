import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';

export const TOOL_ID = 'phase-timer';
export const MAX_PHASES = 40;
export const COLORS = ['#3f7cac', '#b9772d', '#5b8f4e', '#9a4f6e', '#6a5da8', '#a34b3a'];
export interface Phase {
  id: string;
  name: string;
  /** 分鐘（可以有小數） */
  minutes: number;
  /** 玩家看到的說明 */
  note: string;
  /** 只有主持人看得到 */
  memo: string;
  color: string;
}
export interface TimerDoc {
  title: string;
  phases: Phase[];
  /** 時間到自動進下一段 */
  auto: boolean;
  sound: boolean;
  /** 剩幾秒時先提醒一聲（0＝不提醒） */
  warn: number;
  /** 玩家看得到接下來是什麼 */
  showNext: boolean;
  /** 時程表的開始時間 */
  begin: string;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newPhase = (n = 0): Phase => ({
  id: uid(),
  name: '',
  minutes: 10,
  note: '',
  memo: '',
  color: COLORS[n % COLORS.length]!,
});
const p = (
  id: string,
  name: string,
  minutes: number,
  note: string,
  memo: string,
  k: number,
): Phase => ({
  id,
  name,
  minutes,
  note,
  memo,
  color: COLORS[k]!,
});
export const initialDoc = (): TimerDoc => ({
  title: '雨夜莊園殺人事件',
  phases: [
    p(
      'p1',
      '閱讀劇本',
      15,
      '安靜讀自己的角色，不要給別人看。',
      '發信封，確認每個人都知道自己的目標。',
      0,
    ),
    p('p2', '自我介紹', 10, '輪流介紹自己，說說今晚為什麼來。', '', 1),
    p('p3', '第一次搜證', 20, '每個人可以翻兩張線索卡。', '沒人翻書房的話，提醒一下地毯。', 2),
    p('p4', '自由討論', 25, '可以兩個人到旁邊說悄悄話。', '剩 10 分鐘時放停電的音效。', 3),
    p('p5', '投票', 5, '同時指向你認為的兇手。', '', 5),
    p('p6', '真相', 10, '', '先唸兇手的自白，再唸各角色的結局。', 4),
  ],
  auto: false,
  sound: true,
  warn: 60,
  showNext: true,
  begin: '19:30',
});
export function normalize(raw: unknown): TimerDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  return {
    title: asText(d.title, f.title, 40),
    phases: Array.isArray(d.phases)
      ? asArray(d.phases)
          .slice(0, MAX_PHASES)
          .map((v, i): Phase => {
            const r = asRecord(v);
            let id = asText(r.id, '', 40) || uid();
            if (seen.has(id)) id = uid();
            seen.add(id);
            return {
              id,
              name: asText(r.name, '', 24),
              minutes: asNumber(r.minutes, 10, 0.1, 600),
              note: asText(r.note, '', 200),
              memo: asText(r.memo, '', 400),
              color: asHex(r.color, COLORS[i % COLORS.length]!),
            };
          })
      : f.phases,
    auto: asBool(d.auto, false),
    sound: asBool(d.sound, true),
    warn: asInt(d.warn, f.warn, 0, 600),
    showNext: asBool(d.showNext, true),
    begin: asText(d.begin, f.begin, 8),
  };
}
export const tool = createDocTool<TimerDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/* ---------- 正在跑的時間：不進復原，重新整理後接著跑 ---------- */
export interface Run {
  state: 'idle' | 'running' | 'paused' | 'done';
  /** 第幾段 */
  at: number;
  /** running：這個時刻（毫秒）會歸零 */
  end: number;
  /** 其他狀態：還剩幾毫秒 */
  left: number;
}
export const idle = (d: TimerDoc, at = 0): Run => {
  const i = Math.max(0, Math.min(at, d.phases.length - 1));
  return { state: 'idle', at: i, end: 0, left: (d.phases[i]?.minutes ?? 0) * 60000 };
};
export const leftOf = (r: Run, now: number): number =>
  r.state === 'running' ? r.end - now : r.left;
export const start = (r: Run, now: number): Run =>
  r.state === 'running' ? r : { ...r, state: 'running', end: now + Math.max(0, r.left), left: 0 };
export const pause = (r: Run, now: number): Run =>
  r.state === 'running' ? { ...r, state: 'paused', left: Math.max(0, r.end - now), end: 0 } : r;
/** 加減時間；時間到之後再加，就從 0 開始算 */
export function addTime(r: Run, ms: number, now: number): Run {
  if (r.state === 'running')
    return { ...r, end: Math.max(now, r.end) + (ms < 0 ? Math.max(ms, -(r.end - now)) : ms) };
  const left = Math.max(0, r.left + ms);
  return { ...r, state: r.state === 'done' && left ? 'paused' : r.state, left };
}
/** 跳到某一段；原本在跑就接著跑 */
export function jump(d: TimerDoc, r: Run, at: number, now: number): Run {
  const next = idle(d, at);
  return r.state === 'running' ? start(next, now) : next;
}
/** 時間往前走：到 0 時停住，或自動進下一段（離開很久時一次補完） */
export function advance(d: TimerDoc, r: Run, now: number): Run {
  let cur = r;
  while (cur.state === 'running' && cur.end <= now) {
    const last = cur.at >= d.phases.length - 1;
    if (!d.auto || last) return { state: 'done', at: cur.at, end: 0, left: 0 };
    cur = {
      state: 'running',
      at: cur.at + 1,
      end: cur.end + d.phases[cur.at + 1]!.minutes * 60000,
      left: 0,
    };
  }
  return cur;
}
export function readRun(raw: unknown, d: TimerDoc): Run {
  const r = asRecord(raw);
  const at = asInt(r.at, 0, 0, Math.max(0, d.phases.length - 1));
  const state = asOneOf(r.state, ['idle', 'running', 'paused', 'done'] as const, 'idle');
  if (state === 'idle') return idle(d, at);
  return { state, at, end: asNumber(r.end, 0, 0, 1e15), left: asNumber(r.left, 0, 0, 1e10) };
}
/** 1:05、12:00、1:02:03；無條件進位到秒 */
export function showLeft(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000 - 0.001));
  const two = (n: number) => String(n).padStart(2, '0');
  const [h, m] = [Math.floor(s / 3600), Math.floor(s / 60) % 60];
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}
export const parseBegin = (t: string): number | null => {
  const m = /^\s*(\d{1,2})[:：](\d{2})\s*$/.exec(t);
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null;
};
/** 每一段預定幾點開始、結束 */
export function schedule(d: TimerDoc): { from: string; to: string }[] {
  let at = parseBegin(d.begin) ?? 0;
  const f = (m: number) => {
    const v = Math.round(m);
    return `${String(Math.floor(v / 60) % 24).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
  };
  return d.phases.map((x) => {
    const from = at;
    at += x.minutes;
    return { from: f(from), to: f(at) };
  });
}
export const totalMinutes = (d: TimerDoc): number =>
  Math.round(d.phases.reduce((a, x) => a + x.minutes, 0) * 10) / 10;
/** 送給玩家視窗的內容：沒有備忘 */
export interface PlayerState {
  title: string;
  name: string;
  note: string;
  color: string;
  next: string;
  step: string;
  minutes: number;
  run: Run;
}
export function forPlayers(d: TimerDoc, run: Run): PlayerState {
  const x = d.phases[run.at];
  const next = d.showNext ? d.phases[run.at + 1]?.name.trim() : '';
  return {
    title: d.title.trim(),
    name: x?.name.trim() ?? '',
    note: x?.note.trim() ?? '',
    color: x?.color ?? COLORS[0]!,
    next: next ?? '',
    step: d.phases.length ? `${run.at + 1} / ${d.phases.length}` : '',
    minutes: x?.minutes ?? 0,
    run,
  };
}
