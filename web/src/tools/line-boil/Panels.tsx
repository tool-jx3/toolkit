/**
 * 設定欄：圖片、預設集、模式與張數、線條、固定筆刷、背景。
 * 每個開關、選項、按鈕一次算一步復原；滑桿拖曳到放開算一步（gesture）。
 */
import { Dices, Eraser, ImagePlus, Paintbrush, RotateCcw, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  Button,
  ColorField,
  Field,
  ImageDrop,
  Section,
  Segmented,
  Select,
  Show,
  Slider,
  Toggle,
  useToast,
} from '@/ui';
import {
  addImage,
  choosePreset,
  clearStrokes,
  loadSampleImage,
  rerollSeed,
  resetParams,
} from './actions';
import {
  BACKDROPS,
  type Backdrop,
  BOIL_MODES,
  type BoilMode,
  type BoilParams,
  BRUSH_RANGE,
  INK_SWATCHES,
  MAX_SIDES,
  type MaxSide,
  PRESETS,
  RANGE,
  type Range,
} from './model';
import { useWork } from './runtime';
import { edit, editParams, gesture, setPrefs, usePrefs, useSettings } from './store';
import { S } from './strings';

type NumKey = {
  [K in keyof BoilParams]: BoilParams[K] extends number ? K : never;
}[keyof BoilParams];

/** 參數的滑桿（拖曳到放開算一步；改了就不算預設集） */
function ParamSlider({
  k,
  label,
  hint,
  unit,
  digits,
  percent,
}: {
  k: NumKey;
  label: string;
  hint?: ReactNode;
  unit?: string;
  digits?: number;
  percent?: boolean;
}) {
  const v = useSettings((st) => st.data.params[k]);
  const r: Range = RANGE[k as keyof typeof RANGE];
  if (percent) {
    return (
      <Field label={label} hint={hint}>
        <Slider
          value={Math.round(v * 100)}
          min={Math.round(r.min * 100)}
          max={Math.round(r.max * 100)}
          step={Math.round(r.step * 100)}
          unit="%"
          onChange={gesture.live((n: number) =>
            editParams((d) => {
              d.params[k] = n / 100;
            }),
          )}
          onCommit={gesture.commit}
        />
      </Field>
    );
  }
  return (
    <Field label={label} hint={hint}>
      <Slider
        value={v}
        min={r.min}
        max={r.max}
        step={r.step}
        unit={unit}
        precision={digits}
        onChange={gesture.live((n: number) =>
          editParams((d) => {
            d.params[k] = n;
          }),
        )}
        onCommit={gesture.commit}
      />
    </Field>
  );
}

/* ---------- 圖片 ---------- */

export function ImageSection() {
  const toast = useToast();
  const image = useSettings((st) => st.data.image);
  const maxSide = useSettings((st) => st.data.maxSide);
  const geo = useWork((st) => st.geometry);
  const status = useWork((st) => st.status);
  const add = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const r = await addImage(f, f.name);
    toast({ title: r.message, tone: r.ok ? (r.notSaved ? 'warning' : 'success') : 'danger' });
  };
  return (
    <Section title={S.image.title} persistKey="line-boil:image">
      <ImageDrop
        compact
        accept="image/*"
        paste="document"
        label={S.image.drop}
        hint={S.image.dropHint}
        onFiles={add}
        onReject={() => toast({ title: S.image.rejected, tone: 'danger' })}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          icon={<ImagePlus />}
          onClick={async () => {
            const r = await loadSampleImage();
            toast({ title: r.message, tone: r.ok ? 'success' : 'danger' });
          }}
        >
          {S.image.sample}
        </Button>
        {image ? (
          <span className="min-w-0 break-all text-xs text-muted" data-testid="image-info">
            {S.image.current(image.name, image.width, image.height)}
          </span>
        ) : null}
      </div>
      {status === 'missing' ? (
        <p className="m-0 text-sm text-warning" role="status">
          {S.image.missing}
        </p>
      ) : null}
      <Field
        label={S.image.maxSide}
        hint={geo ? S.image.maxSideHint(geo.width, geo.height, geo.pad) : S.image.maxSideNone}
      >
        <Select
          value={String(maxSide)}
          onValueChange={(v) =>
            edit((d) => {
              d.maxSide = Number(v) as MaxSide;
            })
          }
          options={MAX_SIDES.map((m) => ({ value: String(m), label: S.image.sizes[m] }))}
          data-testid="max-side"
        />
      </Field>
    </Section>
  );
}

