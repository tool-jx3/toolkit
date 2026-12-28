/** 試放的畫面：按住蓄力、拖曳瞄準、放開發射 */

import { X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { project, type Vec3 } from '@/core/spellfx';
import { Button, Segmented, Stage } from '@/ui';
import { PAD_CLASS, sideOf, useWheelZoom } from '@/ui/CameraPad';
import { useOrbit } from './CameraPad';
import {
  aimAt,
  aimFor,
  type Beat,
  beatAt,
  castView,
  chargeBeat,
  clampAim,
  MAX_HOLD,
  powerOf,
  rangeOf,
  type Shot,
  shotLength,
  spanOf,
} from './cast';
import { type Pics, paintInto } from './clip';
import { type SkillDoc, tinted } from './model';
import { ACT_IDS, type Marks, type Outcome } from './rules';
import type { Speaker } from './sound/speaker';

export interface Fired extends Shot {
  aim: [number, number, number];
}
type Phase =
  | { kind: 'idle' }
  | { kind: 'charge'; pointer: number | 'key' }
  | { kind: 'fly'; shot: Fired; heard: boolean };
const MAX_SIDE = 960;
/** 畫得慢的時候放慢，不要跳過整段 */
const MAX_STEP = 0.1;

export function PlayPad({
  doc,
  pics,
  outcome,
  speaker,
  onFired,
}: {
  doc: SkillDoc & { marks: Marks };
  pics: Pics;
  outcome: Outcome;
  /** 已經載好整條時間軸的聲音 */
  speaker: Speaker;
  onFired: (shot: Fired) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pad = useRef<HTMLButtonElement>(null);
  const [mode, setMode] = useState<'cast' | 'turn'>('cast');
  /* 只有狀態換了才重畫 React；時間和瞄準都放在 ref */
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const range = useMemo(() => rangeOf(doc.spell, doc.marks)!, [doc.spell, doc.marks]);
  const spell = useMemo(() => tinted(doc.spell, doc.hue), [doc.spell, doc.hue]);
  const pointed = useRef<Vec3 | null>(null);
  /** 蓄力或發射到第幾秒 */
  const clock = useRef(0);
  const aimed = (): Vec3 => clampAim(range, pointed.current ?? aimFor(range, outcome), outcome);
  const turning = useRef<number | null>(null);
  const orbit = useOrbit();
  useWheelZoom(pad, orbit);
  const live = useRef({ doc, outcome, onFired });
  live.current = { doc, outcome, onFired };
  const size = Math.min(1, MAX_SIDE / Math.max(doc.width, doc.height));
  const [w, h] = [Math.round(doc.width * size), Math.round(doc.height * size)];

  const start = (pointer: number | 'key') => {
    if (phase.kind !== 'idle') return;
    speaker.wake();
    const [from, to] = spanOf(doc.marks, 'charge');
    speaker.play(from / doc.speed, {
      until: to / doc.speed,
      loop: true,
      volume: powerOf(range, 0).volume,
    });
    clock.current = 0;
    setPhase({ kind: 'charge', pointer });
  };
  const finish = (cancel: boolean) => {
    if (phase.kind !== 'charge') return;
    const hold = Math.min(MAX_HOLD, Math.max(0.1, clock.current));
    const [x, y, z] = aimed();
    const shot: Fired = { hold, outcome, cancel, aim: [x, y, z] };
    const [from, to] = spanOf(doc.marks, cancel ? 'cancel' : 'release');
    speaker.play(from / doc.speed, {
      until: to / doc.speed,
      volume: powerOf(range, hold).volume,
    });
    clock.current = 0;
    setPhase({ kind: 'fly', shot, heard: cancel });
    if (!cancel) onFired(shot);
  };
  const now = useRef({ finish });
  now.current = { finish };

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let last = '';
    let before = performance.now();
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const d = live.current.doc;
      const passed = performance.now();
      clock.current += Math.min(MAX_STEP, (passed - before) / 1000) * d.speed;
      before = passed;
      let beat: Beat | null = null;
      let to = live.current.outcome;
      let aim: Vec3 = clampAim(range, pointed.current ?? aimFor(range, to), to);
      if (phase.kind === 'charge') {
        beat = chargeBeat(range, d.marks!, clock.current);
        speaker.setVolume(powerOf(range, clock.current).volume);
      } else if (phase.kind === 'fly') {
        const { shot } = phase;
        const t = shot.hold + clock.current;
        const [from, until] = spanOf(d.marks!, 'release');
        if (!phase.heard && t >= shot.hold + until - from) {
          phase.heard = true;
          const [a, b] = spanOf(d.marks!, shot.outcome);
          speaker.play(a / d.speed, {
            until: b / d.speed,
            volume: powerOf(range, shot.hold).volume,
          });
        }
        if (t >= shotLength(d.marks!, shot)) {
          setPhase({ kind: 'idle' });
          return;
        }
        beat = beatAt(range, d.marks!, shot, t);
        ({ aim } = shot);
        to = shot.outcome;
      }
      /* 沒有在動時，鏡頭和瞄準都沒變就不用重畫 */
      const key = beat ? '' : JSON.stringify([d.camera, aim, to]);
      if (key && key === last) return;
      last = key;
      const view = beat ?? { act: 'charge' as const, time: 0, glow: 0, size: 1, near: 0 };
      const c = castView(spell, range, d.camera, aim, view, to, w, h);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (beat) {
        const { glow, time } = beat;
        paintInto(ctx, { spell, pics, fade: d.fade }, time, w, h, (vw, vh) => {
          const v = castView(spell, range, d.camera, aim, beat, to, vw, vh);
          return { view: v.view, cast: { from: v.from }, gain: glow };
        });
      }
      if (phase.kind !== 'fly') guide(ctx, c.world, aim, to, w, h);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, range, spell, speaker, pics, w, h]);
  /* 每一段先偷偷畫一次，第一次發射才不會卡住 */
  useEffect(() => {
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) return;
    const { marks, camera } = live.current.doc;
    const steps = ACT_IDS.flatMap((act) => {
      const [from, to] = spanOf(marks, act);
      return [0.1, 0.4, 0.7].map((u) => ({ act, time: from + (to - from) * u }));
    });
    let timer = setTimeout(function next() {
      const s = steps.shift();
      if (!s) return;
      const beat: Beat = { ...s, glow: 1, size: 1, near: 0 };
      paintInto(ctx, { spell, pics }, s.time, 64, 64, (vw, vh) => ({
        view: castView(spell, range, camera, aimFor(range, 'hit'), beat, 'hit', vw, vh).view,
      }));
      timer = setTimeout(next, 30);
    }, 60);
    return () => clearTimeout(timer);
  }, [spell, range, pics]);
  /* 蓄力時離開視窗就當作取消 */
  useEffect(() => {
    if (phase.kind !== 'charge') return;
    const stop = () => now.current.finish(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      stop();
    };
    window.addEventListener('blur', stop);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('blur', stop);
      window.removeEventListener('keydown', onKey);
    };
  }, [phase]);

  const point = (el: HTMLElement, x: number, y: number) => {
    const r = el.getBoundingClientRect();
    const view = castView(
      spell,
      range,
      doc.camera,
      aimed(),
      { act: 'charge', time: 0, glow: 1, size: 1, near: 0 },
      outcome,
      w,
      h,
    );
    pointed.current = aimAt(
      view.world,
      range,
      outcome,
      ((x - r.left) / r.width) * 2 - 1,
      1 - ((y - r.top) / r.height) * 2,
    );
  };
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Stage
        width={doc.width}
        height={doc.height}
        aria-label="試放"
        defaultBackground={{ kind: 'dark' }}
      >
        <canvas
          ref={canvas}
          width={w}
          height={h}
          data-testid="play-canvas"
          className="block size-full"
        />
        <button
          ref={pad}
          type="button"
          data-testid="play-pad"
          data-phase={phase.kind}
          aria-label="試放：按住蓄力，拖曳瞄準，放開發射；也可以按住空白鍵"
          className={`${PAD_CLASS} ${mode === 'turn' ? 'cursor-grab' : 'cursor-crosshair'}`}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            const turn = mode === 'turn' || e.button === 2;
            if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            if (turn) {
              turning.current = e.pointerId;
              orbit.down(e.pointerId, e.clientX, e.clientY);
              return;
            }
            point(e.currentTarget, e.clientX, e.clientY);
            start(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (orbit.active())
              orbit.move(e.pointerId, e.clientX, e.clientY, sideOf(e.currentTarget), e.shiftKey);
            else if (mode === 'cast') point(e.currentTarget, e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            orbit.up(e.pointerId);
            if (phase.kind === 'charge' && phase.pointer === e.pointerId) finish(false);
          }}
          onPointerCancel={(e) => {
            orbit.up(e.pointerId);
            if (phase.kind === 'charge' && phase.pointer === e.pointerId) finish(true);
          }}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              e.stopPropagation();
              if (!e.repeat) start('key');
            } else orbit.key(e);
          }}
          onKeyUp={(e) => {
            if (e.key !== ' ' && e.key !== 'Enter') return;
            e.preventDefault();
            if (phase.kind === 'charge' && phase.pointer === 'key') finish(false);
          }}
        />
      </Stage>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented<'cast' | 'turn'>
          aria-label="拖曳時"
          size="sm"
          value={mode}
          onValueChange={setMode}
          options={[
            { value: 'cast', label: '發射' },
            { value: 'turn', label: '轉鏡頭' },
          ]}
        />
        <p className="m-0 min-w-0 flex-1 text-sm text-muted" aria-live="polite">
          {phase.kind === 'charge'
            ? '蓄力中，放開就發射。'
            : phase.kind === 'fly'
              ? '發射了。'
              : mode === 'turn'
                ? '拖曳轉鏡頭，切回「發射」再試放。'
                : '按住畫面蓄力，拖曳瞄準，放開發射。'}
        </p>
        {phase.kind === 'charge' && (
          <Button size="sm" icon={<X />} onPointerDown={() => finish(true)}>
            取消
          </Button>
        )}
      </div>
    </div>
  );
}
/** 瞄準的線與落點 */
function guide(
  ctx: CanvasRenderingContext2D,
  world: Parameters<typeof project>[0],
  aim: Vec3,
  outcome: Outcome,
  w: number,
  h: number,
) {
  const path = (points: readonly Vec3[], close = false) => {
    ctx.beginPath();
    let open = false;
    for (const p of points) {
      const q = project(world, p);
      if (!q) continue;
      const x = ((q[0] + 1) / 2) * w;
      const y = ((1 - q[1]) / 2) * h;
      if (open) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
      open = true;
    }
    if (close) ctx.closePath();
  };
  const unit = Math.max(w, h) / 500;
  const stroke = (dash: number[]) => {
    ctx.setLineDash(dash);
    ctx.lineWidth = 3.4 * unit;
    ctx.strokeStyle = 'rgba(0,0,0,.45)';
    ctx.stroke();
    ctx.lineWidth = 1.5 * unit;
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.stroke();
  };
  ctx.save();
  path([
    [0, 0, 0],
    [aim[0], aim[1], aim[2]],
  ]);
  stroke([7 * unit, 7 * unit]);
  const ring = (r: number): Vec3[] =>
    Array.from({ length: 40 }, (_, i) => {
      const a = (i * Math.PI) / 20;
      const [c, s] = [Math.cos(a) * r, Math.sin(a) * r];
      return outcome === 'ground'
        ? [aim[0] + c, aim[1] + s, aim[2]]
        : [aim[0], aim[1] + c, aim[2] + s];
    });
  for (const r of [26, 5]) {
    path(ring(r), true);
    stroke([]);
  }
  ctx.restore();
}
