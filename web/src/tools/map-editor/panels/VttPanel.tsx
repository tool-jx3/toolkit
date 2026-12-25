/**
 * VTT 牆與光源的屬性面板（規格 1.20，F216～F224）：地圖圖片（對齊格線）、模式（畫牆、門窗、點房間、光源、看視線、擦掉）、
 * 各模式的設定、自動牆、檢查（統計、可能漏光的縫、全部清除）。
 */
import { ImageUp, Wand2 } from 'lucide-react';
import { useState } from 'react';
import { pickFiles } from '@/core/files';
import {
  Button,
  ColorField,
  Field,
  Notice,
  NumberInput,
  Section,
  Segmented,
  Slider,
  Toggle,
  useConfirm,
} from '@/ui';
import { MyPicsButton } from '@/ui/MyPicsButton';
import { placeMapImage } from '../actions';
import { CalibrateDialog } from '../CalibrateDialog';
import { getEngine } from '../runtime';
import { useEditor, useVttPrefs, useVttStatus, VTT_MODES, type VttMode } from '../stores';
import { S } from '../strings';
import { LAMP_RANGE } from '../vttData';

const T = S.vtt;

/** 光源的顏色：一鍵套用 */
const LAMP_PRESETS = [
  { id: 'warm', color: '#f5a623' },
  { id: 'arcane', color: '#58a6ff' },
  { id: 'eerie', color: '#3fb984' },
  { id: 'day', color: '#fff4d6' },
] as const;

