/**
 * 疊在預覽上轉鏡頭（skill-fx 與 game-vfx 共用）：拖曳轉動、滾輪與兩指縮放、Shift 拖曳移動，也可以用鍵盤。
 * 文件的 `camera` 要有 yaw、pitch（弧度）、zoom（倍）、x、y（短邊的一半＝1）；拖完、滾輪停下來才記一步復原。
 *
 *   export const { CameraPad, useOrbit } = createCameraPad(tool, CAMERA_LIMITS);
 */
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import type { DocTool } from '@/core/storage';
import { createPointerGesture } from './pointerGesture';

type Key = 'yaw' | 'pitch' | 'zoom' | 'x' | 'y';
type Spot = Record<Key, number>;
export type CameraLimits = Readonly<Record<Key, readonly [number, number]>>;
/** 角度收進正負半圈 */
export const turnYaw = (v: number) => v - Math.PI * 2 * Math.round(v / (Math.PI * 2));

interface Orbit {
  down: (id: number, x: number, y: number) => void;
  move: (id: number, x: number, y: number, side: number, shift: boolean) => void;
  up: (id: number) => void;
  active: () => boolean;
  /** 滾輪；停下來才記一步復原 */
  zoom: (delta: number) => void;
  /** 方向鍵、加減號；用到的回傳 true */
  key: (e: KeyboardEvent) => boolean;
}
/** 滾輪要攔下來，頁面才不會跟著捲 */
export function useWheelZoom(ref: { current: HTMLElement | null }, orbit: Orbit) {
  const now = useRef(orbit);
  now.current = orbit;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      /* 按住 Ctrl 是放大整個預覽，交給舞台 */
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      now.current.zoom(e.deltaMode ? e.deltaY * 33 : e.deltaY);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [ref]);
}
export const sideOf = (el: HTMLElement) => {
  const r = el.getBoundingClientRect();
  return Math.max(1, Math.min(r.width, r.height));
};
export const PAD_CLASS =
  'absolute inset-0 block size-full touch-none appearance-none border-0 bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset';

export function createCameraPad<D extends { camera: Spot }>(
  tool: DocTool<D>,
  limits: CameraLimits,
) {
  const keep = (k: Key, v: number) => Math.min(limits[k][1], Math.max(limits[k][0], v));
  const spot = (): Spot => {
    const { yaw, pitch, zoom, x, y } = tool.now().camera;
    return { yaw, pitch, zoom, x, y };
  };
  const aim = (next: Partial<Spot>) =>
    tool.edit((d) => {
      for (const k of Object.keys(next) as Key[])
        d.camera[k] = keep(k, k === 'yaw' ? turnYaw(next.yaw!) : next[k]!);
    });

  /** 拖曳、縮放鏡頭的事件；用在預覽和試放 */
  function useOrbit(): Orbit {
    const [gesture] = useState(createPointerGesture);
    const from = useRef<Spot>(spot());
    const wheel = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    useEffect(() => () => clearTimeout(wheel.current), []);
    return {
      down(id: number, x: number, y: number) {
        if (!gesture.active()) tool.gesture.begin();
        if (gesture.down(id, x, y)) from.current = spot();
      },
      move(id: number, x: number, y: number, side: number, shift: boolean) {
        const g = gesture.move(id, x, y);
        if (!g) return;
        const f = from.current;
        const slide = { x: f.x + (2 * g.dx) / side, y: f.y - (2 * g.dy) / side };
        if (g.kind === 'pinch') aim({ ...slide, zoom: f.zoom * g.scale });
        else if (shift) aim(slide);
        else aim({ yaw: f.yaw + (g.dx / side) * 3.6, pitch: f.pitch + (g.dy / side) * 3.6 });
      },
      up(id: number) {
        if (gesture.up(id)) from.current = spot();
        if (!gesture.active()) tool.gesture.commit();
      },
      active: () => gesture.active(),
      zoom(delta: number) {
        if (wheel.current === undefined) tool.gesture.begin();
        clearTimeout(wheel.current);
        wheel.current = setTimeout(() => {
          wheel.current = undefined;
          tool.gesture.commit();
        }, 350);
        aim({ zoom: spot().zoom * Math.exp(-Math.max(-240, Math.min(240, delta)) * 0.0012) });
      },
      key(e: KeyboardEvent): boolean {
        const { yaw, pitch, zoom } = spot();
        const next: Partial<Spot> | undefined = {
          ArrowLeft: { yaw: yaw - 0.1 },
          ArrowRight: { yaw: yaw + 0.1 },
          ArrowUp: { pitch: pitch - 0.1 },
          ArrowDown: { pitch: pitch + 0.1 },
          '+': { zoom: zoom * 1.1 },
          '=': { zoom: zoom * 1.1 },
          '-': { zoom: zoom / 1.1 },
        }[e.key];
        if (!next || e.ctrlKey || e.metaKey || e.altKey) return false;
        e.preventDefault();
        e.stopPropagation();
        aim(next);
        return true;
      },
    };
  }
  function CameraPad() {
    const ref = useRef<HTMLButtonElement>(null);
    const orbit = useOrbit();
    useWheelZoom(ref, orbit);
    return (
      <button
        ref={ref}
        type="button"
        data-testid="camera-pad"
        aria-label="轉鏡頭：拖曳或方向鍵轉動，滾輪或加減號縮放"
        className={`${PAD_CLASS} cursor-grab active:cursor-grabbing`}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          orbit.down(e.pointerId, e.clientX, e.clientY);
        }}
        onPointerMove={(e) =>
          orbit.move(e.pointerId, e.clientX, e.clientY, sideOf(e.currentTarget), e.shiftKey)
        }
        onPointerUp={(e) => orbit.up(e.pointerId)}
        onPointerCancel={(e) => orbit.up(e.pointerId)}
        onKeyDown={orbit.key}
      />
    );
  }
  return { CameraPad, useOrbit };
}
