/** 畫布上的手勢：擺姿勢、弄頭髮。沒有碰到東西時交給轉鏡頭。 */
import type { Vector3 } from 'three';
import { drag, type Grab, grab, HANDLES, type Handle, handlePoint } from '@/core/doll/edit';
import { type Standing, standing } from '@/core/doll/figures';
import { type Barber, createBarber, editLock, pluck, type Spot } from './barber';
import { type AvatarDoc, tool } from './model';
import { dollBody } from './rig';
import { freshId, MAX_TRINKETS, type Trinket } from './salon';
import { type HoldTool, hasRing, isHold, patchView, viewNow } from './session';
import type { Studio } from './studio';

/** 按著不放的筆刷：幾毫秒動一次 */
const TICK = 60;

const ACCENT = '#2f7de1';
const SOFT = '#6d7f99';

export interface Touch {
  /** 重畫編輯用的點 */
  mark(): void;
  dispose(): void;
}
export function createTouch(
  canvas: HTMLCanvasElement,
  studio: Studio,
  ring: (at: { x: number; y: number; r: number } | null) => void,
): Touch {
  const { stage } = studio;
  const barber: Barber = createBarber(studio, () => tool.now().now);
  const spotOf = (e: PointerEvent): Spot => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  const sheet = () => {
    const r = canvas.getBoundingClientRect();
    return { width: r.width, height: r.height };
  };

  /* ---------- 姿勢的把手 ---------- */
  /** 姿勢庫的人偶（沒有踮腳）和畫面上的差多高 */
  const plain = (d: AvatarDoc): { s: Standing; up: number } | null => {
    const { worn, stand } = studio;
    if (!worn || !stand) return null;
    const s = standing({ ...d.pose, body: dollBody(worn.order.body) });
    return { s, up: (stand.place.hips.p.y - s.place.hips.p.y) * s.m.scale };
  };
  const spots = (d: AvatarDoc): { h: Handle; p: Vector3 }[] => {
    const v = plain(d);
    if (!v) return [];
    return HANDLES.map((h) => {
      const p = handlePoint(h, v.s.place, d.now.body.head / 100).applyMatrix4(v.s.matrix);
      p.y += v.up;
      return { h, p };
    });
  };
  let hot: Handle | null = null;

  const mark = () => {
    const v = viewNow();
    const d = tool.now();
    const ratio = canvas.width / Math.max(1, canvas.getBoundingClientRect().width);
    if (v.mode === 'pose')
      stage.setDots(
        spots(d).map(({ h, p }) => ({
          p,
          size: h === hot ? 20 : 14,
          color: h === hot ? ACCENT : SOFT,
        })),
        ratio,
      );
    else if (v.mode === 'hair' && v.tool === 'pick' && v.lock)
      stage.setDots(
        barber.knots(v.lock).map((p, i) => ({ p, size: i ? 17 : 11, color: i ? ACCENT : SOFT })),
        ratio,
      );
    else if (v.mode === 'hair' && v.tool === 'tie')
      stage.setDots(
        [
          ...barber.trace(v.grab).map((p) => ({ p, size: 9, color: ACCENT })),
          ...d.now.ties.filter(barber.holds).map((t) => ({
            p: barber.tieSpot(t),
            size: 19,
            color: t.id === v.knot ? ACCENT : SOFT,
          })),
        ],
        ratio,
      );
    else if (v.mode === 'hair' && v.tool === 'trinket')
      stage.setDots(
        d.now.trinkets.map((t) => ({
          p: barber.trinketAt(t),
          size: 15,
          color: t.id === v.trinket ? ACCENT : SOFT,
        })),
        ratio,
      );
    else stage.setDots([]);
  };
  /** 剪齊：沿著要剪的那條線畫一排點 */
  const line = (from: Spot, to: Spot) => {
    const ratio = canvas.width / Math.max(1, canvas.getBoundingClientRect().width);
    const { far } = stage.project(barber.world([0, 10, 1]));
    stage.setDots(
      Array.from({ length: 33 }, (_, i) => ({
        p: stage.unproject(
          from.x + ((to.x - from.x) * i) / 32,
          from.y + ((to.y - from.y) * i) / 32,
          far,
        ),
        size: 6,
        color: ACCENT,
      })),
      ratio,
    );
  };
  /** 差不多水平就當成水平 */
  const level = (from: Spot, to: Spot): Spot => {
    const s = sheet();
    const [dx, dy] = [(to.x - from.x) * s.width, (to.y - from.y) * s.height];
    return Math.abs(dy) < Math.abs(dx) * 0.18 ? { x: to.x, y: from.y } : to;
  };

  /* ---------- 手勢 ---------- */
  type Job =
    | { kind: 'pose'; id: number; grab: Grab; far: number; off: Vector3; up: number }
    | { kind: 'knot'; id: number; knot: number; last: Spot }
    | { kind: 'comb' | 'cut' | 'dye' | 'pluck'; id: number; last: Spot }
    | { kind: 'hold'; id: number; tool: HoldTool; last: Spot; timer: number }
    | { kind: 'add'; id: number; line: Spot[] }
    | { kind: 'grab'; id: number; last: Spot }
    | { kind: 'tie' | 'trinket'; id: number; what: string }
    | { kind: 'trim'; id: number; from: Spot; to: Spot };
  let job: Job | null = null;
  const fingers = new Set<number>();
  let queued: PointerEvent | null = null;
  let raf = 0;

  const near = (e: PointerEvent, list: readonly Vector3[]): number => {
    const s = sheet();
    const at = spotOf(e);
    const reach = e.pointerType === 'mouse' ? 14 : 26;
    let best = -1;
    let min = reach;
    list.forEach((p, i) => {
      const q = stage.project(p);
      const d = Math.hypot((q.x - at.x) * s.width, (q.y - at.y) * s.height);
      if (d < min) {
        min = d;
        best = i;
      }
    });
    return best;
  };
  const both = (id: string): string[] => (viewNow().twin ? [id, barber.twinOf(id)] : [id]);

  /** 開始：碰到東西時回傳 true（鏡頭就不轉） */
  const begin = (e: PointerEvent): boolean => {
    const v = viewNow();
    const d = tool.now();
    const at = spotOf(e);
    if (v.mode === 'pose') {
      const list = spots(d);
      const i = near(
        e,
        list.map((x) => x.p),
      );
      const x = list[i];
      const p = plain(d);
      if (!x || !p || !studio.worn) return false;
      const { far } = stage.project(x.p);
      hot = x.h;
      job = {
        kind: 'pose',
        id: e.pointerId,
        grab: grab({ ...d.pose, body: dollBody(studio.worn.order.body) }, x.h, {
          feet: true,
          hands: false,
        }),
        far,
        off: x.p.clone().sub(stage.unproject(at.x, at.y, far)),
        up: p.up,
      };
      return true;
    }
    if (v.mode !== 'hair') return false;
    if (v.tool === 'pick') {
      if (v.lock) {
        const i = near(e, barber.knots(v.lock));
        if (i > 0) {
          job = { kind: 'knot', id: e.pointerId, knot: i, last: at };
          return true;
        }
      }
      const id = barber.pick(at, sheet());
      if (id && id !== v.lock) {
        patchView({ lock: id });
        return true;
      }
      if (!id && v.lock) patchView({ lock: '' });
      return false;
    }
    if (v.tool === 'add') {
      job = { kind: 'add', id: e.pointerId, line: [at] };
      return true;
    }
    if (v.tool === 'trim') {
      job = { kind: 'trim', id: e.pointerId, from: at, to: at };
      return true;
    }
    if (v.tool === 'tie') {
      const ties = d.now.ties.filter(barber.holds);
      const t = ties[near(e, ties.map(barber.tieSpot))];
      if (t && !v.grab.length) {
        patchView({ knot: t.id });
        job = { kind: 'tie', id: e.pointerId, what: t.id };
        return true;
      }
      if (!barber.within(at, sheet(), v.brush).length) return false;
      job = { kind: 'grab', id: e.pointerId, last: at };
      step(e);
      return true;
    }
    if (v.tool === 'trinket') {
      const list = d.now.trinkets;
      let what = list[near(e, list.map(barber.trinketAt))]?.id ?? '';
      if (!what) {
        const spot = barber.perch(at, sheet());
        if (!spot || list.length >= MAX_TRINKETS) return false;
        tool.edit((x) => {
          const all = x.now.trinkets;
          what = freshId('p', all);
          const me: Trinket = { ...viewNow().charm, ...spot, id: what, turn: 0, pair: '' };
          all.push(me);
          /* 正中間的不用另外一個 */
          if (!viewNow().twin || Math.abs(spot.at[0]) < 1.2 || all.length >= MAX_TRINKETS) return;
          const pair = freshId('p', all);
          me.pair = pair;
          all.push({ ...me, ...barber.mirror(spot), id: pair, pair: what });
        });
      }
      patchView({ trinket: what });
      job = { kind: 'trinket', id: e.pointerId, what };
      return true;
    }
    if (isHold(v.tool)) {
      const j = { kind: 'hold' as const, id: e.pointerId, tool: v.tool, last: at, timer: 0 };
      let past = performance.now() - TICK;
      const work = () => {
        const now = viewNow();
        /* 照經過的時間算：慢的手機少跑幾次，力道還是一樣 */
        const t = performance.now();
        const late = Math.min(5, (t - past) / TICK);
        past = t;
        const opt = { pace: (now.force / 50) * late, flip: now.flip, twin: now.twin };
        tool.edit((x) => {
          barber.hold(x.now, j.tool, j.last, sheet(), now.brush, opt);
        });
      };
      /* 圓圈裡沒有頭髮：轉鏡頭 */
      const probe = structuredClone(d.now);
      const opt = { pace: 0.01, flip: false, twin: false };
      if (!barber.hold(probe, j.tool, at, sheet(), v.brush, opt)) return false;
      job = j;
      work();
      j.timer = window.setInterval(work, TICK);
      return true;
    }
    if (v.tool === 'dye' || v.tool === 'pluck') {
      /* 沒有點到頭髮：轉鏡頭 */
      if (!barber.pick(at, sheet())) return false;
    }
    job = { kind: v.tool, id: e.pointerId, last: at };
    if (v.tool === 'dye' || v.tool === 'pluck') step(e);
    return true;
  };
  const step = (e: PointerEvent) => {
    if (!job) return;
    const j = job;
    const at = spotOf(e);
    const v = viewNow();
    if (j.kind === 'pose') {
      const { worn } = studio;
      if (!worn) return;
      const to = stage.unproject(at.x, at.y, j.far).add(j.off);
      to.y -= j.up;
      const next = drag({ ...tool.now().pose, body: dollBody(worn.order.body) }, j.grab, to);
      tool.edit((d) => {
        d.pose = { ...next, pose: '', body: d.pose.body };
      });
    } else if (j.kind === 'knot') {
      const ids = both(v.lock);
      tool.edit((d) => {
        barber.pull(d.now, v.lock, j.knot, j.last, at);
        const [me, other] = ids;
        const m = me && d.now.edits[me]?.move;
        /* 另一邊照抄（左右相反） */
        if (other && m)
          d.now.edits[other] = {
            ...d.now.edits[other],
            move: m.map(([x, y, z]) => [-x || 0, y, z]),
          };
      });
      j.last = at;
    } else if (j.kind === 'comb') {
      tool.edit((d) => barber.comb(d.now, j.last, at, sheet(), v.brush, v.twin));
      j.last = at;
    } else if (j.kind === 'cut') {
      if (Math.hypot((at.x - j.last.x) * sheet().width, (at.y - j.last.y) * sheet().height) < 3)
        return;
      tool.edit((d) => {
        barber.cut(d.now, j.last, at, sheet(), v.twin);
      });
      j.last = at;
    } else if (j.kind === 'dye' || j.kind === 'pluck') {
      const id = barber.pick(at, sheet());
      if (!id) return;
      if (j.kind === 'dye') {
        if (tool.now().now.edits[id]?.color === v.dye) return;
        const ids = both(id);
        tool.edit((d) => editLock(d.now, ids, { color: v.dye }));
      } else {
        const ids = both(id).filter(Boolean);
        /* 自己加的刪掉會往前補號碼，所以從後面刪 */
        ids.sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
        tool.edit((d) => {
          for (const x of ids) pluck(d.now, x);
        });
        /* 拔頭髮一次一縷：要再點一次 */
        end(true);
      }
    } else if (j.kind === 'trim') {
      j.to = level(j.from, at);
      line(j.from, j.to);
    } else if (j.kind === 'grab') {
      const hit = barber.within(at, sheet(), v.brush);
      const old = new Set(v.grab);
      for (const id of hit)
        if (v.flip) old.delete(id);
        else old.add(id);
      if (old.size !== v.grab.length) {
        patchView({ grab: [...old], knot: '' });
        mark();
      }
    } else if (j.kind === 'tie') {
      tool.edit((d) => barber.moveTie(d.now, j.what, at, v.twin));
    } else if (j.kind === 'trinket') {
      const spot = barber.perch(at, sheet());
      if (!spot) return;
      tool.edit((d) => {
        const me = d.now.trinkets.find((t) => t.id === j.what);
        if (!me) return;
        Object.assign(me, spot);
        const other = v.twin && d.now.trinkets.find((t) => t.id === me.pair);
        if (other) Object.assign(other, barber.mirror(spot));
      });
    } else if (j.kind === 'hold') j.last = at;
    else if (j.kind === 'add') j.line.push(at);
  };
  const end = (done: boolean) => {
    const j = job;
    job = null;
    queued = null;
    if (!j) return;
    if (j.kind === 'hold') window.clearInterval(j.timer);
    if (j.kind === 'trim' && done) tool.edit((d) => void barber.trim(d.now, j.from, j.to));
    if (j.kind === 'add' && done) {
      let id = '';
      tool.edit((d) => {
        id = barber.grow(d.now, j.line, viewNow().twin);
      });
      if (id) patchView({ lock: id });
    }
    hot = null;
    tool.gesture.commit();
    stage.controls.enabled = true;
    mark();
  };
  const circle = (e: PointerEvent) => {
    const v = viewNow();
    const r = canvas.getBoundingClientRect();
    ring(
      v.mode === 'hair' && hasRing(v.tool) && (e.pointerType === 'mouse' || job)
        ? { x: e.clientX - r.left, y: e.clientY - r.top, r: v.brush }
        : null,
    );
  };

  const down = (e: PointerEvent) => {
    fingers.add(e.pointerId);
    if (fingers.size > 1) {
      /* 第二根手指：改成縮放鏡頭 */
      if (job) end(false);
      return;
    }
    if (e.button !== 0 || !studio.ready || viewNow().play) return;
    tool.gesture.begin();
    if (!begin(e)) {
      tool.gesture.commit();
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    stage.controls.enabled = false;
    canvas.focus({ preventScroll: true });
    if (job) canvas.setPointerCapture(e.pointerId);
    else {
      stage.controls.enabled = true;
      tool.gesture.commit();
    }
    mark();
  };
  const move = (e: PointerEvent) => {
    circle(e);
    if (!job) {
      if (viewNow().mode === 'pose' && e.pointerType === 'mouse' && !e.buttons) {
        const list = spots(tool.now());
        const h =
          list[
            near(
              e,
              list.map((x) => x.p),
            )
          ]?.h ?? null;
        if (h !== hot) {
          hot = h;
          mark();
        }
      }
      return;
    }
    if (e.pointerId !== job.id) return;
    e.stopImmediatePropagation();
    /* 一個畫面最多算一次；畫線與剪刀要每一點 */
    if (job.kind === 'add' || job.kind === 'cut') {
      step(e);
      return;
    }
    queued = e;
    raf ||= requestAnimationFrame(() => {
      raf = 0;
      if (queued) step(queued);
      queued = null;
    });
  };
  const up = (e: PointerEvent) => {
    fingers.delete(e.pointerId);
    if (!job || e.pointerId !== job.id) return;
    e.stopImmediatePropagation();
    if (queued) step(queued);
    end(e.type === 'pointerup');
  };
  const leave = () => ring(null);
  const on = { capture: true } as const;
  canvas.addEventListener('pointerdown', down, on);
  canvas.addEventListener('pointermove', move, on);
  canvas.addEventListener('pointerup', up, on);
  canvas.addEventListener('pointercancel', up, on);
  canvas.addEventListener('pointerleave', leave);
  return {
    mark,
    dispose() {
      cancelAnimationFrame(raf);
      if (job?.kind === 'hold') window.clearInterval(job.timer);
      canvas.removeEventListener('pointerdown', down, on);
      canvas.removeEventListener('pointermove', move, on);
      canvas.removeEventListener('pointerup', up, on);
      canvas.removeEventListener('pointercancel', up, on);
      canvas.removeEventListener('pointerleave', leave);
    },
  };
}
