/**
 * 預覽欄：編輯用的預覽、檢算、試玩、帶團進行、匯出（共用匯出面板）、在新視窗試看玩家的 HTML、GM 台本。
 */
import { ClipboardCopy, Download, ExternalLink, Gamepad2, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { copyText, downloadText } from '@/core/files';
import { openHtmlWindow } from '@/core/interactive';
import { Button, ExportPanel, type ExportSettings, Notice, Section, useToast } from '@/ui';
import { Board } from './Board';
import { CheckPanel } from './CheckPanel';
import { CompareDialog } from './CompareDialog';
import {
  afterHtmlNow,
  exportAfter,
  exportBundle,
  exportPair,
  exportPlayers,
  exportRooms,
  exportScript,
  exportUv,
  playerHtmlNow,
} from './exporting';
import { mapAssets } from './images';
import { LiveDialog } from './LiveDialog';
import { docImageIds, SHEET_H, SHEET_W, SIDES, sideLetter } from './model';
import { checkPuzzle, fileCodeOf } from './puzzle';
import { scriptText } from './script';
import { docNow, type ExportFormatId, patchView, useDoc, useView } from './store';
import { S } from './strings';
import { TrialDialog } from './TrialDialog';

function ScriptSection({ blocked }: { blocked: boolean }) {
  const d = useDoc((s) => s.data);
  const toast = useToast();
  const text = useMemo(() => (blocked ? '' : scriptText(d)), [d, blocked]);
  return (
    <Section
      title={S.script.title}
      persistKey="era-map-puzzle:script"
      description={S.script.lead}
      defaultOpen={false}
    >
      <div className="flex flex-wrap gap-2">
        <Button
          icon={<Download />}
          disabled={blocked}
          onClick={() => {
            const cur = docNow();
            const name = S.files.script(fileCodeOf(cur));
            downloadText(scriptText(cur), name);
            toast({ title: S.script.downloaded(name), tone: 'success', replace: true });
          }}
          data-testid="script-download"
        >
          {S.script.download}
        </Button>
        <Button
          icon={<ClipboardCopy />}
          disabled={blocked}
          onClick={async () => {
            const ok = await copyText(scriptText(docNow()));
            toast(
              ok
                ? { title: S.script.copied, tone: 'success' }
                : { title: S.script.copyFailed, tone: 'warning' },
            );
          }}
        >
          {S.script.copy}
        </Button>
      </div>
      {/* 有錯誤時台本對不上答案：不顯示內容，只說明原因（規格 F73） */}
      {blocked ? (
        <p className="m-0 text-xs text-danger" data-testid="script-blocked">
          {S.script.previewBlocked}
        </p>
      ) : (
        <section aria-label={S.script.preview} className="min-w-0">
          <pre
            className="m-0 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-md border border-border bg-surface-2 p-2 text-xs text-fg"
            data-testid="script-preview"
          >
            {text}
          </pre>
        </section>
      )}
    </Section>
  );
}

function ExportArea({ blocked }: { blocked: boolean }) {
  const d = useDoc((s) => s.data);
  const format = useView((s) => s.data.exportFormat);
  const scale = useView((s) => s.data.exportScale);
  const noUv = !d.uv.some((t) => t.trim());
  const formats = useMemo(
    () =>
      (
        [
          ['sheets', S.formats.sheets, S.formats.sheetsDesc],
          ['answer', S.formats.answer, S.formats.answerDesc],
          ['players', S.formats.players, S.formats.playersDesc],
          ['after', S.formats.after, S.formats.afterDesc],
          ['bundle', S.formats.bundle, S.formats.bundleDesc],
          ['script', S.formats.script, S.formats.scriptDesc],
          ['uv', S.formats.uv, S.formats.uvDesc],
          ['rooms', S.formats.rooms, S.formats.roomsDesc],
        ] as const
      ).map(([id, label, description]) => {
        const reason = blocked ? S.check.blocked : id === 'uv' && noUv ? S.formats.uvNone : '';
        return {
          id,
          label,
          description,
          disabled: !!reason,
          disabledReason: reason || undefined,
          /* GM 台本是文字檔：沒有「尺寸」，結果卡不顯示尺寸（介面質感第四批；規格 D12 修訂） */
          sized: id !== 'script',
        };
      }),
    [blocked, noUv],
  );
  const settings: ExportSettings = { format, fps: 10, plays: 0, scale, quantize: false };
  return (
    <ExportPanel
      title={S.exportTitle}
      formats={formats}
      baseSize={{ width: SHEET_W, height: SHEET_H }}
      scaleOptions={[0.5, 1]}
      settings={settings}
      onSettingsChange={(n) =>
        patchView({
          exportFormat: n.format as ExportFormatId,
          exportScale: n.scale === 0.5 ? 0.5 : 1,
        })
      }
      resetKey={d}
      onExport={(s, ctx) => {
        const cur = docNow();
        const k = s.scale === 0.5 ? 0.5 : 1;
        if (s.format === 'bundle') return exportBundle(cur, k, ctx);
        if (s.format === 'players') return exportPlayers(cur, k, ctx);
        if (s.format === 'after') return exportAfter(cur, k, ctx);
        if (s.format === 'uv') return exportUv(cur, k, ctx);
        if (s.format === 'rooms') return exportRooms(cur, ctx);
        if (s.format === 'script') return Promise.resolve(exportScript(cur));
        return exportPair(cur, s.format === 'answer', k, ctx);
      }}
    />
  );
}

/** 在新視窗打開玩家的 HTML 與對照頁（試看用；檔案從匯出區下載） */
function OpenHtmlRow({ blocked }: { blocked: boolean }) {
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const openAs = async (key: string, make: () => Promise<string>) => {
    /* 做好 HTML 再開（Blob 網址）；被瀏覽器擋下時提示 */
    setBusy(key);
    try {
      const html = await make();
      if (!openHtmlWindow(html)) toast({ title: S.openHtml.popupBlocked, tone: 'warning' });
    } catch (e) {
      toast({
        title: `${S.openHtml.failed}${e instanceof Error ? e.message : String(e)}`,
        tone: 'danger',
      });
    } finally {
      setBusy('');
    }
  };
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2" data-testid="open-html">
      <span className="text-xs font-medium text-muted">{S.openHtml.title}</span>
      {SIDES.map((s) => (
        <Button
          key={s}
          size="sm"
          icon={<ExternalLink />}
          disabled={blocked || !!busy}
          onClick={() => openAs(`p${s}`, () => playerHtmlNow(docNow(), s))}
        >
          {S.openHtml.player(sideLetter(s))}
        </Button>
      ))}
      <Button
        size="sm"
        icon={<ExternalLink />}
        disabled={blocked || !!busy}
        onClick={() => openAs('after', () => afterHtmlNow(docNow()))}
      >
        {S.openHtml.after}
      </Button>
    </div>
  );
}

