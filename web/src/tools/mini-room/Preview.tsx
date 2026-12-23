/** 預覽：3D 畫面、轉動與縮放、放東西、搬東西。 */
import { Compass, Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { type KeyboardEvent, type PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { Button, IconButton, Notice, Segmented, useToast } from '@/ui';
import { Viewport3D } from '@/ui/Viewport3D';
import { pieceOf } from './furniture';
import { mapGrid, poseOf, restHeight, riders, toSpot } from './layout';
import { aspectOf, assetIds, assets, type Item, MAX_ITEMS, tool } from './model';
import { getStage, patchView, setStage, useView, viewNow } from './session';
import { HOME, RoomStage, skyColor } from './stage';
import { S } from './strings';

export const newId = (): string =>
  `i${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;

export function Preview({
  picked,
  onPick,
}: {
  picked: string | null;
  onPick: (id: string | null) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const doc = tool.use((d) => d);
  const view = useView((s) => s.data);
  const toast = useToast();
  const [webgl, setWebgl] = useState(true);
  const placing = view.tab === 'things';
  const asMap = view.tab === 'output' && view.output === 'map';
  const grid = mapGrid(doc);
  const aspect = asMap
    ? (grid.cols + grid.margin * 2) / (grid.rows + grid.margin * 2)
    : aspectOf(doc.aspect);
  const ids = useMemo(() => assetIds(doc).filter((x): x is string => !!x), [doc]);
  const { bitmaps } = useAssetBitmaps(assets, ids);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let stage: RoomStage;
    try {
      stage = new RoomStage(el);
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
    /* 畫不動的裝置：先停住火光（量開頭幾秒每格花多久） */
    let frames = 0;
    let total = 0;
    const off = stage.view.onFrame((dt) => {
      if (!viewNow().animate || !stage.lively || frames < 0) return false;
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
    getStage()?.update(doc, bitmaps);
  }, [doc, bitmaps]);
  useEffect(() => {
    getStage()?.play(view.animate && !asMap ? doc.seconds : null);
  }, [view.animate, doc.seconds, asMap]);
  useEffect(() => {
    getStage()?.setMap(asMap);
  }, [asMap]);
  useEffect(() => {
    void doc;
    getStage()?.setRing(placing && !asMap ? picked : null);
  }, [placing, asMap, picked, doc]);

  /* ---------- 放東西、搬東西 ---------- */
  const held = useRef<{
    id: number;
    item: string;
    with: { id: string; dx: number; dz: number; lift: number }[];
    /** 按下的地方離東西的中心多遠 */
    dx: number;
    dz: number;
    y: number;
    moved: boolean;
  } | null>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const touches = useRef(new Set<number>());

  const grab = (e: PointerEvent<HTMLCanvasElement>) => {
    const stage = getStage();
    if (!stage || e.button !== 0) return;
    press.current = { x: e.clientX, y: e.clientY };
    const id = stage.pickItem(e.clientX, e.clientY);
    const d = tool.now();
    const item = d.items.find((i) => i.id === id);
    if (!item) return;
    onPick(item.id);
    stage.view.controls.enabled = false;
    const p = poseOf(item, d);
    const at = stage.pickAt(e.clientX, e.clientY, p.y) ?? p;
    held.current = {
      id: e.pointerId,
      item: item.id,
      dx: p.x - at.x,
      dz: p.z - at.z,
      y: p.y,
      moved: false,
      with: riders(item, d.items, d).flatMap((r) => {
        const o = d.items.find((i) => i.id === r);
        if (!o) return [];
        const q = poseOf(o, d);
        return [{ id: r, dx: q.x - p.x, dz: q.z - p.z, lift: o.raise - item.raise }];
      }),
    };
    tool.gesture.begin();
  };
  const drag = (e: PointerEvent<HTMLCanvasElement>) => {
    const h = held.current;
    const stage = getStage();
    if (!h || !stage || h.id !== e.pointerId) return;
    const start = press.current;
    if (!h.moved && start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 4) return;
    h.moved = true;
    const wall = (() => {
      const i = tool.now().items.find((v) => v.id === h.item);
      return i ? pieceOf(i.kind).wall !== undefined : false;
    })();
    const hit = wall
      ? stage.pick(e.clientX, e.clientY, true)
      : stage.pickAt(e.clientX, e.clientY, h.y);
    if (!hit) return;
    const fine = e.shiftKey ? 100 : 20;
    const snap = (v: number) => Math.round(v * fine) / fine;
    tool.edit((d) => {
      const i = d.items.find((v) => v.id === h.item);
      if (!i) return;
      const x = snap(wall ? hit.x : hit.x + h.dx);
      const z = snap(wall ? hit.z : hit.z + h.dz);
      Object.assign(i, toSpot(i.kind, i.size, x, z, d));
      if (wall) return;
      const p = pieceOf(i.kind);
      if (p.small || !p.hang)
        i.raise = restHeight(
          i.kind,
          x,
          z,
          d.items.filter((o) => !h.with.some((w) => w.id === o.id)),
          d,
          i.id,
        );
      for (const w of h.with) {
        const o = d.items.find((v) => v.id === w.id);
        if (!o) continue;
        Object.assign(o, toSpot(o.kind, o.size, x + w.dx, z + w.dz, d));
        o.raise = i.raise + w.lift;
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
    const { kind } = viewNow();
    const p = pieceOf(kind);
    const hit = stage.pick(e.clientX, e.clientY, p.wall !== undefined);
    if (!hit) {
      onPick(null);
      return;
    }
    const d = tool.now();
    if (d.items.length >= MAX_ITEMS) {
      toast({ title: `東西最多 ${MAX_ITEMS} 個。`, tone: 'warning' });
      return;
    }
    const item: Item = {
      id: newId(),
      kind,
      ...toSpot(kind, 100, hit.x, hit.z, d),
      raise: restHeight(kind, hit.x, hit.z, d.items, d),
      turn: 0,
      size: 100,
      color: p.color,
      image: null,
    };
    tool.edit((v) => {
      v.items.push(item);
    });
    onPick(item.id);
  };

  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    if (asMap) return;
    if (e.pointerType === 'touch') touches.current.add(e.pointerId);
    if (!placing) return;
    if (touches.current.size > 1) press.current = null;
    else grab(e);
  };
  const up = (e: PointerEvent<HTMLCanvasElement>) => {
    touches.current.delete(e.pointerId);
    if (placing) drop(e);
  };

  const look = (change: (l: typeof HOME) => typeof HOME) => {
    const stage = getStage();
    if (!stage) return;
    const next = change(stage.getLook());
    stage.setLook(next);
    patchView({ look: next });
  };
  const spin = (yaw: number, pitch: number) =>
    look((l) => ({ ...l, yaw: l.yaw + yaw, pitch: Math.max(4, Math.min(88, l.pitch + pitch)) }));
  const zoom = (k: number) => look((l) => ({ ...l, zoom: Math.max(0.5, Math.min(8, l.zoom * k)) }));
  const change = (fn: (i: Item) => void) =>
    tool.edit((d) => {
      const i = d.items.find((v) => v.id === picked);
      if (i) fn(i);
    });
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
      Home: () => look(() => HOME),
    };
    if (placing && picked) {
      const turn = () =>
        change((i) => {
          i.turn = (i.turn + (e.shiftKey ? 345 : 45)) % 360;
        });
      Object.assign(act, {
        r: turn,
        R: turn,
        Delete: () => {
          tool.edit((d) => {
            d.items = d.items.filter((i) => i.id !== picked);
          });
          onPick(null);
        },
      });
    }
    const run = act[e.key];
    if (!run) return;
    e.preventDefault();
    run();
  };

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
        'data-testid': 'mini-room-canvas',
        onKeyDown: keys,
        onPointerDown: down,
        onPointerMove: drag,
        onPointerUp: up,
        onPointerCancel: up,
        onContextMenu: (e) => e.preventDefault(),
      }}
      toolbar={
        <>
          <Segmented<'turn' | 'things'>
            size="sm"
            aria-label="滑鼠做什麼"
            value={placing ? 'things' : 'turn'}
            onValueChange={(m) => patchView({ tab: m === 'turn' ? 'room' : 'things' })}
            options={[
              { value: 'turn', label: '轉動' },
              { value: 'things', label: '放東西、搬東西' },
            ]}
          />
          <span className="flex-1" />
          <Button
            size="sm"
            icon={view.animate ? <Pause /> : <Play />}
            disabled={asMap}
            onClick={() => patchView({ animate: !view.animate })}
          >
            {view.animate ? '停住火光' : '播放火光'}
          </Button>
          <IconButton
            size="sm"
            label="拉遠"
            icon={<Minus />}
            disabled={asMap}
            onClick={() => zoom(0.8)}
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
            onClick={() => look(() => ({ ...HOME, yaw: 0, pitch: 88 }))}
          />
          <IconButton
            size="sm"
            label="回到原本的角度"
            icon={<RotateCcw />}
            disabled={asMap}
            onClick={() => look(() => HOME)}
          />
        </>
      }
      footer={
        <p className="m-0 text-xs text-muted">
          {asMap
            ? '從正上方看的地圖；格線在匯出時畫上去。'
            : placing
              ? '點空的地方放一個，拖曳放好的可以搬動；R 轉 45°，Delete 拿掉。'
              : '拖曳轉動、滾輪縮放、右鍵拖曳移動；鍵盤用方向鍵、＋、−。'}
        </p>
      }
    />
  );
}
