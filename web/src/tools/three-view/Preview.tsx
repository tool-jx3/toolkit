/** 預覽欄：3D 畫面、看哪個角度、播放、三個方向的一致率、匯出。 */
import { Crosshair, Eye, Pause, Play, RotateCcw } from 'lucide-react';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { Button, cn, Notice, Section } from '@/ui';
import { Viewport3D } from '@/ui/Viewport3D';
import { adviceFor, cornerText, joinShows, percentText } from './advice';
import { ExportArea } from './ExportArea';
import { MaskThumb } from './MaskThumb';
import { type Doc, usedFaces } from './model';
import { type MotionStage, poseAt } from './motion';
import { setRiddleHere } from './RiddleTab';
import {
  getStage,
  riddlePose,
  setStage,
  stopBuilding,
  troubleText,
  useSolidBuilder,
} from './session';
import { SolidStage } from './stage';
import { docNow, useDoc, useSession } from './store';
import { angleText, S } from './strings';
import { FACE_IDS, FACE_POSE, type FaceId, type Pose } from './views';

const T = S.preview;

/** 動作要的資料：謎面角度、用到的面、立體的大小 */
export function motionStage(d: Doc): MotionStage {
  const v = useSession.getState().solid?.volume;
  return {
    riddle: riddlePose(d),
    faces: usedFaces(d),
    dims: v ? [v.nx, v.ny, v.nz] : [1, 1, 1],
  };
}

export function lookAt(where: 'riddle' | FaceId): void {
  useSession.setState({ playing: false });
  getStage()?.turnTo(where === 'riddle' ? riddlePose(docNow()) : FACE_POSE[where]);
}

export function togglePlay(): void {
  const s = useSession.getState();
  if (!s.solid || s.exporting || !s.webgl) return;
  useSession.setState({ playing: !s.playing });
}

function useStage(canvas: { current: HTMLCanvasElement | null }) {
  const [pose, setPose] = useState<Pose>({ yaw: 45, pitch: 30 });
  useEffect(() => {
    let stage: SolidStage;
    try {
      stage = new SolidStage(canvas.current as HTMLCanvasElement);
    } catch {
      useSession.setState({ webgl: false });
      return;
    }
    useSession.setState({ webgl: true });
    setStage(stage);
    const { solid } = useSession.getState();
    stage.setLook(docNow().look);
    stage.setSolid(solid);
    if (solid) stage.jump(riddlePose(docNow()));
    stage.onTurn = (p) =>
      setPose((old) =>
        Math.round(old.yaw) === Math.round(p.yaw) && Math.round(old.pitch) === Math.round(p.pitch)
          ? old
          : p,
      );
    setPose(stage.pose());
    stage.view.start();
    return () => {
      setStage(null);
      stage.dispose();
    };
  }, [canvas]);
  return pose;
}

/** 立體、外觀、播放的狀態送到畫面 */
function useStageSync() {
  const solid = useSession((s) => s.solid);
  const playing = useSession((s) => s.playing);
  const doc = useDoc((s) => s.data);
  const shown = useRef(false);
  useEffect(() => {
    const stage = getStage();
    if (!stage) return;
    stage.setSolid(solid);
    /* 第一次做好、換了範本：從謎面開始看 */
    if (solid && !shown.current) stage.jump(riddlePose(docNow()));
    shown.current = !!solid;
  }, [solid]);
  useEffect(() => {
    getStage()?.setLook(doc.look);
  }, [doc.look]);
  const { motion } = doc;
  useEffect(() => {
    const stage = getStage();
    if (!stage) return;
    if (!playing || !solid) {
      stage.play(null);
      return;
    }
    stage.play((seconds) => poseAt(motion, seconds / motion.seconds, motionStage(docNow())));
    return () => {
      stage.play(null);
    };
  }, [playing, motion, solid]);
}

