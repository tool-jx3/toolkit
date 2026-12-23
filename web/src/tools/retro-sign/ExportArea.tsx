/** 匯出區（共用的匯出面板）。 */
import { useMemo } from 'react';
import { isAbortError } from '@/core/encode/cancel';
import {
  animationFormats,
  type ExportContext,
  type ExportFormatOption,
  ExportPanel,
  type ExportSettings,
  useWebpSupport,
} from '@/ui';
import { exportAs, frameTotal, isMoving, PIXEL_BUDGET } from './exporting';
import { flickers } from './lamps';
import { notify } from './session';
import {
  docNow,
  type ExportId,
  FPS_CHOICES,
  patchView,
  SCALE_CHOICES,
  useDoc,
  useSession,
  useView,
} from './store';
import { S } from './strings';

const T = S.exp;

export function ExportArea() {
  const d = useDoc((s) => s.data);
  const v = useView((s) => s.data);
  const size = useSession((s) => s.size);
  const webpSupported = useWebpSupport();
  const can = flickers(d);
  const formats = useMemo<ExportFormatOption[]>(() => {
    const moving = animationFormats(['apng', 'webp', 'gif'], { webpSupported });
    return [
      { id: 'png', label: T.png, description: T.pngHint },
      { id: 'times', label: T.times, description: T.timesHint },
      ...moving.map((f, i) =>
        can ? f : { ...f, disabled: true, disabledReason: i === 0 ? T.noMotion : undefined },
      ),
    ];
  }, [webpSupported, can]);

  /* 選了動圖之後又把燈改好（或改成白天）：先當成 PNG，記得原本選的 */
  const format: ExportId = isMoving(v.format) && !can ? 'png' : v.format;
  const moving = isMoving(format);
  const scale = moving ? v.motionScale : v.scale;

  const run = async (set: ExportSettings, ctx: ExportContext) => {
    useSession.setState({ exporting: true, playing: false });
    try {
      const out = await exportAs(docNow(), set, ctx);
      notify({ title: T.done(out.fileName), tone: 'success' });
      return out;
    } catch (e) {
      if (isAbortError(e, ctx.signal)) notify({ title: T.cancelled, tone: 'warning' });
      throw e;
    } finally {
      useSession.setState({ exporting: false });
    }
  };

  const base = size ? { width: size.w, height: size.h } : undefined;
  return (
    <ExportPanel
      copyable={false}
      headerShortcut
      formats={formats}
      settings={{ format, fps: v.fps, plays: v.plays, scale, quantize: v.quantize }}
      onSettingsChange={(n) => {
        const next = n.format as ExportId;
        patchView({
          format: next,
          fps: n.fps,
          plays: n.plays,
          quantize: n.quantize,
          /* 換格式時倍率照各自記得的，不互相影響 */
          ...(next !== format ? {} : moving ? { motionScale: n.scale } : { scale: n.scale }),
        });
      }}
      baseSize={base}
      fpsOptions={FPS_CHOICES}
      scaleOptions={SCALE_CHOICES}
      estimate={
        moving && base
          ? {
              width: Math.round(base.width * scale),
              height: Math.round(base.height * scale),
              frames: frameTotal(d, v.fps),
              duration: d.motion.seconds,
            }
          : null
      }
      pixelBudget={{ max: PIXEL_BUDGET, message: T.budget }}
      loopHint={undefined}
      resetKey={JSON.stringify(d)}
      onExport={run}
    />
  );
}
