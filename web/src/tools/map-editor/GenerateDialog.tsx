/**
 * 隨機產生地圖（規格 F200～F209）：村鎮或城市、種子（換一個種子＝重來）、參數、預覽、名稱 → 建立並開啟。
 * 預覽用與建立時相同的物件（engine/generated.ts）畫在一個靜態畫布上，看到的就是開啟後的樣子。
 */

import { StaticCanvas } from 'fabric';
import { Dices } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { isQuotaError } from '@/core/image';
import { createPreviewStore } from '@/core/storage';
import {
  Button,
  Dialog,
  Field,
  FieldRow,
  IconButton,
  NumberInput,
  Segmented,
  Slider,
  TextInput,
  Toggle,
  useToast,
} from '@/ui';
import { fitTransform, materializePlan, planToMapData } from './engine/generated';
import { CITY_METERS, planCity } from './gen/city';
import { freshSeed } from './gen/dice';
import { SEED_WORDS } from './gen/names';
import {
  CITY_DEFAULTS,
  CITY_LIMITS,
  type CityOptions,
  readCityOptions,
  readVillageOptions,
  VILLAGE_DEFAULTS,
  VILLAGE_LIMITS,
  type VillageOptions,
} from './gen/params';
import type { GenPlan } from './gen/types';
import { planVillage, VILLAGE_METERS } from './gen/village';
import { CELL_SIZE } from './model';
import { setPendingFit } from './runtime';
import { createMapFromData } from './storage';
import { S } from './strings';

export type GenKind = 'village' | 'city';

interface GenPrefs {
  kind: GenKind;
  village: VillageOptions;
  city: CityOptions;
}

/** 產生器的設定（記在瀏覽器；與作圖設定分開的鍵） */
export const useGenPrefs = createPreviewStore<GenPrefs>('map-editor:generator', {
  kind: 'village',
  village: VILLAGE_DEFAULTS,
  city: CITY_DEFAULTS,
});

/** 依設定產生 */
export function generatePlan(kind: GenKind, village: VillageOptions, city: CityOptions): GenPlan {
  return kind === 'city'
    ? planCity(readCityOptions(city))
    : planVillage(readVillageOptions(village));
}

export interface GenerateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (id: string) => void;
}

const pct = (v: number) => Math.round(v * 100);

function Pct({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <Field label={label}>
      <Slider
        value={pct(value)}
        min={0}
        max={100}
        step={5}
        unit="%"
        onChange={(v) => onChange(v / 100)}
      />
    </Field>
  );
}

function Switch({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: ReactNode;
}) {
  return (
    <Field label={label} layout="inline" hint={hint}>
      <Toggle checked={checked} onCheckedChange={onChange} />
    </Field>
  );
}

