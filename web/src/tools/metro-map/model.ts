/** 路線圖的資料：車站（格子座標）、路線（依序的站）、外觀 */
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

export const STATION_STATES = ['open', 'closed', 'phantom'] as const;
export type State = (typeof STATION_STATES)[number];
export const ANCHORS = ['auto', 'e', 'w', 'n', 's', 'ne', 'se', 'nw', 'sw'] as const;
export type Anchor = (typeof ANCHORS)[number];
export const BENDS = ['diag', 'straight', 'middle', 'direct'] as const;
/** 兩站之間怎麼轉彎（以 id 較小的那站為起點）：先斜再直、先直再斜、斜的在中間、直接拉直線 */
export type Bend = (typeof BENDS)[number];

export interface Station {
  id: string;
  name: string;
  /** 小字（外文名、舊名） */
  sub: string;
  x: number;
  y: number;
  state: State;
  anchor: Anchor;
  /** 只出現在主持人版 */
  note: string;
}
export interface Line {
  id: string;
  name: string;
  /** 站號的字母（R → R01）；空的就不編號 */
  code: string;
  color: string;
  state: State;
  /** 首尾相連 */
  loop: boolean;
  /** 支線：不列在圖例、不編號 */
  branch: boolean;
  stops: string[];
  /** 只經過、不停的站 */
  skips: string[];
}
export interface MetroDoc {
  title: string;
  subtitle: string;
  cols: number;
  rows: number;
  stations: Station[];
  lines: Line[];
  bends: Record<string, Bend>;
  paper: string;
  ink: string;
  lineWidth: number;
  labelSize: number;
  marker: 'ring' | 'dot';
  numbers: boolean;
  legend: boolean;
  /** 玩家版的「不存在的車站」 */
  phantom: 'hide' | 'smudge' | 'show';
  /** 停駛的字 */
  closedText: string;
  /** 車廂路線條與站名牌 */
  board: { line: string; station: string; reverse: boolean };
}

export const LIMITS = {
  cols: [12, 80],
  rows: [8, 60],
  lineWidth: [4, 20],
  labelSize: [10, 32],
} as const;
export const MAX_STATIONS = 160;
export const MAX_LINES = 20;
export const MAX_STOPS = 80;
export const CELL = 40;

export const LINE_COLORS = [
  '#d6332f',
  '#1f6fb8',
  '#1c8a4c',
  '#e08a14',
  '#7b4bb0',
  '#0f97a3',
  '#b3661f',
  '#d1558f',
  '#5c6b7a',
  '#8aa61c',
];

