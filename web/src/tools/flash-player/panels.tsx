/** 還沒開檔時的整頁載入區，與設定欄的「檔案」「錄製」「修剪」三個分頁 */
import { Circle, Clapperboard, Crop, Film, FolderPlus, Repeat } from 'lucide-react';
import { useMemo, useState } from 'react';
import { pickFiles } from '@/core/files';
import {
  Button,
  Field,
  FileDrop,
  Notice,
  Section,
  Segmented,
  Select,
  Slider,
  StatGrid,
  Toggle,
} from '@/ui';
import { CropDialog } from '@/ui/CropDialog';
import {
  addFiles,
  chooseMovie,
  getReader,
  movieFps,
  openFiles,
  openSample,
  patchCut,
  recordFps,
  recordLive,
  recordSteps,
  reload,
  setOwnCrop,
  snapLoop,
} from './actions';
import { type CropMode, cropOf, frameLimit } from './clip';
import type { Quality } from './engine/host';
import { SAMPLE_IDS, type SampleId, sampleThumb } from './samples';
import {
  FPS_CHOICES,
  patchSettings,
  QUALITIES,
  SCALES,
  SECONDS_MAX,
  type Settings,
  useSession,
  useSettings,
} from './store';
import { S, SAMPLE_TEXT } from './strings';

/* ---------- 開檔 ---------- */

function Drop({ compact }: { compact?: boolean }) {
  const busy = useSession((s) => s.opening || !!s.recording || s.exporting);
  const label = compact ? S.replaceLabel : S.dropLabel;
  return (
    <FileDrop
      compact={compact}
      multiple
      clickable
      onFiles={openFiles}
      accept={S.dropAccept}
      filterByAccept={false}
      paste="off"
      icon={<Film />}
      label={label}
      buttonLabel={S.dropButton}
      hint={compact ? undefined : S.dropHint}
      disabled={busy}
      className={compact ? undefined : 'min-h-56 justify-center py-10'}
      aria-label={label}
    />
  );
}

function SampleThumb({ id }: { id: SampleId }) {
  const t = useMemo(() => sampleThumb(id), [id]);
  return (
    <svg
      viewBox={t.viewBox}
      aria-hidden
      className="block aspect-[4/3] w-full rounded-md"
      style={{ background: t.background }}
      preserveAspectRatio="xMidYMid slice"
    >
      {t.parts.map((p, i) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: 固定的圖，順序不變
          key={i}
          d={p.d}
          fillRule="evenodd"
          fill={p.fill}
          fillOpacity={p.opacity}
          transform={p.transform}
        />
      ))}
    </svg>
  );
}

