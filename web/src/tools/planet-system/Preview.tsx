/** 預覽：恆星系的畫面、飛去哪一顆、時間、站在地面，下面是那一顆的資料。 */
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Mountain,
  Orbit,
  Pause,
  Play,
  Plus,
  Rocket,
} from 'lucide-react';
import { type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fontFamilyCss } from '@/core/fonts';
import type { Picture } from '@/core/vector';
import { Button, Field, IconButton, Notice, Select, Slider, useToast } from '@/ui';
import { PictureStage } from '@/ui/DocToolShell';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { Viewport3D } from '@/ui/Viewport3D';
import { aboutAll, targets } from './about';
import type { Mark } from './engine';
import { skyEngine } from './engine';
import { type LabelBox, labelKit } from './labels';
import { aspectOf, assets, type SystemDoc, systemOf, tool } from './model';
import { orbitKit } from './orbits';
import { pilotKit } from './pilot';
import {
  getShip,
  isCalm,
  lease,
  leave,
  patchView,
  type Ship,
  setShip,
  stand,
  useView,
  viewNow,
  visit,
} from './session';
import { shaderKit } from './shaders';
import { ALL, S, SPEEDS } from './strings';

const kindOf = (d: SystemDoc, id: string): 'star' | 'body' | 'all' =>
  d.stars.some((s) => s.id === id) ? 'star' : d.bodies.some((b) => b.id === id) ? 'body' : 'all';