export function VttPanel() {
  const p = useVttPrefs((s) => s.data);
  const patch = useVttPrefs((s) => s.patch);
  const st = useVttStatus();
  const gridType = useEditor((s) => s.gridType);
  const confirm = useConfirm();
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const hex = gridType !== 'square';

  const pick = async () => {
    const [f] = await pickFiles({ accept: 'image/*' });
    if (f) setFile(f);
  };

  return (
    <div className="flex flex-col gap-3" data-testid="vtt-panel">
      <p className="text-xs text-muted">{T.intro}</p>

      <Section title={T.image.title} persistKey="map-editor:vtt-image">
        <div className="flex flex-col gap-2">
          <Button
            size="sm"
            icon={<ImageUp />}
            onClick={() => void pick()}
            disabled={hex}
            data-testid="vtt-pick-image"
          >
            {T.image.pick}
          </Button>
          <MyPicsButton accept="image/*" disabled={hex} onFile={setFile} />
          <p className="text-xs text-muted">{hex ? T.image.hexNote : T.image.hint}</p>
        </div>
      </Section>

      <Field label={T.mode}>
        <Segmented<VttMode>
          value={p.mode}
          onValueChange={(mode) => patch({ mode })}
          columns={3}
          size="sm"
          options={VTT_MODES.map((m) => ({ value: m, label: T.modes[m] }))}
        />
      </Field>
      <p className="text-xs text-muted" data-testid="vtt-mode-hint">
        {T.modeHints[p.mode]}
      </p>

      {p.mode === 'room' ? (
        <Field label={T.tolerance} hint={T.toleranceHint}>
          <Slider
            value={p.tolerance}
            onChange={(tolerance) => patch({ tolerance })}
            min={2}
            max={40}
            step={1}
          />
        </Field>
      ) : null}
      {p.mode === 'light' ? (
        <>
          <Field label={T.lampRange}>
            <NumberInput
              value={p.lampRange}
              onChange={(lampRange) => patch({ lampRange })}
              min={LAMP_RANGE.min}
              max={LAMP_RANGE.max}
              step={0.5}
              unit={T.cellsUnit}
            />
          </Field>
          <Field label={T.lampColor}>
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-1">
                {LAMP_PRESETS.map((l) => (
                  <Button
                    key={l.id}
                    size="sm"
                    pressed={p.lampColor === l.color}
                    onClick={() => patch({ lampColor: l.color })}
                    icon={
                      <span
                        aria-hidden
                        className="inline-block size-3 rounded-full border border-border"
                        style={{ background: l.color }}
                      />
                    }
                  >
                    {T.lampPresets[l.id]}
                  </Button>
                ))}
              </div>
              <ColorField
                value={p.lampColor}
                onChange={(c) => patch({ lampColor: c.slice(0, 7) })}
              />
            </div>
          </Field>
        </>
      ) : null}
      {p.mode === 'sight' ? (
        <Field label={T.torchRange}>
          <Slider
            value={p.torchRange}
            onChange={(torchRange) => patch({ torchRange })}
            min={1}
            max={20}
            step={0.5}
            unit={T.cellsUnit}
          />
        </Field>
      ) : null}
      {p.mode === 'light' || p.mode === 'sight' ? (
        <Field label={T.fog} layout="inline">
          <Toggle checked={p.fog} onCheckedChange={(fog) => patch({ fog })} />
        </Field>
      ) : null}

      <Section title={T.auto.title} persistKey="map-editor:vtt-auto">
        <div className="flex flex-col gap-3">
          <Field label={T.auto.threshold} hint={T.auto.thresholdHint}>
            <Slider
              value={p.threshold}
              onChange={(threshold) => patch({ threshold })}
              min={40}
              max={180}
              step={1}
            />
          </Field>
          <Field label={T.auto.simplify} hint={T.auto.simplifyHint}>
            <Slider
              value={p.simplify}
              onChange={(simplify) => patch({ simplify })}
              min={1.5}
              max={14}
              step={0.5}
              unit="px"
            />
          </Field>
          <Button
            size="sm"
            icon={<Wand2 />}
            loading={busy}
            onClick={() => {
              /* 大的地圖要一兩秒：先讓按鈕變成處理中再算 */
              setBusy(true);
              window.setTimeout(() => {
                try {
                  getEngine()?.vtt.autoWalls();
                } finally {
                  setBusy(false);
                }
              }, 30);
            }}
            data-testid="vtt-auto"
          >
            {T.auto.run}
          </Button>
          <p className="text-xs text-muted">{T.auto.note}</p>
        </div>
      </Section>

      <Section title={T.check.title} persistKey="map-editor:vtt-check">
        <div className="flex flex-col gap-2">
          <p className="text-sm" data-testid="vtt-stats">
            {T.check.stats(st.walls, st.doors, st.windows, st.lights)}
          </p>
          {st.gaps ? (
            <div data-testid="vtt-gaps">
              <Notice tone="warning">{T.check.gaps(st.gaps)}</Notice>
            </div>
          ) : (
            <p className="text-xs text-muted" data-testid="vtt-gaps">
              {T.check.gaps(0)}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={!st.gaps}
              onClick={() => getEngine()?.vtt.seal()}
              data-testid="vtt-seal"
            >
              {T.check.seal}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={!(st.walls + st.doors + st.windows + st.lights)}
              onClick={async () => {
                const ok = await confirm({
                  title: T.check.clearTitle,
                  description: T.check.clearConfirm,
                  confirmLabel: T.check.clear,
                  danger: true,
                });
                if (ok) getEngine()?.vtt.clear();
              }}
              data-testid="vtt-clear"
            >
              {T.check.clear}
            </Button>
          </div>
        </div>
      </Section>

      <CalibrateDialog
        file={file}
        onClose={() => setFile(null)}
        onPickAnother={(f) => setFile(f)}
        onConfirm={async (r) => {
          /*
           * 放上地圖之後才關（2026-12-09）：以前先關對話框、圖在背景放，馬上按「自動牆」時地圖上還沒有圖
           * （「地圖上沒有東西可以找牆」），存檔、匯出也少了這張。放的期間「放進地圖」鈕轉圈（同一覽的「從地圖圖片」）。
           * 放不進去（重取樣後的圖讀不出來）時對話框留著、提示讀不到（回傳 false）。
           */
          if (!(await placeMapImage(r))) return false;
          setFile(null);
        }}
      />
    </div>
  );
}
