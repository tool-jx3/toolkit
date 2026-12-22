/**
 * 瀏覽器來源的網址：一個場景的資料全部放在「#」後面（不送到伺服器），格式 `#1.<base64url 的 JSON>`，最前面是格式的版本。
 *
 * 版本 1 的 JSON：短的鍵，和預設相同的不寫（規格 3.2 的表）。以後改格式時版本加 1、在 `READERS` 加一個讀法，舊的讀法留著，
 * 使用者已經貼進 OBS 的網址照樣讀得懂。讀回來的值一律經過 `cleanSpec`。
 */
import {
  asRecord,
  CLOCK_DEFAULT,
  COUNT_DEFAULT,
  cleanSpec,
  LIVE_DEFAULT,
  type LiveSpec,
  type SceneSpec,
} from './spec';

export const ADDRESS_VERSION = 1;
/** 「#」後面最多幾個字（正常的內容最多約 2,000） */
export const ADDRESS_MAX = 8000;

export type AddressResult =
  | { ok: true; spec: SceneSpec }
  /** empty：沒有「#」的內容；newer：比這個畫面頁新的格式；broken：讀不懂 */
  | { ok: false; reason: 'empty' | 'newer' | 'broken' };

const pack64 = (text: string): string => {
  let bin = '';
  for (const b of new TextEncoder().encode(text)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unpack64 = (code: string): string => {
  const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder('utf-8', { fatal: true }).decode(
    Uint8Array.from(bin, (c) => c.charCodeAt(0)),
  );
};

/** 開關的順序（一個開關一個 0／1；只能往後面加） */
const SWITCHES = [
  'left',
  'chat',
  'topics',
  'clock',
  'onAir',
  'board',
  'cover',
  'links',
] as const satisfies readonly (keyof LiveSpec)[];

type Wire = Record<string, unknown>;

function toWire(s: SceneSpec): Wire {
  const w: Wire = { s: s.scene, k: s.look };
  if (s.accent) w.a = s.accent.slice(1);
  if (s.font) w.f = [s.font.family, s.font.weight, s.font.web ? 1 : 0];
  if (!s.motion) w.m = 0;
  if (s.name) w.n = s.name;
  if (s.scenario) w.q = s.scenario;
  if (s.system) w.y = s.system;
  if (s.cast.length) w.c = s.cast.map((c) => (c.pc ? [c.role, c.name, c.pc] : [c.role, c.name]));
  if (s.links.length) w.l = s.links.map((l) => [l.kind, l.text]);
  if (s.title) w.t = s.title;
  if (s.line) w.w = s.line;
  if (!s.showCast) w.b = 0;
  if (s.count.mode !== 'off') w.d = [s.count.mode, s.count.minutes, s.count.at, s.count.done];
  if (s.scene === 'play' || s.scene === 'talk') {
    w.v = [
      s.live.cams,
      s.live.plan,
      s.live.ratio,
      SWITCHES.map((k) => (s.live[k] ? '1' : '0')).join(''),
    ];
    if (s.topics.length) w.p = s.topics.map((t) => [t.label, t.text]);
    const clock = [s.clock.h12, s.clock.seconds, s.clock.date].map((x) => (x ? '1' : '0')).join('');
    if (clock !== '000') w.h = clock;
  }
  return w;
}

const row = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const bits = (v: unknown, i: number, fallback: boolean): boolean =>
  typeof v === 'string' && (v[i] === '0' || v[i] === '1') ? v[i] === '1' : fallback;

function fromWire1(raw: unknown): SceneSpec {
  const w = asRecord(raw);
  const f = row(w.f);
  const d = row(w.d);
  const v = row(w.v);
  return cleanSpec({
    scene: w.s,
    look: w.k,
    accent: typeof w.a === 'string' ? `#${w.a}` : '',
    font: f.length ? { family: f[0], weight: f[1], web: f[2] !== 0 } : null,
    motion: w.m !== 0,
    name: w.n,
    scenario: w.q,
    system: w.y,
    cast: row(w.c).map((c) => ({ role: row(c)[0], name: row(c)[1], pc: row(c)[2] })),
    links: row(w.l).map((l) => ({ kind: row(l)[0], text: row(l)[1] })),
    title: w.t,
    line: w.w,
    showCast: w.b !== 0,
    count: d.length ? { mode: d[0], minutes: d[1], at: d[2], done: d[3] } : COUNT_DEFAULT,
    live: {
      cams: v[0],
      plan: v[1],
      ratio: v[2],
      ...Object.fromEntries(SWITCHES.map((k, i) => [k, bits(v[3], i, LIVE_DEFAULT[k])])),
    },
    topics: row(w.p).map((t) => ({ label: row(t)[0], text: row(t)[1] })),
    clock: {
      h12: bits(w.h, 0, CLOCK_DEFAULT.h12),
      seconds: bits(w.h, 1, CLOCK_DEFAULT.seconds),
      date: bits(w.h, 2, CLOCK_DEFAULT.date),
    },
  });
}

/** 每個版本的讀法（舊的不要拿掉） */
const READERS: Record<number, (raw: unknown) => SceneSpec> = { 1: fromWire1 };

/** 場景 → 網址的「#…」 */
export const addressHash = (spec: SceneSpec): string =>
  `#${ADDRESS_VERSION}.${pack64(JSON.stringify(toWire(cleanSpec(spec))))}`;

/** 網址的「#…」→ 場景 */
export function readAddress(hash: string): AddressResult {
  const body = hash.replace(/^#/, '');
  if (!body) return { ok: false, reason: 'empty' };
  const m = /^(\d{1,3})\.([\w-]+)$/.exec(body);
  if (!m || body.length > ADDRESS_MAX) return { ok: false, reason: 'broken' };
  const read = READERS[Number(m[1])];
  if (!read) return { ok: false, reason: Number(m[1]) > ADDRESS_VERSION ? 'newer' : 'broken' };
  try {
    const raw: unknown = JSON.parse(unpack64(m[2]));
    if (!raw || typeof raw !== 'object' || Array.isArray(raw))
      return { ok: false, reason: 'broken' };
    return { ok: true, spec: read(raw) };
  } catch {
    return { ok: false, reason: 'broken' };
  }
}
