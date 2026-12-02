/**
 * 輸出（規格 F42～F45）：列印／存成 PDF、匯出 PNG（解析度）、複製 CCFOLIA 棋子（剪貼簿 JSON）、
 * 顯示 CCFOLIA 的資料（剪貼簿不能用時手動複製）。
 */
import { ClipboardCopy, ImageDown, Printer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { copyText, downloadBlob } from '@/core/files';
import { Button, Field, Select, TextOutputPanel, Tooltip, useToast } from '@/ui';
import type { Character } from './model';
import { ccfoliaJson, pngFileName, printSheet, sheetPng } from './output';
import { previewApi } from './Preview';
import { useView } from './store';
import { S } from './strings';

/** 列印（按鈕與 Ctrl＋P 共用） */
export async function runPrint(c: Character, toast: ReturnType<typeof useToast>): Promise<void> {
  const page = previewApi.page();
  if (!page) return;
  try {
    await printSheet(c, page);
  } catch (e) {
    toast({
      title: S.output.printFailed,
      description: e instanceof Error ? e.message : String(e),
      tone: 'danger',
    });
  }
}

export function OutputPanel({ character: c }: { character: Character }) {
  const toast = useToast();
  const scale = useView((v) => v.data.pngScale);
  const [busy, setBusy] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const json = useMemo(() => ccfoliaJson(c), [c]);

  const exportPng = async () => {
    const page = previewApi.page();
    if (busy || !page) return;
    setBusy(true);
    try {
      const out = await sheetPng(page, scale);
      const name = pngFileName(c);
      downloadBlob(out.blob, name);
      toast({
        title: S.output.pngSaved(name),
        description: S.output.pngSize(out.width, out.height),
        tone: 'success',
      });
    } catch (e) {
      toast({
        title: S.output.exportFailed,
        description: e instanceof Error ? e.message : String(e),
        tone: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };

  const copyCcfolia = async () => {
    const ok = await copyText(ccfoliaJson(c));
    if (!ok) setShowJson(true);
    toast(
      ok
        ? { title: S.output.copied, description: S.output.copiedHint, tone: 'success' }
        : { title: S.output.copyFailed, description: S.output.copyFailedHint, tone: 'danger' },
    );
  };

  return (
    <section
      aria-label={S.output.section}
      className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-surface p-3"
    >
      <div className="flex flex-wrap gap-2">
        <Tooltip content={S.output.printHint}>
          <Button variant="primary" icon={<Printer />} onClick={() => void runPrint(c, toast)}>
            {S.output.print}
          </Button>
        </Tooltip>
        <Tooltip content={S.output.pngHint}>
          <Button icon={<ImageDown />} loading={busy} onClick={() => void exportPng()}>
            {S.output.png}
          </Button>
        </Tooltip>
        <Tooltip content={S.output.ccfoliaHint}>
          <Button icon={<ClipboardCopy />} onClick={() => void copyCcfolia()}>
            {S.output.ccfolia}
          </Button>
        </Tooltip>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Field label={S.output.pngScale} className="w-44">
          <Select<string>
            value={String(scale)}
            size="sm"
            onValueChange={(v) => useView.getState().patch({ pngScale: Number(v) })}
            options={[
              { value: '1', label: S.output.scale1 },
              { value: '2', label: S.output.scale2 },
            ]}
          />
        </Field>
        <Button
          size="sm"
          variant="ghost"
          aria-expanded={showJson}
          onClick={() => setShowJson((v) => !v)}
        >
          {S.output.showJson}
        </Button>
      </div>
      {showJson ? (
        <TextOutputPanel
          text={json}
          title={S.output.jsonTitle}
          count={null}
          hint={S.output.jsonHint}
          wrap="off"
          font="mono"
          messages={{ copied: S.output.copied }}
        />
      ) : null}
    </section>
  );
}
