/** 預覽：轉鏡頭、播放、抓住身體拉 */
import { Minus, Plus, Scan } from 'lucide-react';
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ANGLES, angleOf, nearAngle } from '@/core/doll/angles';
import { aspectOf } from '@/core/doll/doc';
import { CROPS, type Crop, FOV } from '@/core/doll/stage';
import {
  Chips,
  IconButton,
  Notice,
  type Playback,
  Segmented,
  Transport,
  usePlaybackFrame,
} from '@/ui';
import { Viewport3D } from '@/ui/Viewport3D';
import { frame, look } from './camera';
import { whoKey } from './crew';
import { DazBody } from './daz/body';
import { Joints } from './Joints';
import { tool } from './model';
import type { Move } from './moves';
import { bump, live, patchLive, patchView, useLive, useView, viewNow } from './session';
import { FigureStage } from './stage';
import { ANGLE_LABEL, CROP_LABEL, S } from './strings';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function Preview({ move, playback }: { move: Move; playback: Playback }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const d = tool.use((v) => v);
  const view = useView((s) => s.data);
  const stage = useLive((s) => s.stage);
  const body = useLive((s) => s.body);
  const turn = useLive((s) => s.turn);
  const busy = useLive((s) => s.busy);
  const error = useLive((s) => s.error);
  const exporting = useLive((s) => s.exporting);
  const placing = useLive((s) => !!s.placing);
  const facing = useLive((s) => (s.placing ? s.placing.stand.tip * 4 + s.placing.stand.yaw : -1));
  const turned = useLive((s) => s.placing?.turned ?? 0);
  const [webgl, setWebgl] = useState(true);
  const { clock, onPlayingChange } = playback;
  const now = useRef({ move, play: onPlayingChange });
  now.current = { move, play: onPlayingChange };

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let made: FigureStage;
    try {
      made = new FigureStage(el);
    } catch {
      setWebgl(false);
      return;
    }
    let timer = 0;
    made.onLook = (l) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => patchView({ look: l }), 200);
    };
    made.onGrab = () => now.current.play(true);
    const resize = () => {
      const r = el.getBoundingClientRect();
      if (r.width < 2) return;
      const k = Math.min(
        Math.min(2, window.devicePixelRatio || 1),
        1400 / Math.max(r.width, r.height),
      );
      made.resize(Math.round(r.width * k), Math.round(r.height * k));
    };
    const watch = new ResizeObserver(resize);
    watch.observe(el);
    resize();
    made.view.start();
    patchLive({ stage: made });
    return () => {
      window.clearTimeout(timer);
      watch.disconnect();
      if (live().stage === made) patchLive({ stage: null });
      made.dispose();
    };
  }, []);

  /* 換人：換到舞台上，第一次來的重新取景 */
  const seen = useRef('');
  useEffect(() => {
    if (!stage) return;
    stage.setBody(body);
    if (!body) return;
    if (body instanceof DazBody)
      body.onReshape = () => {
        const before = stage.high();
        stage.measure();
        /* 戴上高帽子、換成高跟鞋：頭或腳會跑出畫面，重新取景 */
        if (stage.high() > before * 1.03 && viewNow().crop === 'full') frame(now.current.move);
        bump();
      };
    const key = whoKey(tool.now().who);
    const kept = viewNow().look;
    if (kept && !seen.current) stage.setLook(kept);
    else if (seen.current !== key) frame(now.current.move);
    seen.current = key;
  }, [stage, body]);

  /* 對關節：擺好了才從正面看全身；只改身高就留在原來的角度 */
  const faced = useRef(-1);
  useEffect(() => {
    if (facing >= 0 && turned)
      frame(null, { crop: 'full', ...(faced.current !== facing && { yaw: 0, pitch: 0 }) });
    faced.current = turned ? facing : -1;
  }, [facing, turned]);

  const shape = useRef(d.aspect);
  useEffect(() => {
    if (shape.current === d.aspect) return;
    shape.current = d.aspect;
    frame(now.current.move);
  }, [d.aspect]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: 換了衣服、體型要重畫
  const draw = useMemo(
    () => (t: number) => {
      if (!stage?.body || exporting) return;
      stage.pose(d, move, t);
      stage.setScene(d);
      stage.render();
    },
    [stage, body, move, d, exporting, turn],
  );
  usePlaybackFrame(clock, draw);

  const spin = (yaw: number, pitch: number) => {
    const l = viewNow().look;
    if (l) look({ ...l, yaw: l.yaw + yaw, pitch: clamp(l.pitch + pitch, -88, 88) });
  };
  const zoom = (k: number) => {
    const l = viewNow().look;
    if (l) look({ ...l, far: clamp(l.far / k, 12, 3000) });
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
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Viewport3D
        canvasRef={canvas}
        aspect={aspectOf(d.aspect)}
        background={d.backdrop ? d.background : null}
        maxViewportHeight="min(66dvh, 760px)"
        canvasLabel={S.canvas}
        busy={exporting ? '匯出中…' : busy && !body ? busy : null}
        busyDelay={150}
        layer={stage && placing ? <Joints stage={stage} /> : undefined}
        overlay={error ? <Notice tone="warning">{error}</Notice> : undefined}
        canvasProps={{
          tabIndex: 0,
          'data-testid': 'figure-canvas',
          'data-ready': body ? body.source : '',
          'data-bones': String(body?.human.size ?? 0),
          onKeyDown: keys,
          onContextMenu: (e) => e.preventDefault(),
        }}
        toolbar={
          <>
            <Segmented<Crop>
              size="sm"
              aria-label="看哪裡"
              value={view.crop}
              onValueChange={(crop) => frame(move, { crop })}
              options={CROPS.map((value) => ({ value, label: CROP_LABEL[value] }))}
            />
            <span className="flex-1" />
            <IconButton size="sm" label="拉遠" icon={<Minus />} onClick={() => zoom(1 / 1.2)} />
            <IconButton size="sm" label="拉近" icon={<Plus />} onClick={() => zoom(1.2)} />
            <IconButton
              size="sm"
              label="剛好放進畫面"
              icon={<Scan />}
              onClick={() => frame(move)}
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
              if (a) frame(move, { ...a, fov: view.look?.fov ?? FOV });
            }}
          />
        }
      />
      <Transport {...playback} fps={move.fps} onLoopChange={undefined} />
      {busy && body ? (
        <p className="m-0 text-sm text-muted tabular-nums" role="status">
          {busy}
        </p>
      ) : null}
    </div>
  );
}
