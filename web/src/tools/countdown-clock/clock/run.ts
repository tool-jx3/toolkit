/**
 * 讓時鐘跟著電腦的時間走（OBS 的頁面與離線檔）：算目標時刻、每秒約 30 格重畫、測試鍵、和控制面板溝通。
 * `goalOf`、`runClock` 要自給自足（見 kit.ts）。
 */
import type { drawClock } from './draw';
import type { Kit, Painter } from './kit';
import type { ClockSpec, Look, ZoneId } from './spec';

/** 目標時刻（毫秒）：`at` 是那個時區的時鐘上的時刻。local＝這台電腦的時區 */
export function goalOf(at: string, zone: ZoneId): number {
  if (zone === 'local') return new Date(at).getTime();
  const wall = Date.parse(`${at}:00Z`);
  /** 那個時區在 ms 這一刻，時鐘比 UTC 快多少 */
  const ahead = (ms: number) => {
    const parts: Record<string, number> = {};
    const text = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    }).formatToParts(ms);
    for (const p of text) parts[p.type] = Number(p.value);
    return (
      Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) -
      Math.floor(ms / 1000) * 1000
    );
  };
  /* 夏令時間：先猜一次，用猜到的那一刻的時差再算一次 */
  return wall - ahead(wall - ahead(wall));
}

/** 控制面板 → 時鐘 */
export type Order =
  | { to: 'clock'; act: 'hello' }
  /** 從剩幾秒開始測試 */
  | { to: 'clock'; act: 'test'; left: number }
  | { to: 'clock'; act: 'live' }
  /** 改成提早幾秒 */
  | { to: 'clock'; act: 'early'; value: number };
/** 時鐘 → 控制面板 */
export interface Report {
  to: 'panel';
  id: string;
  /** 剛開（控制面板要把改過的提早秒數再送一次）、照常回報、關掉 */
  state: 'open' | 'alive' | 'gone';
  test: boolean;
  early: number;
  left: number;
}

export interface ClockParts {
  size: { w: number; h: number };
  look: Look;
  kit: Kit;
  paint: Painter;
  draw: typeof drawClock;
  goal: typeof goalOf;
  /** 和控制面板溝通的頻道名稱；離線檔沒有 */
  channel: string | null;
}

export function runClock(
  canvas: HTMLCanvasElement,
  spec: ClockSpec,
  parts: ClockParts,
): () => void {
  const { size, look, kit, paint, draw, goal, channel } = parts;
  const target = goal(spec.at, spec.zone);
  const id = Math.random().toString(36).slice(2);
  let early = spec.early;
  /** 測試時的歸零時刻；沒有在測試時 0 */
  let trial = 0;
  let last = 0;
  let frame = 0;
  const c = canvas.getContext('2d');
  const leftNow = () => (trial ? trial - Date.now() : target - early * 1000 - Date.now()) / 1000;

  const resize = () => {
    canvas.width = Math.max(1, Math.round(window.innerWidth * (window.devicePixelRatio || 1)));
    canvas.height = Math.max(1, Math.round(window.innerHeight * (window.devicePixelRatio || 1)));
    last = 0;
  };
  const tick = (at: number) => {
    frame = window.requestAnimationFrame(tick);
    if (!c || at - last < 30) return;
    last = at;
    /* 測試看完歸零後 15 秒，自己換回來 */
    if (trial && Date.now() > trial + 15000) order('live');
    const s = Math.min(canvas.width / size.w, canvas.height / size.h);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.setTransform(s, 0, 0, s, (canvas.width - size.w * s) / 2, (canvas.height - size.h * s) / 2);
    const d = new Date();
    const two = (n: number) => String(n).padStart(2, '0');
    draw(kit, c, size, spec, look, paint, {
      left: leftNow(),
      clock: spec.now ? `${two(d.getHours())}:${two(d.getMinutes())}` : '',
      test: trial > 0,
    });
  };

  const wire = channel && 'BroadcastChannel' in window ? new BroadcastChannel(channel) : null;
  const report = (state: 'open' | 'alive' | 'gone') =>
    wire?.postMessage({ to: 'panel', id, state, test: trial > 0, early, left: leftNow() });
  const order = (act: string, value = 0) => {
    if (act === 'test') trial = Date.now() + value * 1000;
    if (act === 'live') trial = 0;
    if (act === 'early') early = value;
    last = 0;
    report('alive');
  };
  if (wire)
    wire.onmessage = (e: MessageEvent) => {
      const o = e.data;
      if (o?.to !== 'clock') return;
      const n = Number(o.act === 'test' ? o.left : o.value);
      if (o.act === 'hello' || o.act === 'live') order(o.act);
      else if ((o.act === 'test' || o.act === 'early') && n >= 0 && n <= 3600) order(o.act, n);
    };
  const beat = wire ? window.setInterval(() => report('alive'), 1000) : 0;
  /* 在 OBS 的「互動」視窗按：1＝從變化開始前、2＝從最後倒數前、3＝歸零、0＝換回來 */
  const key = (e: KeyboardEvent) => {
    if (e.key === '1') order('test', spec.rise + 5);
    if (e.key === '2') order('test', Math.max(3, spec.final + 2));
    if (e.key === '3') order('test', 1);
    if (e.key === '0') order('live');
  };
  const bye = () => report('gone');

  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('keydown', key);
  window.addEventListener('pagehide', bye);
  /* 字型沒有出現在頁面上的字就不會下載：先指名要；載好之後下一格自然就換過去 */
  document.fonts
    ?.load(
      `${look.font.weight} 40px "${look.font.family}"`,
      `0123456789:天小時分秒現在測試中${spec.label}${spec.big}${spec.sub}`,
    )
    .catch(() => undefined);
  frame = window.requestAnimationFrame(tick);
  report('open');
  return () => {
    bye();
    window.cancelAnimationFrame(frame);
    window.clearInterval(beat);
    window.removeEventListener('resize', resize);
    window.removeEventListener('keydown', key);
    window.removeEventListener('pagehide', bye);
    wire?.close();
  };
}
