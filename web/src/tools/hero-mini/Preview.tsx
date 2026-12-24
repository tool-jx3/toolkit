/** 預覽：設定變了就在背景重做模型，先粗後細；只改顏色不用重做。 */
import { Minus, Orbit, Plus, RotateCcw } from 'lucide-react';
import { type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, IconButton, Notice } from '@/ui';
import { Viewport3D } from '@/ui/Viewport3D';
import { type Builder, createBuilder } from './client';
import { aspectOf, plateOf } from './exporting';
import { specOf, tool } from './model';
import { getStage, HOME, lease, patchView, setStage, useView, viewNow } from './session';
import { createStage, type MiniStage } from './stage';
import { S } from './strings';

/** 自動轉一圈幾秒 */
const TURN_SECONDS = 14;

export function Preview() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const builder = useRef<Builder | null>(null);
  const d = tool.use((v) => v);
  const view = useView((s) => s.data);
  const [webgl, setWebgl] = useState(true);
  const [first, setFirst] = useState(true);
  const [failed, setFailed] = useState(false);
  const [fonts, setFonts] = useState(0);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let stage: MiniStage;
    try {
      stage = createStage(el);
    } catch {
      setWebgl(false);
      return;
    }
    setStage(stage);
    const doc = tool.now();
    stage.setLook(doc.now.colors, doc.finish);
    stage.setSun(doc.sun);
    builder.current = createBuilder(
      (m, last) => {
        if (stage.setMesh(m)) stage.setView(viewNow().look);
        setFirst(false);
        setFailed(false);
        patchView({ stats: { ...m.stats, faces: m.mesh.index.length / 3 }, busy: !last });
      },
      () => {
        setFailed(true);
        patchView({ busy: false });
      },
    );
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
      save = window.setTimeout(() => patchView({ look: stage.getView() }), 250);
    };
    stage.view.controls.addEventListener('end', moved);
    let spun = 0;
    let raf = 0;
    let last = 0;
    let dirty = true;
    const render = stage.view.render;
    const mark = stage.view.invalidate;
    stage.view.invalidate = () => {
      dirty = true;
      mark();
    };
    stage.view.controls.addEventListener('change', () => {
      dirty = true;
    });
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(0.2, (now - last) / 1000) : 0;
      last = now;
      if (lease.busy) {
        dirty = true;
        return;
      }
      stage.view.controls.update();
      if (viewNow().spin) {
        spun = (spun + (dt * 360) / TURN_SECONDS) % 360;
        stage.spin(spun);
        dirty = true;
      } else if (spun) {
        spun = 0;
        stage.spin(0);
        dirty = true;
      }
      if (!dirty) return;
      dirty = false;
      stage.view.setSize(size.w, size.h);
      render();
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(save);
      watch.disconnect();
      builder.current?.dispose();
      builder.current = null;
      setStage(null);
      stage.dispose();
    };
  }, []);

  /* 形狀：只看會影響形狀的設定 */
  const key = useMemo(() => {
    const spec = specOf(d, d.now);
    return JSON.stringify([spec, d.base.engrave ? d.now.name : '']);
  }, [d]);
  useEffect(() => {
    if (!d.base.engrave) return;
    let live = true;
    document.fonts
      ?.load("900 30px 'Noto Sans TC'", d.now.name || '字')
      .then(() => live && setFonts((n) => n + 1))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [d.base.engrave, d.now.name]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: key 已經包含全部會影響形狀的設定；字型載好要重做
  useEffect(() => {
    patchView({ busy: true });
    const t = window.setTimeout(() => {
      const doc = tool.now();
      const k = doc.human / 32;
      builder.current?.want({
        spec: specOf(doc, doc.now),
        plate: plateOf(doc, doc.now),
        cells: [0.34 * k, 0.15 * k],
      });
    }, 60);
    return () => window.clearTimeout(t);
  }, [key, fonts]);
  useEffect(() => {
    getStage()?.setLook(d.now.colors, d.finish);
  }, [d.now.colors, d.finish]);
  useEffect(() => {
    getStage()?.setSun(d.sun);
  }, [d.sun]);

  const change = useCallback((yaw: number, pitch: number, zoom: number) => {
    const s = getStage();
    if (!s) return;
    const v = s.getView();
    const next = {
      yaw: v.yaw + yaw,
      pitch: Math.max(-8, Math.min(80, v.pitch + pitch)),
      zoom: Math.max(0.5, Math.min(5, v.zoom * zoom)),
    };
    s.setView(next);
    patchView({ look: next });
  }, []);
  const reset = () => {
    getStage()?.setView(HOME);
    patchView({ look: HOME, spin: false });
  };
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
      Home: reset,
    };
    const run = act[e.key];
    if (!run) return;
    e.preventDefault();
    run();
  };
  if (!webgl) return <Notice tone="warning">{S.noWebgl}</Notice>;
  return (
    <Viewport3D
      canvasRef={canvas}
      aspect={aspectOf(d)}
      background={d.backdrop ? d.back : null}
      busy={first ? S.building : null}
      maxViewportHeight="min(76dvh, 820px)"
      canvasLabel={S.canvas}
      canvasProps={{
        tabIndex: 0,
        'data-testid': 'mini-canvas',
        'data-ready': !view.busy,
        onKeyDown: keys,
      }}
      overlay={failed ? <Notice tone="warning">{S.failed}</Notice> : null}
      toolbar={
        <>
          <Button
            size="sm"
            icon={<Orbit />}
            pressed={view.spin}
            onClick={() => patchView({ spin: !view.spin })}
          >
            自動轉
          </Button>
          <span className="flex-1" />
          <IconButton size="sm" label="拉遠" icon={<Minus />} onClick={() => change(0, 0, 0.8)} />
          <IconButton size="sm" label="拉近" icon={<Plus />} onClick={() => change(0, 0, 1.25)} />
          <IconButton size="sm" label="回到原本的角度" icon={<RotateCcw />} onClick={reset} />
        </>
      }
      footer={
        <p className="m-0 text-xs text-muted">
          {view.busy && !first ? '正在修細節…' : '拖曳轉動、滾輪或兩指縮放；鍵盤用方向鍵、＋、−。'}
        </p>
      }
    />
  );
}