export const segKey = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`);

export function newId(prefix: 's' | 'l', list: readonly { id: string }[]): string {
  let n = 1;
  for (const { id } of list) n = Math.max(n, Number(id.slice(1)) + 1 || 1);
  return `${prefix}${n}`;
}

const st = (
  id: string,
  name: string,
  x: number,
  y: number,
  more: Partial<Station> = {},
): Station => ({
  id,
  name,
  sub: '',
  x,
  y,
  state: 'open',
  anchor: 'auto',
  note: '',
  ...more,
});
const ln = (
  id: string,
  name: string,
  code: string,
  color: string,
  stops: string,
  more: Partial<Line> = {},
): Line => ({
  id,
  name,
  code,
  color,
  state: 'open',
  loop: false,
  branch: false,
  stops: stops.split(' '),
  skips: [],
  ...more,
});

/** 範例：本站自己編的城市 */
export const initialDoc = (): MetroDoc => ({
  title: '霧港捷運路線圖',
  subtitle: '末班車 23:40',
  cols: 40,
  rows: 24,
  stations: [
    st('s1', '燈塔岬', 4, 20),
    st('s2', '舊漁港', 9, 20),
    st('s3', '海關前', 14, 18),
    st('s4', '市政廳', 17, 15),
    st('s5', '中央車站', 20, 12),
    st('s6', '電影街', 24, 8),
    st('s7', '大學', 29, 6),
    st('s8', '天文台', 33, 6),
    st('s9', '機場', 37, 9),
    st('s10', '北門', 5, 4),
    st('s11', '織布廠', 10, 4, {
      state: 'closed',
      note: '火災後停用。月台還在，隧道裡聽得到織布機。',
    }),
    st('s12', '圓環', 14, 8),
    st('s13', '醫院前', 26, 13),
    st('s14', '河堤', 31, 13),
    st('s15', '發電廠', 34, 16),
    st('s16', '東站', 34, 20),
    st('s17', '南公園', 24, 18),
    st('s18', '零號月台', 23, 15, {
      state: 'phantom',
      note: '只有末班車會停。下車的人，悠遊卡沒有出站紀錄。',
    }),
    st('s19', '水底', 18, 21, { state: 'phantom', note: '月台的時鐘永遠是 23:40。' }),
  ],
  lines: [
    ln('l1', '港灣線', 'R', '#d6332f', 's1 s2 s3 s4 s5 s6 s7 s8'),
    ln('l2', '工廠線', 'B', '#1f6fb8', 's10 s11 s12 s5 s13 s14 s15 s16'),
    ln('l3', '環狀線', 'G', '#1c8a4c', 's12 s6 s14 s17 s3', { loop: true }),
    ln('l4', '機場快線', 'A', '#e08a14', 's5 s6 s7 s8 s9', { skips: ['s6', 's7'] }),
    ln('l5', '末班線', '', '#7b4bb0', 's5 s18 s19 s1', { state: 'phantom' }),
  ],
  bends: {},
  paper: '#fbfaf5',
  ink: '#22252b',
  lineWidth: 10,
  labelSize: 18,
  marker: 'ring',
  numbers: true,
  legend: true,
  phantom: 'hide',
  closedText: '停用',
  board: { line: 'l1', station: 's5', reverse: false },
});

const id = (v: unknown, prefix: string): string =>
  typeof v === 'string' && new RegExp(`^${prefix}\\d{1,6}$`).test(v) ? v : '';

function normalize(raw: unknown): MetroDoc {
  const f = initialDoc();
  const r = asRecord(raw);
  const cols = asInt(r.cols, f.cols, LIMITS.cols[0], LIMITS.cols[1]);
  const rows = asInt(r.rows, f.rows, LIMITS.rows[0], LIMITS.rows[1]);
  if (!Array.isArray(r.stations) || !Array.isArray(r.lines)) return f;
  const known = new Set<string>();
  const stations: Station[] = [];
  for (const v of asArray(r.stations).slice(0, MAX_STATIONS)) {
    const o = asRecord(v);
    const sid = id(o.id, 's');
    if (!sid || known.has(sid)) continue;
    known.add(sid);
    stations.push({
      id: sid,
      name: asText(o.name, '', 30),
      sub: asText(o.sub, '', 40),
      x: asNumber(o.x, 0, 0, cols),
      y: asNumber(o.y, 0, 0, rows),
      state: asOneOf(o.state, STATION_STATES, 'open'),
      anchor: asOneOf(o.anchor, ANCHORS, 'auto'),
      note: asText(o.note, '', 200),
    });
  }
  const seen = new Set<string>();
  const lines: Line[] = [];
  for (const v of asArray(r.lines).slice(0, MAX_LINES)) {
    const o = asRecord(v);
    const lid = id(o.id, 'l');
    if (!lid || seen.has(lid)) continue;
    seen.add(lid);
    const stops = asArray(o.stops)
      .filter((x): x is string => typeof x === 'string' && known.has(x))
      .filter((x, i, a) => a[i - 1] !== x)
      .slice(0, MAX_STOPS);
    lines.push({
      id: lid,
      name: asText(o.name, '', 30),
      code: asText(o.code, '', 4),
      color: asHex(o.color, LINE_COLORS[0] as string),
      state: asOneOf(o.state, STATION_STATES, 'open'),
      loop: asBool(o.loop, false),
      branch: asBool(o.branch, false),
      stops,
      skips: asArray(o.skips).filter((x): x is string => stops.includes(x as string)),
    });
  }
  const bends: Record<string, Bend> = {};
  for (const [k, v] of Object.entries(asRecord(r.bends))) {
    const [a = '', b = ''] = k.split('|');
    if (known.has(a) && known.has(b) && BENDS.includes(v as Bend)) bends[segKey(a, b)] = v as Bend;
  }
  const board = asRecord(r.board);
  return {
    title: asText(r.title, f.title, 60),
    subtitle: asText(r.subtitle, f.subtitle, 80),
    cols,
    rows,
    stations,
    lines,
    bends,
    paper: asHex(r.paper, f.paper),
    ink: asHex(r.ink, f.ink),
    lineWidth: asInt(r.lineWidth, f.lineWidth, LIMITS.lineWidth[0], LIMITS.lineWidth[1]),
    labelSize: asInt(r.labelSize, f.labelSize, LIMITS.labelSize[0], LIMITS.labelSize[1]),
    marker: asOneOf(r.marker, ['ring', 'dot'] as const, f.marker),
    numbers: asBool(r.numbers, f.numbers),
    legend: asBool(r.legend, f.legend),
    phantom: asOneOf(r.phantom, ['hide', 'smudge', 'show'] as const, f.phantom),
    closedText: asText(r.closedText, f.closedText, 12),
    board: {
      line: asText(board.line, '', 8),
      station: asText(board.station, '', 8),
      reverse: asBool(board.reverse, false),
    },
  };
}

export const tool = createDocTool<MetroDoc>({ id: 'metro-map', initial: initialDoc, normalize });

/* ---------- 編輯 ---------- */

const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));

export function addStation(d: MetroDoc, x: number, y: number, name = ''): Station | null {
  if (d.stations.length >= MAX_STATIONS) return null;
  const sid = newId('s', d.stations);
  const s = st(sid, name || `新站 ${d.stations.length + 1}`, clamp(x, d.cols), clamp(y, d.rows));
  d.stations.push(s);
  return s;
}

export function addLine(d: MetroDoc, from?: Line): Line | null {
  if (d.lines.length >= MAX_LINES) return null;
  const used = new Set(d.lines.map((l) => l.color));
  const color =
    from?.color ??
    LINE_COLORS.find((c) => !used.has(c)) ??
    (LINE_COLORS[d.lines.length % LINE_COLORS.length] as string);
  const l = ln(
    newId('l', d.lines),
    from ? from.name : `路線 ${d.lines.length + 1}`,
    '',
    color,
    '',
    {
      stops: [],
      branch: !!from,
    },
  );
  d.lines.push(l);
  return l;
}

/** 把站接到路線上：點最後一站＝拿掉；點第一站＝變成環狀；其他接在後面 */
export function linkStation(line: Line, sid: string): void {
  const last = line.stops[line.stops.length - 1];
  if (last === sid) {
    line.stops.pop();
    line.skips = line.skips.filter((x) => line.stops.includes(x));
  } else if (line.stops.length > 2 && line.stops[0] === sid) line.loop = !line.loop;
  else if (line.stops.length < MAX_STOPS) line.stops.push(sid);
}

export function removeStation(d: MetroDoc, sid: string): void {
  d.stations = d.stations.filter((s) => s.id !== sid);
  for (const l of d.lines) {
    l.stops = l.stops.filter((x) => x !== sid).filter((x, i, a) => a[i - 1] !== x);
    l.skips = l.skips.filter((x) => x !== sid);
  }
  for (const k of Object.keys(d.bends)) if (k.split('|').includes(sid)) delete d.bends[k];
}

export const DIRECTIONS = {
  e: [1, 0],
  se: [1, 1],
  s: [0, 1],
  sw: [-1, 1],
  w: [-1, 0],
  nw: [-1, -1],
  n: [0, -1],
  ne: [1, -1],
} as const;
export type Direction = keyof typeof DIRECTIONS;

/** 離想放的地方最近的空位（離別的站至少 2 格、在圖裡面） */
function freeSpot(d: MetroDoc, wantX: number, wantY: number): { x: number; y: number } {
  const x0 = Math.min(d.cols - 1, Math.max(1, Math.round(wantX)));
  const y0 = Math.min(d.rows - 1, Math.max(1, Math.round(wantY)));
  let best = { x: x0, y: y0 };
  let far = Number.POSITIVE_INFINITY;
  for (let y = 1; y < d.rows; y++)
    for (let x = 1; x < d.cols; x++) {
      const l = Math.hypot(x - wantX, y - wantY);
      if (l >= far || d.stations.some((o) => Math.hypot(o.x - x, o.y - y) < 2)) continue;
      far = l;
      best = { x, y };
    }
  return best;
}

/** 一次加好幾站：已經有的同名站直接接上（＝轉乘），其他往指定方向排；碰到邊或別的站就找最近的空位 */
export function appendNames(
  d: MetroDoc,
  line: Line,
  names: readonly string[],
  dir: Direction,
  gap: number,
): number {
  const [dx, dy] = DIRECTIONS[dir];
  let added = 0;
  for (const raw of names) {
    const name = raw.trim().slice(0, 30);
    if (!name || line.stops.length >= MAX_STOPS) continue;
    let s = d.stations.find((x) => x.name === name);
    if (!s) {
      const last = d.stations.find((x) => x.id === line.stops[line.stops.length - 1]);
      const { x, y } = freeSpot(d, last ? last.x + dx * gap : 4, last ? last.y + dy * gap : 4);
      s = addStation(d, x, y, name) ?? undefined;
    }
    if (!s || line.stops[line.stops.length - 1] === s.id) continue;
    line.stops.push(s.id);
    added++;
  }
  return added;
}
