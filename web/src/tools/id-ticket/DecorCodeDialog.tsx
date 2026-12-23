/** 裝飾用的條碼：選樣子、存 PNG 或 SVG（可以一次好幾張）、放進卡片的裝飾圖。圖案在 decorCode.ts */
import { Barcode, Dices, Download, ImagePlus } from 'lucide-react';
import { useDeferredValue, useMemo, useState } from 'react';
import { downloadBlob, zipFiles } from '@/core/files';
import { createPreviewStore } from '@/core/storage';
import { pictureBlob, pictureSvg } from '@/core/vector';
import {
  Button,
  ColorField,
  Dialog,
  Field,
  NumberInput,
  Section,
  Segmented,
  Select,
  Slider,
  TextInput,
  Toggle,
  useToast,
} from '@/ui';
import {
  CODE_COUNT_MAX,
  CODE_EDGES,
  CODE_KINDS,
  codePicture,
  type DecorCode,
  initialCode,
  normalizeCode,
} from './decorCode';
import { loadElementFiles } from './sf/media';
import { useDoc, useUi } from './store';
import { S } from './strings';

const useCode = createPreviewStore<DecorCode>('id-ticket-code', initialCode());
/* 存下來的設定可能被改壞 */
useCode.getState().replace(normalizeCode(useCode.getState().data));
const set = (patch: Partial<DecorCode>) => useCode.getState().patch(patch);
const L = S.decorCode;
const fileName = (d: DecorCode, i: number, ext: string) =>
  `${L.file}-${L.kinds[d.kind]}-${String(d.seed + i).padStart(5, '0')}.${ext}`;

function Editor({ close }: { close: () => void }) {
  const now = useCode((s) => s.data);
  const d = useDeferredValue(now);
  const kind = useDoc((s) => s.data.kind);
  const spot = useUi((s) => s.spot);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const shots = useMemo(
    () =>
      Array.from({ length: Math.min(d.count, 12) }, (_, i) => ({
        seed: d.seed + i,
        url: `data:image/svg+xml,${encodeURIComponent(pictureSvg(codePicture(d, i)))}`,
      })),
    [d],
  );
  const wide = ['bars', 'post', 'stack', 'slant'].includes(d.kind);
  const save = async (format: 'png' | 'svg') => {
    setBusy(true);
    try {
      const c = useCode.getState().data;
      const files = await Promise.all(
        Array.from({ length: c.count }, async (_, i) => ({
          name: fileName(c, i, format),
          blob: (await pictureBlob(codePicture(c, i), format, 2)).blob,
        })),
      );
      if (files.length === 1) downloadBlob(files[0]!.blob, files[0]!.name);
      else
        downloadBlob(
          new Blob(
            [
              zipFiles(
                await Promise.all(
                  files.map(async (f) => ({
                    name: f.name,
                    data: new Uint8Array(await f.blob.arrayBuffer()),
                  })),
                ),
              ),
            ],
            { type: 'application/zip' },
          ),
          `${L.file}-${L.kinds[c.kind]}.zip`,
        );
    } catch {
      toast({ title: L.failed, tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };
  const place = async () => {
    setBusy(true);
    try {
      const c = { ...useCode.getState().data };
      const { blob } = await pictureBlob(codePicture(c), 'png', 2);
      const note = await loadElementFiles(
        [new File([blob], fileName(c, 0, 'png'), { type: 'image/png' })],
        kind === 'sf' ? spot : null,
      );
      if (note) toast({ ...note, replace: true });
      close();
    } catch {
      toast({ title: L.failed, tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex min-w-0 flex-col gap-3">
        <Field label={L.kind}>
          <Select
            value={now.kind}
            onValueChange={(v) => set({ kind: v })}
            options={CODE_KINDS.map((value) => ({ value, label: L.kinds[value] }))}
          />
        </Field>
        {now.kind === 'bars' ? (
          <Field label={L.edge}>
            <Segmented
              value={now.edge}
              onValueChange={(v) => set({ edge: v })}
              columns={3}
              options={CODE_EDGES.map((value) => ({ value, label: L.edges[value] }))}
            />
          </Field>
        ) : null}
        <Field label={L.detail}>
          <Slider value={now.detail} min={8} max={100} onChange={(v) => set({ detail: v })} />
        </Field>
        <Field label={L.density}>
          <Slider
            value={now.density}
            min={15}
            max={85}
            unit="%"
            onChange={(v) => set({ density: v })}
          />
        </Field>
        {wide ? (
          <Field label={L.aspect}>
            <Slider
              value={now.aspect}
              min={60}
              max={500}
              unit="%"
              onChange={(v) => set({ aspect: v })}
            />
          </Field>
        ) : null}
        <Field label={L.caption} hint={L.captionHint}>
          <TextInput
            value={now.caption}
            maxLength={40}
            onChange={(e) => set({ caption: e.target.value })}
          />
        </Field>
        <Field label={L.color}>
          <ColorField value={now.color} onChange={(v) => set({ color: v })} />
        </Field>
        <Field label={L.paper}>
          <ColorField value={now.paper} onChange={(v) => set({ paper: v })} />
        </Field>
        <Toggle label={L.invert} checked={now.invert} onCheckedChange={(v) => set({ invert: v })} />
        <Toggle label={L.clear} checked={now.clear} onCheckedChange={(v) => set({ clear: v })} />
        <div className="grid grid-cols-2 gap-3">
          <Field label={L.seed}>
            <NumberInput value={now.seed} min={1} max={99999} onChange={(v) => set({ seed: v })} />
          </Field>
          <Field label={L.count}>
            <NumberInput
              value={now.count}
              min={1}
              max={CODE_COUNT_MAX}
              onChange={(v) => set({ count: v })}
            />
          </Field>
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <div
          className={`checker grid min-w-0 gap-3 rounded-md border border-border p-3 ${shots.length > 1 ? 'grid-cols-2' : ''}`}
          data-testid="decor-code-preview"
        >
          {shots.map((s) => (
            <img key={s.seed} src={s.url} alt={L.alt(s.seed)} className="block w-full" />
          ))}
        </div>
        {d.count > shots.length ? (
          <p className="m-0 text-sm text-muted">{L.more(d.count - shots.length)}</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Dices />}
            onClick={() => set({ seed: Math.floor(Math.random() * 99999) + 1 })}
          >
            {L.again}
          </Button>
          <Button icon={<Download />} disabled={busy} onClick={() => void save('png')}>
            {L.png(now.count)}
          </Button>
          <Button icon={<Download />} disabled={busy} onClick={() => void save('svg')}>
            {L.svg(now.count)}
          </Button>
          {kind === 'ticket' ? null : (
            <Button
              variant="primary"
              icon={<ImagePlus />}
              disabled={busy}
              onClick={() => void place()}
            >
              {L.place}
            </Button>
          )}
        </div>
        <p className="m-0 text-sm text-muted">{L.note}</p>
      </div>
    </div>
  );
}
export function DecorCodeSection() {
  const [open, setOpen] = useState(false);
  return (
    <Section title={L.title} persistKey="id-ticket:decor-code" description={L.lead}>
      <Dialog
        title={L.title}
        description={L.lead}
        size="lg"
        open={open}
        onOpenChange={setOpen}
        trigger={
          <Button icon={<Barcode />} data-testid="decor-code-open">
            {L.open}
          </Button>
        }
      >
        <Editor close={() => setOpen(false)} />
      </Dialog>
    </Section>
  );
}
