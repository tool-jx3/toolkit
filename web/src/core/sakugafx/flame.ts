/** 手繪風的火焰轉場：火從畫面的一邊過來蓋住整個畫面，再燒出破洞退掉。形狀在 flameShader.ts，這裡決定時間 */
import { FLAME_IDS, type FlameId } from './kinds';
import { abs, cos, lerp, max, PI, rush, sin } from './math';
import type { Shot } from './types';
import { holdSpan, type WipePath } from './wipe';

/** 從哪裡過來：火走的方向 */
export const FLAME_FROM = [
  ['從左邊', 1, 0],
  ['從右邊', -1, 0],
  ['從下面', 0, 1],
  ['從上面', 0, -1],
  ['從左下角', 1, 1],
  ['從右下角', -1, 1],
  ['從左上角', 1, -1],
  ['從右上角', -1, -1],
] as const;
export const FLAME_BURN = ['燒出破洞', '順著火走掉', '從起火的地方退開', '撕成細條'] as const;

export function drawFlame(
  { t, look, rand, scene }: Shot,
  id: FlameId,
  path: WipePath,
  gap: number,
): void {
  const [closed, opening] = holdSpan(path.hold, gap);
  const end = max(opening + 0.02, 1 - gap);
  if (t <= 0 || t >= end) return;
  const { aspect } = scene;
  const [, dx, dy] = FLAME_FROM[path.enter % FLAME_FROM.length]!;
  /* 斜的時候對準角落 */
  const x = dx * (dy ? aspect : 1);
  const l = Math.hypot(x, dy);
  const turn = look.angle * PI;
  const flow = [
    (x * cos(turn) - dy * sin(turn)) / l,
    (x * sin(turn) + dy * cos(turn)) / l,
  ] as const;
  scene.flame({
    uForm: FLAME_IDS.indexOf(id),
    uFlow: flow,
    /* 順著火的方向、橫向各有多長 */
    uReach: [abs(flow[0]) * aspect + abs(flow[1]), abs(flow[1]) * aspect + abs(flow[0])],
    uBurn: path.leave % FLAME_BURN.length,
    uClock: t * lerp(2.2, 5, look.snap),
    uEnter: rush(t / closed, 1.1 + look.snap) * 1.25,
    uLeave: t < opening ? 0 : rush((t - opening) / (end - opening), 1.1 + look.snap),
    uRagged: 0.1 + look.power * 0.4,
    uDetail: lerp(9, 3.4, look.grain),
    uBand: 0.3 + look.size * 1.2,
    uDensity: look.density,
    uPhase: rand(1, 900) * 40,
    uSpin: rand(2, 900) < 0.5 ? 1 : -1,
  });
}
