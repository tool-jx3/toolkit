/** 什麼時候拉近、拉多近、鏡頭在哪裡（純計算）。時間是秒，距離是畫面的 px */
import { hashSigned } from '@/core/timeline/random';
import type { FocusZoomDoc } from './model';

/** 一下拉近要多久 */
const PUNCH = 0.13;
const BOUNCE = 0.42;
const BACK = 0.3;
/** 震多久 */
const SHAKE = 0.32;
const FLASH = 0.12;
const RAD = Math.PI / 180;

export interface Plan {
  /** 每一下開始的時間 */
  hits: number[];
  duration: number;
  /** 開始縮回去的時間；不縮＝duration */
  back: number;
}
export function planOf(d: FocusZoomDoc): Plan {
  const [lead, gap, hold] = [d.lead / 100, d.gap / 100, d.hold / 100];
  const hits = d.move === 'hits' ? Array.from({ length: d.hits }, (_, i) => lead + i * gap) : [];
  const still =
    d.move === 'hits'
      ? hits.at(-1)! + Math.max(hold, 0.2)
      : d.move === 'slow'
        ? lead + d.slow / 100 + hold
        : hold;
  const back = d.end === 'back' && d.move !== 'still';
  return { hits, back: still, duration: still + (back ? BACK : 0) };
}

/** 第 k 下之後走了幾成（0～1） */
export function share(k: number, n: number, grow: FocusZoomDoc['grow']): number {
  const u = Math.min(1, Math.max(0, k / n));
  return grow === 'even' ? u : grow === 'last' ? u ** 2 : 1 - (1 - u) ** 2;
}
const outCubic = (u: number) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 3;
const inOut = (u: number) => u * u * (3 - 2 * u);
/** 一下拉近的進度：衝過頭一點點再回來、彈幾下、直接到位 */
function snapTo(snap: FocusZoomDoc['snap'], since: number, room: number): number {
  if (snap === 'cut') return 1;
  if (snap === 'punch') {
    const u = Math.min(1, since / Math.min(PUNCH, room));
    return outCubic(u) + 0.35 * Math.sin(Math.PI * u) * (1 - u);
  }
  const u = Math.min(1, since / Math.min(BOUNCE, room));
  return u >= 1 ? 1 : 1 - Math.cos(u * Math.PI * 3) * (1 - u) ** 2;
}

export interface Shot {
  zoom: number;
  /** 弧度 */
  tilt: number;
  /** 已經拉近幾下 */
  hit: number;
  /** 距離上一下多久（還沒有＝Infinity） */
  since: number;
  /** 線有多少，0～1 */
  lines: number;
  /** 打中的那一刻線往中間擠，0～1 */
  squeeze: number;
  /** 0～1 */
  flash: number;
  shakeX: number;
  shakeY: number;
  gray: boolean;
}
/** 那一刻的樣子；`unit` 是畫面的短邊 */
export function shotAt(d: FocusZoomDoc, plan: Plan, t: number, unit: number): Shot {
  const top = Math.log(d.zoom / 100);
  const s: Shot = {
    zoom: 1,
    tilt: 0,
    hit: 0,
    since: Number.POSITIVE_INFINITY,
    lines: d.early ? 0.75 : 0,
    squeeze: 0,
    flash: 0,
    shakeX: 0,
    shakeY: 0,
    gray: d.gray,
  };
  if (d.move === 'still') {
    s.lines = 1;
    s.tilt = d.tilt * RAD;
    return s;
  }
  const now = Math.min(t, plan.back);
  let far = 0;
  let turn = 0;
  if (d.move === 'slow') {
    const u = Math.min(1, Math.max(0, (now - d.lead / 100) / (d.slow / 100)));
    far = inOut(u) * 0.35 + u * 0.65;
    turn = far * d.tilt;
    s.lines = Math.max(s.lines, 0.35 + 0.65 * u);
    /* 越近越抖 */
    const slot = Math.floor(t * 24 + 1e-6);
    const amp = unit * 0.0035 * (d.shake / 100) * u;
    s.shakeX = hashSigned(d.seed, slot, 1) * amp;
    s.shakeY = hashSigned(d.seed, slot, 2) * amp;
  } else {
    const n = plan.hits.length;
    const hit = plan.hits.filter((h) => now >= h - 1e-6).length;
    s.hit = hit;
    s.gray = d.gray && hit === n;
    if (hit) {
      const since = Math.max(0, now - plan.hits[hit - 1]!);
      const room = hit < n ? plan.hits[hit]! - plan.hits[hit - 1]! : 9;
      const p = snapTo(d.snap, since, room * 0.9);
      const lean = (k: number) =>
        k ? share(k, n, d.grow) * d.tilt * (d.swing && (n - k) % 2 ? -1 : 1) : 0;
      const [a, b] = [share(hit - 1, n, d.grow), share(hit, n, d.grow)];
      far = a + (b - a) * p;
      turn = lean(hit - 1) + (lean(hit) - lean(hit - 1)) * p;
      s.since = since;
      s.lines = Math.max(s.lines, 0.62 + 0.38 * (hit / n));
      s.squeeze = (1 - Math.min(1, since / 0.2)) ** 2;
      s.flash = Math.max(0, 1 - since / FLASH);
      const left = 1 - Math.min(1, since / SHAKE);
      const amp = unit * 0.024 * (d.shake / 100) * left ** 2;
      const slot = Math.floor(t * 30 + 1e-6);
      s.shakeX = hashSigned(d.seed, slot, 1) * amp;
      s.shakeY = hashSigned(d.seed, slot, 2) * amp;
      /* 最後停住時還是慢慢靠近，才不像當掉 */
      if (hit === n) far += (0.05 * Math.min(1, since / 1.5)) / Math.max(0.3, top);
    }
  }
  if (t > plan.back) {
    const u = 1 - outCubic((t - plan.back) / BACK);
    far *= u;
    turn *= u;
    s.lines *= u;
    s.gray = d.gray && u > 0.5;
    s.shakeX = 0;
    s.shakeY = 0;
  }
  s.zoom = Math.exp(top * far);
  s.tilt = turn * RAD;
  return s;
}