export function Landing() {
  return (
    <div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-5 py-2">
      <Drop />
      <section aria-label={S.samplesShort} className="flex flex-col gap-3">
        <h2 className="m-0 text-sm font-semibold">{S.samples}</h2>
        <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-4">
          {SAMPLE_IDS.map((id) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => openSample(id)}
                className="flex w-full cursor-pointer flex-col gap-1.5 rounded-lg border border-border bg-surface p-2 text-left hover:border-accent"
              >
                <SampleThumb id={id} />
                <span className="text-sm font-medium">{SAMPLE_TEXT[id].name}</span>
                <span className="text-xs text-muted">{SAMPLE_TEXT[id].hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <p className="m-0 text-xs text-muted">{S.firstTime}</p>
    </div>
  );
}

/* ---------- 檔案 ---------- */

function Missing() {
  const missing = useSession((s) => s.missing);
  const inside = missing.filter((m) => !m.outside);
  if (!missing.length) return null;
  const add = async () => {
    const files = await pickFiles({ multiple: true });
    await addFiles(files);
  };
  return (
    <>
      {inside.length ? (
        <Notice tone="warning">
          <span className="flex flex-col items-start gap-2">
            <span>{S.missing}</span>
            <ul className="m-0 list-disc pl-4 text-xs break-all">
              {inside.slice(0, 6).map((m) => (
                <li key={m.name}>{m.name}</li>
              ))}
              {inside.length > 6 ? <li>{S.missingMore(inside.length - 6)}</li> : null}
            </ul>
            <Button size="sm" icon={<FolderPlus />} onClick={() => void add()}>
              {S.missingAdd}
            </Button>
          </span>
        </Notice>
      ) : null}
      {inside.length < missing.length ? <Notice>{S.outside}</Notice> : null}
    </>
  );
}

export function FilePanel() {
  const movie = useSession((s) => s.movie);
  const meta = useSession((s) => s.meta);
  const busy = useSession((s) => !!s.recording || s.exporting);
  const { transparent, quality } = useSettings((s) => s.data);
  if (!movie) return null;
  /* 這兩個設定要從頭播放才會生效 */
  const change = (p: Partial<Settings>) => {
    patchSettings(p);
    void reload(true);
  };
  return (
    <>
      <Section title={S.fileSection} fixed>
        <Drop compact />
        <Field label={S.samplesShort}>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_IDS.map((id) => (
              <Button key={id} size="sm" onClick={() => openSample(id)} disabled={busy}>
                {SAMPLE_TEXT[id].name}
              </Button>
            ))}
          </div>
        </Field>
        {movie.choices.length > 1 ? (
          <Field label={S.which}>
            <Select
              value={movie.file.name}
              onValueChange={chooseMovie}
              options={movie.choices.map((c) => ({ value: c.name, label: c.name }))}
              disabled={busy}
            />
          </Field>
        ) : null}
        <Missing />
        {meta ? (
          <StatGrid
            aria-label={S.fileSection}
            testId="movie-info"
            items={[
              {
                label: S.info.size,
                value: `${Math.round(meta.width)} × ${Math.round(meta.height)}`,
              },
              { label: S.info.fps, value: S.info.frames(+meta.frameRate.toFixed(2)) },
              {
                label: S.info.length,
                value:
                  meta.numFrames > 1
                    ? S.info.seconds(meta.numFrames / (meta.frameRate || 24))
                    : S.info.one,
              },
              { label: S.info.version, value: S.info.flash(meta.swfVersion, meta.isActionScript3) },
            ]}
          />
        ) : null}
      </Section>
      <Section title={S.look} fixed>
        <Field label={S.transparent} layout="inline" hint={S.transparentHint}>
          <Toggle
            checked={transparent}
            onCheckedChange={(v) => change({ transparent: v })}
            disabled={busy}
          />
        </Field>
        <Field label={S.quality} hint={S.qualityHint}>
          <Segmented<Quality>
            value={quality}
            onValueChange={(v) => change({ quality: v })}
            options={QUALITIES.map((q) => ({ value: q, label: S.qualities[q] }))}
            fullWidth
            disabled={busy}
          />
        </Field>
      </Section>
    </>
  );
}

/* ---------- 錄製 ---------- */

/** 影片編碼與畫布都吃得下的長邊 */
const MAX_SIDE = 4096;

export function RecordPanel() {
  const meta = useSession((s) => s.meta);
  const status = useSession((s) => s.status);
  const recording = useSession((s) => s.recording);
  const set = useSettings((s) => s.data);
  if (!meta) return null;
  const off = status !== 'ready' || !!recording;
  const same = movieFps(meta.frameRate);
  const size = (k: number) => ({
    width: Math.round(meta.width * k),
    height: Math.round(meta.height * k),
  });
  const scales = SCALES.filter((k) => k <= 1 || Math.max(meta.width, meta.height) * k <= MAX_SIDE);
  const scale = scales.includes(set.scale as 1) ? set.scale : 1;
  const out = size(scale);
  const fps = recordFps();
  const limit = frameLimit(out.width, out.height);
  const frames = Math.max(1, Math.round(set.seconds * fps));
  const whole = meta.numFrames / (meta.frameRate || 24);
  return (
    <>
      <Section title={S.recordSection} fixed>
        <Field label={S.start}>
          <Segmented<Settings['start']>
            value={set.start}
            onValueChange={(start) => patchSettings({ start })}
            options={[
              { value: 'begin', label: S.starts.begin },
              { value: 'now', label: S.starts.now },
            ]}
            fullWidth
            disabled={off}
          />
        </Field>
        {set.start === 'begin' ? (
          <Field label={S.skip}>
            <Slider
              value={set.skip}
              onChange={(skip) => patchSettings({ skip })}
              min={0}
              max={30}
              inputMax={600}
              step={0.1}
              unit="秒"
              disabled={off}
            />
          </Field>
        ) : null}
        <Field label={S.seconds} hint={frames > limit ? S.tooLong(limit / fps) : undefined}>
          <Slider
            value={set.seconds}
            onChange={(seconds) => patchSettings({ seconds })}
            min={0.2}
            max={20}
            inputMax={SECONDS_MAX}
            step={0.1}
            unit="秒"
            disabled={off}
          />
        </Field>
        {meta.numFrames > 1 && whole >= 0.2 && whole <= SECONDS_MAX ? (
          <Button
            size="sm"
            className="self-start"
            onClick={() =>
              patchSettings({ start: 'begin', skip: 0, seconds: Math.round(whole * 1000) / 1000 })
            }
            disabled={off}
          >
            {S.wholeLoop(whole)}
          </Button>
        ) : null}
        <Field label={S.fps}>
          <Select
            value={String(set.fps)}
            onValueChange={(v) => patchSettings({ fps: Number(v) })}
            options={FPS_CHOICES.map((n) => ({
              value: String(n),
              label: n ? String(n) : S.fpsSame(same),
            }))}
            disabled={off}
          />
        </Field>
        <Field label={S.scale} hint={S.scaleHint}>
          <Select
            value={String(scale)}
            onValueChange={(v) => patchSettings({ scale: Number(v) })}
            options={scales.map((k) => {
              const o = size(k);
              return { value: String(k), label: S.scaleOption(k, o.width, o.height) };
            })}
            disabled={off}
          />
        </Field>
        <Button
          variant="primary"
          icon={<Clapperboard />}
          onClick={() => void recordSteps(frames)}
          disabled={off || frames > limit}
        >
          {S.record}
        </Button>
        <p className="m-0 text-xs text-muted">{S.recordHint}</p>
      </Section>
      <Section title={S.liveSection} fixed>
        <p className="m-0 text-xs text-muted">{S.liveHint}</p>
        <Button icon={<Circle />} onClick={() => recordLive(limit)} disabled={off}>
          {S.live}
        </Button>
      </Section>
    </>
  );
}

/* ---------- 修剪 ---------- */

export function TrimPanel() {
  const clip = useSession((s) => s.clip);
  const cut = useSession((s) => s.cut);
  const busy = useSession((s) => s.exporting);
  const [picture, setPicture] = useState<HTMLCanvasElement | null>(null);
  if (!clip || !cut) return null;
  const total = clip.frames.length;
  const count = cut.to - cut.from;
  const box = cropOf(clip, cut);
  const adjust = async () => {
    const frame = await getReader()?.frame(cut.from);
    if (!frame) return;
    /* 另外畫一份：讀取的快取可能會收掉這一張 */
    const canvas = document.createElement('canvas');
    canvas.width = frame.width;
    canvas.height = frame.height;
    canvas.getContext('2d')?.drawImage(frame, 0, 0);
    setPicture(canvas);
  };
  const { content } = clip;
  const trimmable =
    !!content && (content.width + 4 < clip.width || content.height + 4 < clip.height);
  return (
    <Section title={S.clipSection} fixed>
      <Field label={S.from}>
        <Slider
          value={cut.from + 1}
          onChange={(v) => patchCut({ from: v - 1 })}
          min={1}
          max={Math.max(2, total)}
          disabled={busy || total < 2}
        />
      </Field>
      <Field label={S.to}>
        <Slider
          value={cut.to}
          onChange={(to) => patchCut({ to })}
          min={1}
          max={Math.max(2, total)}
          disabled={busy || total < 2}
        />
      </Field>
      <p className="m-0 text-xs text-muted tabular-nums" data-testid="cut-info">
        {S.length(count, count / clip.fps)}
      </p>
      <Button
        size="sm"
        icon={<Repeat />}
        className="self-start"
        onClick={snapLoop}
        disabled={busy || total < 3}
      >
        {S.loop}
      </Button>
      <Field
        label={S.crop}
        hint={cut.crop === 'content' && !trimmable ? S.cropContentHint : undefined}
      >
        <Segmented<CropMode>
          value={cut.crop}
          onValueChange={(crop) => patchCut({ crop })}
          options={(['none', 'content', 'own'] as const).map((v) => ({
            value: v,
            label: S.crops[v],
          }))}
          fullWidth
          disabled={busy}
        />
      </Field>
      <div className="flex items-center gap-2">
        {cut.crop === 'own' ? (
          <Button size="sm" icon={<Crop />} onClick={() => void adjust()} disabled={busy}>
            {S.cropAdjust}
          </Button>
        ) : null}
        <span className="text-xs text-muted tabular-nums" data-testid="crop-info">
          {S.sizeNow(box.width, box.height)}
        </span>
      </div>
      <CropDialog
        open={!!picture}
        onOpenChange={(open) => {
          if (!open) setPicture(null);
        }}
        image={picture}
        title={S.cropDialog}
        initialRect={cut.own}
        freeDraw
        onConfirm={(r) => {
          setOwnCrop(r);
          setPicture(null);
        }}
      />
    </Section>
  );
}
