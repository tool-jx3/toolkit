/** core/spinner：分組、外框、首尾相同、整輪無縫（用記錄指令的假畫布比對畫了什麼） */
import { describe, expect, it } from 'vitest';
import {
  drawSpinner,
  SPINNER_GROUPS,
  SPINNER_IDS,
  SPINNERS,
  type SpinnerId,
  spinnerBox,
  spinnerGroup,
} from '@/core/spinner';
import { bezierEase, makeTrack, rotate3, steps, trackPoint, wrap } from '@/core/spinner/pen';
import type { Ctx2D } from '@/core/timeline';

type M = [number, number, number, number, number, number];
const mul = (m: M, n: M): M => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];

interface Shape {
  /** 塗的面積代表：各點（畫布座標） */
  points: number[];
  alpha: number;
  color: string;
  width: number;
}

/** 只記錄路徑、變形、顏色的畫布；曲線記控制點，圓記圓周上的 12 點 */
function recorder() {
  const shapes: Shape[] = [];
  let m: M = [1, 0, 0, 1, 0, 0];
  let path: number[] = [];
  const saved: { m: M; state: Record<string, unknown> }[] = [];
  const put = (x: number, y: number) =>
    path.push(m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]);
  const state: Record<string, unknown> = {
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
  };
  const gradient = (...at: number[]) => {
    const stops = [at.map((v) => v.toFixed(3)).join(',')];
    return { stops, addColorStop: (o: number, c: string) => stops.push(`${o.toFixed(3)}${c}`) };
  };
  const nameOf = (c: unknown) =>
    typeof c === 'string' ? c : JSON.stringify((c as { stops: string[] }).stops);
  const commit = (c: unknown, width: number) =>
    shapes.push({
      points: [...path],
      alpha: state.globalAlpha as number,
      color: nameOf(c),
      width: width * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])),
    });
  const ellipse = (
    x: number,
    y: number,
    rx: number,
    ry: number,
    rot: number,
    a: number,
    b: number,
  ) => {
    for (let i = 0; i < 12; i++) {
      const t = a + ((b - a) * i) / 11;
      const [ex, ey] = [Math.cos(t) * rx, Math.sin(t) * ry];
      put(x + ex * Math.cos(rot) - ey * Math.sin(rot), y + ex * Math.sin(rot) + ey * Math.cos(rot));
    }
  };
  const ctx = Object.assign(state, {
    save: () => saved.push({ m, state: { ...state } }),
    restore: () => {
      const s = saved.pop();
      if (!s) throw new Error('restore 比 save 多');
      m = s.m;
      for (const k of ['globalAlpha', 'fillStyle', 'strokeStyle', 'lineWidth'])
        state[k] = s.state[k];
    },
    translate: (x: number, y: number) => {
      m = mul(m, [1, 0, 0, 1, x, y]);
    },
    rotate: (a: number) => {
      m = mul(m, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]);
    },
    scale: (x: number, y: number) => {
      m = mul(m, [x, 0, 0, y, 0, 0]);
    },
    beginPath: () => {
      path = [];
    },
    closePath: () => {},
    clip: () => {},
    moveTo: put,
    lineTo: put,
    quadraticCurveTo: (a: number, b: number, c: number, d: number) => {
      put(a, b);
      put(c, d);
    },
    bezierCurveTo: (a: number, b: number, c: number, d: number, e: number, f: number) => {
      put(a, b);
      put(c, d);
      put(e, f);
    },
    arc: (x: number, y: number, r: number, a: number, b: number) => ellipse(x, y, r, r, 0, a, b),
    ellipse,
    roundRect: (x: number, y: number, w: number, h: number) => {
      put(x, y);
      put(x + w, y);
      put(x + w, y + h);
      put(x, y + h);
    },
    createLinearGradient: gradient,
    createRadialGradient: gradient,
    fill: () => commit(state.fillStyle, 0),
    stroke: () => commit(state.strokeStyle, state.lineWidth as number),
  });
  return { ctx: ctx as unknown as Ctx2D, shapes, depth: () => saved.length };
}

