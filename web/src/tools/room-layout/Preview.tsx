/**
 * 預覽欄（規格 F80～F86、F90～F92、F100～F112）：預覽與編輯、CCFOLIA 介面遮擋（估計）、選取的部件的操作列、
 * 房間 ZIP、PNG。
 */

import { MonitorSmartphone } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CCFOLIA_SCREENS, type CcfoliaScreenId } from '@/ccfolia';
import { downloadBlob } from '@/core/files';
import {
  Button,
  Field,
  Section,
  Segmented,
  Select,
  Toggle,
  useAfterImageSaves,
  useToast,
} from '@/ui';
import { BoardView } from './BoardView';
import { pngFileName, pngSize, renderRoomPng } from './exporting';
import { type BandChoice, TIME_BANDS } from './model';
import { SelectionBar } from './SelectionBar';
import { docNow, edit, patchOverlay, useDoc, useView } from './store';
import { S } from './strings';
import { ZipPanel } from './ZipPanel';

function OverlayToggle() {
  const on = useView((s) => s.data.overlay.on);
  return (
    <Button
      size="sm"
      variant={on ? 'primary' : 'secondary'}
      icon={<MonitorSmartphone />}
      aria-pressed={on}
      onClick={() => patchOverlay({ on: !on })}
    >
      {S.overlay.toggle}
      <span className="ml-1 rounded-sm border border-current px-1 text-[11px] leading-4 opacity-80">
        {S.overlay.badge}
      </span>
    </Button>
  );
}

function BandSelect() {
  const band = useDoc((s) => s.data.scenePack.preview);
  return (
    <Select<BandChoice>
      size="sm"
      className="w-auto"
      aria-label={S.band.title}
      value={band}
      onValueChange={(v) =>
        edit((d) => {
          d.scenePack.preview = v;
        })
      }
      options={(['none', ...TIME_BANDS] as BandChoice[]).map((b) => ({
        value: b,
        label: `${S.band.title}：${S.band.names[b]}`,
      }))}
    />
  );
}

function OverlayControls() {
  const o = useView((s) => s.data.overlay);
  if (!o.on) return null;
  return (
    <div
      className="flex min-w-0 flex-col gap-2 rounded-md border border-border bg-surface p-2"
      data-testid="overlay-controls"
    >
      <p className="text-xs font-semibold text-fg">
        {S.overlay.title}
        <span className="ml-2 font-normal text-muted">{S.overlay.note}</span>
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <Field label={S.overlay.screen} className="min-w-48">
          <Select<CcfoliaScreenId>
            size="sm"
            value={o.screen}
            onValueChange={(v) => patchOverlay({ screen: v })}
            options={CCFOLIA_SCREENS.map((s) => ({
              value: s.id,
              label: S.overlay.screens[s.id] ?? s.id,
            }))}
          />
        </Field>
        <Field label={S.overlay.players}>
          <Segmented
            size="sm"
            value={String(o.players)}
            onValueChange={(v) => patchOverlay({ players: Number(v) })}
            options={[1, 2, 3, 4].map((n) => ({ value: String(n), label: S.overlay.playersN(n) }))}
          />
        </Field>
        <Field label={S.overlay.dummies} layout="inline">
          <Toggle checked={o.dummies} onCheckedChange={(v) => patchOverlay({ dummies: v })} />
        </Field>
        <Field
          label={S.overlay.phoneCover}
          layout="inline"
          hint={S.overlay.phoneCoverHint}
          hidden={o.screen !== 'phone-portrait'}
        >
          <Toggle checked={o.phoneCover} onCheckedChange={(v) => patchOverlay({ phoneCover: v })} />
        </Field>
      </div>
    </div>
  );
}

function PngPanel() {
  const scale = useView((s) => s.data.pngScale);
  const patch = useView((s) => s.patch);
  const doc = useDoc((s) => s.data);
  const size = useMemo(() => pngSize(doc, scale), [doc, scale]);
  /* 2 倍超過上限時不能選（原尺寸也超過時兩個都說明在下面） */
  const hiOk = useMemo(() => pngSize(doc, 2).ok, [doc]);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [exportNow, waiting] = useAfterImageSaves(async () => {
    setBusy(true);
    try {
      const name = pngFileName();
      const { blob } = await renderRoomPng(docNow(), scale);
      downloadBlob(blob, name);
      toast({ title: S.png.done(name), tone: 'success', replace: true });
    } catch (e) {
      toast({
        title: S.png.failed,
        description: e instanceof Error ? e.message : String(e),
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  });
  return (
    <Section title={S.png.title} persistKey="room-layout:png" description={S.png.hint}>
      <Field label={S.png.scale} hint={hiOk ? undefined : S.png.hiOff}>
        <Segmented
          size="sm"
          value={String(scale)}
          onValueChange={(v) => patch({ pngScale: v === '2' ? 2 : 1 })}
          options={[
            { value: '1', label: S.png.scales[1] },
            { value: '2', label: S.png.scales[2], disabled: !hiOk && scale !== 2 },
          ]}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="primary"
          loading={busy || waiting}
          disabled={!size.ok}
          onClick={() => void exportNow()}
          data-testid="export-png"
        >
          {S.png.button}
        </Button>
        <span className="text-xs text-muted" data-testid="png-size">
          {size.ok
            ? S.png.size(size.width, size.height)
            : scale === 2
              ? S.png.tooBigHi
              : S.png.tooBig}
        </span>
      </div>
    </Section>
  );
}

export function Preview() {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <BoardView
        toolbarExtra={
          <>
            <OverlayToggle />
            <BandSelect />
          </>
        }
      />
      <OverlayControls />
      <SelectionBar />
      <ZipPanel />
      <PngPanel />
    </div>
  );
}
