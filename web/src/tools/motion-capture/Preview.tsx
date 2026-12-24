/** 預覽：轉鏡頭、播放、角落放原來的影片對照 */
import { Film as FilmIcon, Minus, Plus, Scan } from 'lucide-react';
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ANGLES, angleOf, nearAngle } from '@/core/doll/angles';
import { aspectOf } from '@/core/doll/doc';
import { FOV, KINDS, type MapKind } from '@/core/doll/stage';
import {
  Button,
  Chips,
  IconButton,
  Notice,
  type Playback,
  Segmented,
  Transport,
  usePlaybackFrame,
} from '@/ui';
import { Viewport3D } from '@/ui/Viewport3D';
import type { Actor } from './actor';
import { createDollActor } from './actor';
import { frame, look, offsetBy } from './camera';
import { tool } from './model';
import { live, patchLive, patchView, useLive, useView, viewNow } from './session';
import { ANGLE_LABEL, KIND_LABEL, S } from './strings';
import { type Motion, momentOf, playLength } from './useMotion';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** 原來的影片：跟著動作的時間播 */
function Compare({ playback, speed }: { playback: Playback; speed: number }) {
  const el = useRef<HTMLVideoElement>(null);
  const film = useLive((s) => s.film);
  const from = useLive((s) => s.filmStart);
  const start = tool.use((d) => d.start);
  const mirror = tool.use((d) => d.mirror);
  const { playing, clock, rate } = playback;
  const at = (t: number) => from + start + t * speed;
  usePlaybackFrame(clock, (t) => {
    const v = el.current;
    if (!v?.duration) return;
    const want = Math.min(v.duration - 0.01, at(t));
    /* 播放中只有差太多才跳：一直跳會很卡 */
    if (Math.abs(v.currentTime - want) > (playing ? 0.18 : 0.01) && !v.seeking)
      v.currentTime = want;
  });
  useEffect(() => {
    const v = el.current;
    if (!v) return;
    v.playbackRate = clamp(speed * rate, 0.0625, 16);
    if (playing) void v.play().catch(() => undefined);
    else v.pause();
  }, [playing, speed, rate]);
  if (!film) return null;
  return (
    <video
      ref={el}
      src={film.url}
      muted
      playsInline
      aria-label="原來的影片"
      data-testid="compare"
      className={`absolute top-2 left-2 block max-h-[30%] max-w-[27%] rounded-sm border border-border bg-black shadow-1 ${mirror ? '-scale-x-100' : ''}`}
      onLoadedData={(e) => {
        e.currentTarget.currentTime = at(clock.time);
        if (playing) void e.currentTarget.play().catch(() => undefined);
      }}
    />
  );
}