function ViewButtons() {
  const doc = useDoc((s) => s.data);
  const { solid, exporting, playing, webgl } = useSession();
  const off = !solid || exporting || !webgl;
  return (
    <>
      <fieldset aria-label={T.views} className="m-0 flex min-w-0 flex-wrap gap-1.5 border-0 p-0">
        {(['riddle', ...usedFaces(doc)] as const).map((v) => (
          <Button
            key={v}
            size="sm"
            icon={v === 'riddle' ? <Eye /> : undefined}
            disabled={off}
            onClick={() => lookAt(v)}
          >
            {v === 'riddle' ? T.riddle : S.face[v]}
          </Button>
        ))}
      </fieldset>
      <Button
        size="sm"
        variant="ghost"
        icon={playing ? <Pause /> : <Play />}
        pressed={playing}
        disabled={off}
        onClick={togglePlay}
      >
        {playing ? T.stop : T.play}
      </Button>
    </>
  );
}

function Tile({ face }: { face: FaceId }) {
  const on = useDoc((s) => s.data.faces[face].on);
  const size = useDoc((s) => s.data.size);
  const { solid, webgl, exporting } = useSession();
  const score = solid?.stats.scores[face];
  const text = score === null || score === undefined ? null : percentText(score);
  const usable = on && !!solid && text !== null;
  const shows = usable && joinShows(solid.stats.stray[face], size);
  const body = (
    <>
      <span className="block w-full shrink-0 rounded-sm bg-surface p-1 sm:w-20">
        <MaskThumb
          mask={usable ? (solid.masks[face] ?? null) : null}
          shadow={usable ? solid.shadows[face] : null}
        />
      </span>
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-sm sm:flex-col">
        <span>{S.face[face]}</span>
        {usable ? (
          <span
            data-testid={`match-${face}`}
            className={cn(
              'font-semibold tabular-nums sm:text-lg',
              (score ?? 0) < 0.9 ? 'text-warning' : 'text-fg',
            )}
          >
            {text}%
          </span>
        ) : (
          <span className="text-xs text-muted">{on ? '—' : S.faces.off}</span>
        )}
        {shows ? (
          <span data-testid={`shows-${face}`} className="text-xs text-warning">
            {S.result.shows}
          </span>
        ) : null}
      </span>
    </>
  );
  const box =
    'flex min-w-0 flex-col items-start gap-1.5 rounded-md border border-border bg-surface-2 p-2 sm:flex-row sm:items-center sm:gap-3';
  return usable ? (
    <button
      type="button"
      aria-label={`${S.result.look(face)}。${S.result.tile(face, text)}${shows ? `，${S.result.shows}` : ''}`}
      disabled={!webgl || exporting}
      onClick={() => lookAt(face)}
      className={cn(box, 'focus-visible:focus-ring text-left hover:border-accent')}
    >
      {body}
    </button>
  ) : (
    <div className={box}>{body}</div>
  );
}