const COLORS = { ink: '#e0527f', track: '#d9d3e4' };
const shot = (id: SpinnerId, phase: number, extra: object = {}) => {
  const r = recorder();
  drawSpinner(r.ctx, id, phase, { ...COLORS, size: 100, ...extra });
  expect(r.depth()).toBe(0);
  return r.shapes;
};
/** 看得見的圖形 */
const visible = (list: Shape[]) => list.filter((s) => s.alpha > 0.01);

describe('載入圖示的清單', () => {
  it('每個圖示都在一個分組裡，名稱不重複', () => {
    expect(SPINNER_IDS.length).toBeGreaterThanOrEqual(90);
    expect(SPINNER_GROUPS.flatMap((g) => g.items).sort()).toEqual([...SPINNER_IDS].sort());
    for (const g of SPINNER_GROUPS) expect(g.items.length).toBeGreaterThan(0);
    const labels = SPINNER_IDS.map((id) => SPINNERS[id].label);
    expect(new Set(labels).size).toBe(labels.length);
    expect(spinnerGroup('bar-slide')).toBe('bars');
    expect(spinnerGroup('block-flip')).toBe('blocks');
  });
  it('外框：size 是標準的高，寬的圖示比較寬', () => {
    expect(spinnerBox('ring-quarter', 80)).toEqual({ width: 80, height: 80 });
    expect(spinnerBox('skeleton-text', 100).width).toBe(170);
  });
});

describe.each(SPINNER_IDS)('%s', (id) => {
  it('整段都畫得出東西、座標與不透明度都是有限的數', () => {
    let seen = 0;
    for (let i = 0; i < 24; i++) {
      const list = shot(id, i / 24);
      seen += visible(list).length;
      for (const s of list) {
        expect(s.points.every(Number.isFinite)).toBe(true);
        expect(Number.isFinite(s.alpha) && Number.isFinite(s.width)).toBe(true);
        expect(s.color).not.toMatch(/NaN|undefined/);
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('整數輪的畫面相同；反方向是同一輪倒著走', () => {
    expect(shot(id, 3)).toEqual(shot(id, 0));
    expect(shot(id, 0.25, { reverse: true })).toEqual(shot(id, 0.75));
  });
  it('畫面會動', () => {
    expect(JSON.stringify(shot(id, 0.4))).not.toBe(JSON.stringify(shot(id, 0.13)));
  });
  it('多色時會用到色標的顏色', () => {
    const stops = [
      { offset: 0, color: '#00ff00' },
      { offset: 1, color: '#0000ff' },
    ];
    const colors = JSON.stringify(shot(id, 0.4, { stops }));
    expect(colors).not.toContain(COLORS.ink);
    expect(colors).not.toBe(JSON.stringify(shot(id, 0.4)));
  });
});

describe('小工具', () => {
  it('bezierEase 和 CSS 的 ease-in-out 一致', () => {
    const f = bezierEase(0.42, 0, 0.58, 1);
    expect(f(0)).toBe(0);
    expect(f(1)).toBe(1);
    expect(f(0.5)).toBeCloseTo(0.5, 5);
    expect(f(0.25)).toBeCloseTo(0.129, 2);
  });
  it('steps 在節點上剛好是節點的值，中間內插', () => {
    const list = [
      [0, 0, 10],
      [0.5, 4, 20],
      [1, 0, 10],
    ] as const;
    expect(steps(0.5, list)).toEqual([4, 20]);
    expect(steps(0.25, list, (u) => u)).toEqual([2, 15]);
    expect(steps(1, list)).toEqual([0, 10]);
  });
  it('沿路徑走：依長度等速，封閉路徑可以跨過起點', () => {
    const t = makeTrack([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
    ]);
    expect(t.length).toBe(40);
    expect(trackPoint(t, 0.125)).toEqual({ x: 5, y: 0 });
    expect(trackPoint(t, 1.125)).toEqual({ x: 5, y: 0 });
  });
  it('wrap 負數也落在 0～1；rotate3 轉一整圈回到原位', () => {
    expect(wrap(-0.25)).toBe(0.75);
    const [x, y, z] = rotate3([0.2, 0.5, -0.7], 1, 2, 1);
    expect(x).toBeCloseTo(0.2, 9);
    expect(y).toBeCloseTo(0.5, 9);
    expect(z).toBeCloseTo(-0.7, 9);
  });
});