export function Preview({ motion, playback }: { motion: Motion; playback: Playback }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const d = tool.use((v) => v);
  const view = useView((s) => s.data);
  const actor = useLive((s) => s.actor);
  const character = useLive((s) => s.character);
  const vrmError = useLive((s) => s.vrmError);
  const exporting = useLive((s) => s.exporting);
  const capturing = useLive((s) => s.capturing);
  const hasFilm = useLive((s) => !!s.film && !!d.take && s.filmTake === d.take.id);
  const [webgl, setWebgl] = useState(true);
  const aspect = aspectOf(d.aspect);
  const { clip } = motion;
  const who = d.actor === 'vrm' && character?.id === d.vrm?.id ? character : null;
  const kind = d.actor === 'vrm' ? 'doll' : view.kind;
  /* 換角色時整個畫布重做：兩種角色的畫法不同，不能共用一個畫布 */
  const stageKey = d.actor === 'vrm' ? `vrm-${who?.id ?? 'wait'}` : 'doll';

  const now = useRef({ clip, d });
  now.current = { clip, d };
  const spotNow = useRef<[number, number]>([0, 0]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: 只在換角色時重做
  useEffect(() => {
    const el = canvas.current;
    if (!el || (d.actor === 'vrm' && !who)) return;
    let made: Actor | null = null;
    let gone = false;
    let timer = 0;
    let watch: ResizeObserver | null = null;
    (async () => {
      const a = who ? (await import('./vrm')).createVrmActor(el, who.who) : createDollActor(el);
      if (gone) return a.dispose();
      made = a;
      a.onLook = (l) => {
        window.clearTimeout(timer);
        const at = spotNow.current;
        timer = window.setTimeout(
          () => patchView({ look: viewNow().follow ? offsetBy(l, at, -1) : l }),
          200,
        );
      };
      const resize = () => {
        const r = el.getBoundingClientRect();
        if (r.width < 2) return;
        const k = Math.min(
          Math.min(2, window.devicePixelRatio || 1),
          1400 / Math.max(r.width, r.height),
        );
        a.resize(Math.round(r.width * k), Math.round(r.height * k));
      };
      watch = new ResizeObserver(resize);
      watch.observe(el);
      resize();
      patchLive({ actor: a });
      const kept = viewNow().look;
      if (kept) a.setLook(kept);
      else frame(now.current.clip);
    })().catch(() => setWebgl(false));
    return () => {
      gone = true;
      window.clearTimeout(timer);
      watch?.disconnect();
      if (made) {
        if (live().actor === made) patchLive({ actor: null });
        made.dispose();
      }
    };
  }, [stageKey]);

  /* 換比例時重新取景，人才不會跑出去 */
  const shape = useRef(d.aspect);
  useEffect(() => {
    if (shape.current === d.aspect) return;
    shape.current = d.aspect;
    frame(now.current.clip);
  }, [d.aspect]);

  const length = playLength(clip, d);
  const draw = useMemo(
    () => (t: number) => {
      if (!actor || exporting || capturing) return;
      const moment = momentOf(clip, d, t);
      const at = actor.spot(d, moment);
      spotNow.current = at;
      if (view.follow && view.look) actor.setLook(offsetBy(view.look, at, 1));
      actor.draw({ moment, time: t, loop: d.loop ? length : 0, doc: d, kind });
    },
    [actor, clip, d, exporting, capturing, kind, length, view.follow, view.look],
  );
  usePlaybackFrame(playback.clock, draw);

  const spin = (yaw: number, pitch: number) => {
    const l = viewNow().look;
    if (l)
      look({ ...l, yaw: l.yaw + yaw, pitch: clamp(l.pitch + pitch, -88, 88) }, spotNow.current);
  };
  const zoom = (k: number) => {
    const l = viewNow().look;
    if (l) look({ ...l, far: clamp(l.far / k, 15, 1800) }, spotNow.current);
  };
  const keys = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const big = e.shiftKey ? 3 : 1;
    const run = {
      ArrowLeft: () => spin(-5 * big, 0),
      ArrowRight: () => spin(5 * big, 0),
      ArrowUp: () => spin(0, 4 * big),
      ArrowDown: () => spin(0, -4 * big),
      '+': () => zoom(1.12),
      '=': () => zoom(1.12),
      '-': () => zoom(1 / 1.12),
    }[e.key];
    if (!run) return;
    e.preventDefault();
    run();
  };

  if (!webgl) return <Notice tone="warning">{S.noWebgl}</Notice>;
  const busy = exporting
    ? '匯出中…'
    : d.actor === 'vrm' && !who && !vrmError
      ? '正在讀角色…'
      : motion.busy && !motion.full
        ? '正在整理動作…'
        : null;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Viewport3D
        key={stageKey}
        canvasRef={canvas}
        aspect={aspect}
        background={d.backdrop && kind === 'doll' ? d.background : null}
        maxViewportHeight="min(64dvh, 720px)"
        canvasLabel={S.canvas}
        busy={busy}
        busyDelay={150}
        layer={
          hasFilm && view.compare ? (
            <Compare playback={playback} speed={d.speed / 100} />
          ) : undefined
        }
        overlay={
          vrmError && d.actor === 'vrm' ? <Notice tone="danger">{vrmError}</Notice> : undefined
        }
        canvasProps={{
          tabIndex: 0,
          'data-testid': 'motion-canvas',
          'data-actor': d.actor,
          onKeyDown: keys,
          onContextMenu: (e) => e.preventDefault(),
        }}
        toolbar={
          <>
            {d.actor === 'doll' ? (
              <Segmented<MapKind>
                size="sm"
                aria-label="看哪一種圖"
                value={view.kind}
                onValueChange={(k) => patchView({ kind: k })}
                options={KINDS.map((value) => ({ value, label: KIND_LABEL[value] }))}
              />
            ) : null}
            {hasFilm ? (
              <Button
                size="sm"
                icon={<FilmIcon />}
                pressed={view.compare}
                onClick={() => patchView({ compare: !view.compare })}
              >
                對照影片
              </Button>
            ) : null}
            <span className="flex-1" />
            <IconButton size="sm" label="拉遠" icon={<Minus />} onClick={() => zoom(1 / 1.2)} />
            <IconButton size="sm" label="拉近" icon={<Plus />} onClick={() => zoom(1.2)} />
            <IconButton
              size="sm"
              label="整段剛好放進畫面"
              icon={<Scan />}
              onClick={() => frame(clip)}
            />
          </>
        }
        footer={
          <Chips
            aria-label="角度"
            items={ANGLES.map((a) => ({ value: a.id, label: ANGLE_LABEL[a.id] }))}
            value={nearAngle(view.look)}
            onPick={(id) => {
              const same = nearAngle(view.look) === id;
              /* 再按一次＝換另一邊 */
              const a = angleOf(
                id as (typeof ANGLES)[number]['id'],
                same && (view.look?.yaw ?? 0) > 0,
              );
              if (a) frame(clip, { ...a, fov: view.look?.fov ?? FOV });
            }}
          />
        }
      />
      <Transport {...playback} fps={clip.fps} onLoopChange={undefined} />
      {motion.error ? <Notice tone="danger">{motion.error}</Notice> : null}
    </div>
  );
}
