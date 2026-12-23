/** 預覽：播動畫、拖曳轉身與換高度、點一下選人；匯出走路圖時換成走路圖。 */
import { Pause, Play, RotateCcw } from 'lucide-react';
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react';
import { Button, IconButton, Stage } from '@/ui';
import { pickedIndex } from '@/ui/PickList';
import { sheetSize } from './exporting';
import { initialDoc, tool } from './model';
import { paintScene, SheetCanvas } from './Shots';
import { boundsOf, lengthOf, shotSize, spotsOf } from './scene';
import { clock, patchView, useView } from './session';
import { S } from './strings';

const turned = (v: number) => ((Math.round(v) % 360) + 360) % 360;

export function Preview() {
  const doc = tool.use((d) => d);
  const { tab, output, playing, picked } = useView((s) => s.data);
  const char = doc.chars[pickedIndex(doc.chars, picked)];
  const asSheet = tab === 'output' && output === 'sheet';
  const ref = useRef<HTMLCanvasElement>(null);
  const [dragging, setDragging] = useState(false);
  /* 拖曳時用「整圈都放得下」的範圍，畫面才不會忽大忽小 */
  const bounds = boundsOf(dragging ? { ...doc, turn: 'spin', heading: 0 } : doc);
  const size = asSheet ? sheetSize({ ...doc, sheetZoom: 1 }, char) : shotSize(doc, bounds);

  useEffect(() => {
    const el = ref.current;
    if (!el || asSheet) return;
    paintScene(el, doc, clock.at, bounds);
    if (!playing) return;
    let last = performance.now();
    let shown = 0;
    let id = requestAnimationFrame(function step(now) {
      clock.at = (clock.at + (now - last) / 1000 / lengthOf(doc)) % 1;
      last = now;
      /* 一秒 30 格就夠，省電 */
      if (now - shown > 30) {
        shown = now;
        paintScene(el, doc, clock.at, bounds);
      }
      id = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(id);
  }, [doc, playing, asSheet, bounds]);

  const held = useRef<{
    id: number;
    x: number;
    y: number;
    turn: number;
    tilt: number;
    moved: boolean;
  } | null>(null);
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 || held.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    held.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      turn: doc.heading,
      tilt: doc.tilt,
      moved: false,
    };
    tool.gesture.begin();
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const h = held.current;
    if (!h || h.id !== e.pointerId) return;
    const [dx, dy] = [e.clientX - h.x, e.clientY - h.y];
    if (!h.moved && Math.hypot(dx, dy) < 5) return;
    h.moved = true;
    setDragging(true);
    tool.edit((d) => {
      d.heading = turned(h.turn + dx * 0.8);
      /* 觸控的上下滑留給捲動頁面 */
      if (e.pointerType !== 'touch')
        d.tilt = Math.round(Math.min(80, Math.max(0, h.tilt + dy * 0.3)));
    });
  };
  const up = (e: PointerEvent<HTMLCanvasElement>) => {
    const h = held.current;
    if (!h || h.id !== e.pointerId) return;
    held.current = null;
    setDragging(false);
    tool.gesture.commit();
    if (h.moved || e.type === 'pointercancel') return;
    const box = e.currentTarget.getBoundingClientRect();
    const k = (bounds.right - bounds.left) / box.width;
    const x = bounds.left + (e.clientX - box.left) * k;
    const spots = spotsOf(doc, clock.at);
    let best = 0;
    spots.forEach((s, i) => {
      if (Math.abs(s.x - x) < Math.abs(spots[best].x - x)) best = i;
    });
    patchView({ picked: doc.chars[best].id });
  };
  const keys = (e: KeyboardEvent<HTMLCanvasElement>) => {
    const act: Record<string, () => void> = {
      ArrowLeft: () =>
        tool.edit((d) => {
          d.heading = turned(d.heading - 15);
        }),
      ArrowRight: () =>
        tool.edit((d) => {
          d.heading = turned(d.heading + 15);
        }),
      ArrowUp: () =>
        tool.edit((d) => {
          d.tilt = Math.min(80, d.tilt + 4);
        }),
      ArrowDown: () =>
        tool.edit((d) => {
          d.tilt = Math.max(0, d.tilt - 4);
        }),
      ' ': () => patchView({ playing: !playing }),
    };
    const run = act[e.key];
    if (!run) return;
    e.preventDefault();
    run();
  };

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Stage
        width={size.width}
        height={size.height}
        pixelated
        fitUpscale
        maxViewportHeight="min(68dvh, 640px)"
        backgrounds={!asSheet && doc.backdrop ? [] : ['checker', 'light', 'dark']}
        toolbarExtra={
          asSheet ? undefined : (
            <>
              <Button
                size="sm"
                icon={playing ? <Pause /> : <Play />}
                onClick={() => patchView({ playing: !playing })}
              >
                {playing ? '暫停' : '播放'}
              </Button>
              <IconButton
                size="sm"
                label="回到原本的角度"
                icon={<RotateCcw />}
                onClick={() =>
                  tool.edit((d) => {
                    const o = initialDoc();
                    d.heading = o.heading;
                    d.tilt = o.tilt;
                  })
                }
              />
            </>
          )
        }
      >
        {asSheet ? (
          <SheetCanvas doc={doc} char={char} />
        ) : (
          <canvas
            ref={ref}
            tabIndex={0}
            role="img"
            aria-label={S.canvas}
            data-testid="voxel-walker-canvas"
            className="focus-visible:focus-ring block size-full cursor-grab touch-pan-y active:cursor-grabbing [image-rendering:pixelated]"
            style={{ background: doc.backdrop ? doc.back : undefined }}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onKeyDown={keys}
          />
        )}
      </Stage>
      <p className="m-0 text-xs text-muted">
        {asSheet
          ? `${char.name || '這個角色'}的走路圖。格線只在這裡顯示，不會存進檔案。`
          : `左右拖曳轉身、上下拖曳換高度${doc.chars.length > 1 ? '，點一下選人' : ''}；鍵盤用方向鍵，空白鍵暫停。`}
      </p>
    </div>
  );
}
