/** 管一場模擬：Worker 與主執行緒（不能用 Worker 時）共用 */
import type { Wind } from '@/core/cloth';
import type { Figure, Thing } from '@/core/doll/doc';
import { type Frame, type Job, type Motion, Play, type Sheet } from './play';

export type Shown = Frame & { held: { id: string; to: [number, number, number] }[] };

export function createHost() {
  let play: Play | null = null;
  return {
    load(job: Job, wind: Wind, motion: Motion): Sheet[] {
      play = new Play(job);
      play.setWind(wind);
      if (motion !== 'none') play.setMotion(motion);
      return play.sheets;
    },
    /** 往前算 most 格；花超過 budget 毫秒就先交出去（至少一格） */
    frame(most: number, budget: number): Shown | null {
      if (!play) return null;
      const start = performance.now();
      let f = play.frame();
      let one = performance.now() - start;
      for (let k = 1; k < most && !f.still && performance.now() - start + one < budget; k++) {
        const t = performance.now();
        f = play.frame();
        one = performance.now() - t;
      }
      return {
        x: f.x.slice(),
        pose: f.pose.slice(),
        raise: f.raise,
        still: f.still,
        held: play.solver.held(),
      };
    },
    moveTo: (f: Figure, things: readonly Thing[]) => play?.moveTo(f, things),
    setWind: (w: Wind) => play?.setWind(w),
    setMotion: (m: Motion) => play?.setMotion(m),
    grab(id: string, i: number) {
      play?.solver.grab(id, i);
      play?.wake();
    },
    drag(id: string, to: [number, number, number]) {
      play?.solver.drag(id, to);
      play?.wake();
    },
    release(id?: string) {
      play?.solver.release(id);
      play?.wake();
    },
  };
}
export type Host = ReturnType<typeof createHost>;
