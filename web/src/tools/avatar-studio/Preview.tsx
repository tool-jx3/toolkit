/** 預覽：設定變了就換掉該換的；衣服在背景做，先粗後細。 */
import { Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, IconButton, Notice, Segmented } from '@/ui';
import { Viewport3D } from '@/ui/Viewport3D';
import { findSaved, modelBytes, modelFailed, openSaved, useModel } from './anime/file';
import { wornOutfit } from './avatar';
import { createDresser, type Dresser } from './client';
import { createFilming } from './filming';
import { HairTools } from './HairTools';
import { aspectOf, tool } from './model';
import { rawOf } from './pieces/now';
import { findPieces, openPiece, useShelf } from './pieces/shelf';
import { openReal, realBytes, useReal } from './real/store';
import { getStudio, lease, type Mode, patchView, setStudio, useView, viewNow } from './session';
import type { Camera3 } from './stage';
import { S, SHOT_LABEL } from './strings';
import { createStudio, SHOTS, type Shot, type Studio } from './studio';
import { createTouch, type Touch } from './touch';
import { openVroid, useVroid, vroidBytes } from './vroid/store';

export const HOME = { yaw: 22, pitch: 4 };
/** 鏡頭還是照取景按鈕擺的（沒有自己放大、移動過）：衣服、身高換好以後要重新取景 */
let framed = false;
/** 換鏡頭；yaw、pitch 不給就照現在的角度 */
export function aim(shot: Shot, angle?: { yaw: number; pitch: number }): void {
  const s = getStudio();
  const now = viewNow().cam;
  const at = angle ?? now ?? HOME;
  const cam = s?.frame(shot, at.yaw, at.pitch, tool.now());
  if (!s || !cam) return;
  s.stage.setCamera(cam);
  framed = true;
  patchView({ cam, shot });
}
const sameFrame = (a: Camera3, b: Camera3) =>
  Math.abs(a.span / b.span - 1) < 0.004 && a.at.every((v, i) => Math.abs(v - (b.at[i] ?? 0)) < 0.2);

