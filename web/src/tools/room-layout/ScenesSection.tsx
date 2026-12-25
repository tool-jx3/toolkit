/**
 * 「版面」分頁的場景（規格 F113～F122）：房間 ZIP 裡的時間帶場景組、一開始的場景、探索地圖場景。
 */
import { ImagePlus, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { formatBytes, pickFiles } from '@/core/files';
import {
  Button,
  Checkbox,
  Field,
  FieldRow,
  NumberInput,
  Section,
  Select,
  TextInput,
  Toggle,
  useToast,
} from '@/ui';
import { MyPicsButton } from '@/ui/MyPicsButton';
import { clearMapImage, setMapImage } from './imageActions';
import { IMAGE_ACCEPT } from './images';
import { type BandChoice, FIELD_MAX, TIME_BANDS, type TimeBand } from './model';
import { edit, gesture, useDoc } from './store';
import { S } from './strings';
import { MAP_FIELD_MIN, planRoomZip, ZIP_DEFAULTS } from './zipPlan';

function toggleBand(band: TimeBand, on: boolean) {
  edit((d) => {
    const set = new Set(d.scenePack.include);
    if (on) set.add(band);
    else set.delete(band);
    d.scenePack.include = TIME_BANDS.filter((b) => set.has(b));
    /* 一開始的場景取消勾選時回到封面 */
    if (!on && d.scenePack.start === band) d.scenePack.start = 'none';
  });
}

function setStart(start: BandChoice) {
  edit((d) => {
    d.scenePack.start = start;
    if (start !== 'none' && !d.scenePack.include.includes(start)) {
      d.scenePack.include = TIME_BANDS.filter(
        (b) => b === start || d.scenePack.include.includes(b),
      );
    }
  });
}

function MapImageField() {
  const image = useDoc((s) => s.data.mapScene.image);
  const toast = useToast();
  /** picked：從「我的圖」選的 */
  const choose = async (picked?: File) => {
    const file = picked ?? (await pickFiles({ accept: IMAGE_ACCEPT }))[0];
    if (!file) return;
    try {
      const r = await setMapImage(file);
      if (!r.persisted) toast({ title: S.project.notSaved, tone: 'warning' });
    } catch {
      toast({ title: S.toast.imagesFailed(file.name), tone: 'danger' });
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="secondary" icon={<ImagePlus />} onClick={() => void choose()}>
        {image ? S.scenes.mapReplace : S.scenes.mapChoose}
      </Button>
      <MyPicsButton accept={IMAGE_ACCEPT} onFile={(f) => void choose(f)} />
      {image ? (
        <>
          <span className="min-w-0 truncate text-xs text-muted" data-testid="map-image-info">
            {image.name}・{S.room.photoInfo(image.width, image.height, formatBytes(image.bytes))}
          </span>
          <Button size="sm" variant="ghost" icon={<Trash2 />} onClick={clearMapImage}>
            {S.scenes.mapClear}
          </Button>
        </>
      ) : (
        <span className="text-xs text-muted">{S.scenes.mapNone}</span>
      )}
    </div>
  );
}

function MapSceneFields() {
  const ms = useDoc((s) => s.data.mapScene);
  const setSize = (w: number, h: number) =>
    edit((d) => {
      d.mapScene.fieldWidth = w;
      d.mapScene.fieldHeight = h;
    });
  return (
    <>
      <Field label={S.scenes.mapName}>
        <TextInput
          value={ms.name}
          maxLength={60}
          onFocus={gesture.begin}
          onBlur={gesture.commit}
          onChange={(e) =>
            edit((d) => {
              d.mapScene.name = e.target.value;
            })
          }
        />
      </Field>
      <Field label={S.scenes.mapImage} hint={S.scenes.mapImageHint}>
        <MapImageField />
      </Field>
      <FieldRow columns={2}>
        <Field label={S.scenes.mapWidth}>
          <NumberInput
            value={ms.fieldWidth}
            min={MAP_FIELD_MIN}
            max={FIELD_MAX}
            step={1}
            unit="格"
            onChange={(v) => setSize(v, ms.fieldHeight)}
          />
        </Field>
        <Field label={S.scenes.mapHeight}>
          <NumberInput
            value={ms.fieldHeight}
            min={MAP_FIELD_MIN}
            max={FIELD_MAX}
            step={1}
            unit="格"
            onChange={(v) => setSize(ms.fieldWidth, v)}
          />
        </Field>
      </FieldRow>
      <p className="text-xs text-muted">{S.scenes.mapFit(ms.fieldWidth, ms.fieldHeight)}</p>
    </>
  );
}

export function ScenesSection() {
  const doc = useDoc((s) => s.data);
  const sp = doc.scenePack;
  const hasFg = doc.room.fgPhoto !== null;
  const sceneTotal = useMemo(() => planRoomZip(doc, ZIP_DEFAULTS).scenes.length, [doc]);
  return (
    <Section title={S.scenes.title} persistKey="room-layout:scenes" description={S.scenes.hint}>
      <Field label={S.scenes.bands} hint={hasFg ? S.scenes.bandsHint : S.scenes.bandsNeedFg}>
        <div className="grid grid-cols-3 gap-x-2 gap-y-1" data-testid="band-scenes">
          {TIME_BANDS.map((b) => (
            <Checkbox
              key={b}
              label={S.band.names[b]}
              checked={sp.include.includes(b)}
              disabled={!hasFg}
              onCheckedChange={(v) => toggleBand(b, v)}
            />
          ))}
        </div>
      </Field>
      <Field label={S.scenes.start} hint={S.scenes.startHint}>
        <Select<BandChoice>
          size="sm"
          value={hasFg ? sp.start : 'none'}
          disabled={!hasFg}
          onValueChange={setStart}
          options={[
            { value: 'none', label: S.scenes.cover },
            ...TIME_BANDS.map((b) => ({ value: b as BandChoice, label: S.band.names[b] })),
          ]}
        />
      </Field>
      <Field label={S.scenes.mapOn} layout="inline" hint={S.scenes.mapHint}>
        <Toggle
          checked={doc.mapScene.enabled}
          onCheckedChange={(v) =>
            edit((d) => {
              d.mapScene.enabled = v;
            })
          }
        />
      </Field>
      {doc.mapScene.enabled ? <MapSceneFields /> : null}
      <p className="text-xs text-muted" data-testid="scene-count">
        {S.scenes.count(sceneTotal)}
      </p>
    </Section>
  );
}
