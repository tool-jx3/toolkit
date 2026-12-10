/**
 * 輸出（規格 F51～F55）：列印／存成 PDF、匯出 PNG（頁面、解析度）、複製 CCFOLIA 角色資料、分享連結、整形聊天面板（F89）。
 * 放在預覽下方，一列按鈕＋PNG 的兩個選項（寬畫面時和預覽一起固定在畫面上）。
 */
import { ClipboardCopy, ImageDown, Link2, Printer } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { create } from 'zustand';
import { copyText, downloadBlob } from '@/core/files';
import { shareTooLong } from '@/core/share';
import { PENDING_STALLED_NOTICE } from '@/core/storage';
import { Button, Field, FieldRow, Segmented, Select, Toggle, Tooltip, useToast } from '@/ui';
import { ShareLinkDialog } from '@/ui/InteractiveHtmlDialog';
import { setPaletteOption, setRollCommand, sheetNow } from './actions';
import { embedSheetInPng } from './embed';
import type { PngPages, Sheet } from './model';
import {
  ccfoliaJson,
  pngFileName,
  printSheet,
  rollCommandOf,
  sheetPng,
  sheetSkillParams,
} from './output';
import { PaletteFormatEntry } from './PaletteFormatEntry';
import { previewApi } from './Preview';
import { portraitForEmbed, previewPortraitReady, previewPortraitShown } from './portrait';
import { SHARE_MAX_LENGTH, shareUrlFor } from './share';
import { sheetCss } from './sheetCss';
import { imageSaves, useView } from './store';
import { S } from './strings';

/** 匯出的 PNG 嵌入角色卡（規格 F84）：失敗時照原本的 PNG */
async function withEmbedded(blob: Blob, sheet: Sheet): Promise<Blob> {
  const portrait = await portraitForEmbed(sheet.portrait).catch(() => null);
  const bytes = embedSheetInPng(new Uint8Array(await blob.arrayBuffer()), sheet, portrait);
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'image/png' });
}

/** 列印、匯出 PNG 正在等頭像（等的時候那個按鈕停用、文字換成「準備列印中…」「準備匯出中…」；2026-12-09） */
const useOutputWait = create<{ wait: 'print' | 'png' | null }>(() => ({ wait: null }));

/**
 * 列印、匯出 PNG 前（2026-12-09）：剛按「套用」的頭像還在背景存時先等它寫進角色卡，再等預覽換上新的頭像
 * （兩種輸出畫的都是預覽的頁面）；回傳等完之後的角色卡。沒有在存的圖、預覽已經是這張時不等。
 * 等到上限（存圖 30 秒、預覽 10 秒）還沒好就照常輸出並提示。
 */
async function sheetForOutput(
  kind: 'print' | 'png',
  toast: ReturnType<typeof useToast>,
): Promise<Sheet> {
  const wait = imageSaves.status() !== 'idle' || !previewPortraitShown(sheetNow().portrait);
  if (wait) useOutputWait.setState({ wait: kind });
  try {
    if (!(await imageSaves.settled())) toast({ ...PENDING_STALLED_NOTICE, tone: 'warning' });
    if (!(await previewPortraitReady(sheetNow().portrait)))
      toast({ ...S.output.portraitLate, tone: 'warning' });
    return sheetNow();
  } finally {
    if (wait) useOutputWait.setState({ wait: null });
  }
}

/** 列印（按鈕與 Ctrl＋P 共用） */
export async function runPrint(toast: ReturnType<typeof useToast>): Promise<void> {
  if (useOutputWait.getState().wait === 'print') return;
  try {
    const sheet = await sheetForOutput('print', toast);
    await printSheet(sheet, previewApi.pages());
  } catch (e) {
    toast({
      title: S.output.printFailed,
      description: e instanceof Error ? e.message : String(e),
      tone: 'danger',
    });
  }
}

/** 分享連結（規格 F87）：開著時才算網址 */
function ShareDialog({
  sheet,
  open,
  onOpenChange,
  returnFocus,
}: {
  sheet: Sheet;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /** 關閉後焦點回到「分享連結…」鈕（沒有觸發元件的對話框要自己給，同 ambience-mixer） */
  returnFocus: HTMLElement | null;
}) {
  const url = useMemo(() => {
    if (!open) return null;
    return shareUrlFor(sheet, `${location.origin}${location.pathname}${location.search}`);
  }, [open, sheet]);
  const H = S.share;
  return (
    <ShareLinkDialog
      open={open}
      onOpenChange={onOpenChange}
      strings={{
        title: H.title,
        lead: H.lead,
        note: H.note,
        generating: H.generating,
        tooLong: H.tooLong,
        link: H.link,
        copy: H.copy,
        copied: H.copied,
        count: H.count,
        open: H.open,
      }}
      url={url}
      tooLong={url !== null && shareTooLong(new URL(url).hash, SHARE_MAX_LENGTH)}
      maxLength={SHARE_MAX_LENGTH}
      returnFocus={returnFocus}
      data-testid="share-dialog"
    />
  );
}