export function Preview() {
  const d = useDoc((s) => s.data);
  const [trial, setTrial] = useState(false);
  const [live, setLive] = useState(false);
  /** 兩圖比較從帶團進行打開時，關掉之後回到帶團進行（兩個對話框不疊在一起） */
  const [compare, setCompare] = useState<'' | 'live'>('');
  const blocked = useMemo(() => checkPuzzle(d).errors > 0, [d]);
  const ids = useMemo(() => docImageIds(d), [d]);
  const { missing } = useAssetBitmaps(mapAssets, ids);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Board
        toolbarExtra={
          <div className="ml-auto flex flex-wrap gap-1.5">
            <Button
              size="sm"
              icon={<Users />}
              disabled={blocked}
              title={blocked ? S.live.blocked : undefined}
              onClick={() => setLive(true)}
              data-testid="live-open"
            >
              {S.live.button}
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon={<Gamepad2 />}
              disabled={blocked}
              title={blocked ? S.trial.blocked : undefined}
              onClick={() => setTrial(true)}
              data-testid="trial-open"
            >
              {S.trial.button}
            </Button>
          </div>
        }
      />
      {missing.length ? <Notice tone="warning">{S.images.missing}</Notice> : null}
      <CheckPanel />
      <ExportArea blocked={blocked} />
      <OpenHtmlRow blocked={blocked} />
      <ScriptSection blocked={blocked} />
      <TrialDialog open={trial} onOpenChange={setTrial} doc={d} />
      <LiveDialog
        open={live}
        onOpenChange={setLive}
        doc={d}
        onCompare={() => {
          setLive(false);
          setCompare('live');
        }}
      />
      <CompareDialog
        open={!!compare}
        onOpenChange={(v) => {
          if (v) return;
          setCompare('');
          setLive(true);
        }}
        doc={d}
      />
    </div>
  );
}