export function Preview() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const dresser = useRef<Dresser | null>(null);
  const touch = useRef<Touch | null>(null);
  const brush = useRef<HTMLSpanElement>(null);
  const d = tool.use((v) => v);
  const view = useView((s) => s.data);
  const [webgl, setWebgl] = useState(true);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let studio: Studio;
    try {
      studio = createStudio(el);
    } catch {
      setWebgl(false);
      return;
    }
    const { stage } = studio;
    setStudio(studio);
    studio.show(tool.now());
    let first = true;
    dresser.current = createDresser(
      (o, w, fine) => {
        studio.dress(o, w);
        if (first) {
          first = false;
          const cam = viewNow().cam;
          if (cam) stage.setCamera(cam);
          else aim(viewNow().shot, HOME);
        } else if (framed && !lease.busy && !viewNow().play) aim(viewNow().shot, stage.getCamera());
        patchView({ busy: !fine, look: { ready: true, failed: false } });
        touch.current?.mark();
      },
      () => patchView({ busy: false, look: { ready: viewNow().look.ready, failed: true } }),
    );
    touch.current = createTouch(el, studio, (at) => {
      const b = brush.current;
      if (!b) return;
      b.style.display = at ? 'block' : 'none';
      if (!at) return;
      b.style.width = b.style.height = `${at.r * 2}px`;
      const box = b.offsetParent?.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      b.style.transform = `translate(${r.left - (box?.left ?? 0) + at.x - at.r}px, ${r.top - (box?.top ?? 0) + at.y - at.r}px)`;
    });
    let size = { w: 2, h: 2 };
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width < 2) return;
      const k = Math.min(
        Math.min(2, window.devicePixelRatio || 1),
        1500 / Math.max(r.width, r.height),
      );
      size = { w: Math.max(2, Math.round(r.width * k)), h: Math.max(2, Math.round(r.height * k)) };
      stage.view.invalidate();
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    measure();
    let save = 0;
    const moved = () => {
      window.clearTimeout(save);
      save = window.setTimeout(() => patchView({ cam: stage.getCamera() }), 250);
    };
    let grabbed = stage.getCamera();
    stage.controls.addEventListener('start', () => {
      grabbed = stage.getCamera();
    });
    stage.controls.addEventListener('end', () => {
      if (!sameFrame(stage.getCamera(), grabbed)) framed = false;
      moved();
    });
    let dirty = true;
    const mark = stage.view.invalidate;
    stage.view.invalidate = () => {
      dirty = true;
      mark();
    };
    stage.controls.addEventListener('change', () => {
      dirty = true;
    });
    /* 建模過程：線框和上好色的要拼在一起，另外用一張畫布蓋在上面 */
    const film = document.createElement('canvas');
    film.dataset.testid = 'avatar-film';
    film.setAttribute('aria-hidden', 'true');
    Object.assign(film.style, { position: 'absolute', pointerEvents: 'none', display: 'none' });
    el.after(film);
    const filming = createFilming(studio, film);
    let raf = 0;
    let began = 0;
    let home: Camera3 | null = null;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (lease.busy) {
        dirty = true;
        began = 0;
        return;
      }
      const { play, tab, output } = viewNow();
      if (filming.step(now, play && tab === 'output' && output === 'making', size)) {
        dirty = true;
        return;
      }
      if (play && studio.ready) {
        if (!began) {
          began = now;
          home = stage.getCamera();
        }
        const { motion, seconds } = tool.now();
        const t = ((now - began) / 1000 / seconds) % 1;
        const turn = studio.move(motion, t, seconds);
        if (home && (motion === 'turn' || motion === 'swing'))
          stage.setCamera({ ...home, yaw: home.yaw + turn });
      } else if (began) {
        began = 0;
        studio.rest();
        if (home) stage.setCamera(home);
        home = null;
        touch.current?.mark();
      }
      if (!dirty) return;
      dirty = false;
      stage.view.setSize(size.w, size.h);
      stage.render();
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      filming.stop();
      film.remove();
      window.clearTimeout(save);
      watch.disconnect();
      dresser.current?.dispose();
      dresser.current = null;
      touch.current?.dispose();
      touch.current = null;
      setStudio(null);
      studio.dispose();
    };
  }, []);

  /* 體型、衣服：在背景重做 */
  const { body, outfit, loaded } = d.now;
  const state = useModel((s) => s.state);
  useEffect(() => {
    void findSaved();
  }, []);
  useEffect(() => {
    if (loaded.on && loaded.kind === 'anime' && state === 'saved') void openSaved();
  }, [loaded.on, loaded.kind, state]);
  /* 寫實人體：用到了才下載 */
  const wantReal = loaded.on && loaded.kind === 'real';
  const realState = useReal((s) => s.state);
  const pictures = useReal((s) => s.pictures) + useVroid((s) => s.pictures);
  useEffect(() => {
    if (wantReal && realState === 'none') void openReal();
    if (wantReal && realState === 'ready')
      dresser.current?.real(realBytes()).catch(() => undefined);
  }, [wantReal, realState]);
  /* VRoid 素體：男女各自用到了才下載 */
  const wantVroid = loaded.on && loaded.kind === 'vroid';
  const { sex } = loaded.vroid;
  const vroidState = useVroid((s) => s[sex]);
  useEffect(() => {
    if (wantVroid && vroidState === 'none') void openVroid(sex);
    const bytes = wantVroid && vroidState === 'ready' && vroidBytes(sex);
    if (bytes) dresser.current?.vroid(sex, bytes).catch(() => undefined);
  }, [wantVroid, vroidState, sex]);
  useEffect(() => {
    if (state === 'ready' || state === 'none')
      dresser.current?.model(modelBytes()).catch(modelFailed);
  }, [state]);
  const anime = loaded.on && loaded.kind === 'anime' && state === 'ready' ? loaded.sizes : null;
  const real = wantReal && realState === 'ready' ? loaded.real : null;
  const vroid = wantVroid && vroidState === 'ready' ? loaded.vroid : null;
  /* 載入的髮型與服裝：用到了才打開；打開好以前先照內建的 */
  const { hair: ownHair, wear: ownWear } = d.now.own;
  const files = useShelf((s) => s.state);
  const used = [ownHair?.file, ...ownWear.map((w) => w.file)].filter((f) => f !== undefined);
  const waiting = used.filter((f) => files[f] === 'saved').join();
  const ready = ownWear
    .filter((w) => files[w.file] === 'ready')
    .map((w) => w.file)
    .join();
  const hairReady = !!ownHair && files[ownHair.file] === 'ready';
  useEffect(() => {
    void findPieces();
  }, []);
  useEffect(() => {
    for (const f of waiting.split(',')) if (f) void openPiece(f);
  }, [waiting]);
  const sent = useRef(new Set<string>());
  useEffect(() => {
    const now = new Set(ready.split(',').filter(Boolean));
    for (const f of now)
      if (!sent.current.has(f)) {
        sent.current.add(f);
        dresser.current?.piece(f, rawOf(f)).catch(() => sent.current.delete(f));
      }
    /* 拿掉的檔案，背景那一份也放掉 */
    for (const f of sent.current)
      if (!files[f]) {
        sent.current.delete(f);
        dresser.current?.piece(f, null).catch(() => undefined);
      }
  }, [ready, files]);
  const dressing = useMemo(() => {
    const open = new Set(ready.split(','));
    return {
      outfit: wornOutfit({ outfit, own: { hair: null, wear: ownWear } }, (f) => open.has(f)),
      own: ownWear.filter((w) => open.has(w.file)),
    };
  }, [outfit, ownWear, ready]);
  useEffect(() => {
    patchView({ busy: true });
    const t = window.setTimeout(
      () => dresser.current?.want({ body, anime, real, vroid, ...dressing }),
      30,
    );
    return () => window.clearTimeout(t);
  }, [body, anime, real, vroid, dressing]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 載入的髮型打開了也要重畫
  useEffect(() => {
    const s = getStudio();
    if (!s) return;
    s.show(d);
    touch.current?.mark();
  }, [d, hairReady, pictures]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換工具、換選到的頭髮時重畫圓點
  useEffect(
    () => touch.current?.mark(),
    [view.mode, view.tool, view.lock, view.grab, view.knot, view.trinket],
  );
  /* 換比例、換透視：照原本的取景重來 */
  const { aspect, fov } = d.scene;
  const ratio = useRef(`${aspect},${fov}`);
  useEffect(() => {
    const key = `${aspect},${fov}`;
    if (ratio.current === key) return;
    ratio.current = key;
    aim(viewNow().shot);
  }, [aspect, fov]);

  const change = useCallback((yaw: number, pitch: number, zoom: number) => {
    const s = getStudio();
    if (!s) return;
    const c = s.stage.getCamera();
    const cam = {
      ...c,
      yaw: c.yaw + yaw,
      pitch: Math.max(-85, Math.min(85, c.pitch + pitch)),
      span: Math.max(12, Math.min(900, c.span / zoom)),
    };
    s.stage.setCamera(cam);
    if (zoom !== 1) framed = false;
    patchView({ cam });
  }, []);
  const keys = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const act: Record<string, () => void> = {
      ArrowLeft: () => change(-10, 0, 1),
      ArrowRight: () => change(10, 0, 1),
      ArrowUp: () => change(0, 6, 1),
      ArrowDown: () => change(0, -6, 1),
      '+': () => change(0, 0, 1.2),
      '=': () => change(0, 0, 1.2),
      '-': () => change(0, 0, 1 / 1.2),
      Home: () => aim(viewNow().shot, HOME),
    };
    const run = act[e.key];
    if (!run) return;
    e.preventDefault();
    run();
  };
  if (!webgl) return <Notice tone="warning">{S.noWebgl}</Notice>;
  const note = {
    look: '拖曳轉動，滾輪或兩指縮放，右鍵或兩指拖曳移動。',
    pose: '拖圓點擺姿勢；拖空白的地方轉鏡頭。',
    hair: '',
  }[view.mode];
  return (
    <div className="relative min-w-0">
      <Viewport3D
        canvasRef={canvas}
        aspect={aspectOf(d.scene.aspect)}
        background={d.scene.backdrop ? d.scene.back : null}
        busy={view.look.ready ? null : S.building}
        maxViewportHeight="min(76dvh, 860px)"
        canvasLabel={S.canvas}
        canvasProps={{
          tabIndex: 0,
          'data-testid': 'avatar-canvas',
          'data-ready': view.look.ready && !view.busy,
          onKeyDown: keys,
        }}
        overlay={view.look.failed ? <Notice tone="warning">{S.failed}</Notice> : null}
        toolbar={
          <>
            <Segmented<Mode>
              aria-label="在畫面上拖曳時"
              size="sm"
              value={view.mode}
              onValueChange={(mode) => {
                patchView({ mode, play: false });
                if (mode === 'hair' && viewNow().shot === 'full') aim('bust');
              }}
              options={[
                { value: 'look', label: '看' },
                { value: 'pose', label: '姿勢' },
                { value: 'hair', label: '頭髮' },
              ]}
            />
            <Button
              size="sm"
              icon={view.play ? <Pause /> : <Play />}
              pressed={view.play}
              onClick={() => patchView({ play: !view.play })}
            >
              動起來
            </Button>
          </>
        }
        footer={
          <>
            <Segmented<Shot>
              aria-label="取景"
              size="sm"
              value={view.shot}
              onValueChange={(v) => aim(v)}
              options={SHOTS.map((value) => ({ value, label: SHOT_LABEL[value] }))}
            />
            <span className="flex-1" />
            <IconButton size="sm" label="拉遠" icon={<Minus />} onClick={() => change(0, 0, 0.8)} />
            <IconButton size="sm" label="拉近" icon={<Plus />} onClick={() => change(0, 0, 1.25)} />
            <IconButton
              size="sm"
              label="回到原本的角度"
              icon={<RotateCcw />}
              onClick={() => aim(view.shot, HOME)}
            />
            {view.mode === 'hair' ? (
              <HairTools />
            ) : (
              <p className="m-0 basis-full text-xs text-muted">{note}</p>
            )}
          </>
        }
      />
      <span
        ref={brush}
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 hidden rounded-full border-2 border-accent"
      />
    </div>
  );
}
