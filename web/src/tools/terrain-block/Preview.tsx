/** 預覽：3D 畫面、轉動與縮放、雕刻、放地標與地名。 */
import { Compass, Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react';
import { MOUSE, TOUCH } from 'three';
import { Button, IconButton, Notice, Segmented, useToast } from '@/ui';
import { usePictureFonts } from '@/ui/usePictureFonts';
import { Viewport3D } from '@/ui/Viewport3D';
import { dabsBetween, type Stroke } from './land';
import {
  aspectOf,
  type Label,
  MAX_LABELS,
  MAX_POINTS,
  MAX_STROKES,
  MAX_THINGS,
  skyColor,
  strokePoints,
  type Thing,
  thingColor,
  tool,
} from './model';
import { getStage, patchView, setStage, type TabId, useView, viewNow } from './session';
import { HOME, TerrainStage } from './stage';
import { S } from './strings';

export type Mode = 'turn' | 'carve' | 'things' | 'names';
export const modeOf = (tab: TabId): Mode =>
  tab === 'carve' || tab === 'things' || tab === 'names' ? tab : 'turn';
export const newId = (prefix: string): string =>
  `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;

/** 選到的地標、地名 */
export interface Picked {
  thing: string | null;
  label: string | null;
}
const round = (v: number) => Math.round(v * 1000) / 1000;
/** 筆畫一筆最多幾點 */
const LONGEST = 1500;

export function Preview({
  picked,
  onPick,
}: {
  picked: Picked;
  onPick: (p: Partial<Picked>) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const doc = tool.use((d) => d);
  const view = useView((s) => s.data);
  const toast = useToast();
  const [webgl, setWebgl] = useState(true);
  const mode = modeOf(view.tab);
  const asMap = view.tab === 'output' && view.output === 'map';
  const aspect = asMap ? 1 : aspectOf(doc.aspect);

  /* 建立 3D 畫面 */
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let stage: TerrainStage;
    try {
      stage = new TerrainStage(el);
    } catch {
      setWebgl(false);
      return;
    }
    setStage(stage);
    stage.update(tool.now());
    stage.setLook(viewNow().look);
    let timer = 0;
    stage.onLook = (look) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => patchView({ look }), 250);
    };
    const resize = () => {
      const r = el.getBoundingClientRect();
      if (r.width < 2) return;
      const k = Math.min(
        Math.min(2, window.devicePixelRatio || 1),
        1500 / Math.max(r.width, r.height),
      );
      stage.resize(Math.round(r.width * k), Math.round(r.height * k));
    };
    const watch = new ResizeObserver(resize);
    watch.observe(el);
    resize();
    /* 畫不動的裝置：先停住動畫（量開頭幾秒每格花多久） */
    let frames = 0;
    let total = 0;
    const off = stage.view.onFrame((dt) => {
      if (!viewNow().animate || frames < 0) return false;
      frames++;
      if (frames > 5) total += dt;
      if (frames === 25) {
        if (total / 20 > 0.085) {
          patchView({ animate: false });
          toast({ title: S.slow });
        }
        frames = -1;
      }
      return false;
    });
    stage.view.start();
    return () => {
      window.clearTimeout(timer);
      off();
      watch.disconnect();
      setStage(null);
      stage.dispose();
    };
  }, [toast]);

  useEffect(() => {
    getStage()?.update(doc);
  }, [doc]);
  const text = doc.labels.map((l) => l.text).join('');
  const fonts = usePictureFonts(
    doc.labelFont.source === 'google' && text ? [[doc.labelFont.family, doc.labelFont.weight]] : [],
    text,
  );
  useEffect(() => {
    if (fonts) getStage()?.redrawNames();
  }, [fonts]);
  useEffect(() => {
    getStage()?.play(view.animate && !asMap ? doc.seconds : null);
  }, [view.animate, doc.seconds, asMap]);
  useEffect(() => {
    const stage = getStage();
    if (!stage) return;
    stage.setMap(asMap);
    stage.setGrid(asMap && doc.mapGrid ? { cells: doc.mapCells, color: doc.mapGridColor } : null);
    stage.showNames(!asMap || doc.mapLabels);
  }, [asMap, doc.mapGrid, doc.mapCells, doc.mapGridColor, doc.mapLabels]);

  /* 雕刻時左鍵留給筆刷，右鍵與兩指轉動 */
  useEffect(() => {
    const c = getStage()?.view.controls;
    if (!c) return;
    const carve = mode === 'carve';
    c.mouseButtons = {
      LEFT: carve ? null : MOUSE.ROTATE,
      MIDDLE: MOUSE.DOLLY,
      RIGHT: carve ? MOUSE.ROTATE : MOUSE.PAN,
    };
    c.touches = {
      ONE: carve ? null : TOUCH.ROTATE,
      TWO: carve ? TOUCH.DOLLY_ROTATE : TOUCH.DOLLY_PAN,
    };
    if (!carve) getStage()?.setRing(null);
  }, [mode]);

  /* 選到的地標有一個圈 */
  const chosen = doc.things.find((t) => t.id === picked.thing);
  useEffect(() => {
    if (mode !== 'things') return;
    getStage()?.setRing(
      chosen ? { x: chosen.x, z: chosen.z, r: TerrainStage.reach(chosen.size) } : null,
    );
  }, [mode, chosen]);

  /* ---------- 雕刻 ---------- */
  const pen = useRef<{
    id: number;
    stroke: Stroke;
    last: [number, number];
    timer: number;
  } | null>(null);
  const touches = useRef(new Set<number>());

  const dabAt = (x: number, z: number) => {
    const p = pen.current;
    if (!p || p.stroke.path.length >= LONGEST * 2) return;
    p.stroke.path.push(x, z);
    getStage()?.addDab(x / 1000, z / 1000);
  };
  const penDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const stage = getStage();
    const hit = stage?.pick(e.clientX, e.clientY);
    if (!stage || !hit) return;
    const { strokes } = tool.now();
    if (strokes.length >= MAX_STROKES || strokePoints(strokes) >= MAX_POINTS) {
      toast({ title: S.tooMany, tone: 'warning' });
      return;
    }
    const v = viewNow();
    const brush = e.shiftKey
      ? v.brush === 'up'
        ? 'down'
        : v.brush === 'down'
          ? 'up'
          : v.brush
      : v.brush;
    const at: [number, number] = [Math.round(hit.x * 1000), Math.round(hit.z * 1000)];
    const stroke: Stroke = { brush, size: v.size, power: v.power, soft: v.soft, path: [...at] };
    stage.beginStroke(stroke, at[0] / 1000, at[1] / 1000);
    pen.current = {
      id: e.pointerId,
      stroke,
      last: at,
      timer: window.setInterval(() => {
        const p = pen.current;
        /* 按住不動也會繼續 */
        if (p && brush !== 'road' && brush !== 'clear' && brush !== 'flat') dabAt(...p.last);
      }, 70),
    };
  };
  const penMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const stage = getStage();
    if (!stage) return;
    const hit = stage.pick(e.clientX, e.clientY);
    const p = pen.current;
    if (hit && p && p.id === e.pointerId) {
      const to: [number, number] = [Math.round(hit.x * 1000), Math.round(hit.z * 1000)];
      const list = dabsBetween(p.last, to, p.stroke.size);
      for (const at of list) dabAt(...at);
      const end = list.at(-1);
      if (end) p.last = end;
    }
    if (e.pointerType === 'mouse' || p)
      stage.setRing(hit ? { x: hit.x, z: hit.z, r: viewNow().size / 1000 } : null);
  };
  const penUp = (keep: boolean) => {
    const p = pen.current;
    if (!p) return;
    pen.current = null;
    window.clearInterval(p.timer);
    const stage = getStage();
    if (!stage) return;
    if (!keep) {
      stage.cancelStroke();
      return;
    }
    stage.endStroke(() => {
      tool.gesture.begin();
      tool.edit((d) => {
        d.strokes.push(p.stroke);
      });
      tool.gesture.commit();
      return tool.now().strokes;
    });
  };

  /* ---------- 地標、地名 ---------- */
  const held = useRef<{
    id: number;
    kind: 'thing' | 'label';
    item: string;
    moved: boolean;
  } | null>(null);
  const press = useRef<{ x: number; y: number } | null>(null);

  const grab = (e: PointerEvent<HTMLCanvasElement>) => {
    const stage = getStage();
    if (!stage || e.button !== 0) return;
    const item =
      mode === 'things'
        ? stage.pickThing(e.clientX, e.clientY)
        : stage.pickLabel(e.clientX, e.clientY);
    press.current = { x: e.clientX, y: e.clientY };
    if (!item) return;
    onPick(mode === 'things' ? { thing: item } : { label: item });
    stage.view.controls.enabled = false;
    held.current = {
      id: e.pointerId,
      kind: mode === 'things' ? 'thing' : 'label',
      item,
      moved: false,
    };
    tool.gesture.begin();
  };
  const drag = (e: PointerEvent<HTMLCanvasElement>) => {
    const h = held.current;
    if (!h || h.id !== e.pointerId) return;
    const start = press.current;
    if (!h.moved && start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 4) return;
    h.moved = true;
    const hit = getStage()?.pick(e.clientX, e.clientY);
    if (!hit) return;
    tool.edit((d) => {
      const list: { id: string; x: number; z: number }[] = h.kind === 'thing' ? d.things : d.labels;
      const v = list.find((t) => t.id === h.item);
      if (v) {
        v.x = round(hit.x);
        v.z = round(hit.z);
      }
    });
  };
  const drop = (e: PointerEvent<HTMLCanvasElement>) => {
    const stage = getStage();
    const start = press.current;
    press.current = null;
    if (held.current) {
      held.current = null;
      if (stage) stage.view.controls.enabled = true;
      tool.gesture.commit();
      return;
    }
    if (!stage || !start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5) return;
    const hit = stage.pick(e.clientX, e.clientY);
    if (!hit) return;
    const now = tool.now();
    if (mode === 'things') {
      if (now.things.length >= MAX_THINGS) {
        toast({ title: `地標最多 ${MAX_THINGS} 個。`, tone: 'warning' });
        return;
      }
      const t: Thing = {
        id: newId('t'),
        kind: viewNow().thing,
        x: round(hit.x),
        z: round(hit.z),
        size: 100,
        turn: 45,
        raise: 0,
        color: thingColor(viewNow().thing),
      };
      tool.edit((d) => {
        d.things.push(t);
      });
      onPick({ thing: t.id });
    } else {
      if (now.labels.length >= MAX_LABELS) {
        toast({ title: `地名最多 ${MAX_LABELS} 個。`, tone: 'warning' });
        return;
      }
      const l: Label = {
        id: newId('l'),
        text: `地點 ${now.labels.length + 1}`,
        x: round(hit.x),
        z: round(hit.z),
        look: viewNow().labelLook,
        color: '#ffffff',
      };
      tool.edit((d) => {
        d.labels.push(l);
      });
      onPick({ label: l.id });
    }
  };

  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    if (asMap) return;
    if (e.pointerType === 'touch') touches.current.add(e.pointerId);
    if (mode === 'carve') {
      if (touches.current.size > 1) penUp(false);
      else if (e.button === 0) {
        e.currentTarget.setPointerCapture(e.pointerId);
        penDown(e);
      }
    } else if (mode !== 'turn') {
      if (touches.current.size > 1) press.current = null;
      else grab(e);
    }
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    if (asMap) return;
    if (mode === 'carve') {
      if (touches.current.size < 2) penMove(e);
    } else drag(e);
  };
  const up = (e: PointerEvent<HTMLCanvasElement>, keep = true) => {
    touches.current.delete(e.pointerId);
    if (pen.current?.id === e.pointerId) penUp(keep);
    else if (mode === 'things' || mode === 'names') drop(e);
  };

  const spin = (yaw: number, pitch: number) => {
    const stage = getStage();
    if (!stage) return;
    const l = stage.getLook();
    const look = {
      ...l,
      yaw: l.yaw + yaw,
      pitch: Math.max(4, Math.min(89, l.pitch + pitch)),
    };
    stage.setLook(look);
    patchView({ look });
  };
  const zoom = (k: number) => {
    const stage = getStage();
    if (!stage) return;
    const l = stage.getLook();
    const look = { ...l, zoom: Math.max(0.5, Math.min(8, l.zoom * k)) };
    stage.setLook(look);
    patchView({ look });
  };
  const reset = () => {
    getStage()?.setLook(HOME);
    patchView({ look: HOME });
  };
  const keys = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const big = e.shiftKey ? 3 : 1;
    const act: Record<string, () => void> = {
      ArrowLeft: () => spin(-5 * big, 0),
      ArrowRight: () => spin(5 * big, 0),
      ArrowUp: () => spin(0, 4 * big),
      ArrowDown: () => spin(0, -4 * big),
      '+': () => zoom(1.15),
      '=': () => zoom(1.15),
      '-': () => zoom(1 / 1.15),
      Home: reset,
    };
    const run = act[e.key];
    if (!run) return;
    e.preventDefault();
    run();
  };

  const status = asMap
    ? '從正上方看的地圖，格線就是匯出的樣子。'
    : {
        turn: '拖曳轉動、滾輪縮放、右鍵拖曳移動；鍵盤用方向鍵、＋、−。',
        carve: '左鍵拖曳雕刻、右鍵拖曳轉動、滾輪縮放；手機用一指雕刻、兩指轉動。',
        things: '點地面放一個地標；拖曳放好的地標可以搬動。',
        names: '點地面插一個地名；拖曳插好的地名可以搬動。',
      }[mode];

  if (!webgl) return <Notice tone="warning">{S.noWebgl}</Notice>;
  return (
    <Viewport3D
      canvasRef={canvas}
      aspect={aspect}
      background={doc.backdrop && !asMap ? skyColor(doc) : null}
      maxViewportHeight="min(74dvh, 760px)"
      canvasLabel={S.canvas}
      canvasProps={{
        tabIndex: 0,
        'data-testid': 'terrain-canvas',
        onKeyDown: keys,
        onPointerDown: down,
        onPointerMove: move,
        onPointerUp: up,
        onPointerCancel: (e) => up(e, false),
        onPointerLeave: () => {
          if (mode === 'carve' && !pen.current) getStage()?.setRing(null);
        },
        onContextMenu: (e) => e.preventDefault(),
      }}
      toolbar={
        <>
          <Segmented<Mode>
            size="sm"
            aria-label="滑鼠做什麼"
            value={mode}
            onValueChange={(m) => patchView({ tab: m === 'turn' ? 'land' : m })}
            options={[
              { value: 'turn', label: '轉動' },
              { value: 'carve', label: '雕刻' },
              { value: 'things', label: '放地標' },
              { value: 'names', label: '插地名' },
            ]}
          />
          <span className="flex-1" />
          <Button
            size="sm"
            icon={view.animate ? <Pause /> : <Play />}
            disabled={asMap}
            onClick={() => patchView({ animate: !view.animate })}
          >
            {view.animate ? '停住動畫' : '播放動畫'}
          </Button>
          <IconButton
            size="sm"
            label="拉遠"
            icon={<Minus />}
            disabled={asMap}
            onClick={() => zoom(1 / 1.25)}
          />
          <IconButton
            size="sm"
            label="拉近"
            icon={<Plus />}
            disabled={asMap}
            onClick={() => zoom(1.25)}
          />
          <IconButton
            size="sm"
            label="從正上方看"
            icon={<Compass />}
            disabled={asMap}
            onClick={() => {
              const look = { ...HOME, yaw: 0, pitch: 88 };
              getStage()?.setLook(look);
              patchView({ look });
            }}
          />
          <IconButton
            size="sm"
            label="回到原本的角度"
            icon={<RotateCcw />}
            disabled={asMap}
            onClick={reset}
          />
        </>
      }
      footer={<p className="m-0 text-xs text-muted">{status}</p>}
    />
  );
}
