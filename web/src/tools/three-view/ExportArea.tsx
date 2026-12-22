/** 匯出區（共用的匯出面板）：動圖與影片加上動作的設定、3D 檔加上最長邊、玩家的 HTML 可以先開新視窗試玩。 */
import { ExternalLink } from 'lucide-react';
import { useMemo, useState } from 'react';
import { isAbortError } from '@/core/encode/cancel';
import { openHtmlWindow } from '@/core/interactive';
import { canSeal } from '@/core/interactive/seal';
import {
  animationFormats,
  Button,
  type ExportContext,
  type ExportFormatOption,
  ExportPanel,
  type ExportSettings,
  Field,
  Notice,
  Segmented,
  Slider,
  Toggle,
  useWebpSupport,
} from '@/ui';
import { THIN, thinSpot } from './box';
import {
  type ExportJob,
  exportAs,
  frameTotal,
  PICTURE,
  PIXEL_BUDGET,
  playerHtml,
} from './exporting';
import { answerList, LIMIT, MOTION_KINDS } from './model';
import { SUGGESTED_SECONDS } from './motion';
import { getStage, notify, riddlePose, troubleText } from './session';
import {
  docNow,
  type ExportId,
  FPS_CHOICES,
  patchView,
  SCALE_CHOICES,
  step,
  tweak,
  useDoc,
  useSession,
  useView,
  whenReady,
} from './store';
import { S } from './strings';
import type { Surface } from './surface';

const T = S.exp;
const MOVING: readonly string[] = ['apng', 'gif', 'webp', 'video'];

function MotionFields() {
  const m = useDoc((s) => s.data.motion);
  return (
    <>
      <Field label={S.motion.label} hint={S.motion.hint[m.kind]}>
        <Segmented
          fullWidth
          value={m.kind}
          onValueChange={(kind) =>
            step((d) => {
              if (d.motion.seconds === SUGGESTED_SECONDS[d.motion.kind])
                d.motion.seconds = SUGGESTED_SECONDS[kind];
              d.motion.kind = kind;
            })
          }
          options={MOTION_KINDS.map((k) => ({ value: k, label: S.motion.kinds[k] }))}
        />
      </Field>
      <Field label={S.motion.seconds}>
        <Slider
          value={m.seconds}
          min={LIMIT.seconds[0]}
          max={LIMIT.seconds[1]}
          step={0.5}
          unit={S.solid.seconds}
          onChange={(v) =>
            tweak((d) => {
              d.motion.seconds = v;
            })
          }
        />
      </Field>
      <Field label={S.motion.hold} layout="inline" hidden={m.kind === 'sway'}>
        <Toggle
          checked={m.hold}
          onCheckedChange={(v) =>
            step((d) => {
              d.motion.hold = v;
            })
          }
        />
      </Field>
    </>
  );
}

/** 等圖片存好、立體跟上設定，再拿目前的作業 */
async function jobNow(signal?: AbortSignal): Promise<ExportJob> {
  await whenReady(signal);
  const { solid, trouble } = useSession.getState();
  /* 停下來、做不出來時，畫面上的可能還是上一個立體：不拿它匯出 */
  if (trouble) throw new Error(troubleText(trouble));
  if (!solid) throw new Error(T.notReady);
  const doc = docNow();
  if (answerList(doc.riddle.answer).length && !canSeal()) throw new Error(S.riddle.lockOff);
  return { doc, solid, riddle: riddlePose(doc), stage: getStage() };
}

function TryButton() {
  const [busy, setBusy] = useState(false);
  const solid = useSession((s) => s.solid);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <Button
        icon={<ExternalLink />}
        loading={busy}
        disabled={!solid || busy}
        data-testid="try-player"
        onClick={async () => {
          setBusy(true);
          try {
            if (!openHtmlWindow(await playerHtml(await jobNow())))
              notify({ title: T.popup, tone: 'warning' });
          } catch (e) {
            notify({ title: e instanceof Error ? e.message : String(e), tone: 'danger' });
          } finally {
            setBusy(false);
          }
        }}
      >
        {T.try}
      </Button>
      <span className="text-xs text-muted">{T.tryNote}</span>
    </div>
  );
}

