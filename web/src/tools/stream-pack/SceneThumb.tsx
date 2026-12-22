/** 場景的小圖（風格、範例的縮圖）：同一份畫面，靜止、縮放到外框的寬度（16:9） */
import { useEffect, useRef, useState } from 'react';
import { SceneView } from './SceneView';
import { type SceneSpec, STAGE_H, STAGE_W } from './scene/spec';

const NO_IMAGES = {};

export function SceneThumb({ spec }: { spec: SceneSpec }) {
  const box = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <span
      ref={box}
      aria-hidden
      className="pointer-events-none relative block aspect-video w-full overflow-hidden rounded-sm"
    >
      {width > 0 ? (
        <span
          className="absolute top-0 left-0 block"
          style={{
            width: STAGE_W,
            height: STAGE_H,
            transform: `scale(${width / STAGE_W})`,
            transformOrigin: '0 0',
          }}
        >
          <SceneView spec={spec} images={NO_IMAGES} hold="start" replayKey={0} still label="" />
        </span>
      ) : null}
    </span>
  );
}