export function GenerateDialog({ open, onOpenChange, onCreated }: GenerateDialogProps) {
  const T = S.gen.dialog;
  const prefs = useGenPrefs((s) => s.data);
  const patch = useGenPrefs((s) => s.patch);
  const kind = prefs.kind;
  const village = useMemo(() => readVillageOptions(prefs.village), [prefs.village]);
  const city = useMemo(() => readCityOptions(prefs.city), [prefs.city]);
  const [name, setName] = useState('');
  const [nameEdited, setNameEdited] = useState(false);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<StaticCanvas | null>(null);

  /*
   * 產生要用的設定：打開時馬上用，之後的修改停 0.15 秒才換（大的城市一次要 0.2 秒，拖滑桿時不重算每一格）。
   * 「建立並開啟」用的是當下的設定（不等這個延遲）。
   */
  const [input, setInput] = useState<{
    kind: GenKind;
    village: VillageOptions;
    city: CityOptions;
  } | null>(null);
  const shown = useRef(false);
  useEffect(() => {
    if (!open) {
      shown.current = false;
      setInput(null);
      return;
    }
    const next = { kind, village, city };
    if (!shown.current) {
      shown.current = true;
      setInput(next);
      return;
    }
    const t = window.setTimeout(() => setInput(next), 150);
    return () => window.clearTimeout(t);
  }, [open, kind, village, city]);
  const plan = useMemo(
    () => (input ? generatePlan(input.kind, input.village, input.city) : null),
    [input],
  );

  const info = useMemo(() => {
    if (!plan) return '';
    const props =
      plan.props.length +
      plan.trees.length +
      plan.gates.length +
      plan.buildings.reduce(
        (n, b) => n + b.ground.props.length + b.yard.length + (b.upper?.props.length ?? 0),
        0,
      );
    const line =
      plan.kind === 'city'
        ? T.infoCity(plan.cols, plan.rows, plan.cellMeters, plan.lots.length, plan.gates.length)
        : T.infoVillage(plan.cols, plan.rows, plan.cellMeters, plan.buildings.length, props);
    return plan.missing.length ? line + T.missing(plan.missing) : line;
  }, [plan, T]);

  const setVillage = (p: Partial<VillageOptions>) => patch({ village: { ...village, ...p } });
  const setCity = (p: Partial<CityOptions>) => patch({ city: { ...city, ...p } });
  /* 輸入框顯示打的字（前後的空白產生時才去掉，打字中間的空白不會被吃掉） */
  const typed = (kind === 'city' ? prefs.city : prefs.village)?.seed;
  const seed = typeof typed === 'string' ? typed : kind === 'city' ? city.seed : village.seed;
  const setSeed = (v: string) => (kind === 'city' ? setCity({ seed: v }) : setVillage({ seed: v }));
  const reroll = () => setSeed(freshSeed(SEED_WORDS));

  /* 名稱：沒改過時跟著產生的地圖 */
  useEffect(() => {
    if (open) setNameEdited(false);
  }, [open]);
  useEffect(() => {
    if (plan && !nameEdited) setName(plan.name.slice(0, 60));
  }, [plan, nameEdited]);

  /* 預覽（新的一張出來時重畫；還沒畫完又換了就丟掉舊的） */
  useEffect(() => {
    if (!open || !plan) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const host = hostRef.current;
      const el = canvasRef.current;
      if (!host || !el) return;
      const w = Math.max(1, Math.round(host.clientWidth));
      const h = Math.max(1, Math.round(host.clientHeight));
      if (!fabricRef.current)
        fabricRef.current = new StaticCanvas(el, { renderOnAddRemove: false });
      const c = fabricRef.current;
      const m = await materializePlan(plan);
      if (cancelled) return;
      c.setDimensions({ width: w, height: h });
      c.clear();
      c.backgroundColor = '';
      c.add(...m.objects);
      c.setViewportTransform(fitTransform(plan, w, h));
      c.requestRenderAll();
    }, 30);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, plan]);

  /* 關掉時放掉畫布 */
  useEffect(() => {
    if (open) return;
    const c = fabricRef.current;
    fabricRef.current = null;
    if (c) void c.dispose();
  }, [open]);

  const create = async () => {
    if (!open) return;
    setBusy(true);
    try {
      /* 當下的設定（剛改完、預覽還沒換時也一樣） */
      const now =
        input && input.kind === kind && input.village === village && input.city === city && plan
          ? plan
          : generatePlan(kind, village, city);
      const v = (nameEdited ? name.trim().slice(0, 60) : '') || now.name.slice(0, 60);
      const { data, thumbnail } = await planToMapData(now);
      const meta = await createMapFromData(v, data, thumbnail);
      setPendingFit(meta.id, { w: now.cols * CELL_SIZE, h: now.rows * CELL_SIZE });
      onOpenChange(false);
      onCreated(meta.id);
    } catch (e) {
      toast({
        title: isQuotaError(e) ? T.quota : T.failed(e instanceof Error ? e.message : String(e)),
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };

  const aspect = plan ? `${plan.cols} / ${plan.rows}` : '4 / 3';

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={T.title}
      description={T.description}
      size="xl"
      dismissOnOutside={false}
      footer={
        <>
          <Button icon={<Dices />} onClick={reroll}>
            {T.reroll}
          </Button>
          <Button variant="primary" onClick={() => void create()} loading={busy} disabled={!plan}>
            {S.newMap.create}
          </Button>
        </>
      }
    >
      <div
        className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]"
        data-testid="generate-dialog"
      >
        <div className="flex min-w-0 flex-col gap-3">
          <Field label={T.kind}>
            <Segmented
              value={kind}
              onValueChange={(k) => patch({ kind: k })}
              fullWidth
              options={(['village', 'city'] as const).map((v) => ({ value: v, label: T.kinds[v] }))}
            />
          </Field>
          <Field label={T.seed} hint={T.seedHint}>
            <div className="flex min-w-0 gap-2">
              <TextInput
                value={seed}
                maxLength={40}
                onChange={(e) => setSeed(e.target.value)}
                data-testid="gen-seed"
                className="min-w-0 flex-1"
              />
              <IconButton icon={<Dices />} label={T.reroll} onClick={reroll} />
            </div>
          </Field>
          {kind === 'village' ? (
            <>
              <FieldRow>
                <Field label={T.cols}>
                  <NumberInput
                    value={village.width}
                    min={VILLAGE_LIMITS.width[0]}
                    max={VILLAGE_LIMITS.width[1]}
                    onChange={(v) => setVillage({ width: v })}
                  />
                </Field>
                <Field label={T.rows}>
                  <NumberInput
                    value={village.height}
                    min={VILLAGE_LIMITS.height[0]}
                    max={VILLAGE_LIMITS.height[1]}
                    onChange={(v) => setVillage({ height: v })}
                  />
                </Field>
              </FieldRow>
              <Switch
                label={T.town}
                hint={T.townHint}
                checked={village.paved}
                onChange={(v) => setVillage({ paved: v })}
              />
              <Field label={T.buildings}>
                <Slider
                  value={village.houses}
                  min={VILLAGE_LIMITS.houses[0]}
                  max={VILLAGE_LIMITS.houses[1]}
                  onChange={(v) => setVillage({ houses: v })}
                />
              </Field>
              <Field label={T.roadWidth}>
                <Slider
                  value={village.street}
                  min={VILLAGE_LIMITS.street[0]}
                  max={VILLAGE_LIMITS.street[1]}
                  unit={T.cellsUnit}
                  onChange={(v) => setVillage({ street: v })}
                />
              </Field>
              <Switch
                label={T.river}
                checked={village.hasRiver}
                onChange={(v) => setVillage({ hasRiver: v })}
              />
              <Pct
                label={T.fields}
                value={village.farmland}
                onChange={(v) => setVillage({ farmland: v })}
              />
              <Pct
                label={T.trees}
                value={village.woods}
                onChange={(v) => setVillage({ woods: v })}
              />
              <Pct
                label={T.interiors}
                value={village.furnishing}
                onChange={(v) => setVillage({ furnishing: v })}
              />
              <Pct
                label={T.floors}
                value={village.upstairs}
                onChange={(v) => setVillage({ upstairs: v })}
              />
              <Pct
                label={T.lights}
                value={village.lamps}
                onChange={(v) => setVillage({ lamps: v })}
              />
              <Field label={T.wall}>
                <Segmented
                  value={village.enclosure}
                  onValueChange={(v) => setVillage({ enclosure: v })}
                  fullWidth
                  options={(['none', 'palisade', 'stone'] as const).map((v) => ({
                    value: v,
                    label: T.walls[v],
                  }))}
                />
              </Field>
              <Switch
                label={T.names}
                checked={village.labels}
                onChange={(v) => setVillage({ labels: v })}
              />
              <Switch
                label={T.roofs}
                hint={T.roofsHint}
                checked={village.roofLayer}
                onChange={(v) => setVillage({ roofLayer: v })}
              />
            </>
          ) : (
            <>
              <FieldRow>
                <Field label={T.cols}>
                  <NumberInput
                    value={city.width}
                    min={CITY_LIMITS.width[0]}
                    max={CITY_LIMITS.width[1]}
                    onChange={(v) => setCity({ width: v })}
                  />
                </Field>
                <Field label={T.rows}>
                  <NumberInput
                    value={city.height}
                    min={CITY_LIMITS.height[0]}
                    max={CITY_LIMITS.height[1]}
                    onChange={(v) => setCity({ height: v })}
                  />
                </Field>
              </FieldRow>
              <Field label={T.size}>
                <Segmented
                  value={city.scale}
                  onValueChange={(v) => setCity({ scale: v })}
                  fullWidth
                  options={(['market', 'town', 'city'] as const).map((v) => ({
                    value: v,
                    label: T.sizes[v],
                  }))}
                />
              </Field>
              <Field label={T.districts}>
                <Slider
                  value={city.quarters}
                  min={CITY_LIMITS.quarters[0]}
                  max={CITY_LIMITS.quarters[1]}
                  onChange={(v) => setCity({ quarters: v })}
                />
              </Field>
              <Pct
                label={T.density}
                value={city.crowding}
                onChange={(v) => setCity({ crowding: v })}
              />
              <Switch
                label={T.cityWalls}
                checked={city.walled}
                onChange={(v) => setCity({ walled: v })}
              />
              <Switch label={T.castle} checked={city.keep} onChange={(v) => setCity({ keep: v })} />
              <Switch
                label={T.river}
                checked={city.hasRiver}
                onChange={(v) => setCity({ hasRiver: v })}
              />
              <Pct
                label={T.countryside}
                value={city.farmland}
                onChange={(v) => setCity({ farmland: v })}
              />
              <Switch
                label={T.cityNames}
                checked={city.labels}
                onChange={(v) => setCity({ labels: v })}
              />
            </>
          )}
        </div>
        <div className="order-first flex min-w-0 flex-col gap-3 self-start md:sticky md:top-0 md:order-none">
          <div
            ref={hostRef}
            className="checker relative w-full overflow-hidden rounded-md border border-border bg-surface-2"
            style={{ aspectRatio: aspect, maxHeight: '60vh' }}
            data-testid="gen-preview"
          >
            <canvas ref={canvasRef} aria-label={T.preview} />
          </div>
          <p className="text-xs text-muted" data-testid="gen-info" aria-live="polite">
            {info}
          </p>
          <p className="text-xs text-muted">
            {kind === 'city' ? T.cityNote(CITY_METERS) : T.villageNote(VILLAGE_METERS)}
          </p>
          <Field label={S.newMap.name}>
            <TextInput
              value={name}
              maxLength={60}
              onChange={(e) => {
                setName(e.target.value);
                setNameEdited(true);
              }}
              data-testid="gen-name"
            />
          </Field>
        </div>
      </div>
    </Dialog>
  );
}
