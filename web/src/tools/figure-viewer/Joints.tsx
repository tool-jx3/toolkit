/** 對關節時疊在預覽上的點和線（規格 3.10）：拖點、用方向鍵微調 */
import { Bone } from 'lucide-react';
import { type KeyboardEvent, useEffect, useRef } from 'react';
import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import { Button } from '@/ui';
import { LINES, POINT_LABEL, POINTS, type PointId, type Points } from './fit/joints';
import { install, movePoint, touch } from './placing';
import { live, useLive } from './session';
import type { FigureStage } from './stage';

/** 手指按得到的範圍 */
const NEAR = 26;
const spot = (stage: FigureStage, p: Points['head'], v: Vector3): Vector3 =>
  v.set(...p).project(stage.view.camera);
/** 正面、背面：只看得出左右上下，前後要另外算 */
const facing = (stage: FigureStage): boolean => {
  const { yaw, pitch } = stage.getLook();
  return Math.abs(Math.sin((yaw * Math.PI) / 180)) < 0.4 && Math.abs(pitch) < 30;
};

function grip(stage: FigureStage, canvas: HTMLCanvasElement, e: PointerEvent): boolean {
  const { placing } = live();
  if (!placing?.points) return false;
  const box = canvas.getBoundingClientRect();
  const v = new Vector3();
  const on = (p: PointerEvent) => new Vector2(p.clientX - box.left, p.clientY - box.top);
  const at = on(e);
  let id: PointId | null = null;
  let best = NEAR;
  const from = new Vector2();
  for (const one of POINTS) {
    spot(stage, placing.points[one], v);
    const p = new Vector2(((v.x + 1) / 2) * box.width, ((1 - v.y) / 2) * box.height);
    const d = p.distanceTo(at);
    if (d >= best) continue;
    best = d;
    id = one;
    from.copy(p);
  }
  if (!id) return false;
  const held = id;
  touch(held);
  const { camera } = stage.view;
  const plane = new Plane().setFromNormalAndCoplanarPoint(
    camera.getWorldDirection(new Vector3()),
    new Vector3(...placing.points[held]),
  );
  const front = facing(stage);
  /* 照手指移動多少搬，點才不會跳到手指底下 */
  const off = from.sub(at);
  const ray = new Raycaster();
  const move = (p: PointerEvent) => {
    if (p.pointerId !== e.pointerId) return;
    const to = on(p).add(off);
    ray.setFromCamera(new Vector2((to.x / box.width) * 2 - 1, 1 - (to.y / box.height) * 2), camera);
    const hit = ray.ray.intersectPlane(plane, v);
    if (hit) movePoint(held, [hit.x, hit.y, hit.z], front);
  };
  const end = (p: PointerEvent) => {
    if (p.pointerId !== e.pointerId) return;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  return true;
}

export function Joints({ stage }: { stage: FigureStage }) {
  const points = useLive((s) => s.placing?.points ?? null);
  const at = useLive((s) => s.placing?.at ?? null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = stage.view.canvas;
    const press = (e: PointerEvent) => grip(stage, canvas, e);
    stage.onPress = press;
    return () => {
      if (stage.onPress === press) stage.onPress = null;
    };
  }, [stage]);

  /* 手機上「裝上骨架」在預覽下面很遠的地方：開始對的時候捲回預覽 */
  useEffect(() => {
    const { canvas } = stage.view;
    const { top, bottom } = canvas.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight)
      canvas.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [stage]);

  /* 鏡頭轉了、點搬了：每一格對一次位置 */
  useEffect(() => {
    if (!points) return;
    const v = new Vector3();
    let seen = '';
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const el = box.current;
      if (!el) return;
      const where = new Map(
        POINTS.map((id) => {
          spot(stage, points[id], v);
          return [id, [(v.x + 1) * 50, (1 - v.y) * 50]] as const;
        }),
      );
      const now = [...where.values()]
        .flat()
        .map((n) => n.toFixed(2))
        .join();
      if (now === seen) return;
      seen = now;
      for (const b of el.querySelectorAll<HTMLElement>('[data-joint]')) {
        const [x, y] = where.get(b.dataset.joint as PointId)!;
        b.style.left = `${x}%`;
        b.style.top = `${y}%`;
      }
      el.querySelectorAll<SVGLineElement>('line').forEach((l) => {
        const [a, b] = [where.get(l.dataset.a as PointId)!, where.get(l.dataset.b as PointId)!];
        l.setAttribute('x1', `${a[0]}%`);
        l.setAttribute('y1', `${a[1]}%`);
        l.setAttribute('x2', `${b[0]}%`);
        l.setAttribute('y2', `${b[1]}%`);
      });
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [stage, points]);

  if (!points) return null;
  const nudge = (id: PointId) => (e: KeyboardEvent) => {
    const step = e.shiftKey ? 0.02 : 0.004;
    const [x, y] =
      { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key] ?? [];
    if (x === undefined || y === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    const { matrixWorld } = stage.view.camera;
    const p = new Vector3(...points[id])
      .addScaledVector(new Vector3().setFromMatrixColumn(matrixWorld, 0), x * step)
      .addScaledVector(new Vector3().setFromMatrixColumn(matrixWorld, 1), y * step);
    movePoint(id, [p.x, p.y, p.z], facing(stage));
  };
  return (
    <div ref={box} className="absolute inset-0" data-testid="joints">
      <svg className="absolute inset-0 size-full" aria-hidden>
        {LINES.map(([a, b]) => (
          <g key={`${a}${b}`}>
            <line data-a={a} data-b={b} stroke="#fff" strokeWidth={5} strokeOpacity={0.75} />
            <line data-a={a} data-b={b} stroke="var(--accent)" strokeWidth={2} />
          </g>
        ))}
      </svg>
      {POINTS.map((id) => (
        <button
          key={id}
          type="button"
          data-joint={id}
          aria-label={`${POINT_LABEL[id]}：用方向鍵移動`}
          aria-pressed={at === id}
          onFocus={() => touch(id)}
          onKeyDown={nudge(id)}
          className="focus-visible:focus-ring absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-accent shadow-1 aria-pressed:size-5 aria-pressed:bg-danger"
        />
      ))}
      <Button
        variant="primary"
        size="sm"
        icon={<Bone />}
        className="absolute right-2 bottom-2 lg:hidden"
        onClick={install}
      >
        對好了，裝上去
      </Button>
      {at ? (
        <span className="absolute top-2 left-2 rounded-sm bg-surface px-2 py-1 text-sm shadow-1">
          {POINT_LABEL[at]}
        </span>
      ) : null}
    </div>
  );
}
