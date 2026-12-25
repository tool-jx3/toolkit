/**
 * 「帶入一團」（2026-12-25）：跑團紀錄簿與團期行事曆裡的團，整理成同一種樣子給別的工具用。
 * 只讀，不改兩邊的資料；同一個劇本、日期重疊的算同一團，合在一起（行事曆有時刻與玩家，紀錄簿有時數與感想）。
 */
import { isIsoDate, normalizeRowDates } from './dates';
import { type SessionRow, splitPeople, statusLabel, systemLabel } from './model';

export interface Session {
  id: string;
  title: string;
  /** 繁中的系統名稱 */
  system: string;
  gm: string;
  players: { pl: string; pc: string }[];
  /** `YYYY-MM-DD`，排序、不重複 */
  dates: string[];
  /** `HH:MM` 或空字串 */
  startTime: string;
  endTime: string;
  /** 小時數，沒記是空字串 */
  hours: string;
  /** 語音、文字這些 */
  format: string;
  status: string;
  memo: string;
  from: ('session-log' | 'session-calendar')[];
}

const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const list = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : [];
/** 工具自動存檔的內容（壞掉、沒有的時候是空的） */
function saved(tool: string): Record<string, unknown> {
  try {
    const raw = JSON.parse(localStorage.getItem(`trpg-toolkit:${tool}`) ?? 'null');
    const data = raw?.state?.data;
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

export function fromLog(rows: unknown): Session[] {
  return list(rows)
    .filter((r) => r.sample !== true && text(r.scenario))
    .map((r) => {
      const row = r as SessionRow;
      const mine = text(row.pc);
      return {
        id: `log:${text(row.id)}`,
        title: text(row.scenario),
        system: systemLabel(text(row.system)),
        gm: text(row.gm),
        /* 紀錄簿只記自己的角色，不知道是哪一位玩家的 */
        players: splitPeople(row.players).map((pl, _i, all) => ({
          pl,
          pc: all.length === 1 ? mine : '',
        })),
        dates: normalizeRowDates(r).dates,
        startTime: '',
        endTime: '',
        hours: text(row.time),
        format: '',
        status: statusLabel(text(row.status)),
        memo: text(row.note),
        from: ['session-log'],
      };
    });
}
const MAX_DAYS = 60;
function daysOf(start: string, end: string): string[] {
  if (!isIsoDate(start)) return [];
  const out = [start];
  const at = new Date(`${start}T00:00:00Z`);
  while (isIsoDate(end) && out[out.length - 1]! < end && out.length < MAX_DAYS) {
    at.setUTCDate(at.getUTCDate() + 1);
    out.push(at.toISOString().slice(0, 10));
  }
  return out;
}
const CAL_STATUS: Record<string, string> = {
  tentative: '還沒確定',
  scheduled: '預定',
  completed: '完結',
};
export function fromCalendar(entries: unknown): Session[] {
  return list(entries)
    .filter((e) => e.kind !== 'plan' && text(e.title))
    .map((e) => ({
      id: `cal:${text(e.id)}`,
      title: text(e.title),
      system: systemLabel(text(e.system)),
      gm: text(e.gm),
      players: list(e.players)
        .map((p) => ({ pl: text(p.pl), pc: text(p.pc) }))
        .filter((p) => p.pl || p.pc),
      dates: daysOf(text(e.start), text(e.end)),
      startTime: text(e.startTime),
      endTime: text(e.endTime),
      hours: '',
      format: text(e.format),
      status: CAL_STATUS[text(e.status)] ?? '',
      memo: text(e.memo),
      from: ['session-calendar'],
    }));
}
/** 同一團只留一筆：前面的優先，缺的用後面的補 */
export function mergeSessions(all: readonly Session[]): Session[] {
  const out: Session[] = [];
  for (const s of all) {
    const same = out.find(
      (o) =>
        o.title === s.title &&
        !o.from.includes(s.from[0]!) &&
        o.dates.some((d) => s.dates.includes(d)),
    );
    if (!same) {
      out.push({ ...s });
      continue;
    }
    for (const k of ['system', 'gm', 'startTime', 'endTime', 'hours', 'format', 'memo'] as const)
      same[k] ||= s[k];
    if (!same.players.length) same.players = s.players;
    same.dates = [...new Set([...same.dates, ...s.dates])].sort();
    same.from = [...same.from, ...s.from];
  }
  return out;
}
/** 還沒跑的在前面（近的先），跑過的在後面（新的先），沒有日期的最後 */
export function sortSessions(all: readonly Session[], today: string): Session[] {
  const last = (s: Session) => s.dates[s.dates.length - 1] ?? '';
  const next = (s: Session) => s.dates.find((d) => d >= today) ?? '';
  const rank = (s: Session) => (next(s) ? 0 : last(s) ? 1 : 2);
  return [...all].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      (rank(a) === 0 ? next(a).localeCompare(next(b)) : last(b).localeCompare(last(a))),
  );
}
const localDay = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const readSessions = (now: Date = new Date()): Session[] =>
  sortSessions(
    mergeSessions([
      ...fromCalendar(saved('session-calendar').entries),
      ...fromLog(saved('session-log').rows),
    ]),
    localDay(now),
  );

/** 「1/10（六）」；不是今年的帶年份 */
export function dayText(iso: string, year = new Date().getFullYear()): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const week = '日一二三四五六'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${y === year ? '' : `${y}/`}${m}/${d}（${week}）`;
}
/** 「1/10（六）19:00～23:00」；好幾天只寫頭尾 */
export function whenText(
  s: Pick<Session, 'dates' | 'startTime' | 'endTime'>,
  year?: number,
): string {
  if (!s.dates.length) return '';
  const [a, b] = [s.dates[0]!, s.dates[s.dates.length - 1]!];
  const time = s.startTime ? `${s.startTime}${s.endTime ? `～${s.endTime}` : ''}` : '';
  return `${dayText(a, year)}${a === b ? '' : `～${dayText(b, year)}`}${a === b || !time ? '' : ' '}${time}`;
}
/** 大約幾小時：記了就用記的，不然從開始與結束的時刻算；算不出來是 0 */
export function hoursOf(s: Pick<Session, 'hours' | 'startTime' | 'endTime'>): number {
  const n = Number.parseFloat(s.hours);
  if (n > 0) return n;
  const m = (t: string) => {
    const [h, min] = t.split(':').map(Number);
    return h! * 60 + min!;
  };
  if (!s.startTime || !s.endTime) return 0;
  const long = (m(s.endTime) - m(s.startTime) + 1440) % 1440;
  return Math.round((long / 60) * 2) / 2;
}
