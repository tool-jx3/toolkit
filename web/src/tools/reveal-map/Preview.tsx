/** 預覽欄：帶團用的一排、工具列、GM 的畫面、狀態列、匯出。沒有地圖時是放進圖片的畫面。 */
import { Check, Sparkles, Undo2, X } from 'lucide-react';
import { useMemo } from 'react';
import { pickFiles } from '@/core/files';
import {
  Button,
  COARSE_POINTER,
  ExportPanel,
  type ExportSettings,
  Field,
  ImageDrop,
  Notice,
  Segmented,
  Toggle,
  useMediaQuery,
  useToast,
} from '@/ui';
import { addSample, IMAGE_ACCEPT, reselectImage } from './actions';
import { Board, backPolygon, cancelPolygon, finishPolygon, useSketch } from './Board';
import { reloadSurface, useEngine } from './engine';
import { exportMap, exportSize } from './exporting';
import { LiveBar } from './LiveBar';
import { MARKS_MAX, type MapDoc } from './model';
import {
  docNow,
  EXPORT_SCALES,
  type ExportKind,
  patchView,
  useCurrentMap,
  useDoc,
  useView,
  viewNow,
} from './store';
import { S } from './strings';
import { Toolbar } from './Toolbar';
import { useAddMaps } from './useAddMaps';

function StatusLine() {
  const tool = useView((s) => s.data.tool);
  const boxCells = useView((s) => s.data.boxCells);
  const ratio = useEngine((s) => s.ratio);
  const status = useEngine((s) => s.status);
  const points = useSketch((s) => s.pts.length);
  const measured = useSketch((s) => s.measure);
  const coarse = useMediaQuery(COARSE_POINTER);
  const hint =
    tool === 'box'
      ? S.hints.box(boxCells)
      : tool === 'measure' && measured
        ? S.hints.measured(measured)
        : S.hints[tool];
  return (
    <div className="flex min-h-7 min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
      <span className="min-w-0 flex-1 basis-48" data-testid="hint">
        <strong className="mr-1.5 font-semibold text-fg">{S.tools[tool]}</strong>
        {tool === 'poly' && points ? S.hints.polyPoints(points) : hint}
        {coarse ? S.hints.touch : null}
      </span>
      {tool === 'poly' && points ? (
        <span className="flex gap-1.5">
          <Button size="sm" icon={<Undo2 />} onClick={backPolygon}>
            {S.keys.back}
          </Button>
          <Button size="sm" icon={<X />} onClick={cancelPolygon}>
            {S.poly.cancel}
          </Button>
          <Button
            size="sm"
            variant="primary"
            icon={<Check />}
            disabled={points < 3}
            onClick={finishPolygon}
            data-testid="poly-done"
          >
            {S.poly.done}
          </Button>
        </span>
      ) : null}
      <span className="shrink-0 tabular-nums" role="status" data-testid="ratio">
        {status === 'loading' ? S.board.loading : status === 'ready' ? S.board.shown(ratio) : ''}
      </span>
    </div>
  );
}

function ExportArea({ map }: { map: MapDoc }) {
  const doc = useDoc((s) => s.data);
  const v = useView((s) => s.data);
  const ready = useEngine((s) => s.status === 'ready' && s.map === map.id);
  const formats = useMemo(
    () => [
      { id: 'view', label: S.exports.view, description: S.exports.viewDesc },
      { id: 'mask', label: S.exports.mask, description: S.exports.maskDesc },
    ],
    [],
  );
  const settings: ExportSettings = {
    format: v.exportKind,
    fps: 10,
    plays: 0,
    scale: v.exportScale,
    quantize: false,
  };
  /* 內容變了（揭開、標記、格線…）上一次的結果就作廢 */
  const key = useMemo(
    () => ({ doc, map, k: v.exportKind, c: v.exportClear, m: v.exportMarks, b: v.exportBw }),
    [doc, map, v.exportKind, v.exportClear, v.exportMarks, v.exportBw],
  );
  return (
    <ExportPanel
      title={S.exports.title}
      headerShortcut
      formats={formats}
      baseSize={exportSize(map, 1)}
      scaleOptions={EXPORT_SCALES}
      settings={settings}
      onSettingsChange={(n) =>
        patchView({ exportKind: n.format as ExportKind, exportScale: n.scale })
      }
      resetKey={key}
      sizeWarningHint={S.exports.tooHeavy}
      extra={
        v.exportKind === 'view' ? (
          <>
            <Field label={S.exports.clear} layout="inline">
              <Toggle
                checked={v.exportClear}
                onCheckedChange={(on) => patchView({ exportClear: on })}
              />
            </Field>
            <Field label={S.exports.marks} layout="inline">
              <Toggle
                checked={v.exportMarks}
                onCheckedChange={(on) => patchView({ exportMarks: on })}
              />
            </Field>
          </>
        ) : (
          <Field label={S.exports.style}>
            <Segmented<'curtain' | 'bw'>
              size="sm"
              value={v.exportBw ? 'bw' : 'curtain'}
              onValueChange={(x) => patchView({ exportBw: x === 'bw' })}
              options={[
                { value: 'curtain', label: S.exports.curtain },
                { value: 'bw', label: S.exports.bw },
              ]}
            />
          </Field>
        )
      }
      onExport={(s, ctx) => {
        if (!ready) return Promise.reject(new Error(S.board.loading));
        return exportMap(
          docNow(),
          map,
          { ...viewNow(), exportKind: s.format as ExportKind, exportScale: s.scale },
          ctx,
        );
      }}
    />
  );
}

function Start() {
  const add = useAddMaps();
  const toast = useToast();
  return (
    <div
      className="flex min-h-72 flex-col items-stretch justify-center gap-3 rounded-lg border border-border bg-surface p-5"
      data-testid="start"
    >
      <h2 className="m-0 text-lg font-semibold">{S.start.title}</h2>
      <ImageDrop
        multiple
        accept={IMAGE_ACCEPT}
        label={S.start.label}
        hint={S.start.hint}
        onFiles={add}
      />
      <Button
        className="self-center"
        icon={<Sparkles />}
        onClick={() =>
          void addSample(S.start.sampleName).catch(() =>
            toast({ title: S.images.failed(S.start.sampleName), tone: 'danger' }),
          )
        }
        data-testid="start-sample"
      >
        {S.start.sample}
      </Button>
    </div>
  );
}

function Missing({ map }: { map: MapDoc }) {
  const toast = useToast();
  return (
    <Notice
      tone="danger"
      action={
        <Button
          size="sm"
          onClick={async () => {
            const [file] = await pickFiles({ accept: IMAGE_ACCEPT });
            if (!file) return;
            const ok = await reselectImage(map, file).catch(() => false);
            if (ok) reloadSurface();
            else
              toast({
                title: S.images.wrongSize(map.image.width, map.image.height),
                tone: 'danger',
              });
          }}
        >
          {S.board.reselect}
        </Button>
      }
    >
      {S.board.missing}
    </Notice>
  );
}

export function Preview() {
  const map = useCurrentMap();
  const missing = useEngine((s) => s.status === 'missing');
  const toast = useToast();
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <LiveBar map={map} />
      {map ? (
        <>
          <div className="flex min-w-0 flex-col gap-2">
            <Toolbar map={map} />
            {missing ? <Missing map={map} /> : null}
            <Board
              map={map}
              onFull={() => toast({ title: S.marks.full(MARKS_MAX), tone: 'warning' })}
            />
            <StatusLine />
          </div>
          <ExportArea map={map} />
        </>
      ) : (
        <Start />
      )}
    </div>
  );
}
