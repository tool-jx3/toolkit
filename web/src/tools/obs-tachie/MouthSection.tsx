/**
 * ② 嘴型（2026-12-06 跟進原作的口パク；規格 F83～F88）：預設集可以加一張「張嘴的圖」，說話時立繪與它交替。
 * 張嘴的圖存在圖片存放處（和立繪一樣），預設集只記鍵；嵌入時的最大寬度與網址的處理方式跟立繪圖片共用。
 */
import { Link2, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { classifyImageUrl } from '@/ccfolia';
import {
  Button,
  Field,
  ImageDrop,
  Notice,
  type NoticeTone,
  Section,
  Segmented,
  TextInput,
} from '@/ui';
import { removeMouth, setMouthCount, updatePreset } from './actions';
import { Thumb } from './controls';
import type { ImageInputState } from './ImageSection';
import { type ImageResult, imageFromFile, imageFromUrl } from './images';
import { aspectMismatch } from './logic';
import { MOUTH_COUNTS, mouthCountOf, mouthStepMs, type Preset } from './model';
import { addImage, imageSaves, useImageSize, useImageSrc, useImages } from './store';
import { S } from './strings';

type Msg = { tone: NoticeTone; text: string } | null;

export function MouthSection({ preset, input }: { preset: Preset; input: ImageInputState }) {
  const hasStand = !!preset.image;
  const src = useImageSrc(preset.mouth);
  const ready = useImages((s) => s.ready);
  const standSize = useImageSize(preset.image);
  const mouthSize = useImageSize(preset.mouth);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [saveWarn, setSaveWarn] = useState(false);
  const busyRef = useRef(false);

  /* 讀圖、存進 IndexedDB、換上的這段登記在 imageSaves（存專案檔前等它、第 3 步的輸出停用；2026-12-10） */
  const run = (task: () => Promise<ImageResult>) => imageSaves.track(runNow(task));
  const runNow = async (task: () => Promise<ImageResult>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setMsg({ tone: 'progress', text: S.image.processing });
    try {
      const r = await task();
      const { key, saved } = await addImage(r.src, r.size);
      updatePreset(preset.id, (p) => {
        p.mouth = key;
      });
      setSaveWarn(!saved);
      setMsg({ tone: r.tone, text: S.mouth.done(r.message) });
    } catch (e) {
      setMsg({ tone: 'danger', text: e instanceof Error ? e.message : S.image.readFailed });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const urlText = url.trim();
  const urlInvalid = !!urlText && !classifyImageUrl(urlText).valid;
  const standNatural = standSize?.status === 'ok' ? standSize.size : null;
  const mouthNatural = mouthSize?.status === 'ok' ? mouthSize.size : null;
  const mismatch = !!preset.mouth && aspectMismatch(standNatural, mouthNatural);
  const standUnknown = !!preset.mouth && hasStand && standSize?.status === 'failed';
  const count = mouthCountOf(preset);
  const interval = Number(mouthStepMs(preset).toFixed(1));
  const disabled = !hasStand || busy;

  return (
    <Section title={S.mouth.title} description={S.mouth.description} persistKey="obs-tachie:mouth">
      {!hasStand ? (
        <Notice tone="info" className="text-xs">
          {S.mouth.needStand}
        </Notice>
      ) : null}
      <Field label={S.mouth.current}>
        <div className="flex flex-wrap items-center gap-3">
          <Thumb
            src={src}
            alt={S.mouth.current}
            empty={preset.mouth && !src ? '…' : S.image.notSet}
            size={72}
            className="text-xs"
          />
          {preset.mouth ? (
            <Button
              size="sm"
              icon={<Trash2 />}
              onClick={() => {
                removeMouth(preset.id);
                setMsg(null);
                setSaveWarn(false);
              }}
            >
              {S.mouth.remove}
            </Button>
          ) : (
            <span className="text-sm text-muted">{S.image.notSet}</span>
          )}
        </div>
      </Field>
      <ImageDrop
        compact
        label={S.mouth.dropLabel}
        hint={S.image.dropHint}
        accept="image/*"
        disabled={disabled}
        onFiles={(files) => {
          const f = files[0];
          if (f) void run(() => imageFromFile(f, input.maxWidth));
        }}
      />
      <Field label={S.mouth.urlLabel} error={urlInvalid ? S.image.urlInvalid : null}>
        <div className="flex min-w-0 gap-2">
          <TextInput
            value={url}
            placeholder={S.image.urlPlaceholder}
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            disabled={!hasStand}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing && !disabled)
                void run(() => imageFromUrl(url, input.urlMode, input.maxWidth));
            }}
            className="flex-1"
          />
          <Button
            icon={<Link2 />}
            onClick={() => void run(() => imageFromUrl(url, input.urlMode, input.maxWidth))}
            disabled={disabled}
          >
            {S.mouth.apply}
          </Button>
        </div>
      </Field>
      <p className="m-0 text-xs text-muted">{S.mouth.sameShape}</p>
      {msg ? (
        <Notice tone={msg.tone} className="text-xs">
          <span data-testid="mouth-message">{msg.text}</span>
        </Notice>
      ) : null}
      {preset.mouth && ready && !src ? (
        <Notice tone="warning" className="text-xs">
          {S.mouth.missing}
        </Notice>
      ) : null}
      {saveWarn ? (
        <Notice tone="warning" className="text-xs">
          {S.image.saveFailed}
        </Notice>
      ) : null}
      {mismatch && standNatural && mouthNatural ? (
        <Notice tone="warning" className="text-xs">
          <span data-testid="mouth-aspect">{S.mouth.aspectWarn(standNatural, mouthNatural)}</span>
        </Notice>
      ) : null}
      {standUnknown ? (
        <Notice tone="warning" className="text-xs">
          {S.mouth.standUnknown}
        </Notice>
      ) : null}
      <Field
        label={S.mouth.count}
        hint={
          <span data-testid="mouth-interval">
            {preset.mouth
              ? S.mouth.countHint(Math.round(preset.period), count, interval)
              : S.mouth.countOff}
          </span>
        }
      >
        <Segmented
          value={String(count)}
          onValueChange={(v) => setMouthCount(preset.id, Number(v))}
          disabled={!preset.mouth || !hasStand}
          options={MOUTH_COUNTS.map((n) => ({ value: String(n), label: S.mouth.times(n) }))}
        />
      </Field>
    </Section>
  );
}