function Results() {
  const doc = useDoc((s) => s.data);
  const solid = useSession((s) => s.solid);
  const advice = solid ? adviceFor(doc, solid.stats, solid.masks) : null;
  const corners = solid ? cornerText(solid.stats) : null;
  return (
    <Section title={S.result.title} fixed description={S.result.lead}>
      <div className="grid grid-cols-3 gap-2" data-testid="results">
        {FACE_IDS.map((f) => (
          <Tile key={f} face={f} />
        ))}
      </div>
      <p className="m-0 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
        {(
          [
            ['bg-fg', S.result.legend.same],
            ['bg-danger', S.result.legend.missing],
            ['bg-warning', S.result.legend.extra],
          ] as const
        ).map(([tone, label]) => (
          <span key={label} className="inline-flex items-center gap-1.5">
            <span aria-hidden className={cn('inline-block size-2.5 rounded-[2px]', tone)} />
            {label}
          </span>
        ))}
      </p>
      {corners ? (
        <p className="m-0 text-xs text-muted" data-testid="corners">
          {corners}
        </p>
      ) : null}
      {advice?.problems.length ? (
        <Notice tone="warning">
          <div data-testid="advice">
            {advice.problems.map((t) => (
              <p key={t} className="m-0">
                {t}
              </p>
            ))}
            {advice.ways.length ? (
              <>
                <p className="m-0 mt-1">{S.advice.ways}</p>
                <ul className="m-0 pl-5">
                  {advice.ways.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        </Notice>
      ) : null}
    </Section>
  );
}

export function Preview() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const look = useDoc((s) => s.data.look);
  const { solid, working, trouble, webgl, exporting } = useSession();
  const pose = useStage(canvas);
  useSolidBuilder();
  useStageSync();

  const onKey = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const stage = getStage();
    if (!stage || e.ctrlKey || e.metaKey || e.altKey) return;
    const a = e.shiftKey ? 15 : 5;
    /* 方向鍵是看的人往哪邊走（和玩家的 HTML 相同）：→ 走到右邊、↑ 走到上面 */
    const act: Record<string, () => void> = {
      ArrowLeft: () => stage.nudge(-a, 0),
      ArrowRight: () => stage.nudge(a, 0),
      ArrowUp: () => stage.nudge(0, a),
      ArrowDown: () => stage.nudge(0, -a),
      '+': () => stage.view.zoom(1.15),
      '=': () => stage.view.zoom(1.15),
      '-': () => stage.view.zoom(1 / 1.15),
      Home: () => stage.jump(riddlePose(docNow())),
    };
    const go = act[e.key];
    if (!go) return;
    e.preventDefault();
    useSession.setState({ playing: false });
    go();
  };

  const background =
    look.backdrop === 'color'
      ? look.backdropColor
      : look.backdrop === 'desk'
        ? 'var(--desk)'
        : null;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Viewport3D
        aria-label={T.label}
        canvasRef={canvas}
        background={background}
        canvasLabel={T.canvas}
        canvasProps={{
          tabIndex: 0,
          role: 'img',
          onKeyDown: onKey,
          /* 播放中抓住畫面＝停下來自己轉 */
          onPointerDown: () => useSession.setState({ playing: false }),
          'data-testid': 'solid-canvas',
          'data-ready': !working && !!solid,
        }}
        busyDelay={exporting ? 0 : 250}
        busy={
          exporting ? (
            T.exporting
          ) : working ? (
            <span className="inline-flex items-center gap-2">
              {T.working}
              <Button size="sm" onClick={stopBuilding}>
                {T.cancel}
              </Button>
            </span>
          ) : null
        }
        overlay={
          !webgl ? (
            <Notice tone="warning">{T.noWebgl}</Notice>
          ) : trouble && !working ? (
            <Notice
              tone={trouble.kind === 'cancelled' ? 'info' : 'warning'}
              action={
                trouble.kind === 'cancelled' || trouble.kind === 'failed' ? (
                  <Button
                    size="sm"
                    icon={<RotateCcw />}
                    onClick={() => useSession.setState((s) => ({ retry: s.retry + 1 }))}
                  >
                    {S.trouble.again}
                  </Button>
                ) : undefined
              }
            >
              <span data-testid="trouble">{troubleText(trouble)}</span>
            </Notice>
          ) : null
        }
        toolbar={<ViewButtons />}
        footer={
          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2">
            <p className="m-0 min-w-0 text-xs text-muted">
              <span className="tabular-nums" data-testid="angle">
                {angleText(pose.yaw, pose.pitch)}
              </span>
              <span className="ml-3">{T.tip}</span>
            </p>
            <Button
              size="sm"
              icon={<Crosshair />}
              disabled={!solid || !webgl || exporting}
              onClick={setRiddleHere}
            >
              {S.riddle.set}
            </Button>
          </div>
        }
      />
      <Results />
      <ExportArea />
    </div>
  );
}
