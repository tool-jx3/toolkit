/** 內建的四種背景（1280 × 720，本站自己畫的） */
import type { Shape } from '@/core/vector';
import {
  circle,
  createRandom,
  linear,
  type Pt,
  path,
  polygon,
  radial,
  rect,
} from '@/core/vector/kit';
import type { NewsDoc } from './model';

export const W = 1280;
export const H = 720;
const sky = (...s: [number, string][]) => rect(0, 0, W, H, { fill: linear(0, 0, 0, H, ...s) });
/** 起伏的稜線 */
function ridge(seed: string, y: number, amp: number, step: number): Pt[] {
  const r = createRandom(seed);
  const pts: Pt[] = [[-10, H + 10]];
  let v = y;
  for (let x = -10; x <= W + step; x += step) {
    v = y + (v - y) * 0.6 + r.signed() * amp;
    pts.push([x, v]);
  }
  pts.push([W + 10, H + 10]);
  return pts;
}

export function sceneShapes(scene: NewsDoc['scene'], seed: number): Shape[] {
  const r = createRandom(`news-${scene}-${seed}`);
  if (scene === 'harbor') {
    const out: Shape[] = [
      sky([0, '#0c1626'], [0.5, '#274055'], [0.62, '#5e6f78'], [1, '#101c28']),
      circle(980, 130, 200, {
        fill: radial(
          980,
          130,
          200,
          [0, 'rgba(230,235,220,0.5)'],
          [0.18, 'rgba(230,235,220,0.18)'],
          [1, 'rgba(230,235,220,0)'],
        ),
      }),
      circle(980, 130, 27, { fill: '#e8ead9' }),
      path(polygon(ridge(`h-${seed}`, 418, 14, 60)), { fill: '#16222c' }),
      rect(0, 436, W, H, { fill: linear(0, 436, 0, H, [0, '#33505f'], [1, '#0a141c']) }),
      /* 岬角與燈塔 */
      path('M-10 470C120 430 230 440 330 424C400 412 470 440 540 470L560 500H-10Z', {
        fill: '#0d151b',
      }),
      path('M280 210H330L342 428H268Z', {
        fill: linear(268, 0, 342, 0, [0, '#cfd3cf'], [0.6, '#8d9693'], [1, '#4c5654']),
      }),
      path('M276 272H334L336 312H273ZM271 352H339L341 392H269Z', {
        fill: '#7d2a26',
        opacity: 0.85,
      }),
      rect(272, 172, 66, 40, { fill: '#20292e' }),
      rect(280, 178, 50, 28, { fill: '#38444a' }),
      path('M266 172L305 140L344 172Z', { fill: '#1a2126' }),
      rect(264, 208, 82, 8, { fill: '#20292e' }),
    ];
    let waves = '';
    let glint = '';
    for (let i = 0; i < 130; i++) {
      const y = 450 + r.next() ** 1.5 * 260;
      const x = r.range(0, W);
      const w = r.range(14, 90) * (0.4 + (y - 430) / 200);
      waves += `M${x.toFixed(0)} ${y.toFixed(0)}q${(w / 2).toFixed(0)} -5 ${w.toFixed(0)} 0`;
      if (i % 3 === 0) {
        const g = 980 + r.signed() * (y - 420) * 0.4;
        glint += `M${g.toFixed(0)} ${y.toFixed(0)}h${(w * 0.4).toFixed(0)}`;
      }
    }
    out.push(
      path(waves, { stroke: '#8fb0bd', width: 2, opacity: 0.3 }),
      path(glint, { stroke: '#eef0de', width: 3, opacity: 0.4 }),
      rect(0, 380, W, 120, {
        fill: linear(
          0,
          380,
          0,
          500,
          [0, 'rgba(180,195,200,0)'],
          [0.5, 'rgba(180,195,200,0.35)'],
          [1, 'rgba(180,195,200,0)'],
        ),
      }),
    );
    return out;
  }
  if (scene === 'city') {
    const out: Shape[] = [sky([0, '#0a0d1e'], [0.7, '#2b2547'], [1, '#5a3450'])];
    for (const [far, base, color] of [
      [0, 330, '#1c1f3a'],
      [1, 250, '#10122a'],
    ] as const) {
      let windows = '';
      for (let x = -20; x < W; ) {
        const w = r.range(60, 130);
        const h = r.range(90, base) + (far ? 60 : 160);
        out.push(rect(x, H - h - 60, w, h + 70, { fill: color }));
        if (r.next() < 0.3) out.push(rect(x + w / 2 - 2, H - h - 100, 4, 42, { fill: color }));
        for (let wx = x + 9; wx < x + w - 14; wx += 15)
          for (let y = H - h - 46; y < H - 80; y += 21)
            if (r.next() < (far ? 0.3 : 0.17))
              windows += `M${wx.toFixed(0)} ${y.toFixed(0)}h8v11h-8z`;
        x += w + r.range(-4, 16);
      }
      out.push(path(windows, { fill: far ? '#ffd98a' : '#c99a6a', opacity: far ? 0.85 : 0.5 }));
    }
    out.push(
      rect(0, 440, W, 280, { fill: linear(0, 440, 0, H, [0, '#1b1826'], [1, '#07070d']) }),
      path('M0 512H1280', { stroke: '#d8c26a', width: 4, dash: [46, 34], opacity: 0.6 }),
    );
    /* 警車與閃燈 */
    const car: Shape[] = [];
    for (const [x, c] of [
      [360, '255,40,50'],
      [420, '60,110,255'],
    ] as const)
      car.push(
        circle(x, 590, 190, {
          fill: radial(
            x,
            590,
            190,
            [0, `rgba(${c},0.85)`],
            [0.12, `rgba(${c},0.4)`],
            [1, `rgba(${c},0)`],
          ),
        }),
      );
    car.push(
      path(
        'M300 640V606Q302 598 318 596L346 570Q352 564 364 564H426Q440 564 448 572L470 596Q488 598 490 610V640Z',
        { fill: '#dfe3e8' },
      ),
      path('M352 594L372 574H394V594ZM402 594V574H424L442 594Z', { fill: '#1d2430' }),
      rect(300, 612, 190, 12, { fill: '#26406e' }),
      circle(340, 640, 17, { fill: '#0b0b10' }),
      circle(452, 640, 17, { fill: '#0b0b10' }),
      rect(372, 554, 44, 10, { fill: '#ff4a50' }),
      rect(394, 554, 22, 10, { fill: '#4a7dff' }),
    );
    out.push({ type: 'group', x: 420, y: -168, items: car });
    return out;
  }
  if (scene === 'forest') {
    const out: Shape[] = [sky([0, '#1d2b2c'], [0.55, '#5f7470'], [1, '#1a2320'])];
    for (const [k, color] of [
      [0, '#51645f'],
      [1, '#33443f'],
      [2, '#162019'],
    ] as const) {
      let d = '';
      const n = 26 - k * 7;
      for (let i = 0; i < n; i++) {
        const x = ((i + r.next()) / n) * (W + 160) - 80;
        const b = 560 + k * 80;
        const h = r.range(260, 420) + k * 120;
        const w = h * 0.2;
        for (let j = 0; j < 6; j++) {
          const y = b - h + (h * 0.86 * j) / 6;
          const s = w * (0.32 + j * 0.14);
          d += `M${x.toFixed(0)} ${(y - 10).toFixed(0)}L${(x + s).toFixed(0)} ${(y + h * 0.2).toFixed(0)}H${(x - s).toFixed(0)}Z`;
        }
        d += `M${(x - w * 0.09).toFixed(0)} ${(b - 40).toFixed(0)}h${(w * 0.18).toFixed(0)}V${H}h${(-w * 0.18).toFixed(0)}z`;
      }
      out.push(
        path(d, { fill: color }),
        rect(0, 420 + k * 60, W, 200, {
          fill: linear(
            0,
            420 + k * 60,
            0,
            620 + k * 60,
            [0, 'rgba(170,188,182,0)'],
            [0.6, `rgba(170,188,182,${0.34 - k * 0.1})`],
            [1, 'rgba(170,188,182,0)'],
          ),
        }),
      );
    }
    /* 封鎖線 */
    out.push(
      path('M-20 516Q640 566 1300 498V528Q640 596 -20 546Z', { fill: '#e8c02a' }),
      path(
        Array.from(
          { length: 27 },
          (_, i) => `M${i * 50 - 20} ${516 + Math.sin((i / 27) * Math.PI) * 24}l22 0l-14 34l-22 0z`,
        ).join(''),
        { fill: '#1b1a14' },
      ),
    );
    return out;
  }
  /* 記者會 */
  const out: Shape[] = [
    sky([0, '#223a63'], [1, '#101d36']),
    ...Array.from({ length: 9 }, (_, i) =>
      rect(i * 160 - 40, 0, 2, 560, { fill: '#ffffff', opacity: 0.07 }),
    ),
    path('M0 560H1280V720H0Z', { fill: '#0d1424' }),
    circle(640, 230, 420, {
      fill: radial(640, 230, 420, [0, 'rgba(180,205,255,0.4)'], [1, 'rgba(180,205,255,0)']),
    }),
  ];
  /* 講者的剪影 */
  out.push(
    path(
      'M560 262C560 206 592 172 640 172C688 172 720 206 720 262C720 312 690 348 664 358V384C740 396 806 424 822 500V620H458V500C474 424 540 396 616 384V358C590 348 560 312 560 262Z',
      { fill: '#1a2132' },
    ),
    path('M616 384L640 430L664 384L690 392L640 520L590 392Z', { fill: '#c9d3e4' }),
    path('M632 420H648L654 500L640 520L626 500Z', { fill: '#7a1d22' }),
    path('M440 500H840L812 720H468Z', {
      fill: linear(440, 0, 840, 0, [0, '#4a2f1c'], [0.5, '#7b5232'], [1, '#3a2415']),
    }),
    rect(426, 484, 428, 24, { fill: '#8d6240', radius: 4 }),
  );
  for (const [x, a] of [
    [560, -16],
    [604, -7],
    [676, 7],
    [720, 16],
  ] as const)
    out.push({
      type: 'group',
      x,
      y: 486,
      rotate: a,
      items: [
        rect(-3, -58, 6, 60, { fill: '#0b0d12' }),
        rect(-10, -92, 20, 38, { fill: '#23262e', radius: 9 }),
        rect(-15, -58, 30, 15, { fill: r.pick(['#b8322b', '#2e6fc0', '#d8a32a', '#2f8a56']) }),
      ],
    });
  return out;
}
