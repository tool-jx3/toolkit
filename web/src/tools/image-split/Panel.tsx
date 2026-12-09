/**
 * 設定欄：圖片、縮放、每塊的上限、盤面、輸出、CCFOLIA 房間 ZIP（規格 1.2～1.6）。
 */
import { Image as ImageIcon, ImagePlus, RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import { formatBytes } from '@/core/files';
import {
  Button,
  ColorField,
  Field,
  FileDrop,
  GestureScope,
  NumberInput,
  Section,
  Segmented,
  Slider,
  TextInput,
  Toggle,
} from '@/ui';
import { cellText } from './grid';
import {
  DEFAULT_LIMIT,
  limitChanged,
  type OriginMode,
  type OutputFormat,
  PREFIX_MAX,
  RANGES,
  type ResizeMode,
  type RoomKind,
} from './model';
import type { Plan } from './plan';
import { gesture, setImage, setSettings, useSource, useSplit } from './store';
import { problemText, S } from './strings';

/* ---------- 圖片 ---------- */

export function ImageSection({
  onFiles,
  onPick,
}: {
  onFiles: (files: File[]) => void;
  onPick: () => void;
}) {
  const image = useSplit((s) => s.data.image);
  const status = useSource((s) => s.status);
  const pending = useSource((s) => s.pending);
  return (
    <Section title={S.sectionImage}>
      {pending && (
        <p className="text-muted text-sm" role="status" data-testid="image-pending">
          {S.readingFile(pending)}
        </p>
      )}
      <div
        className="flex min-w-0 flex-col gap-3"
        data-testid="image-area"
        data-state={image ? 'loaded' : 'empty'}
      >
        {image ? (
          <div className="flex min-w-0 flex-col gap-1 text-sm" data-testid="image-info">
            <div className="flex min-w-0 items-center gap-2">
              <ImageIcon aria-hidden className="size-4 shrink-0 text-muted" />
              <span className="truncate font-semibold" title={image.name}>
                {image.name || '—'}
              </span>
            </div>
            <div className="text-muted">
              {S.sizePx(image.width, image.height)}｜{formatLabel(image)}｜
              {formatBytes(image.bytes)}
            </div>
            {status === 'loading' && <div className="text-muted">{S.reading}</div>}
            <div className="mt-1 flex flex-wrap gap-2">
              <Button size="sm" icon={<RefreshCw />} onClick={onPick}>
                {S.replace}
              </Button>
              <Button size="sm" variant="ghost" icon={<Trash2 />} onClick={() => setImage(null)}>
                {S.remove}
              </Button>
            </div>
          </div>
        ) : (
          <FileDrop
            aria-label={S.dropAreaLabel}
            accept="image/*"
            filterByAccept={false}
            paste="document"
            icon={<ImagePlus />}
            label={S.dropLabel}
            buttonLabel={S.pickButton}
            hint={S.dropHint}
            onFiles={onFiles}
          />
        )}
      </div>
    </Section>
  );
}

function formatLabel(image: NonNullable<Plan['image']>): string {
  if (image.animated) {
    const base = S.animLabel(image.kind);
    const lossy = image.kind === 'webp' ? `${image.lossless ? S.losslessTag : S.lossyTag}，` : '';
    return `${base}（${lossy}${S.animInfo(image.frames, image.durationMs)}）`;
  }
  if (image.kind === 'webp') return `WebP（${image.lossless ? S.losslessTag : S.lossyTag}）`;
  return S.kindLabel[image.kind];
}

/* ---------- 縮放 ---------- */

export function ResizeSection({ plan }: { plan: Plan | null }) {
  const resize = useSplit((s) => s.data.settings.resize);
  const image = useSplit((s) => s.data.image);
  const width = resize.width > 0 ? resize.width : (image?.width ?? 0);
  return (
    <Section title={S.sectionResize} description={S.resizeHint} persistKey="image-split:resize">
      <Field label={S.resizeMode}>
        <Segmented<ResizeMode>
          value={resize.mode}
          onValueChange={(v) =>
            setSettings((s) => {
              s.resize.mode = v;
              if (v === 'width' && s.resize.width <= 0 && image) s.resize.width = image.width;
            })
          }
          options={(['none', 'percent', 'width'] as const).map((v) => ({
            value: v,
            label: S.resizeModes[v],
          }))}
          fullWidth
        />
      </Field>
      <Field label={S.percent} hidden={resize.mode !== 'percent'}>
        <Slider
          value={resize.percent}
          min={RANGES.percent.min}
          max={RANGES.percent.max}
          unit="%"
          onChange={gesture.live((v: number) =>
            setSettings((s) => {
              s.resize.percent = v;
            }),
          )}
          onCommit={gesture.commit}
        />
      </Field>
      <Field label={S.width} hidden={resize.mode !== 'width'}>
        <NumberInput
          value={width}
          min={RANGES.width.min}
          max={RANGES.width.max}
          unit="px"
          onChange={gesture.live((v: number) =>
            setSettings((s) => {
              s.resize.width = v;
            }),
          )}
          onCommit={gesture.commit}
        />
      </Field>
      {plan && (
        <p className="text-sm text-muted" data-testid="resized">
          {resize.mode === 'none'
            ? S.notResized
            : S.resizedTo(plan.scaled.width, plan.scaled.height)}
        </p>
      )}
      {plan?.problem && (
        <p className="text-sm text-danger" role="alert" data-testid="size-problem">
          {problemText(plan.problem)}
        </p>
      )}
    </Section>
  );
}

/* ---------- 上限 ---------- */

export function LimitSection() {
  const limit = useSplit((s) => s.data.settings.limit);
  const changed = useSplit((s) => limitChanged(s.data.settings));
  return (
    <Section title={S.sectionLimit} description={S.limitHint} persistKey="image-split:limit">
      <div className="grid grid-cols-2 gap-3">
        <Field label={S.limitWidth}>
          <NumberInput
            value={limit.width}
            min={RANGES.limitSide.min}
            max={RANGES.limitSide.max}
            unit="px"
            onChange={gesture.live((v: number) =>
              setSettings((s) => {
                s.limit.width = v;
              }),
            )}
            onCommit={gesture.commit}
          />
        </Field>
        <Field label={S.limitHeight}>
          <NumberInput
            value={limit.height}
            min={RANGES.limitSide.min}
            max={RANGES.limitSide.max}
            unit="px"
            onChange={gesture.live((v: number) =>
              setSettings((s) => {
                s.limit.height = v;
              }),
            )}
            onCommit={gesture.commit}
          />
        </Field>
      </div>
      <Field label={S.limitKb} hint={S.limitKbHint}>
        <NumberInput
          value={limit.kb}
          min={RANGES.kb.min}
          max={RANGES.kb.max}
          step={10}
          unit="KB"
          onChange={gesture.live((v: number) =>
            setSettings((s) => {
              s.limit.kb = v;
            }),
          )}
          onCommit={gesture.commit}
        />
      </Field>
      {changed && (
        <Button
          size="sm"
          variant="ghost"
          wrap
          icon={<RotateCcw />}
          onClick={() =>
            setSettings((s) => {
              s.limit = { ...DEFAULT_LIMIT };
            })
          }
        >
          {S.limitReset}
        </Button>
      )}
    </Section>
  );
}

/* ---------- 盤面 ---------- */

export function BoardSection({ plan }: { plan: Plan | null }) {
  const board = useSplit((s) => s.data.settings.board);
  const output = useSplit((s) => s.data.settings.output);
  return (
    <Section title={S.sectionBoard} description={S.boardHint} persistKey="image-split:board">
      <Field label={S.cellPx}>
        <NumberInput
          value={board.cellPx}
          min={RANGES.cellPx.min}
          max={RANGES.cellPx.max}
          unit="px"
          onChange={gesture.live((v: number) =>
            setSettings((s) => {
              s.board.cellPx = v;
            }),
          )}
          onCommit={gesture.commit}
        />
      </Field>
      {plan?.impossible && (
        <p className="text-sm text-danger" role="alert">
          {S.unitTooBig}
        </p>
      )}
      <Field label={S.align} hint={S.alignHint} layout="inline">
        <Toggle
          checked={board.align}
          onCheckedChange={(v) =>
            setSettings((s) => {
              s.board.align = v;
            })
          }
        />
      </Field>
      <Field label={S.pad} hint={S.padHint} layout="inline" hidden={!board.align}>
        <Toggle
          checked={board.pad}
          onCheckedChange={(v) =>
            setSettings((s) => {
              s.board.pad = v;
            })
          }
        />
      </Field>
      <Field label={S.background} hidden={!(plan?.format.format === 'jpeg')}>
        <GestureScope gesture={gesture}>
          <ColorField
            value={output.background}
            onChange={(v) =>
              setSettings((s) => {
                s.output.background = v;
              })
            }
          />
        </GestureScope>
      </Field>
      <Field label={S.origin}>
        <Segmented<OriginMode>
          value={board.origin}
          onValueChange={(v) =>
            setSettings((s) => {
              s.board.origin = v;
            })
          }
          options={(['center', 'custom'] as const).map((v) => ({
            value: v,
            label: S.originModes[v],
          }))}
          fullWidth
        />
      </Field>
      {board.origin === 'custom' && (
        <div className="grid grid-cols-2 gap-3">
          <Field label={S.originX}>
            <NumberInput
              value={board.x}
              min={RANGES.origin.min}
              max={RANGES.origin.max}
              onChange={gesture.live((v: number) =>
                setSettings((s) => {
                  s.board.x = v;
                }),
              )}
              onCommit={gesture.commit}
            />
          </Field>
          <Field label={S.originY}>
            <NumberInput
              value={board.y}
              min={RANGES.origin.min}
              max={RANGES.origin.max}
              onChange={gesture.live((v: number) =>
                setSettings((s) => {
                  s.board.y = v;
                }),
              )}
              onCommit={gesture.commit}
            />
          </Field>
        </div>
      )}
      {plan && board.origin === 'center' && (
        <p className="text-sm text-muted" data-testid="origin">
          {S.originAt(cellText(plan.origin.x), cellText(plan.origin.y))}
        </p>
      )}
    </Section>
  );
}

/* ---------- 輸出 ---------- */

export function OutputSection({ plan, webpOk }: { plan: Plan | null; webpOk: boolean }) {
  const output = useSplit((s) => s.data.settings.output);
  const image = useSplit((s) => s.data.image);
  const animated = !!image?.animated;
  const fallback = plan?.format.fallback;
  const autoWebp = output.format === 'auto' && image?.kind === 'webp' && webpOk;
  const showWebp = output.format === 'webp' || autoWebp;
  return (
    <Section title={S.sectionOutput} persistKey="image-split:output">
      <Field label={S.format} hint={S.formatHint[output.format]}>
        <Segmented<OutputFormat>
          value={output.format}
          onValueChange={(v) =>
            setSettings((s) => {
              s.output.format = v;
            })
          }
          options={(['auto', 'png', 'jpeg', 'webp'] as const).map((v) => ({
            value: v,
            label: S.formats[v],
            disabled: (v === 'jpeg' && animated) || (v === 'webp' && !webpOk),
          }))}
          fullWidth
        />
      </Field>
      {fallback && (
        <p className="text-sm text-warning" data-testid="format-fallback">
          {fallback === 'animated-jpeg' ? S.animatedNoJpeg : S.noWebp}
        </p>
      )}
      <Field label={S.jpegQuality} hidden={plan?.format.format !== 'jpeg'}>
        <Slider
          value={output.jpegQuality}
          min={RANGES.quality.min}
          max={RANGES.quality.max}
          onChange={gesture.live((v: number) =>
            setSettings((s) => {
              s.output.jpegQuality = v;
            }),
          )}
          onCommit={gesture.commit}
        />
      </Field>
      {autoWebp && image && <p className="text-sm text-muted">{S.autoWebp(image.lossless)}</p>}
      <Field label={S.webpLossless} layout="inline" hidden={!showWebp || autoWebp}>
        <Toggle
          checked={output.webpLossless}
          onCheckedChange={(v) =>
            setSettings((s) => {
              s.output.webpLossless = v;
            })
          }
        />
      </Field>
      <Field
        label={S.webpQuality}
        hidden={!showWebp || (autoWebp ? !!image?.lossless : output.webpLossless)}
      >
        <Slider
          value={output.webpQuality}
          min={RANGES.quality.min}
          max={RANGES.quality.max}
          onChange={gesture.live((v: number) =>
            setSettings((s) => {
              s.output.webpQuality = v;
            }),
          )}
          onCommit={gesture.commit}
        />
      </Field>
      <Field label={S.prefix}>
        <TextInput
          value={output.prefix}
          maxLength={PREFIX_MAX}
          placeholder={plan ? S.prefixPlaceholder(plan.prefix) : undefined}
          onFocus={gesture.begin}
          onBlur={gesture.commit}
          onChange={(e) => {
            const v = e.currentTarget.value;
            setSettings((s) => {
              s.output.prefix = v;
            });
          }}
        />
      </Field>
    </Section>
  );
}

/* ---------- 房間 ZIP ---------- */

export function RoomSection() {
  const kind = useSplit((s) => s.data.settings.room.kind);
  return (
    <Section title={S.sectionRoom} persistKey="image-split:room">
      <Field label={S.roomKind} hint={S.roomHint[kind]}>
        <Segmented<RoomKind>
          value={kind}
          onValueChange={(v) =>
            setSettings((s) => {
              s.room.kind = v;
            })
          }
          options={(['scene', 'panels'] as const).map((v) => ({ value: v, label: S.roomKinds[v] }))}
          fullWidth
        />
      </Field>
      <p className="text-sm text-muted">{S.roomNote}</p>
    </Section>
  );
}
