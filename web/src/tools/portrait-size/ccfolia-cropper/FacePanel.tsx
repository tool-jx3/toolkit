/**
 * 臉部對齊的設定欄（2026-12-09）：輸出尺寸、臉部導引、對齊這張圖（倍率、滾輪）、超出原圖的地方。
 * 每一張的操作（標出臉的位置、整張放進框、同尺寸的圖都用這個位置）在預覽旁邊（App.tsx），窄畫面也在預覽附近。
 * 設定記在另一個鍵（`trpg-toolkit:ccfolia-cropper:face:preview`），不動「依角色高度」的設定。
 */
import { RotateCcw } from 'lucide-react';
import {
  Button,
  Checkbox,
  ColorField,
  Field,
  FieldRow,
  NumberInput,
  Section,
  Segmented,
  Select,
  Slider,
} from '@/ui';
import {
  CUSTOM_SIZE,
  FACE_PRESETS,
  type FaceGuide,
  type FacePresetKey,
  type FaceSettings,
  type FaceView,
  GUIDE_RANGE,
  isDefaultGuide,
  SCALE_RANGE,
  scaleToSlider,
  sliderToScale,
  ZOOM_SLIDER,
} from './face';
import { S } from './strings';

export interface FacePanelProps {
  settings: FaceSettings;
  guide: FaceGuide;
  /** 目前這張的位置（沒有圖時 null） */
  view: FaceView | null;
  onSettings: (patch: Partial<FaceSettings>) => void;
  onGuide: (key: keyof FaceGuide, value: number) => void;
  onGuideReset: () => void;
  onScale: (scale: number) => void;
}

type Fill = 'transparent' | 'color';

export function FacePanel(p: FacePanelProps) {
  const s = p.settings;
  const g = p.guide;
  const R = GUIDE_RANGE;
  const pct = p.view ? Math.round(p.view.scale * 1000) / 10 : 100;
  return (
    <>
      <Section title={S.sectionFaceSize} fixed>
        <Field label={S.facePreset} hint={S.facePresetHint}>
          <Select<FacePresetKey>
            value={s.preset}
            onValueChange={(preset) => p.onSettings({ preset })}
            options={FACE_PRESETS.map((x) => ({ value: x.key, label: S.facePresetLabels[x.key] }))}
          />
        </Field>
        {s.preset === 'custom' ? (
          <FieldRow columns={2}>
            <Field label={S.customWidth}>
              <NumberInput
                value={s.customWidth}
                onChange={(customWidth) => p.onSettings({ customWidth })}
                min={CUSTOM_SIZE.min}
                max={CUSTOM_SIZE.max}
                unit="px"
              />
            </Field>
            <Field label={S.customHeight}>
              <NumberInput
                value={s.customHeight}
                onChange={(customHeight) => p.onSettings({ customHeight })}
                min={CUSTOM_SIZE.min}
                max={CUSTOM_SIZE.max}
                unit="px"
              />
            </Field>
          </FieldRow>
        ) : null}
      </Section>

      <Section
        title={S.sectionGuide}
        fixed
        description={S.guideIntro}
        actions={
          <Button
            size="sm"
            variant="ghost"
            icon={<RotateCcw />}
            disabled={isDefaultGuide(s)}
            onClick={p.onGuideReset}
          >
            {S.guideReset}
          </Button>
        }
      >
        <Field label={S.guideTop} hint={S.guideTopHint}>
          <Slider
            value={g.top}
            onChange={(v) => p.onGuide('top', v)}
            min={R.top.min}
            max={R.top.max}
            unit="%"
          />
        </Field>
        <Field label={S.guideChin} hint={S.guideChinHint}>
          <Slider
            value={g.chin}
            onChange={(v) => p.onGuide('chin', v)}
            min={R.chin.min}
            max={R.chin.max}
            unit="%"
          />
        </Field>
        <Field label={S.guideCx} hint={S.guideCxHint}>
          <Slider
            value={g.cx}
            onChange={(v) => p.onGuide('cx', v)}
            min={R.cx.min}
            max={R.cx.max}
            unit="%"
          />
        </Field>
        <Field label={S.guideWidth} hint={S.guideWidthHint}>
          <Slider
            value={g.width}
            onChange={(v) => p.onGuide('width', v)}
            min={R.width.min}
            max={R.width.max}
            unit="%"
          />
        </Field>
      </Section>

      <Section title={S.sectionPlace} fixed description={S.placeIntro}>
        <Field label={S.zoom} hint={S.zoomHint}>
          <div className="flex min-w-0 items-center gap-2">
            <Slider
              className="min-w-0 flex-1"
              value={scaleToSlider(p.view?.scale ?? 1)}
              onChange={(v) => p.onScale(sliderToScale(v))}
              min={ZOOM_SLIDER.min}
              max={ZOOM_SLIDER.max}
              showInput={false}
              valueText={(v) => `${Math.round(sliderToScale(v) * 1000) / 10}%`}
              disabled={!p.view}
            />
            <NumberInput
              className="w-28 shrink-0"
              aria-label={S.zoomInput}
              value={pct}
              onChange={(v) => p.onScale(v / 100)}
              min={SCALE_RANGE.min * 100}
              max={SCALE_RANGE.max * 100}
              step={0.1}
              precision={1}
              unit="%"
              disabled={!p.view}
            />
          </div>
        </Field>
        <Field label={S.wheelAtCursor} hint={S.wheelAtCursorHint} layout="inline">
          <Checkbox
            checked={s.wheelAtCursor}
            onCheckedChange={(wheelAtCursor) => p.onSettings({ wheelAtCursor })}
          />
        </Field>
      </Section>

      <Section title={S.sectionFill} fixed>
        <Field label={S.fill} hint={S.fillHint}>
          <Segmented<Fill>
            value={s.transparent ? 'transparent' : 'color'}
            onValueChange={(v) => p.onSettings({ transparent: v === 'transparent' })}
            fullWidth
            options={[
              { value: 'transparent', label: S.fillLabels.transparent },
              { value: 'color', label: S.fillLabels.color },
            ]}
          />
        </Field>
        <Field label={S.fillColor} hidden={s.transparent}>
          <ColorField
            value={s.background}
            onChange={(background) => p.onSettings({ background })}
          />
        </Field>
      </Section>
    </>
  );
}