/* ---------- 預設集 ---------- */

export function PresetSection() {
  const active = useSettings((st) => st.data.preset);
  const seed = useSettings((st) => st.data.seed);
  return (
    <Section title={S.preset.title} description={S.preset.hint} persistKey="line-boil:preset">
      <div className="grid grid-cols-2 gap-2" data-testid="presets">
        {PRESETS.map((p) => (
          <Button
            key={p.id}
            variant={active === p.id ? 'primary' : 'secondary'}
            aria-pressed={active === p.id}
            wrap
            className="flex-col items-start justify-start gap-0.5 text-left"
            onClick={() => choosePreset(p)}
          >
            <span className="font-semibold">{S.preset.names[p.id]}</span>
            <span
              className={active === p.id ? 'text-xs opacity-90' : 'text-xs font-normal text-muted'}
            >
              {S.preset.notes[p.id]}
            </span>
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" icon={<Dices />} onClick={() => rerollSeed()} title={S.preset.rerollHint}>
          {S.preset.reroll}
        </Button>
        <span className="text-xs text-muted tabular-nums" data-testid="seed">
          {S.preset.seed(seed)}
        </span>
        <Button
          size="sm"
          variant="ghost"
          icon={<RotateCcw />}
          onClick={resetParams}
          title={S.preset.resetHint}
          className="ml-auto"
        >
          {S.preset.reset}
        </Button>
      </div>
    </Section>
  );
}

/* ---------- 模式與張數 ---------- */

export function ModeSection() {
  const mode = useSettings((st) => st.data.params.mode);
  return (
    <Section title={S.mode.title} persistKey="line-boil:mode">
      <Field label={S.mode.label} hint={S.mode.notes[mode]}>
        <Segmented<BoilMode>
          value={mode}
          columns={2}
          onValueChange={(v) =>
            editParams((d) => {
              d.params.mode = v;
            })
          }
          options={BOIL_MODES.map((m) => ({ value: m, label: S.mode.names[m] }))}
        />
      </Field>
      <ParamSlider
        k="frames"
        label={S.mode.frames}
        hint={S.mode.framesHint}
        unit={S.mode.framesUnit}
      />
      <ParamSlider k="fps" label={S.mode.fps} hint={S.mode.fpsHint} unit={S.mode.fpsUnit} />
    </Section>
  );
}

/* ---------- 線條 ---------- */

export function LineSection() {
  const mode = useSettings((st) => st.data.params.mode);
  const ink = useSettings((st) => st.data.params.ink);
  const setInk = (hex: string) =>
    edit((d) => {
      d.params.ink = hex.slice(0, 7).toLowerCase();
    });
  return (
    <Section title={S.line.title} persistKey="line-boil:line">
      <ParamSlider k="wobble" label={S.line.wobble} hint={S.line.wobbleHint} unit="px" digits={1} />
      <ParamSlider k="wave" label={S.line.wave} hint={S.line.waveHint} unit="px" />
      <ParamSlider k="grain" label={S.line.grain} hint={S.line.grainHint} unit="px" digits={2} />
      <ParamSlider k="breath" label={S.line.breath} hint={S.line.breathHint} unit="px" digits={2} />
      <ParamSlider k="sway" label={S.line.sway} hint={S.line.swayHint} unit="px" digits={2} />
      <Show when={mode === 'outline'}>
        <ParamSlider k="focus" label={S.line.focus} hint={S.line.focusHint} percent />
      </Show>
      <Show when={mode === 'split'}>
        <ParamSlider k="shift" label={S.line.shift} hint={S.line.shiftHint} unit="px" digits={1} />
      </Show>
      <Show when={mode === 'lineart'}>
        <Field label={S.line.ink}>
          <div className="flex flex-wrap items-center gap-2">
            {INK_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={S.line.inkSwatch(hex)}
                aria-pressed={ink === hex}
                className="focus-ring size-7 rounded-full border-2 border-border-strong aria-pressed:border-accent aria-pressed:ring-2 aria-pressed:ring-accent"
                style={{ background: hex }}
                onClick={() => setInk(hex)}
              />
            ))}
            <div className="min-w-0 flex-1">
              <ColorField value={ink} onChange={setInk} />
            </div>
          </div>
        </Field>
        <ParamSlider k="pickup" label={S.line.pickup} hint={S.line.pickupHint} digits={2} />
        <ParamSlider k="tint" label={S.line.tint} hint={S.line.tintHint} percent />
      </Show>
    </Section>
  );
}

/* ---------- 固定筆刷 ---------- */

export function BrushSection() {
  const prefs = usePrefs((st) => st.data);
  const count = useSettings((st) => st.data.strokes.length);
  const hasImage = useWork((st) => st.status === 'ready');
  return (
    <Section title={S.brush.title} description={S.brush.hint} persistKey="line-boil:brush">
      <Field
        label={S.brush.edit}
        layout="inline"
        hint={hasImage ? S.brush.editHint : S.brush.needImage}
      >
        <Toggle
          checked={prefs.brushOn}
          onCheckedChange={(v) => setPrefs({ brushOn: v })}
          disabled={!hasImage}
        />
      </Field>
      <Field label={S.brush.tool}>
        <Segmented<'paint' | 'erase'>
          value={prefs.brushErase ? 'erase' : 'paint'}
          onValueChange={(v) => setPrefs({ brushErase: v === 'erase', brushOn: hasImage })}
          options={[
            { value: 'paint', label: S.brush.paint, icon: <Paintbrush /> },
            { value: 'erase', label: S.brush.erase, icon: <Eraser /> },
          ]}
        />
      </Field>
      <Field label={S.brush.size} hint={S.brush.sizeHint}>
        <Slider
          value={prefs.brushSize}
          min={BRUSH_RANGE.size.min}
          max={BRUSH_RANGE.size.max}
          step={BRUSH_RANGE.size.step}
          unit="px"
          onChange={(v) => setPrefs({ brushSize: v })}
        />
      </Field>
      <Field label={S.brush.soft} hint={S.brush.softHint}>
        <Slider
          value={prefs.brushSoft}
          min={BRUSH_RANGE.soft.min}
          max={BRUSH_RANGE.soft.max}
          step={BRUSH_RANGE.soft.step}
          unit="%"
          onChange={(v) => setPrefs({ brushSoft: v })}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          icon={<Trash2 />}
          onClick={clearStrokes}
          disabled={!count}
        >
          {S.brush.clear}
        </Button>
        <span className="text-xs text-muted" data-testid="stroke-count">
          {count ? S.brush.count(count) : S.brush.none}
        </span>
      </div>
    </Section>
  );
}

/* ---------- 背景 ---------- */

export function BackdropSection() {
  const backdrop = useSettings((st) => st.data.backdrop);
  const color = useSettings((st) => st.data.backdropColor);
  return (
    <Section title={S.backdrop.title} description={S.backdrop.hint} persistKey="line-boil:backdrop">
      <Field label={S.backdrop.label}>
        <Segmented<Backdrop>
          value={backdrop}
          columns={2}
          onValueChange={(v) =>
            edit((d) => {
              d.backdrop = v;
            })
          }
          options={BACKDROPS.map((b) => ({ value: b, label: S.backdrop.names[b] }))}
        />
      </Field>
      <Show when={backdrop === 'color'}>
        <Field label={S.backdrop.color}>
          <ColorField
            value={color}
            onChange={(hex) =>
              edit((d) => {
                d.backdropColor = hex.slice(0, 7).toLowerCase();
              })
            }
          />
        </Field>
      </Show>
    </Section>
  );
}

export function SettingsPanel() {
  return (
    <div className="flex flex-col gap-3">
      <ImageSection />
      <PresetSection />
      <ModeSection />
      <LineSection />
      <BrushSection />
      <BackdropSection />
    </div>
  );
}

export function Usage() {
  return (
    <ol className="m-0 flex flex-col gap-1.5 pl-5">
      {S.usage.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ol>
  );
}