export function OutputPanel({ sheet }: { sheet: Sheet }) {
  const toast = useToast();
  const pages = useView((v) => v.data.pngPages);
  const scale = useView((v) => v.data.pngScale);
  const embed = useView((v) => !!v.data.pngEmbed);
  const [busy, setBusy] = useState(false);
  const wait = useOutputWait((w) => w.wait);
  const [sharing, setSharing] = useState(false);
  const shareBtn = useRef<HTMLButtonElement>(null);

  const exportPng = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const sheet = await sheetForOutput('png', toast);
      const out = await sheetPng(previewApi.pages(), pages, scale, sheetCss(sheet));
      const name = pngFileName(sheet, pages);
      downloadBlob(embed ? await withEmbedded(out.blob, sheet) : out.blob, name);
      toast({
        title: S.png.saved(name),
        description: S.png.size(out.width, out.height),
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
    const ok = await copyText(ccfoliaJson(sheet));
    toast(
      ok
        ? { title: S.output.copied, description: S.output.copiedHint, tone: 'success' }
        : { title: S.output.copyFailed, description: S.output.copyFailedHint, tone: 'danger' },
    );
  };

  const skipped = useMemo(
    () =>
      sheet.paletteRefs
        ? sheetSkillParams(sheet).skipped.map(
            (x) => `${x.name}（${S.output.refsReasons[x.reason]}）`,
          )
        : [],
    [sheet],
  );

  return (
    <section
      aria-label={S.output.section}
      className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-surface p-3"
    >
      <div className="flex flex-wrap gap-2">
        <Tooltip content={S.output.printHint}>
          <Button
            variant="primary"
            icon={<Printer />}
            loading={wait === 'print'}
            onClick={() => void runPrint(toast)}
          >
            {wait === 'print' ? S.output.printWaiting : S.output.print}
          </Button>
        </Tooltip>
        <Tooltip content={S.output.pngHint}>
          <Button icon={<ImageDown />} loading={busy} onClick={() => void exportPng()}>
            {wait === 'png' ? S.output.pngWaiting : S.output.png}
          </Button>
        </Tooltip>
        <Tooltip content={S.output.ccfoliaHint}>
          <Button icon={<ClipboardCopy />} onClick={() => void copyCcfolia()}>
            {S.output.ccfolia}
          </Button>
        </Tooltip>
        <Button ref={shareBtn} icon={<Link2 />} onClick={() => setSharing(true)}>
          {S.share.button}
        </Button>
      </div>
      <ShareDialog
        sheet={sheet}
        open={sharing}
        onOpenChange={setSharing}
        returnFocus={shareBtn.current}
      />
      <FieldRow columns={2}>
        <Field label={S.output.pngPages}>
          <Select<PngPages>
            value={pages}
            size="sm"
            onValueChange={(v) => useView.getState().patch({ pngPages: v })}
            options={[
              { value: '1', label: S.output.page1 },
              { value: '2', label: S.output.page2 },
              { value: 'both', label: S.output.both },
            ]}
          />
        </Field>
        <Field label={S.png.scale}>
          <Select<string>
            value={String(scale)}
            size="sm"
            onValueChange={(v) => useView.getState().patch({ pngScale: Number(v) })}
            options={[
              { value: '1', label: S.png.scale1 },
              { value: '2', label: S.png.scale2 },
              { value: '3', label: S.png.scale3 },
            ]}
          />
        </Field>
      </FieldRow>
      <Field label={S.output.pngEmbed} hint={S.output.pngEmbedHint} layout="inline">
        <Toggle
          checked={embed}
          onCheckedChange={(on) =>
            /* 關掉時拿掉欄位（預覽的存檔和以前相同） */
            useView.getState().patch({ pngEmbed: on ? true : undefined })
          }
        />
      </Field>
      {sheet.edition === 6 ? (
        <Field label={S.stats.rollCommand} hint={S.stats.rollCommandHint} layout="inline">
          <Segmented<'CC' | 'CCB'>
            size="sm"
            value={rollCommandOf(sheet) as 'CC' | 'CCB'}
            onValueChange={setRollCommand}
            options={[
              { value: 'CC', label: 'CC' },
              { value: 'CCB', label: 'CCB' },
            ]}
          />
        </Field>
      ) : null}
      {/* 整形聊天面板的入口放在標籤右邊（連結式，不另外佔一列；D44） */}
      <Field
        label={S.output.refs}
        hint={S.output.refsHint}
        layout="inline"
        labelSuffix={<PaletteFormatEntry sheet={sheet} />}
      >
        <Toggle
          checked={!!sheet.paletteRefs}
          onCheckedChange={(on) => setPaletteOption('paletteRefs', on)}
        />
      </Field>
      {sheet.paletteRefs ? (
        <Field label={S.output.refsPointsOnly} hint={S.output.refsPointsOnlyHint} layout="inline">
          <Toggle
            checked={!!sheet.paletteRefsPointsOnly}
            onCheckedChange={(on) => setPaletteOption('paletteRefsPointsOnly', on)}
          />
        </Field>
      ) : null}
      {skipped.length ? (
        <p className="m-0 text-xs text-warning" data-testid="refs-skipped">
          {S.output.refsSkipped(skipped)}
        </p>
      ) : null}
    </section>
  );
}