function InfoCard() {
  const d = tool.use((v) => v);
  const at = useView((s) => s.data.at);
  const about = useMemo(() => aboutAll(d).list.find((a) => a.id === at) ?? null, [d, at]);
  return (
    <section
      aria-label="資料"
      data-testid="planet-info"
      className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-surface p-4"
    >
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
        <h2 className="m-0 min-w-0 break-words text-lg">
          {about ? about.name : d.title || S.name}
        </h2>
        <span className="text-sm text-muted">
          {about
            ? `${about.sub}${about.secret ? '；只有自己看得到' : ''}`
            : `${d.stars.length} 顆恆星、${d.bodies.length} 個天體`}
        </span>
      </div>
      {(about ? about.note : d.intro) ? (
        <p className="m-0 whitespace-pre-line break-words text-sm">
          {about ? about.note : d.intro}
        </p>
      ) : null}
      {about ? (
        <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
          {about.facts.slice(1).map((f) => (
            <div key={f.k} className="contents">
              <dt className="text-muted">{f.k}</dt>
              <dd className="m-0 break-words">{f.v}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}

const clockText = (h: number) => {
  const m = Math.round(h * 60) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
function GroundBar() {
  const [hour, setHour] = useState(() => getShip()?.pilot.hour() ?? 12);
  useEffect(() => {
    const t = window.setInterval(() => setHour(getShip()?.pilot.hour() ?? 12), 400);
    return () => window.clearInterval(t);
  }, []);
  return (
    <Field label={`時刻 ${clockText(hour)}`} hint="12 點太陽最高，0 點是半夜。">
      <Slider
        min={0}
        max={24}
        step={0.1}
        value={Math.round(hour * 10) / 10}
        onChange={(v) => {
          getShip()?.pilot.setHour(v);
          getShip()?.redraw();
          setHour(v % 24);
        }}
      />
    </Field>
  );
}

export function Preview({ card }: { card: Picture | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const d = tool.use((v) => v);
  const view = useView((s) => s.data);
  const toast = useToast();
  const [webgl, setWebgl] = useState(true);
  /* 顯示卡把畫布收走又還回來時，整個重做一次 */
  const [round, setRound] = useState(0);
  const isCard = card !== null;
  const hidden = useRef(isCard);
  hidden.current = isCard;
  const aspect = aspectOf(d.aspect);

  // biome-ignore lint/correctness/useExhaustiveDependencies: round 只用來重做一次
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const orbits = orbitKit();
    const gl = document.createElement('canvas');
    let ship: Ship;
    let dirty = true;
    const kit = pilotKit();
    try {
      ship = {
        engine: skyEngine(gl, orbits, shaderKit()),
        pilot: kit.create(orbits, isCalm),
        labels: labelKit(),
        redraw: () => {
          dirty = true;
        },
      };
    } catch {
      setWebgl(false);
      return;
    }
    const { engine, pilot, labels } = ship;
    const sys = systemOf(tool.now());
    engine.setSystem(sys);
    pilot.setSystem(sys);
    pilot.setScale(tool.now().scale);
    pilot.setAspect(aspectOf(tool.now().aspect));
    pilot.go(viewNow().at, true);
    patchView({ ground: false });
    setShip(ship);
    const lost = (e: Event) => e.preventDefault();
    const back = () => setRound((n) => n + 1);
    gl.addEventListener('webglcontextlost', lost);
    gl.addEventListener('webglcontextrestored', back);

    let marks: Mark[] = [];
    let boxes: LabelBox[] = [];
    const off = kit.steer(el, pilot, {
      changed: () => {
        dirty = true;
      },
      tap: (x, y, twice) => {
        const at = pilot.cam.at;
        if (twice && !pilot.cam.ground) {
          const hit = engine.touch(x, y, pilot.shot(tool.now()));
          if (hit?.id === at && pilot.canStand(at)) {
            stand(hit.lat, hit.lon);
            return;
          }
        }
        const reach = 16 * (el.width / Math.max(1, el.clientWidth));
        const m = labels.pick(marks, boxes, x, y, el.width, el.height, reach);
        if (m && m.id !== at) visit(m.id, kindOf(tool.now(), m.id));
      },
    });
    const watch = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      if (r.width < 2) return;
      const k = Math.min(Math.min(2, devicePixelRatio || 1), 1900 / Math.max(r.width, r.height));
      el.width = Math.round(r.width * k);
      el.height = Math.round(r.height * k);
      dirty = true;
    });
    watch.observe(el);

    let raf = 0;
    let last = 0;
    let sharp = 1;
    let still = 0;
    let count = 0;
    let slow = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const real = last ? (now - last) / 1000 : 0;
      last = now;
      if (hidden.current || lease.busy || el.width < 2) return;
      const v = viewNow();
      pilot.speed = v.play ? v.speed : 0;
      pilot.auto = v.auto;
      const moving = pilot.step(Math.min(0.12, real));
      if (moving || dirty) still = 0;
      /* 停下來之後補一張清楚的 */ else if (sharp < 1 && ++still === 12) dirty = true;
      if (!moving && !dirty && !engine.busy) return;
      const fine = moving || still < 12 ? sharp : 1;
      dirty = false;
      const doc = tool.now();
      const shot = pilot.shot(doc);
      engine.resize(el.width * fine, el.height * fine);
      engine.render(shot);
      ctx.drawImage(gl, 0, 0, el.width, el.height);
      marks = engine.marks(shot);
      boxes = doc.names
        ? labels.draw(ctx, el.width, el.height, marks, {
            weight: doc.font.weight,
            family: fontFamilyCss(doc.font.family),
            size: doc.nameSize,
            focus: shot.cam.at,
          })
        : [];
      /* 畫不動的裝置：先降低細緻度，還是太慢就停住時間 */
      if (moving && count >= 0 && ++count > 6) {
        slow += real;
        if (count === 22) {
          const each = slow / 16;
          slow = 0;
          count = 0;
          if (each > 0.05 && sharp > 0.4) sharp *= 0.7;
          else if (each > 0.16 && (v.play || v.auto)) {
            count = -1;
            patchView({ play: false, auto: false });
            toast({ title: S.slow });
          }
        }
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      off();
      watch.disconnect();
      gl.removeEventListener('webglcontextlost', lost);
      gl.removeEventListener('webglcontextrestored', back);
      setShip(null);
      engine.dispose();
    };
  }, [toast, round]);

  const { stars, gap, bodies, backdrop } = d;
  // biome-ignore lint/correctness/useExhaustiveDependencies: 重做之後要再給一次
  useEffect(() => {
    const ship = getShip();
    if (!ship) return;
    const sys = systemOf({ stars, gap, bodies, backdrop });
    ship.engine.setSystem(sys);
    ship.pilot.setSystem(sys);
    if (viewNow().at !== 'all' && !sys.bodies.some((b) => b.id === viewNow().at))
      patchView({ at: 'all', ground: false });
    ship.redraw();
  }, [stars, gap, bodies, backdrop, round]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 重做之後要再給一次
  useEffect(() => {
    const ship = getShip();
    ship?.pilot.setScale(d.scale);
    ship?.pilot.setAspect(aspect);
    ship?.redraw();
  }, [d.scale, aspect, d.orbits, d.names, d.fill, d.nameSize, d.font, isCard, round]);

  /* 自己的地圖 */
  const maps = JSON.stringify(bodies.map((b) => [b.id, b.map?.id ?? '']));
  // biome-ignore lint/correctness/useExhaustiveDependencies: 重做之後要再給一次
  useEffect(() => {
    let live = true;
    for (const [id, map] of JSON.parse(maps) as [string, string][]) {
      if (!map) {
        getShip()?.engine.setMap(id, null);
        continue;
      }
      void assets
        .bitmap(map)
        .then((bmp) => {
          if (!live || !bmp) return;
          getShip()?.engine.setMap(id, bmp);
          getShip()?.redraw();
        })
        .catch(() => undefined);
    }
    return () => {
      live = false;
    };
  }, [maps, round]);
  const words =
    [...stars, ...bodies].map((b) => b.name).join('') +
    bodies.flatMap((b) => b.spots.map((s) => s.name)).join('');
  const fonts = usePictureFonts([[d.font.family, d.font.weight]], words);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 字型載好要重畫
  useEffect(() => getShip()?.redraw(), [fonts]);

  const act = useCallback((run: (p: Ship['pilot']) => void) => {
    const ship = getShip();
    if (!ship) return;
    run(ship.pilot);
    ship.redraw();
  }, []);
  const list = targets(d);
  const step = (by: number) => {
    const i = Math.max(
      0,
      list.findIndex((t) => t.value === view.at),
    );
    const id = list[(i + by + list.length) % list.length].value;
    visit(id, kindOf(d, id));
  };
  const keys = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const map: Record<string, (p: Ship['pilot']) => void> = {
      ArrowLeft: (p) => p.drag(24, 0, 600),
      ArrowRight: (p) => p.drag(-24, 0, 600),
      ArrowUp: (p) => p.drag(0, 24, 600),
      ArrowDown: (p) => p.drag(0, -24, 600),
      '+': (p) => p.zoom(1.15),
      '=': (p) => p.zoom(1.15),
      '-': (p) => p.zoom(1 / 1.15),
    };
    const run = map[e.key];
    if (!run) return;
    e.preventDefault();
    act(run);
  };

  if (!webgl) return <Notice tone="warning">{S.noWebgl}</Notice>;
  const landable = bodies.some((b) => b.id === view.at && b.type === 'world');
  return (
    <>
      {card && (
        <PictureStage
          picture={card}
          label={`星系圖卡：${d.title}`}
          testId="planet-card"
          maxViewportHeight="min(74dvh, 760px)"
        />
      )}
      {/* 圖卡的圖也是這個引擎拍的，所以只藏起來、不拿掉 */}
      <div className={isCard ? 'hidden' : 'flex min-w-0 flex-col gap-3'}>
        <Viewport3D
          canvasRef={canvas}
          aspect={aspect}
          background="#04060d"
          maxViewportHeight="min(70dvh, 720px)"
          canvasLabel={S.canvas}
          canvasProps={{ tabIndex: 0, 'data-testid': 'planet-canvas', onKeyDown: keys }}
          toolbar={
            <>
              <IconButton
                size="sm"
                label="上一顆"
                icon={<ChevronLeft />}
                onClick={() => step(-1)}
              />
              <div className="w-40 min-w-0">
                <Select
                  aria-label="看著哪一顆"
                  value={list.some((t) => t.value === view.at) ? view.at : 'all'}
                  onValueChange={(id) => visit(id, kindOf(d, id))}
                  options={list}
                  data-testid="planet-target"
                />
              </div>
              <IconButton
                size="sm"
                label="下一顆"
                icon={<ChevronRight />}
                onClick={() => step(1)}
              />
              {view.at !== 'all' && (
                <Button size="sm" onClick={() => visit('all', 'all')}>
                  {ALL}
                </Button>
              )}
              {landable && (
                <Button
                  size="sm"
                  variant="primary"
                  icon={view.ground ? <Rocket /> : <Mountain />}
                  onClick={() => (view.ground ? leave() : stand())}
                >
                  {view.ground ? S.player.leave : S.player.stand}
                </Button>
              )}
              <span className="flex-1" />
              <IconButton
                size="sm"
                label="拉遠"
                icon={<Minus />}
                onClick={() => act((p) => p.zoom(0.8))}
              />
              <IconButton
                size="sm"
                label="拉近"
                icon={<Plus />}
                onClick={() => act((p) => p.zoom(1.25))}
              />
            </>
          }
          footer={
            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  icon={view.play ? <Pause /> : <Play />}
                  onClick={() => patchView({ play: !view.play })}
                >
                  {view.play ? '停住時間' : '播放時間'}
                </Button>
                <div className="w-36">
                  <Select
                    aria-label="時間多快"
                    value={String(view.speed)}
                    onValueChange={(v) => patchView({ speed: Number(v), play: true })}
                    options={SPEEDS.map((s) => ({
                      value: String(s.value),
                      label: `1 秒 ${s.label}`,
                    }))}
                  />
                </div>
                <Button
                  size="sm"
                  icon={<Orbit />}
                  pressed={view.auto}
                  onClick={() => patchView({ auto: !view.auto })}
                >
                  鏡頭慢慢繞
                </Button>
              </div>
              {view.ground && <GroundBar />}
              <p className="m-0 text-xs text-muted">{view.ground ? S.groundHint : S.hint}</p>
            </div>
          }
        />
        <InfoCard />
      </div>
    </>
  );
}
