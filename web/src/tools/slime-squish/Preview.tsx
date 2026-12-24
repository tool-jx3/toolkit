/** 預覽：可以直接戳的史萊姆，下面是手勢、動作、錄影。 */
import { Circle, Minus, Plus, RotateCcw, Square, Volume2, VolumeX } from 'lucide-react';
import { type KeyboardEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Button, IconButton, Notice, Segmented, useToast } from '@/ui';
import { Viewport3D } from '@/ui/Viewport3D';
import { slimeEngine } from './engine';
import { faceKit } from './face';
import { jellyKit } from './jelly';
import { aspectOf, assets, MAX_TAKE, tool } from './model';
import { type MoveKind, playKit, TOOLS, type ToolKind } from './play';
import {
  CAM,
  clampCam,
  getRig,
  isCalm,
  lease,
  patchView,
  type Rig,
  setRig,
  useView,
  viewNow,
} from './session';
import { shaderKit } from './shaders';
import { shapeKit } from './shapes';
import { type Squish, squishKit } from './sound';
import { MOVE_LABEL, S, TOOL_HINT, TOOL_LABEL } from './strings';

const QUICK: readonly MoveKind[] = ['bounce', 'jiggle', 'cheer', 'attack', 'hurt', 'drop', 'melt'];

export function Preview() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const d = tool.use((v) => v);
  const view = useView((s) => s.data);
  const toast = useToast();
  const [webgl, setWebgl] = useState(true);
  /* 顯示卡把畫布收走又還回來時，整個重做一次 */
  const [round, setRound] = useState(0);
  /** 錄到第幾秒；沒在錄是 -1 */
  const [tape, setTape] = useState(-1);
  const taping = useRef(0);
  const sound = useRef<Squish | null>(null);
  const aspect = aspectOf(d.aspect);
  const { look } = d;

  const say = useCallback((kind: 0 | 1 | 2) => {
    if (!viewNow().sound) return;
    sound.current ??= squishKit();
    sound.current.play(kind, tool.now().power);
  }, []);
  const stopTape = useCallback(() => {
    const rig = getRig();
    if (!taping.current || !rig) return;
    taping.current = 0;
    setTape(-1);
    const take = rig.toy.record(false);
    if (!take?.steps.length) {
      toast({ title: '沒有錄到操作', description: '按「錄影」之後戳戳看。', tone: 'warning' });
      return;
    }
    tool.edit((v) => {
      v.take = take;
      v.from = 'take';
    });
    toast({ title: `錄好了，${(take.ticks / 60).toFixed(1)} 秒`, tone: 'success' });
  }, [toast]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: round 只用來重做一次
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const gl = document.createElement('canvas');
    const kit = playKit();
    let dirty = true;
    let rig: Rig;
    try {
      const shapes = shapeKit();
      rig = {
        engine: slimeEngine(gl, shapes, faceKit(), shaderKit()),
        toy: kit.create(shapes, jellyKit()),
        kit,
        redraw: () => {
          dirty = true;
        },
      };
    } catch {
      setWebgl(false);
      return;
    }
    const { engine, toy } = rig;
    const now = tool.now();
    toy.setFeel(now.feel);
    toy.setPlay(isCalm ? 'still' : now.move, now.amount, now.react);
    toy.setLook(now.look);
    engine.setLook(now.look, toy.body, toy.mesh);
    setRig(rig);
    const lost = (e: Event) => e.preventDefault();
    const back = () => setRound((n) => n + 1);
    gl.addEventListener('webglcontextlost', lost);
    gl.addEventListener('webglcontextrestored', back);
    const off = kit.steer(el, toy, {
      engine,
      cam: () => viewNow().cam,
      setCam: (cam) => patchView({ cam: clampCam(cam) }),
      tool: () => ({
        kind: viewNow().hand,
        power: tool.now().power,
        radius: tool.now().radius,
      }),
      touched: (_, kind) => say(kind === 'slap' ? 2 : 0),
      changed: () => {
        dirty = true;
      },
    });
    const release = () => {
      if (toy.busy()) say(1);
    };
    el.addEventListener('pointerup', release, true);
    const watch = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      if (r.width < 2) return;
      const k = Math.min(Math.min(2, devicePixelRatio || 1), 1700 / Math.max(r.width, r.height));
      el.width = Math.round(r.width * k);
      el.height = Math.round(r.height * k);
      dirty = true;
    });
    watch.observe(el);

    let raf = 0;
    let last = 0;
    let owed = 0;
    let warm = 0;
    let sharp = false;
    const quality = kit.quality();
    const frame = (time: number) => {
      raf = requestAnimationFrame(frame);
      const dt = last ? (time - last) / 1000 : 0;
      last = time;
      if (lease.busy || document.hidden || el.width < 2) return;
      /* 讓頁面先出現，再開始準備著色器 */
      if (warm < 4 && ++warm < 4) return;
      owed = Math.min(owed + dt * 60, 5);
      for (; owed >= 1; owed--) {
        toy.tick();
        if (taping.current) taping.current++;
      }
      if (taping.current) {
        setTape(Math.floor(taping.current / 6) / 10);
        if (taping.current > MAX_TAKE) stopTape();
      }
      const rest = !dirty && toy.calm();
      if (rest && sharp) return;
      dirty = false;
      /* 慢的機器動的時候畫粗一點，停下來再補一張清楚的 */
      const fine = rest ? 1 : quality(dt);
      sharp = fine === 1;
      engine.resize(el.width * fine, el.height * fine);
      engine.render(toy.shot(viewNow().cam, viewNow().view));
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.drawImage(gl, 0, 0, el.width, el.height);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      off();
      watch.disconnect();
      el.removeEventListener('pointerup', release, true);
      gl.removeEventListener('webglcontextlost', lost);
      gl.removeEventListener('webglcontextrestored', back);
      taping.current = 0;
      setTape(-1);
      setRig(null);
      engine.dispose();
      sound.current?.close();
      sound.current = null;
    };
  }, [round, say, stopTape]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: 重做之後要再給一次
  useEffect(() => {
    const rig = getRig();
    if (!rig) return;
    rig.toy.setLook(look);
    rig.engine.setLook(look, rig.toy.body, rig.toy.mesh);
    rig.redraw();
  }, [look, round]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 重做之後要再給一次
  useEffect(() => {
    getRig()?.toy.setFeel(d.feel);
    getRig()?.redraw();
  }, [d.feel, round]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 重做之後要再給一次
  useEffect(() => {
    getRig()?.toy.setPlay(isCalm ? 'still' : d.move, d.amount, d.react);
    getRig()?.redraw();
  }, [d.move, d.amount, d.react, round]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換手勢、視圖、鏡頭也要重畫
  useEffect(() => getRig()?.redraw(), [view.cam, view.view]);

  /* 肚子裡的圖 */
  const pictureId = look.core === 'picture' ? (d.picture?.id ?? '') : '';
  // biome-ignore lint/correctness/useExhaustiveDependencies: 重做之後要再給一次
  useEffect(() => {
    let live = true;
    const put = (b: ImageBitmap | undefined) => {
      if (!live) return;
      getRig()?.engine.setPicture(b ?? null, b?.width ?? 1, b?.height ?? 1);
      getRig()?.redraw();
    };
    if (pictureId) void assets.bitmap(pictureId).then(put, () => put(undefined));
    else put(undefined);
    return () => {
      live = false;
    };
  }, [pictureId, round]);

  const startTape = () => {
    const rig = getRig();
    if (!rig) return;
    rig.toy.record(true);
    taping.current = 1;
    setTape(0);
  };
  const pressed = useRef(false);
  const poke = () => {
    const rig = getRig();
    if (!rig || pressed.current) return;
    const { cam, hand } = viewNow();
    const { from, dir } = rig.engine.ray(0.5, 0.52, cam, aspect);
    const h = rig.toy.hit(from, dir);
    if (!h) return;
    pressed.current = true;
    const v = tool.now();
    rig.toy.down(-1, hand === 'pull' ? 'poke' : hand, h, dir, v.power, v.radius);
    say(hand === 'slap' ? 2 : 0);
    rig.redraw();
  };
  const letGo = () => {
    if (!pressed.current) return;
    pressed.current = false;
    getRig()?.toy.up(-1);
    say(1);
  };
  const turn = (yaw: number, pitch: number, zoom = 1) => {
    const c = viewNow().cam;
    patchView({
      cam: clampCam({ yaw: c.yaw + yaw, pitch: c.pitch + pitch, zoom: c.zoom * zoom }),
    });
  };
  const keys = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const act: Record<string, () => void> = {
      ' ': poke,
      Enter: poke,
      ArrowLeft: () => turn(-8, 0),
      ArrowRight: () => turn(8, 0),
      ArrowUp: () => turn(0, 6),
      ArrowDown: () => turn(0, -6),
      '+': () => turn(0, 0, 1.12),
      '=': () => turn(0, 0, 1.12),
      '-': () => turn(0, 0, 1 / 1.12),
      r: () => (taping.current ? stopTape() : startTape()),
      R: () => (taping.current ? stopTape() : startTape()),
    };
    TOOLS.forEach((hand, i) => {
      act[String(i + 1)] = () => patchView({ hand });
    });
    const run = act[e.key];
    if (!run) return;
    e.preventDefault();
    if (e.repeat && (run === poke || e.key.toLowerCase() === 'r')) return;
    run();
  };

  if (!webgl) return <Notice tone="warning">{S.noWebgl}</Notice>;
  const back = look.backdrop === 'none' ? null : look.backdrop === 'fade' ? look.backB : look.backA;
  return (
    <Viewport3D
      canvasRef={canvas}
      aspect={aspect}
      background={back}
      maxViewportHeight="min(66dvh, 680px)"
      canvasLabel={S.canvas}
      canvasProps={{
        tabIndex: 0,
        'data-testid': 'slime-canvas',
        onKeyDown: keys,
        onKeyUp: letGo,
        onBlur: letGo,
      }}
      toolbar={
        <>
          <div className="min-w-0">
            <Segmented<ToolKind>
              aria-label="手勢"
              value={view.hand}
              onValueChange={(hand) => patchView({ hand })}
              options={TOOLS.map((value) => ({ value, label: TOOL_LABEL[value] }))}
            />
          </div>
          <span className="flex-1" />
          <IconButton
            size="sm"
            label={view.sound ? '關掉聲音' : '打開聲音'}
            icon={view.sound ? <Volume2 /> : <VolumeX />}
            pressed={view.sound}
            onClick={() => patchView({ sound: !view.sound })}
          />
          <IconButton size="sm" label="拉遠" icon={<Minus />} onClick={() => turn(0, 0, 0.88)} />
          <IconButton size="sm" label="拉近" icon={<Plus />} onClick={() => turn(0, 0, 1.13)} />
          <IconButton
            size="sm"
            label="轉回正面"
            icon={<RotateCcw />}
            onClick={() => patchView({ cam: CAM })}
          />
        </>
      }
      footer={
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Button
              size="sm"
              icon={tape >= 0 ? <Square /> : <Circle />}
              pressedLook={tape >= 0}
              onClick={() => (tape >= 0 ? stopTape() : startTape())}
              data-testid="slime-tape"
            >
              {tape >= 0 ? `停止（${tape.toFixed(1)} 秒）` : '錄影'}
            </Button>
            <span className="text-sm text-muted">做一次：</span>
            {QUICK.map((m) => (
              <Button key={m} size="sm" onClick={() => getRig()?.toy.once(m)}>
                {MOVE_LABEL[m]}
              </Button>
            ))}
          </div>
          <p className="m-0 text-xs text-muted">
            {TOOL_LABEL[view.hand]}：{TOOL_HINT[view.hand]}。{S.hint}
          </p>
        </div>
      }
    />
  );
}