/** 一格太薄、可能印不出來時提醒（不擋匯出） */
function ThinNotice({ surface, longest }: { surface: Surface; longest: number }) {
  const thin = useMemo(() => thinSpot(surface, longest), [surface, longest]);
  if (!thin) return null;
  /* 0.796 不寫成 0.80（看起來像夠厚） */
  const mm = Math.min(thin.mm, THIN - 0.01).toFixed(2);
  return (
    <Notice tone="warning">
      <span data-testid="thin">{T.thin(mm, thin.longest)}</span>
    </Notice>
  );
}

export function ExportArea() {
  const d = useDoc((s) => s.data);
  const v = useView((s) => s.data);
  const { solid, webgl } = useSession();
  const webpSupported = useWebpSupport();
  const formats = useMemo<ExportFormatOption[]>(() => {
    const f = T.formats;
    const all: ExportFormatOption[] = [
      ...animationFormats(['apng', 'gif', 'webp'], { webpSupported }),
      { id: 'video', label: f.video, description: f.videoHint, animated: true },
      { id: 'png', label: f.png, description: f.pngHint },
      { id: 'sheet', label: f.sheet, description: f.sheetHint, sized: false },
      { id: 'html', label: f.html, description: f.htmlHint, sized: false },
      { id: 'glb', label: f.glb, description: f.glbHint, sized: false },
      { id: 'stl', label: f.stl, description: f.stlHint, sized: false },
    ];
    if (webgl) return all;
    /* 沒有 WebGL：只剩不用畫的（說明在預覽上，這裡只停用） */
    return all.map((o) => (o.id === 'html' || o.id === 'stl' ? o : { ...o, disabled: true }));
  }, [webpSupported, webgl]);

  const run = async (set: ExportSettings, ctx: ExportContext) => {
    const job = await jobNow(ctx.signal);
    useSession.setState({ exporting: true, playing: false });
    job.stage?.beginShots();
    try {
      const out = await exportAs(job, set, ctx);
      const name = 'files' in out ? `${out.zipName}（${out.files.length}）` : out.fileName;
      notify({ title: T.done(name), tone: 'success' });
      return out;
    } catch (e) {
      if (isAbortError(e, ctx.signal)) notify({ title: T.cancelled, tone: 'warning' });
      throw e;
    } finally {
      job.stage?.endShots();
      useSession.setState({ exporting: false });
    }
  };

  const moving = MOVING.includes(v.format);
  const size = Math.round(PICTURE * v.scale);
  return (
    <ExportPanel
      headerShortcut
      formats={formats}
      settings={{
        format: v.format,
        fps: v.fps,
        plays: v.plays,
        scale: v.scale,
        quantize: v.quantize,
      }}
      onSettingsChange={(n) =>
        patchView({
          format: n.format as ExportId,
          fps: n.fps,
          plays: n.plays,
          scale: n.scale,
          quantize: n.quantize,
        })
      }
      baseSize={{ width: PICTURE, height: PICTURE }}
      fpsOptions={FPS_CHOICES}
      scaleOptions={SCALE_CHOICES}
      estimate={
        moving
          ? {
              width: size,
              height: size,
              frames: frameTotal(d, v.fps),
              duration: d.motion.seconds,
            }
          : null
      }
      pixelBudget={{ max: PIXEL_BUDGET, message: T.budget }}
      resetKey={`${JSON.stringify(d)}|${solid?.ms ?? 0}`}
      extra={
        <div className="flex min-w-0 flex-col gap-3">
          {moving ? <MotionFields /> : null}
          {v.format === 'html' ? <TryButton /> : null}
          {v.format === 'glb' || v.format === 'stl' ? (
            <Field label={T.longest} hint={T.longestHint}>
              <Slider
                value={d.longest}
                min={LIMIT.longest[0]}
                max={LIMIT.longest[1]}
                unit="mm"
                onChange={(n) =>
                  tweak((doc) => {
                    doc.longest = n;
                  })
                }
              />
            </Field>
          ) : null}
          {v.format === 'stl' && solid ? (
            <ThinNotice surface={solid.surface} longest={d.longest} />
          ) : null}
        </div>
      }
      onExport={run}
    />
  );
}