export interface Camera {
  zoom: number;
  tilt: number;
  /** 畫面中央看著哪裡（還沒拉近的畫面的座標） */
  x: number;
  y: number;
  /** 對準的地方現在在畫面的哪裡：集中線的中心 */
  focusX: number;
  focusY: number;
}
/** 往對準的地方靠，但不讓畫面外的東西露出來（歪了、在震的時候會多放大一點） */
export function cameraOf(
  w: number,
  h: number,
  aim: { x: number; y: number },
  s: Pick<Shot, 'zoom' | 'tilt' | 'shakeX' | 'shakeY'>,
): Camera {
  const [c, n] = [Math.cos(s.tilt), Math.sin(s.tilt)];
  const spare = Math.hypot(s.shakeX, s.shakeY);
  const hx = (w * Math.abs(c) + h * Math.abs(n)) / 2 + spare;
  const hy = (h * Math.abs(c) + w * Math.abs(n)) / 2 + spare;
  const zoom = Math.max(s.zoom, (2 * hx) / w, (2 * hy) / h);
  const keep = (v: number, half: number, size: number) =>
    half * 2 >= size ? size / 2 : Math.min(size - half, Math.max(half, v));
  const x = keep(aim.x, hx / zoom, w) + s.shakeX / zoom;
  const y = keep(aim.y, hy / zoom, h) + s.shakeY / zoom;
  const [dx, dy] = [(aim.x - x) * zoom, (aim.y - y) * zoom];
  return {
    zoom,
    tilt: s.tilt,
    x,
    y,
    focusX: w / 2 + dx * c - dy * n,
    focusY: h / 2 + dx * n + dy * c,
  };
}

/** 那一刻要顯示哪一段字、剛出現多久 */
export function captionAt(
  d: Pick<FocusZoomDoc, 'text' | 'when' | 'move'>,
  plan: Plan,
  t: number,
): { text: string; since: number } | null {
  const text = d.text.trim();
  if (!text) return null;
  const n = plan.hits.length;
  if (d.when === 'always' || !n) return { text, since: Number.POSITIVE_INFINITY };
  const now = Math.min(t, plan.back);
  if (d.when === 'last') {
    const from = plan.hits[n - 1]!;
    return now >= from - 1e-6 ? { text, since: Math.max(0, now - from) } : null;
  }
  /* 一下一行：行數比次數少時，多出來的幾下停在最後一行；比較多時，最後一下把剩的一起放上來 */
  const rows = text.split('\n').filter((r) => r.trim());
  const hit = plan.hits.filter((h) => now >= h - 1e-6).length;
  if (!hit) return null;
  const k = Math.min(hit, rows.length) - 1;
  return {
    text: hit === n ? rows.slice(k).join('\n') : rows[k]!,
    since: Math.max(0, now - plan.hits[k]!),
  };
}
